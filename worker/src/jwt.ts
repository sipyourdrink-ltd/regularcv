/**
 * HS256 JWT sign/verify using the Web Crypto API.
 * into Cloudflare Worker runtime (parameterized by env.JWT_SHARED_SECRET, 30m session bound to draftId).
 */

const ALGORITHM = "HS256";
const ISSUER = "regularcv.com";
export const SESSION_TTL_S = 30 * 60; // 30 minutes (bound to draftId)
export const MAGIC_LINK_TTL_S = 15 * 60; // 15 minutes

export type TokenPurpose = "magic_link" | "session";

export interface JwtClaims {
  sub: string; // email (or hashed subject)
  email: string;
  purpose: TokenPurpose;
  iat: number;
  exp: number;
  iss: string;
  /** Random nonce for replay defence. */
  jti?: string;
  /** Draft ID bound to this magic link or session. */
  draftId: string;
  /** Server-side session ID stored in KV so Forget Me can revoke immediately. */
  sid?: string;
  /** Optional safe redirect path. */
  next?: string;
}

function assertSecret(secret: string | undefined): string {
  if (!secret || secret === "TBD" || secret.length < 16) {
    throw new Error(
      "JWT_SHARED_SECRET is unset or placeholder; refusing to sign / verify tokens",
    );
  }
  return secret;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(assertSecret(secret)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export function base64UrlEncode(bytes: Uint8Array | string): string {
  const buf = typeof bytes === "string" ? new TextEncoder().encode(bytes) : bytes;
  let bin = "";
  for (let i = 0; i < buf.byteLength; i += 1) {
    bin += String.fromCharCode(buf[i]!);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function base64UrlDecode(part: string): Uint8Array {
  const pad = part.length % 4 === 0 ? "" : "=".repeat(4 - (part.length % 4));
  const b64 = (part + pad).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

async function signJwt(claims: JwtClaims, secret: string): Promise<string> {
  const header = { alg: ALGORITHM, typ: "JWT" };
  const headerStr = base64UrlEncode(JSON.stringify(header));
  const payloadStr = base64UrlEncode(JSON.stringify(claims));
  const data = `${headerStr}.${payloadStr}`;
  const key = await importHmacKey(secret);
  const sigBuf = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  const sigStr = base64UrlEncode(new Uint8Array(sigBuf));
  return `${data}.${sigStr}`;
}

export async function signMagicLink(
  email: string,
  draftId: string,
  secret: string,
  next: string | null = "/download",
  nowS: number = Math.floor(Date.now() / 1000),
): Promise<{ token: string; jti: string }> {
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const jti = base64UrlEncode(nonceBytes);
  const token = await signJwt(
    {
      sub: email,
      email,
      purpose: "magic_link",
      iat: nowS,
      exp: nowS + MAGIC_LINK_TTL_S,
      iss: ISSUER,
      jti,
      draftId,
      next: next ?? undefined,
    },
    secret,
  );
  return { token, jti };
}

export async function signSession(
  email: string,
  draftId: string,
  sid: string,
  secret: string,
  nowS: number = Math.floor(Date.now() / 1000),
): Promise<string> {
  return signJwt(
    {
      sub: email,
      email,
      purpose: "session",
      iat: nowS,
      exp: nowS + SESSION_TTL_S,
      iss: ISSUER,
      draftId,
      sid,
    },
    secret,
  );
}

export type VerifyResult =
  | { ok: true; claims: JwtClaims }
  | {
      ok: false;
      reason:
        | "malformed"
        | "bad_signature"
        | "expired"
        | "no_secret"
        | "wrong_issuer"
        | "wrong_purpose";
    };

export async function verifyJwt(
  token: string,
  expectedPurpose: TokenPurpose,
  secret: string | undefined,
  opts?: { nowS?: number; leewayS?: number },
): Promise<VerifyResult> {
  let validSecret: string;
  try {
    validSecret = assertSecret(secret);
  } catch {
    return { ok: false, reason: "no_secret" };
  }

  const parts = token.split(".");
  if (parts.length !== 3) return { ok: false, reason: "malformed" };

  let claims: JwtClaims;
  try {
    const headerBytes = base64UrlDecode(parts[0]!);
    const header = JSON.parse(new TextDecoder().decode(headerBytes)) as { alg?: string };
    if (header.alg !== ALGORITHM) return { ok: false, reason: "malformed" };
    const payloadBytes = base64UrlDecode(parts[1]!);
    claims = JSON.parse(new TextDecoder().decode(payloadBytes)) as JwtClaims;
  } catch {
    return { ok: false, reason: "malformed" };
  }

  let valid = false;
  try {
    const key = await importHmacKey(validSecret);
    const sigBytes = base64UrlDecode(parts[2]!);
    const sig = new ArrayBuffer(sigBytes.byteLength);
    new Uint8Array(sig).set(sigBytes);
    const dataBytes = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const data = new ArrayBuffer(dataBytes.byteLength);
    new Uint8Array(data).set(dataBytes);
    valid = await crypto.subtle.verify("HMAC", key, sig, data);
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (!valid) return { ok: false, reason: "bad_signature" };

  if (claims.iss !== ISSUER) return { ok: false, reason: "wrong_issuer" };
  if (claims.purpose !== expectedPurpose) {
    return { ok: false, reason: "wrong_purpose" };
  }

  const leewayRaw = opts?.leewayS ?? 30;
  const leeway = Number.isFinite(leewayRaw)
    ? Math.min(600, Math.max(0, Math.floor(leewayRaw)))
    : 30;
  const now = opts?.nowS ?? Math.floor(Date.now() / 1000);
  if (typeof claims.exp === "number" && claims.exp + leeway < now) {
    return { ok: false, reason: "expired" };
  }

  return { ok: true, claims };
}

export const SESSION_COOKIE_MAX_AGE_S = SESSION_TTL_S;
