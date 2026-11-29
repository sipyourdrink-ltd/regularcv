import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  careerBounds,
  contactLine,
  deriveSpan,
  esc,
  hybridLine,
  jobFullText,
  jobHeader,
  languagesLine,
  lastName,
  proofSummary,
  shortBase,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'opera-game';

function trunc(s: string, max: number): string {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return t.slice(0, Math.max(1, max - 1)).trimEnd() + '…';
}

const CHESS_GLYPHS: Record<string, string> = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
};

function renderBoardSvg(fen: string): string {
  const S = 26;
  const o = 12;
  const rows = fen.split('/');
  let h = `<rect x="${o - 2}" y="0" width="${8 * S + 4}" height="${8 * S + 2}" fill="#1c1c1a"/>`;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const dark = (r + c) % 2 === 1;
      h += `<rect x="${o + c * S}" y="${1 + r * S}" width="${S}" height="${S}" fill="${dark ? '#86a283' : '#efe7d0'}"/>`;
    }
  }
  rows.forEach((row, r) => {
    let c = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        c += Number(ch);
        continue;
      }
      h += `<text x="${o + c * S + S / 2}" y="${1 + r * S + S * 0.8}" text-anchor="middle" font-family="'Noto Sans Symbols 2','Segoe UI Symbol','DejaVu Sans',serif" font-size="${(S * 0.86).toFixed(1)}" fill="#111">${CHESS_GLYPHS[ch] || ''}</text>`;
      c++;
    }
  });
  for (let i = 0; i < 8; i++) {
    h += `<text x="${o - 6}" y="${1 + i * S + S * 0.62}" font-size="8" text-anchor="middle" font-family="Spectral" fill="#1c1c1a">${8 - i}</text>`;
    h += `<text x="${o + i * S + S / 2}" y="${8 * S + 12}" font-size="8" text-anchor="middle" font-family="Spectral" fill="#1c1c1a">${'abcdefgh'[i]}</text>`;
  }
  return `<svg width="212" height="210" viewBox="0 0 ${o + 8 * S + 4} ${8 * S + 14}" aria-hidden="true">${h}</svg>`;
}

const BOARD_1 = renderBoardSvg('rn2kb1r/p3qppp/2p2n2/1N2p1B1/2B1P3/1Q6/PPP2PPP/R3K2R');
const BOARD_2 = renderBoardSvg('1Q2kb1r/p2n1ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4');
const BOARD_3 = renderBoardSvg('1n1Rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2K5');

const MOVE_STAGES = [
  '<b>1.e4 e5 2.Nf3 d6 3.d4 Bg4?!</b>',
  '<b>4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4 Nf6 7.Qb3<span class="ex">!</span> Qe7 8.Nc3 c6 9.Bg5 b5?</b>',
  '<b>10.Nxb5<span class="ex">!!</span> cxb5</b>',
  '<b>11.Bxb5+ Nbd7</b>',
  '<b>12.0-0-0<span class="ex">!</span> Rd8</b>',
  '<b>13.Rxd7<span class="ex">!</span> Rxd7 14.Rd1 Qe6</b>',
];

export const operaGameTemplate: Template = {
  id: ID,
  name: 'The Opera Game',
  formula: 'chess history × biography × notation-as-replay',
  kind: 'static',
  personal: false,
  fonts: ['Spectral', 'DM Mono', 'Noto Sans Symbols 2'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const proofs = Array.isArray(view.proof) ? view.proof : [];
    const jobs = Array.isArray(view.jobs) ? view.jobs : [];
    const displayName = view.name?.trim() || 'Candidate';
    const role = view.role?.trim() || '';
    const summary = view.summary?.trim() || '';
    const base = shortBase(view.base);
    const span = deriveSpan(view);
    const { maxYear } = careerBounds(view);
    const rawSurname = lastName(displayName) || displayName;
    const surname = trunc(rawSurname.replace(/\./g, '').length <= 2 ? displayName : rawSurname, 26);
    const hyb = hybridLine(view);
    const contact = contactLine(view);
    const stackItems = allStackItems(view);
    const langs = languagesLine(view);
    const chrono = [...jobs].reverse();

    const moveParagraphs = chrono.map((j, i) => {
      const mv = MOVE_STAGES[i % MOVE_STAGES.length];
      const hasHeader = Boolean(j.org || j.place);
      const meta = [j.when, hasHeader ? jobHeader(j) : ''].filter(Boolean).join(' · ');
      return `<p>${mv} <span class="y">${esc(meta)}</span> ${esc(jobFullText(j))}.</p>`;
    });

    if (h) {
      moveParagraphs.push(
        `<p><b>15.Bxd7+ Nxd7 16.Qb8+<span class="ex">!!</span> Nxb8</b> <span class="y">${esc([h.since, h.name].filter(Boolean).join(' · '))}</span> ${esc(h.role)} — ${esc(h.what)}${h.license ? ` (${esc(h.license)})` : ''}${h.features.length ? `: ${esc(h.features.join(', '))}` : ''}.${h.duties.length ? ' ' + esc(h.duties.join(', ')) + '.' : ''}${h.install ? ` <i>${esc(h.install)}</i>.` : ''}</p>`,
      );
    }
    const p0 = proofs[0];
    if (p0) {
      moveParagraphs.push(
        `<p><b>17.Rd8# 1–0</b> <span class="y">${esc([p0.doc, p0.section].filter(Boolean).join(' · '))}</span> ${proofs.map((p) => esc(proofSummary(p))).join('; ')}. A mate anyone can verify.</p>`,
      );
    }

    // Graceful fallback when CV has 0 jobs, no highlight, and no proof
    if (moveParagraphs.length === 0) {
      const fallbackText =
        role ||
        summary ||
        (stackItems.length ? `Repertoire: ${stackItems.join(', ')}` : 'Opening position recorded.');
      moveParagraphs.push(
        `<p>${MOVE_STAGES[0]} <span class="y">${esc(span)} · ${esc(trunc(displayName, 32))}</span> ${esc(fallbackText)}.</p>`,
      );
    }

    // Diagram captions grounded in view (or pure 1858 chess commentary when fields are absent)
    const cap1 =
      chrono.length >= 2
        ? `<b>After 10.Nxb5!!</b> — ${esc(trunc(jobHeader(chrono[Math.min(2, chrono.length - 1)]!), 34))}: material down, initiative up.`
        : '<b>After 10.Nxb5!!</b> — The piece sacrifice: material down, initiative up.';
    const cap2 = h
      ? `<b>After 16.Qb8+!!</b> — ${esc(trunc(h.name, 26))}: give away the queen and keep the initiative.`
      : '<b>After 16.Qb8+!!</b> — The queen sacrifice: clear the d-file for the decisive move.';
    const cap3 = proofs[0]
      ? `<b>17.Rd8#</b> — ${esc(trunc(proofs[0].doc, 28))}: mate, verifiable by anyone.`
      : '<b>17.Rd8#</b> — Mate, verifiable by anyone.';

    const whiteDetails: string[] = [];
    if (contact) whiteDetails.push(esc(contact));
    if (stackItems.length) whiteDetails.push(`<b>Repertoire:</b> ${esc(stackItems.join(', '))}.`);
    if (langs) whiteDetails.push(`<b>Languages:</b> ${esc(langs)}.`);

    const css = `
#${ID}{background:#f5f1e4;color:#1c1c1a;font-family:'Spectral',serif}
#${ID} .bar{position:absolute;left:40px;right:40px;top:24px;display:flex;justify-content:space-between;font:800 11px 'Spectral',serif;letter-spacing:.28em;border-bottom:3px solid #1c1c1a;padding-bottom:6px}
#${ID} .bar span:last-child{letter-spacing:.12em;font-weight:600}
#${ID} .ttl{position:absolute;left:40px;right:40px;top:54px;overflow:hidden}
#${ID} .ttl h1{font:800 26px/1.08 'Spectral',serif;letter-spacing:-.01em;overflow-wrap:break-word}
#${ID} .ttl h1 em{font-style:italic;font-weight:400;color:#2f4b3b;font-size:17px}
#${ID} .ttl p{font-size:12px;font-style:italic;margin-top:4px;overflow-wrap:break-word}
#${ID} .ttl p b{font-style:normal;color:#2f4b3b}
#${ID} .score{position:absolute;left:40px;top:140px;width:430px;max-height:748px;overflow:hidden;font-size:11.6px;line-height:1.45;text-align:justify;hyphens:auto;overflow-wrap:break-word}
#${ID} .score p{margin-bottom:6px}
#${ID} .score b{font-weight:800;color:#1c1c1a}
#${ID} .score .y{font:600 8.8px 'Spectral',serif;letter-spacing:.12em;color:#2f4b3b;text-transform:uppercase}
#${ID} .score .ex{color:#8b2c1e;font-weight:800}
#${ID} .diag{position:absolute;left:500px;width:254px}
#${ID} .diag .cap{font-size:10.4px;line-height:1.32;margin-top:4px;font-style:italic;overflow-wrap:break-word}
#${ID} .diag .cap b{font-style:normal}
#${ID} .bot{position:absolute;left:40px;right:40px;top:900px;bottom:20px;border-top:3px solid #1c1c1a;padding-top:8px;display:grid;grid-template-columns:1.22fr 1fr;gap:18px;overflow:hidden}
#${ID} .pgn{font:400 8.7px/1.46 'DM Mono',monospace;background:#ebe5d2;padding:7px 9px;border-left:3px solid #2f4b3b;overflow:hidden;overflow-wrap:break-word}
#${ID} .pgn b{font:800 8.8px 'Spectral',serif;letter-spacing:.18em;display:block;margin-bottom:2px}
#${ID} .pgn i{display:block;font:italic 10px/1.34 'Spectral',serif;margin-top:4px}
#${ID} .card{font-size:9.9px;line-height:1.36;overflow:hidden;overflow-wrap:break-word}
#${ID} .pq{margin-top:8px;border-left:4px solid #2f4b3b;padding:3px 0 3px 11px;font:italic 400 15px/1.28 'Spectral',serif;color:#2f4b3b}
#${ID} .key{margin-top:8px;font-size:9.6px;color:#444;border-top:1px solid #bdb59f;padding-top:4px}
#${ID} .key b{color:#8b2c1e}
#${ID} .card b.h{font:800 8.8px 'Spectral',serif;letter-spacing:.18em;display:block;margin-bottom:2px}
#${ID} .card .nm{font:800 14.5px 'Spectral',serif}
#${ID} .card .src{font-size:9px;font-style:italic;color:#555;margin-top:3px}
`;

    const body = `
  <div class="bar"><span>CAREER CHESS BULLETIN</span><span>No. ${maxYear}${base ? ` · ${esc(trunc(base, 26).toUpperCase())}` : ''}</span></div>
  <div class="ttl">
    <h1>${esc(surname)} – Entropy &amp; Technical Debt <em>(consultation)</em></h1>
    <p>Career Open · ${esc(span)} · C41 Philidor Defence · <b>1–0</b> · notes by ${esc(trunc(displayName, 44))}${role ? `, ${esc(trunc(role, 72))}` : ''}</p>
  </div>
  <div class="score">
    ${moveParagraphs.join('\n    ')}
    ${summary ? `<p style="font-style:italic;margin-top:6px">${esc(summary)}</p>` : ''}
    <div class="pq">“Development before material: every piece enters with tempo.”</div>
    <div class="key">Key: <b>!!</b> brilliant · <b>!</b> good · <b>?!</b> dubious · <b>?</b> mistake · + check · # mate · 0-0-0 castles long</div>
  </div>
  <div class="diag" style="top:140px">${BOARD_1}<div class="cap">${cap1}</div></div>
  <div class="diag" style="top:392px">${BOARD_2}<div class="cap">${cap2}</div></div>
  <div class="diag" style="top:644px">${BOARD_3}<div class="cap">${cap3}</div></div>
  <div class="bot">
    <div class="pgn"><b>THE REPLAY FILE (PGN)</b>[Event "Career"] [Date "${esc(span)}"] [White "${esc(trunc(displayName, 44))}"] [Black "Entropy &amp; Technical Debt"] [Result "1-0"] [ECO "C41"]<br>1.e4 e5 2.Nf3 d6 3.d4 Bg4 4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4 Nf6 7.Qb3 Qe7 8.Nc3 c6 9.Bg5 b5 10.Nxb5 cxb5 11.Bxb5+ Nbd7 12.O-O-O Rd8 13.Rxd7 Rxd7 14.Rd1 Qe6 15.Bxd7+ Nxd7 16.Qb8+ Nxb8 17.Rd8# 1-0<i>Any engine can replay this game from its notation and reach the exact same mate.</i></div>
    <div class="card"><b class="h">WHITE</b><span class="nm">${esc(trunc(displayName, 44))}</span>${base ? ` · ${esc(trunc(base, 28))}` : ''}${hyb ? ` · hybrid ${esc(trunc(hyb, 36))}` : ''}${whiteDetails.length ? `<br>${whiteDetails.join('<br>')}` : ''}<div class="src">Moves: P. Morphy vs the Duke of Brunswick &amp; Count Isouard, Paris Opera, 1858.</div></div>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
