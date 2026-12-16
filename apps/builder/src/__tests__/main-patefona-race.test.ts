import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("../api.js", () => ({ fetchTemplates: vi.fn(), forgetSession: vi.fn() }));
vi.mock("../components/import-step.js", () => ({ renderImportStep: vi.fn(() => () => {}) }));
vi.mock("../components/edit-step.js", () => ({ renderEditStep: vi.fn() }));
vi.mock("../components/gallery-step.js", () => ({ renderGalleryStep: vi.fn() }));
vi.mock("../components/export-step.js", () => ({ renderRequestLinkStep: vi.fn(), renderDownloadPage: vi.fn() }));
vi.mock("../components/legal-pages.js", () => ({ renderPrivacyPage: vi.fn(), renderTermsPage: vi.fn() }));

// Import the real controller in its existing node test environment. Only unrelated
// views and network are mocked; controls are read from the controller's own HTML.
class PlayerNode {
  children: PlayerNode[] = [];
  dataset: Record<string, string> = {};
  attrs = new Map<string, string>();
  listeners = new Map<string, Array<() => void>>();
  classes = new Set<string>();
  id = "";
  private html = "";
  classList = {
    toggle: (name: string, enabled: boolean) => {
      if (enabled) this.classes.add(name);
      else this.classes.delete(name);
      return enabled;
    },
  };

  get innerHTML(): string { return this.html; }
  set innerHTML(html: string) {
    this.html = html;
    if (this.id !== "app") return;
    this.children = [];
    const main = this.appendChild(new PlayerNode());
    main.id = "aj-main";
    for (const [, attrs, label] of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
      const id = attrs!.match(/\bid="([^"]+)"/)?.[1];
      const mount = attrs!.match(/\bdata-patefona-mount="([^"]+)"/)?.[1];
      if (id !== "aj-patefona-play" && !mount) continue;
      const node = this.appendChild(new PlayerNode());
      node.id = id ?? "";
      node.innerHTML = label!;
      node.classes = new Set(attrs!.match(/\bclass="([^"]+)"/)?.[1]?.split(/\s+/) ?? []);
      if (mount) node.dataset.patefonaMount = mount;
      const pressed = attrs!.match(/\baria-pressed="([^"]+)"/)?.[1];
      if (pressed) node.setAttribute("aria-pressed", pressed);
    }
  }

  appendChild(node: PlayerNode): PlayerNode { this.children.push(node); return node; }
  querySelectorAll(selector: string): PlayerNode[] {
    const nodes = this.children.flatMap((node) => [node, ...node.querySelectorAll(selector)]);
    return nodes.filter((node) => selector.startsWith("#")
      ? node.id === selector.slice(1)
      : selector === "button[data-patefona-mount]" && Boolean(node.dataset.patefonaMount));
  }
  querySelector(selector: string): PlayerNode | null { return this.querySelectorAll(selector)[0] ?? null; }
  setAttribute(name: string, value: string): void { this.attrs.set(name, value); }
  getAttribute(name: string): string | null { return this.attrs.get(name) ?? null; }
  addEventListener(type: string, listener: () => void): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  click(): void { for (const listener of this.listeners.get("click") ?? []) listener(); }
}

interface PlayRequest {
  src: string;
  resolve: () => void;
  reject: (error: Error) => void;
}

class DeferredAudio {
  static instances: DeferredAudio[] = [];
  preload = "";
  paused = true;
  error: { code: number } | null = null;
  requests: PlayRequest[] = [];
  listeners = new Map<string, Array<() => void>>();
  pauseCalls = 0;
  loadCalls = 0;
  private source = "";

  constructor() { DeferredAudio.instances.push(this); }
  get src(): string { return this.source; }
  set src(value: string) { this.source = value; this.error = null; }
  addEventListener(type: string, listener: () => void): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  emit(type: "pause" | "error"): void {
    for (const listener of this.listeners.get(type) ?? []) listener();
  }
  play(): Promise<void> {
    this.paused = false;
    return new Promise<void>((resolve, reject) => {
      this.requests.push({ src: this.src, resolve, reject });
    });
  }
  pause(): void { this.pauseCalls++; this.paused = true; this.emit("pause"); }
  removeAttribute(name: string): void { if (name === "src") this.source = ""; }
  load(): void { this.loadCalls++; this.error = null; }
}

let app: PlayerNode;

function playButton(): PlayerNode { return app.querySelector("#aj-patefona-play")!; }
function mountButton(mount: "valve" | "clean"): PlayerNode {
  return app.querySelectorAll("button[data-patefona-mount]")
    .find((node) => node.dataset.patefonaMount === mount)!;
}
function audio(): DeferredAudio {
  expect(DeferredAudio.instances).toHaveLength(1);
  return DeferredAudio.instances[0]!;
}
async function settle(request: PlayRequest, outcome: "resolve" | "reject" = "resolve"): Promise<void> {
  if (outcome === "resolve") request.resolve();
  else request.reject(new Error("Synthetic playback refusal"));
  await Promise.resolve();
}
function expectPlaying(playing: boolean): void {
  expect(playButton().innerHTML.includes("Pause")).toBe(playing);
}
function expectMount(mount: "valve" | "clean"): void {
  for (const button of app.querySelectorAll("button[data-patefona-mount]")) {
    const selected = button.dataset.patefonaMount === mount;
    expect(button.getAttribute("aria-pressed")).toBe(String(selected));
    expect(button.classes.has("on")).toBe(selected);
  }
}

beforeEach(() => {
  vi.resetModules();
  DeferredAudio.instances = [];
  app = new PlayerNode();
  app.id = "app";
  vi.stubGlobal("document", {
    getElementById: (id: string) => id === "app" ? app : app.querySelector("#" + id),
    querySelector: (selector: string) => app.querySelector(selector),
    querySelectorAll: (selector: string) => app.querySelectorAll(selector),
    createElement: () => new PlayerNode(),
  });
  vi.stubGlobal("location", { pathname: "/", search: "" });
  vi.stubGlobal("history", { pushState: vi.fn() });
  vi.stubGlobal("window", { addEventListener: vi.fn() });
  vi.stubGlobal("localStorage", { getItem: () => null });
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Unexpected network request"); }));
  vi.stubGlobal("Audio", DeferredAudio);
});

afterEach(() => { vi.unstubAllGlobals(); });

test("loading and choosing a station do not start audio", async () => {
  await import("../main.js");
  expect(DeferredAudio.instances).toHaveLength(0);
  mountButton("clean").click();
  expectMount("clean");
  expect(DeferredAudio.instances).toHaveLength(0);
  playButton().click();
  expect(audio().preload).toBe("none");
  expect(audio().requests[0]!.src).toContain("/radio-world.mp3?");
  await settle(audio().requests[0]!);
  expectPlaying(true);
});

test.each(["resolve", "reject"] as const)("a late %s cannot replace the selected pending station", async (outcome) => {
  await import("../main.js");
  playButton().click();
  const player = audio();
  mountButton("clean").click();
  expect(player.requests).toHaveLength(2);
  expect(player.src).toContain("/radio-world.mp3?");
  await settle(player.requests[1]!);
  expectMount("clean");
  expectPlaying(true);
  await settle(player.requests[0]!, outcome);
  expectMount("clean");
  expectPlaying(true);
  expect(player.src).toContain("/radio-world.mp3?");
});

test("an old success cannot turn a newer pending request into playing", async () => {
  await import("../main.js");
  playButton().click();
  const player = audio();
  mountButton("clean").click();
  expect(player.requests).toHaveLength(2);
  await settle(player.requests[0]!);
  expectPlaying(false);
  await settle(player.requests[1]!, "reject");
  expectPlaying(false);
  expectMount("clean");
});

test("an old refusal cannot clear pending intent before another station change", async () => {
  await import("../main.js");
  playButton().click();
  const player = audio();
  mountButton("clean").click();
  await settle(player.requests[0]!, "reject");
  mountButton("valve").click();
  expect(player.requests).toHaveLength(3);
  await settle(player.requests[2]!);
  await settle(player.requests[1]!, "reject");
  expectPlaying(true);
  expectMount("valve");
  expect(player.src).toContain("/radio-world-warm.mp3?");
});

test.each(["resolve", "reject"] as const)("stopping a pending switch fences its late %s", async (outcome) => {
  await import("../main.js");
  playButton().click();
  const player = audio();
  await settle(player.requests[0]!);
  mountButton("clean").click();
  expectPlaying(true);
  playButton().click();
  expect(player.pauseCalls).toBe(1);
  expect(player.loadCalls).toBe(1);
  expect(player.src).toBe("");
  expectPlaying(false);
  await settle(player.requests[1]!, outcome);
  expectPlaying(false);
  expect(player.paused).toBe(true);
  expect(player.requests).toHaveLength(2);
});

test("an aborted request cannot clear a newer explicit retry", async () => {
  await import("../main.js");
  playButton().click();
  const player = audio();
  await settle(player.requests[0]!);
  mountButton("clean").click();
  playButton().click();
  playButton().click();
  expect(player.requests).toHaveLength(3);
  await settle(player.requests[2]!);
  await settle(player.requests[1]!, "reject");
  expectPlaying(true);
  expectMount("clean");
});

test.each(["pause", "error"] as const)("a current %s fences an unresolved play result", async (event) => {
  await import("../main.js");
  playButton().click();
  const player = audio();
  if (event === "pause") player.paused = true;
  else player.error = { code: 4 };
  player.emit(event);
  await settle(player.requests[0]!);
  expectPlaying(false);
  mountButton("clean").click();
  expect(player.requests).toHaveLength(1);
  playButton().click();
  await settle(player.requests[1]!);
  expectPlaying(true);
});

test.each(["pause", "error"] as const)("a queued old %s does not cancel the current media state", async (event) => {
  await import("../main.js");
  playButton().click();
  const player = audio();
  await settle(player.requests[0]!);
  mountButton("clean").click();
  expect(player.paused).toBe(false);
  expect(player.error).toBeNull();
  player.emit(event);
  expectPlaying(true);
  await settle(player.requests[1]!);
  expectPlaying(true);
  expectMount("clean");
});

test("a current refusal allows a user retry without starting on station selection", async () => {
  await import("../main.js");
  playButton().click();
  const player = audio();
  await settle(player.requests[0]!, "reject");
  expectPlaying(false);
  mountButton("clean").click();
  expect(player.requests).toHaveLength(1);
  playButton().click();
  await settle(player.requests[1]!);
  expectPlaying(true);
  expectMount("clean");
});
