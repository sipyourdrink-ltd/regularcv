/**
 * Server-side template registry (Worker & CLI only — NEVER imported by apps/builder static assets!).
 * Combines plain CV, 14 animated vol.3 templates, 24 static set 1/2 templates, and 30 vol.4 CVView-native templates (69 total).
 */
import type { Template, TemplateMeta } from "@regularcv/schema";
import { ANIMATED_TEMPLATES } from "./animated.js";
import { plainTemplate, SET1_TEMPLATES, SET2_TEMPLATES, STATIC_TEMPLATES } from "../static/index.ts";
import { VOL4_TEMPLATES } from "./vol4-renderer.js";

export { ANIMATED_TEMPLATES } from "./animated.js";
export { plainTemplate, STATIC_TEMPLATES } from "../static/index.ts";
export {
  VOL4_TEMPLATES,
  isVol4Template,
  renderVol4Fragment,
  renderVol4DocumentHtml,
  buildVol4PlainHtml,
} from "./vol4-renderer.js";
export { renderDocumentHtml, adaptVol3Fragment, type DocumentRenderOptions } from "./vol3-renderer.js";
export { VOL3_TEMPLATE_META, VOL4_TEMPLATE_META, type Vol4MetaEntry } from "./preview-catalog.js";

export const ALL_TEMPLATES: Template[] = [
  plainTemplate,
  ...ANIMATED_TEMPLATES,
  ...SET1_TEMPLATES,
  ...SET2_TEMPLATES,
  ...VOL4_TEMPLATES,
];

/** Public gallery templates (excludes personal: true bespoke story pages). */
export const PUBLIC_TEMPLATES: Template[] = ALL_TEMPLATES.filter((t) => !t.personal);

export function getTemplate(id: string): Template | undefined {
  return ALL_TEMPLATES.find((t) => t.id === id);
}

export function getPublicTemplate(id: string): Template | undefined {
  return PUBLIC_TEMPLATES.find((t) => t.id === id);
}

export function toTemplateMeta(t: Template): TemplateMeta {
  return {
    id: t.id,
    name: t.name,
    formula: t.formula,
    kind: t.kind,
    ...(t.area ? { area: t.area } : {}),
    ...(t.vol != null ? { vol: t.vol } : {}),
    ...(t.lists ? { lists: Object.fromEntries(Object.entries(t.lists).map(([k, v]) => [k, [v[0], v[1]] as [number, number]])) } : {}),
    ...(t.personal ? { personal: true } : {}),
    fonts: [...t.fonts],
    slots: t.slots.map((s) => ({ ...s })),
  };
}

export function getPublicCatalog(): TemplateMeta[] {
  return PUBLIC_TEMPLATES.map(toTemplateMeta);
}
