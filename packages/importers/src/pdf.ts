import type { CVView } from "@regularcv/schema";
import { parsePlainTextCV } from "./text.js";

/**
 * Pure-JS fallback PDF text extractor for simple uncompressed PDF content streams
 * (used when pdfjs-dist worker is unavailable or in lightweight headless environments).
 */
function fallbackExtractPdfText(bytes: Uint8Array): string {
  const latin = new TextDecoder("latin1").decode(bytes);
  const chunks: string[] = [];
  const btBlocks = latin.match(/BT[\s\S]*?ET/g) ?? [];
  for (const block of btBlocks) {
    // Match literal strings (...) Tj or arrays [(...) -20 (...)] TJ
    const tjMatches = block.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj|\[([\s\S]*?)\]\s*TJ/g);
    const lineParts: string[] = [];
    for (const m of tjMatches) {
      if (m[1] !== undefined) {
        lineParts.push(unescapePdfString(m[1]));
      } else if (m[2] !== undefined) {
        const inner = m[2].matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g);
        for (const im of inner) lineParts.push(unescapePdfString(im[1]!));
      }
    }
    if (lineParts.length > 0) chunks.push(lineParts.join(""));
  }
  return chunks.join("\n").trim();
}

function unescapePdfString(s: string): string {
  return s
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\");
}

/** Extract plain text from a PDF buffer using pdfjs-dist (browser) with pure-JS fallback. */
export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  try {
    // Legacy build: transpiled for older engines (no Promise.try requirement),
    // so Node 22 and browsers before Chrome 128 / Safari 18.2 still parse here.
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = pdfjs.getDocument({
      data: bytes.slice(),
      useWorkerFetch: false,
      disableFontFace: true,
    });
    const doc = await task.promise;
    const pages: string[] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      let lastY: number | null = null;
      let line = "";
      const lines: string[] = [];
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const y = Array.isArray(item.transform) ? Math.round(item.transform[5] ?? 0) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
          if (line.trim()) lines.push(line.trim());
          line = item.str;
        } else {
          line += (line && item.str && !line.endsWith(" ") && !item.str.startsWith(" ") ? " " : "") + item.str;
        }
        lastY = y;
      }
      if (line.trim()) lines.push(line.trim());
      pages.push(lines.join("\n"));
    }
    await task.destroy();
    const out = pages.join("\n\n").trim();
    if (out.length > 0) return out;
  } catch {
    // Fall through to pure-JS PDF stream extractor
  }
  const fb = fallbackExtractPdfText(bytes);
  if (!fb) {
    throw new Error("Could not extract readable text from this PDF (it may be an image-only scan).");
  }
  return fb;
}

/** Parse a PDF CV buffer into CVView (browser-pure, zero network). */
export async function parsePdfCV(bytes: Uint8Array): Promise<CVView> {
  const text = await extractPdfText(bytes);
  return parsePlainTextCV(text);
}
