export interface Env {
  CV_KV: KVNamespace;
  RATE_LIMITER?: DurableObjectNamespace;
  ASSETS?: Fetcher;
  JWT_SHARED_SECRET: string;
  RESEND_API_KEY?: string;
  MAIL_FROM?: string;
  APP_ORIGIN?: string;
  /** Set to "1" in local dev (.dev.vars) to log magic links instead of calling Resend. */
  DEV_MODE?: string;
  JWT_LEEWAY_SECONDS?: string;
  /** Optional Cloudflare Turnstile secret key. When set, POST /api/link requires a valid turnstileToken. */
  TURNSTILE_SECRET_KEY?: string;
  /**
   * Hostname the Turnstile widget runs on, without scheme (Cloudflare's test keys report "example.com").
   * Compared with the siteverify answer only when TURNSTILE_SECRET_KEY is set; empty skips the hostname check.
   */
  TURNSTILE_EXPECTED_HOSTNAME?: string;
}
