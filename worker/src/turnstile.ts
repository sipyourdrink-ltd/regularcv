/**
 * Server-side Cloudflare Turnstile verification for POST /api/link.
 * Runs only when the Worker has a TURNSTILE_SECRET_KEY secret.
 * Fails closed on missing/oversized/rejected tokens (403) and upstream errors (503).
 * Stores neither the token nor the client IP.
 */

export const TURNSTILE_SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
export const MAX_TURNSTILE_TOKEN_CHARS = 2048;
export const TURNSTILE_EXPECTED_ACTION = "link";
export const TURNSTILE_SITEVERIFY_TIMEOUT_MS = 8_000;

/**
 * Cloudflare's dummy secrets (1x… pass, 2x… fail, 3x… token spent) answer without an action.
 * A real secret always echoes the widget's action, so only the dummy secrets may omit it.
 */
const TURNSTILE_TEST_SECRET = /^[123]x0{31}AA$/;

export const TURNSTILE_REJECTED_ERROR = "Bot check failed. Reload the page and try again.";
export const TURNSTILE_UNAVAILABLE_ERROR = "Bot check is unavailable right now. Try again in a minute.";

export interface TurnstileVerifyParams {
  secret: string;
  token: unknown;
  remoteip?: string;
  expectedHostname?: string;
  expectedAction?: string;
}

export type TurnstileVerifyResult =
  | { ok: true }
  | { ok: false; status: 403 | 503; error: string };

interface SiteverifyPayload {
  success?: unknown;
  hostname?: unknown;
  action?: unknown;
}

export async function verifyTurnstile(params: TurnstileVerifyParams): Promise<TurnstileVerifyResult> {
  const { secret, token, remoteip, expectedHostname, expectedAction = TURNSTILE_EXPECTED_ACTION } = params;

  if (typeof token !== "string") {
    return { ok: false, status: 403, error: TURNSTILE_REJECTED_ERROR };
  }
  const trimmed = token.trim();
  if (!trimmed || trimmed.length > MAX_TURNSTILE_TOKEN_CHARS) {
    return { ok: false, status: 403, error: TURNSTILE_REJECTED_ERROR };
  }

  const form = new URLSearchParams();
  form.set("secret", secret);
  form.set("response", trimmed);
  if (remoteip) {
    form.set("remoteip", remoteip);
  }

  let res: Response;
  try {
    res = await fetch(TURNSTILE_SITEVERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(TURNSTILE_SITEVERIFY_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, status: 503, error: TURNSTILE_UNAVAILABLE_ERROR };
  }

  if (res.status !== 200) {
    return { ok: false, status: 503, error: TURNSTILE_UNAVAILABLE_ERROR };
  }

  let payload: SiteverifyPayload;
  try {
    payload = (await res.json()) as SiteverifyPayload;
  } catch {
    return { ok: false, status: 503, error: TURNSTILE_UNAVAILABLE_ERROR };
  }

  if (!payload || typeof payload !== "object") {
    return { ok: false, status: 503, error: TURNSTILE_UNAVAILABLE_ERROR };
  }

  if (payload.success !== true) {
    return { ok: false, status: 403, error: TURNSTILE_REJECTED_ERROR };
  }

  if (expectedHostname && payload.hostname !== expectedHostname) {
    return { ok: false, status: 403, error: TURNSTILE_REJECTED_ERROR };
  }

  const action = typeof payload.action === "string" ? payload.action : "";
  const actionMayBeEmpty = TURNSTILE_TEST_SECRET.test(secret);
  if (action !== expectedAction && !(actionMayBeEmpty && action === "")) {
    return { ok: false, status: 403, error: TURNSTILE_REJECTED_ERROR };
  }

  return { ok: true };
}
