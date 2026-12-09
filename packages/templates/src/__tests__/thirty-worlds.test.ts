import { describe, expect, test } from 'vitest';
import type { CVView } from '@regularcv/schema';
import { getPublicCatalog, getPublicTemplate, renderDocumentHtml, THIRTY_WORLDS_TEMPLATES } from '../index.js';
import { WORLD_DEFINITIONS } from '../static/layouts/thirty-worlds.js';
import { MINIMAL_CV, STRANGER_CV } from './fixtures.js';

function text(html: string): string {
  return html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
}
const LONG_CV: CVView = {
  ...STRANGER_CV,
  name: 'Alexandria Catherine van der Meer — 林 — לוי',
  jobs: Array.from({ length: 12 }, (_, i) => ({ when: `JOB-DATE-${i}`, title: `ROLE-${i}`, org: i % 2 ? null : `ORG-${i}`, place: `PLACE-${i}`, notes: [`EVIDENCE-${i} ` + 'A deliberately long factual description. '.repeat(20)] })),
  education: Array.from({ length: 4 }, (_, i) => ({ when: `EDU-DATE-${i}`, school: `SCHOOL-${i}`, what: `QUALIFICATION-${i}` })),
  contact: { email: 'private@candidate.example', phone: '+10000000000', web: 'candidate.example', links: [{ label: 'Profile', url: 'https://example.org/profile' }] },
};
const EMPTY_CV: CVView = { name: 'שירה לוי / 林', role: '', summary: '', contact: { links: [] }, jobs: [], proof: [], languages: [], stack: { groups: [] }, meta: { locale: 'he', dir: 'rtl' } };

describe('Thirty Worlds creative collection', () => {
  test('adds thirty unique public static layouts across six distinct structures, retaining Plain first', () => {
    expect(THIRTY_WORLDS_TEMPLATES).toHaveLength(30);
    expect(new Set(THIRTY_WORLDS_TEMPLATES.map((t) => t.id)).size).toBe(30);
    expect(new Set(WORLD_DEFINITIONS.map((t) => t.motif)).size).toBe(30);
    const families = new Map<string, number>();
    for (const world of WORLD_DEFINITIONS) families.set(world.family, (families.get(world.family) || 0) + 1);
    expect(families.size).toBe(6);
    expect([...families.values()]).toEqual([5, 5, 5, 5, 5, 5]);
    expect(getPublicCatalog()).toHaveLength(104);
    expect(getPublicCatalog()[0]?.id).toBe('plain');
    for (const template of THIRTY_WORLDS_TEMPLATES) {
      expect(getPublicTemplate(template.id)).toBe(template);
      expect(template.area).toMatch(/^Creative · /);
      expect(template.kind).toBe('static');
      expect(template.personal).toBe(false);
    }
  });

  for (const template of THIRTY_WORLDS_TEMPLATES) {
    test(`${template.id}: full data retained for long CVs, no fixed content clipping`, () => {
      const html = template.render(LONG_CV);
      const visible = text(html);
      for (const job of LONG_CV.jobs) {
        for (const value of [job.when, job.title, job.org, job.place, ...(job.notes || [])].filter(Boolean)) expect(visible).toContain(value);
      }
      for (const education of LONG_CV.education!) for (const value of Object.values(education)) expect(visible).toContain(value);
      for (const value of [LONG_CV.contact.email, LONG_CV.contact.phone, LONG_CV.contact.web, LONG_CV.contact.links[0]!.url]) expect(visible).toContain(value);
      expect(visible).toContain(LONG_CV.highlight!.install);
      expect(visible).toContain(LONG_CV.highlight!.license);
      expect(visible).toContain(LONG_CV.span);
      expect(html).toContain('height:auto;min-height:1123px;overflow:visible');
      expect(html).toContain('break-inside:auto');
      expect(html).not.toMatch(/text-overflow:ellipsis|-webkit-line-clamp/);
      expect(html).not.toContain('<canvas');
      expect(html).toBe(template.render(LONG_CV));
    });

    test(`${template.id}: preview privacy, clean offline export and minimal multilingual input`, () => {
      const preview = renderDocumentHtml(template, LONG_CV, { mode: 'preview', seed: 17 });
      expect(preview).toContain('PREVIEW · regularcv.com');
      expect(preview).not.toContain(LONG_CV.contact.email);
      expect(preview).not.toContain(LONG_CV.contact.phone);
      expect(preview).not.toContain(LONG_CV.contact.links[0]!.url);
      const exported = renderDocumentHtml(template, LONG_CV, { mode: 'export', seed: 17 });
      expect(exported).not.toContain('PREVIEW · regularcv.com');
      expect(exported).toContain(LONG_CV.contact.email);
      expect(exported).not.toMatch(/(?:src|href)=["']https?:|@import|fonts\.google/);
      for (const cv of [MINIMAL_CV, EMPTY_CV]) {
        const html = renderDocumentHtml(template, cv, { mode: 'export', seed: 4 });
        expect(text(html)).toContain(cv.name);
        expect(text(html)).not.toMatch(/\b(undefined|NaN|null)\b/);
        expect(html).not.toContain(STRANGER_CV.name);
      }
      const rtl = renderDocumentHtml(template, EMPTY_CV, { mode: 'export' });
      expect(rtl).toContain('dir="rtl"');
      const quoted = template.render({ ...EMPTY_CV, name: 'Ada <Lovelace> & "Company"' });
      expect(quoted).toContain('Ada &lt;Lovelace&gt; &amp; &quot;Company&quot;');
    });
  }
});
