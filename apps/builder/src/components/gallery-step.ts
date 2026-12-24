import { translate, ui, message } from "../i18n.js";
import { fit, type CVView, type TemplateKind, type TemplateMeta } from "@regularcv/schema";
import { sydIconSvg } from "../icons.js";

let previewFrameSeq = 0;
let focusActiveCardNextMount = false;
let focusControlIdNextMount: "aj-prev-tpl" | "aj-next-tpl" | null = null;

export type GalleryFilter = "all" | TemplateKind;

export interface GalleryState {
  templates: TemplateMeta[];
  selectedId: string;
  filter: GalleryFilter;
  areaFilter: string;
  seed: number;
}

export interface GalleryCallbacks {
  onSelect(id: string): void;
  onFilter(filter: GalleryFilter): void;
  onAreaFilter(area: string): void;
  onClearFilters(): void;
  onSeed(seed: number): void;
  onRequestDownload(): void;
}

export function resolveGallerySelection(
  filtered: TemplateMeta[],
  selectedId: string,
): { selected: TemplateMeta | null; filteredIndex: number } {
  const selected = filtered.find((t) => t.id === selectedId) ?? filtered[0] ?? null;
  return {
    selected,
    filteredIndex: selected ? filtered.findIndex((t) => t.id === selected.id) : -1,
  };
}

/**
 * Strictly enforce ONE live preview iframe at a time to prevent GPU/AudioContext OoM:
 * stop -> blank -> remove -> create next.
 */
export function teardownPreviewIframe(host: HTMLElement): void {
  const existing = host.querySelectorAll("iframe");
  existing.forEach((frame) => {
    try {
      frame.srcdoc = "";
      frame.src = "about:blank";
    } catch {
      /* ignore cross-origin sandbox access */
    }
    frame.remove();
  });
}

export function renderGalleryStep(
  container: HTMLElement,
  view: CVView,
  state: GalleryState,
  cb: GalleryCallbacks,
): () => void {
  container.innerHTML = "";
  let iframeHost: HTMLElement | null = null;

  const areas = [...new Set(state.templates.map((t) => t.area).filter((a): a is string => Boolean(a)))].sort((a, b) =>
    a.localeCompare(b),
  );
  const activeArea = state.areaFilter !== "all" && areas.includes(state.areaFilter) ? state.areaFilter : "all";

  const filtered = state.templates.filter((t) => {
    const kindOk = state.filter === "all" ? true : t.kind === state.filter;
    const areaOk = activeArea === "all" ? true : t.area === activeArea;
    return kindOk && areaOk;
  });
  const { selected, filteredIndex: selectedFilteredIdx } = resolveGallerySelection(
    filtered,
    state.selectedId,
  );

  const topCard = document.createElement("div");
  topCard.className = "card";
  topCard.innerHTML = ui`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div>
        <h2>Choose a layout &amp; preview live</h2>
        <p class="muted" style="margin:0">
          <strong>For job applications, start with Plain CV.</strong> Creative layouts are for portfolios and personal sharing.<br>
          Live previews are free without login and carry a baked-in <strong>PREVIEW &middot; regularcv.com</strong> watermark.
          Use Left/Right arrow keys to step across layouts; one sandboxed iframe runs at a time.
        </p>
      </div>
      <div class="row-actions">
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600">
          <span>Seed</span>
          <input type="number" id="aj-seed" value="${state.seed}" style="width:110px;padding:6px 8px" />
        </label>
        <button type="button" class="btn sm" id="aj-rand-seed">${sydIconSvg("shuffle", 13)} Roll seed</button>
        <button type="button" class="btn primary" id="aj-go-download">Get clean download link ${sydIconSvg("arrow-right", 14)}</button>
      </div>
    </div>
  `;
  container.appendChild(topCard);

  const layout = document.createElement("div");
  layout.className = "gallery-layout";

  // Left sidebar: kind filter pills, optional area filter, and template cards
  const sidebar = document.createElement("div");
  sidebar.className = "card";
  sidebar.style.marginBottom = "0";

  const areaBase = activeArea === "all" ? state.templates : state.templates.filter((t) => t.area === activeArea);
  const kindCounts: Record<TemplateKind, number> = {
    animated: areaBase.filter((t) => t.kind === "animated").length,
    still: areaBase.filter((t) => t.kind === "still").length,
    game: areaBase.filter((t) => t.kind === "game").length,
    static: areaBase.filter((t) => t.kind === "static").length,
  };

  const kindPills: { key: GalleryFilter; label: string; count: number }[] = [
    { key: "all", label: translate("All"), count: areaBase.length },
    { key: "animated", label: translate("Animated"), count: kindCounts.animated },
    { key: "still", label: translate("Still"), count: kindCounts.still },
    { key: "game", label: translate("Game"), count: kindCounts.game },
    { key: "static", label: translate("Static"), count: kindCounts.static },
  ];

  sidebar.innerHTML = ui`
    <div class="pill-row" role="group" aria-label="Filter templates by kind">
      ${kindPills
        .map(
          (p) =>
            `<button type="button" class="pill ${state.filter === p.key ? "on" : ""}" aria-pressed="${state.filter === p.key}" data-f="${p.key}">${p.label} (${p.count})</button>`,
        )
        .join("")}
    </div>
    ${
      areas.length > 0
        ? ui`<div class="area-filter-row">
             <label for="aj-area-filter" class="area-filter-label">Area</label>
             <select id="aj-area-filter" class="area-select" aria-label="Filter templates by area"></select>
           </div>`
        : ""
    }
    <div class="tpl-list" id="aj-tpl-list"></div>
  `;

  if (areas.length > 0) {
    const areaSel = sidebar.querySelector("#aj-area-filter") as HTMLSelectElement;
    const allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = message`All areas (${state.templates.length})`;
    if (activeArea === "all") allOpt.selected = true;
    areaSel.appendChild(allOpt);
    for (const a of areas) {
      const opt = document.createElement("option");
      opt.value = a;
      const n = state.templates.filter((t) => t.area === a).length;
      opt.textContent = message`${a} (${n})`;
      if (activeArea === a) opt.selected = true;
      areaSel.appendChild(opt);
    }
    areaSel.addEventListener("change", () => cb.onAreaFilter(areaSel.value));
  }

  const listEl = sidebar.querySelector("#aj-tpl-list") as HTMLElement;
  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "muted";
    empty.style.padding = "10px 4px";
    empty.setAttribute("role", "status");
    empty.textContent = translate("No layouts match this kind + area filter.");
    listEl.appendChild(empty);
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "btn sm";
    clear.textContent = translate("Clear filters");
    clear.addEventListener("click", () => {
        focusActiveCardNextMount = true;
        cb.onClearFilters();
    });
    listEl.appendChild(clear);
  }
  for (const t of filtered) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `tpl-card${selected && t.id === selected.id ? " on" : ""}`;
    b.dataset.tplId = t.id;
    b.innerHTML = ui`
      <div class="tpl-card-top">
        <span class="tpl-name"></span>
        <span class="tpl-badges">
          <span class="tpl-kind"></span>
        </span>
      </div>
      <div class="tpl-formula"></div>
    `;
    b.querySelector(".tpl-name")!.textContent = t.name;
    b.querySelector(".tpl-kind")!.textContent = t.kind;
    if (t.area) {
      const areaBadge = document.createElement("span");
      areaBadge.className = "tpl-area";
      areaBadge.textContent = t.area;
      b.querySelector(".tpl-badges")!.appendChild(areaBadge);
    }
    b.querySelector(".tpl-formula")!.textContent = t.formula;
    b.addEventListener("click", () => cb.onSelect(t.id));
    listEl.appendChild(b);
  }

  // Right column: sandboxed preview + fit/rewrite panel
  const rightCol = document.createElement("div");

  const stage = document.createElement("div");
  stage.className = "preview-stage";
  stage.innerHTML = ui`
    <div class="preview-bar">
      <span id="aj-prev-title"></span>
      <div class="preview-bar-nav">
        <span class="mono preview-bar-count" id="aj-prev-count"></span>
        <button type="button" class="preview-nav-btn" id="aj-prev-tpl" aria-label="Previous layout (Left arrow)">${sydIconSvg("arrow-left", 13)}</button>
        <button type="button" class="preview-nav-btn" id="aj-next-tpl" aria-label="Next layout (Right arrow)">${sydIconSvg("arrow-right", 13)}</button>
      </div>
      <code>sandbox="allow-scripts" · watermarked preview</code>
    </div>
    <div class="iframe-host" id="aj-iframe-host"></div>
  `;
  const prevTitle = stage.querySelector("#aj-prev-title")!;
  const prevCount = stage.querySelector("#aj-prev-count") as HTMLElement;
  stage.querySelector<HTMLButtonElement>("#aj-prev-tpl")!.disabled = filtered.length === 0;
  stage.querySelector<HTMLButtonElement>("#aj-next-tpl")!.disabled = filtered.length === 0;
  if (selected) {
    const strong = document.createElement("strong");
    strong.textContent = selected.name;
    prevTitle.appendChild(strong);
    const metaSuffix = [selected.kind, selected.area].filter(Boolean).join(" · ");
    if (metaSuffix) {
      prevTitle.appendChild(document.createTextNode(` · ${metaSuffix}`));
    }
    prevCount.textContent =
      selectedFilteredIdx >= 0 ? message`${selectedFilteredIdx + 1} / ${filtered.length}` : "";
  } else {
    prevTitle.textContent = translate("No template");
    prevCount.textContent = "";
  }
  iframeHost = stage.querySelector("#aj-iframe-host");
  if (!selected && iframeHost) {
    const emptyPreview = document.createElement("div");
    emptyPreview.className = "muted";
    emptyPreview.setAttribute("role", "status");
    emptyPreview.style.padding = "24px";
    emptyPreview.textContent = translate("No preview is available because no layouts match these filters.");
    iframeHost.appendChild(emptyPreview);
  }
  rightCol.appendChild(stage);

  // Fit & Rewrite card (AI disabled in v1)
  const fitCard = document.createElement("div");
  fitCard.className = "card";
  fitCard.style.marginTop = "14px";
  const overflows = selected ? fit(view, selected) : [];
  fitCard.innerHTML = ui`
    <h3>Fit &amp; Rewrite</h3>
    <div id="aj-fit-status"></div>
    <div class="row-actions" style="margin-top:8px">
      <button type="button" class="btn" disabled title="AI rewrite is disabled in v1">Rewrite for this layout (AI) — unavailable in v1</button>
      <button type="button" class="btn primary" id="aj-go-download-2">Get clean download link ${sydIconSvg("arrow-right", 14)}</button>
    </div>
    <p class="muted" style="margin:8px 0 0;font-size:12px">
      AI rewrite is intentionally disabled in v1 (zero third-party LLM calls). Trim overflowing slots directly in Step 2 (Review &amp; edit) if needed.
    </p>
  `;
  fitCard.querySelector<HTMLButtonElement>("#aj-go-download-2")!.disabled = !selected;
  const fitStatus = fitCard.querySelector("#aj-fit-status")!;
  if (!selected) {
    fitStatus.textContent = translate("Select a layout to check whether the content fits.");
  } else if (overflows.length === 0) {
    fitStatus.innerHTML = ui`<div class="banner ok" style="margin:0">All ${selected?.slots.length ?? 0} layout slots fit within character budgets.</div>`;
  } else {
    const ul = document.createElement("ul");
    ul.className = "fit-list";
    for (const o of overflows) {
      const li = document.createElement("li");
      li.textContent = message`${o.slot}: ${o.used} / ${o.max} chars (+${o.used - o.max} over)`;
      ul.appendChild(li);
    }
    fitStatus.appendChild(ul);
  }
  rightCol.appendChild(fitCard);

  layout.append(sidebar, rightCol);
  container.appendChild(layout);

  // Keep active card scrolled into view (and focused if stepped via keyboard)
  const activeCardEl = listEl.querySelector<HTMLButtonElement>(".tpl-card.on");
  if (activeCardEl) {
    if (focusActiveCardNextMount) {
      focusActiveCardNextMount = false;
      activeCardEl.focus({ preventScroll: true });
    }
    activeCardEl.scrollIntoView({ block: "nearest" });
  } else {
    focusActiveCardNextMount = false;
  }

  if (focusControlIdNextMount) {
    const btnId = focusControlIdNextMount;
    focusControlIdNextMount = null;
    stage.querySelector<HTMLButtonElement>(`#${btnId}`)?.focus({ preventScroll: true });
  }

  const stepFiltered = (
    delta: 1 | -1,
    opts: { keepCardFocus?: boolean; controlId?: "aj-prev-tpl" | "aj-next-tpl" } = {},
  ) => {
    if (filtered.length <= 1) return;
    const baseIdx = selectedFilteredIdx >= 0 ? selectedFilteredIdx : 0;
    const nextIdx = (baseIdx + delta + filtered.length) % filtered.length;
    const nextTpl = filtered[nextIdx];
    if (!nextTpl || nextTpl.id === selected?.id) return;
    focusActiveCardNextMount = Boolean(opts.keepCardFocus);
    focusControlIdNextMount = opts.controlId ?? null;
    cb.onSelect(nextTpl.id);
  };

  stage.querySelector("#aj-prev-tpl")!.addEventListener("click", () =>
    stepFiltered(-1, { controlId: "aj-prev-tpl" }),
  );
  stage.querySelector("#aj-next-tpl")!.addEventListener("click", () =>
    stepFiltered(1, { controlId: "aj-next-tpl" }),
  );

  const onWindowKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const active = document.activeElement as HTMLElement | null;
    if (active) {
      const tag = active.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || active.isContentEditable) {
        return;
      }
    }
    const inTplList = Boolean(active && listEl.contains(active));
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepFiltered(-1, { keepCardFocus: inTplList });
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepFiltered(1, { keepCardFocus: inTplList });
    } else if (inTplList && e.key === "ArrowUp") {
      e.preventDefault();
      stepFiltered(-1, { keepCardFocus: true });
    } else if (inTplList && e.key === "ArrowDown") {
      e.preventDefault();
      stepFiltered(1, { keepCardFocus: true });
    }
  };
  window.addEventListener("keydown", onWindowKeyDown);

  // Wire controls
  sidebar.querySelectorAll<HTMLButtonElement>(".pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      const f = btn.dataset.f as GalleryFilter;
      cb.onFilter(f);
    });
  });

  const seedInput = topCard.querySelector("#aj-seed") as HTMLInputElement;
  seedInput.addEventListener("change", () => {
    const n = parseInt(seedInput.value, 10);
    if (Number.isFinite(n)) cb.onSeed(n >>> 0);
  });
  topCard.querySelector("#aj-rand-seed")!.addEventListener("click", () => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    cb.onSeed(buf[0]! >>> 0);
  });
  topCard.querySelector<HTMLButtonElement>("#aj-go-download")!.disabled = !selected;
  topCard.querySelector("#aj-go-download")!.addEventListener("click", () => cb.onRequestDownload());
  fitCard.querySelector("#aj-go-download-2")!.addEventListener("click", () => cb.onRequestDownload());

  // Mount exactly ONE sandboxed preview iframe for the selected template.
  // Posts via a same-origin form targeting the sandboxed iframe so the iframe receives
  // `/api/preview`'s own HTTP Content-Security-Policy header instead of inheriting the
  // parent SPA's strict `script-src 'self'` CSP (which blocks inline scripts in `srcdoc`).
  const loadPreview = () => {
    if (!selected || !iframeHost) return;
    teardownPreviewIframe(iframeHost);
    iframeHost.innerHTML = "";

    const frameName = `aj-preview-frame-${++previewFrameSeq}`;
    const frame = document.createElement("iframe");
    // Strict sandbox: allow-scripts ONLY (NO allow-same-origin, NO allow-downloads)
    frame.name = frameName;
    frame.setAttribute("sandbox", "allow-scripts");
    frame.setAttribute("referrerpolicy", "no-referrer");
    frame.title = message`Watermarked preview of ${selected.name}`;
    iframeHost.appendChild(frame);

    const form = document.createElement("form");
    form.method = "POST";
    form.action = "/api/preview";
    form.target = frameName;
    form.style.display = "none";
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = "payload";
    input.value = JSON.stringify({ templateId: selected.id, view, seed: state.seed });
    form.appendChild(input);
    document.body.appendChild(form);
    form.submit();
    form.remove();
  };

  loadPreview();

  return () => {
    window.removeEventListener("keydown", onWindowKeyDown);
    if (iframeHost) teardownPreviewIframe(iframeHost);
  };
}
