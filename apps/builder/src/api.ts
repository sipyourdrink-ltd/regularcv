import type { CVView, TemplateMeta } from "@regularcv/schema";

export interface SessionInfo {
  authenticated: boolean;
  draft?: {
    draftId: string;
    name: string;
    role: string;
    templates: string[];
    seed: number;
    expiresInMinutes: number;
  };
  exportsRemaining?: number;
}

export async function fetchTemplates(): Promise<TemplateMeta[]> {
  const res = await fetch("/api/templates", { credentials: "same-origin" });
  if (!res.ok) throw new Error(`Failed to load templates (${res.status})`);
  const data = (await res.json()) as { templates: TemplateMeta[] };
  return data.templates;
}

export async function fetchWatermarkedPreview(
  templateId: string,
  view: CVView,
  seed: number,
  signal?: AbortSignal,
): Promise<string> {
  const res = await fetch("/api/preview", {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ templateId, view, seed }),
    signal,
  });
  if (!res.ok) {
    throw new Error(`Preview failed (${res.status})`);
  }
  return res.text();
}

export async function requestMagicLink(
  email: string,
  draft: { view: CVView; templates: string[]; seed: number },
  turnstileToken?: string,
): Promise<{ ok: boolean; message: string; status: number }> {
  const payload: {
    email: string;
    draft: { view: CVView; templates: string[]; seed: number };
    turnstileToken?: string;
  } = { email, draft };
  if (turnstileToken !== undefined) {
    payload.turnstileToken = turnstileToken;
  }
  const res = await fetch("/api/link", {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; error?: string };
  if (res.status === 202 || res.ok) {
    return {
      ok: true,
      status: res.status,
      message:
        data.message ||
        "If that address can receive mail, a single-use download link is on its way. It expires in 15 minutes.",
    };
  }
  return { ok: false, status: res.status, message: data.error || `Request failed (${res.status})` };
}

export async function fetchSession(): Promise<SessionInfo> {
  const res = await fetch("/api/session", { credentials: "same-origin" });
  if (!res.ok) return { authenticated: false };
  return (await res.json()) as SessionInfo;
}

export async function forgetSession(): Promise<void> {
  await fetch("/api/session", {
    method: "DELETE",
    credentials: "same-origin",
  }).catch(() => {});
}
