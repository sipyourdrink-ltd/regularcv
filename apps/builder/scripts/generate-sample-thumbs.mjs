#!/usr/bin/env node
/**
 * Regenerate all 104 pre-rendered WebP layout thumbnails for the home-page carousel
 * (apps/builder/public/samples/<id>.webp) from SAMPLE_SYNTHETIC_CV (Priya Nair),
 * and write apps/builder/src/sample-carousel-data.ts for the full public catalog.
 *
 * Pass `--force` to re-render thumbnails that already exist on disk.
 */
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { createServer } from "vite";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../..");
const OUT_DIR = path.join(ROOT, "apps", "builder", "public", "samples");
const DATA_FILE = path.join(ROOT, "apps", "builder", "src", "sample-carousel-data.ts");
const MAX_TOTAL_BYTES = 2800 * 1024;
const THUMB_W = 420;
const THUMB_H = 594;
const WEBP_QUALITY = 70;
const CONCURRENCY = 6;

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

const CHROME_CROP_CSS = `<style>
html,body{margin:0!important;padding:0!important;overflow:hidden!important;background:#fff!important}
#bar{display:none!important}
#stage{padding:0!important;margin:0!important;display:block!important}
.page{box-shadow:none!important;margin:0!important;zoom:1!important;transform:none!important}
.h-play{display:none!important}
</style>`;

function groupForTemplate(tpl) {
  if (tpl.vol === 5) return "Vol. 5";
  if (tpl.vol === 4 || String(tpl.id).startsWith("vol4-")) return "Vol. 4";
  if (tpl.vol === 3 || String(tpl.id).startsWith("vol3-")) return "Vol. 3";
  return "Static";
}

function altForTemplate(tpl) {
  const name = String(tpl.name);
  const article = /^the\s+/i.test(name) ? "" : "the ";
  return `Sample CV for Priya Nair rendered in ${article}${name} layout`;
}

async function main() {
  const force = process.argv.includes("--force");
  const chromeBin = findChrome();
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const vite = await createServer({
    root: ROOT,
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "error",
  });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "regularcv-thumbs-"));

  try {
    const { SAMPLE_SYNTHETIC_CV } = await vite.ssrLoadModule("/packages/schema/src/index.ts");
    const { PUBLIC_TEMPLATES, renderDocumentHtml } = await vite.ssrLoadModule("/packages/templates/src/index.ts");

    const items = PUBLIC_TEMPLATES.map((tpl) => ({
      id: tpl.id,
      name: tpl.name,
      group: groupForTemplate(tpl),
      thumb: `/samples/${tpl.id}.webp`,
      alt: altForTemplate(tpl),
      tpl,
    }));

    let cursor = 0;
    async function worker() {
      while (cursor < items.length) {
        const idx = cursor++;
        const item = items[idx];
        const webpPath = path.join(OUT_DIR, `${item.id}.webp`);
        if (!force && fs.existsSync(webpPath) && fs.statSync(webpPath).size > 512) {
          continue;
        }
        const rawHtml = renderDocumentHtml(item.tpl, SAMPLE_SYNTHETIC_CV, {
          seed: 20261128,
          mode: "export",
        });
        const html = rawHtml.replace("</head>", `${CHROME_CROP_CSS}\n</head>`);
        const htmlPath = path.join(tmpDir, `${item.id}.html`);
        const pngPath = path.join(tmpDir, `${item.id}.png`);
        const userDataDir = path.join(tmpDir, `profile-${idx}`);
        fs.mkdirSync(userDataDir, { recursive: true });
        fs.writeFileSync(htmlPath, html, "utf8");

        const fileUrl = `${pathToFileURL(htmlPath).href}?poster=1`;
        await execFileAsync(chromeBin, [
          "--headless=new",
          "--disable-gpu",
          "--hide-scrollbars",
          "--no-sandbox",
          "--disable-dev-shm-usage",
          `--user-data-dir=${userDataDir}`,
          "--window-size=794,1123",
          "--virtual-time-budget=2200",
          `--screenshot=${pngPath}`,
          fileUrl,
        ]);

        await execFileAsync("cwebp", [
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
        ]);

        const bytes = fs.statSync(webpPath).size;
        console.log(`  [${idx + 1}/${items.length}] ${item.id.padEnd(28)} ${(bytes / 1024).toFixed(1).padStart(5)} KB`);
      }
    }

    await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

    const dataTs =
      `export interface SampleCarouselItem {\n` +
      `  id: string;\n` +
      `  name: string;\n` +
      `  group: "Static" | "Vol. 3" | "Vol. 4" | "Vol. 5";\n` +
      `  thumb: string;\n` +
      `  alt: string;\n` +
      `}\n\n` +
      `/**\n` +
      ` * Full ${items.length}-layout public catalog showcase rendered with SAMPLE_SYNTHETIC_CV (Priya Nair).\n` +
      ` * Generated into apps/builder/public/samples/ via \`npm run generate:thumbs\`.\n` +
      ` */\n` +
      `export const SAMPLE_CAROUSEL_ITEMS: readonly SampleCarouselItem[] = [\n` +
      items
        .map(
          (it) =>
            `  {\n` +
            `    id: ${JSON.stringify(it.id)},\n` +
            `    name: ${JSON.stringify(it.name)},\n` +
            `    group: ${JSON.stringify(it.group)},\n` +
            `    thumb: ${JSON.stringify(it.thumb)},\n` +
            `    alt: ${JSON.stringify(it.alt)},\n` +
            `  },`,
        )
        .join("\n") +
      `\n];\n`;

    fs.writeFileSync(DATA_FILE, dataTs, "utf8");

    let totalBytes = 0;
    for (const item of items) {
      totalBytes += fs.statSync(path.join(OUT_DIR, `${item.id}.webp`)).size;
    }
    console.log(`Total: ${items.length} WebP thumbnails = ${(totalBytes / 1024).toFixed(1)} KB (${totalBytes} bytes)`);
    if (totalBytes >= MAX_TOTAL_BYTES) {
      throw new Error(`Total thumbnail size ${totalBytes} bytes exceeds ${MAX_TOTAL_BYTES} bytes`);
    }
  } finally {
    await vite.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
