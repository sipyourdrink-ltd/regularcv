import { SAMPLE_SYNTHETIC_CV, type CVView, type TemplateMeta } from "@regularcv/schema";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { fetchTemplates } from "../api.js";
import { renderImportStep } from "../components/import-step.js";
import { renderEditStep } from "../components/edit-step.js";
import { renderGalleryStep } from "../components/gallery-step.js";
import { renderRequestLinkStep } from "../components/export-step.js";

vi.mock("../api.js", () => ({ fetchTemplates: vi.fn(), forgetSession: vi.fn() }));
vi.mock("../components/import-step.js", () => ({ renderImportStep: vi.fn() }));
vi.mock("../components/edit-step.js", () => ({ renderEditStep: vi.fn() }));
vi.mock("../components/gallery-step.js", () => ({ renderGalleryStep: vi.fn() }));
vi.mock("../components/export-step.js", () => ({ renderRequestLinkStep: vi.fn(), renderDownloadPage: vi.fn() }));
vi.mock("../components/legal-pages.js", () => ({ renderPrivacyPage: vi.fn(), renderTermsPage: vi.fn() }));

/**
 * Exercise the real main controller and its event callbacks in the existing node
 * test environment. Views and network are isolated. This small DOM double models
 * the browser behavior relevant here: removing the focused subtree returns focus
 * to body, and headings need tabindex before they can receive focus.
 */
class FocusNode {
  children: FocusNode[] = [];
  parent: FocusNode | null = null;
  attrs = new Map<string, string>();
  dataset: Record<string, string> = {};
  listeners = new Map<string, Array<() => void>>();
  id = "";
  textContent = "";
  className = "";

  constructor(readonly tagName: string) {}

  get isConnected(): boolean {
    return this === dom.body || Boolean(this.parent?.isConnected);
  }

  contains(node: FocusNode): boolean {
    return this === node || this.children.some((child) => child.contains(node));
  }

  appendChild(child: FocusNode): FocusNode {
    child.parent = this;
    this.children.push(child);
    return child;
  }

  set innerHTML(html: string) {
    if (this.contains(dom.active)) dom.active = dom.body;
    for (const child of this.children) child.parent = null;
    this.children = [];
    // Only the shell is HTML in these tests. Read its actual step identifiers.
    if (this.id === "app") {
      for (const [, step] of html.matchAll(/data-step="([^"]+)"/g)) {
        const button = this.appendChild(new FocusNode("BUTTON"));
        button.dataset.step = step!;
        button.attrs.set("data-step", step!);
      }
      const main = this.appendChild(new FocusNode("MAIN"));
      main.id = "aj-main";
    }
  }

  all(): FocusNode[] {
    return this.children.flatMap((child) => [child, ...child.all()]);
  }

  querySelectorAll(selector: string): FocusNode[] {
    return this.all().filter((node) => selector.split(",").some((part) => {
      const s = part.trim();
      if (s.startsWith("#")) return node.id === s.slice(1);
      if (s === "button[data-step]") return node.tagName === "BUTTON" && Boolean(node.dataset.step);
      return node.tagName.toLowerCase() === s;
    }));
  }

  querySelector(selector: string): FocusNode | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  setAttribute(name: string, value: string): void { this.attrs.set(name, value); }
  getAttribute(name: string): string | null { return this.attrs.get(name) ?? null; }

  addEventListener(type: string, listener: () => void): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  focus(): void {
    if (this.isConnected && (["BUTTON", "INPUT"].includes(this.tagName) || this.attrs.has("tabindex"))) {
      dom.active = this;
    }
  }

  async activate(): Promise<void> {
    this.focus();
    for (const listener of this.listeners.get("click") ?? []) listener();
    await Promise.resolve();
  }

  replaceWith(replacement: FocusNode): void {
    const parent = this.parent!;
    parent.children[parent.children.indexOf(this)] = replacement;
    replacement.parent = parent;
    this.parent = null;
  }
}

let dom: { body: FocusNode; app: FocusNode; active: FocusNode };
let edit: Parameters<typeof renderEditStep>[2];
let view: CVView;
let galleryOwnFocus: boolean;
let storage: Map<string, string>;

function heading(host: HTMLElement, text: string, tag = "H1"): FocusNode {
  const node = (host as unknown as FocusNode).appendChild(new FocusNode(tag));
  node.textContent = text;
  return node;
}

function button(host: HTMLElement, id: string, onClick: () => void): FocusNode {
  const node = (host as unknown as FocusNode).appendChild(new FocusNode("BUTTON"));
  node.id = id;
  node.addEventListener("click", onClick);
  return node;
}

function step(name: string): FocusNode {
  return dom.app.querySelectorAll("button[data-step]").find((node) => node.dataset.step === name)!;
}

function expectHeading(text: string): void {
  expect(dom.active.tagName).toBe("H1");
  expect(dom.active.textContent).toBe(text);
  expect(dom.active.getAttribute("tabindex")).toBe("-1");
  expect(dom.active.isConnected).toBe(true);
}

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  const body = new FocusNode("BODY");
  const app = body.appendChild(new FocusNode("DIV"));
  app.id = "app";
  dom = { body, app, active: body };
  storage = new Map();
  galleryOwnFocus = false;
  vi.stubGlobal("document", {
    body,
    get activeElement() { return dom.active; },
    getElementById: (id: string) => id === "app" ? app : app.querySelector("#" + id),
    createElement: (tag: string) => new FocusNode(tag.toUpperCase()),
  });
  vi.stubGlobal("location", { pathname: "/", search: "" });
  vi.stubGlobal("history", { pushState: vi.fn() });
  vi.stubGlobal("window", { addEventListener: vi.fn() });
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => { storage.set(key, value); },
  });
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Unexpected network request"); }));
  vi.mocked(fetchTemplates).mockResolvedValue([]);
  vi.mocked(renderImportStep).mockImplementation((host, callbacks) => {
    heading(host, "Import your CV");
    button(host, "aj-load-sample", () => callbacks.onImported(structuredClone(SAMPLE_SYNTHETIC_CV), "Synthetic sample"));
    return () => {};
  });
  vi.mocked(renderEditStep).mockImplementation((host, current, callbacks) => {
    view = current;
    edit = callbacks;
    heading(host, "Review & edit your CV");
    button(host, "aj-save-local", callbacks.onSaveLocal);
    button(host, "aj-to-gallery", callbacks.onNext);
  });
  vi.mocked(renderGalleryStep).mockImplementation((host, _view, _state, callbacks) => {
    heading(host, "Choose a layout", "H2");
    const previous = button(host, "aj-prev-tpl", () => {});
    button(host, "test-go-download", callbacks.onRequestDownload);
    if (galleryOwnFocus) previous.focus();
    return () => {};
  });
  vi.mocked(renderRequestLinkStep).mockImplementation((host, options) => {
    heading(host, "Download link");
    button(host, "test-back-to-gallery", options.onBackToGallery);
    return () => {};
  });
});

afterEach(() => { vi.unstubAllGlobals(); });

test("initial load does not move focus", async () => {
  await import("../main.js");
  expect(dom.active).toBe(dom.body);
  expect(dom.app.querySelector("h1")!.getAttribute("tabindex")).toBeNull();
});

test("import puts keyboard focus at the new step and keeps its status message", async () => {
  await import("../main.js");
  await dom.app.querySelector("#aj-load-sample")!.activate();
  expectHeading("Review & edit your CV");
  expect(dom.app.all().find((node) => node.getAttribute("role") === "status")?.textContent)
    .toContain("Imported from Synthetic sample");
});

test("save restores the save control and preserves edited facts and live feedback", async () => {
  await import("../main.js");
  await dom.app.querySelector("#aj-load-sample")!.activate();
  const input = dom.app.querySelector("#aj-main")!.appendChild(new FocusNode("INPUT"));
  input.focus();
  edit.onChange({ ...view, name: "Synthetic retained name", summary: "Synthetic retained summary" });
  expect(dom.active).toBe(input);
  const oldSave = dom.app.querySelector("#aj-save-local")!;
  await oldSave.activate();
  expect(dom.active).toBe(dom.app.querySelector("#aj-save-local"));
  expect(dom.active).not.toBe(oldSave);
  expect(view.name).toBe("Synthetic retained name");
  expect(view.summary).toBe("Synthetic retained summary");
  expect(JSON.parse(storage.get("regularcv_cv_draft_v1")!)).toMatchObject({
    name: "Synthetic retained name", summary: "Synthetic retained summary",
  });
  expect(dom.app.all().find((node) => node.getAttribute("role") === "status")?.textContent)
    .toContain("Draft saved in your browser");
});

test("back and forward step buttons focus the new heading without losing input", async () => {
  await import("../main.js");
  await dom.app.querySelector("#aj-load-sample")!.activate();
  edit.onChange({ ...view, name: "Roundtrip synthetic name" });
  await step("import").activate();
  expectHeading("Import your CV");
  await step("edit").activate();
  expectHeading("Review & edit your CV");
  expect(view.name).toBe("Roundtrip synthetic name");
});

test("a refused local save keeps focus on retry and preserves the edited draft", async () => {
  await import("../main.js");
  await dom.app.querySelector("#aj-load-sample")!.activate();
  edit.onChange({ ...view, name: "Unsaved synthetic name" });
  vi.spyOn(localStorage, "setItem").mockImplementation(() => { throw new Error("Synthetic storage refusal"); });
  await dom.app.querySelector("#aj-save-local")!.activate();
  expect(dom.active).toBe(dom.app.querySelector("#aj-save-local"));
  expect(view.name).toBe("Unsaved synthetic name");
  expect(storage.size).toBe(0);
  expect(dom.app.all().find((node) => node.getAttribute("role") === "status")?.textContent)
    .toBe("Could not write to localStorage.");
});

test("the explicit next and back actions also focus the new step", async () => {
  await import("../main.js");
  await dom.app.querySelector("#aj-load-sample")!.activate();
  await dom.app.querySelector("#aj-to-gallery")!.activate();
  expect(dom.app.querySelector("h1")!.textContent).toBe("Choose a layout");
  expectHeading("Choose a layout");
  await dom.app.querySelector("#test-go-download")!.activate();
  expectHeading("Download link");
  await dom.app.querySelector("#test-back-to-gallery")!.activate();
  expectHeading("Choose a layout");
});

test("an async view does not take focus from a control the user already reached", async () => {
  let resolveTemplates!: (templates: TemplateMeta[]) => void;
  vi.mocked(fetchTemplates).mockReturnValue(new Promise((resolve) => { resolveTemplates = resolve; }));
  await import("../main.js");
  await step("gallery").activate();
  const otherControl = step("edit");
  otherControl.focus();
  resolveTemplates([]);
  await vi.waitFor(() => expect(renderGalleryStep).toHaveBeenCalledTimes(1));
  expect(dom.active).toBe(otherControl);
});

test("the controller preserves focus restored by the gallery itself", async () => {
  galleryOwnFocus = true;
  await import("../main.js");
  await step("gallery").activate();
  expect(dom.active).toBe(dom.app.querySelector("#aj-prev-tpl"));
});
