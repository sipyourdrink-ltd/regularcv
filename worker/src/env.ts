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
}
