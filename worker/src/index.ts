/**
 * regularcv.com — Cloudflare Worker entrypoint.
 *
 * Routes:
 *  - GET  /api/health
 *  - GET  /api/templates               -> public catalog metadata ONLY (no renderers)
 *  - POST /api/preview                 -> watermarked, noindex, print-blocked preview HTML (rate-limited 120/min/IP)
 *  - POST /api/link                    -> Turnstile check when TURNSTILE_SECRET_KEY is set (403/503 if it fails), then save draft (24h),
 *                                         store SHA-256 of 32-byte token (15m), send/log link; otherwise always 202
 *  - GET  /dl/<token>                  -> atomically consume single-use token, set 30m HttpOnly Secure SameSite=Lax cookie, 303 -> /download
 *  - GET  /api/session                 -> check active download session & stored draft summary
 *  - DELETE /api/session               -> Forget me: delete draft + session in KV/DO and clear cookie
 *  - POST /api/forget                  -> Alias for DELETE /api/session
 *  - GET  /api/export?template=&format=html|json|recipe[&draftId=] -> requires session; rejects foreign draftId (403); renders clean attachment server-side
 *  - Everything else                   -> static assets SPA (apps/builder/dist) wrapped with strict CSP & security headers
 */
import { normalizeCVView, type CVView } from "@regularcv/schema";
import { getPublicCatalog, getPublicTemplate, PUBLIC_TEMPLATES } from "@regularcv/templates";
import type { Env } from "./env.js";
import { sendMagicLinkEmail, type EmailSenderDeps } from "./email.js";
import { renderCleanExport, renderWatermarkedPreview } from "./export.js";
import { signSession, verifyJwt } from "./jwt.js";
import {
  checkEmailLinkLimit,
  checkIpLinkLimit,
  checkPreviewIpLimit,
  clearSessionExportQuota,
  consumeSessionExportQuota,
  getSessionExportsRemaining,
} from "./ratelimit.js";
import { RateLimiterDO } from "./ratelimit-do.js";
import {
  buildClearSessionCookie,
  buildSessionCookie,
  checkSameOrigin,
  isValidEmail,
  parseCookies,
  readJsonBody,
  readPreviewBody,
  resolveClientIp,
  SESSION_COOKIE_NAME,
  withSecurityHeaders,
} from "./security.js";
import {
  consumeMagicLink,
  createMagicLink,
  createSessionRecord,
  deleteDraftAndSession,
  getDraft,
  getSessionRecord,
  saveDraft,
} from "./tokens.js";
import { verifyTurnstile } from "./turnstile.js";

export { RateLimiterDO };

const GENERIC_LINK_ACK = {
  ok: true,
  message:
    "If that address can receive mail, a single-use download link is on its way. The link expires in 15 minutes.",
};

function json(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return withSecurityHeaders(
    new Response(JSON.stringify(data), {
      status,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        ...extraHeaders,
      },
    }),
    "api",
  );
}

function redirect303(location: string, extraHeaders: Record<string, string> = {}): Response {
  return withSecurityHeaders(
    new Response(null, {
      status: 303,
      headers: {
        location,
        "cache-control": "no-store",
        ...extraHeaders,
      },
    }),
    "api",
  );
}

function resolveOrigin(request: Request, env: Env): string {
  const u = new URL(request.url);
  if (env.DEV_MODE === "1" || u.hostname === "localhost" || u.hostname === "127.0.0.1") {
    return u.origin;
  }
  return (env.APP_ORIGIN || u.origin).replace(/\/$/, "");
}

async function authenticateSession(
  request: Request,
  env: Env,
): Promise<
  | {
      ok: true;
      sid: string;
      draftId: string;
      email: string;
      sess: NonNullable<Awaited<ReturnType<typeof getSessionRecord>>>;
      draft: NonNullable<Awaited<ReturnType<typeof getDraft>>>;
    }
  | { ok: false }
> {
  const cookies = parseCookies(request.headers.get("cookie"));
  const rawJwt = cookies[SESSION_COOKIE_NAME];
  if (!rawJwt) return { ok: false };

  const verified = await verifyJwt(rawJwt, "session", env.JWT_SHARED_SECRET, {
    leewayS: env.JWT_LEEWAY_SECONDS ? Number(env.JWT_LEEWAY_SECONDS) : 30,
  });
  if (!verified.ok || !verified.claims.sid || !verified.claims.draftId) {
    return { ok: false };
  }

  const sess = await getSessionRecord(env.CV_KV, verified.claims.sid);
  if (!sess || sess.draftId !== verified.claims.draftId) {
    return { ok: false };
  }

  const draft = await getDraft(env.CV_KV, sess.draftId);
  if (!draft) {
    return { ok: false };
  }

  return {
    ok: true,
    sid: sess.sid,
    draftId: draft.draftId,
    email: verified.claims.email,
    sess,
    draft,
  };
}

export interface WorkerDeps extends EmailSenderDeps {
  logError?: (...args: unknown[]) => void;
}

export async function handleRequest(
  request: Request,
  env: Env,
  deps: WorkerDeps = {},
): Promise<Response> {
  const { logError = console.error } = deps;
  const url = new URL(request.url);
  const { pathname } = url;
  const method = request.method.toUpperCase();

  // 1. Health check
  if (method === "GET" && pathname === "/api/health") {
    return json({ ok: true, service: "regularcv.com" });
  }

  // 2. Public template catalog metadata (zero renderers)
  if (method === "GET" && pathname === "/api/templates") {
    return json({ templates: getPublicCatalog() });
  }

  // 3. Watermarked live preview renderer (free, no login, deeply woven watermark + rate limit + strict CSP)
  if (method === "POST" && pathname === "/api/preview") {
    if (!checkSameOrigin(request)) {
      return json({ error: "Cross-origin or missing-Origin POST rejected (CSRF check)." }, 403);
    }

    const ip = resolveClientIp(request, env);
    const prevLimit = await checkPreviewIpLimit(env, ip);
    if (!prevLimit.ok) {
      return json(
        { error: "Preview rate limit exceeded. Please wait a moment and try again." },
        429,
        { "retry-after": String(prevLimit.retryAfterS) },
      );
    }

    const parsed = await readPreviewBody<{ templateId?: string; view?: Partial<CVView>; seed?: number }>(request);
    if (!parsed.ok) return json({ error: parsed.error }, parsed.status);

    const tplId = String(parsed.data.templateId ?? "");
    const tpl = getPublicTemplate(tplId);
    if (!tpl) return json({ error: "Unknown or unavailable template." }, 404);

    const view = normalizeCVView(parsed.data.view ?? {});
    const seed =
      typeof parsed.data.seed === "number" && Number.isFinite(parsed.data.seed)
        ? Math.trunc(parsed.data.seed) >>> 0
        : view.meta?.seed ?? 20261128;

    const html = renderWatermarkedPreview(tpl, view, seed);
    return withSecurityHeaders(
      new Response(html, {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        },
      }),
      "preview",
    );
  }

  // 4. Request Magic Link: atomic rate limits + store draft (24h) + SHA-256 of 32-byte token (15m), always 202
  if (method === "POST" && pathname === "/api/link") {
    if (!checkSameOrigin(request)) {
      return json({ error: "Cross-origin or missing-Origin POST rejected (CSRF check)." }, 403);
    }
    const parsed = await readJsonBody<{
      email?: string;
      draft?: { view?: Partial<CVView>; templates?: string[]; seed?: number };
      turnstileToken?: unknown;
    }>(request);
    if (!parsed.ok) return json({ error: parsed.error }, parsed.status);

    const ip = resolveClientIp(request, env);
    // Optional bot check: runs only when the operator set the TURNSTILE_SECRET_KEY secret, and before
    // any rate-limit, KV or email side effect.
    const turnstileSecret = (env.TURNSTILE_SECRET_KEY ?? "").trim();
    if (turnstileSecret) {
      const check = await verifyTurnstile({
        secret: turnstileSecret,
        token: parsed.data.turnstileToken,
        remoteip: ip,
        expectedHostname: (env.TURNSTILE_EXPECTED_HOSTNAME ?? "").trim() || undefined,
      });
      if (!check.ok) {
        return json({ error: check.error }, check.status);
      }
    }

    const ipLimit = await checkIpLinkLimit(env, ip);
    if (!ipLimit.ok) {
      return json(GENERIC_LINK_ACK, 202);
    }

    const email = String(parsed.data.email ?? "").trim().toLowerCase();
    if (!isValidEmail(email)) {
      return json(GENERIC_LINK_ACK, 202);
    }

    const emailLimit = await checkEmailLinkLimit(env, email);
    if (!emailLimit.ok) {
      return json(GENERIC_LINK_ACK, 202);
    }

    const draftInput = parsed.data.draft;
    if (!draftInput || !draftInput.view) {
      return json(GENERIC_LINK_ACK, 202);
    }

    const view = normalizeCVView(draftInput.view);
    const validTemplates = (Array.isArray(draftInput.templates) ? draftInput.templates : [])
      .map((id) => String(id))
      .filter((id) => Boolean(getPublicTemplate(id)))
      .slice(0, PUBLIC_TEMPLATES.length);
    if (validTemplates.length === 0) {
      const first = getPublicCatalog()[0];
      if (first) validTemplates.push(first.id);
    }
    const seed =
      typeof draftInput.seed === "number" && Number.isFinite(draftInput.seed)
        ? Math.trunc(draftInput.seed) >>> 0
        : view.meta?.seed ?? 20261128;

    const stored = await saveDraft(env.CV_KV, { view, templates: validTemplates, seed });
    const { rawToken } = await createMagicLink(env.CV_KV, email, stored.draftId);
    const origin = resolveOrigin(request, env);
    const link = `${origin}/dl/${encodeURIComponent(rawToken)}`;

    const sent = await sendMagicLinkEmail(env, { to: email, link }, deps);
    if (!sent.ok) {
      logError("[regularcv/mail] send failed:", sent.reason, sent.detail ?? "");
    }

    return json(GENERIC_LINK_ACK, 202);
  }

  // 5. Consume single-use Magic Link atomically -> set HttpOnly Secure SameSite=Lax cookie -> 303 /download
  if (method === "GET" && pathname.startsWith("/dl/")) {
    let rawToken = "";
    try {
      rawToken = decodeURIComponent(pathname.slice(4)).trim();
    } catch {
      return redirect303("/?error=not_found");
    }
    const consumed = await consumeMagicLink(env, rawToken);
    if (!consumed.ok) {
      return redirect303(`/?error=${encodeURIComponent(consumed.reason)}`);
    }

    const { record } = consumed;
    const draft = await getDraft(env.CV_KV, record.draftId);
    if (!draft) {
      return redirect303("/?error=draft_expired");
    }

    const sess = await createSessionRecord(env.CV_KV, draft.draftId, record.emailHash);
    let sessionJwt: string;
    try {
      sessionJwt = await signSession(record.email, draft.draftId, sess.sid, env.JWT_SHARED_SECRET);
    } catch (err) {
      logError("[regularcv/auth] signSession error:", err);
      return redirect303("/?error=server_config");
    }

    return redirect303("/download", {
      "set-cookie": buildSessionCookie(sessionJwt, request.url, env),
    });
  }

  // 6. Active session status (for /download page)
  if (method === "GET" && pathname === "/api/session") {
    const auth = await authenticateSession(request, env);
    if (!auth.ok) {
      return json({ authenticated: false }, 401);
    }
    const exportsRemaining = await getSessionExportsRemaining(env, auth.sess);
    return json({
      authenticated: true,
      draft: {
        draftId: auth.draft.draftId,
        name: auth.draft.view.name,
        role: auth.draft.view.role,
        templates: auth.draft.templates,
        seed: auth.draft.seed,
        expiresInMinutes: Math.max(1, Math.round((auth.sess.expiresAt - Date.now()) / 60000)),
      },
      exportsRemaining,
    });
  }

  // 7. Forget me: delete draft + session in KV & DO immediately & clear cookie
  if ((method === "DELETE" && pathname === "/api/session") || (method === "POST" && pathname === "/api/forget")) {
    if (!checkSameOrigin(request)) {
      return json({ error: "Cross-origin or missing-Origin request rejected (CSRF check)." }, 403);
    }
    const auth = await authenticateSession(request, env);
    if (auth.ok) {
      await Promise.all([
        deleteDraftAndSession(env.CV_KV, auth.sid, auth.draftId),
        clearSessionExportQuota(env, auth.sid),
      ]);
    }
    return json(
      { ok: true, forgotten: true },
      200,
      { "set-cookie": buildClearSessionCookie(request.url, env) },
    );
  }

  // 8. Clean server-side export (Magic Link session required + foreign draftId rejected with 403!)
  if (method === "GET" && pathname === "/api/export") {
    const auth = await authenticateSession(request, env);
    if (!auth.ok) {
      return json({ error: "A download-link session is required to download clean exports." }, 401);
    }

    const reqDraftId = url.searchParams.get("draftId") ?? url.searchParams.get("draft");
    if (reqDraftId && reqDraftId !== auth.draftId) {
      return json({ error: "Forbidden: session is bound to a different draft." }, 403);
    }

    const templateId = url.searchParams.get("template") || auth.draft.templates[0] || "";
    const formatRaw = (url.searchParams.get("format") || "html").toLowerCase();
    if (formatRaw !== "html" && formatRaw !== "json" && formatRaw !== "recipe") {
      return json({ error: "Invalid format; expected html, json, or recipe." }, 400);
    }
    const tpl = getPublicTemplate(templateId);
    if (!tpl) {
      return json({ error: "Unknown or unavailable template." }, 404);
    }

    const quota = await consumeSessionExportQuota(env, auth.sess);
    if (!quota.ok) {
      return json({ error: "Export quota reached for this session (60/session)." }, 429);
    }

    const exp = await renderCleanExport(tpl, auth.draft.view, auth.draft.seed, formatRaw);
    return withSecurityHeaders(
      new Response(exp.body, {
        status: 200,
        headers: {
          "content-type": exp.contentType,
          "content-disposition": `attachment; filename="${exp.filename}"`,
          "cache-control": "no-store",
          "x-cv-recipe-sha256": exp.sha256,
          "x-exports-remaining": String(quota.remaining),
        },
      }),
      "export",
    );
  }

  // 9. Static assets + explicit SPA route allowlist (unknown paths return real HTTP 404 + noindex!)
  const SPA_ROUTES = new Set(["/", "/download", "/privacy", "/terms"]);
  if (env.ASSETS) {
    const normalizedPath = url.pathname !== "/" ? url.pathname.replace(/\/+$/, "") : "/";
    if (method !== "GET" && method !== "HEAD") {
      return json({ error: "Method not allowed" }, 405, { allow: "GET, HEAD" });
    }
    const assetRes = await env.ASSETS.fetch(request);
    if (assetRes.status !== 404) {
      const res = withSecurityHeaders(assetRes, "spa");
      if (url.pathname === "/llms.txt" || url.pathname === "/ai.txt") {
        res.headers.set("x-robots-tag", "noindex, nofollow");
      }
      return res;
    }
    if (SPA_ROUTES.has(normalizedPath)) {
      const indexUrl = new URL("/index.html", url.origin);
      const spaReqHeaders = new Headers(request.headers);
      if (normalizedPath !== "/") {
        spaReqHeaders.delete("if-none-match");
        spaReqHeaders.delete("if-modified-since");
      }
      const spaRes = await env.ASSETS.fetch(
        new Request(indexUrl.toString(), { method, headers: spaReqHeaders }),
      );
      const secured = withSecurityHeaders(spaRes, "spa");
      if (normalizedPath !== "/") {
        const headers = new Headers(secured.headers);
        headers.delete("content-length");
        headers.delete("etag");
        if (method === "HEAD" || secured.status === 204 || secured.status === 304) {
          return new Response(null, {
            status: secured.status,
            statusText: secured.statusText,
            headers,
          });
        }
        const canonicalUrl = `https://regularcv.com${normalizedPath}`;
        const html = (await secured.text())
          .replace(
            /<link\s+rel="canonical"\s+href="https:\/\/regularcv\.com\/"\s*\/?>/i,
            `<link rel="canonical" href="${canonicalUrl}">`,
          )
          .replace(
            /<meta\s+property="og:url"\s+content="https:\/\/regularcv\.com\/"\s*\/?>/i,
            `<meta property="og:url" content="${canonicalUrl}">`,
          );
        return new Response(html, {
          status: secured.status,
          statusText: secured.statusText,
          headers,
        });
      }
      return secured;
    }
    const notFoundHtml =
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>404 — Page not found · regularcv.com</title></head><body style="font-family:Georgia,serif;max-width:34rem;margin:15vh auto;padding:0 1.5rem;color:#141413"><h1>404 — Page not found</h1><p>This address does not exist on regularcv.com.</p><p><a href="/">← Return to regularcv.com</a></p></body></html>';
    const nf = withSecurityHeaders(
      new Response(method === "HEAD" ? null : notFoundHtml, {
        status: 404,
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
      }),
      "spa",
    );
    nf.headers.set("x-robots-tag", "noindex, nofollow");
    return nf;
  }
  return json({ error: "Not found" }, 404);
}

export default {
  fetch: (request, env) => handleRequest(request, env),
} satisfies ExportedHandler<Env>;
