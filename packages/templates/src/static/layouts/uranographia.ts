import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  careerBounds,
  contactLine,
  esc,
  hybridLine,
  jobHeader,
  languagesLine,
  lastName,
  mulberry32,
  proofSummary,
  shortBase,
  stackGroupByIndex,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'uranographia';
const BAYER = ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ', 'ι', 'κ'];
const CONSTELLATION_NAMES = ['MACHINA', 'TURRIS', 'NAVIS', 'CATENA', 'JANUA', 'FABER'];

export const uranographiaTemplate: Template = {
  id: ID,
  name: 'Uranographia',
  formula: 'star atlas × mythology × apophenia',
  kind: 'static',
  personal: false,
  fonts: ['Cinzel', 'Cormorant Garamond'],
  slots: standardSlots(),
  render(view: CVView, opts?: { seed?: number }): string {
    const seed = opts?.seed ?? view.meta?.seed ?? 20261128;
    const rnd = mulberry32(seed);
    const h = view.highlight;
    const proofs = view.proof || [];
    const base = shortBase(view.base);
    const { maxYear } = careerBounds(view);
    const surname = lastName(view.name).toUpperCase();
    const hyb = hybridLine(view, ' · ');

    // Polar graticule
    const px = 397;
    const py = -760;
    let gratSvg = '';
    for (let r = 820; r <= 2000; r += 105) {
      gratSvg += `<circle cx="${px}" cy="${py}" r="${r}"/>`;
    }
    for (let a = 74; a <= 106; a += 4) {
      const t = (a * Math.PI) / 180;
      gratSvg += `<line x1="${px}" y1="${py}" x2="${(px + 2300 * Math.cos(t)).toFixed(1)}" y2="${(py + 2300 * Math.sin(t)).toFixed(1)}"/>`;
    }

    // Seeded star dust
    let dustSvg = '';
    for (let i = 0; i < 420; i++) {
      const x = rnd() * 794;
      const y = rnd() * 920;
      dustSvg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.3 + rnd() * 0.9).toFixed(2)}" fill="#fff" opacity="${(0.25 + rnd() * 0.6).toFixed(2)}"/>`;
    }

    // Constellations along the ecliptic for jobs (oldest -> newest)
    const anchors: [number, number][] = [
      [112, 838], [258, 760], [406, 812], [578, 800], [690, 640], [562, 560],
    ];
    const chrono = [...view.jobs].reverse().slice(0, 6);
    let linesSvg = '';
    let starsSvg = '';
    let labelsSvg = '';

    chrono.forEach((j, idx) => {
      const anchor = anchors[idx];
      if (!anchor) return;
      const [ax, ay] = anchor;
      // Small deterministic 4-star polygon around anchor
      const firstPt: [number, number] = [ax - 24, ay - 16];
      const pts: [number, number][] = [
        firstPt,
        [ax + 20, ay - 22],
        [ax + 26, ay + 18],
        [ax - 18, ay + 20],
      ];
      linesSvg += `<polyline points="${[...pts, firstPt].map((p) => p.join(',')).join(' ')}"/>`;
      pts.forEach(([sx, sy], si) => {
        starsSvg += `<circle cx="${sx}" cy="${sy}" r="${si === 0 ? 3.1 : 2.3}" fill="#fffaf0"/>`;
      });
      const noteBits = j.notes?.length ? j.notes.slice(0, 2) : [j.title];
      labelsSvg += `<text x="${ax}" y="${ay - 28}" text-anchor="middle" class="sl">${esc(j.title.slice(0, 34))}</text>`;
      if (j.notes?.length) {
        labelsSvg += `<text x="${ax}" y="${ay + 34}" text-anchor="middle" class="sub">${esc(noteBits.join(' · ').slice(0, 44))}</text>`;
      }
      labelsSvg += `<text x="${ax}" y="${ay + 49}" text-anchor="middle" class="cn" font-size="12.5">${CONSTELLATION_NAMES[idx]}</text>`;
      labelsSvg += `<text x="${ax}" y="${ay + 63}" text-anchor="middle" class="sub">${esc(j.when)} · ${esc(jobHeader(j).slice(0, 32))}</text>`;
    });

    // Central alpha constellation for highlight (or stack top 8)
    const cx = 406;
    const cy = 354;
    starsSvg += `<circle cx="${cx}" cy="${cy}" r="30" fill="url(#${ID}-alpha)"/><circle cx="${cx}" cy="${cy}" r="5.2" fill="#fffaf0"/>`;
    const arms = (h?.features?.length ? h.features : allStackItems(view)).slice(0, 8);
    arms.forEach((arm, i) => {
      const t = ((-90 + i * (360 / Math.max(1, arms.length))) * Math.PI) / 180;
      const R = i % 2 ? 116 : 130;
      const x = cx + R * Math.cos(t);
      const y = cy + R * Math.sin(t);
      const t2 = t + 0.42;
      const mx = cx + R * 0.62 * Math.cos(t2);
      const my = cy + R * 0.62 * Math.sin(t2);
      linesSvg += `<path d="M ${cx} ${cy} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}"/>`;
      starsSvg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.7" fill="#fffaf0"/>`;
      const cos = Math.cos(t);
      const anchor = cos > 0.3 ? 'start' : cos < -0.3 ? 'end' : 'middle';
      const lx = x + (cos > 0.3 ? 9 : cos < -0.3 ? -9 : 0);
      const ly = y + (Math.sin(t) > 0.5 ? 16 : Math.sin(t) < -0.5 ? -9 : 4);
      labelsSvg += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" class="sl">${esc(arm)}</text>`;
    });
    const alphaName = h ? h.name : view.name;
    labelsSvg += `<text x="${cx + 10}" y="${cy - 10}" class="sub">α ${esc(alphaName)}</text>`;
    labelsSvg += `<text x="${cx - 148}" y="${cy + 148}" text-anchor="middle" class="cn" font-size="16">${esc(alphaName.toUpperCase())}</text>`;
    if (h) {
      labelsSvg += `<text x="${cx - 148}" y="${cy + 165}" text-anchor="middle" class="sub">${esc(h.role)} · ${esc(h.since)} →${h.license ? ` · ${esc(h.license)}` : ''}</text>`;
    }

    // Proof deep-sky nebula cluster
    let ngcSvg = '';
    const p0 = proofs[0];
    if (p0) {
      for (let i = 0; i < 42; i++) {
        const a = rnd() * 6.283;
        const r = Math.pow(rnd(), 1.6) * 38;
        ngcSvg += `<circle cx="${(690 + r * Math.cos(a)).toFixed(1)}" cy="${(355 + r * Math.sin(a)).toFixed(1)}" r="${(0.5 + rnd() * 1.1).toFixed(2)}" fill="#fff" opacity="${(0.5 + rnd() * 0.5).toFixed(2)}"/>`;
      }
      ngcSvg += `<text x="774" y="420" text-anchor="end" class="cn" font-size="10.5">${esc([p0.doc, p0.section].filter(Boolean).join(' '))}</text>`;
      ngcSvg += `<text x="774" y="435" text-anchor="end" class="sub">${esc(p0.what.slice(0, 38))}</text>`;
      if (typeof p0.count === 'number' || p0.extra) {
        ngcSvg += `<text x="774" y="449" text-anchor="end" class="sub">${esc([p0.count ? `${p0.count} merged PRs` : '', p0.extra || ''].filter(Boolean).join(' '))}</text>`;
      }
    }

    // Ecliptic path through active anchors
    const startPt: [number, number] = [30, 760];
    const eclPts: [number, number][] = [startPt, ...anchors.slice(0, chrono.length)];
    let eclD = `M ${startPt[0]} ${startPt[1]}`;
    for (let i = 0; i < eclPts.length - 1; i++) {
      const pA = eclPts[Math.max(0, i - 1)] ?? startPt;
      const pB = eclPts[i] ?? startPt;
      const pC = eclPts[i + 1] ?? startPt;
      const pD = eclPts[Math.min(eclPts.length - 1, i + 2)] ?? startPt;
      const c1x = pB[0] + (pC[0] - pA[0]) / 6;
      const c1y = pB[1] + (pC[1] - pA[1]) / 6;
      const c2x = pC[0] - (pD[0] - pB[0]) / 6;
      const c2y = pC[1] - (pD[1] - pB[1]) / 6;
      eclD += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${pC[0]} ${pC[1]}`;
    }

    const g0 = stackGroupByIndex(view, 0);
    const g1 = stackGroupByIndex(view, 1);
    const g2 = stackGroupByIndex(view, 2);
    const g0Items = view.stack.primary && !g0.items.includes(view.stack.primary)
      ? [`${view.stack.primary} (primary)`, ...g0.items]
      : g0.items;
    const bayerList = (items: string[]) =>
      items.map((it, i) => `${BAYER[i % BAYER.length]} ${esc(it)}`).join(' · ');

    const css = `
#${ID}{background:radial-gradient(ellipse at 52% 42%,#183063 0%,#0e1d44 55%,#081230 100%);color:#efe6d0;font-family:'Cormorant Garamond',serif}
#${ID} svg{position:absolute;left:0;top:0}
#${ID} svg .cn{font-family:'Cinzel',serif;fill:#e3c57e;letter-spacing:.12em}
#${ID} svg .sl{font-family:'Cormorant Garamond',serif;font-style:italic;fill:#efe6d0;font-size:11.5px}
#${ID} svg .sub{font-family:'Cormorant Garamond',serif;font-style:italic;fill:#c9b98f;font-size:10.5px}
#${ID} .cart{position:absolute;left:28px;top:24px;width:356px;padding:13px 16px 11px;border:1px solid #e3c57e;outline:1px solid rgba(227,197,126,.5);outline-offset:4px;background:rgba(8,18,48,.74);text-align:center}
#${ID} .cart h1{font:700 22px/1.05 'Cinzel',serif;letter-spacing:.14em;color:#e3c57e}
#${ID} .cart p{font-size:12.5px;font-style:italic;line-height:1.25;margin-top:5px}
#${ID} .cart .c{font-style:normal;font-size:11px;color:#c9b98f;margin-top:5px}
#${ID} .note{position:absolute;right:26px;top:28px;width:210px;font-size:12.2px;line-height:1.28;font-style:italic;color:#d9ccaa;text-align:right}
#${ID} .note b{font:700 9.8px 'Cinzel',serif;letter-spacing:.2em;font-style:normal;color:#e3c57e;display:block;margin-bottom:3px}
#${ID} .cat{position:absolute;left:28px;right:28px;top:922px;bottom:20px;border:1px solid #e3c57e;background:rgba(8,18,48,.8);padding:10px 15px;display:grid;grid-template-columns:1fr 1fr 1.15fr;gap:14px;font-size:11.6px;line-height:1.28}
#${ID} .cat h3{font:700 10.5px 'Cinzel',serif;letter-spacing:.16em;color:#e3c57e;margin-bottom:4px}
#${ID} .cat .full{grid-column:1/-1;border-top:1px solid rgba(227,197,126,.4);padding-top:5px;font-size:12px;display:flex;justify-content:space-between}
`;

    const body = `
<svg width="794" height="1123" viewBox="0 0 794 1123">
  <defs>
    <filter id="${ID}-blur"><feGaussianBlur stdDeviation="28"/></filter>
    <filter id="${ID}-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <radialGradient id="${ID}-neb"><stop offset="0" stop-color="#f3e3b6" stop-opacity=".55"/><stop offset=".5" stop-color="#b9a6e6" stop-opacity=".18"/><stop offset="1" stop-color="#b9a6e6" stop-opacity="0"/></radialGradient>
    <radialGradient id="${ID}-alpha"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#fff6d6"/><stop offset=".6" stop-color="#e3c57e" stop-opacity=".35"/><stop offset="1" stop-color="#e3c57e" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="430" cy="560" rx="560" ry="115" transform="rotate(-38 430 560)" fill="#dfe6ff" opacity=".09" filter="url(#${ID}-blur)"/>
  <g fill="none" stroke="#e3c57e" stroke-opacity=".17" stroke-width=".7">${gratSvg}</g>
  <g>${dustSvg}</g>
  <path d="${eclD}" fill="none" stroke="#e3c57e" stroke-opacity=".75" stroke-width="1.1" stroke-dasharray="7 5"/>
  <text x="40" y="752" class="cn" font-size="9" opacity=".8">ECLIPTICA · THE PATH OF THE YEARS</text>
  <g fill="none" stroke="#e3c57e" stroke-opacity=".8" stroke-width="1.1">${linesSvg}</g>
  <g filter="url(#${ID}-glow)">${starsSvg}</g>
  <g>${labelsSvg}</g>
  ${p0 ? `<circle cx="690" cy="355" r="50" fill="url(#${ID}-neb)"/><g>${ngcSvg}</g>` : ''}
</svg>
  <div class="cart">
    <h1>URANOGRAPHIA<br>${esc(surname)}IANA</h1>
    <p>A chart of the heavens of ${esc(view.name)}, ${esc(view.role)}</p>
    <p class="c">${base ? `Observatory ${esc(base)} · ` : ''}${esc(contactLine(view))}<br>Epoch J${maxYear}${hyb ? ` · hybrid sightings: ${esc(hyb)}` : ''}</p>
  </div>
  <div class="note"><b>On apophenia</b>Every star on this chart is a fact; the lines are interpretation. ${esc(view.summary)}</div>
  <div class="cat">
    <div><h3>${esc(g1.label)}</h3>${bayerList(g1.items)}</div>
    <div><h3>${esc(g0.label)}</h3>${bayerList(g0Items)}</div>
    <div><h3>${esc(g2.label)}</h3>${bayerList(g2.items)}</div>
    <div class="full"><span>Visible in ${view.languages.length} tongues: ${esc(languagesLine(view, ' · ', 'paren'))}</span><span><i>Stars catalogued by Bayer letter: α brightest</i></span></div>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
