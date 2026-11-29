import type { CVView, Template } from '../types.js';
import {
  contactLine,
  deriveSpan,
  esc,
  hybridLine,
  jobHeader,
  languagesLine,
  proofSummary,
  shortBase,
  stackGroupByIndex,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'metro-map';

export const metroMapTemplate: Template = {
  id: ID,
  name: 'Metro Map',
  formula: 'Transit network diagram × career trunk × skill transfer lines',
  kind: 'static',
  personal: false,
  fonts: ['Archivo Narrow'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const base = shortBase(view.base);
    const span = deriveSpan(view);
    const chrono = [...view.jobs].reverse();

    // Fixed schematic stations along the diagonal trunk (bottom-left -> top-right)
    const stationCoords: [number, number, 'right' | 'left' | 'below' | 'above'][] = [
      [70, 700, 'right'],
      [70, 622, 'right'],
      [150, 510, 'above'],
      [270, 510, 'below'],
      [350, 360, 'right'],
      [446, 220, 'below'],
      [620, 140, 'above'],
    ];

    const trunkColors = ['#8a8f98', '#f28c28', '#1e5bd8', '#e83e8c', '#1aa260'];
    const stationsSvg: string[] = [];
    const labelsSvg: string[] = [];

    const maxJobs = Math.min(chrono.length, 6);
    for (let i = 0; i < maxJobs; i++) {
      const j = chrono[i];
      const coord = stationCoords[i];
      if (!j || !coord) continue;
      const [cx, cy, pos] = coord;
      const r = i === 0 || i === maxJobs - 1 ? 10 : 9;
      stationsSvg.push(`<circle cx="${cx}" cy="${cy}" r="${r}"/>`);
      const main = jobHeader(j);
      const sub1 = `${j.when} · ${j.title}`;
      const sub2 = j.notes?.length ? j.notes.slice(0, 2).join(' · ') : '';
      let tx = cx + 16;
      let ty = cy + 4;
      let anchor = 'start';
      if (pos === 'above') {
        tx = cx - 10;
        ty = cy - 22;
        anchor = 'middle';
      } else if (pos === 'below') {
        tx = cx + 14;
        ty = cy + 20;
      }
      labelsSvg.push(
        `<text x="${tx}" y="${ty}" font-weight="700" font-size="12.5" text-anchor="${anchor}">${esc(main.slice(0, 34))}</text>`,
      );
      labelsSvg.push(
        `<text x="${tx}" y="${ty + 14}" font-size="10.5" text-anchor="${anchor}">${esc(sub1.slice(0, 46))}</text>`,
      );
      if (sub2) {
        labelsSvg.push(
          `<text x="${tx}" y="${ty + 27}" font-size="9.5" fill="#444" text-anchor="${anchor}">${esc(sub2.slice(0, 48))}</text>`,
        );
      }
    }

    // Terminus station (Highlight or latest role)
    stationsSvg.push('<circle cx="716" cy="140" r="14" stroke-width="4"/>');
    if (h) {
      labelsSvg.push(`<text x="614" y="114" font-weight="700" font-size="15">${esc(h.name.toUpperCase())}</text>`);
      labelsSvg.push(`<text x="614" y="128" font-size="10.5">${esc(h.since)} → · ${esc(h.role)}</text>`);
      labelsSvg.push(`<text x="614" y="172" font-size="10.5">${esc(h.what.slice(0, 34))}</text>`);
    } else {
      labelsSvg.push(`<text x="614" y="114" font-weight="700" font-size="14">${esc(view.name.toUpperCase())}</text>`);
      labelsSvg.push(`<text x="614" y="128" font-size="10.5">${esc(span)}</text>`);
    }

    // Proof branch callout top-right
    const p0 = (view.proof || [])[0];
    const proofSvg = p0
      ? `<text x="456" y="38" font-size="12" font-weight="700">${esc([p0.doc, p0.section].filter(Boolean).join(' '))} ↗</text>
      <text x="456" y="54" font-size="10.5">${esc(proofSummary(p0).replace(/^[^—]+—\s*/, '').slice(0, 56))}</text>
      <path d="M560 60 L640 112" stroke="#111" stroke-width="1.5" stroke-dasharray="3 3"/>`
      : '';

    // 3 Skill transfer branches from view.stack.groups
    const g0 = stackGroupByIndex(view, 0);
    const g1 = stackGroupByIndex(view, 1);
    const g2 = stackGroupByIndex(view, 2);
    const g0Items = view.stack.primary && !g0.items.includes(view.stack.primary)
      ? [view.stack.primary, ...g0.items]
      : g0.items;

    const split3 = (arr: string[]) => [
      arr.slice(0, 2).join(' · '),
      arr.slice(2, 4).join(' · '),
      arr.slice(4).join(' · '),
    ];
    const b0 = split3(g0Items);
    const b1 = split3(g2.items);
    const b2 = split3(g1.items);

    const lineLegend = chrono
      .slice(0, 5)
      .map(
        (j, i) =>
          `<span class="sw" style="background:${trunkColors[i % trunkColors.length]}"></span>${esc(jobHeader(j).slice(0, 24))} (${esc(j.when)})`,
      )
      .join('<br>');

    const terminusBox = h
      ? `<b>Terminus: ${esc(h.name)}</b><br>${esc(h.features.join(', '))}.${h.duties.length ? ' ' + esc(h.duties.join(' · ')) + '.' : ''}${h.install ? ` ${esc(h.install)}.` : ''}`
      : `<b>Summary</b><br>${esc(view.summary)}`;

    const hyb = hybridLine(view, ' · ');

    const css = `
#${ID}{background:#fff;font-family:'Archivo Narrow',sans-serif;color:#111}
#${ID} .head{position:absolute;left:0;right:0;top:0;height:90px;background:#0b1f4d;color:#fff;padding:18px 36px}
#${ID} .head h1{font:700 32px/1 'Archivo Narrow',sans-serif;letter-spacing:.01em}
#${ID} .head p{font-size:12.5px;opacity:.88;margin-top:5px}
#${ID} svg text{font-family:'Archivo Narrow',sans-serif}
#${ID} .leg{position:absolute;left:36px;bottom:24px;width:722px;border-top:3px solid #111;padding-top:9px;display:grid;grid-template-columns:1.05fr 1fr 1.1fr;gap:14px;font-size:11px;line-height:1.32}
#${ID} .leg b{font-size:12px}
#${ID} .sw{display:inline-block;width:20px;height:6px;border-radius:3px;vertical-align:middle;margin-right:6px}
`;

    const body = `
  <div class="head"><h1>${esc(view.name)} · Network Map ${esc(span)}</h1><p>${esc(view.role)}${base ? ` · ${esc(base)}` : ''} · ${esc(contactLine(view))}</p></div>
  <svg class="abs" style="left:0;top:90px" width="794" height="790">
    <g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="11">
      <path stroke="#8a8f98" d="M70 700 L70 590 L150 510"/>
      <path stroke="#f28c28" d="M150 510 L270 510 L350 430 L350 360"/>
      <path stroke="#1e5bd8" d="M350 360 L350 300 L446 220"/>
      <path stroke="#e83e8c" d="M446 220 L540 220"/>
      <path stroke="#1aa260" d="M540 220 L620 140 L716 140"/>
      <path stroke="#7b4dd8" stroke-width="7" d="M150 510 L250 610 L480 610 L560 530 L560 300 L620 240 L716 240"/>
      <path stroke="#f2c230" stroke-width="7" d="M270 510 L270 400 L180 310 L180 200 L300 80 L480 80 L540 140 L620 140"/>
      <path stroke="#20b6c9" stroke-width="7" d="M350 430 L450 430 L540 340 L700 340 L716 320"/>
    </g>
    <g fill="#fff" stroke="#111" stroke-width="3">
      ${stationsSvg.join('')}
      <circle cx="480" cy="610" r="6"/><circle cx="560" cy="430" r="6"/><circle cx="716" cy="240" r="7"/>
      <circle cx="180" cy="250" r="6"/><circle cx="380" cy="80" r="6"/>
      <circle cx="620" cy="340" r="6"/><circle cx="716" cy="320" r="7"/>
    </g>
    <g font-size="12" fill="#111">
      ${labelsSvg.join('\n      ')}
      <text x="488" y="630" font-size="10.5">${esc(b0[0])}</text>
      <text x="572" y="435" font-size="10.5">${esc(b0[1])}</text>
      <text x="646" y="260" font-size="10.5">${esc(b0[2])}</text>
      <text x="170" y="254" font-size="10.5" text-anchor="end">${esc(b1[0])}</text>
      <text x="380" y="66" font-size="10.5" text-anchor="middle">${esc([b1[1], b1[2]].filter(Boolean).join(' · '))}</text>
      <text x="614" y="362" font-size="10.5">${esc(b2[0])}</text>
      <text x="646" y="306" font-size="10.5">${esc([b2[1], b2[2]].filter(Boolean).join(' · '))}</text>
      ${proofSvg}
    </g>
  </svg>
  <div class="leg">
    <div><b>Lines</b><br>${lineLegend}</div>
    <div><b>Transfer lines</b><br><span class="sw" style="background:#7b4dd8"></span>${esc(g0.label)}<br><span class="sw" style="background:#f2c230"></span>${esc(g2.label)}<br><span class="sw" style="background:#20b6c9"></span>${esc(g1.label)}<br><br><b>Languages</b><br>${esc(languagesLine(view))}</div>
    <div>${terminusBox}${hyb ? `<br><br><b>Service area</b> ${esc(hyb)} hybrid` : ''}</div>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
