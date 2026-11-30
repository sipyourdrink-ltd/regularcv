/**
 * Request security helpers:
 *  - 256 KB body cap (JSON & urlencoded preview form)
 *  - Strict same-origin CSRF check on mutating requests (Origin header REQUIRED; missing Origin & Sec-Fetch-Site: none rejected)
 *  - Email shape validation
 *  - Client IP extraction (cf-connecting-ip in prod; x-forwarded-for only when DEV_MODE=1)
 *  - Cookie parsing & HttpOnly; Secure; SameSite=Lax header building
 *  - Centralized Content-Security-Policy & security response headers
 */
import type { Env } from "./env.js";
import { SESSION_COOKIE_MAX_AGE_S } from "./jwt.js";

export const MAX_BODY_BYTES = 256 * 1024; // 256 KB
export const SESSION_COOKIE_NAME = "aj_session";

const EMAIL_SHAPE_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(raw: string): boolean {
  const s = raw.trim().toLowerCase();
  return s.length >= 5 && s.length <= 254 && EMAIL_SHAPE_RE.test(s);
}

/**
 * Strict same-origin CSRF check for mutating requests (POST / DELETE).
 * Requires `Origin` header to be present and strictly match the request URL's origin.
 * Missing `Origin`, `Origin: null`, cross-origin `Origin`, and `Sec-Fetch-Site: none` are ALL rejected (403).
 */
export function checkSameOrigin(request: Request): boolean {
  const sfs = request.headers.get("sec-fetch-site");
  if (sfs === "cross-site" || sfs === "none") {
    return false;
  }
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") {
    return false;
  }
  const reqOrigin = new URL(request.url).origin;
  return origin === reqOrigin;
}

/** Read raw request body enforcing the 256 KB byte cap. */
export async function readLimitedBodyBytes(
  request: Request,
  maxBytes: number = MAX_BODY_BYTES,
): Promise<{ ok: true; text: string } | { ok: false; status: 413; error: string }> {
  const cl = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(cl) && cl > maxBytes) {
    return { ok: false, status: 413, error: "Request body exceeds 256 KB limit." };
  }
  const buf = await request.arrayBuffer();
  if (buf.byteLength > maxBytes) {
    return { ok: false, status: 413, error: "Request body exceeds 256 KB limit." };
  }
  return { ok: true, text: new TextDecoder().decode(buf) };
}

/** Read request body as JSON enforcing the 256 KB byte limit. */
export async function readJsonBody<T>(
  request: Request,
  maxBytes: number = MAX_BODY_BYTES,
): Promise<{ ok: true; data: T } | { ok: false; status: 400 | 413; error: string }> {
  const raw = await readLimitedBodyBytes(request, maxBytes);
  if (!raw.ok) return raw;
  try {
    const data = JSON.parse(raw.text) as T;
    if (!data || typeof data !== "object") {
      return { ok: false, status: 400, error: "JSON object required." };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON payload." };
  }
}

/**
 * Read preview payload from either `application/json` or `application/x-www-form-urlencoded`
 * (`payload=<json>` submitted by the SPA's sandboxed iframe form POST) under the 256 KB cap.
 */
export async function readPreviewBody<T>(
  request: Request,
  maxBytes: number = MAX_BODY_BYTES,
): Promise<{ ok: true; data: T } | { ok: false; status: 400 | 413; error: string }> {
  const raw = await readLimitedBodyBytes(request, maxBytes);
  if (!raw.ok) return raw;
  const ct = (request.headers.get("content-type") || "").toLowerCase();
  let jsonText = raw.text;
  if (ct.includes("application/x-www-form-urlencoded")) {
    const params = new URLSearchParams(raw.text);
    jsonText = params.get("payload") ?? "";
  }
  try {
    const data = JSON.parse(jsonText) as T;
    if (!data || typeof data !== "object") {
      return { ok: false, status: 400, error: "JSON object required." };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, status: 400, error: "Invalid preview payload." };
  }
}

/**
 * Resolve client IP safely:
 *  - Always prefer Cloudflare's `cf-connecting-ip`.
 *  - Fall back to `x-forwarded-for` ONLY when `env.DEV_MODE === "1"` (local wrangler dev).
 */
export function resolveClientIp(request: Request, env?: Pick<Env, "DEV_MODE">): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  if (env?.DEV_MODE === "1") {
    const xff = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (xff) return xff;
  }
  return "127.0.0.1";
}

export function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

function shouldSetSecureCookie(requestUrl: string, env?: Pick<Env, "DEV_MODE">): boolean {
  if (env?.DEV_MODE !== "1") return true;
  const u = new URL(requestUrl);
  return u.protocol === "https:" || u.hostname === "localhost" || u.hostname === "127.0.0.1";
}

export function buildSessionCookie(
  token: string,
  requestUrl: string,
  env?: Pick<Env, "DEV_MODE">,
): string {
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    `Max-Age=${SESSION_COOKIE_MAX_AGE_S}`,
    "HttpOnly",
    ...(shouldSetSecureCookie(requestUrl, env) ? ["Secure"] : []),
    "SameSite=Lax",
  ];
  return attrs.join("; ");
}

export function buildClearSessionCookie(
  requestUrl: string,
  env?: Pick<Env, "DEV_MODE">,
): string {
  return [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "Max-Age=0",
    "HttpOnly",
    ...(shouldSetSecureCookie(requestUrl, env) ? ["Secure"] : []),
    "SameSite=Lax",
  ].join("; ");
}

export type SecurityHeaderKind = "api" | "preview" | "export" | "spa";

export const CSP_API = "default-src 'none'; frame-ancestors 'none'";
export const CSP_PREVIEW =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; connect-src 'none'; frame-ancestors 'self'";
export const CSP_EXPORT =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; connect-src 'none'; frame-ancestors 'none'";
/**
 * SPA pages. https://challenges.cloudflare.com (script + frame) is allowed for the optional Turnstile check
 * on the download-link step; a build with an empty VITE_TURNSTILE_SITE_KEY never requests it.
 * Keep in sync with apps/builder/public/_headers.
 */
export const CSP_SPA =
  "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' https://patefona.com; connect-src 'self'; frame-src 'self' blob: https://challenges.cloudflare.com; form-action 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

/**
 * Attach strict Content-Security-Policy and baseline security headers to EVERY Worker & SPA response.
 */
export function withSecurityHeaders(response: Response, kind: SecurityHeaderKind): Response {
  const headers = new Headers(response.headers);
  headers.set("x-content-type-options", "nosniff");

  if (kind === "api") {
    headers.set("content-security-policy", CSP_API);
    headers.set("x-frame-options", "DENY");
    headers.set("referrer-policy", "no-referrer");
  } else if (kind === "preview") {
    headers.set("content-security-policy", CSP_PREVIEW);
    headers.set("referrer-policy", "no-referrer");
    headers.set("x-robots-tag", "noindex, nofollow");
  } else if (kind === "export") {
    headers.set("content-security-policy", CSP_EXPORT);
    headers.set("referrer-policy", "no-referrer");
  } else {
    headers.set("content-security-policy", CSP_SPA);
    headers.set("x-frame-options", "DENY");
    headers.set("referrer-policy", "strict-origin-when-cross-origin");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
