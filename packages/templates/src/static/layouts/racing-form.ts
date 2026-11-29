import type { CVView, Template } from '../types.js';
import {
  careerBounds,
  contactLine,
  deriveSpan,
  deriveYears,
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
} from '../helpers.js';

const ID = 'racing-form';

export const racingFormTemplate: Template = {
  id: ID,
  name: 'Racing Form',
  formula: "Turf gazette × past performances table × trainer's notes",
  kind: 'static',
  personal: false,
  fonts: ['Old Standard TT', 'Playfair Display'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const base = shortBase(view.base);
    const { minYear, maxYear } = careerBounds(view);
    const yrs = deriveYears(view);
    const proofs = view.proof || [];
    const hyb = hybridLine(view);
    const firstChar = esc(view.name.charAt(0).toUpperCase());
    const restName = esc(view.name.slice(1).toUpperCase());

    const perfRows: string[] = [];
    if (h) {
      perfRows.push(
        `<tr><td>${esc(h.since)}→</td><td>${esc(h.name)}</td><td>${esc(h.role)}. ${esc(h.features.join(', '))}</td><td>1st</td></tr>`,
      );
    }
    for (const p of proofs) {
      perfRows.push(
        `<tr><td>${maxYear}</td><td>${esc([p.doc, p.section].filter(Boolean).join(' '))}</td><td>${esc(proofSummary(p).replace(/^[^—]+—\s*/, ''))}</td><td>1st</td></tr>`,
      );
    }
    view.jobs.forEach((j, i) => {
      const fin = i === 0 ? '1st' : i < 3 ? 'Plc' : 'Fin';
      perfRows.push(
        `<tr><td>${esc(j.when)}</td><td>${esc(jobHeader(j))}</td><td>${esc(jobFullText(j))}</td><td>${fin}</td></tr>`,
      );
    });

    const g0 = stackGroupByIndex(view, 0);
    const g1 = stackGroupByIndex(view, 1);
    const g2 = stackGroupByIndex(view, 2);
    const g0Items = view.stack.primary && !g0.items.includes(view.stack.primary)
      ? [`${view.stack.primary} (primary)`, ...g0.items]
      : g0.items;
    const equip = [...g1.items, ...g2.items];

    const stableLines = [
      view.name,
      view.contact.email || '',
      [base, hyb ? `runs ${hyb} (hybrid)` : ''].filter(Boolean).join(' · '),
      [view.contact.web, ...view.contact.links.map((l) => l.label)].filter(Boolean).join(' · '),
      h?.install || '',
    ].filter(Boolean);

    const css = `
#${ID}{background:#f1ebdd;font-family:'Old Standard TT',serif;color:#16130f}
#${ID} .mast{text-align:center;border-bottom:4px double #16130f;padding:20px 34px 8px;margin:0 30px}
#${ID} .mast h1{font:900 50px/1 'Playfair Display',serif;letter-spacing:-.01em}
#${ID} .mast .meta{display:flex;justify-content:space-between;font-size:10px;border-top:1px solid #16130f;margin-top:8px;padding-top:4px;text-transform:uppercase;letter-spacing:.07em}
#${ID} .cols{display:grid;grid-template-columns:1fr 1.15fr 1fr;gap:0;margin:12px 30px 0}
#${ID} .cols>div{padding:0 11px;border-right:1px solid #16130f;font-size:11px;line-height:1.4;text-align:justify;hyphens:auto}
#${ID} .cols>div:last-child{border-right:none}
#${ID} h2{font:900 18.5px/1.05 'Playfair Display',serif;margin:5px 0 6px;text-align:left}
#${ID} h3{font:700 10.5px 'Old Standard TT',serif;text-transform:uppercase;letter-spacing:.12em;border-bottom:1px solid #16130f;margin:9px 0 5px}
#${ID} table{width:100%;border-collapse:collapse;font-size:9.6px}
#${ID} td,#${ID} th{border-bottom:1px dotted #16130f;padding:3px 2px;text-align:left;vertical-align:top}
#${ID} .odds{font:900 36px 'Playfair Display',serif;text-align:center;border:2px solid #16130f;margin:4px 0 6px;padding:4px}
#${ID} .drop{float:left;font:900 42px/0.8 'Playfair Display',serif;margin:4px 6px 0 0}
`;

    const body = `
  <div class="mast">
    <div style="font-size:10.5px;letter-spacing:.28em">ESTABLISHED ${minYear}${base ? ` · ${esc(base.toUpperCase())} EDITION` : ''}</div>
    <h1>The Daily Algorithm</h1>
    <div style="font:italic 700 14.5px 'Playfair Display',serif">Racing Form &amp; Past Performances</div>
    <div class="meta"><span>${esc(deriveSpan(view))}</span><span>Race 1 · ${esc(view.role)}</span><span>${esc(view.contact.web || contactLine(view))}</span></div>
  </div>
  <div class="cols">
    <div>
      <h2>${esc(lastName(view.name).toUpperCase())} Tipped as Field Favourite</h2>
      <p><span class="drop">${firstChar}</span>${restName}, with ${yrs} years on the circuit (${esc(deriveSpan(view))}), enters in peak form${h ? ` as ${esc(h.role)} of ${esc(h.name)} since ${esc(h.since)}` : ''}. Trackside observers note the focus: ${esc(view.summary)}</p>
      ${h ? `<p style="margin-top:6px">“Built for repeatable runs,” stable notes read, pointing to ${esc(h.what)}${h.license ? ` (${esc(h.license)})` : ''}${h.duties.length ? ' and ' + esc(h.duties.join(', ')) : ''}.</p>` : ''}
      <h3>Contact the Stable</h3>
      <p>${stableLines.map(esc).join('<br>')}</p>
    </div>
    <div>
      <div class="odds">5 / 2 FAV</div>
      <h3>Past Performances</h3>
      <table>
        <tr><th>Yr</th><th>Track</th><th>Distance / notes</th><th>Fin</th></tr>
        ${perfRows.join('\n        ')}
      </table>
      <h3>Weight Carried (${esc(g0.label)})</h3>
      <p style="font-size:10px">${esc(g0Items.join(' · '))}</p>
    </div>
    <div>
      <h3>Trainer's Notes</h3>
      <p>Prefers a verifiable track.${h ? ` ${esc(h.name)} carries ${esc(h.features.slice(0, 4).join(', '))}.` : ''} Every claim matches the official race card.</p>
      <h3>Equipment</h3>
      <p>${esc(equip.join(' · '))}</p>
      <h3>Going</h3>
      <p>Comfortable in ${esc(languagesLine(view, ', ', 'paren'))} conditions.</p>
      <h3>Verdict</h3>
      <p style="font:italic 700 13.5px/1.3 'Playfair Display',serif">Back each-way. Few in the field show the complete record of every stride.</p>
      <p style="font-size:8.5px;margin-top:10px;font-style:italic">Satirical layout. Odds are not financial advice; the CV facts are real.</p>
    </div>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
