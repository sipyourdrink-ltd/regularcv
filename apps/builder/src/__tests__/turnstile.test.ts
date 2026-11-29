import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  getTurnstileSiteKey,
  mountTurnstileWidget,
  TURNSTILE_CLIENT_ERROR,
  TURNSTILE_TIMEOUT_ERROR,
  TurnstileTimeoutError,
  turnstileErrorMessage,
} from "../turnstile.js";

type RenderOptions = Record<string, unknown> & {
  callback(token: string): void;
  "error-callback"(code?: string): void;
  "expired-callback"(): void;
  "timeout-callback"(): void;
  "before-interactive-callback"(): void;
  "after-interactive-callback"(): void;
};

interface FakeHost {
  attrs: Map<string, string>;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  getAttribute(name: string): string | null;
}

function fakeHost(): FakeHost {
  const attrs = new Map<string, string>([["aria-hidden", "true"]]);
  return {
    attrs,
    setAttribute: (name, value) => void attrs.set(name, value),
    removeAttribute: (name) => void attrs.delete(name),
    getAttribute: (name) => attrs.get(name) ?? null,
  };
}

let options: RenderOptions | null = null;
const api = {
  render: vi.fn((_host: unknown, opts: RenderOptions) => {
    options = opts;
    return "widget-1";
  }),
  execute: vi.fn(),
  reset: vi.fn(),
  remove: vi.fn(),
};

function settledFlag(promise: Promise<unknown>): () => boolean {
  let settled = false;
  promise.then(
    () => (settled = true),
    () => (settled = true),
  );
  return () => settled;
}

/** The error an attempt rejected with (TurnstileTimeoutError for an unanswered checkbox). */
async function rejection(promise: Promise<unknown>): Promise<Error> {
  try {
    await promise;
  } catch (err) {
    return err as Error;
  }
  throw new Error("expected the attempt to reject");
}

beforeEach(() => {
  vi.useFakeTimers();
  options = null;
  api.render.mockClear();
  api.execute.mockClear();
  api.reset.mockClear();
  api.remove.mockClear();
  vi.stubGlobal("document", {});
  vi.stubGlobal("window", {
    turnstile: api,
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
    clearTimeout: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("getTurnstileSiteKey", () => {
  test("an empty or blank VITE_TURNSTILE_SITE_KEY turns Turnstile off", () => {
    vi.stubEnv("VITE_TURNSTILE_SITE_KEY", "");
    expect(getTurnstileSiteKey()).toBe("");
    vi.stubEnv("VITE_TURNSTILE_SITE_KEY", "   ");
    expect(getTurnstileSiteKey()).toBe("");
  });

  test("a set key is returned trimmed", () => {
    vi.stubEnv("VITE_TURNSTILE_SITE_KEY", " 1x00000000000000000000AA ");
    expect(getTurnstileSiteKey()).toBe("1x00000000000000000000AA");
  });

  test("the committed apps/builder/.env.production ships an empty site key", () => {
    const text = readFileSync(new URL("../../.env.production", import.meta.url), "utf8");
    const lines = text.split(/\r?\n/).filter((line) => /^\s*VITE_TURNSTILE_SITE_KEY\s*=/.test(line));
    expect(lines).toHaveLength(1);
    expect(lines[0]!.slice(lines[0]!.indexOf("=") + 1).trim()).toBe("");
  });
});

describe("mountTurnstileWidget", () => {
  test("renders interaction-only with action link", async () => {
    mountTurnstileWidget(fakeHost() as unknown as HTMLElement, "sitekey");
    await vi.advanceTimersByTimeAsync(0);
    expect(api.render).toHaveBeenCalledTimes(1);
    expect(options).toMatchObject({ execution: "execute", appearance: "interaction-only", action: "link" });
  });

  test("Turnstile never retries or refreshes on its own", async () => {
    mountTurnstileWidget(fakeHost() as unknown as HTMLElement, "sitekey");
    await vi.advanceTimersByTimeAsync(0);
    expect(options).toMatchObject({ retry: "never", "refresh-expired": "never", "refresh-timeout": "never" });
  });

  test("execute gives up after the limit when no checkbox appears", async () => {
    const widget = mountTurnstileWidget(fakeHost() as unknown as HTMLElement, "sitekey");
    const attempt = widget.execute(1_000);
    const failed = expect(attempt).rejects.toThrow("Turnstile execute timed out");
    await vi.advanceTimersByTimeAsync(1_000);
    await failed;
    expect(api.reset).toHaveBeenCalled();
  });

  test("the limit pauses while the checkbox is shown, and the token still arrives", async () => {
    const host = fakeHost();
    const onInteractive = vi.fn();
    const widget = mountTurnstileWidget(host as unknown as HTMLElement, "sitekey", { onInteractive });
    const attempt = widget.execute(1_000);
    const isSettled = settledFlag(attempt);
    await vi.advanceTimersByTimeAsync(0);

    options!["before-interactive-callback"]();
    expect(onInteractive).toHaveBeenLastCalledWith(true);
    expect(host.getAttribute("aria-hidden")).toBeNull();

    await vi.advanceTimersByTimeAsync(60_000);
    expect(isSettled()).toBe(false);

    options!["after-interactive-callback"]();
    expect(onInteractive).toHaveBeenLastCalledWith(false);
    expect(host.getAttribute("aria-hidden")).toBe("true");

    options!.callback("token-1");
    await expect(attempt).resolves.toBe("token-1");
  });

  test("the limit starts again once the checkbox is answered", async () => {
    const widget = mountTurnstileWidget(fakeHost() as unknown as HTMLElement, "sitekey");
    const attempt = widget.execute(1_000);
    const failed = expect(attempt).rejects.toThrow("Turnstile execute timed out");
    await vi.advanceTimersByTimeAsync(0);
    options!["before-interactive-callback"]();
    await vi.advanceTimersByTimeAsync(5_000);
    options!["after-interactive-callback"]();
    await vi.advanceTimersByTimeAsync(1_000);
    await failed;
  });

  test("a checkbox Cloudflare never answers still ends the attempt, as a timeout", async () => {
    const host = fakeHost();
    const widget = mountTurnstileWidget(host as unknown as HTMLElement, "sitekey");
    const attempt = widget.execute(1_000, 10_000);
    const isSettled = settledFlag(attempt);
    await vi.advanceTimersByTimeAsync(0);
    options!["before-interactive-callback"]();

    await vi.advanceTimersByTimeAsync(9_999);
    expect(isSettled()).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    const err = await rejection(attempt);
    expect(err).toBeInstanceOf(TurnstileTimeoutError);
    expect(host.getAttribute("aria-hidden")).toBe("true");
    expect(api.reset).toHaveBeenCalledWith("widget-1");
  });

  test("timeout-callback while the checkbox is shown ends the attempt as a timeout and hides the host", async () => {
    const host = fakeHost();
    const onInteractive = vi.fn();
    const widget = mountTurnstileWidget(host as unknown as HTMLElement, "sitekey", { onInteractive });
    const attempt = widget.execute(1_000);
    await vi.advanceTimersByTimeAsync(0);
    options!["before-interactive-callback"]();

    options!["timeout-callback"]();
    const err = await rejection(attempt);
    expect(err).toBeInstanceOf(TurnstileTimeoutError);
    expect(host.getAttribute("aria-hidden")).toBe("true");
    // The hint is not swapped for "Sending…" on the way out; the caller shows the timeout text.
    expect(onInteractive.mock.calls).toEqual([[true]]);
  });

  test("error-callback while the checkbox is shown ends the attempt and hides the host", async () => {
    const host = fakeHost();
    const widget = mountTurnstileWidget(host as unknown as HTMLElement, "sitekey");
    const attempt = widget.execute(1_000);
    await vi.advanceTimersByTimeAsync(0);
    options!["before-interactive-callback"]();

    options!["error-callback"]("300010");
    const err = await rejection(attempt);
    expect(err).not.toBeInstanceOf(TurnstileTimeoutError);
    expect(err.message).toContain("300010");
    expect(host.getAttribute("aria-hidden")).toBe("true");
  });

  test("destroy while the checkbox is shown ends the attempt", async () => {
    const widget = mountTurnstileWidget(fakeHost() as unknown as HTMLElement, "sitekey");
    const attempt = widget.execute(1_000);
    await vi.advanceTimersByTimeAsync(0);
    options!["before-interactive-callback"]();

    widget.destroy();
    await expect(attempt).rejects.toThrow("Turnstile widget unmounted");
    expect(api.remove).toHaveBeenCalledWith("widget-1");
  });

  test("reset during an attempt ends it instead of leaving it pending", async () => {
    const widget = mountTurnstileWidget(fakeHost() as unknown as HTMLElement, "sitekey");
    const attempt = widget.execute(1_000);
    await vi.advanceTimersByTimeAsync(0);
    widget.reset();
    await expect(attempt).rejects.toThrow("Turnstile widget reset");
  });

  test("a widget that already ran is reset before it runs again", async () => {
    const widget = mountTurnstileWidget(fakeHost() as unknown as HTMLElement, "sitekey");
    const first = widget.execute(1_000);
    await vi.advanceTimersByTimeAsync(0);
    options!.callback("token-1");
    await expect(first).resolves.toBe("token-1");
    expect(api.reset).not.toHaveBeenCalled();

    const second = widget.execute(1_000);
    await vi.advanceTimersByTimeAsync(0);
    expect(api.reset).toHaveBeenCalledTimes(1);
    expect(api.execute).toHaveBeenCalledTimes(2);
    expect(api.reset.mock.invocationCallOrder[0]).toBeLessThan(api.execute.mock.invocationCallOrder[1]!);
    options!.callback("token-2");
    await expect(second).resolves.toBe("token-2");
  });

  test("a box ticked before any attempt is not reused: the next attempt resets and asks again", async () => {
    const host = fakeHost();
    const onInteractive = vi.fn();
    const widget = mountTurnstileWidget(host as unknown as HTMLElement, "sitekey", { onInteractive });
    await vi.advanceTimersByTimeAsync(0);
    options!["before-interactive-callback"]();
    options!["after-interactive-callback"]();
    options!.callback("token-nobody-asked-for");

    const attempt = widget.execute(1_000);
    await vi.advanceTimersByTimeAsync(0);
    expect(api.reset).toHaveBeenCalledWith("widget-1");
    expect(api.reset.mock.invocationCallOrder[0]).toBeLessThan(api.execute.mock.invocationCallOrder[0]!);
    options!["before-interactive-callback"]();
    expect(onInteractive).toHaveBeenLastCalledWith(true);
    options!["after-interactive-callback"]();
    options!.callback("token-2");
    await expect(attempt).resolves.toBe("token-2");
  });

  test("a checkbox that appears with no attempt pending is un-hidden but gets no hint", async () => {
    const host = fakeHost();
    const onInteractive = vi.fn();
    mountTurnstileWidget(host as unknown as HTMLElement, "sitekey", { onInteractive });
    await vi.advanceTimersByTimeAsync(0);
    options!["before-interactive-callback"]();
    expect(host.getAttribute("aria-hidden")).toBeNull();
    expect(onInteractive).not.toHaveBeenCalled();
  });

  test("reset hides the host again", async () => {
    const host = fakeHost();
    const widget = mountTurnstileWidget(host as unknown as HTMLElement, "sitekey");
    await vi.advanceTimersByTimeAsync(0);
    options!["before-interactive-callback"]();
    widget.reset();
    expect(host.getAttribute("aria-hidden")).toBe("true");
    expect(api.reset).toHaveBeenCalledWith("widget-1");
  });
});

describe("turnstileErrorMessage", () => {
  test("an unanswered checkbox gets its own text; anything else gets the generic one", () => {
    expect(turnstileErrorMessage(new TurnstileTimeoutError("Turnstile challenge timed out"))).toBe(
      TURNSTILE_TIMEOUT_ERROR,
    );
    expect(turnstileErrorMessage(new Error("Turnstile error: 600010"))).toBe(TURNSTILE_CLIENT_ERROR);
    expect(turnstileErrorMessage(undefined)).toBe(TURNSTILE_CLIENT_ERROR);
  });
});
