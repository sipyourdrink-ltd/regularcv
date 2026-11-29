#!/usr/bin/env node
/**
 * Regenerate the pre-rendered WebP layout thumbnails for the home-page carousel
 * (apps/builder/public/samples/<id>.webp) from SAMPLE_SYNTHETIC_CV, the fictional
 * Priya Nair sample. The layout list lives in apps/builder/src/sample-carousel-data.ts.
 *
 * Requirements:
 *   - Headless Chrome/Chromium (auto-detected or set CHROME_BIN)
 *   - `cwebp` on PATH (e.g. `brew install webp`)
 *
 * Usage (from the repo root):
 *   npm run generate:thumbs
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createServer } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../..");
const OUT_DIR = path.join(ROOT, "apps", "builder", "public", "samples");
const MAX_TOTAL_BYTES = 400 * 1024;
const THUMB_W = 420;
const THUMB_H = 594;
const WEBP_QUALITY = 74;

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }

  // Fallback: Playwright's cached Chromium on macOS
  const pwCache = path.join(os.homedir(), "Library/Caches/ms-playwright");
  if (fs.existsSync(pwCache)) {
    for (const entry of fs.readdirSync(pwCache).sort().reverse()) {
      const macBin = path.join(
        pwCache,
        entry,
        "chrome-mac-arm64",
        "Google Chrome for Testing.app",
        "Contents/MacOS/Google Chrome for Testing",
      );
      if (fs.existsSync(macBin)) return macBin;
    }
  }
  throw new Error("Could not find Chrome/Chromium binary. Set CHROME_BIN=/path/to/chrome.");
}

// Crop to the A4 page and hide the vol. 3 play badge in the poster frame.
const CHROME_CROP_CSS = `<style>
html,body{margin:0!important;padding:0!important;overflow:hidden!important;background:#fff!important}
#bar{display:none!important}
#stage{padding:0!important;margin:0!important;display:block!important}
.page{box-shadow:none!important;margin:0!important;zoom:1!important;transform:none!important}
.h-play{display:none!important}
</style>`;

async function main() {
  const chromeBin = findChrome();
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Load the workspace TypeScript sources through Vite's SSR loader, as scripts/generate-media.mjs does.
  const vite = await createServer({
    root: ROOT,
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "error",
  });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "regularcv-thumbs-"));

  let totalBytes = 0;
  let count = 0;
  try {
    const { SAMPLE_SYNTHETIC_CV } = await vite.ssrLoadModule("/packages/schema/src/index.ts");
    const { getPublicTemplate, renderDocumentHtml } = await vite.ssrLoadModule("/packages/templates/src/index.ts");
    const { SAMPLE_CAROUSEL_ITEMS } = await vite.ssrLoadModule("/apps/builder/src/sample-carousel-data.ts");

    for (const item of SAMPLE_CAROUSEL_ITEMS) {
      const tpl = getPublicTemplate(item.id);
      if (!tpl) {
        throw new Error(`Template not found in public catalog: ${item.id}`);
      }

      const rawHtml = renderDocumentHtml(tpl, SAMPLE_SYNTHETIC_CV, {
        seed: 20261128,
        mode: "export",
      });
      const html = rawHtml.replace("</head>", `${CHROME_CROP_CSS}\n</head>`);
      const htmlPath = path.join(tmpDir, `${item.id}.html`);
      const pngPath = path.join(tmpDir, `${item.id}.png`);
      const webpPath = path.join(OUT_DIR, `${item.id}.webp`);
      fs.writeFileSync(htmlPath, html, "utf8");

      const fileUrl = `${pathToFileURL(htmlPath).href}?poster=1`;
      execFileSync(
        chromeBin,
        [
          "--headless=new",
          "--disable-gpu",
          "--hide-scrollbars",
          "--no-sandbox",
          "--disable-dev-shm-usage",
          "--window-size=794,1123",
          "--virtual-time-budget=3000",
          `--screenshot=${pngPath}`,
          fileUrl,
        ],
        { stdio: "pipe" },
      );

      execFileSync(
        "cwebp",
        [
          "-quiet",
          "-m",
          "6",
          "-q",
          String(WEBP_QUALITY),
          "-resize",
          String(THUMB_W),
          String(THUMB_H),
          pngPath,
          "-o",
          webpPath,
        ],
        { stdio: "pipe" },
      );

      const bytes = fs.statSync(webpPath).size;
      totalBytes += bytes;
      count += 1;
      console.log(`  ${item.id.padEnd(26)} ${(bytes / 1024).toFixed(1).padStart(5)} KB -> public/samples/${item.id}.webp`);
    }
  } finally {
    await vite.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log(`Total: ${count} WebP thumbnails = ${(totalBytes / 1024).toFixed(1)} KB (${totalBytes} bytes)`);
  if (totalBytes >= MAX_TOTAL_BYTES) {
    throw new Error(`Total thumbnail size ${totalBytes} bytes exceeds the 400 KB budget (${MAX_TOTAL_BYTES} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
