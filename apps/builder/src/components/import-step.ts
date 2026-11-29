import { SAMPLE_SYNTHETIC_CV, type CVView } from "@regularcv/schema";
import { parseJsonResume, parseLinkedInZip, parsePdfCV, parsePlainTextCV } from "@regularcv/importers";

export interface ImportCallbacks {
  onImported(view: CVView, sourceLabel: string): void;
}

export function renderImportStep(container: HTMLElement, cb: ImportCallbacks): void {
  container.innerHTML = "";

  const hero = document.createElement("section");
  hero.className = "hero";
  hero.innerHTML = `
    <h1>A builder for even more boring CVs.</h1>
    <p class="hero-sub">Paste your CV, pick a layout, download. Free.</p>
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
      <textarea id="aj-paste" rows="11" placeholder="Priya Nair&#10;Distributed Systems Engineer&#10;priya@example.com&#10;&#10;Experience&#10;2023–2026 | Staff Engineer | Northbridge Ltd&#10;- Built ClickHouse ingestion pipeline"></textarea>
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
}
