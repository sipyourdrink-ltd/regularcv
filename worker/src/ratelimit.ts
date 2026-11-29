/**
 * Atomic rate limits & quotas (backed by SQLite Durable Object `RateLimiterDO`,
 * with per-key async mutex fallback when running against mock KV in unit tests):
 *  - per email:    3 magic links / hour
 *  - per IP:      10 magic links / hour
 *  - per IP:     120 previews / minute
 *  - per session: 60 exports / session
 */
import type { Env } from "./env.js";
import { SESSION_TTL_S } from "./jwt.js";
import { sha256Hex, type SessionRecord } from "./tokens.js";

export const EMAIL_LINKS_PER_HOUR = 3;
export const IP_LINKS_PER_HOUR = 10;
export const PREVIEW_PER_MINUTE = 120;
export const EXPORTS_PER_SESSION = 60;

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

/** Per-key in-isolate mutex for atomic fallback when RATE_LIMITER DO binding is not present in unit tests. */
const keyLocks = new Map<string, Promise<unknown>>();

export async function withKeyLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = keyLocks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((r) => {
    release = r;
  });
  const tail = prev.then(() => gate);
  keyLocks.set(key, tail);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (keyLocks.get(key) === tail) {
      keyLocks.delete(key);
    }
  }
}

interface DoLimitResponse {
  ok: boolean;
  count: number;
  remaining: number;
  retryAfterS: number;
}

interface DoPeekResponse {
  count: number;
  remaining: number;
}

function getDoStub(ns: DurableObjectNamespace, name: string): DurableObjectStub {
  return ns.get(ns.idFromName(name));
}

async function doCheckLimit(
  ns: DurableObjectNamespace,
  doName: string,
  key: string,
  limit: number,
  windowMs: number,
  nowMs: number,
): Promise<DoLimitResponse> {
  const stub = getDoStub(ns, doName);
  const res = await stub.fetch("https://ratelimiter.internal/limit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ key, limit, windowMs, nowMs }),
  });
  return (await res.json()) as DoLimitResponse;
}

async function kvCheckLimitFallback(
  kv: KVNamespace,
  key: string,
  limit: number,
  windowMs: number,
  nowMs: number,
): Promise<DoLimitResponse> {
  return withKeyLock(key, async () => {
    const raw = await kv.get(key);
    let count = 0;
    let expiresAt = nowMs + windowMs;
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as { count?: number; expiresAt?: number };
        if (typeof parsed.expiresAt === "number" && parsed.expiresAt > nowMs) {
          count = Number(parsed.count) || 0;
          expiresAt = parsed.expiresAt;
        }
      } catch {
        const n = Number(raw);
        if (Number.isFinite(n)) count = n;
      }
    }
    if (count >= limit) {
      return {
        ok: false,
        count,
        remaining: 0,
        retryAfterS: Math.max(1, Math.ceil((expiresAt - nowMs) / 1000)),
      };
    }
    count += 1;
    const ttlS = Math.max(60, Math.ceil((expiresAt - nowMs) / 1000));
    await kv.put(key, JSON.stringify({ count, expiresAt }), { expirationTtl: ttlS });
    return {
      ok: true,
      count,
      remaining: Math.max(0, limit - count),
      retryAfterS: Math.max(1, Math.ceil((expiresAt - nowMs) / 1000)),
    };
  });
}

async function checkLimit(
  env: Pick<Env, "CV_KV" | "RATE_LIMITER">,
  doName: string,
  key: string,
  limit: number,
  windowMs: number,
  nowMs: number,
): Promise<{ ok: true; remaining: number } | { ok: false; retryAfterS: number }> {
  const res = env.RATE_LIMITER
    ? await doCheckLimit(env.RATE_LIMITER, doName, key, limit, windowMs, nowMs)
    : await kvCheckLimitFallback(env.CV_KV, key, limit, windowMs, nowMs);
  if (!res.ok) {
    return { ok: false, retryAfterS: res.retryAfterS };
  }
  return { ok: true, remaining: res.remaining };
}

export async function checkIpLinkLimit(
  env: Pick<Env, "CV_KV" | "RATE_LIMITER">,
  ip: string,
  nowMs: number = Date.now(),
): Promise<{ ok: true; remaining: number } | { ok: false; retryAfterS: number }> {
  const ipHash = await sha256Hex(ip || "unknown");
  const key = `rl:ip:${ipHash}`;
  return checkLimit(env, `ip:${ipHash}`, key, IP_LINKS_PER_HOUR, HOUR_MS, nowMs);
}

export async function checkEmailLinkLimit(
  env: Pick<Env, "CV_KV" | "RATE_LIMITER">,
  email: string,
  nowMs: number = Date.now(),
): Promise<{ ok: true; remaining: number } | { ok: false; retryAfterS: number }> {
  const emailHash = await sha256Hex(email.trim().toLowerCase());
  const key = `rl:email:${emailHash}`;
  return checkLimit(env, `email:${emailHash}`, key, EMAIL_LINKS_PER_HOUR, HOUR_MS, nowMs);
}

export async function checkPreviewIpLimit(
  env: Pick<Env, "CV_KV" | "RATE_LIMITER">,
  ip: string,
  nowMs: number = Date.now(),
): Promise<{ ok: true; remaining: number } | { ok: false; retryAfterS: number }> {
  const ipHash = await sha256Hex(ip || "unknown");
  const key = `rl:prev:${ipHash}`;
  return checkLimit(env, `prev:${ipHash}`, key, PREVIEW_PER_MINUTE, MINUTE_MS, nowMs);
}

export async function consumeSessionExportQuota(
  env: Pick<Env, "CV_KV" | "RATE_LIMITER">,
  sess: SessionRecord,
  nowMs: number = Date.now(),
): Promise<{ ok: true; remaining: number } | { ok: false }> {
  const key = `rl:exp:${sess.sid}`;
  const windowMs = Math.max(60_000, sess.expiresAt - nowMs || SESSION_TTL_S * 1000);
  const res = env.RATE_LIMITER
    ? await doCheckLimit(env.RATE_LIMITER, `sess:${sess.sid}`, key, EXPORTS_PER_SESSION, windowMs, nowMs)
    : await kvCheckLimitFallback(env.CV_KV, key, EXPORTS_PER_SESSION, windowMs, nowMs);
  if (!res.ok) {
    return { ok: false };
  }
  return { ok: true, remaining: res.remaining };
}

export async function getSessionExportsRemaining(
  env: Pick<Env, "CV_KV" | "RATE_LIMITER">,
  sess: SessionRecord,
  nowMs: number = Date.now(),
): Promise<number> {
  const key = `rl:exp:${sess.sid}`;
  if (env.RATE_LIMITER) {
    const stub = getDoStub(env.RATE_LIMITER, `sess:${sess.sid}`);
    const res = await stub.fetch("https://ratelimiter.internal/peek", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key, limit: EXPORTS_PER_SESSION, nowMs }),
    });
    const data = (await res.json()) as DoPeekResponse;
    return Math.max(0, data.remaining);
  }
  const raw = await env.CV_KV.get(key);
  if (!raw) return EXPORTS_PER_SESSION;
  try {
    const parsed = JSON.parse(raw) as { count?: number; expiresAt?: number };
    if (typeof parsed.expiresAt === "number" && parsed.expiresAt <= nowMs) return EXPORTS_PER_SESSION;
    return Math.max(0, EXPORTS_PER_SESSION - (Number(parsed.count) || 0));
  } catch {
    return EXPORTS_PER_SESSION;
  }
}

export async function clearSessionExportQuota(
  env: Pick<Env, "CV_KV" | "RATE_LIMITER">,
  sid: string | undefined,
): Promise<void> {
  if (!sid) return;
  const key = `rl:exp:${sid}`;
  if (env.RATE_LIMITER) {
    const stub = getDoStub(env.RATE_LIMITER, `sess:${sid}`);
    await stub.fetch("https://ratelimiter.internal/delete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key }),
    });
  } else {
    await env.CV_KV.delete(key);
  }
}
