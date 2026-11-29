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

const ID = 'magnum-opus';

function buildAlchemyWheel(
  stoneLabel: string,
  stoneSub: string,
  qYears: [string, string, string, string],
): string {
  const cx = 397;
  const cy = 446;
  const R = 186;
  const rad = (d: number) => (d * Math.PI) / 180;
  const P = (r: number, a: number): [number, number] => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];
  const f = (p: [number, number]) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  const quad = (a0: number, a1: number, fill: string) =>
    `<path d="M ${cx} ${cy} L ${f(P(R, a0))} A ${R} ${R} 0 0 1 ${f(P(R, a1))} Z" fill="${fill}" stroke="#2b1d12" stroke-width="1.2"/>`;

  let s = quad(180, 270, '#1f1a16') + quad(270, 360, '#f8f3e6') + quad(0, 90, '#d9a52a') + quad(90, 180, '#a3261e');
  s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#2b1d12" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${R - 8}" fill="none" stroke="#b8862b" stroke-width="1" stroke-dasharray="2 3"/>`;

  const ql = (a: number, t: string, glyph: string, yrs: string, col: string) => {
    const [x, y] = P(124, a);
    s += `<text x="${x.toFixed(1)}" y="${(y - 12).toFixed(1)}" text-anchor="middle" font-size="26" fill="${col}" class="gl">${glyph}</text>`;
    s += `<text x="${x.toFixed(1)}" y="${(y + 11).toFixed(1)}" text-anchor="middle" font-size="14" fill="${col}" font-family="Alegreya SC" letter-spacing="1.4">${t}</text>`;
    s += `<text x="${x.toFixed(1)}" y="${(y + 26).toFixed(1)}" text-anchor="middle" font-size="11" fill="${col}" font-style="italic" font-family="Alegreya">${esc(yrs)}</text>`;
  };
  ql(225, 'NIGREDO', '♄', qYears[0], '#efe2c1');
  ql(315, 'ALBEDO', '☽', qYears[1], '#2b1d12');
  ql(45, 'CITRINITAS', '☿', qYears[2], '#2b1d12');
  ql(135, 'RUBEDO', '☉', qYears[3], '#f6e7c4');

  // Squared circle
  const r0 = 70;
  const tri: [[number, number], [number, number], [number, number]] = [
    P(r0, -90),
    P(r0, 30),
    P(r0, 150),
  ];
  const sq = (r0 * Math.sqrt(3) * 1.5 * r0) / (r0 * Math.sqrt(3) + 1.5 * r0);
  const by = cy + r0 / 2;
  s += `<circle cx="${cx}" cy="${cy}" r="82" fill="#efe2c1" stroke="#2b1d12" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r0}" fill="none" stroke="#9e1b1b" stroke-width="1.6"/>`;
  s += `<path d="M ${f(tri[0])} L ${f(tri[1])} L ${f(tri[2])} Z" fill="none" stroke="#2b1d12" stroke-width="1.4"/>`;
  s += `<rect x="${(cx - sq / 2).toFixed(1)}" y="${(by - sq).toFixed(1)}" width="${sq.toFixed(1)}" height="${sq.toFixed(1)}" fill="none" stroke="#9e1b1b" stroke-width="1.4"/>`;
  s += `<circle cx="${cx}" cy="${(by - sq / 2).toFixed(1)}" r="${(sq / 2).toFixed(1)}" fill="#f6ecd2" stroke="#2b1d12" stroke-width="1.2"/>`;
  s += `<text x="${cx}" y="${(by - sq / 2 - 2).toFixed(1)}" text-anchor="middle" font-size="8.4" font-family="Alegreya SC" font-weight="700" fill="#2b1d12" letter-spacing=".5">${esc(stoneLabel.toUpperCase().slice(0, 12))}</text>`;
  s += `<text x="${cx}" y="${(by - sq / 2 + 9).toFixed(1)}" text-anchor="middle" font-size="7" font-style="italic" font-family="Alegreya" fill="#9e1b1b">${esc(stoneSub.slice(0, 16))}</text>`;

  // Ouroboros
  const tail = -70;
  const span = 350;
  const RO = R + 21;
  for (let i = 0; i <= 180; i++) {
    const t = i / 180;
    const a = tail - span * t;
    const w = 5 + 18 * Math.pow(t, 0.55);
    const [x, y] = P(RO, a);
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(w / 2).toFixed(1)}" fill="${i % 2 ? '#4f6b2c' : '#6f8f3a'}" stroke="#24310f" stroke-width=".7"/>`;
  }
  const ha = -62;
  const [hx, hy] = P(RO, ha);
  s += `<ellipse cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="18" ry="13" transform="rotate(${ha - 90} ${hx.toFixed(1)} ${hy.toFixed(1)})" fill="#5b7a30" stroke="#24310f" stroke-width="1.4"/>`;
  const [ex, ey] = P(RO + 4, ha - 5);
  s += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="3" fill="#f2d36b" stroke="#24310f"/><circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="1.2" fill="#111"/>`;

  s += `<path id="${ID}-arc1" d="M ${f(P(RO + 29, 200))} A ${RO + 29} ${RO + 29} 0 0 1 ${f(P(RO + 29, 340))}" fill="none"/>`;
  s += `<text font-family="Alegreya SC" font-size="11.5" fill="#9e1b1b" letter-spacing="3"><textPath href="#${ID}-arc1" startOffset="50%" text-anchor="middle">· solve · et · coagula ·</textPath></text>`;
  s += `<path id="${ID}-arc2" d="M ${f(P(RO + 39, 160))} A ${RO + 39} ${RO + 39} 0 0 0 ${f(P(RO + 39, 20))}" fill="none"/>`;
  s += `<text font-family="Alegreya SC" font-size="11.5" fill="#2b1d12" letter-spacing="3"><textPath href="#${ID}-arc2" startOffset="50%" text-anchor="middle">· the serpent is the CI loop ·</textPath></text>`;

  return `<svg width="794" height="1123" viewBox="0 0 794 1123" aria-hidden="true">${s}</svg>`;
}

const PLANETS: [string, string][] = [
  ['♄', 'lead'], ['♃', 'tin'], ['♂', 'iron'], ['♀', 'copper'],
  ['☿', 'quicksilver'], ['☽', 'silver'], ['☉', 'gold'], ['△', 'prima materia'], ['▽', 'spiritus'],
];

export const magnumOpusTemplate: Template = {
  id: ID,
  name: 'Magnum Opus',
  formula: 'alchemy × CI/CD × Jungian individuation',
  kind: 'static',
  personal: false,
  fonts: ['UnifrakturMaguntia', 'Alegreya', 'Alegreya SC', 'Noto Sans Symbols 2'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const proofs = view.proof || [];
    const base = shortBase(view.base);
    const hyb = hybridLine(view);
    const { maxYear } = careerBounds(view);
    const chrono = [...view.jobs].reverse();

    // Partition chronological jobs across the 4 alchemical stages
    const stages: [CVView['jobs'], CVView['jobs'], CVView['jobs'], CVView['jobs']] = [[], [], [], []];
    chrono.forEach((j, i) => {
      const idx = Math.min(3, Math.floor((i * 4) / Math.max(1, chrono.length))) as 0 | 1 | 2 | 3;
      stages[idx].push(j);
    });
    const stageStr = (arr: CVView['jobs']) =>
      arr.map((j) => `${jobHeader(j)} (${j.when}): ${jobFullText(j)}.`).join(' ');
    const stageYr = (arr: CVView['jobs'], fallback: string) => {
      const first = arr[0];
      const last = arr[arr.length - 1];
      return first && last ? (arr.length === 1 ? first.when : `${first.when} … ${last.when}`) : fallback;
    };

    const qYears: [string, string, string, string] = [
      stageYr(stages[0], deriveSpan(view)),
      stageYr(stages[1], ''),
      stageYr(stages[2], ''),
      h ? h.since : stageYr(stages[3], String(maxYear)),
    ];

    // Tabula substantiarum: distribute all stack items across planetary rows
    const stackItems = allStackItems(view);
    const perRow = Math.max(1, Math.ceil(stackItems.length / PLANETS.length));
    const tableRows = PLANETS.map(([glyph, metal], i) => {
      const slice = stackItems.slice(i * perRow, (i + 1) * perRow);
      if (!slice.length) return '';
      const txt = slice
        .map((x) => (x === view.stack.primary ? `${x} (primary)` : x))
        .join(' · ');
      return `<tr><td class="g gl">${glyph}</td><td class="m">${metal}</td><td>${esc(txt)}</td></tr>`;
    })
      .filter(Boolean)
      .join('\n        ');

    // Praecepta
    const praecepta: string[] = [];
    if (h) {
      h.features.slice(0, 4).forEach((f, i) => {
        const mottos = ['Solve et coagula', 'As above, so below', 'The serpent eats its tail', 'Nothing is lost'];
        praecepta.push(`<li><i>${mottos[i]}</i> — ${esc(f)}.</li>`);
      });
      if (h.features.length > 4) {
        praecepta.push(`<li><i>Coniunctio</i> — ${esc(h.features.slice(4).join(' · '))}${h.duties.length ? '; ' + esc(h.duties.join(', ')) : ''}.</li>`);
      }
    }
    for (const p of proofs) {
      praecepta.push(`<li><i>Proof by fire</i> — ${esc(proofSummary(p))}.</li>`);
    }
    if (!praecepta.length) {
      praecepta.push(`<li><i>Solve et coagula</i> — ${esc(view.summary)}</li>`);
    }

    const css = `
#${ID}{background:#efe2c1;color:#2b1d12;font-family:'Alegreya',serif}
#${ID}:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 50%,rgba(110,70,20,.22)),radial-gradient(circle at 84% 90%,transparent 0 46px,rgba(140,90,30,.20) 48px,rgba(140,90,30,.06) 52px,transparent 54px),radial-gradient(circle at 11% 13%,transparent 0 30px,rgba(140,90,30,.16) 32px,transparent 36px);pointer-events:none}
#${ID} .fr{position:absolute;inset:18px;border:1.6px solid #9e1b1b;outline:.8px solid #2b1d12;outline-offset:-6px;pointer-events:none}
#${ID} .t{position:absolute;left:0;right:0;top:30px;text-align:center}
#${ID} .t h1{font:400 56px/1 'UnifrakturMaguntia',serif}
#${ID} .t h1 span{color:#9e1b1b}
#${ID} .t .s{font:400 15px 'Alegreya SC',serif;letter-spacing:.14em;margin-top:4px}
#${ID} .t .i{font:italic 13px 'Alegreya',serif;margin-top:3px}
#${ID} svg{position:absolute;left:0;top:0}
#${ID} .gl{font-family:'Noto Sans Symbols 2','Noto Sans Symbols','DejaVu Sans',serif;font-style:normal}
#${ID} .cn{position:absolute;width:146px;font-size:10.3px;line-height:1.3}
#${ID} .cn h3{font:700 14.5px 'Alegreya SC',serif;letter-spacing:.07em;color:#9e1b1b;margin-bottom:2px}
#${ID} .cn h3 .gl{color:#2b1d12;font-size:15px;margin-left:4px}
#${ID} .cn .y{font-style:italic;display:block;margin-bottom:2px}
#${ID} .low{position:absolute;left:44px;right:44px;top:712px;display:grid;grid-template-columns:1fr 1.08fr;gap:22px;font-size:10.9px;line-height:1.38}
#${ID} .low h3{font:700 13px 'Alegreya SC',serif;letter-spacing:.12em;color:#9e1b1b;border-bottom:1px solid #9e1b1b;margin-bottom:4px;padding-bottom:1px}
#${ID} table{border-collapse:collapse;width:100%}
#${ID} td{padding:2.5px 3px;border-bottom:1px dotted #a88c5c;vertical-align:top}
#${ID} td.g{font-size:15px;width:22px;text-align:center;color:#9e1b1b}
#${ID} td.m{font-variant:small-caps;width:74px;font-weight:700}
#${ID} ol{padding-left:18px}
#${ID} ol li{margin-bottom:2.5px}
#${ID} ol li i{color:#9e1b1b}
#${ID} .ex{position:absolute;left:56px;right:56px;bottom:28px;text-align:center;font:italic 11px/1.38 'Alegreya',serif}
`;

    const body = `
  <div class="fr"></div>
  <div class="t"><h1><span>M</span>agnum <span>O</span>pus</h1><div class="s">or, the Transmutation of Logs into Gold</div><div class="i">being the Labours of ${esc(view.name)} — ${esc(view.role)}</div></div>
  ${buildAlchemyWheel(h?.name || lastName(view.name), h ? `lapis · ${h.since}` : deriveSpan(view), qYears)}
  <div class="cn" style="left:40px;top:198px"><h3>Nigredo<span class="gl">♄</span></h3><span class="y">the black work</span>${esc(stageStr(stages[0]))}</div>
  <div class="cn" style="left:608px;top:198px;text-align:right"><h3><span class="gl" style="margin:0 4px 0 0">☽</span>Albedo</h3><span class="y">the washing</span>${esc(stageStr(stages[1]))}</div>
  <div class="cn" style="left:608px;top:492px;text-align:right"><h3><span class="gl" style="margin:0 4px 0 0">☿</span>Citrinitas</h3><span class="y">the dawning</span>${esc(stageStr(stages[2]))}</div>
  <div class="cn" style="left:40px;top:498px"><h3>Rubedo<span class="gl">☉</span></h3><span class="y">the reddening</span>${esc(stageStr(stages[3]))}${h ? ` → <b>${esc(h.name)}</b> (${esc(h.since)} →): the Stone.` : ''}</div>
  <div class="low">
    <div>
      <h3>Tabula substantiarum</h3>
      <table>
        ${tableRows}
      </table>
    </div>
    <div>
      <h3>Praecepta</h3>
      <ol>
        ${praecepta.join('\n        ')}
      </ol>
      <p style="margin-top:5px"><b style="font-variant:small-caps">Tria prima:</b> ${esc(languagesLine(view, ', ', 'paren'))}.</p>
      ${h ? `<p style="margin-top:3px"><b style="font-variant:small-caps">The Stone:</b> ${esc(h.name)} — ${esc(h.what)}${h.license ? ` · ${esc(h.license)}` : ''}${h.install ? ` · ${esc(h.install)}` : ''}.</p>` : ''}
      <p style="margin-top:3px"><b style="font-variant:small-caps">Laboratorium:</b> ${esc(view.base || '')}${hyb ? ` · hybrid ${esc(hyb)}` : ''} · ${esc(contactLine(view))}</p>
    </div>
  </div>
  <div class="ex">${esc(view.summary)} · Ex officina${base ? ` ${esc(base)}` : ''}, anno ${maxYear}</div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
