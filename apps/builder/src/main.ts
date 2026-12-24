import { translate, ui, message, languages, localeCodes, currentLocale, localeFromPath, setLocale, syncLocaleMetadata, type Locale } from "./i18n.js";
import "./styles.css";
import { normalizeCVView, SAMPLE_SYNTHETIC_CV, type CVView, type TemplateMeta } from "@regularcv/schema";
import { fetchTemplates, forgetSession } from "./api.js";
import { renderImportStep } from "./components/import-step.js";
import { renderEditStep } from "./components/edit-step.js";
import { renderGalleryStep, type GalleryFilter } from "./components/gallery-step.js";
import { renderDownloadPage, renderRequestLinkStep } from "./components/export-step.js";
import { renderPrivacyPage, renderTermsPage } from "./components/legal-pages.js";
import { sydIconSvg } from "./icons.js";
import sharedLegal from "./shared-legal.json";

const notFoundCopy = sharedLegal.notFound.locales.en;
const notFoundArt = sharedLegal.notFound.art;

const PATEFONA_STREAMS = {
  valve: "https://patefona.com/radio-world-warm.mp3",
  clean: "https://patefona.com/radio-world.mp3",
} as const;
let patefonaAudio: HTMLAudioElement | null = null;
let patefonaPlaying = false;
let patefonaPending = false;
let patefonaPlaybackGeneration = 0;
let patefonaMount: "valve" | "clean" = "valve";

function patefonaLabelHtml(): string {
  return patefonaPlaying
    ? ui`[ ${sydIconSvg("pause-fill", 11)} Pause · Patefona ]`
    : ui`[ ${sydIconSvg("play-fill", 11)} Patefona · ${patefonaMount === "valve" ? translate("1926 Valve") : translate("Clean")} ]`;
}

function syncPatefonaStripUi(): void {
  const playBtn = document.querySelector<HTMLButtonElement>("#aj-patefona-play");
  if (playBtn) {
    playBtn.innerHTML = patefonaLabelHtml();
  }
  document.querySelectorAll<HTMLButtonElement>("button[data-patefona-mount]").forEach((btn) => {
    const active = btn.dataset.patefonaMount === patefonaMount;
    btn.classList.toggle("on", active);
    btn.setAttribute("aria-pressed", String(active));
  });
}

function ensurePatefonaAudio(): HTMLAudioElement {
  if (!patefonaAudio) {
    patefonaAudio = new Audio();
    patefonaAudio.preload = "none";
    patefonaAudio.addEventListener("pause", () => {
      if (patefonaAudio?.paused && (patefonaPlaying || patefonaPending)) {
        patefonaPlaybackGeneration++;
        patefonaPending = false;
        patefonaPlaying = false;
        syncPatefonaStripUi();
      }
    });
    patefonaAudio.addEventListener("error", () => {
      if (!patefonaAudio?.error) return;
      patefonaPlaybackGeneration++;
      patefonaPending = false;
      patefonaPlaying = false;
      syncPatefonaStripUi();
    });
  }
  return patefonaAudio;
}

function stopPatefona(): void {
  patefonaPlaybackGeneration++;
  patefonaPending = false;
  patefonaPlaying = false;
  if (patefonaAudio) {
    patefonaAudio.pause();
    patefonaAudio.removeAttribute("src");
    patefonaAudio.load();
  }
  syncPatefonaStripUi();
}

async function startPatefona(mount: "valve" | "clean"): Promise<void> {
  const el = ensurePatefonaAudio();
  const generation = ++patefonaPlaybackGeneration;
  patefonaPending = true;
  el.src = `${PATEFONA_STREAMS[mount]}?t=${Date.now()}`;
  syncPatefonaStripUi();
  try {
    await el.play();
    if (generation !== patefonaPlaybackGeneration) return;
    patefonaPlaying = true;
  } catch {
    if (generation !== patefonaPlaybackGeneration) return;
    patefonaPlaying = false;
  }
  patefonaPending = false;
  syncPatefonaStripUi();
}

const LOCAL_DRAFT_KEY = "regularcv_cv_draft_v1";

type Step = "import" | "edit" | "gallery" | "export";

interface AppState {
  route: "/" | "/download" | "/privacy" | "/terms" | "/404";
  step: Step;
  view: CVView;
  hasImported: boolean;
  templates: TemplateMeta[];
  templatesLoaded: boolean;
  selectedId: string;
  filter: GalleryFilter;
  areaFilter: string;
  seed: number;
  flash: { kind: "ok" | "warn" | "err"; text: string } | null;
}

function loadSavedDraft(): CVView | null {
  try {
    const raw = localStorage.getItem(LOCAL_DRAFT_KEY);
    if (!raw) return null;
    return normalizeCVView(JSON.parse(raw) as Partial<CVView>);
  } catch {
    return null;
  }
}

function detectRoute(): AppState["route"] {
  const p = location.pathname.replace(/\/+$/, "") || "/";
  if (p === "/" || p === "/index.html" || localeCodes.some(code=>languages[code].path.replace(/\/$/,"")===p)) return "/";
  if (p === "/download") return "/download";
  if (p === "/privacy") return "/privacy";
  if (p === "/terms") return "/terms";
  return "/404";
}

const saved = loadSavedDraft();

const state: AppState = {
  route: detectRoute(),
  step: saved ? "edit" : "import",
  view: saved ?? JSON.parse(JSON.stringify(SAMPLE_SYNTHETIC_CV)),
  hasImported: Boolean(saved),
  templates: [],
  templatesLoaded: false,
  selectedId: "vol3-d02-acid-line",
  filter: "all",
  areaFilter: "all",
  seed: saved?.meta?.seed ?? 20261128,
  flash: null,
};

// Surface URL error banners (e.g., from expired or already-used download link redirect)
const urlErr = new URLSearchParams(location.search).get("error");
if (urlErr) {
  const msgs: Record<string, string> = {
    not_found: translate("That download link is invalid or was already used (links are single-use)."),
    expired: translate("That download link expired (links are valid for 15 minutes). Request a fresh one below."),
    replayed: translate("That download link was already used."),
    draft_expired: translate("Your draft expired (24-hour TTL). Re-import and request a new link."),
  };
  state.flash = { kind: "err", text: msgs[urlErr] ?? message`Download link error: ${urlErr}` };
}

let cleanupView: (() => void) | null = null;

async function ensureTemplatesLoaded(): Promise<void> {
  if (state.templatesLoaded) return;
  try {
    state.templates = await fetchTemplates();
    state.templatesLoaded = true;
    if (state.templates.length > 0 && !state.templates.some((t) => t.id === state.selectedId)) {
      state.selectedId = state.templates[0]!.id;
    }
  } catch {
    state.flash = { kind: "err", text: translate("Could not load template catalog from server.") };
  }
}

function navigate(route: AppState["route"], step?: Step): void {
  if(route!=="/") setLocale("en");
  const path=route==="/" ? languages[currentLocale()].path : route;
  if (location.pathname !== path) {
    history.pushState(null, "", path);
  }
  state.route = route;
  if (step) state.step = step;
  void render();
}

async function render(focus?: "step" | "save"): Promise<void> {
  if (cleanupView) {
    cleanupView();
    cleanupView = null;
  }

  const root = document.getElementById("app")!;
  const locale=currentLocale();
  const homePath=languages[locale].path;
  syncLocaleMetadata(state.route==="/");
  root.innerHTML = ui`
    <div class="shell">
      <header class="topbar">
        <div class="topbar-in">
          <a class="brand" href="${homePath}" data-route="/">
            <span class="brand-mark">regularcv<span>.com</span></span>
          </a>
          <nav class="top-nav" aria-label="Main navigation">
            <a class="nav-link ${state.route === "/" ? "on" : ""}" href="${homePath}" data-route="/">Builder</a>
            <a class="nav-link ${state.route === "/download" ? "on" : ""}" href="/download" data-route="/download">Downloads</a>
            <a class="nav-link ${state.route === "/privacy" ? "on" : ""}" href="/privacy" data-route="/privacy">Privacy</a>
            <a class="nav-link ${state.route === "/terms" ? "on" : ""}" href="/terms" data-route="/terms">Terms</a>
          </nav>
        </div>
        ${state.route==="/"?ui`<nav class="topbar-in language-links" aria-label="Language">${localeCodes.map(code=>ui`<a href="${languages[code].path}" lang="${code}" hreflang="${code}" data-language="${code}" ${code===locale?'aria-current="page"':''}>${languages[code].name}</a>`).join("")}</nav>`:""}
      </header>
      ${state.route==="/"&&locale!=="en"?ui`<p class="language-notice">Your CV content is never translated. Sample CVs, template descriptions, legal pages, server messages and download emails remain in English.</p>`:""}
      ${
        state.route === "/"
          ? ui`<div class="stepper-wrap">
              <div class="stepper" role="navigation" aria-label="Builder steps">
                <button type="button" class="step-btn ${state.step === "import" ? "on" : ""}" data-step="import"><span class="step-num">01</span> Import</button>
                <button type="button" class="step-btn ${state.step === "edit" ? "on" : ""}" data-step="edit"><span class="step-num">02</span> Review &amp; edit</button>
                <button type="button" class="step-btn ${state.step === "gallery" ? "on" : ""}" data-step="gallery"><span class="step-num">03</span> Choose layout</button>
                <button type="button" class="step-btn ${state.step === "export" ? "on" : ""}" data-step="export"><span class="step-num">04</span> Download link</button>
              </div>
            </div>`
          : ""
      }
      <main class="main" id="aj-main"></main>
      <footer class="footer">
        <div class="footer-in">
          <div class="footer-colophon-left">
            <span>Made by one person</span>
            <span aria-hidden="true">&middot;</span>
            <a href="https://alexchernysh.com" target="_blank" rel="noopener">alexchernysh.com</a>
            <span aria-hidden="true">&middot;</span>
            <a href="/terms" data-route="/terms">Terms</a>
            <span aria-hidden="true">&middot;</span>
            <a href="/privacy" data-route="/privacy">Privacy</a>
            <span aria-hidden="true">&middot;</span>
            <a href="/download" data-route="/download">Downloads</a>
            <span aria-hidden="true">&middot;</span>
            <a href="https://github.com/sipyourdrink-ltd/regularcv" target="_blank" rel="noopener">Source</a>
          </div>
          <div class="footer-colophon-right">
            <button type="button" id="aj-patefona-play" class="footer-patefona-btn">${patefonaLabelHtml()}</button>
            <span aria-hidden="true">&middot;</span>
            <span class="footer-patefona-mounts"><button type="button" class="footer-mount-btn ${patefonaMount === "valve" ? "on" : ""}" data-patefona-mount="valve" aria-pressed="${patefonaMount === "valve"}">Valve</button> / <button type="button" class="footer-mount-btn ${patefonaMount === "clean" ? "on" : ""}" data-patefona-mount="clean" aria-pressed="${patefonaMount === "clean"}">Clean</button></span>
            <span aria-hidden="true">&middot;</span>
            <a href="https://patefona.com" target="_blank" rel="noopener">patefona.com ${sydIconSvg("arrow-up-right", 11)}</a>
          </div>
        </div>
      </footer>
    </div>
  `;

  root.querySelectorAll<HTMLAnchorElement>("a[data-language]").forEach(link=>{
    link.addEventListener("click",async event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      // Keep the active single-use-link request and optional bot check mounted.
      if(root.querySelector<HTMLButtonElement>("#aj-send-link")?.disabled)return;
      const next=link.dataset.language as Locale;
      if(!Object.hasOwn(languages,next))return;
      // Keep unsaved form text in memory; changing language must not save or send a CV.
      const controls=Array.from(root.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input:not([type="file"]),textarea,select'));
      const values=controls.map(control=>({value:control.value,checked:control instanceof HTMLInputElement?control.checked:false}));
      setLocale(next);
      history.pushState(null,"",languages[next].path);
      state.flash=null;
      await render();
      root.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input:not([type="file"]),textarea,select').forEach((control,index)=>{
        const prior=values[index];
        if(!prior)return;
        control.value=prior.value;
        if(control instanceof HTMLInputElement)control.checked=prior.checked;
      });
      root.querySelector<HTMLAnchorElement>('a[data-language="'+next+'"]')?.focus();
    });
  });

  // Client-side route links
  root.querySelectorAll<HTMLAnchorElement>("a[data-route]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      state.flash = null;
      navigate(a.dataset.route as AppState["route"]);
    });
  });

  // Step switcher
  root.querySelectorAll<HTMLButtonElement>("button[data-step]").forEach((b) => {
    b.addEventListener("click", () => {
      state.flash = null;
      state.step = b.dataset.step as Step;
      void render("step");
    });
  });

  // Whisper-quiet Patefona colophon controls (zero autoplay, in-place UI sync)
  root.querySelector<HTMLButtonElement>("#aj-patefona-play")?.addEventListener("click", () => {
    if (patefonaPlaying) {
      stopPatefona();
    } else {
      void startPatefona(patefonaMount);
    }
  });
  root.querySelectorAll<HTMLButtonElement>("button[data-patefona-mount]").forEach((b) => {
    b.addEventListener("click", () => {
      const next = b.dataset.patefonaMount as "valve" | "clean";
      if (next === patefonaMount) return;
      patefonaMount = next;
      if (patefonaPlaying || patefonaPending) {
        void startPatefona(next);
      } else {
        syncPatefonaStripUi();
      }
    });
  });

  const main = root.querySelector("#aj-main") as HTMLElement;

  // Delegated navigation for internal route links rendered inside main content
  main.addEventListener("click", (e) => {
    const link = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>("a[data-route]");
    if (!link) return;
    e.preventDefault();
    state.flash = null;
    const target = link.dataset.route as AppState["route"];
    navigate(target, target === "/" && state.route === "/404" ? "import" : undefined);
  });

  if (state.flash) {
    const b = document.createElement("div");
    b.className = `banner ${state.flash.kind}`;
    b.setAttribute("role", "status");
    b.textContent = state.flash.text;
    main.appendChild(b);
  }

  const bodyHost = document.createElement("div");
  main.appendChild(bodyHost);

  if (state.route === "/404") {
    bodyHost.innerHTML = ui`
      <div class="card not-found" style="text-align:center;padding:2.5rem 1.5rem">
        <svg viewBox="${notFoundArt.viewBox}" width="152" height="152" fill="none" aria-hidden="true" focusable="false" style="display:block;margin:0 auto 1.25rem;color:currentColor">
          <path d="${notFoundArt.serpent}" fill="currentColor" fill-rule="evenodd" />
          <path d="${notFoundArt.head}" fill="currentColor" fill-rule="evenodd" />
          <path d="${notFoundArt.boulder}" fill="currentColor" fill-opacity="0.07" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" />
          <path d="${notFoundArt.facets}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          <path d="${notFoundArt.figure}" fill="currentColor" />
          <circle cx="${notFoundArt.headCircle.cx}" cy="${notFoundArt.headCircle.cy}" r="${notFoundArt.headCircle.r}" fill="currentColor" />
        </svg>
        <h1>${notFoundCopy.statement} <em style="font-weight:400;opacity:0.8">${notFoundCopy.question}</em></h1>
        <p class="muted">Nothing at <code class="mono" id="aj-404-path"></code>.</p>
        <div class="row-actions" style="justify-content:center">
          <a class="btn primary" href="/" data-route="/">${notFoundCopy.home}</a>
        </div>
      </div>
    `;
    bodyHost.querySelector("#aj-404-path")!.textContent = location.pathname;
    return;
  }
  if (state.route === "/privacy") {
    renderPrivacyPage(bodyHost);
    return;
  }
  if (state.route === "/terms") {
    renderTermsPage(bodyHost);
    return;
  }
  if (state.route === "/download") {
    await ensureTemplatesLoaded();
    await renderDownloadPage(bodyHost, state.templates, () => {
      try { localStorage.removeItem(LOCAL_DRAFT_KEY); } catch {}
      state.flash = { kind: "ok", text: translate("Your draft and download session have been permanently deleted.") };
      navigate("/", "import");
    });
    return;
  }

  // Main builder steps
  if (state.step === "import") {
    cleanupView = renderImportStep(bodyHost, {
      onImported(view, label) {
        state.view = view;
        state.hasImported = true;
        state.flash = { kind: "ok", text: message`Imported from ${label}. Review facts below or jump straight to layouts.` };
        state.step = "edit";
        void render("step");
      },
    });
  } else if (state.step === "edit") {
    renderEditStep(bodyHost, state.view, {
      onChange(v) {
        state.view = v;
      },
      onSaveLocal() {
        try {
          localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(state.view));
          state.flash = { kind: "ok", text: translate("Draft saved in your browser's localStorage (stays on this device).") };
          void render("save");
        } catch {
          state.flash = { kind: "err", text: translate("Could not write to localStorage.") };
          void render("save");
        }
      },
      async onForgetAll() {
        try { localStorage.removeItem(LOCAL_DRAFT_KEY); } catch {}
        await forgetSession();
        state.view = JSON.parse(JSON.stringify(SAMPLE_SYNTHETIC_CV));
        state.hasImported = false;
        state.flash = { kind: "ok", text: translate("Cleared local draft, browser memory, and any active server session.") };
        state.step = "import";
        void render();
      },
      onNext() {
        state.flash = null;
        state.step = "gallery";
        void render("step");
      },
    });
  } else if (state.step === "gallery") {
    await ensureTemplatesLoaded();
    cleanupView = renderGalleryStep(
      bodyHost,
      state.view,
      {
        templates: state.templates,
        selectedId: state.selectedId,
        filter: state.filter,
        areaFilter: state.areaFilter,
        seed: state.seed,
      },
      {
        onSelect(id) {
          state.selectedId = id;
          state.flash = null;
          void render();
        },
        onFilter(filter) {
          state.filter = filter;
          void render();
        },
        onAreaFilter(area) {
          state.areaFilter = area;
          void render();
        },
        onClearFilters() {
          state.filter = "all";
          state.areaFilter = "all";
          void render();
        },
        onSeed(seed) {
          state.seed = seed;
          void render();
        },
        onRequestDownload() {
          state.flash = null;
          state.step = "export";
          void render("step");
        },
      },
    );
    // Normalize gallery heading & strip dev/legacy copy without modifying gallery-step.ts
    const galleryH2 = bodyHost.querySelector("h2");
    if (galleryH2) {
      const h1 = document.createElement("h1");
      h1.textContent = galleryH2.textContent;
      galleryH2.replaceWith(h1);
    }
    bodyHost.querySelectorAll(".preview-bar code").forEach((el) => el.remove());
  } else if (state.step === "export") {
    await ensureTemplatesLoaded();
    cleanupView = renderRequestLinkStep(bodyHost, {
      view: state.view,
      templates: state.templates,
      selectedId: state.selectedId,
      seed: state.seed,
      onBackToGallery() {
        state.flash = null;
        state.step = "gallery";
        void render("step");
      },
      onForgotten() {
        state.flash = { kind: "ok", text: translate("Draft and session forgotten.") };
        state.step = "import";
        void render();
      },
    });
  }

  // Only explicit actions request focus. A late render must not take it from
  // a control the user reached, or from the gallery's own focus restoration.
  if (!focus || !bodyHost.isConnected || document.activeElement !== document.body) return;
  const target = bodyHost.querySelector<HTMLElement>(focus === "save" ? "#aj-save-local" : "h1, h2");
  if (focus === "step") target?.setAttribute("tabindex", "-1");
  target?.focus();
}

window.addEventListener("popstate", async () => {
  const controls=Array.from(document.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('#app input:not([type="file"]),#app textarea,#app select'));
  const values=controls.map(control=>({value:control.value,checked:typeof HTMLInputElement!=="undefined"&&control instanceof HTMLInputElement?control.checked:false}));
  const priorRoute=state.route;
  setLocale(localeFromPath(location.pathname));
  state.route = detectRoute();
  state.flash = null;
  await render();
  if(priorRoute==="/"&&state.route==="/")document.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('#app input:not([type="file"]),#app textarea,#app select').forEach((control,index)=>{
    const prior=values[index];if(!prior)return;
    control.value=prior.value;
    if(typeof HTMLInputElement!=="undefined"&&control instanceof HTMLInputElement)control.checked=prior.checked;
  });
});

void render();
