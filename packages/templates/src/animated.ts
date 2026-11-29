import type { CVView, RenderOptions, Template } from "@regularcv/schema";
import { VOL3_TEMPLATE_META } from "./preview-catalog.js";
import { adaptVol3Fragment } from "./vol3-renderer.js";

/**
 * All 14 vol.3 animated templates implementing the CVView `Template` interface.
 * Pure & deterministic: same (view, opts.seed) -> byte-identical HTML fragment.
 */
export const ANIMATED_TEMPLATES: Template[] = VOL3_TEMPLATE_META.map((meta) => ({
  id: meta.id,
  name: meta.name,
  formula: meta.formula,
  kind: "animated",
  ...(meta.personal ? { personal: true } : {}),
  fonts: meta.fonts,
  slots: meta.slots,
  render(view: CVView, _opts?: RenderOptions): string {
    return adaptVol3Fragment(meta.vol3Id, view);
  },
}));
