/**
 * Server-side magic-link email sender via Resend REST API (fetch, zero SDK).
 *
 * In dev mode (DEV_MODE === "1" or missing RESEND_API_KEY in local dev), logs the link
 * instead of calling Resend — never sends real email during local tests.
 */
import { escapeHtml } from "@regularcv/schema";
import type { Env } from "./env.js";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_FROM = "regularcv.com <noreply@regularcv.com>";

export interface SendMagicLinkInput {
  to: string;
  link: string;
}

export interface EmailSenderDeps {
  fetchFn?: typeof fetch;
  log?: (message: string) => void;
}

export type SendMagicLinkResult =
  | { ok: true; id: string; devLogged?: boolean }
  | { ok: false; reason: "no_api_key" | "send_failed"; detail?: string };

function buildHtml(link: string): string {
  return `<!doctype html>
<html><body style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:480px;margin:32px auto;padding:0 16px;color:#1e1915;line-height:1.5;">
  <h2 style="font-size:17px;font-weight:700;margin:0 0 14px;">Your regularcv.com download link</h2>
  <p style="margin:0 0 16px;">Open the link below to unlock clean HTML, JSON Resume, and recipe exports for your CV draft. The link expires in 15 minutes and works once.</p>
  <p style="margin:0 0 22px;"><a href="${escapeHtml(link)}" style="display:inline-block;background:#1e1915;color:#f7f4ec;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;">Unlock CV downloads</a></p>
  <p style="margin:0 0 8px;color:#555;font-size:13px;">Or paste this URL into your browser:</p>
  <p style="margin:0 0 22px;font-size:12px;color:#555;word-break:break-all;">${escapeHtml(link)}</p>
  <p style="margin:0;color:#777;font-size:12px;">Your draft is deleted automatically after 24 hours, or immediately when you click Forget me. If you did not request this link, ignore this email.</p>
</body></html>`;
}

function buildText(link: string): string {
  return [
    "Your regularcv.com download link",
    "",
    "Open the link below to unlock clean HTML, JSON Resume, and recipe exports for your CV draft.",
    "It expires in 15 minutes and works once.",
    "",
    link,
    "",
    "Your draft expires automatically after 24 hours, or immediately via Forget me.",
    "If you did not request this, you can ignore this email.",
  ].join("\n");
}

export async function sendMagicLinkEmail(
  env: Pick<Env, "RESEND_API_KEY" | "MAIL_FROM" | "DEV_MODE">,
  input: SendMagicLinkInput,
  deps: EmailSenderDeps = {},
): Promise<SendMagicLinkResult> {
  const { fetchFn = fetch, log = console.log } = deps;

  if (env.DEV_MODE === "1") {
    log(`[regularcv/dev-magic-link] to=${input.to} link=${input.link}`);
    return { ok: true, id: "dev-logged", devLogged: true };
  }

  const apiKey = env.RESEND_API_KEY;
  if (!apiKey || apiKey === "TBD") {
    return { ok: false, reason: "no_api_key" };
  }

  const body = {
    from: env.MAIL_FROM || DEFAULT_FROM,
    to: [input.to],
    subject: "Your regularcv.com CV download link",
    html: buildHtml(input.link),
    text: buildText(input.link),
  };

  let res: Response;
  try {
    res = await fetchFn(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    return {
      ok: false,
      reason: "send_failed",
      detail: err instanceof Error ? err.message : String(err),
    };
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return {
      ok: false,
      reason: "send_failed",
      detail: `${res.status} ${text.slice(0, 240)}`,
    };
  }

  let id = "unknown";
  try {
    const j = (await res.json()) as { id?: string };
    if (typeof j.id === "string") id = j.id;
  } catch {
    /* keep fallback id */
  }
  return { ok: true, id };
}
