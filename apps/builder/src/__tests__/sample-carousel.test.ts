import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PUBLIC_TEMPLATES } from "@regularcv/templates";
import { describe, expect, it } from "vitest";
import { shuffleSamplePool } from "../components/import-step.js";
import { SAMPLE_CAROUSEL_ITEMS } from "../sample-carousel-data.js";

const builderPublicDir = resolve(dirname(fileURLToPath(import.meta.url)), "../../public");

describe("sample carousel catalog & rotation", () => {
  it("includes all 74 public templates with existing WebP thumbnails", () => {
    expect(SAMPLE_CAROUSEL_ITEMS.length).toBe(PUBLIC_TEMPLATES.length);
    expect(SAMPLE_CAROUSEL_ITEMS.length).toBe(74);
    const ids = new Set(SAMPLE_CAROUSEL_ITEMS.map((i) => i.id));
    expect(ids.size).toBe(PUBLIC_TEMPLATES.length);
    for (const tpl of PUBLIC_TEMPLATES) {
      expect(ids.has(tpl.id)).toBe(true);
    }
    for (const item of SAMPLE_CAROUSEL_ITEMS) {
      const diskPath = resolve(builderPublicDir, item.thumb.replace(/^\/+/, ""));
      expect(existsSync(diskPath), `missing thumbnail ${diskPath}`).toBe(true);
    }
  });

  it("shuffles across the full 74-template pool rather than a fixed 12-item subset", () => {
    const seenInFirstTwelve = new Set<string>();
    for (let run = 0; run < 20; run++) {
      const pool = shuffleSamplePool(SAMPLE_CAROUSEL_ITEMS);
      expect(pool.length).toBe(SAMPLE_CAROUSEL_ITEMS.length);
      expect(new Set(pool.map((x) => x.id)).size).toBe(SAMPLE_CAROUSEL_ITEMS.length);
      for (const item of pool.slice(0, 12)) {
        seenInFirstTwelve.add(item.id);
      }
    }
    expect(seenInFirstTwelve.size).toBeGreaterThan(36);
  });
});
