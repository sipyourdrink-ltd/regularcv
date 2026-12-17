import { translate, ui, message } from "../i18n.js";
import { SAMPLE_SYNTHETIC_CV, type CVView } from "@regularcv/schema";
import { parseJsonResume, parseLinkedInZip, parsePdfCV, parsePlainTextCV } from "@regularcv/importers";
import { sydIconSvg } from "../icons.js";
import { SAMPLE_CAROUSEL_ITEMS, type SampleCarouselItem } from "../sample-carousel-data.js";

export interface ImportCallbacks {
  onImported(view: CVView, sourceLabel: string): void;
}

const GITHUB_REPO_URL = "https://github.com/sipyourdrink-ltd/regularcv";
const VISIBLE_SAMPLE_COUNT = 12;

export function shuffleSamplePool(items: readonly SampleCarouselItem[]): SampleCarouselItem[] {
  const copy = items.slice();
  if (copy.length <= 1) return copy;
  const rand = new Uint32Array(copy.length);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(rand);
  } else {
    for (let i = 0; i < copy.length; i++) {
      rand[i] = Math.floor(Math.random() * 0x100000000);
    }
  }
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rand[i]! % (i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

export function renderImportStep(container: HTMLElement, cb: ImportCallbacks): () => void {
  container.innerHTML = "";

  const hero = document.createElement("section");
  hero.className = "hero";
  hero.innerHTML = ui`
    <h1>A builder for even more boring CVs.</h1>
    <p class="hero-sub">Paste your CV, pick a layout, download. Free.</p>
    <p class="hero-proofread">A site made <s class="red-pen-strike">by</s> <ins class="red-pen-insert"><span class="red-pen-caret" aria-hidden="true">^</span>for</ins> the unemployed.</p>
    <p class="hero-disclaimer">Warning: We cannot guarantee that using CV templates from this site will positively affect your career or adjacent areas of life, and we cannot recommend any specific template. Some of them, though, are pretty likely to affect your ventures negatively. Just saying.</p>
    <ul class="hero-facts" aria-label="How this builder works">
      <li>Free, including the download: no paywall at the last step, no card, no account.</li>
      <li>We ask for your email address only to stop bots: one message with a one-time link, nothing else. No puzzle to solve.</li>
      <li><a href="${GITHUB_REPO_URL}" target="_blank" rel="noopener">Source code on GitHub.</a></li>
    </ul>
  `;
  container.appendChild(hero);

  const statusBox = document.createElement("div");
  container.appendChild(statusBox);

  const grid = document.createElement("div");
  grid.className = "grid-2";

  // Left: Paste plain text (primary path)
  const pasteCard = document.createElement("div");
  pasteCard.className = "card";
  pasteCard.innerHTML = ui`
    <h2>Paste your CV</h2>
    <p class="muted">Paste plain text or Markdown. Extracts dates, roles, stack, and languages locally in your browser — no invented facts.</p>
    <div class="field">
      <label class="field-label" for="aj-paste">CV text</label>
      <textarea id="aj-paste" rows="8" placeholder="Priya Nair&#10;Distributed Systems Engineer&#10;priya@example.com&#10;&#10;Experience&#10;2023–2026 | Staff Engineer | Northbridge Ltd&#10;- Built ClickHouse ingestion pipeline"></textarea>
    </div>
    <div class="row-actions">
      <button type="button" class="btn primary" id="aj-parse-text">Parse pasted CV ${sydIconSvg("arrow-right", 14)} Review</button>
      <button type="button" class="btn-link" id="aj-load-sample">Load synthetic sample CV (Priya Nair)</button>
    </div>
  `;

  // Right: File uploads (PDF, JSON Resume, LinkedIn ZIP)
  const fileCard = document.createElement("div");
  fileCard.className = "card";
  fileCard.innerHTML = ui`
    <h2>Or upload a PDF or file</h2>
    <p class="muted">Supported formats: <strong>PDF (.pdf)</strong>, <strong>JSON Resume (.json)</strong>, or official <strong>LinkedIn export (.zip)</strong> containing Profile.csv &amp; Positions.csv. Parsed locally — nothing leaves your device until you preview.</p>
    <div class="dropzone">
      <div><strong>Choose .pdf, .json, or .zip</strong></div>
      <div class="muted" style="margin:4px 0 0">Parsed locally in your browser</div>
      <input type="file" id="aj-file" accept=".pdf,.json,.zip,application/pdf,application/json,application/zip" aria-label="Upload CV file (.pdf, .json, or .zip)" />
    </div>
    <div class="banner" style="margin-bottom:0">
      <strong>No invented facts:</strong> Heuristic extraction only — no LLM calls, no invented percentages, no skill bars, and blank employers stay blank.
    </div>
  `;

  grid.append(pasteCard, fileCard);
  container.appendChild(grid);

  // Sample layouts carousel: rotated from all 104 pre-rendered WebP thumbnails on each visit
  let pool = shuffleSamplePool(SAMPLE_CAROUSEL_ITEMS);
  const totalCount = pool.length;
  const shownCount = Math.min(VISIBLE_SAMPLE_COUNT, totalCount);

  const carousel = document.createElement("section");
  carousel.className = "samples-section";
  carousel.setAttribute("aria-label", translate("Sample CV layouts"));
  carousel.innerHTML = ui`
    <div class="samples-head">
      <div>
        <h2>Sample layouts</h2>
        <p class="muted" style="margin:0">${shownCount} of ${totalCount} layouts rotated from the full catalog (Priya Nair sample CV). Click any tile to enlarge; use arrow keys to browse.</p>
      </div>
      <div class="samples-nav">
        <button type="button" class="btn sm" id="aj-samples-shuffle" aria-label="Shuffle sample layouts from all ${totalCount} templates">${sydIconSvg("shuffle", 14)} Shuffle</button>
        <button type="button" class="btn sm icon-btn" id="aj-samples-prev" aria-label="Previous layout samples">${sydIconSvg("arrow-left", 15)}</button>
        <button type="button" class="btn sm icon-btn" id="aj-samples-next" aria-label="Next layout samples">${sydIconSvg("arrow-right", 15)}</button>
      </div>
    </div>
    <div class="samples-track" id="aj-samples-track" tabindex="0" role="region" aria-label="Scrollable layout samples — press Left or Right arrow keys to move between layouts"></div>
  `;

  const trackEl = carousel.querySelector("#aj-samples-track") as HTMLElement;
  const dialog = document.createElement("dialog");
  dialog.className = "sample-dialog";
  dialog.setAttribute("aria-labelledby", "aj-sample-dlg-title");
  dialog.innerHTML = ui`
    <div class="sample-dialog-inner">
      <div class="sample-dialog-head">
        <div>
          <h3 id="aj-sample-dlg-title"></h3>
          <p class="muted" id="aj-sample-dlg-sub" style="margin:0"></p>
        </div>
        <button type="button" class="btn sm icon-btn" id="aj-sample-dlg-close" aria-label="Close preview">${sydIconSvg("x", 15)}</button>
      </div>
      <div class="sample-dialog-body">
        <button type="button" class="sample-dialog-arrow prev" id="aj-sample-dlg-prev" aria-label="Previous layout preview (Left arrow)">${sydIconSvg("caret-left", 18)}</button>
        <img id="aj-sample-dlg-img" src="" alt="" />
        <button type="button" class="sample-dialog-arrow next" id="aj-sample-dlg-next" aria-label="Next layout preview (Right arrow)">${sydIconSvg("caret-right", 18)}</button>
      </div>
      <div class="sample-dialog-foot">
        <div class="sample-dialog-pager">
          <span class="mono" id="aj-sample-dlg-count" aria-live="polite"></span>
          <span class="muted sample-dialog-hint">${sydIconSvg("arrow-left", 12)} ${sydIconSvg("arrow-right", 12)} keys browse all ${totalCount}</span>
        </div>
        <div class="sample-dialog-actions">
          <button type="button" class="btn primary" id="aj-sample-dlg-start">Start with your CV</button>
          <button type="button" class="btn" id="aj-sample-dlg-dismiss">Close</button>
        </div>
      </div>
    </div>
  `;

  const reducedMotionMq =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  let activeDialogIndex = 0;
  let lastTriggerEl: HTMLElement | null = null;
  let restoreFocusOnClose = true;

  const isDialogOpen = () => dialog.open || dialog.hasAttribute("open");

  const restoreDialogFocus = () => {
    const tiles = Array.from(trackEl.querySelectorAll<HTMLButtonElement>(".sample-tile"));
    const targetTile = activeDialogIndex < tiles.length ? tiles[activeDialogIndex] : null;
    if (targetTile) {
      targetTile.focus({ preventScroll: true });
      targetTile.scrollIntoView({
        behavior: reducedMotionMq?.matches ? "auto" : "smooth",
        block: "nearest",
        inline: "nearest",
      });
    } else if (lastTriggerEl && document.contains(lastTriggerEl)) {
      lastTriggerEl.focus({ preventScroll: true });
    }
  };

  dialog.addEventListener("close", () => {
    const shouldRestore = restoreFocusOnClose;
    restoreFocusOnClose = true;
    if (shouldRestore) restoreDialogFocus();
  });

  const preloadNeighbor = (idx: number) => {
    const item = pool[(idx + pool.length) % pool.length];
    if (!item || typeof Image === "undefined") return;
    const pre = new Image();
    pre.decoding = "async";
    pre.src = item.thumb;
  };

  const syncDialogView = () => {
    const item = pool[activeDialogIndex];
    if (!item) return;
    const titleEl = dialog.querySelector("#aj-sample-dlg-title") as HTMLElement;
    const subEl = dialog.querySelector("#aj-sample-dlg-sub") as HTMLElement;
    const imgEl = dialog.querySelector("#aj-sample-dlg-img") as HTMLImageElement;
    const countEl = dialog.querySelector("#aj-sample-dlg-count") as HTMLElement;
    titleEl.textContent = item.name;
    subEl.textContent = message`${item.group} layout · rendered with fictional sample CV (Priya Nair)`;
    imgEl.src = item.thumb;
    imgEl.alt = item.alt;
    countEl.textContent = message`${activeDialogIndex + 1} / ${pool.length}`;
    preloadNeighbor(activeDialogIndex + 1);
    preloadNeighbor(activeDialogIndex - 1);
  };

  const stepDialog = (delta: 1 | -1) => {
    if (pool.length === 0) return;
    activeDialogIndex = (activeDialogIndex + delta + pool.length) % pool.length;
    syncDialogView();
  };

  const openSampleDialog = (index: number, triggerEl?: HTMLElement) => {
    activeDialogIndex = ((index % pool.length) + pool.length) % pool.length;
    lastTriggerEl = triggerEl ?? (document.activeElement as HTMLElement | null);
    restoreFocusOnClose = true;
    syncDialogView();
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  };

  const closeSampleDialog = (restoreFocus = true) => {
    if (!isDialogOpen()) return;
    if (typeof dialog.close === "function" && dialog.open) {
      restoreFocusOnClose = restoreFocus;
      dialog.close();
    } else {
      dialog.removeAttribute("open");
      if (restoreFocus) restoreDialogFocus();
    }
  };

  const renderSampleTiles = () => {
    trackEl.innerHTML = "";
    const visible = pool.slice(0, shownCount);
    visible.forEach((item, idx) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "sample-tile";
      tile.dataset.poolIndex = String(idx);
      tile.innerHTML = ui`
        <span class="sample-tile-frame">
          <img width="420" height="594" loading="lazy" decoding="async" />
        </span>
        <span class="sample-tile-meta">
          <span class="sample-tile-name"></span>
          <span class="sample-tile-group"></span>
        </span>
      `;
      const tileImg = tile.querySelector("img") as HTMLImageElement;
      tileImg.src = item.thumb;
      tileImg.alt = item.alt;
      tile.querySelector(".sample-tile-name")!.textContent = item.name;
      tile.querySelector(".sample-tile-group")!.textContent = item.group;
      tile.addEventListener("click", () => openSampleDialog(idx, tile));
      trackEl.appendChild(tile);
    });
    trackEl.scrollLeft = 0;
  };

  renderSampleTiles();
  container.append(carousel, dialog);

  const scrollStep = (dir: 1 | -1) => {
    const tile = trackEl.querySelector<HTMLElement>(".sample-tile");
    const stepPx = tile ? tile.offsetWidth + 12 : 200;
    const behavior: ScrollBehavior = reducedMotionMq?.matches ? "auto" : "smooth";
    if (dir === 1 && trackEl.scrollLeft + trackEl.clientWidth >= trackEl.scrollWidth - 8) {
      trackEl.scrollTo({ left: 0, behavior });
    } else if (dir === -1 && trackEl.scrollLeft <= 4) {
      trackEl.scrollTo({ left: trackEl.scrollWidth, behavior });
    } else {
      trackEl.scrollBy({ left: dir * stepPx * 2, behavior });
    }
  };

  // Keyboard arrow navigation across carousel tiles
  trackEl.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") {
      return;
    }
    const tiles = Array.from(trackEl.querySelectorAll<HTMLButtonElement>(".sample-tile"));
    if (tiles.length === 0) return;
    e.preventDefault();
    const cur = tiles.indexOf(document.activeElement as HTMLButtonElement);
    let nextIdx = 0;
    if (e.key === "ArrowRight") {
      nextIdx = cur < 0 ? 0 : (cur + 1) % tiles.length;
    } else if (e.key === "ArrowLeft") {
      nextIdx = cur < 0 ? tiles.length - 1 : (cur - 1 + tiles.length) % tiles.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = tiles.length - 1;
    }
    const target = tiles[nextIdx]!;
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      behavior: reducedMotionMq?.matches ? "auto" : "smooth",
      block: "nearest",
      inline: "nearest",
    });
  });

  // Keyboard arrow navigation when the preview lightbox dialog is open
  const onWindowKeyDown = (e: KeyboardEvent) => {
    if (!isDialogOpen()) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepDialog(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepDialog(1);
    } else if (e.key === "Home") {
      e.preventDefault();
      activeDialogIndex = 0;
      syncDialogView();
    } else if (e.key === "End") {
      e.preventDefault();
      activeDialogIndex = Math.max(0, pool.length - 1);
      syncDialogView();
    } else if (e.key === "Escape" && !dialog.open && dialog.hasAttribute("open")) {
      e.preventDefault();
      closeSampleDialog(true);
    }
  };
  window.addEventListener("keydown", onWindowKeyDown);

  carousel.querySelector("#aj-samples-shuffle")!.addEventListener("click", () => {
    pool = shuffleSamplePool(SAMPLE_CAROUSEL_ITEMS);
    renderSampleTiles();
  });
  carousel.querySelector("#aj-samples-prev")!.addEventListener("click", () => scrollStep(-1));
  carousel.querySelector("#aj-samples-next")!.addEventListener("click", () => scrollStep(1));

  let paused = false;
  let timerId: number | null = null;
  const startAutoAdvance = () => {
    if (timerId !== null) return;
    if (reducedMotionMq?.matches) return;
    timerId = window.setInterval(() => {
      if (paused || isDialogOpen() || reducedMotionMq?.matches) return;
      scrollStep(1);
    }, 4500);
  };
  const stopAutoAdvance = () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };

  carousel.addEventListener("pointerenter", () => {
    paused = true;
  });
  carousel.addEventListener("pointerleave", () => {
    paused = false;
  });
  carousel.addEventListener("focusin", () => {
    paused = true;
  });
  carousel.addEventListener("focusout", (e) => {
    if (!carousel.contains(e.relatedTarget as Node | null)) {
      paused = false;
    }
  });

  const onReducedMotionChange = () => {
    if (reducedMotionMq?.matches) stopAutoAdvance();
    else startAutoAdvance();
  };
  reducedMotionMq?.addEventListener?.("change", onReducedMotionChange);
  startAutoAdvance();

  dialog.querySelector("#aj-sample-dlg-prev")!.addEventListener("click", () => stepDialog(-1));
  dialog.querySelector("#aj-sample-dlg-next")!.addEventListener("click", () => stepDialog(1));
  dialog.querySelector("#aj-sample-dlg-close")!.addEventListener("click", () => closeSampleDialog(true));
  dialog.querySelector("#aj-sample-dlg-dismiss")!.addEventListener("click", () => closeSampleDialog(true));
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) closeSampleDialog(true);
  });
  dialog.querySelector("#aj-sample-dlg-start")!.addEventListener("click", () => {
    closeSampleDialog(false);
    const pasteEl = pasteCard.querySelector("#aj-paste") as HTMLTextAreaElement;
    pasteEl.scrollIntoView({ behavior: reducedMotionMq?.matches ? "auto" : "smooth", block: "center" });
    pasteEl.focus();
  });

  const showError = (msg: string) => {
    statusBox.innerHTML = ui`<div class="banner err" role="alert"></div>`;
    statusBox.firstElementChild!.textContent = msg;
  };

  pasteCard.querySelector("#aj-load-sample")!.addEventListener("click", () => {
    const clone = JSON.parse(JSON.stringify(SAMPLE_SYNTHETIC_CV)) as CVView;
    cb.onImported(clone, translate("Synthetic sample CV (Priya Nair)"));
  });

  pasteCard.querySelector("#aj-parse-text")!.addEventListener("click", () => {
    const raw = (pasteCard.querySelector("#aj-paste") as HTMLTextAreaElement).value.trim();
    if (!raw) {
      showError(translate("Paste your CV text first, or load the synthetic sample CV."));
      return;
    }
    try {
      const parsed = parsePlainTextCV(raw);
      cb.onImported(parsed, translate("Pasted plain text"));
    } catch (err) {
      showError(err instanceof Error ? message`Could not import. Technical details (EN): ${err.message}` : translate("Could not parse text."));
    }
  });

  const fileInput = fileCard.querySelector("#aj-file") as HTMLInputElement;
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    statusBox.innerHTML = ui`<div class="banner">Parsing ${file.name} locally…</div>`;
    const lower = file.name.toLowerCase();
    const source = lower.endsWith(".json")
      ? "json"
      : lower.endsWith(".zip")
        ? "linkedin-zip"
        : lower.endsWith(".pdf")
          ? "pdf"
          : "paste";
    try {
      if (source === "json") {
        const txt = await file.text();
        const parsed = parseJsonResume(txt);
        cb.onImported(parsed, message`JSON Resume (${file.name})`);
      } else if (source === "linkedin-zip") {
        const buf = new Uint8Array(await file.arrayBuffer());
        const parsed = await parseLinkedInZip(buf);
        cb.onImported(parsed, message`LinkedIn export ZIP (${file.name})`);
      } else if (source === "pdf") {
        const buf = new Uint8Array(await file.arrayBuffer());
        const parsed = await parsePdfCV(buf);
        cb.onImported(parsed, message`PDF (${file.name})`);
      } else {
        const txt = await file.text();
        const parsed = parsePlainTextCV(txt);
        cb.onImported(parsed, message`Text file (${file.name})`);
      }
    } catch (err) {
      showError(err instanceof Error ? message`Could not import. Technical details (EN): ${err.message}` : translate("Failed to import file."));
    } finally {
      fileInput.value = "";
    }
  });

  return () => {
    stopAutoAdvance();
    window.removeEventListener("keydown", onWindowKeyDown);
    reducedMotionMq?.removeEventListener?.("change", onReducedMotionChange);
    closeSampleDialog(false);
  };
}
