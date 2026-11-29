import type { CVView, Template } from '../types.js';
import {
  allStackItems,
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
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'tractate';

const HEB_LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];

export const tractateTemplate: Template = {
  id: ID,
  name: 'Tractate',
  formula: 'Talmud page × code review × provenance',
  kind: 'static',
  personal: false,
  fonts: ['Frank Ruhl Libre', 'Noto Rashi Hebrew'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const proofs = view.proof || [];
    const base = shortBase(view.base);
    const hyb = hybridLine(view);
    const tractateTitle = (h?.name || lastName(view.name)).toUpperCase();

    // Left margin: Ein Mishpat · Stack
    const stackItems = allStackItems(view);
    const leftMargin = stackItems
      .slice(0, 18)
      .map((item, i) => {
        const label = i === 0 && view.stack.primary === item ? `${item} (primary)` : item;
        return `<p><span class="hl">${HEB_LETTERS[i] || String(i + 1)}</span>${esc(label)}</p>`;
      })
      .join('');

    // Right margin: Masoret · Sources
    const rightItems: [string, string][] = [];
    for (const p of proofs) {
      rightItems.push(['§', [p.doc, p.section].filter(Boolean).join(', ')]);
    }
    if (h?.url) rightItems.push(['⌂', h.url]);
    if (h?.install) rightItems.push(['$', h.install]);
    if (h?.license) rightItems.push(['©', h.license]);
    if (h?.duties.length) rightItems.push(['✓', h.duties.slice(0, 3).join(' · ')]);
    const aiGroup = view.stack.groups[1];
    if (aiGroup?.items.length) rightItems.push(['◎', aiGroup.items.slice(0, 4).join(' · ')]);
    rightItems.push(['⛓', deriveSpan(view)]);
    const rightMargin = rightItems
      .map(([sym, txt]) => `<p><span class="hl">${esc(sym)}</span>${esc(txt)}</p>`)
      .join('');

    // Center: Mishnah + Gemara
    const mishnahBody = h
      ? `From when is a system called <i>verified</i>? From the hour it carries ${esc(h.features.slice(0, 4).join(', '))}. And the builders say: until every act is recorded in order (${esc(h.features.slice(4).join(', ') || h.what)}).`
      : `From when is a craft called <i>dependable</i>? From the hour its output can be inspected and reproduced: ${esc(view.summary)}`;

    const gemaraProof = proofs.length
      ? `<span class="ge">גמ׳</span> <span class="g">GEMARA.</span> Whence do we learn this? As it is written in ${proofs.map((p) => esc(proofSummary(p))).join('; ')} — authored by ${esc(view.name)}. `
      : `<span class="ge">גמ׳</span> <span class="g">GEMARA.</span> `;

    const gemaraNow = h
      ? `<span class="g">Our Rabbis taught:</span> what does ${esc(view.name)} build? ${esc(view.summary)} Since ${esc(h.since)} as ${esc(h.role)} of <b>${esc(h.name)}</b> (${esc(h.what)}${h.license ? `, ${esc(h.license)}` : ''})${h.duties.length ? '; keeping ' + esc(h.duties.join(', ')) : ''}. `
      : `<span class="g">Our Rabbis taught:</span> ${esc(view.summary)} `;

    const jobSentences = view.jobs
      .map((j, i) => {
        const lead = i === 0 ? 'And alongside or before that? ' : i === 2 ? '<span class="g">Come and hear:</span> ' : i === view.jobs.length - 1 ? '<span class="g">And at the outset:</span> ' : '';
        return `${lead}In ${esc(j.when)}, ${j.org ? `at <b>${esc(j.org)}</b>${j.place ? ` (${esc(j.place)})` : ''}, ` : j.place ? `in <b>${esc(j.place)}</b>, ` : ''}${esc(jobFullText(j))}.`;
      })
      .join(' ');

    // Rashi (Right column): glosses each feature & key technology
    const rashiNotes: string[] = [];
    if (h) {
      for (const f of h.features) {
        rashiNotes.push(`<b>${esc(f)}.</b> Component of ${esc(h.name)} (${esc(h.what)}).`);
      }
      for (const d of h.duties) {
        rashiNotes.push(`<b>${esc(d)}.</b> Maintained as part of ${esc(h.name)} stewardship since ${esc(h.since)}.`);
      }
    }
    for (const grp of view.stack.groups) {
      rashiNotes.push(`<b>${esc(grp.label)}.</b> ${esc(grp.items.join(' · '))}.`);
    }
    rashiNotes.push(`<b>Thus far the tradition.</b> ${deriveYears(view)} years on record (${esc(deriveSpan(view))}); from here on, the interview:`);

    // Tosafot (Left column): objections & resolutions tied cleanly to CV facts
    const tosafotNotes: string[] = [];
    for (const j of view.jobs) {
      tosafotNotes.push(
        `<b>${esc(j.when)} · ${esc(jobHeader(j))}.</b> ${esc(jobFullText(j))}.`,
      );
    }
    for (const p of proofs) {
      tosafotNotes.push(
        `<b>Proof in ${esc([p.doc, p.section].filter(Boolean).join(' '))}.</b> ${esc(proofSummary(p))}, so that any reader may verify the claim directly.`,
      );
    }
    if (view.languages.length) {
      tosafotNotes.push(
        `<b>Tongues.</b> ${esc(languagesLine(view, ', ', 'paren'))}.`,
      );
    }
    if (base || hyb) {
      tosafotNotes.push(
        `<b>Place.</b> ${esc(view.base || base)}${hyb ? `; hybrid across ${esc(hyb)}` : ''}.`,
      );
    }

    const css = `
#${ID}{background:#f4eedf;color:#1c1915;font-family:'Frank Ruhl Libre',serif}
#${ID}:after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,transparent 58%,rgba(120,90,40,.13));pointer-events:none}
#${ID} .hdr{position:absolute;left:72px;right:72px;top:22px;height:68px;border-bottom:1.6px solid #1c1915}
#${ID} .hdr .he{position:absolute;bottom:7px;font:700 20px 'Frank Ruhl Libre',serif;direction:rtl}
#${ID} .hdr .he.r{right:0}#${ID} .hdr .he.l{left:0}
#${ID} .hdr .mid{position:absolute;left:0;right:0;bottom:6px;text-align:center}
#${ID} .hdr .mid b{display:block;font:900 15.5px 'Frank Ruhl Libre',serif;letter-spacing:.32em}
#${ID} .hdr .mid span{display:block;font-size:10.5px;letter-spacing:.05em;margin-top:3px}
#${ID} .col{position:absolute;top:102px;height:904px;font-size:9.8px;line-height:1.36;text-align:justify;hyphens:auto;overflow:hidden}
#${ID} .L{left:72px;width:324px}#${ID} .R{left:398px;width:324px}
#${ID} .spL{float:right;width:168px;height:706px}#${ID} .spR{float:left;width:168px;height:706px}
#${ID} .cmh{display:block;text-align:center;margin-bottom:4px;line-height:1}
#${ID} .cmh .rs{font:700 17px 'Noto Rashi Hebrew','Frank Ruhl Libre',serif;display:block}
#${ID} .cmh small{font-size:7.2px;letter-spacing:.22em;text-transform:uppercase}
#${ID} .center{position:absolute;left:236px;top:102px;width:322px;height:700px;font-size:11.6px;line-height:1.44;text-align:justify;hyphens:auto;overflow:hidden}
#${ID} .orn{float:left;width:104px;height:70px;margin:3px 10px 4px 0;border:1.5px solid #1c1915;outline:1px solid #1c1915;outline-offset:3px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:repeating-linear-gradient(45deg,transparent 0 5px,rgba(28,25,21,.08) 5px 6px)}
#${ID} .orn .h{font:900 29px/1 'Frank Ruhl Libre',serif;direction:rtl}
#${ID} .orn small{font-size:7.8px;letter-spacing:.32em;margin-top:4px;font-weight:700}
#${ID} .center .g{font-weight:900;letter-spacing:.04em}
#${ID} .center .ge{font:900 14.5px 'Frank Ruhl Libre',serif;direction:rtl}
#${ID} .mg{position:absolute;top:102px;width:54px;font-size:7.3px;line-height:1.28;overflow-wrap:anywhere;word-break:break-word}
#${ID} .mg.l{left:12px;text-align:right}#${ID} .mg.r{left:728px}
#${ID} .mg h5{font:700 10.5px 'Frank Ruhl Libre',serif;direction:rtl;text-align:center;margin-bottom:4px;line-height:1.05}
#${ID} .mg h5 small{display:block;font-size:6.2px;letter-spacing:.1em;font-weight:400;direction:ltr;margin-top:2px}
#${ID} .mg p{margin-bottom:5px}
#${ID} .mg .hl{font:700 9.2px 'Frank Ruhl Libre',serif;display:block}
#${ID} .foot{position:absolute;left:72px;right:72px;top:1016px;border-top:1.6px solid #1c1915;padding-top:7px;display:grid;grid-template-columns:1.55fr 1fr;gap:18px;font-size:9.2px;line-height:1.42}
#${ID} .foot b{letter-spacing:.14em;font-size:8.2px;display:block;margin-bottom:2px}
`;

    const body = `
  <div class="hdr">
    <div class="he r">פרק ראשון</div>
    <div class="mid"><b>TRACTATE ${esc(tractateTitle)}</b><span>${esc(view.name)} · ${esc(view.role)}</span></div>
    <div class="he l">דף ב.</div>
  </div>
  <div class="mg l">
    <h5>עין משפט<small>EIN MISHPAT · STACK</small></h5>
    ${leftMargin}
  </div>
  <div class="mg r">
    <h5>מסורת הש״ס<small>MASORET · SOURCES</small></h5>
    ${rightMargin}
  </div>
  <div class="col L"><div class="spL"></div>
    <span class="cmh"><span class="rs">תוספות</span><small>Tosafot · notes &amp; context</small></span>
    ${tosafotNotes.join(' ')}
  </div>
  <div class="col R"><div class="spR"></div>
    <span class="cmh"><span class="rs">רש״י</span><small>Rashi · the words explained</small></span>
    ${rashiNotes.join(' ')}
  </div>
  <div class="center">
    <div class="orn"><span class="h">מתני׳</span><small>MISHNAH</small></div>
    ${mishnahBody}
    ${gemaraProof}${gemaraNow}${jobSentences}
  </div>
  <div class="foot">
    <div><b>HAGAHOT · GLOSSES</b>${esc(view.name)} — ${esc(view.role)} · ${esc(contactLine(view))}${view.base ? ` · ${esc(view.base)}` : ''}${hyb ? ` — hybrid ${esc(hyb)}` : ''} · ${esc(languagesLine(view))}.</div>
    <div><b>FOLIO EDITION</b>Layout after the Vilna Talmud: text in the centre, commentary around it, every claim attributed — the oldest audit trail in print. All facts come from the CV.</div>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
