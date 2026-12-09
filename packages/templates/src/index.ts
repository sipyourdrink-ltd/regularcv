/**
 * Server-side template registry (Worker & CLI only — NEVER imported by apps/builder static assets).
 * Combines plain CV, 14 animated vol.3 templates, 29 static plates, 30 vol.4 CVView-native templates, and 30 creative worlds (104 total).
 */
import type { Template, TemplateMeta } from "@regularcv/schema";
import {
  ARCHIVAL_PLATE_TEMPLATES,
  EDITORIAL_POSTER_TEMPLATES,
  ILLUSTRATED_PARODY_TEMPLATES,
  THIRTY_WORLDS_TEMPLATES,
  plainTemplate,
  STATIC_TEMPLATES,
} from "./static/index.js";
import { ANIMATED_TEMPLATES } from "./vol3-renderer.js";
import { VOL4_TEMPLATES } from "./vol4-renderer.js";

export { VOL3_TEMPLATE_META, VOL4_TEMPLATE_META, type Vol4MetaEntry } from "./catalog.js";
export { renderDocumentHtml, type DocumentRenderOptions } from "./document-renderer.js";
export {
  ARCHIVAL_PLATE_TEMPLATES,
  EDITORIAL_POSTER_TEMPLATES,
  ILLUSTRATED_PARODY_TEMPLATES,
  THIRTY_WORLDS_TEMPLATES,
  plainTemplate,
  STATIC_TEMPLATES,
} from "./static/index.js";
export { adaptVol3Fragment, ANIMATED_TEMPLATES } from "./vol3-renderer.js";
export {
  buildVol4PlainHtml,
  isVol4Template,
  renderVol4DocumentHtml,
  renderVol4Fragment,
  VOL4_TEMPLATES,
} from "./vol4-renderer.js";

export const ALL_TEMPLATES: Template[] = [
  plainTemplate,
  ...ANIMATED_TEMPLATES,
  ...EDITORIAL_POSTER_TEMPLATES,
  ...ARCHIVAL_PLATE_TEMPLATES,
  ...ILLUSTRATED_PARODY_TEMPLATES,
  ...VOL4_TEMPLATES,
  ...THIRTY_WORLDS_TEMPLATES,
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
    ...(t.lists
      ? {
          lists: Object.fromEntries(
            Object.entries(t.lists).map(([k, v]) => [k, [v[0], v[1]] as [number, number]]),
          ),
        }
      : {}),
    ...(t.personal ? { personal: true } : {}),
    fonts: [...t.fonts],
    slots: t.slots.map((s) => ({ ...s })),
  };
}

export function getPublicCatalog(): TemplateMeta[] {
  return PUBLIC_TEMPLATES.map(toTemplateMeta);
}
