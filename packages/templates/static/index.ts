import type { Template } from './types.ts';
import { plainTemplate } from './plain.ts';
import { SET1_TEMPLATES } from './set1/index.ts';
import { SET2_TEMPLATES } from './set2/index.ts';

export type { CVView, SlotSpec, Template } from './types.ts';
export { fit } from './types.ts';
export { plainTemplate } from './plain.ts';
export { SET1_TEMPLATES } from './set1/index.ts';
export { SET2_TEMPLATES } from './set2/index.ts';

export const STATIC_TEMPLATES: Template[] = [plainTemplate, ...SET1_TEMPLATES, ...SET2_TEMPLATES];

export function getStaticTemplate(id: string): Template | undefined {
  return STATIC_TEMPLATES.find((t) => t.id === id);
}
