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
export const TURNSTILE_TIMEOUT_ERROR = "The check timed out before the box was ticked. Try again.";

/** How long a visitor may take to tick Cloudflare's checkbox before the attempt ends. */
export const TURNSTILE_INTERACTIVE_LIMIT_MS = 300_000;

/** Rejection reason when Cloudflare's checkbox was not answered in time. */
export class TurnstileTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TurnstileTimeoutError";
  }
}

/** Text to show a visitor for a failed `execute()`. */
export function turnstileErrorMessage(err: unknown): string {
  return err instanceof TurnstileTimeoutError ? TURNSTILE_TIMEOUT_ERROR : TURNSTILE_CLIENT_ERROR;
}

interface TurnstileApi {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      execution?: "render" | "execute";
      appearance?: "always" | "execute" | "interaction-only";
      retry?: "auto" | "never";
      "refresh-expired"?: "auto" | "manual" | "never";
      "refresh-timeout"?: "auto" | "manual" | "never";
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
  /**
   * Run one check and resolve with its token. Gives up after `timeoutMs` while no checkbox is
   * shown, and after `interactiveTimeoutMs` while Cloudflare shows one.
   */
  execute(timeoutMs?: number, interactiveTimeoutMs?: number): Promise<string>;
  /** Ends a pending attempt, hides the host and clears the widget so it can run again. */
  reset(): void;
  destroy(): void;
}

export interface TurnstileWidgetHooks {
  /** `true` when Cloudflare shows the checkbox (Managed mode only), `false` once it is gone. */
  onInteractive?(shown: boolean): void;
}

/**
 * Mount one Turnstile widget (`execution: "execute"`, `appearance: "interaction-only"`,
 * `action: "link"`) into `container`. Preloads the script when the step mounts so submit is fast.
 *
 * Every check is one the visitor started with `execute()`: automatic retry, token refresh and
 * timeout refresh are off, and a widget that has already run is reset before it runs again.
 *
 * `execute()` gives up after `timeoutMs`. While Cloudflare asks the visitor to tick a box, a
 * person may need longer, so the limit becomes `interactiveTimeoutMs`; once the box is answered
 * the short limit starts again. Every way an attempt ends settles it exactly once.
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
  // Set once the widget has run or reported anything since the last reset. A token is single-use
  // and Turnstile ignores execute() on a widget that already ran, so it needs api.reset() first.
  let dirty = false;
  let pendingResolve: ((token: string) => void) | null = null;
  let pendingReject: ((err: Error) => void) | null = null;
  let pendingTimer: number | null = null;
  let pendingTimeoutMs = 15_000;
  let pendingInteractiveTimeoutMs = TURNSTILE_INTERACTIVE_LIMIT_MS;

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

  const failPending = (reason: string, timedOut = false) => {
    const rej = pendingReject;
    clearPending();
    if (rej) rej(timedOut ? new TurnstileTimeoutError(reason) : new Error(reason));
  };

  const hide = () => {
    container.setAttribute("aria-hidden", "true");
  };

  const reset = () => {
    failPending("Turnstile widget reset");
    hide();
    if (api && widgetId && dirty) {
      try {
        api.reset(widgetId);
      } catch {}
    }
    dirty = false;
  };

  const startTimer = (interactive: boolean) => {
    stopTimer();
    pendingTimer = window.setTimeout(
      () => {
        failPending(interactive ? "Turnstile checkbox timed out" : "Turnstile execute timed out", interactive);
        reset();
      },
      interactive ? pendingInteractiveTimeoutMs : pendingTimeoutMs,
    );
  };

  const setInteractive = (shown: boolean) => {
    if (shown) {
      container.removeAttribute("aria-hidden");
    } else {
      hide();
    }
    // Only an attempt the visitor started gets the hint; a box shown for nobody cannot send anything.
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
        retry: "never",
        "refresh-expired": "never",
        "refresh-timeout": "never",
        callback(token: string) {
          dirty = true;
          const res = pendingResolve;
          clearPending();
          if (res) res(token);
        },
        "error-callback"(code?: string) {
          // Returning nothing lets Turnstile log the code to the console, which helps diagnose it.
          dirty = true;
          failPending(`Turnstile error: ${code ?? "unknown"}`);
          hide();
        },
        "expired-callback"() {
          dirty = true;
          failPending("Turnstile token expired");
          reset();
        },
        "timeout-callback"() {
          dirty = true;
          failPending("Turnstile challenge timed out", true);
          hide();
        },
        "before-interactive-callback"() {
          dirty = true;
          if (pendingReject) startTimer(true);
          setInteractive(true);
        },
        "after-interactive-callback"() {
          dirty = true;
          setInteractive(false);
          if (pendingReject) startTimer(false);
        },
      });
    }
    return { api, widgetId };
  };

  // Preload and render when the step mounts (silent on preload failure; surfaced on submit)
  void ensureRendered().catch(() => {});

  const execute = async (
    timeoutMs = 15_000,
    interactiveTimeoutMs = TURNSTILE_INTERACTIVE_LIMIT_MS,
  ): Promise<string> => {
    const rendered = await ensureRendered();
    return new Promise<string>((resolve, reject) => {
      failPending("Superseded by a newer attempt");
      if (dirty) reset();
      pendingResolve = resolve;
      pendingReject = reject;
      pendingTimeoutMs = timeoutMs;
      pendingInteractiveTimeoutMs = interactiveTimeoutMs;
      startTimer(false);
      dirty = true;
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
