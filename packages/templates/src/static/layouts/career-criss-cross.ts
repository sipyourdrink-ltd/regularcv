import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  careerBounds,
  contactLine,
  esc,
  hybridLine,
  jobFullText,
  jobHeader,
  languagesLine,
  proofSummary,
  shortBase,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'career-criss-cross';

interface Candidate {
  w: string;
  clue: string;
}

interface PlacedWord extends Candidate {
  r: number;
  c: number;
  d: 'A' | 'D';
  n: number;
}

function cleanWord(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z]/g, '');
}

function extractCandidates(view: CVView): Candidate[] {
  const seen = new Set<string>();
  const out: Candidate[] = [];
  const add = (raw: string, clue: string) => {
    const w = cleanWord(raw);
    if (w.length < 3 || w.length > 13 || seen.has(w)) return;
    seen.add(w);
    out.push({ w, clue });
  };

  const h = view.highlight;
  if (h) {
    add(h.name, `Featured project (${h.role}, ${h.since} →): ${h.what}`);
    for (const f of h.features) {
      const toks = f.split(/[\s/·-]+/).filter((x) => cleanWord(x).length >= 3);
      const pick = toks.sort((a, b) => cleanWord(b).length - cleanWord(a).length)[0];
      if (pick) add(pick, `${h.name} feature: ${f}`);
    }
    for (const d of h.duties) {
      const toks = d.split(/[\s/·-]+/).filter((x) => cleanWord(x).length >= 5);
      if (toks[0]) add(toks[0], `${h.name} duty: ${d}`);
    }
  }
  for (const p of view.proof || []) {
    const tok = p.doc.split(/[\s/]+/)[0];
    if (tok) add(tok, `Proof ${[p.doc, p.section].filter(Boolean).join(' ')}: ${p.what}`);
    if (p.extra) {
      const words = p.extra.split(/\s+/).filter((x) => cleanWord(x).length >= 6);
      const lastWord = words[words.length - 1];
      if (lastWord) add(lastWord, `${p.doc} proof: ${p.extra}`);
    }
  }
  for (const j of view.jobs) {
    if (j.org) {
      const tok = j.org.split(/[\s./]+/).find((x) => cleanWord(x).length >= 4);
      if (tok) add(tok, `${j.org} (${j.when}): ${j.title}`);
    }
    if (j.place) add(j.place, `${j.when}: ${j.title}`);
    for (const n of j.notes || []) {
      const tok = n.split(/[\s/+,&-]+/).find((x) => cleanWord(x).length >= 5);
      if (tok) add(tok, `${jobHeader(j)} (${j.when}): ${n}`);
    }
  }
  if (view.base) add(shortBase(view.base), `Home base${view.hybrid?.length ? ` (hybrid: ${view.hybrid.join(', ')})` : ''}`);
  for (const [lang, lvl] of view.languages) {
    add(lang, `Language (${lvl})`);
  }
  if (view.stack.primary) add(view.stack.primary, 'Primary programming language');
  for (const grp of view.stack.groups || []) {
    for (const it of grp.items) {
      const tok = it.split(/[\s/]+/)[0];
      if (tok) add(tok, `${grp.label} stack: ${it}`);
    }
  }
  return out;
}

/** Pure deterministic 21×21 intersecting crossword placer. */
function buildCrossword(candidates: Candidate[]): {
  placed: PlacedWord[];
  unplaced: Candidate[];
  h: number;
  w: number;
} {
  const SIZE = 21;
  const grid: (string | null)[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  const sorted = [...candidates].sort((a, b) => b.w.length - a.w.length || a.w.localeCompare(b.w));
  const placed: PlacedWord[] = [];
  const unplaced: Candidate[] = [];

  const cellAt = (r: number, c: number): string | null => grid[r]?.[c] ?? null;
  const setCell = (r: number, c: number, val: string): void => {
    const row = grid[r];
    if (row) row[c] = val;
  };

  const canPlace = (word: string, r: number, c: number, d: 'A' | 'D', requireCross: boolean): number => {
    const dr = d === 'D' ? 1 : 0;
    const dc = d === 'A' ? 1 : 0;
    if (r < 0 || c < 0 || r + dr * (word.length - 1) >= SIZE || c + dc * (word.length - 1) >= SIZE) return -1;
    // Cell before start and after end must be empty
    const br = r - dr;
    const bc = c - dc;
    if (br >= 0 && bc >= 0 && cellAt(br, bc) !== null) return -1;
    const ar = r + dr * word.length;
    const ac = c + dc * word.length;
    if (ar < SIZE && ac < SIZE && cellAt(ar, ac) !== null) return -1;

    let crosses = 0;
    for (let i = 0; i < word.length; i++) {
      const rr = r + dr * i;
      const cc = c + dc * i;
      const cur = cellAt(rr, cc);
      if (cur !== null) {
        if (cur !== word[i]) return -1;
        crosses++;
      } else {
        // Side-adjacent cells must be empty when laying a fresh letter
        const s1r = rr - dc;
        const s1c = cc - dr;
        const s2r = rr + dc;
        const s2c = cc + dr;
        if (s1r >= 0 && s1c >= 0 && cellAt(s1r, s1c) !== null) return -1;
        if (s2r < SIZE && s2c < SIZE && cellAt(s2r, s2c) !== null) return -1;
      }
    }
    if (requireCross && crosses === 0) return -1;
    return crosses;
  };

  const commit = (cand: Candidate, r: number, c: number, d: 'A' | 'D') => {
    const dr = d === 'D' ? 1 : 0;
    const dc = d === 'A' ? 1 : 0;
    for (let i = 0; i < cand.w.length; i++) setCell(r + dr * i, c + dc * i, cand.w[i] ?? '');
    placed.push({ ...cand, r, c, d, n: 0 });
  };

  const first = sorted[0];
  if (first) {
    commit(first, 10, Math.max(0, Math.floor((SIZE - first.w.length) / 2)), 'A');
  }

  for (let idx = 1; idx < sorted.length && placed.length < 28; idx++) {
    const cand = sorted[idx];
    if (!cand) continue;
    let best: { r: number; c: number; d: 'A' | 'D'; score: number } | null = null;
    for (const pw of placed) {
      const nd: 'A' | 'D' = pw.d === 'A' ? 'D' : 'A';
      for (let i = 0; i < pw.w.length; i++) {
        for (let j = 0; j < cand.w.length; j++) {
          if (pw.w[i] !== cand.w[j]) continue;
          const r = nd === 'D' ? pw.r - j : pw.r + i;
          const c = nd === 'A' ? pw.c - j : pw.c + i;
          const crosses = canPlace(cand.w, r, c, nd, true);
          if (crosses > 0) {
            const centerDist = Math.abs(r - 10) + Math.abs(c - 10);
            const score = crosses * 100 - centerDist;
            if (!best || score > best.score) best = { r, c, d: nd, score };
          }
        }
      }
    }
    if (best) commit(cand, best.r, best.c, best.d);
    else unplaced.push(cand);
  }

  // Standard crossword numbering top-to-bottom, left-to-right
  const starts = new Set(placed.map((p) => `${p.r},${p.c}`));
  const nums = new Map<string, number>();
  let num = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const k = `${r},${c}`;
      if (starts.has(k)) nums.set(k, ++num);
    }
  }
  for (const p of placed) p.n = nums.get(`${p.r},${p.c}`) || 0;
  return { placed, unplaced, h: SIZE, w: SIZE };
}

export const careerCrissCrossTemplate: Template = {
  id: ID,
  name: 'Career Criss-Cross',
  formula: 'crossword culture × wordplay × the CV as a solvable object',
  kind: 'static',
  personal: false,
  fonts: ['Abril Fatface', 'Libre Franklin', 'Nanum Pen Script'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const proofs = view.proof || [];
    const base = shortBase(view.base);
    const hyb = hybridLine(view);
    const { maxYear } = careerBounds(view);

    const candidates = extractCandidates(view);
    const cw = buildCrossword(candidates);
    const S = 22;

    // Build cell map for static solved rendering
    const cellMap = new Map<string, { r: number; c: number; ch: string; num?: number }>();
    for (const pw of cw.placed) {
      for (let i = 0; i < pw.w.length; i++) {
        const r = pw.r + (pw.d === 'D' ? i : 0);
        const c = pw.c + (pw.d === 'A' ? i : 0);
        const k = `${r},${c}`;
        const cur: { r: number; c: number; ch: string; num?: number } = cellMap.get(k) ?? {
          r,
          c,
          ch: pw.w[i] ?? '',
        };
        if (i === 0) cur.num = pw.n;
        cellMap.set(k, cur);
      }
    }

    const cellsHtml = [...cellMap.values()]
      .map(
        (o) =>
          `<div class="cell" data-r="${o.r}" data-c="${o.c}" data-ch="${o.ch}" style="left:${o.c * S}px;top:${o.r * S}px">${o.num ? `<span class="n">${o.num}</span>` : ''}<input maxlength="1" value="${o.ch}" readonly aria-label="row ${o.r + 1} col ${o.c + 1}"></div>`,
      )
      .join('');

    const across = cw.placed.filter((w) => w.d === 'A').sort((a, b) => a.n - b.n);
    const down = cw.placed.filter((w) => w.d === 'D').sort((a, b) => a.n - b.n);

    const clueHtml = (list: PlacedWord[]) =>
      list
        .map(
          (w) =>
            `<p><b>${w.n}</b>${esc(w.clue)} <span style="color:#777">(${w.w.length})</span></p>`,
        )
        .join('');

    // Complete CV reference ledger in Setter's note & footer so 100% of CV facts are visible even if a word didn't cross
    const fullJobsSummary = view.jobs
      .map((j) => `${j.when} ${jobHeader(j)}: ${jobFullText(j)}`)
      .join(' · ');

    const css = `
#${ID}{background:#fbfaf6;color:#151515;font-family:'Libre Franklin',sans-serif}
#${ID} .top{position:absolute;left:36px;right:36px;top:20px;border-top:6px solid #c8102e;padding-top:7px;display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #151515;padding-bottom:7px}
#${ID} .top h1{font:400 38px/1 'Abril Fatface',serif;letter-spacing:.01em}
#${ID} .top .r{text-align:right;font-size:10.5px;line-height:1.45}
#${ID} .top .r b{font-weight:800;font-size:12.5px}
#${ID} .sub{position:absolute;left:36px;right:36px;top:98px;display:flex;justify-content:space-between;font-size:10px;color:#555}
#${ID} .grid{position:absolute;left:36px;top:118px;width:462px;height:462px;background-image:radial-gradient(circle,#d8d4c8 1px,transparent 1.2px);background-size:22px 22px;background-position:11px 11px}
#${ID} .cell{position:absolute;width:23px;height:23px;border:1.2px solid #151515;background:#fff}
#${ID} .cell .n{position:absolute;left:1.5px;top:0;font:600 6.8px/1 'Libre Franklin',sans-serif;color:#333;pointer-events:none}
#${ID} .cell input{all:unset;position:absolute;inset:0;text-align:center;font:400 19px/24px 'Nanum Pen Script',cursive;color:#1f3c88;text-transform:uppercase;caret-color:#c8102e;cursor:default}
#${ID}.play .cell input{cursor:text}
#${ID} .cell.ok input{color:#1d7a4a}#${ID} .cell.bad input{color:#c8102e}
#${ID} .clues{position:absolute;font-size:10.1px;line-height:1.32;overflow:hidden}
#${ID} .clues h3{font:800 10.5px 'Libre Franklin',sans-serif;letter-spacing:.2em;margin-bottom:4px;border-bottom:1.5px solid #151515;padding-bottom:2px}
#${ID} .clues p{margin-bottom:2.8px;padding-left:18px;text-indent:-18px}
#${ID} .clues p b{display:inline-block;width:18px;text-indent:0;font-weight:800}
#${ID} .meta{position:absolute;left:36px;top:588px;width:462px;border:1.5px solid #151515;padding:6px 10px;font-size:10px;line-height:1.36;display:flex;justify-content:space-between;align-items:center;gap:10px}
#${ID} .btn{all:unset;cursor:pointer;border:1.5px solid #151515;padding:3px 9px;font:700 9.8px 'Libre Franklin',sans-serif;letter-spacing:.05em;white-space:nowrap;background:#fff}
#${ID} .btn:hover{background:#151515;color:#fff}
#${ID} .note{position:absolute;left:36px;right:36px;top:888px;font-size:9px;line-height:1.36;color:#3a3a3a;border-top:1px dashed #999;padding-top:6px}
#${ID} .foot{position:absolute;left:36px;right:36px;bottom:18px;border-top:2px solid #151515;padding-top:6px;font-size:9.5px;line-height:1.38;display:grid;grid-template-columns:1.55fr 1fr;gap:16px}
#${ID} .foot b{font-weight:800}
@media print{#${ID} .btn{display:none}}
`;

    const body = `
  <div class="top"><h1>The Weekend Puzzle</h1><div class="r"><b>No. ${maxYear} · “Career Criss-Cross”</b><br>constructed by ${esc(view.name)} · ${cw.placed.length} intersecting clues</div></div>
  <div class="sub"><span>Every answer is a fact from the CV. Solved in pencil; press “solve it yourself” to erase.</span><span>${base ? `${esc(base)} edition` : 'Print edition'}</span></div>
  <div class="grid">${cellsHtml}</div>
  <div class="clues" style="left:514px;top:118px;width:244px;height:518px"><h3>ACROSS</h3>${clueHtml(across)}</div>
  <div class="clues" style="left:36px;top:644px;width:722px;height:236px;column-count:2;column-gap:24px;font-size:10.3px;line-height:1.34"><h3 style="column-span:all">DOWN</h3>${clueHtml(down)}</div>
  <div class="meta"><span><b>Deterministic grid:</b> ${candidates.length} CV terms extracted, ${cw.placed.length} placed with real crossings.</span><button type="button" class="btn" data-toggle="play">✎ solve it yourself</button></div>
  <div class="note"><b style="color:#151515">Setter’s ledger.</b> ${h ? `<b>${esc(h.name)}</b> (${esc(h.role)}, ${esc(h.since)} →): ${esc(h.what)} — ${esc(h.features.join(', '))}; ${esc(h.duties.join(', '))}. ` : ''}${proofs.length ? proofs.map((p) => esc(proofSummary(p))).join(' · ') + '. ' : ''}${esc(fullJobsSummary)}. <b>Stack:</b> ${esc(allStackItems(view).join(' · '))}.</div>
  <div class="foot">
    <div><b>About the constructor.</b> ${esc(view.name)} — ${esc(view.role)}. ${esc(view.summary)} ${esc(languagesLine(view))}.</div>
    <div><b>Reach the setter:</b> ${esc(contactLine(view))}${view.base ? ` · ${esc(view.base)}` : ''}${hyb ? `, hybrid ${esc(hyb)}` : ''}${h?.url ? ` · ${esc(h.url)}` : ''}</div>
  </div>
`;

    const script = `(function(){var r=document.getElementById('${ID}');if(!r)return;var btn=r.querySelector('[data-toggle="play"]');if(!btn)return;var play=false,cells=[].slice.call(r.querySelectorAll('.cell'));btn.onclick=function(){play=!play;r.classList.toggle('play',play);btn.textContent=play?'↺ reveal answers':'✎ solve it yourself';cells.forEach(function(d){var i=d.querySelector('input');i.readOnly=!play;i.value=play?'':d.dataset.ch;d.classList.remove('ok','bad');});};cells.forEach(function(d){var i=d.querySelector('input');i.addEventListener('input',function(){if(!play)return;var v=i.value.toUpperCase();i.value=v;d.classList.toggle('ok',v===d.dataset.ch);d.classList.toggle('bad',!!v&&v!==d.dataset.ch);});});})();`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body, script });
  },
};
