#!/usr/bin/env node
/**
 * Deterministic media generator for regularcv repository assets:
 *  - assets/brand/header-light.svg  (1280x320 README header, light mode)
 *  - assets/brand/header-dark.svg   (1280x320 README header, dark mode)
 *  - assets/previews/<id>.webp      (6 curated A4 layout renders from SAMPLE_SYNTHETIC_CV)
 *  - assets/brand/banner.png        (1280x640 2:1 GitHub Social Preview & repo banner)
 *
 * Usage:
 *   npm run generate:media
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BRAND_DIR = join(ROOT, "assets", "brand");
const PREVIEWS_DIR = join(ROOT, "assets", "previews");

const CURATED_IDS = [
  "plain",
  "suprematism",
  "uranographia",
  "bayeux-embroidery",
  "vol3-d02-acid-line",
  "vol4-d15-numbers-station",
];

function resolveChromeBinary() {
  if (process.env.CHROME_BIN && existsSync(process.env.CHROME_BIN)) {
    return process.env.CHROME_BIN;
  }
  const candidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  throw new Error("Chrome/Chromium binary not found. Set CHROME_BIN=/path/to/chrome.");
}

function buildHeaderSvg(theme) {
  const isDark = theme === "dark";
  const bg = isDark ? "#0D1117" : "#FFFFFF";
  const ink = isDark ? "#E4E8ED" : "#1F242B";
  const muted = isDark ? "#A5ABB4" : "#5E646B";
  const accent = "#A64A0E";
  const accentGrid = "#873A08";

  // Subtle architectural A4 grid inside the 320x320 brand plate
  const vLines = [40, 80, 120, 160, 200, 240, 280]
    .map((x) => `M${x} 0 V320`)
    .join(" ");
  const hLines = [56, 112, 168, 224, 280]
    .map((y) => `M0 ${y} H320`)
    .join(" ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="320" viewBox="0 0 1280 320" role="img" aria-labelledby="t">
  <title id="t">regularcv: Local-first CV builder with 74 printable, interactive, and generative layouts — exported as zero-network HTML.</title>
  <!-- Rights holder: Alex Chernysh -->
  <rect width="1280" height="320" fill="${bg}"/>
  <defs>
    <clipPath id="plate">
      <rect x="0" y="0" width="320" height="320"/>
    </clipPath>
  </defs>

  <!-- Left 320x320 house brand plate -->
  <rect x="0" y="0" width="320" height="320" fill="${accent}"/>
  <g clip-path="url(#plate)" stroke="${accentGrid}" stroke-width="2" fill="none">
    <path d="${vLines} ${hLines}"/>
  </g>

  <!-- Stacked A4 sheets mark (1 schema -> 74 layouts) -->
  <g fill="none" stroke="#FFFFFF" stroke-linecap="square" stroke-linejoin="miter">
    <!-- Back sheet -->
    <path d="M108 72 H204 V86" stroke-width="5" opacity="0.55"/>
    <path d="M204 86 V196" stroke-width="5" opacity="0.55"/>
    <!-- Middle sheet -->
    <path d="M94 88 H196 V214" stroke-width="5" opacity="0.8"/>
    <!-- Front canonical A4 sheet with folded corner -->
    <path d="M80 104 H166 L186 124 V246 H80 Z" fill="${accent}" stroke-width="6"/>
    <path d="M166 104 V124 H186" stroke-width="5"/>
    <!-- Typographic hierarchy bars inside front sheet -->
    <line x1="100" y1="142" x2="152" y2="142" stroke-width="6"/>
    <line x1="100" y1="166" x2="166" y2="166" stroke-width="4"/>
    <line x1="100" y1="186" x2="166" y2="186" stroke-width="4"/>
    <line x1="100" y1="206" x2="144" y2="206" stroke-width="4"/>
  </g>

  <!-- Right editorial typography panel -->
  <text x="376" y="106" fill="${ink}" font-family="Georgia, 'Iowan Old Style', 'Newsreader', 'Times New Roman', serif" font-size="68" font-weight="400" letter-spacing="-1.2">regularcv</text>

  <text x="376" y="154" fill="${muted}" font-family="-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Helvetica, Arial, sans-serif" font-size="23.5" font-weight="400">Local-first CV builder with 74 printable, interactive,</text>
  <text x="376" y="188" fill="${muted}" font-family="-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Helvetica, Arial, sans-serif" font-size="23.5" font-weight="400">and generative layouts — exported as zero-network HTML.</text>

  <!-- Signature accent rule with folio notch -->
  <path d="M376 232 H792 M820 232 H1236" stroke="${accent}" stroke-width="3" fill="none"/>
  <path d="M798 220 H810 L814 224 V242 H798 Z" stroke="${accent}" stroke-width="2.5" fill="none"/>

  <!-- Monospace quickstart bar -->
  <text x="376" y="276" font-family="'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace" font-size="19.5">
    <tspan fill="${muted}">$</tspan>
    <tspan fill="${ink}"> npm ci &amp;&amp; npm run build &amp;&amp; npx wrangler dev</tspan>
  </text>
</svg>
`;
}

function injectPosterCaptureCss(docHtml) {
  const captureCss = `<style id="regularcv-poster-capture">
html,body,#stage,#deck{margin:0!important;padding:0!important;background:#ffffff!important;overflow:hidden!important;width:794px!important;height:1123px!important}
#bar,.nav,#dots,body > #cv-plain,.h-play{display:none!important}
.page{zoom:1!important;transform:none!important;margin:0!important;box-shadow:none!important;width:794px!important;height:1123px!important}
</style>`;
  return docHtml.includes("</head>")
    ? docHtml.replace("</head>", `${captureCss}\n</head>`)
    : `${captureCss}\n${docHtml}`;
}

function buildBannerHtml(plateDataUris) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1280px;
    height: 640px;
    overflow: hidden;
    background: #F6F4EF;
    color: #1C1A17;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .frame {
    position: absolute;
    inset: 24px;
    border: 1px solid #D8D3C9;
    background: #F6F4EF;
    display: grid;
    grid-template-columns: 516px 1fr;
    gap: 36px;
    padding: 40px 44px;
  }
  .accent-strip {
    position: absolute;
    left: 24px;
    top: 24px;
    bottom: 24px;
    width: 8px;
    background: #A64A0E;
  }
  .left {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding-left: 10px;
  }
  .eyebrow {
    font-family: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #A64A0E;
    margin-bottom: 14px;
  }
  h1 {
    font-family: Georgia, "Iowan Old Style", "Newsreader", "Times New Roman", serif;
    font-size: 74px;
    font-weight: 400;
    line-height: 0.98;
    letter-spacing: -0.025em;
    color: #1C1A17;
    margin-bottom: 18px;
  }
  h1 span {
    color: #A64A0E;
    font-style: italic;
    font-size: 44px;
    letter-spacing: -0.01em;
  }
  .lead {
    font-size: 19.5px;
    line-height: 1.46;
    color: #544E46;
    max-width: 480px;
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin-top: 24px;
    padding-top: 22px;
    border-top: 1px solid #D8D3C9;
  }
  .stat {
    background: #FDFCF9;
    border: 1px solid #D8D3C9;
    padding: 12px 14px;
  }
  .stat-val {
    font-family: Georgia, "Iowan Old Style", serif;
    font-size: 24px;
    line-height: 1.1;
    color: #1C1A17;
    margin-bottom: 4px;
  }
  .stat-lbl {
    font-family: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 10px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #544E46;
  }
  .foot {
    font-family: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 12.5px;
    color: #544E46;
    padding-top: 14px;
    border-top: 1px solid #D8D3C9;
    display: flex;
    justify-content: space-between;
  }
  .foot strong {
    color: #1C1A17;
    font-weight: 600;
  }
  .right {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .triptych-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-family: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 11px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #544E46;
    padding-bottom: 12px;
    border-bottom: 1px solid #D8D3C9;
  }
  .plates {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
    align-items: center;
    margin: auto 0;
  }
  .plate-card {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .plate-img-wrap {
    background: #FFFFFF;
    border: 1px solid #C6BFB2;
    padding: 4px;
  }
  .plate-img-wrap img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 794 / 1123;
    object-fit: cover;
  }
  .plate-cap {
    font-family: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 10px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #544E46;
    display: flex;
    justify-content: space-between;
  }
  .plate-cap b {
    color: #A64A0E;
    font-weight: 600;
  }
</style>
</head>
<body>
  <div class="frame">
    <div class="accent-strip"></div>
    <div class="left">
      <div>
        <div class="eyebrow">Sip Your Drink Ltd &middot; Open Source</div>
        <h1>regularcv<span>.com</span></h1>
        <p class="lead">
          Import once in the browser. Preview 74 typographic, archival, and generative layouts. Export a single self-contained HTML file.
        </p>
        <div class="stats">
          <div class="stat">
            <div class="stat-val">74</div>
            <div class="stat-lbl">Public layouts</div>
          </div>
          <div class="stat">
            <div class="stat-val">0 req</div>
            <div class="stat-lbl">Offline HTML</div>
          </div>
          <div class="stat">
            <div class="stat-val">Apache-2.0</div>
            <div class="stat-lbl">Self-hostable</div>
          </div>
        </div>
      </div>
      <div class="foot">
        <span><strong>regularcv.com</strong></span>
        <span>sipyourdrink-ltd/regularcv</span>
      </div>
    </div>
    <div class="right">
      <div class="triptych-head">
        <span>Rendered from synthetic CVView &middot; Priya Nair</span>
        <span>A4 &middot; 794&times;1123</span>
      </div>
      <div class="plates">
        <div class="plate-card">
          <div class="plate-img-wrap"><img src="${plateDataUris.plain}" alt="Plain CV preview"></div>
          <div class="plate-cap"><span><b>01</b> Plain CV</span><span>Static</span></div>
        </div>
        <div class="plate-card">
          <div class="plate-img-wrap"><img src="${plateDataUris.uranographia}" alt="Uranographia preview"></div>
          <div class="plate-cap"><span><b>02</b> Uranographia</span><span>Plate</span></div>
        </div>
        <div class="plate-card">
          <div class="plate-img-wrap"><img src="${plateDataUris.acidLine}" alt="303 Acid Line preview"></div>
          <div class="plate-cap"><span><b>03</b> Acid Line</span><span>Synth</span></div>
        </div>
      </div>
      <div class="foot">
        <span>Static A4 &middot; Interactive Vol.3 &middot; Generative Vol.4</span>
        <span>SHA-256 recipe</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

async function main() {
  const chromeBin = resolveChromeBinary();
  mkdirSync(BRAND_DIR, { recursive: true });
  mkdirSync(PREVIEWS_DIR, { recursive: true });

  // 1. Write light & dark SVG headers
  writeFileSync(join(BRAND_DIR, "header-light.svg"), buildHeaderSvg("light"), "utf8");
  writeFileSync(join(BRAND_DIR, "header-dark.svg"), buildHeaderSvg("dark"), "utf8");
  console.log("Wrote assets/brand/header-{light,dark}.svg");

  // 2. Load workspace modules via Vite SSR loader so TypeScript sources resolve cleanly
  const vite = await createServer({
    root: ROOT,
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "error",
  });

  const workDir = mkdtempSync(join(tmpdir(), "regularcv-media-"));
  try {
    const schemaMod = await vite.ssrLoadModule("/packages/schema/src/index.ts");
    const tplMod = await vite.ssrLoadModule("/packages/templates/src/index.ts");
    const sampleCv = schemaMod.SAMPLE_SYNTHETIC_CV;

    const pngPaths = {};
    for (const id of CURATED_IDS) {
      const tpl = tplMod.getPublicTemplate(id);
      if (!tpl) throw new Error(`Template not found: ${id}`);
      const rawHtml = tplMod.renderDocumentHtml(tpl, sampleCv, {
        mode: "export",
        seed: 20261128,
      });
      const htmlPath = join(workDir, `${id}.html`);
      const pngPath = join(workDir, `${id}.png`);
      const webpPath = join(PREVIEWS_DIR, `${id}.webp`);

      writeFileSync(htmlPath, injectPosterCaptureCss(rawHtml), "utf8");

      execFileSync(
        chromeBin,
        [
          "--headless=new",
          "--disable-gpu",
          "--hide-scrollbars",
          "--no-first-run",
          "--no-default-browser-check",
          "--force-device-scale-factor=2",
          "--window-size=794,1123",
          "--virtual-time-budget=1200",
          `--screenshot=${pngPath}`,
          `file://${htmlPath}?poster=1`,
        ],
        { stdio: "ignore" },
      );

      execFileSync("cwebp", ["-quiet", "-q", "84", "-resize", "560", "792", pngPath, "-o", webpPath]);
      pngPaths[id] = pngPath;
      console.log(`Rendered assets/previews/${id}.webp`);
    }

    // 3. Render 1280x640 banner.png (supersampled at 2x, downsampled to exact 1280x640)
    const toDataUri = (p) => `data:image/png;base64,${readFileSync(p).toString("base64")}`;
    const bannerHtmlPath = join(workDir, "banner.html");
    const banner2xPath = join(workDir, "banner-2x.png");
    const bannerOutPath = join(BRAND_DIR, "banner.png");

    writeFileSync(
      bannerHtmlPath,
      buildBannerHtml({
        plain: toDataUri(pngPaths.plain),
        uranographia: toDataUri(pngPaths.uranographia),
        acidLine: toDataUri(pngPaths["vol3-d02-acid-line"]),
      }),
      "utf8",
    );

    const bannerShot = (scale, out) =>
      execFileSync(
        chromeBin,
        [
          "--headless=new",
          "--disable-gpu",
          "--hide-scrollbars",
          "--no-first-run",
          "--no-default-browser-check",
          `--force-device-scale-factor=${scale}`,
          "--window-size=1280,640",
          `--screenshot=${out}`,
          `file://${bannerHtmlPath}`,
        ],
        { stdio: "ignore" },
      );

    if (process.platform === "darwin") {
      // Supersample at 2x and downscale with sips for smoother type.
      bannerShot(2, banner2xPath);
      execFileSync("sips", ["-z", "640", "1280", banner2xPath, "--out", bannerOutPath], {
        stdio: "ignore",
      });
    } else {
      // No sips off macOS: render at 1x so the file is exactly 1280x640.
      bannerShot(1, bannerOutPath);
    }
    console.log("Rendered assets/brand/banner.png (1280x640)");
  } finally {
    await vite.close();
    rmSync(workDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
