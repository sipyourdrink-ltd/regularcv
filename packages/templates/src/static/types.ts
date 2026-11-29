/* CVView & Template contracts — imported from @regularcv/schema (packages/schema).
   Type-only re-exports erase cleanly under `node --experimental-strip-types` while
   giving `tsc`, Vitest, Vite, and Wrangler a single canonical schema source of truth.
   `fit()` mirrors packages/schema/src/fit.ts identically for standalone Node test runs. */

import type { CVView, FitOverflow, RenderOptions, SlotSpec, Template } from '@regularcv/schema';

export type { CVView, FitOverflow, RenderOptions, SlotSpec, Template };

function resolveSourceStrings(obj: unknown, source: string): string[] {
  const segments = source
    .replace(/^\$\.?/, '')
    .split('.')
    .filter(Boolean);

  let current: unknown[] = [obj];

  for (const seg of segments) {
    const next: unknown[] = [];
    const m = /^([^[]+)(?:\[(\*|\d+)\])?$/.exec(seg);
    if (!m) continue;
    const prop = m[1];
    const idx = m[2];

    for (const item of current) {
      if (item == null || typeof item !== 'object') continue;
      const val = (item as Record<string, unknown>)[prop];
      if (val == null) continue;
      if (idx === '*') {
        if (Array.isArray(val)) next.push(...val);
      } else if (idx !== undefined) {
        if (Array.isArray(val)) {
          const el = val[Number(idx)];
          if (el !== undefined) next.push(el);
        }
      } else {
        next.push(val);
      }
    }
    current = next;
  }

  const out: string[] = [];
  for (const v of current) {
    if (typeof v === 'string') {
      out.push(v);
    } else if (typeof v === 'number') {
      out.push(String(v));
    } else if (Array.isArray(v)) {
      const flat = v
        .map((x) => (Array.isArray(x) ? x.join(' ') : typeof x === 'string' ? x : ''))
        .filter(Boolean)
        .join(' · ');
      if (flat) out.push(flat);
    }
  }
  return out;
}

export function fit(view: CVView, t: Pick<Template, 'slots'>): FitOverflow[] {
  const overflows: FitOverflow[] = [];
  for (const slot of t.slots) {
    const strings = resolveSourceStrings(view, slot.source);
    if (strings.length === 0) continue;
    const isWildcard = slot.source.includes('[*]');
    if (isWildcard) {
      strings.forEach((str, i) => {
        if (str.length > slot.maxChars) {
          overflows.push({
            slot: `${slot.id}[${i}]`,
            used: str.length,
            max: slot.maxChars,
          });
        }
      });
    } else {
      const joined = strings.join(' · ');
      if (joined.length > slot.maxChars) {
        overflows.push({
          slot: slot.id,
          used: joined.length,
          max: slot.maxChars,
        });
      }
    }
  }
  return overflows;
}
