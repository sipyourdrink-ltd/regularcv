/**
 * KV-backed draft, magic-link hash, JTI replay defence, and session storage,
 * paired with atomic Durable Object `/once` locks for single-use magic-link & JTI guarantees.
 *
 * KV Schema:
 *  - draft:<draftId>                (TTL 24h = 86400s) -> StoredDraft JSON
 *  - ml:<sha256Hex(rawToken)>       (TTL 15m = 900s)   -> MagicLinkRecord JSON (raw token NEVER stored!)
 *  - used_jti:<jti>                 (TTL 1h  = 3600s)  -> "1" (single-use JTI replay guard)
 *  - sess:<sid>                     (TTL 30m = 1800s)  -> SessionRecord JSON (tracks draftId)
 */
import type { CVView } from "@regularcv/schema";
import type { Env } from "./env.js";
import { base64UrlEncode, MAGIC_LINK_TTL_S, SESSION_TTL_S } from "./jwt.js";
import { withKeyLock } from "./ratelimit.js";

export const DRAFT_TTL_S = 24 * 60 * 60; // 24 hours
export const JTI_TTL_S = 60 * 60; // 1 hour

export interface StoredDraft {
  draftId: string;
  view: CVView;
  templates: string[];
  seed: number;
  createdAt: number;
}

export interface MagicLinkRecord {
  draftId: string;
  email: string;
  emailHash: string;
  jti: string;
  createdAt: number;
  expiresAt: number;
}

export interface SessionRecord {
  sid: string;
  draftId: string;
  emailHash: string;
  exportsCount: number;
  createdAt: number;
  expiresAt: number;
}

export async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomToken32(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export function randomId16(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

async function claimOnceAtomic(
  env: Pick<Env, "CV_KV" | "RATE_LIMITER">,
  doName: string,
  kvKey: string,
  ttlS: number,
  nowMs: number,
): Promise<boolean> {
  if (env.RATE_LIMITER) {
    const stub = env.RATE_LIMITER.get(env.RATE_LIMITER.idFromName(doName));
    const res = await stub.fetch("https://ratelimiter.internal/once", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key: kvKey, ttlMs: ttlS * 1000, nowMs }),
    });
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  }
  return withKeyLock(kvKey, async () => {
    const existing = await env.CV_KV.get(kvKey);
    if (existing !== null) return false;
    await env.CV_KV.put(kvKey, "1", { expirationTtl: ttlS });
    return true;
  });
}

/** Single-use JTI guard (atomic DO + KV). */
export async function consumeMagicLinkJti(
  envOrKv: Pick<Env, "CV_KV" | "RATE_LIMITER"> | KVNamespace,
  jti: string,
  nowMs: number = Date.now(),
): Promise<boolean> {
  const env: Pick<Env, "CV_KV" | "RATE_LIMITER"> =
    "CV_KV" in envOrKv ? envOrKv : { CV_KV: envOrKv };
  const key = `used_jti:${jti}`;
  const claimed = await claimOnceAtomic(env, `jti:${jti}`, key, JTI_TTL_S, nowMs);
  if (!claimed) return false;
  if (env.RATE_LIMITER) {
    // Also mirror used_jti in KV for observability/audit parity
    await env.CV_KV.put(key, "1", { expirationTtl: JTI_TTL_S });
  }
  return true;
}

export async function saveDraft(
  kv: KVNamespace,
  draft: Omit<StoredDraft, "draftId" | "createdAt">,
  nowMs: number = Date.now(),
): Promise<StoredDraft> {
  const draftId = randomId16();
  const record: StoredDraft = {
    draftId,
    view: draft.view,
    templates: draft.templates,
    seed: draft.seed,
    createdAt: nowMs,
  };
  await kv.put(`draft:${draftId}`, JSON.stringify(record), { expirationTtl: DRAFT_TTL_S });
  return record;
}

export async function getDraft(kv: KVNamespace, draftId: string): Promise<StoredDraft | null> {
  const raw = await kv.get(`draft:${draftId}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredDraft;
  } catch {
    return null;
  }
}

/**
 * Create a 32-byte random magic-link token and store ONLY its SHA-256 hash in KV (TTL 15 min).
 */
export async function createMagicLink(
  kv: KVNamespace,
  email: string,
  draftId: string,
  nowMs: number = Date.now(),
): Promise<{ rawToken: string; tokenHash: string; jti: string }> {
  const rawToken = randomToken32();
  const tokenHash = await sha256Hex(rawToken);
  const emailHash = await sha256Hex(email.toLowerCase());
  const jti = randomId16();

  const rec: MagicLinkRecord = {
    draftId,
    email: email.toLowerCase(),
    emailHash,
    jti,
    createdAt: nowMs,
    expiresAt: nowMs + MAGIC_LINK_TTL_S * 1000,
  };
  await kv.put(`ml:${tokenHash}`, JSON.stringify(rec), { expirationTtl: MAGIC_LINK_TTL_S });
  return { rawToken, tokenHash, jti };
}

/**
 * Atomically verify & consume a raw magic-link token:
 *  - Hashes rawToken -> looks up `ml:<sha256>`
 *  - Acquires atomic single-use claim in `RateLimiterDO` (or per-key mutex in unit tests) BEFORE releasing session
 *  - Deletes `ml:<sha256>`, enforces 15m expiry, and records single-use `jti`
 */
export async function consumeMagicLink(
  envOrKv: Pick<Env, "CV_KV" | "RATE_LIMITER"> | KVNamespace,
  rawToken: string,
  nowMs: number = Date.now(),
): Promise<{ ok: true; record: MagicLinkRecord } | { ok: false; reason: "not_found" | "expired" | "replayed" }> {
  const env: Pick<Env, "CV_KV" | "RATE_LIMITER"> =
    "CV_KV" in envOrKv ? envOrKv : { CV_KV: envOrKv };

  if (!rawToken || rawToken.length < 20 || rawToken.length > 256) {
    return { ok: false, reason: "not_found" };
  }
  const tokenHash = await sha256Hex(rawToken);
  const key = `ml:${tokenHash}`;
  const raw = await env.CV_KV.get(key);
  if (!raw) return { ok: false, reason: "not_found" };

  // Atomic single-use gate so concurrent /dl/<token> requests can NEVER double-mint sessions
  const claimed = await claimOnceAtomic(env, `ml:${tokenHash}`, `used_ml:${tokenHash}`, JTI_TTL_S, nowMs);
  if (!claimed) {
    return { ok: false, reason: "replayed" };
  }

  // Delete immediately so second use is also rejected at KV lookup
  await env.CV_KV.delete(key);

  let rec: MagicLinkRecord;
  try {
    rec = JSON.parse(raw) as MagicLinkRecord;
  } catch {
    return { ok: false, reason: "not_found" };
  }

  if (rec.expiresAt < nowMs) {
    return { ok: false, reason: "expired" };
  }

  const fresh = await consumeMagicLinkJti(env, rec.jti, nowMs);
  if (!fresh) {
    return { ok: false, reason: "replayed" };
  }

  return { ok: true, record: rec };
}

export async function createSessionRecord(
  kv: KVNamespace,
  draftId: string,
  emailHash: string,
  nowMs: number = Date.now(),
): Promise<SessionRecord> {
  const sid = randomId16();
  const rec: SessionRecord = {
    sid,
    draftId,
    emailHash,
    exportsCount: 0,
    createdAt: nowMs,
    expiresAt: nowMs + SESSION_TTL_S * 1000,
  };
  await kv.put(`sess:${sid}`, JSON.stringify(rec), { expirationTtl: SESSION_TTL_S });
  return rec;
}

export async function getSessionRecord(
  kv: KVNamespace,
  sid: string,
  nowMs: number = Date.now(),
): Promise<SessionRecord | null> {
  const raw = await kv.get(`sess:${sid}`);
  if (!raw) return null;
  try {
    const rec = JSON.parse(raw) as SessionRecord;
    if (rec.expiresAt < nowMs) {
      await kv.delete(`sess:${sid}`);
      return null;
    }
    return rec;
  } catch {
    return null;
  }
}

export async function deleteDraftAndSession(
  kv: KVNamespace,
  sid: string | undefined,
  draftId: string | undefined,
): Promise<void> {
  const ops: Promise<void>[] = [];
  if (sid) ops.push(kv.delete(`sess:${sid}`));
  if (draftId) ops.push(kv.delete(`draft:${draftId}`));
  await Promise.all(ops);
}
