import type { CVView, Template } from '../types.ts';
import {
  careerBounds,
  contactLine,
  esc,
  hybridLine,
  jobFullText,
  jobHeader,
  languagesLine,
  lastName,
  proofSummary,
  shortBase,
  stackGroupByIndex,
  standardSlots,
  wrapFragment,
} from '../helpers.ts';

const ID = 'strata';

const ROCK_NAMES = ['Sandstone', 'Shale', 'Limestone', 'Conglomerate', 'Siltstone', 'Basement Complex'];

export const strataTemplate: Template = {
  id: ID,
  name: 'Strata',
  formula: 'Geological stratigraphic column × lithology patterns × unconformities',
  kind: 'static',
  personal: false,
  fonts: ['Libre Baskerville', 'IBM Plex Mono'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const base = shortBase(view.base);
    const { maxYear } = careerBounds(view);
    const proofs = view.proof || [];
    const subParts = [
      'STRATIGRAPHIC COLUMN',
      base ? `${base.toUpperCase()} OUTCROP` : '',
      `SURVEYED ${maxYear}`,
      view.contact.email || '',
      view.contact.web || '',
    ].filter(Boolean);

    const rows: string[] = [];
    if (h) {
      const fos = proofs.length
        ? `<br><span class="fos">FOSSILS: ${proofs.map((p) => esc(proofSummary(p))).join(' · ')}</span>`
        : '';
      rows.push(
        `<div class="row" style="border-top:2px solid #2b2218;min-height:170px"><div class="age">${esc(h.since)} →<br>HOLOCENE</div><div class="lith"><svg><rect width="120" height="400" fill="url(#${ID}-p1)"/></svg></div><div class="desc"><b>${esc(h.name)} Member</b> <i>(topsoil, actively forming)</i><br>${esc(view.role)}. ${esc(h.role)} of ${esc(h.what)}${h.license ? ` (${esc(h.license)})` : ''}: ${esc(h.features.join(', '))}.${h.duties.length ? ' ' + esc(h.duties.join(', ')) + '.' : ''}${fos}</div></div>`,
      );
    }

    const patternCycle = ['p2', 'p4', 'p3', 'p5', 'p3', 'p6'];
    view.jobs.forEach((j, idx) => {
      const pat = idx === view.jobs.length - 1 ? 'p6' : patternCycle[idx % patternCycle.length];
      const rock = ROCK_NAMES[Math.min(idx, ROCK_NAMES.length - 1)];
      const label = j.org ? `${j.org} ${rock}` : `${j.place || 'Bedrock'} ${rock}`;
      const isFirst = !h && idx === 0;
      const isLast = idx === view.jobs.length - 1;
      const ageExtra = isLast ? '<br>BEDROCK' : '';
      const minH = view.jobs.length <= 4 ? 132 : 98;
      const topRule = isFirst ? 'border-top:2px solid #2b2218;' : '';
      const unconf =
        j.org === null && j.place && idx > 0
          ? `<br><span class="fos">UNCONFORMITY ${esc(j.when)}: RELOCATION TO ${esc(j.place.toUpperCase())}</span>`
          : '';
      rows.push(
        `<div class="row" style="${topRule}min-height:${minH}px"><div class="age">${esc(j.when)}${ageExtra}</div><div class="lith"><svg><rect width="120" height="240" fill="url(#${ID}-${pat})"/></svg></div><div class="desc"><b>${esc(label)}</b> — ${esc(jobFullText(j))}${j.org && j.place ? ` (${esc(j.place)})` : ''}.${unconf}</div></div>`,
      );
    });

    const g0 = stackGroupByIndex(view, 0);
    const g1 = stackGroupByIndex(view, 1);
    const g2 = stackGroupByIndex(view, 2);
    const g0Items = view.stack.primary && !g0.items.includes(view.stack.primary)
      ? [`${view.stack.primary} (primary)`, ...g0.items]
      : g0.items;
    const hyb = hybridLine(view);
    const fieldNotes = [
      languagesLine(view),
      hyb ? `Accessible ${hyb} (hybrid)` : '',
      contactLine(view),
    ].filter(Boolean);

    const css = `
#${ID}{background:#f4efe4;font-family:'Libre Baskerville',serif;color:#2b2218}
#${ID} h1{font:700 29px 'Libre Baskerville',serif;padding:28px 40px 0}
#${ID} .sub{padding:4px 40px 0;font:400 10.5px 'IBM Plex Mono',monospace;letter-spacing:.07em;color:#6b5a44}
#${ID} .sum{padding:6px 40px 0;font:italic 400 11.5px/1.38 'Libre Baskerville',serif;color:#4a3b2a}
#${ID} .col{position:absolute;left:40px;top:128px;width:714px}
#${ID} .row{display:grid;grid-template-columns:76px 116px 1fr;border-bottom:1px solid #2b2218;min-height:0}
#${ID} .age{font:600 9.5px 'IBM Plex Mono',monospace;padding:8px 6px;border-right:1px solid #2b2218}
#${ID} .lith{border-right:1px solid #2b2218;position:relative;overflow:hidden}
#${ID} .lith svg{position:absolute;inset:0;width:100%;height:100%}
#${ID} .desc{padding:9px 13px;font-size:11.2px;line-height:1.42;align-self:center}
#${ID} .desc b{font-size:12.2px}
#${ID} .desc i{color:#7a5a32}
#${ID} .fos{font:600 9.2px 'IBM Plex Mono',monospace;color:#8b3a1a;letter-spacing:.04em}
`;

    const body = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <pattern id="${ID}-p1" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#cde3b0"/><path d="M0 8 q2-4 4 0 q2-4 4 0" stroke="#5c7a2a" fill="none"/></pattern>
    <pattern id="${ID}-p2" width="12" height="8" patternUnits="userSpaceOnUse"><rect width="12" height="8" fill="#e9c98f"/><circle cx="3" cy="3" r="1.1" fill="#8a6a35"/><circle cx="9" cy="6" r="1" fill="#8a6a35"/></pattern>
    <pattern id="${ID}-p3" width="20" height="10" patternUnits="userSpaceOnUse"><rect width="20" height="10" fill="#c9b79a"/><path d="M0 0H20M0 10H20M10 0V5M0 5H20M5 5V10M15 5V10" stroke="#6b5a44" stroke-width=".8"/></pattern>
    <pattern id="${ID}-p4" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#b4a1c6"/><path d="M0 10L10 0" stroke="#55406e" stroke-width=".8"/></pattern>
    <pattern id="${ID}-p5" width="14" height="8" patternUnits="userSpaceOnUse"><rect width="14" height="8" fill="#9e9a92"/><path d="M0 4h6M8 4h6" stroke="#3b3833" stroke-width="1"/></pattern>
    <pattern id="${ID}-p6" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#6e655a"/><path d="M2 10l4-8 4 8z" fill="none" stroke="#2b2218" stroke-width=".8"/></pattern>
  </defs></svg>
  <h1>Formation ${esc(lastName(view.name))} <span style="font-size:15px;font-weight:400;color:#6b5a44">· ${esc(view.name)}</span></h1>
  <div class="sub">${esc(subParts.join(' · '))}</div>
  <div class="sum">${esc(view.summary)}</div>
  <div class="col">
    ${rows.join('\n    ')}
  </div>
  <div class="abs" style="left:40px;bottom:24px;width:714px;border-top:2px solid #2b2218;padding-top:9px;display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:16px;font-size:10.4px;line-height:1.4">
    <div><b>Mineral composition (${esc(g0.label)})</b><br>${esc(g0Items.join(', '))}</div>
    <div><b>Intrusions</b><br>${esc(g1.items.join(', '))}${g2.items.length ? ' · ' + esc(g2.items.join(', ')) : ''}</div>
    <div><b>Field notes</b><br>${esc(fieldNotes.join('. '))}</div>
  </div>
  <svg class="abs" style="left:150px;top:128px" width="40" height="790" aria-hidden="true"><path d="M28 0 L14 120 L30 260 L10 420 L26 560 L12 700 L22 790" stroke="#8b3a1a" stroke-width="2" fill="none" stroke-dasharray="6 4"/></svg>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
