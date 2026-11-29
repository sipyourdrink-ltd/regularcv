#!/usr/bin/env node
/**
 * Reproducible icon & manifest generator for regularcv.com.
 *
 * Generates all browser, Apple, Android, and ICO assets in apps/builder/public/
 * from a single outline-path SVG source (no font dependency, no runtime npm deps).
 *
 * Requirements: `rsvg-convert` (librsvg) and `magick` (ImageMagick).
 * Usage (from the repo root): npm run generate:icons
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = resolve(__dirname, "../public");
const TMP_DIR = resolve(__dirname, "../.icon-tmp");

// Brand tokens from apps/builder/src/styles.css
const ACCENT = "#a64a0e";
const SURFACE_LIGHT = "#fdfcf9";
const BG_LIGHT = "#f6f4ef";

// Editorial serif lowercase "r" + ".com" period dot as pure SVG paths (viewBox 0 0 64 64).
const GLYPHS = [
  `<path fill="${SURFACE_LIGHT}" d="M16 49v-4h5V24h-5v-4l12-2v7c2.4-4.5 6.2-7 10.6-7 3.6 0 6.2 2.1 6.2 5.2 0 2.7-1.9 4.6-4.5 4.6-2.5 0-4.1-1.5-4.3-3.8-.8-.2-1.5-.3-2.2-.3-3.1 0-5.4 2.3-5.8 6.4V45h6.5v4H16z"/>`,
  `<circle cx="48.5" cy="45" r="4.2" fill="${SURFACE_LIGHT}"/>`,
].join("\n  ");

// Rounded tile for browser tabs (works cleanly on both light and dark tab strips).
const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="2" y="2" width="60" height="60" rx="14" fill="${ACCENT}"/>
  ${GLYPHS}
</svg>
`;

// Full-bleed opaque square for iOS/Android icons (OS applies its own mask).
const OPAQUE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="${ACCENT}"/>
  ${GLYPHS}
</svg>
`;

const MANIFEST = {
  name: "regularcv.com",
  short_name: "regularcv",
  icons: [
    {
      src: "/android-chrome-192x192.png",
      sizes: "192x192",
      type: "image/png",
    },
    {
      src: "/android-chrome-512x512.png",
      sizes: "512x512",
      type: "image/png",
    },
  ],
  start_url: "/",
  scope: "/",
  theme_color: BG_LIGHT,
  background_color: BG_LIGHT,
  display: "standalone",
};

function renderPng(svgPath, size, outPath) {
  execFileSync("rsvg-convert", ["-w", String(size), "-h", String(size), svgPath, "-o", outPath], {
    stdio: "inherit",
  });
}

mkdirSync(PUBLIC_DIR, { recursive: true });
mkdirSync(TMP_DIR, { recursive: true });

try {
  const faviconSvgPath = resolve(PUBLIC_DIR, "favicon.svg");
  const opaqueSvgPath = resolve(TMP_DIR, "opaque.svg");

  writeFileSync(faviconSvgPath, FAVICON_SVG, "utf8");
  writeFileSync(opaqueSvgPath, OPAQUE_SVG, "utf8");

  const png16 = resolve(PUBLIC_DIR, "favicon-16x16.png");
  const png32 = resolve(PUBLIC_DIR, "favicon-32x32.png");
  const png48 = resolve(TMP_DIR, "favicon-48x48.png");

  renderPng(faviconSvgPath, 16, png16);
  renderPng(faviconSvgPath, 32, png32);
  renderPng(faviconSvgPath, 48, png48);

  // Multi-resolution ICO (16, 32, 48) for legacy/blind /favicon.ico requests.
  execFileSync("magick", [png16, png32, png48, resolve(PUBLIC_DIR, "favicon.ico")], {
    stdio: "inherit",
  });

  // Opaque Apple Touch Icon (180x180) and Android Chrome icons (192x192, 512x512).
  renderPng(opaqueSvgPath, 180, resolve(PUBLIC_DIR, "apple-touch-icon.png"));
  renderPng(opaqueSvgPath, 192, resolve(PUBLIC_DIR, "android-chrome-192x192.png"));
  renderPng(opaqueSvgPath, 512, resolve(PUBLIC_DIR, "android-chrome-512x512.png"));

  // Ensure opaque PNGs have no alpha channel.
  for (const name of ["apple-touch-icon.png", "android-chrome-192x192.png", "android-chrome-512x512.png"]) {
    const p = resolve(PUBLIC_DIR, name);
    // Drop the tIME/tEXt date chunks so re-runs stay byte-identical.
    execFileSync("magick", [p, "-background", ACCENT, "-alpha", "remove", "-alpha", "off", "-define", "png:exclude-chunks=date,time", p], {
      stdio: "inherit",
    });
  }

  writeFileSync(
    resolve(PUBLIC_DIR, "site.webmanifest"),
    JSON.stringify(MANIFEST, null, 2) + "\n",
    "utf8",
  );

  console.log("Generated regularcv.com icons and manifest in", PUBLIC_DIR);
} finally {
  rmSync(TMP_DIR, { recursive: true, force: true });
}
