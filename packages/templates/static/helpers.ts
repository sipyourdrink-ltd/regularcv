import type { CVView, SlotSpec } from './types.ts';

export function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fnv1a(...parts: unknown[]): string {
  let h = 0x811c9dc5;
  const s = parts
    .map((p) => (typeof p === 'string' ? p : JSON.stringify(p)))
    .join('|');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function chainHex16(prev: string, payload: string, seed = 2026): string {
  const a = fnv1a(prev, payload, seed);
  const b = fnv1a(a, payload.length, prev, seed ^ 0x9e3779b9);
  return a + b;
}

export function firstName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts[0] || name;
}

export function lastName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0] || name;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'CV';
}

export function shortBase(base?: string): string {
  if (!base) return '';
  return base.split(',')[0].trim();
}

export function extractYears(text: string): number[] {
  const m = text.match(/\b(19\d{2}|20\d{2})\b/g);
  return m ? m.map((x) => parseInt(x, 10)) : [];
}

export function careerBounds(view: CVView): { minYear: number; maxYear: number } {
  const ys: number[] = [];
  if (view.span) ys.push(...extractYears(view.span));
  if (view.highlight?.since) ys.push(...extractYears(view.highlight.since));
  for (const j of view.jobs) ys.push(...extractYears(j.when));
  if (!ys.length) return { minYear: 2020, maxYear: 2026 };
  return { minYear: Math.min(...ys), maxYear: Math.max(...ys) };
}

export function deriveSpan(view: CVView): string {
  if (view.span) return view.span;
  const { minYear, maxYear } = careerBounds(view);
  return minYear === maxYear ? String(maxYear) : `${minYear}–${maxYear}`;
}

export function deriveYears(view: CVView): number {
  if (typeof view.years === 'number' && view.years > 0) return view.years;
  const { minYear, maxYear } = careerBounds(view);
  return Math.max(1, maxYear - minYear);
}

export function contactItems(view: CVView): string[] {
  const out: string[] = [];
  if (view.contact.email) out.push(view.contact.email);
  if (view.contact.web) out.push(view.contact.web);
  if (view.contact.phone) out.push(view.contact.phone);
  for (const l of view.contact.links || []) {
    if (l.label) out.push(l.label);
  }
  return out;
}

export function contactLine(view: CVView, sep = ' · '): string {
  return contactItems(view).join(sep);
}

export function hybridLine(view: CVView, sep = ' / '): string {
  return (view.hybrid || []).join(sep);
}

export function languagesLine(
  view: CVView,
  sep = ' · ',
  style: 'plain' | 'dash' | 'paren' = 'plain',
): string {
  return (view.languages || [])
    .map(([n, l]) =>
      style === 'dash' ? `${n} — ${l}` : style === 'paren' ? `${n} (${l})` : `${n} ${l}`,
    )
    .join(sep);
}

export function langCode(name: string): string {
  const k = name.trim().toLowerCase();
  if (k.startsWith('eng')) return 'EN';
  if (k.startsWith('rus')) return 'RU';
  if (k.startsWith('heb')) return 'HE';
  if (k.startsWith('ger') || k.startsWith('deu')) return 'DE';
  if (k.startsWith('fre') || k.startsWith('fra')) return 'FR';
  if (k.startsWith('spa')) return 'ES';
  return name.trim().slice(0, 2).toUpperCase();
}

export function jobHeader(job: CVView['jobs'][number]): string {
  if (job.org && job.place) return `${job.org}, ${job.place}`;
  if (job.org) return job.org;
  if (job.place) return job.place;
  return job.title;
}

export function jobFullText(job: CVView['jobs'][number]): string {
  const parts = [job.title];
  if (job.notes && job.notes.length) parts.push(job.notes.join(' · '));
  return parts.join(' — ');
}

export function allStackItems(view: CVView): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const push = (s?: string) => {
    if (!s) return;
    const k = s.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      out.push(s);
    }
  };
  push(view.stack.primary);
  for (const g of view.stack.groups || []) {
    for (const item of g.items || []) push(item);
  }
  return out;
}

export function stackGroupByIndex(
  view: CVView,
  idx: number,
): { label: string; items: string[] } {
  const g = (view.stack.groups || [])[idx];
  if (g) return g;
  return { label: idx === 0 ? 'Primary' : 'Tools', items: idx === 0 && view.stack.primary ? [view.stack.primary] : [] };
}

export function roman(n: number): string {
  const map: [number, string][] = [
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let rem = Math.max(1, Math.floor(n));
  let out = '';
  for (const [val, sym] of map) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

export function slugUser(view: CVView): string {
  return firstName(view.name).toLowerCase().replace(/[^a-z0-9]/g, '') || 'user';
}

export function slugHost(view: CVView): string {
  return shortBase(view.base).toLowerCase().replace(/[^a-z0-9]/g, '') || 'host';
}

export function slugSurname(view: CVView): string {
  return lastName(view.name).toLowerCase().replace(/[^a-z0-9]/g, '') || 'subject';
}

export function toCyrillicInitials(name: string): string {
  const map: Record<string, string> = {
    A: 'А', B: 'Б', C: 'Ч', D: 'Д', E: 'Е', F: 'Ф', G: 'Г', H: 'Х',
    I: 'И', J: 'Й', K: 'К', L: 'Л', M: 'М', N: 'Н', O: 'О', P: 'П',
    Q: 'К', R: 'Р', S: 'С', T: 'Т', U: 'У', V: 'В', W: 'В', X: 'К',
    Y: 'Я', Z: 'З',
  };
  return initials(name)
    .split('')
    .map((ch) => map[ch] || ch)
    .join('');
}

const CUNEIFORM_TENS = ['', '𒌋', '𒎙', '𒌍', '𒐏', '𒐐'];
const CUNEIFORM_ONES = ['', '𒁹', '𒈫', '𒐈', '𒐉', '𒐊', '𒐋', '𒐌', '𒐍', '𒐎'];

export function toSumerian60(n: number): string {
  const v = Math.max(1, Math.floor(n));
  const hi = Math.floor(v / 60);
  const lo = v % 60;
  const enc = (x: number) =>
    (CUNEIFORM_TENS[Math.floor(x / 10)] || '') + (CUNEIFORM_ONES[x % 10] || '');
  return hi > 0 ? `${enc(hi)} ${enc(lo)}`.trim() : enc(lo);
}

const SYLLABARY: Record<string, string> = {
  a: '𒀀', b: '𒁀', c: '𒅗', d: '𒁕', e: '𒂊', f: '𒉺', g: '𒂵', h: '𒄩',
  i: '𒄿', j: '𒅀', k: '𒅗', l: '𒇻', m: '𒈠', n: '𒉌', o: '𒌋', p: '𒉺',
  q: '𒆥', r: '𒊏', s: '𒊓', t: '𒋫', u: '𒌑', v: '𒉿', w: '𒉿', x: '𒅅',
  y: '𒅀', z: '𒍣',
};

export function translitCuneiform(text: string): string {
  const clean = text.toLowerCase().trim();
  return clean
    .split(/\s+/)
    .slice(0, 2)
    .map(
      (word) =>
        '<i>' +
        word
          .replace(/[^a-z]/g, '')
          .slice(0, 8)
          .split('')
          .map((ch) => SYLLABARY[ch] || '𒀀')
          .join('') +
        '</i>',
    )
    .join(' ');
}

export function proofSummary(p: CVView['proof'][number]): string {
  const head = [p.doc, p.section].filter(Boolean).join(' ');
  const tail: string[] = [];
  if (p.what) tail.push(p.what);
  if (typeof p.count === 'number') {
    tail.push(`${p.count} merged PRs${p.extra ? ' ' + p.extra : ''}`);
  } else if (p.extra) {
    tail.push(p.extra);
  }
  return `${head} — ${tail.join('; ')}`;
}

/** Standard slot budgets derived as owner length × 1.15 (rounded up), matching @regularcv/schema fit() semantics. */
export function standardSlots(extra: SlotSpec[] = []): SlotSpec[] {
  return [
    { id: 'name', source: 'name', maxChars: 36, maxLines: 1, person: 'none' },
    { id: 'role', source: 'role', maxChars: 68, maxLines: 2, person: 'none' },
    { id: 'summary', source: 'summary', maxChars: 210, maxLines: 4, person: 'first' },
    { id: 'base', source: 'base', maxChars: 32, maxLines: 1, person: 'none' },
    { id: 'highlight.name', source: 'highlight.name', maxChars: 28, maxLines: 1, person: 'none' },
    { id: 'highlight.what', source: 'highlight.what', maxChars: 80, maxLines: 2, person: 'none' },
    { id: 'highlight.features', source: 'highlight.features', maxChars: 210, maxLines: 4, person: 'none' },
    { id: 'proof', source: 'proof[*].what', maxChars: 120, maxLines: 2, person: 'none' },
    { id: 'jobTitle', source: 'jobs[*].title', maxChars: 88, maxLines: 2, person: 'none' },
    { id: 'jobNotes', source: 'jobs[*].notes', maxChars: 160, maxLines: 3, person: 'none' },
    { id: 'stackGroup', source: 'stack.groups[*].items', maxChars: 130, maxLines: 3, person: 'none' },
    { id: 'languages', source: 'languages', maxChars: 76, maxLines: 2, person: 'none' },
    ...extra,
  ];
}

export function wrapFragment(opts: {
  id: string;
  name: string;
  formula: string;
  view: CVView;
  css: string;
  body: string;
  script?: string;
}): string {
  const { id, name, formula, view, css, body, script } = opts;
  const baseCss = `#${id}{width:794px;height:1123px;position:relative;overflow:hidden;box-sizing:border-box;background:#fff}#${id} *{box-sizing:border-box;margin:0;padding:0}#${id} .abs{position:absolute}`;
  const scriptTag = script ? `\n<script>\n${script}\n</script>` : '';
  return `<style>\n${baseCss}\n${css.trim()}\n</style>\n<section class="page" id="${esc(id)}" data-name="${esc(name)}" data-formula="${esc(formula)}" aria-label="${esc(name)}: CV of ${esc(view.name)}">\n${body.trim()}${scriptTag}\n</section>`;
}
