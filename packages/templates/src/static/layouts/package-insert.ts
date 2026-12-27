import type { CVView, Template } from '../types.js';
import {
  careerBounds,
  contactLine,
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

const ID = 'package-insert';

export const packageInsertTemplate: Template = {
  id: ID,
  name: 'Package Insert',
  formula: 'Pharmaceutical patient leaflet × clinical history × side effects',
  kind: 'static',
  personal: false,
  fonts: ['Inter'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const base = shortBase(view.base);
    const yrs = deriveYears(view);
    const { maxYear } = careerBounds(view);
    const brand = lastName(view.name);
    const proofs = view.proof || [];
    const hyb = hybridLine(view, ', ');

    const historyRows: string[] = [];
    if (h) {
      historyRows.push(
        `<tr><td style="width:62px">${esc(h.since)}→</td><td><b>${esc(h.name)}</b> — ${esc(h.role)}${h.license ? ` (${esc(h.license)})` : ''}. ${esc(h.what)}: ${esc(h.features.join(', '))}.${h.duties.length ? ' ' + esc(h.duties.join(', ')) + '.' : ''}</td></tr>`,
      );
    }
    for (const j of view.jobs) {
      historyRows.push(
        `<tr><td>${esc(j.when)}</td><td>${j.org ? `<b>${esc(j.org)}</b>${j.place ? ` (${esc(j.place)})` : ''} — ` : j.place ? `<b>${esc(j.place)}</b> — ` : ''}${esc(jobFullText(j))}.</td></tr>`,
      );
    }

    const trialsHtml = proofs.length
      ? `<div class="box"><b>Clinical trials.</b> ${proofs.map((p) => esc(proofSummary(p))).join(' ')}</div>`
      : '';

    const g0 = stackGroupByIndex(view, 0);
    const g1 = stackGroupByIndex(view, 1);
    const g2 = stackGroupByIndex(view, 2);
    const activeSub = g1.items.length ? g1.items : g0.items;
    const excipients = [
      ...(view.stack.primary ? [`${view.stack.primary} (primary)`] : []),
      ...g0.items.filter((x) => x !== view.stack.primary),
      ...g2.items,
    ];

    const css = `
#${ID}{background:#fff;font-family:Inter,Arial,sans-serif;color:#1a1a1a;font-size:9.3px;line-height:1.36}
#${ID}:before{content:"";position:absolute;left:0;right:0;top:374px;height:1px;background:linear-gradient(90deg,transparent,rgba(0,0,0,.12) 10%,rgba(0,0,0,.12) 90%,transparent);box-shadow:0 374px 0 rgba(0,0,0,.1)}
#${ID} .wrap{padding:26px 32px;column-count:3;column-gap:18px;column-rule:1px solid #ddd;height:1123px}
#${ID} h1{font:800 21px/1.05 Inter,sans-serif;color:#0a4fa3;letter-spacing:-.01em}
#${ID} h2{font:800 10.2px Inter,sans-serif;color:#0a4fa3;margin:8px 0 3px;break-after:avoid}
#${ID} p{margin-bottom:4px}
#${ID} ul{padding-left:12px;margin-bottom:4px}
#${ID} .box{border:1.5px solid #1a1a1a;padding:6px 8px;margin:6px 0;break-inside:avoid}
#${ID} .warn{background:#0a4fa3;color:#fff;padding:6px 8px;font-weight:600;margin:6px 0;break-inside:avoid}
#${ID} table{width:100%;border-collapse:collapse;margin:4px 0;break-inside:avoid}
#${ID} td{border-bottom:1px solid #ccc;padding:2px 0;vertical-align:top}
`;

    const body = `
  <div class="wrap">
    <div style="font-size:8.2px;letter-spacing:.08em;color:#666">PACKAGE LEAFLET: INFORMATION FOR THE HIRING MANAGER</div>
    <h1>${esc(brand.toUpperCase())}®</h1>
    <div style="font-weight:700;font-size:10.5px;margin:3px 0 6px">${esc(view.role)}<br><span style="font-weight:400">sustained-release · ${hyb ? 'for hybrid use' : 'ready for deployment'}</span></div>
    <div class="warn">Read all of this leaflet carefully before you start interviewing. Keep this leaflet — you may need to read it again at offer stage.</div>
    <h2>What is in this leaflet</h2>
    <p>1. What ${esc(brand)} is and what it is used for<br>2. Before you hire ${esc(brand)}<br>3. How to use ${esc(brand)}<br>4. Possible side effects<br>5. Composition<br>6. Contents of the pack and further information</p>
    <h2>1. What ${esc(brand)} is and what it is used for</h2>
    <p>${esc(view.summary)}</p>
    ${h ? `<p>Indicated for teams seeking ${esc(h.what)}${h.url ? ` (${esc(h.url)})` : ''}.</p>` : ''}
    <h2>2. Before you hire ${esc(brand)}</h2>
    <p><b>Clinical history:</b></p>
    <table>
      ${historyRows.join('\n      ')}
    </table>
    ${trialsHtml}
    <h2>3. How to use ${esc(brand)}</h2>
    <p><b>Recommended dose:</b> 1 candidate per team, daily.${hyb ? ` Hybrid administration: ${esc(hyb)}.` : ''}${base ? ` Stored in ${esc(base)}.` : ''}</p>
    <p>Can be taken in ${esc(languagesLine(view, ', ', 'paren'))}.</p>
    <p><b>If you take more ${esc(brand)} than you should:</b> expect more verification and documentation than you planned for. This is harmless.</p>
    <p><b>If you forget to hire ${esc(brand)}:</b> do not take a double dose of unverified workarounds to make up for it.</p>
    <h2>4. Possible side effects</h2>
    <p>Like all candidates, ${esc(brand)} can cause side effects, although not everybody gets them.</p>
    <p><b>Observed effects</b> (satirical leaflet copy):</p>
    <ul><li>runs become reproducible and verifiable</li><li>integration paths grow quieter and better logged</li><li>persistent questions about “can we replay this?”</li></ul>
    ${view.contact.email ? `<p>Reporting of side effects: ${esc(view.contact.email)}</p>` : ''}
    <h2>5. Composition</h2>
    <p><b>Active substances (${esc(g1.label || g0.label)}):</b> ${esc(activeSub.join(', '))}.</p>
    <p><b>Excipients:</b> ${esc(excipients.join(', '))}.</p>
    <p>Contains no hype and no unverifiable claims.</p>
    <h2>6. Contents of the pack</h2>
    <p>1 candidate, ${yrs} years' track record${h?.install ? ` (${esc(h.install)})` : ''}.</p>
    <div class="box"><b>Marketing authorisation holder</b><br>${esc(view.name)}${view.base ? ` · ${esc(view.base)}` : ''}<br>${esc(contactLine(view))}</div>
    <p style="color:#666;font-size:8px">Revised ${maxYear}. Satirical format; all career facts are real.</p>
    <svg width="100%" height="66" viewBox="0 0 220 66" aria-hidden="true"><text x="0" y="10" font-size="7" font-family="Inter" font-weight="700">Fig. 1 — System reliability after onboarding</text><path d="M10 58 H215 M10 58 V14" stroke="#1a1a1a" stroke-width=".8"/><path d="M10 56 C 40 54, 55 28, 80 22 S 140 16, 215 15" stroke="#0a4fa3" stroke-width="1.6" fill="none"/><text x="180" y="65" font-size="6" font-family="Inter">weeks</text></svg>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
