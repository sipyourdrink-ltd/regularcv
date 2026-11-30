import { SAMPLE_SYNTHETIC_CV, type CVView } from "@regularcv/schema";
import { parseJsonResume, parseLinkedInZip, parsePdfCV, parsePlainTextCV } from "@regularcv/importers";
import { SAMPLE_CAROUSEL_ITEMS, type SampleCarouselItem } from "../sample-carousel-data.js";

export interface ImportCallbacks {
  onImported(view: CVView, sourceLabel: string): void;
}

const GITHUB_REPO_URL = "https://github.com/sipyourdrink-ltd/regularcv";

export function renderImportStep(container: HTMLElement, cb: ImportCallbacks): () => void {
  container.innerHTML = "";

  const hero = document.createElement("section");
  hero.className = "hero";
  hero.innerHTML = `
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
  pasteCard.innerHTML = `
    <h2>Paste your CV</h2>
    <p class="muted">Paste plain text or Markdown. Extracts dates, roles, stack, and languages locally in your browser — no invented facts.</p>
    <div class="field">
      <label class="field-label" for="aj-paste">CV text</label>
      <textarea id="aj-paste" rows="8" placeholder="Priya Nair&#10;Distributed Systems Engineer&#10;priya@example.com&#10;&#10;Experience&#10;2023–2026 | Staff Engineer | Northbridge Ltd&#10;- Built ClickHouse ingestion pipeline"></textarea>
    </div>
    <div class="row-actions">
      <button type="button" class="btn primary" id="aj-parse-text">Parse pasted CV &rarr; Review</button>
      <button type="button" class="btn-link" id="aj-load-sample">Load synthetic sample CV (Priya Nair)</button>
    </div>
  `;

  // Right: File uploads (PDF, JSON Resume, LinkedIn ZIP)
  const fileCard = document.createElement("div");
  fileCard.className = "card";
  fileCard.innerHTML = `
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

  // Sample layouts carousel (pre-rendered WebP thumbnails of SAMPLE_SYNTHETIC_CV)
  const carousel = document.createElement("section");
  carousel.className = "samples-section";
  carousel.setAttribute("aria-label", "Sample CV layouts");
  carousel.innerHTML = `
    <div class="samples-head">
      <div>
        <h2>Sample layouts</h2>
        <p class="muted" style="margin:0">12 of 74 layouts rendered with the fictional sample CV (Priya Nair). Click any tile to enlarge.</p>
      </div>
      <div class="samples-nav">
        <button type="button" class="btn sm" id="aj-samples-prev" aria-label="Previous layout samples">&larr;</button>
        <button type="button" class="btn sm" id="aj-samples-next" aria-label="Next layout samples">&rarr;</button>
      </div>
    </div>
    <div class="samples-track" id="aj-samples-track" tabindex="0" role="region" aria-label="Scrollable layout samples"></div>
  `;

  const trackEl = carousel.querySelector("#aj-samples-track") as HTMLElement;
  const dialog = document.createElement("dialog");
  dialog.className = "sample-dialog";
  dialog.setAttribute("aria-labelledby", "aj-sample-dlg-title");
  dialog.innerHTML = `
    <div class="sample-dialog-inner">
      <div class="sample-dialog-head">
        <div>
          <h3 id="aj-sample-dlg-title"></h3>
          <p class="muted" id="aj-sample-dlg-sub" style="margin:0"></p>
        </div>
        <button type="button" class="btn sm" id="aj-sample-dlg-close" aria-label="Close preview">&times;</button>
      </div>
      <div class="sample-dialog-body">
        <img id="aj-sample-dlg-img" src="" alt="" />
      </div>
      <div class="sample-dialog-foot">
        <button type="button" class="btn primary" id="aj-sample-dlg-start">Start with your CV</button>
        <button type="button" class="btn" id="aj-sample-dlg-dismiss">Close</button>
      </div>
    </div>
  `;

  const openSampleDialog = (item: SampleCarouselItem) => {
    const titleEl = dialog.querySelector("#aj-sample-dlg-title") as HTMLElement;
    const subEl = dialog.querySelector("#aj-sample-dlg-sub") as HTMLElement;
    const imgEl = dialog.querySelector("#aj-sample-dlg-img") as HTMLImageElement;
    titleEl.textContent = item.name;
    subEl.textContent = `${item.group} layout · rendered with fictional sample CV (Priya Nair)`;
    imgEl.src = item.thumb;
    imgEl.alt = item.alt;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  };

  const closeSampleDialog = () => {
    if (typeof dialog.close === "function" && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
  };

  for (const item of SAMPLE_CAROUSEL_ITEMS) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "sample-tile";
    tile.innerHTML = `
      <span class="sample-tile-frame">
        <img src="${item.thumb}" alt="${item.alt}" width="420" height="594" loading="lazy" decoding="async" />
      </span>
      <span class="sample-tile-meta">
        <span class="sample-tile-name"></span>
        <span class="sample-tile-group"></span>
      </span>
    `;
    tile.querySelector(".sample-tile-name")!.textContent = item.name;
    tile.querySelector(".sample-tile-group")!.textContent = item.group;
    tile.addEventListener("click", () => openSampleDialog(item));
    trackEl.appendChild(tile);
  }

  container.append(carousel, dialog);

  const reducedMotionMq =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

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

  carousel.querySelector("#aj-samples-prev")!.addEventListener("click", () => scrollStep(-1));
  carousel.querySelector("#aj-samples-next")!.addEventListener("click", () => scrollStep(1));

  let paused = false;
  let timerId: number | null = null;
  const startAutoAdvance = () => {
    if (timerId !== null) return;
    if (reducedMotionMq?.matches) return;
    timerId = window.setInterval(() => {
      if (paused || dialog.open || reducedMotionMq?.matches) return;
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

  dialog.querySelector("#aj-sample-dlg-close")!.addEventListener("click", closeSampleDialog);
  dialog.querySelector("#aj-sample-dlg-dismiss")!.addEventListener("click", closeSampleDialog);
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) closeSampleDialog();
  });
  dialog.querySelector("#aj-sample-dlg-start")!.addEventListener("click", () => {
    closeSampleDialog();
    const pasteEl = pasteCard.querySelector("#aj-paste") as HTMLTextAreaElement;
    pasteEl.scrollIntoView({ behavior: reducedMotionMq?.matches ? "auto" : "smooth", block: "center" });
    pasteEl.focus();
  });

  const showError = (msg: string) => {
    statusBox.innerHTML = `<div class="banner err" role="alert"></div>`;
    statusBox.firstElementChild!.textContent = msg;
  };

  pasteCard.querySelector("#aj-load-sample")!.addEventListener("click", () => {
    const clone = JSON.parse(JSON.stringify(SAMPLE_SYNTHETIC_CV)) as CVView;
    cb.onImported(clone, "Synthetic sample CV (Priya Nair)");
  });

  pasteCard.querySelector("#aj-parse-text")!.addEventListener("click", () => {
    const raw = (pasteCard.querySelector("#aj-paste") as HTMLTextAreaElement).value.trim();
    if (!raw) {
      showError("Paste your CV text first, or load the synthetic sample CV.");
      return;
    }
    try {
      const parsed = parsePlainTextCV(raw);
      cb.onImported(parsed, "Pasted plain text");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Could not parse text.");
    }
  });

  const fileInput = fileCard.querySelector("#aj-file") as HTMLInputElement;
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    statusBox.innerHTML = `<div class="banner">Parsing ${file.name} locally…</div>`;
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
        cb.onImported(parsed, `JSON Resume (${file.name})`);
      } else if (source === "linkedin-zip") {
        const buf = new Uint8Array(await file.arrayBuffer());
        const parsed = await parseLinkedInZip(buf);
        cb.onImported(parsed, `LinkedIn export ZIP (${file.name})`);
      } else if (source === "pdf") {
        const buf = new Uint8Array(await file.arrayBuffer());
        const parsed = await parsePdfCV(buf);
        cb.onImported(parsed, `PDF (${file.name})`);
      } else {
        const txt = await file.text();
        const parsed = parsePlainTextCV(txt);
        cb.onImported(parsed, `Text file (${file.name})`);
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to import file.");
    } finally {
      fileInput.value = "";
    }
  });

  return () => {
    stopAutoAdvance();
    reducedMotionMq?.removeEventListener?.("change", onReducedMotionChange);
    closeSampleDialog();
  };
}
