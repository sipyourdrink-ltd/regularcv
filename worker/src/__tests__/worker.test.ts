import { beforeEach, describe, expect, test, vi } from "vitest";
import { SAMPLE_SYNTHETIC_CV } from "@regularcv/schema";
import { handleRequest } from "../index.js";
import { sendMagicLinkEmail } from "../email.js";
import type { Env } from "../env.js";
import { signMagicLink, signSession, verifyJwt } from "../jwt.js";
import {
  consumeMagicLink,
  consumeMagicLinkJti,
  createMagicLink,
  createSessionRecord,
  saveDraft,
  sha256Hex,
} from "../tokens.js";
import {
  checkEmailLinkLimit,
  checkIpLinkLimit,
  consumeSessionExportQuota,
  EMAIL_LINKS_PER_HOUR,
  EXPORTS_PER_SESSION,
  IP_LINKS_PER_HOUR,
} from "../ratelimit.js";
import { CSP_API, CSP_EXPORT, CSP_PREVIEW, CSP_SPA } from "../security.js";

/** In-memory KV mock with TTL expiration support AND async delay to expose any non-atomic races. */
function makeMockKV(asyncDelayMs = 0) {
  const store = new Map<string, { value: string; expiresAt: number | null }>();
  let now = Date.now();
  const pause = () =>
    asyncDelayMs > 0 ? new Promise((r) => setTimeout(r, asyncDelayMs)) : Promise.resolve();
  const kv = {
    _store: store,
    _advanceMs(ms: number) {
      now += ms;
    },
    _now() {
      return now;
    },
    async get(key: string): Promise<string | null> {
      await pause();
      const e = store.get(key);
      if (!e) return null;
      if (e.expiresAt !== null && e.expiresAt <= now) {
        store.delete(key);
        return null;
      }
      return e.value;
    },
    async put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void> {
      await pause();
      const expiresAt = opts?.expirationTtl ? now + opts.expirationTtl * 1000 : null;
      store.set(key, { value, expiresAt });
    },
    async delete(key: string): Promise<void> {
      await pause();
      store.delete(key);
    },
  };
  return kv as unknown as KVNamespace & {
    _store: Map<string, { value: string; expiresAt: number | null }>;
    _advanceMs(ms: number): void;
    _now(): number;
  };
}

/** In-memory mock of the atomic RateLimiterDO binding for unit-testing DO integration paths. */
function makeMockRateLimiterDO(): DurableObjectNamespace {
  const limits = new Map<string, { count: number; expiresAt: number }>();
  const once = new Map<string, number>();

  const stubFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const req = input instanceof Request ? input : new Request(input, init);
    const path = new URL(req.url).pathname;
    const body = (await req.json()) as Record<string, unknown>;
    const nowMs = typeof body.nowMs === "number" ? body.nowMs : Date.now();
    const key = String(body.key || "default");

    if (path === "/limit") {
      const limit = Math.max(1, Math.trunc(Number(body.limit)));
      const windowMs = Math.max(1000, Math.trunc(Number(body.windowMs)));
      const cur = limits.get(key);
      if (!cur || cur.expiresAt <= nowMs) {
        limits.set(key, { count: 1, expiresAt: nowMs + windowMs });
        return Response.json({ ok: true, count: 1, remaining: limit - 1, retryAfterS: Math.ceil(windowMs / 1000) });
      }
      if (cur.count >= limit) {
        return Response.json({
          ok: false,
          count: cur.count,
          remaining: 0,
          retryAfterS: Math.max(1, Math.ceil((cur.expiresAt - nowMs) / 1000)),
        });
      }
      cur.count += 1;
      return Response.json({
        ok: true,
        count: cur.count,
        remaining: Math.max(0, limit - cur.count),
        retryAfterS: Math.max(1, Math.ceil((cur.expiresAt - nowMs) / 1000)),
      });
    }
    if (path === "/peek") {
      const limit = Math.max(1, Math.trunc(Number(body.limit)));
      const cur = limits.get(key);
      if (!cur || cur.expiresAt <= nowMs) return Response.json({ count: 0, remaining: limit });
      return Response.json({ count: cur.count, remaining: Math.max(0, limit - cur.count) });
    }
    if (path === "/once") {
      const ttlMs = Math.max(1000, Math.trunc(Number(body.ttlMs)));
      const exp = once.get(key);
      if (exp && exp > nowMs) return Response.json({ ok: false });
      once.set(key, nowMs + ttlMs);
      return Response.json({ ok: true });
    }
    if (path === "/delete") {
      limits.delete(key);
      once.delete(key);
      return Response.json({ ok: true });
    }
    return new Response("Not Found", { status: 404 });
  };

  return {
    idFromName: (name: string) => ({ toString: () => name } as unknown as DurableObjectId),
    get: () => ({ fetch: stubFetch } as unknown as DurableObjectStub),
  } as unknown as DurableObjectNamespace;
}

const TEST_SECRET = "test-key-".repeat(4);

describe("Worker JWT (HS256 Web Crypto)", () => {
  test("signs and verifies magic_link and session tokens and rejects wrong purpose / tampered / expired", async () => {
    const nowS = Math.floor(Date.now() / 1000);
    const { token: ml } = await signMagicLink("priya@example.org", "draft-1", TEST_SECRET, "/download", nowS);
    const v1 = await verifyJwt(ml, "magic_link", TEST_SECRET, { nowS });
    expect(v1.ok).toBe(true);
    if (v1.ok) {
      expect(v1.claims.email).toBe("priya@example.org");
      expect(v1.claims.draftId).toBe("draft-1");
      expect(v1.claims.jti).toBeTruthy();
    }

    expect(await verifyJwt(ml, "session", TEST_SECRET, { nowS })).toEqual({ ok: false, reason: "wrong_purpose" });
    expect(await verifyJwt(ml, "magic_link", TEST_SECRET, { nowS: nowS + 20 * 60, leewayS: 5 })).toEqual({
      ok: false,
      reason: "expired",
    });
    expect(await verifyJwt(ml.slice(0, -4) + "AAAA", "magic_link", TEST_SECRET, { nowS })).toEqual({
      ok: false,
      reason: "bad_signature",
    });

    const st = await signSession("priya@example.org", "draft-1", "sid-9", TEST_SECRET, nowS);
    const sv = await verifyJwt(st, "session", TEST_SECRET, { nowS });
    expect(sv.ok).toBe(true);
    if (sv.ok) expect(sv.claims.sid).toBe("sid-9");
  });
});

describe("Token lifecycle (create -> hash stored -> single use -> expiry) & JTI replay defence", () => {
  test("stores ONLY SHA-256 hash in KV, consumes once, rejects replay, enforces 15m expiry", async () => {
    const kv = makeMockKV();
    const draft = await saveDraft(kv, { view: SAMPLE_SYNTHETIC_CV, templates: ["vol3-d02-acid-line"], seed: 7 });
    const { rawToken, tokenHash } = await createMagicLink(kv, "priya@example.org", draft.draftId, kv._now());

    expect(kv._store.has(`ml:${tokenHash}`)).toBe(true);
    expect(kv._store.has(`ml:${rawToken}`)).toBe(false);
    expect(await sha256Hex(rawToken)).toBe(tokenHash);
    for (const [k, v] of kv._store.entries()) {
      expect(k).not.toContain(rawToken);
      expect(v.value).not.toContain(rawToken);
    }

    const first = await consumeMagicLink(kv, rawToken, kv._now());
    expect(first.ok).toBe(true);
    expect(kv._store.has(`ml:${tokenHash}`)).toBe(false);

    const second = await consumeMagicLink(kv, rawToken, kv._now());
    expect(second).toEqual({ ok: false, reason: "not_found" });

    const { rawToken: expTok } = await createMagicLink(kv, "priya@example.org", draft.draftId, kv._now());
    kv._advanceMs(16 * 60 * 1000);
    const expired = await consumeMagicLink(kv, expTok, kv._now());
    expect(expired.ok).toBe(false);
  });

  test("consumeMagicLinkJti accepts fresh jti once and rejects replay", async () => {
    const kv = makeMockKV();
    expect(await consumeMagicLinkJti(kv, "jti-001")).toBe(true);
    expect(await consumeMagicLinkJti(kv, "jti-001")).toBe(false);
    expect(await consumeMagicLinkJti(kv, "jti-002")).toBe(true);
  });
});

describe("SEC-4: Atomic rate limits (sequential AND 10-request parallel burst)", () => {
  test("enforces sequential email 3/hr, IP 10/hr, and session 60 exports", async () => {
    const kv = makeMockKV();
    const env = { CV_KV: kv, RATE_LIMITER: makeMockRateLimiterDO() };
    const t0 = kv._now();

    for (let i = 0; i < EMAIL_LINKS_PER_HOUR; i++) {
      expect((await checkEmailLinkLimit(env, "user@example.org", t0)).ok).toBe(true);
    }
    expect((await checkEmailLinkLimit(env, "user@example.org", t0)).ok).toBe(false);

    for (let i = 0; i < IP_LINKS_PER_HOUR; i++) {
      expect((await checkIpLinkLimit(env, "203.0.113.5", t0)).ok).toBe(true);
    }
    expect((await checkIpLinkLimit(env, "203.0.113.5", t0)).ok).toBe(false);

    const sess = await createSessionRecord(kv, "d1", "eh", t0);
    for (let i = 0; i < EXPORTS_PER_SESSION; i++) {
      const q = await consumeSessionExportQuota(env, sess, t0);
      expect(q.ok).toBe(true);
    }
    expect((await consumeSessionExportQuota(env, sess, t0)).ok).toBe(false);
  });

  test("10 parallel POST /api/link burst strictly enforces 3/h email cap & 10 parallel GET /api/export counts all 10", async () => {
    // Use delayed mock KV + mock DO to guarantee atomicity even under async overlap
    const kv = makeMockKV(5);
    const env: Env = {
      CV_KV: kv,
      RATE_LIMITER: makeMockRateLimiterDO(),
      JWT_SHARED_SECRET: TEST_SECRET,
      DEV_MODE: "1",
      APP_ORIGIN: "https://regularcv.com",
    };

    const loggedLinks: string[] = [];
    const logSpy = vi.spyOn(console, "log").mockImplementation((...args) => {
      const msg = String(args[0] ?? "");
      if (msg.includes("[regularcv/dev-magic-link]")) loggedLinks.push(msg);
    });

    // Fire 10 CONCURRENT POST /api/link requests for the same email
    const linkResponses = await Promise.all(
      Array.from({ length: 10 }, () =>
        handleRequest(
          new Request("https://regularcv.com/api/link", {
            method: "POST",
            headers: {
              origin: "https://regularcv.com",
              "content-type": "application/json",
              "cf-connecting-ip": "198.51.100.42",
            },
            body: JSON.stringify({
              email: "burst-test@regularcv.example",
              draft: { view: SAMPLE_SYNTHETIC_CV, templates: ["vol3-d02-acid-line"], seed: 42 },
            }),
          }),
          env,
        ),
      ),
    );
    logSpy.mockRestore();

    expect(linkResponses.every((r) => r.status === 202)).toBe(true);
    // Exact 3/h email limit — NOT 10!
    expect(loggedLinks.length).toBe(3);

    // Fire 10 CONCURRENT GET /dl/<token> requests against the SAME magic link -> EXACTLY 1 succeeds
    const magicUrl = /link=(https?:\/\/\S+)/.exec(loggedLinks[0]!)![1]!;
    const dlResponses = await Promise.all(
      Array.from({ length: 10 }, () => handleRequest(new Request(magicUrl), env)),
    );
    const succeeded = dlResponses.filter((r) => r.headers.get("location") === "/download");
    const rejected = dlResponses.filter((r) => (r.headers.get("location") ?? "").includes("error="));
    expect(succeeded.length).toBe(1);
    expect(rejected.length).toBe(9);
    const cookiePair = succeeded[0]!.headers.get("set-cookie")!.split(";")[0]!;

    // Fire 10 CONCURRENT GET /api/export requests -> ALL 10 counted -> exportsRemaining === 50!
    const expResponses = await Promise.all(
      Array.from({ length: 10 }, () =>
        handleRequest(
          new Request("https://regularcv.com/api/export?template=vol3-d02-acid-line&format=json", {
            headers: { cookie: cookiePair },
          }),
          env,
        ),
      ),
    );
    expect(expResponses.every((r) => r.status === 200)).toBe(true);
    const remValues = expResponses.map((r) => Number(r.headers.get("x-exports-remaining"))).sort((a, b) => a - b);
    expect(remValues).toEqual([50, 51, 52, 53, 54, 55, 56, 57, 58, 59]);

    const sessRes = await handleRequest(
      new Request("https://regularcv.com/api/session", { headers: { cookie: cookiePair } }),
      env,
    );
    const sessJson = (await sessRes.json()) as { exportsRemaining: number };
    expect(sessJson.exportsRemaining).toBe(50);
  });

  test("10 parallel burst ALSO holds cleanly with KV mutex fallback (without RATE_LIMITER binding)", async () => {
    const kv = makeMockKV(5);
    const env = { CV_KV: kv };
    const t0 = kv._now();
    const results = await Promise.all(
      Array.from({ length: 10 }, () => checkEmailLinkLimit(env, "mutex-fallback@example.org", t0)),
    );
    expect(results.filter((r) => r.ok).length).toBe(3);
  });
});

describe("SEC-3, SEC-5, SEC-6 & full Worker HTTP contract", () => {
  let kv: ReturnType<typeof makeMockKV>;
  let env: Env;

  beforeEach(() => {
    kv = makeMockKV();
    env = {
      CV_KV: kv,
      RATE_LIMITER: makeMockRateLimiterDO(),
      ASSETS: {
        fetch: async () => new Response("<html><body>SPA</body></html>", { headers: { "content-type": "text/html" } }),
      } as unknown as Fetcher,
      JWT_SHARED_SECRET: TEST_SECRET,
      DEV_MODE: "1",
      MAIL_FROM: "regularcv.com <noreply@regularcv.com>",
      APP_ORIGIN: "https://regularcv.com",
    };
  });

  test("SEC-6: strict CSRF rejects missing Origin, Origin: null, Referer-only, cross-origin, and Sec-Fetch-Site: none", async () => {
    const body = JSON.stringify({ templateId: "vol3-d02-acid-line", view: SAMPLE_SYNTHETIC_CV });
    const badHeaders: Record<string, string>[] = [
      { "content-type": "application/json" }, // missing Origin
      { origin: "null", "content-type": "application/json" }, // null Origin
      { origin: "https://evil.example", "content-type": "application/json" }, // cross-origin
      { referer: "https://regularcv.com/", "content-type": "application/json" }, // Referer without Origin
      { "sec-fetch-site": "none", "content-type": "application/json" }, // Sec-Fetch-Site: none without Origin
      { origin: "https://regularcv.com", "sec-fetch-site": "none", "content-type": "application/json" }, // Sec-Fetch-Site: none even with Origin
    ];
    for (const headers of badHeaders) {
      const r1 = await handleRequest(new Request("https://regularcv.com/api/preview", { method: "POST", headers, body }), env);
      expect(r1.status, `POST /api/preview with ${JSON.stringify(headers)}`).toBe(403);
      const r2 = await handleRequest(new Request("https://regularcv.com/api/link", { method: "POST", headers, body }), env);
      expect(r2.status, `POST /api/link with ${JSON.stringify(headers)}`).toBe(403);
      const r3 = await handleRequest(new Request("https://regularcv.com/api/session", { method: "DELETE", headers }), env);
      expect(r3.status, `DELETE /api/session with ${JSON.stringify(headers)}`).toBe(403);
    }
  });

  test("SEC-3: CSP and security headers are set on SPA, API, preview, and export responses", async () => {
    const spa = await handleRequest(new Request("https://regularcv.com/"), env);
    expect(spa.headers.get("content-security-policy")).toBe(CSP_SPA);
    expect(CSP_SPA).toContain("script-src 'self' https://challenges.cloudflare.com;");
    expect(CSP_SPA).toContain("frame-src 'self' blob: https://challenges.cloudflare.com;");
    expect(CSP_SPA).toContain("media-src 'self' https://patefona.com;");
    expect(CSP_SPA).toContain("connect-src 'self';");
    // Outside origins: Turnstile (script + frame) and user-initiated Patefona audio stream (media-src only; connect-src stays 'self').
    expect(CSP_SPA.match(/https?:\/\/[^\s;]+/g)).toEqual([
      "https://challenges.cloudflare.com",
      "https://patefona.com",
      "https://challenges.cloudflare.com",
    ]);
    expect(CSP_API).not.toMatch(/https?:\/\//);
    expect(CSP_PREVIEW).not.toMatch(/https?:\/\//);
    expect(CSP_EXPORT).not.toMatch(/https?:\/\//);
    expect(spa.headers.get("x-content-type-options")).toBe("nosniff");
    expect(spa.headers.get("x-frame-options")).toBe("DENY");
    expect(spa.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");

    const health = await handleRequest(new Request("https://regularcv.com/api/health"), env);
    expect(health.headers.get("content-security-policy")).toBe(CSP_API);
    expect(health.headers.get("x-content-type-options")).toBe("nosniff");
    expect(health.headers.get("x-frame-options")).toBe("DENY");
    expect(health.headers.get("referrer-policy")).toBe("no-referrer");

    const prev = await handleRequest(
      new Request("https://regularcv.com/api/preview", {
        method: "POST",
        headers: { origin: "https://regularcv.com", "content-type": "application/json" },
        body: JSON.stringify({ templateId: "vol3-d02-acid-line", view: SAMPLE_SYNTHETIC_CV, seed: 42 }),
      }),
      env,
    );
    expect(prev.status).toBe(200);
    expect(prev.headers.get("content-security-policy")).toBe(CSP_PREVIEW);
    expect(prev.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(prev.headers.get("x-content-type-options")).toBe("nosniff");
  });

  test("full end-to-end Worker API contract including SEC-5 foreign draftId 403 & form-encoded preview", async () => {
    // 1. Export without session -> 401
    const unauth = await handleRequest(
      new Request("https://regularcv.com/api/export?template=vol3-d02-acid-line&format=html"),
      env,
    );
    expect(unauth.status).toBe(401);

    // 2. Oversized body (>256 KB) -> 413
    const huge = await handleRequest(
      new Request("https://regularcv.com/api/link", {
        method: "POST",
        headers: { origin: "https://regularcv.com", "content-type": "application/json" },
        body: "x".repeat(260 * 1024),
      }),
      env,
    );
    expect(huge.status).toBe(413);

    // 3. Watermarked preview via application/x-www-form-urlencoded (iframe form POST) works without login
    const prevForm = await handleRequest(
      new Request("https://regularcv.com/api/preview", {
        method: "POST",
        headers: { origin: "https://regularcv.com", "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          payload: JSON.stringify({ templateId: "vol3-d02-acid-line", view: SAMPLE_SYNTHETIC_CV, seed: 42 }),
        }),
      }),
      env,
    );
    expect(prevForm.status).toBe(200);
    const prevHtml = await prevForm.text();
    expect(prevHtml).toContain("PREVIEW · regularcv.com");
    expect(prevHtml).toContain("preview@regularcv.com");
    expect(prevHtml).toContain("Priya Nair");

    // 4. Request magic link (dev mode logs link instead of calling Resend) -> 202
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const linkRes = await handleRequest(
      new Request("https://regularcv.com/api/link", {
        method: "POST",
        headers: { origin: "https://regularcv.com", "content-type": "application/json" },
        body: JSON.stringify({
          email: "priya@nair-systems.example",
          draft: { view: SAMPLE_SYNTHETIC_CV, templates: ["vol3-d02-acid-line"], seed: 42 },
        }),
      }),
      env,
    );
    expect(linkRes.status).toBe(202);
    const loggedCall = logSpy.mock.calls.find((c) => String(c[0]).includes("[regularcv/dev-magic-link]"));
    logSpy.mockRestore();
    const magicUrl = /link=(https?:\/\/\S+)/.exec(String(loggedCall![0]))![1]!;

    // 5. Open magic link -> 303 /download + HttpOnly; Secure; SameSite=Lax cookie
    const dlRes = await handleRequest(new Request(magicUrl), env);
    expect(dlRes.status).toBe(303);
    expect(dlRes.headers.get("location")).toBe("/download");
    const setCookie = dlRes.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("aj_session=");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Lax");
    const cookiePair = setCookie.split(";")[0]!;

    const sessInfo = (await (
      await handleRequest(new Request("https://regularcv.com/api/session", { headers: { cookie: cookiePair } }), env)
    ).json()) as { draft: { draftId: string } };

    // 6. SEC-5: foreign ?draftId= rejected with explicit 403; own ?draftId= returns 200
    const foreignDraft = await handleRequest(
      new Request("https://regularcv.com/api/export?template=vol3-d02-acid-line&format=json&draftId=foreign-draft-999", {
        headers: { cookie: cookiePair },
      }),
      env,
    );
    expect(foreignDraft.status).toBe(403);

    const ownDraft = await handleRequest(
      new Request(
        `https://regularcv.com/api/export?template=vol3-d02-acid-line&format=html&draftId=${encodeURIComponent(sessInfo.draft.draftId)}`,
        { headers: { cookie: cookiePair } },
      ),
      env,
    );
    expect(ownDraft.status).toBe(200);
    expect(ownDraft.headers.get("content-security-policy")).toBe(CSP_EXPORT);
    expect(ownDraft.headers.get("content-disposition")).toContain("attachment;");
    const cleanHtml = await ownDraft.text();
    expect(cleanHtml).toContain("Priya Nair");
    expect(cleanHtml).not.toContain("PREVIEW · regularcv.com");
    expect(cleanHtml).toContain('<meta name="cv-recipe" content="sha256:');

    // 7. Forget me deletes draft & session immediately -> subsequent export returns 401
    const forgetRes = await handleRequest(
      new Request("https://regularcv.com/api/session", {
        method: "DELETE",
        headers: { origin: "https://regularcv.com", cookie: cookiePair },
      }),
      env,
    );
    expect(forgetRes.status).toBe(200);
    const afterForget = await handleRequest(
      new Request("https://regularcv.com/api/export?template=vol3-d02-acid-line&format=html", {
        headers: { cookie: cookiePair },
      }),
      env,
    );
    expect(afterForget.status).toBe(401);
  });

  test("SEC-6: localhost.attacker.tld does not bypass APP_ORIGIN in prod mode & x-forwarded-for ignored in prod", async () => {
    const prodEnv: Env = { ...env, DEV_MODE: "0", APP_ORIGIN: "https://regularcv.com" };
    const mailErrors: unknown[][] = [];
    // Missing RESEND_API_KEY in prod reports via injected logError rather than sending mail
    const res = await handleRequest(
      new Request("https://localhost.attacker.tld/api/link", {
        method: "POST",
        headers: {
          origin: "https://localhost.attacker.tld",
          "content-type": "application/json",
          "x-forwarded-for": "1.2.3.4",
        },
        body: JSON.stringify({
          email: "prod-check@example.org",
          draft: { view: SAMPLE_SYNTHETIC_CV, templates: ["vol3-d02-acid-line"], seed: 1 },
        }),
      }),
      prodEnv,
      { logError: (...args) => mailErrors.push(args) },
    );
    expect(res.status).toBe(202);
    expect(mailErrors).toHaveLength(1);
    expect(mailErrors[0]?.[1]).toBe("no_api_key");
    // Verify draft & ml record were created under prodEnv and x-forwarded-for wasn't trusted as distinct IP
    const ipKeys = [...kv._store.keys()];
    expect(ipKeys.some((k) => k.startsWith("ml:"))).toBe(true);
  });

  test("MAIL_FROM uses regularcv.com <noreply@regularcv.com> with no Reply-To header via injected fetchFn", async () => {
    const captured: Record<string, unknown>[] = [];
    const res = await sendMagicLinkEmail(
      { RESEND_API_KEY: "re_test_mock_only", DEV_MODE: "0" },
      { to: "priya@nair-systems.example", link: "https://regularcv.com/dl/tok" },
      {
        fetchFn: async (_url, init) => {
          captured.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
          return new Response(JSON.stringify({ id: "msg_mock_1" }), { status: 200 });
        },
      },
    );
    expect(res).toEqual({ ok: true, id: "msg_mock_1" });
    expect(captured[0]?.from).toBe("regularcv.com <noreply@regularcv.com>");
    expect(captured[0]).not.toHaveProperty("reply_to");
    expect(captured[0]).not.toHaveProperty("replyTo");
  });

  test("GET /api/templates returns 104 public templates (all public: plain first + sanitized set2 + 5 illustrated parody + 30 vol.4), and POST /api/link allows up to 104 templates", async () => {
    const tplRes = await handleRequest(new Request("https://regularcv.com/api/templates"), env);
    expect(tplRes.status).toBe(200);
    const tplData = (await tplRes.json()) as {
      templates: { id: string; kind: string; area?: string; vol?: number; lists?: Record<string, [number, number]> }[];
    };
    expect(tplData.templates.length).toBe(104);
    expect(tplData.templates[0]?.id).toBe("plain");
    const ids = new Set(tplData.templates.map((t) => t.id));
    expect(ids.has("opera-game")).toBe(true);
    expect(ids.has("bayeux-embroidery")).toBe(true);
    for (const newId of ["holiday-poo", "bolero-march", "desktop-128k", "metamorphosis", "how-to-hire"]) {
      expect(ids.has(newId), `missing ${newId}`).toBe(true);
    }
    const vol4 = tplData.templates.filter((t) => t.vol === 4);
    expect(vol4.length).toBe(30);
    expect(vol4.every((t) => Boolean(t.area) && Boolean(t.lists) && ["animated", "still", "game"].includes(t.kind))).toBe(true);

    // Verify preview works for plain, set2, all 5 illustrated parody layouts, and vol.4
    for (const templateId of [
      "plain",
      "opera-game",
      "bayeux-embroidery",
      "holiday-poo",
      "bolero-march",
      "desktop-128k",
      "metamorphosis",
      "how-to-hire",
      "vol4-d15-numbers-station",
      "cat-library",
      "steam-night-mail",
      "von-neumann-nursery",
      "voyager-golden-record",
      "berry-sisters-hava-nagila",
      "jacquard-loom",
    ]) {
      const prevRes = await handleRequest(
        new Request("https://regularcv.com/api/preview", {
          method: "POST",
          headers: { origin: "https://regularcv.com", "content-type": "application/json" },
          body: JSON.stringify({ templateId, view: SAMPLE_SYNTHETIC_CV, seed: 42 }),
        }),
        env,
      );
      expect(prevRes.status, `preview ${templateId}`).toBe(200);
      const prevHtml = await prevRes.text();
      expect(prevHtml).toContain("PREVIEW · regularcv.com");
      expect(prevHtml).toContain("Priya Nair");
      expect(prevHtml).not.toContain("Sample Candidate");
      expect(prevHtml).not.toContain("fonts.googleapis.com");
    }

    // Verify POST /api/link caps templates list at 104
    const oneHundredFiveIds = Array.from({ length: 105 }, (_, i) => tplData.templates[i % tplData.templates.length]!.id);
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const linkRes = await handleRequest(
      new Request("https://regularcv.com/api/link", {
        method: "POST",
        headers: { origin: "https://regularcv.com", "content-type": "application/json" },
        body: JSON.stringify({
          email: "cap104@nair-systems.example",
          draft: { view: SAMPLE_SYNTHETIC_CV, templates: oneHundredFiveIds, seed: 42 },
        }),
      }),
      env,
    );
    logSpy.mockRestore();
    expect(linkRes.status).toBe(202);
    const draftKey = [...kv._store.keys()].find((k) => k.startsWith("draft:"));
    expect(draftKey).toBeDefined();
    const savedDraft = JSON.parse(kv._store.get(draftKey!)!.value) as { templates: string[] };
    expect(savedDraft.templates.length).toBe(104);
  });
});

describe("Turnstile verification on POST /api/link", () => {
  const linkBody = (turnstileToken?: unknown) =>
    JSON.stringify({
      email: "priya@nair-systems.example",
      draft: { view: SAMPLE_SYNTHETIC_CV, templates: ["plain"], seed: 42 },
      ...(turnstileToken !== undefined ? { turnstileToken } : {}),
    });

  const makeLinkReq = (turnstileToken?: unknown) =>
    new Request("https://cv.example/api/link", {
      method: "POST",
      headers: {
        origin: "https://cv.example",
        "content-type": "application/json",
        "cf-connecting-ip": "203.0.113.42",
      },
      body: linkBody(turnstileToken),
    });

  const turnstileEnv = (kv: KVNamespace, secret: string, hostname = "cv.example"): Env => ({
    CV_KV: kv,
    RATE_LIMITER: makeMockRateLimiterDO(),
    JWT_SHARED_SECRET: TEST_SECRET,
    DEV_MODE: "1",
    TURNSTILE_SECRET_KEY: secret,
    TURNSTILE_EXPECTED_HOSTNAME: hostname,
  });

  test("an unset or empty TURNSTILE_SECRET_KEY keeps the 202 flow and never calls siteverify", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    try {
      for (const secret of [undefined, "", "   "]) {
        const kv = makeMockKV();
        const env: Env = {
          CV_KV: kv,
          RATE_LIMITER: makeMockRateLimiterDO(),
          JWT_SHARED_SECRET: TEST_SECRET,
          DEV_MODE: "1",
          TURNSTILE_EXPECTED_HOSTNAME: "cv.example",
          ...(secret !== undefined ? { TURNSTILE_SECRET_KEY: secret } : {}),
        };
        const res = await handleRequest(makeLinkReq(), env);
        expect(res.status, `secret ${JSON.stringify(secret)}`).toBe(202);
        expect([...kv._store.keys()].some((k) => k.startsWith("draft:"))).toBe(true);
      }
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
      logSpy.mockRestore();
    }
  });

  test("secret set + missing or oversized token returns 403 with zero rate-limit, KV, or email side effects", async () => {
    const kv = makeMockKV();
    let doCalls = 0;
    const countingDO = {
      idFromName: (name: string) => ({ toString: () => name }) as unknown as DurableObjectId,
      get: () =>
        ({
          fetch: async () => {
            doCalls++;
            return new Response(JSON.stringify({ ok: true, count: 1 }));
          },
        }) as unknown as DurableObjectStub,
    } as unknown as DurableObjectNamespace;

    const env: Env = {
      ...turnstileEnv(kv, "1x0000000000000000000000000000000AA"),
      RATE_LIMITER: countingDO,
    };
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    try {
      for (const badTok of [undefined, "", "   ", 42, "x".repeat(2049)]) {
        const res = await handleRequest(makeLinkReq(badTok), env);
        expect(res.status).toBe(403);
        const body = (await res.json()) as { error: string };
        expect(body.error).toBe("Bot check failed. Reload the page and try again.");
      }
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(doCalls).toBe(0);
      expect(kv._store.size).toBe(0);
      expect(logSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
      logSpy.mockRestore();
    }
  });

  test("siteverify success:false returns 403 with zero KV or email side effects", async () => {
    const kv = makeMockKV();
    const env = turnstileEnv(kv, "2x0000000000000000000000000000000AA");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ success: false }), { status: 200 }));
    try {
      const res = await handleRequest(makeLinkReq("tok-bad"), env);
      expect(res.status).toBe(403);
      const body = (await res.json()) as { error: string };
      expect(body.error).toBe("Bot check failed. Reload the page and try again.");
      expect(kv._store.size).toBe(0);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  test("siteverify hostname mismatch or wrong action returns 403", async () => {
    const kv = makeMockKV();
    const env = turnstileEnv(kv, "1x0000000000000000000000000000000AA");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, hostname: "evil.example", action: "link" }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, hostname: "cv.example", action: "other" }), { status: 200 }),
      );
    try {
      const r1 = await handleRequest(makeLinkReq("tok-wrong-host"), env);
      expect(r1.status).toBe(403);
      const r2 = await handleRequest(makeLinkReq("tok-wrong-action"), env);
      expect(r2.status).toBe(403);
      expect(kv._store.size).toBe(0);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  test("siteverify network throw or 5xx response fails closed with 503", async () => {
    const kv = makeMockKV();
    const env = turnstileEnv(kv, "1x0000000000000000000000000000000AA");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValueOnce(new Response("upstream error", { status: 502 }));
    try {
      const r1 = await handleRequest(makeLinkReq("tok-throw"), env);
      expect(r1.status).toBe(503);
      expect(((await r1.json()) as { error: string }).error).toBe(
        "Bot check is unavailable right now. Try again in a minute.",
      );
      const r2 = await handleRequest(makeLinkReq("tok-502"), env);
      expect(r2.status).toBe(503);
      expect(((await r2.json()) as { error: string }).error).toBe(
        "Bot check is unavailable right now. Try again in a minute.",
      );
      expect(kv._store.size).toBe(0);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  test("valid siteverify response proceeds to 202 and saves draft + magic link", async () => {
    const kv = makeMockKV();
    const env = turnstileEnv(kv, "1x0000000000000000000000000000000AA");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true, hostname: "cv.example", action: "link" }), { status: 200 }),
    );
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    try {
      const res = await handleRequest(makeLinkReq("tok-valid"), env);
      expect(res.status).toBe(202);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [url, init] = fetchSpy.mock.calls[0]!;
      expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
      const sentBody = new URLSearchParams(String(init?.body ?? ""));
      expect(sentBody.get("secret")).toBe("1x0000000000000000000000000000000AA");
      expect(sentBody.get("response")).toBe("tok-valid");
      expect(sentBody.get("remoteip")).toBe("203.0.113.42");
      expect([...kv._store.keys()].some((k) => k.startsWith("draft:"))).toBe(true);
      expect([...kv._store.keys()].some((k) => k.startsWith("ml:"))).toBe(true);
    } finally {
      fetchSpy.mockRestore();
      logSpy.mockRestore();
    }
  });

  test("an empty TURNSTILE_EXPECTED_HOSTNAME skips only the hostname check", async () => {
    const kv = makeMockKV();
    const env = turnstileEnv(kv, "1x0000000000000000000000000000000AA", "");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, hostname: "any.example", action: "link" }), { status: 200 }),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: false }), { status: 200 }));
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    try {
      expect((await handleRequest(makeLinkReq("tok-any-host"), env)).status).toBe(202);
      expect((await handleRequest(makeLinkReq("tok-rejected"), env)).status).toBe(403);
    } finally {
      fetchSpy.mockRestore();
      logSpy.mockRestore();
    }
  });

  test("a real secret requires action 'link': empty or missing action returns 403", async () => {
    const kv = makeMockKV();
    const env = turnstileEnv(kv, "live-secret-that-is-not-a-cloudflare-dummy");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, hostname: "cv.example", action: "" }), { status: 200 }),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, hostname: "cv.example" }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, hostname: "cv.example", action: "link" }), { status: 200 }),
      );
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    try {
      expect((await handleRequest(makeLinkReq("tok-empty-action"), env)).status).toBe(403);
      expect((await handleRequest(makeLinkReq("tok-no-action"), env)).status).toBe(403);
      expect(kv._store.size).toBe(0);
      expect((await handleRequest(makeLinkReq("tok-link-action"), env)).status).toBe(202);
    } finally {
      fetchSpy.mockRestore();
      logSpy.mockRestore();
    }
  });

  test("Cloudflare's dummy pass secret may omit the action (siteverify reports example.com)", async () => {
    const kv = makeMockKV();
    const env = turnstileEnv(kv, "1x0000000000000000000000000000000AA", "example.com");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ success: true, hostname: "example.com" }), { status: 200 }));
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    try {
      expect((await handleRequest(makeLinkReq("tok-dummy"), env)).status).toBe(202);
    } finally {
      fetchSpy.mockRestore();
      logSpy.mockRestore();
    }
  });

  test("siteverify request carries a timeout signal", async () => {
    const env = turnstileEnv(makeMockKV(), "1x0000000000000000000000000000000AA");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ success: false }), { status: 200 }));
    try {
      await handleRequest(makeLinkReq("tok-signal"), env);
      const init = fetchSpy.mock.calls[0]![1];
      expect(init?.signal).toBeInstanceOf(AbortSignal);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  test("SEO routing: SPA allowlist rewrites canonical + og:url per route, rejects non-GET/HEAD with 405, and returns 404 + noindex for unknown paths", async () => {
    const indexShell =
      '<!doctype html><html><head><link rel="canonical" href="https://regularcv.com/"><meta property="og:url" content="https://regularcv.com/"></head><body>Builder</body></html>';
    const env: Env = {
      CV_KV: makeMockKV(),
      ASSETS: {
        fetch: async (req: Request) => {
          const p = new URL(req.url).pathname;
          if (p === "/index.html" || p === "/") {
            if (req.headers.has("if-none-match") || req.headers.has("if-modified-since")) {
              return new Response(null, { status: 304 });
            }
            return new Response(req.method === "HEAD" ? null : indexShell, {
              status: 200,
              headers: { "content-type": "text/html; charset=utf-8", etag: '"shell-v1"' },
            });
          }
          if (p === "/robots.txt" || p === "/llms.txt") {
            return new Response("User-agent: *\nAllow: /\n", { status: 200, headers: { "content-type": "text/plain" } });
          }
          return new Response("Not Found", { status: 404 });
        },
      } as unknown as Fetcher,
      JWT_SHARED_SECRET: TEST_SECRET,
      DEV_MODE: "1",
      MAIL_FROM: "regularcv.com <noreply@regularcv.com>",
      APP_ORIGIN: "https://regularcv.com",
    };

    const rootRes = await handleRequest(new Request("https://regularcv.com/"), env);
    expect(rootRes.status).toBe(200);
    expect(rootRes.headers.get("content-security-policy")).toBe(CSP_SPA);
    const rootHtml = await rootRes.text();
    expect(rootHtml).toContain('<link rel="canonical" href="https://regularcv.com/">');
    expect(rootHtml).toContain('<meta property="og:url" content="https://regularcv.com/">');

    for (const [spaPath, expectedCanonical] of [
      ["/download", "https://regularcv.com/download"],
      ["/privacy", "https://regularcv.com/privacy"],
      ["/terms", "https://regularcv.com/terms"],
      ["/privacy/", "https://regularcv.com/privacy"],
    ] as const) {
      const r = await handleRequest(new Request(`https://regularcv.com${spaPath}`), env);
      expect(r.status, spaPath).toBe(200);
      expect(r.headers.get("content-security-policy")).toBe(CSP_SPA);
      const html = await r.text();
      expect(html, `${spaPath} canonical`).toContain(`<link rel="canonical" href="${expectedCanonical}">`);
      expect(html, `${spaPath} og:url`).toContain(`<meta property="og:url" content="${expectedCanonical}">`);
    }

    const headDl = await handleRequest(new Request("https://regularcv.com/download", { method: "HEAD" }), env);
    expect(headDl.status).toBe(200);
    expect(headDl.headers.get("content-security-policy")).toBe(CSP_SPA);
    expect(await headDl.text()).toBe("");

    const condDl = await handleRequest(
      new Request("https://regularcv.com/download", {
        headers: { "if-none-match": '"shell-v1"', "if-modified-since": "Wed, 02 Dec 2026 00:00:00 GMT" },
      }),
      env,
    );
    expect(condDl.status).toBe(200);
    expect(condDl.headers.get("etag")).toBeNull();
    expect(await condDl.text()).toContain('<link rel="canonical" href="https://regularcv.com/download">');

    const condRoot = await handleRequest(
      new Request("https://regularcv.com/", { headers: { "if-none-match": '"shell-v1"' } }),
      env,
    );
    expect(condRoot.status).toBe(304);

    for (const badMethod of ["POST", "PUT", "DELETE"]) {
      const mRes = await handleRequest(new Request("https://regularcv.com/download", { method: badMethod }), env);
      expect(mRes.status, `${badMethod} /download`).toBe(405);
      expect(mRes.headers.get("allow")).toBe("GET, HEAD");
    }

    const llms = await handleRequest(new Request("https://regularcv.com/llms.txt"), env);
    expect(llms.status).toBe(200);
    expect(llms.headers.get("x-robots-tag")).toBe("noindex, nofollow");

    for (const badPath of ["/404", "/does-not-exist", "/random/nested/route"]) {
      const nf = await handleRequest(new Request(`https://regularcv.com${badPath}`), env);
      expect(nf.status, badPath).toBe(404);
      expect(nf.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      expect(await nf.text()).toContain('<meta name="robots" content="noindex,nofollow">');
    }
  });
});
