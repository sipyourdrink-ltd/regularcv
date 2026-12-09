import { assert, test } from 'vitest';
import { fit } from '@regularcv/schema';
import {
  ARCHIVAL_PLATE_TEMPLATES,
  EDITORIAL_POSTER_TEMPLATES,
  ILLUSTRATED_PARODY_TEMPLATES,
  STATIC_TEMPLATES,
} from '../static/index.js';
import { STRANGER_CV, MINIMAL_CV } from './fixtures.js';

function visibleText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[–—−]/g, '-')
    .replace(/['’`]/g, "'")
    .replace(/\s+/g, ' ');
}

const STRANGER_REQUIRED_FACTS = [
  'maya levi',
  'distributed storage',
  'maya@mayalevi.dev',
  'mayalevi.dev',
  'berlin',
  'kestreldb',
  '2026',
  'nordwind',
  'spree analytics',
  'elbe instruments',
  'rust',
  'raft',
  'german',
  'english',
];

const CROSS_LEAK_TOKENS = [
  'maya levi',
  'kestreldb',
  'nordwind',
  'spree analytics',
  'elbe instruments',
  'mayalevi.dev',
  'sample candidate',
  'sampleapp',
  'northco',
  'westco',
  'eastco',
  'bankco',
  'candidate@example.com',
];

test('registry loads all 60 static templates (30 originals + 30 creative worlds) with unique kebab-case ids and all public', () => {
  assert.strictEqual(EDITORIAL_POSTER_TEMPLATES.length, 12, 'set 1 must have 12 templates');
  assert.strictEqual(ARCHIVAL_PLATE_TEMPLATES.length, 12, 'set 2 must have 12 templates');
  assert.strictEqual(ILLUSTRATED_PARODY_TEMPLATES.length, 5, 'illustrated parody set must have 5 templates');
  assert.strictEqual(STATIC_TEMPLATES.length, 60, 'total static templates must be 60 (30 originals + 30 creative worlds)');
  assert.strictEqual(STATIC_TEMPLATES[0]?.id, 'plain', 'plain must be first in STATIC_TEMPLATES');
  assert.deepEqual(
    STATIC_TEMPLATES.filter((t) => t.personal).map((t) => t.id),
    [],
    'all static templates must be public (personal: false)',
  );
  const ids = new Set<string>();
  for (const t of STATIC_TEMPLATES) {
    assert.match(t.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `id must be kebab-case: ${t.id}`);
    assert.strictEqual(t.kind, 'static', `${t.id} must have kind === "static"`);
    assert.ok(t.name.length > 0, `${t.id} needs name`);
    assert.ok(t.formula.length > 0, `${t.id} needs formula`);
    assert.ok(t.fonts.length > 0, `${t.id} needs fonts list`);
    assert.ok(t.slots.length >= 6, `${t.id} needs slot specs`);
    assert.ok(!ids.has(t.id), `duplicate template id: ${t.id}`);
    ids.add(t.id);
  }
});

for (const t of STATIC_TEMPLATES) {
  test(`[${t.id}] fragment contract, determinism, fit(), fact rules & cross-CV isolation`, () => {
    // 1. Determinism & self-contained fragment contract
    const html1 = t.render(STRANGER_CV, { seed: 20261128 });
    const html2 = t.render(STRANGER_CV, { seed: 20261128 });
    assert.strictEqual(html1, html2, `${t.id}: render() must be pure and byte-identical`);
    assert.ok(html1.includes('<style>'), `${t.id}: missing <style>`);
    assert.ok(html1.includes(`#${t.id}`), `${t.id}: CSS must be scoped to #${t.id}`);
    assert.ok(
      html1.includes(`<section class="page" id="${t.id}"`),
      `${t.id}: missing scoped <section class="page" id="${t.id}">`,
    );
    assert.ok(html1.includes('aria-label="'), `${t.id}: missing aria-label`);
    assert.ok(
      !/https?:\/\//i.test(html1.replace(/http:\/\/www\.w3\.org\/1999\/xhtml/g, '')),
      `${t.id}: must not embed external URLs`,
    );

    // 2. Slot fit() check for STRANGER_CV and MINIMAL_CV
    assert.deepEqual(fit(STRANGER_CV, t), [], `${t.id}: STRANGER_CV overflows slots`);
    assert.deepEqual(fit(MINIMAL_CV, t), [], `${t.id}: MINIMAL_CV overflows slots`);

    // 3. Visible text check on STRANGER_CV
    const vis = norm(visibleText(html1));
    for (const fact of STRANGER_REQUIRED_FACTS) {
      assert.ok(vis.includes(fact), `${t.id}: missing fact "${fact}" in visible text`);
    }

    // 4. Fact rules audit
    assert.ok(!vis.includes('★★★★'), `${t.id}: must not emit star ratings`);
    assert.ok(!/\bundefined\b|\bnan\b/.test(vis), `${t.id}: no undefined/NaN in output`);
    assert.deepEqual(vis.match(/\b\d+(?:\.\d+)?%/g) || [], [], `${t.id}: must not invent percentages`);
    if (t.id !== 'fm-rundown' && t.id !== 'genome-browser') {
      const corpus = JSON.stringify(STRANGER_CV).toLowerCase();
      const extraYears = [...new Set(vis.match(/\b(19\d{2}|20\d{2})\b/g) || [])].filter(
        (y) => !corpus.includes(y),
      );
      assert.deepEqual(extraYears, [], `${t.id}: unexpected ungrounded years: ${extraYears.join(', ')}`);
    }

    // 5. Minimal CV resilience & cross-CV isolation check
    const minHtml = t.render(MINIMAL_CV, { seed: 7 });
    const minVis = norm(visibleText(minHtml));
    assert.ok(minVis.includes('sam park'), `${t.id}: minimal CV name missing`);
    assert.ok(minVis.includes('harbor studio'), `${t.id}: minimal CV job org missing`);
    assert.ok(minVis.includes('typescript'), `${t.id}: minimal CV stack missing`);
    assert.ok(!/\bundefined\b|\bnan\b|\bnull\b/.test(minVis), `${t.id}: no undefined/NaN/null on MINIMAL_CV`);
    for (const tok of CROSS_LEAK_TOKENS) {
      assert.ok(!minVis.includes(tok), `${t.id}: leaked "${tok}" when rendering MINIMAL_CV`);
    }
  });
}

test('career-criss-cross places deterministic intersecting grids for synthetic and minimal CVs', () => {
  const cc = STATIC_TEMPLATES.find((t) => t.id === 'career-criss-cross');
  if (!cc) throw new Error('career-criss-cross template is missing');
  for (const [label, cv, minCells, minClues] of [
    ['STRANGER_CV', STRANGER_CV, 50, 10],
    ['MINIMAL_CV', MINIMAL_CV, 20, 5],
  ] as const) {
    const html: string = cc.render(cv, { seed: 20261128 });
    const cells: number = (html.match(/class="cell"/g) || []).length;
    const clues = (html.match(/<p><b>\d+<\/b>/g) || []).length;
    assert.ok(cells >= minCells, `${label}: expected >=${minCells} crossword cells, got ${cells}`);
    assert.ok(clues >= minClues, `${label}: expected >=${minClues} crossword clues, got ${clues}`);
  }
});

