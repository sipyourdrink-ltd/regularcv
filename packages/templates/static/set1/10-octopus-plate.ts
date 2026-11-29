import type { CVView, Template } from '../types.ts';
import {
  allStackItems,
  contactLine,
  deriveYears,
  esc,
  hybridLine,
  jobFullText,
  jobHeader,
  languagesLine,
  lastName,
  proofSummary,
  roman,
  shortBase,
  standardSlots,
  wrapFragment,
} from '../helpers.ts';

const ID = 'octopus-plate';

export const octopusPlateTemplate: Template = {
  id: ID,
  name: 'Octopus Plate',
  formula: '19th-century zoological engraving × anatomical plate × natural history',
  kind: 'static',
  personal: false,
  fonts: ['IM Fell English'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const base = shortBase(view.base);
    const yrs = deriveYears(view);
    const plateNum = roman(yrs);
    const surnameClean = lastName(view.name).replace(/[^A-Za-z]/g, '').toUpperCase() || 'SPECIMEN';

    // 8 arms from highlight features, padded from stack if fewer than 8
    const pool = [...(h?.features || []), ...allStackItems(view)];
    const arms: string[] = [];
    for (let i = 0; i < 8; i++) arms.push(pool[i] || view.role);

    // Pure SVG tentacles + suckers (rendered deterministically without inline JS)
    const cx = 397;
    const cy = 440;
    const ends: [number, number][] = [
      [205, 320], [205, 450], [205, 585], [300, 730],
      [495, 730], [590, 585], [590, 450], [590, 320],
    ];
    let armsSvg = '';
    ends.forEach(([x, y], i) => {
      const mx = (cx + x) / 2 + (i < 4 ? -40 : 40) * Math.sin(i);
      const my = (cy + y) / 2 + 60;
      const c1x = cx + (x - cx) * 0.2;
      const c1y = cy + 90;
      const sx = cx + (i - 3.5) * 12;
      const sy = cy + 20;
      armsSvg += `<path d="M${sx.toFixed(1)} ${sy} C ${c1x.toFixed(1)} ${c1y}, ${mx.toFixed(1)} ${my.toFixed(1)}, ${x} ${y}" stroke-width="${11 - (i % 2)}" stroke="#2a1d10"/>`;
      armsSvg += `<path d="M${sx.toFixed(1)} ${sy} C ${c1x.toFixed(1)} ${c1y}, ${mx.toFixed(1)} ${my.toFixed(1)}, ${x} ${y}" stroke-width="${8 - (i % 2)}" stroke="#e6d6b0"/>`;
      for (let k = 1; k < 9; k++) {
        const t = k / 9;
        const u = 1 - t;
        const px = u * u * u * sx + 3 * u * u * t * c1x + 3 * u * t * t * mx + t * t * t * x;
        const py = u * u * u * sy + 3 * u * u * t * c1y + 3 * u * t * t * my + t * t * t * y;
        armsSvg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(2.4 - t * 1.4).toFixed(2)}" fill="#efe4c8" stroke="#2a1d10" stroke-width=".8"/>`;
      }
    });

    const labelPos = [
      'left:48px;top:296px',
      'left:48px;top:426px',
      'left:48px;top:556px',
      'left:164px;top:710px',
      'left:486px;top:710px;text-align:right',
      'right:48px;top:556px;text-align:right',
      'right:48px;top:426px;text-align:right',
      'right:48px;top:296px;text-align:right',
    ];
    const armLabels = arms
      .map(
        (txt, i) =>
          `<div class="lab" style="${labelPos[i]}"><b>${roman(i + 1)}.</b> ${esc(txt)}</div>`,
      )
      .join('\n  ');

    const hyb = hybridLine(view, ', ');
    const lifeHistory = [...view.jobs]
      .reverse()
      .map((j) => `${j.when}, ${jobHeader(j)}: ${jobFullText(j)}`)
      .join('; ');
    const proofs = view.proof || [];
    const secretions = proofs.length
      ? proofs.map((p) => proofSummary(p)).join('; ')
      : h
        ? `${h.name} (${h.license || 'open source'})`
        : view.role;

    const css = `
#${ID}{background:#efe4c8;font-family:'IM Fell English',serif;color:#2a1d10}
#${ID}:before{content:"";position:absolute;inset:18px;border:1.5px solid #2a1d10;outline:1px solid #2a1d10;outline-offset:-6px;pointer-events:none}
#${ID} .t{position:absolute;left:0;right:0;text-align:center}
#${ID} h1{font:400 32px 'IM Fell English',serif;letter-spacing:.04em}
#${ID} .lab{position:absolute;font-size:12px;line-height:1.25;width:154px}
#${ID} .lab b{font-size:13.5px;font-weight:400;font-style:italic}
#${ID} .desc{position:absolute;left:48px;right:48px;top:796px;columns:2;column-gap:26px;font-size:11.2px;line-height:1.38;text-align:justify}
#${ID} .desc p{margin-bottom:5px}
#${ID} .sc{font-variant:small-caps;letter-spacing:.05em}
`;

    const body = `
  <div class="t" style="top:38px"><div style="font-size:12.5px;letter-spacing:.28em">PLATE ${esc(plateNum)}.</div><h1>OCTOPUS GUBERNATOR ${esc(surnameClean)}II</h1><div style="font-style:italic;font-size:13.5px">${esc(view.name)}${base ? `, ${esc(base)} specimen` : ''} — <span class="sc">${esc(view.role)}</span></div></div>
  <svg class="abs" style="left:0;top:0" width="794" height="1123" aria-hidden="true">
    <defs><pattern id="${ID}-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V4" stroke="#2a1d10" stroke-width=".9"/></pattern></defs>
    <g stroke="#2a1d10" fill="none" stroke-width="2.2" stroke-linecap="round">${armsSvg}</g>
    <ellipse cx="397" cy="360" rx="92" ry="120" fill="#e6d6b0" stroke="#2a1d10" stroke-width="2.5"/>
    <ellipse cx="397" cy="360" rx="92" ry="120" fill="url(#${ID}-hatch)" opacity=".35"/>
    <path d="M330 300 q67 -70 134 0" stroke="#2a1d10" fill="none" stroke-width="1.2"/>
    <ellipse cx="365" cy="430" rx="14" ry="10" fill="#fff" stroke="#2a1d10" stroke-width="2"/><circle cx="367" cy="431" r="5" fill="#2a1d10"/>
    <ellipse cx="429" cy="430" rx="14" ry="10" fill="#fff" stroke="#2a1d10" stroke-width="2"/><circle cx="427" cy="431" r="5" fill="#2a1d10"/>
    <text x="397" y="360" text-anchor="middle" font-family="IM Fell English" font-style="italic" font-size="13" fill="#2a1d10">cerebrum</text>
    <text x="397" y="376" text-anchor="middle" font-family="IM Fell English" font-size="11" fill="#2a1d10">${esc(h ? `(${h.name})` : '(central node)')}</text>
  </svg>
  ${armLabels}
  <div class="desc">
    <p><span class="sc">Habitat.</span> ${esc(view.base || 'Distributed')}${hyb ? `; forages hybrid across ${esc(hyb)}` : ''}. Correspondence: ${esc(contactLine(view))}.</p>
    <p><span class="sc">Description.</span> ${esc(view.summary)}${h ? ` Since ${esc(h.since)} it maintains <i>${esc(h.name)}</i> (${esc(h.what)}${h.license ? `, ${esc(h.license)}` : ''})${h.duties.length ? ', with ' + esc(h.duties.join(', ')) : ''}.` : ''}</p>
    <p><span class="sc">Life history.</span> ${esc(lifeHistory)}.</p>
    <p><span class="sc">Notable records.</span> ${esc(secretions)}.</p>
    <p><span class="sc">Diet.</span> ${esc(allStackItems(view).join(', '))}. <span class="sc">Calls.</span> ${esc(languagesLine(view, ', ', 'paren'))}.</p>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
