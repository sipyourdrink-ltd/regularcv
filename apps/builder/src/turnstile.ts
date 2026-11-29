/// <reference types="vite/client" />
/**
 * Lazy-loaded Cloudflare Turnstile controller for the download-link step (Step 4).
 * Rendered with `appearance: "interaction-only"`: invisible for most visitors; a widget in
 * Managed mode shows a checkbox only when Cloudflare is unsure about the visitor.
 * Never loads https://challenges.cloudflare.com on the home page or the earlier steps.
 * Off when VITE_TURNSTILE_SITE_KEY is empty or missing (the default in this repository):
 * the step then never loads the script and sends no token.
 */

export const TURNSTILE_SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
export const TURNSTILE_ACTION = "link";
export const TURNSTILE_CLIENT_ERROR =
  "The bot check could not run. Try again or allow challenges.cloudflare.com.";

interface TurnstileApi {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      execution?: "render" | "execute";
      appearance?: "always" | "execute" | "interaction-only";
      callback?: (token: string) => void;
      "error-callback"?: (code?: string) => void;
      "expired-callback"?: () => void;
      "timeout-callback"?: () => void;
      "before-interactive-callback"?: () => void;
      "after-interactive-callback"?: () => void;
    },
  ): string;
  execute(containerOrWidgetId: HTMLElement | string): void;
  reset(containerOrWidgetId?: HTMLElement | string): void;
  remove(containerOrWidgetId: HTMLElement | string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export function getTurnstileSiteKey(): string {
  const raw = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  return typeof raw === "string" ? raw.trim() : "";
}

let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstileScript(timeoutMs = 10_000): Promise<TurnstileApi> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.reject(new Error("Turnstile requires a browser environment"));
  }
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      fn();
    };

    const timer = window.setTimeout(() => {
      scriptPromise = null;
      finish(() => reject(new Error("Turnstile script load timed out")));
    }, timeoutMs);

    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile-script="1"]');
    if (existing) {
      const checkReady = () => {
        if (window.turnstile) finish(() => resolve(window.turnstile!));
      };
      existing.addEventListener("load", checkReady, { once: true });
      existing.addEventListener(
        "error",
        () => {
          scriptPromise = null;
          finish(() => reject(new Error("Turnstile script failed to load")));
        },
        { once: true },
      );
      checkReady();
      return;
    }

    const s = document.createElement("script");
    s.src = TURNSTILE_SCRIPT_URL;
    s.async = true;
    s.defer = true;
    s.setAttribute("data-turnstile-script", "1");
    s.addEventListener(
      "load",
      () => {
        if (window.turnstile) {
          finish(() => resolve(window.turnstile!));
        } else {
          scriptPromise = null;
          finish(() => reject(new Error("Turnstile API unavailable after script load")));
        }
      },
      { once: true },
    );
    s.addEventListener(
      "error",
      () => {
        scriptPromise = null;
        s.remove();
        finish(() => reject(new Error("Turnstile script blocked or failed to load")));
      },
      { once: true },
    );
    document.head.appendChild(s);
  });

  return scriptPromise;
}

export interface TurnstileWidgetHandle {
  execute(timeoutMs?: number): Promise<string>;
  reset(): void;
  destroy(): void;
}

export interface TurnstileWidgetHooks {
  /** `true` when Cloudflare shows the checkbox (Managed mode only), `false` once it is gone. */
  onInteractive?(shown: boolean): void;
}

/**
 * Mount one Turnstile widget (`execution: "execute"`, `appearance: "interaction-only"`,
 * `action: "link"`) into `container`. Preloads the script when the step mounts so submit is fast,
 * and resets after every attempt.
 *
 * `execute()` gives up after `timeoutMs`, except while Cloudflare asks the visitor to tick a box:
 * a person may need longer than that, so the limit pauses until the checkbox is answered
 * (Turnstile's own `timeout-callback` still ends an abandoned checkbox), then starts again.
 * The host stays `aria-hidden` except while the checkbox is shown.
 */
export function mountTurnstileWidget(
  container: HTMLElement,
  sitekey: string,
  hooks: TurnstileWidgetHooks = {},
): TurnstileWidgetHandle {
  let api: TurnstileApi | null = null;
  let widgetId: string | null = null;
  let destroyed = false;
  let pendingResolve: ((token: string) => void) | null = null;
  let pendingReject: ((err: Error) => void) | null = null;
  let pendingTimer: number | null = null;
  let pendingTimeoutMs = 15_000;

  const stopTimer = () => {
    if (pendingTimer !== null) {
      window.clearTimeout(pendingTimer);
      pendingTimer = null;
    }
  };

  const clearPending = () => {
    stopTimer();
    pendingResolve = null;
    pendingReject = null;
  };

  const failPending = (reason: string) => {
    const rej = pendingReject;
    clearPending();
    if (rej) rej(new Error(reason));
  };

  const startTimer = () => {
    stopTimer();
    pendingTimer = window.setTimeout(() => {
      failPending("Turnstile execute timed out");
      reset();
    }, pendingTimeoutMs);
  };

  const setInteractive = (shown: boolean) => {
    if (shown) {
      container.removeAttribute("aria-hidden");
    } else {
      container.setAttribute("aria-hidden", "true");
    }
    // Only an attempt the visitor started gets the hint; a box that appears on its own
    // (for example after Turnstile's automatic retry) cannot send anything.
    if (pendingReject) hooks.onInteractive?.(shown);
  };

  const ensureRendered = async (): Promise<{ api: TurnstileApi; widgetId: string }> => {
    if (destroyed) throw new Error("Turnstile widget destroyed");
    if (!api) {
      api = await loadTurnstileScript();
    }
    if (destroyed) throw new Error("Turnstile widget destroyed");
    if (!widgetId) {
      widgetId = api.render(container, {
        sitekey,
        action: TURNSTILE_ACTION,
        execution: "execute",
        appearance: "interaction-only",
        callback(token: string) {
          const res = pendingResolve;
          clearPending();
          if (res) res(token);
        },
        "error-callback"(code?: string) {
          failPending(`Turnstile error: ${code ?? "unknown"}`);
        },
        "expired-callback"() {
          failPending("Turnstile token expired");
          reset();
        },
        "timeout-callback"() {
          failPending("Turnstile challenge timed out");
        },
        "before-interactive-callback"() {
          stopTimer();
          setInteractive(true);
        },
        "after-interactive-callback"() {
          setInteractive(false);
          if (pendingReject) startTimer();
        },
      });
    }
    return { api, widgetId };
  };

  // Preload and render when the step mounts (silent on preload failure; surfaced on submit)
  void ensureRendered().catch(() => {});

  const reset = () => {
    container.setAttribute("aria-hidden", "true");
    if (api && widgetId) {
      try {
        api.reset(widgetId);
      } catch {}
    }
  };

  const execute = async (timeoutMs = 15_000): Promise<string> => {
    const rendered = await ensureRendered();
    return new Promise<string>((resolve, reject) => {
      failPending("Superseded by a newer attempt");
      pendingResolve = resolve;
      pendingReject = reject;
      pendingTimeoutMs = timeoutMs;
      startTimer();
      try {
        rendered.api.execute(rendered.widgetId);
      } catch (err) {
        failPending(err instanceof Error ? err.message : "Turnstile execute threw");
      }
    });
  };

  const destroy = () => {
    destroyed = true;
    failPending("Turnstile widget unmounted");
    if (api && widgetId) {
      try {
        api.remove(widgetId);
      } catch {}
    }
    widgetId = null;
  };

  return { execute, reset, destroy };
}
