import type { CVView, Template } from '../types.js';
import {
  contactLine,
  deriveSpan,
  esc,
  firstName,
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

const ID = 'winter-over';

export const winterOverTemplate: Template = {
  id: ID,
  name: 'Winter-Over',
  formula: 'Antarctic expedition manifest × cargo crates × stencil stamps',
  kind: 'static',
  personal: false,
  fonts: ['IBM Plex Mono', 'Black Ops One'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const base = shortBase(view.base);
    const proofs = view.proof || [];
    const crates: string[] = [];
    let crateNum = 1;

    if (h) {
      crates.push(
        `<div class="crate" style="grid-column:span 2"><span class="w">CRATE 0${crateNum++} · PRIORITY ★</span><h3>${esc(h.name.toUpperCase())} · ${esc(h.role.toUpperCase())} · ${esc(h.since.toUpperCase())} →</h3><p>${esc(h.what)}${h.license ? ` (${esc(h.license)})` : ''}. Contents: ${esc(h.features.join(', '))}.${h.duties.length ? ' Sealed with ' + esc(h.duties.join(', ')) + '.' : ''}${h.install ? ' ' + esc(h.install) + '.' : ''}</p></div>`,
      );
    }

    for (const p of proofs) {
      crates.push(
        `<div class="crate"><span class="w">CRATE 0${crateNum++}</span><h3>${esc([p.doc, p.section].filter(Boolean).join(' ').toUpperCase())}</h3><p>${esc(proofSummary(p).replace(/^[^—]+—\s*/, ''))}</p></div>`,
      );
    }

    for (const j of view.jobs) {
      const nStr = String(crateNum++).padStart(2, '0');
      crates.push(
        `<div class="crate"><span class="w">CRATE ${nStr}</span><h3>${esc(jobHeader(j).toUpperCase())} · ${esc(j.when.toUpperCase())}</h3><p>${esc(jobFullText(j))}</p></div>`,
      );
    }

    const hyb = hybridLine(view);
    const commsParts = [
      languagesLine(view),
      hyb ? `Hybrid deployment: ${hyb}` : '',
      view.contact.links.map((l) => l.label).join(' · '),
    ].filter(Boolean);
    crates.push(
      `<div class="crate"><span class="w">CRATE ${String(crateNum).padStart(2, '0')} · COMMS</span><h3>COMMS &amp; LINKS</h3><p>${esc(commsParts.join('. '))}</p></div>`,
    );

    const g0 = stackGroupByIndex(view, 0);
    const g1 = stackGroupByIndex(view, 1);
    const g2 = stackGroupByIndex(view, 2);
    const g0Items = view.stack.primary && !g0.items.includes(view.stack.primary)
      ? [`${view.stack.primary} (primary)`, ...g0.items]
      : g0.items;
    const chunkChecks = (items: string[]) => {
      const lines: string[] = [];
      for (let i = 0; i < items.length; i += 2) {
        lines.push(`☑ ${esc(items.slice(i, i + 2).join(' · '))}`);
      }
      return lines.join('<br>');
    };

    const css = `
#${ID}{background:#d9d3c0;font-family:'IBM Plex Mono',monospace;color:#1a1a14}
#${ID} .stripe{height:24px;background:repeating-linear-gradient(-45deg,#111 0 18px,#f2b705 18px 36px)}
#${ID} h1{font:400 44px/0.94 'Black Ops One',sans-serif;letter-spacing:.02em}
#${ID} .ora{color:#d0470c}
#${ID} .crate{border:2.5px solid #1a1a14;background:#c9c0a3;padding:8px 10px;position:relative}
#${ID} .crate h3{font:400 14.5px 'Black Ops One',sans-serif;letter-spacing:.03em;margin-bottom:3px;padding-right:84px}
#${ID} .crate p{font-size:9.8px;line-height:1.38}
#${ID} .crate .w{position:absolute;right:8px;top:7px;font-size:9px;font-weight:600}
#${ID} .stamp{position:absolute;border:4px solid #b3261e;color:#b3261e;font:400 28px 'Black Ops One',sans-serif;padding:4px 12px;transform:rotate(-14deg);opacity:.82;letter-spacing:.06em}
#${ID} .cb{font-size:10px;line-height:1.58}
#${ID} .bc{height:34px;background:repeating-linear-gradient(90deg,#111 0 2px,transparent 2px 4px,#111 4px 5px,transparent 5px 8px,#111 8px 11px,transparent 11px 12px)}
`;

    const body = `
  <div class="stripe"></div>
  <div style="padding:18px 40px 0;display:flex;justify-content:space-between;align-items:flex-end">
    <div><div style="font-size:10.5px;letter-spacing:.2em">WINTER-OVER PERSONNEL MANIFEST${base ? ` · STATION ${esc(base.toUpperCase())}` : ''}</div><h1>${esc(firstName(view.name).toUpperCase())}<br>${esc(lastName(view.name).toUpperCase())}</h1><div class="ora" style="font-weight:600;font-size:11.5px;margin-top:4px">${esc(view.role.toUpperCase())}</div></div>
    <div style="text-align:right;font-size:10.5px;line-height:1.55">SPAN: <b>${esc(deriveSpan(view))}</b><br>RESUPPLY: <b>SELF-CONTAINED</b><br>${view.contact.email ? `CALLSIGN: ${esc(view.contact.email)}<br>` : ''}${view.contact.web ? `FREQ: ${esc(view.contact.web)}` : esc(contactLine(view))}<div class="bc" style="width:176px;margin-top:5px;margin-left:auto"></div></div>
  </div>
  <div style="padding:10px 0 9px;font-size:10.5px;line-height:1.44;border-bottom:2px solid #1a1a14;margin:0 40px">MISSION: ${esc(view.summary)}</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px 40px 0">
    ${crates.join('\n    ')}
  </div>
  <div style="padding:12px 40px 0;display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px" class="cb">
    <div><b>${esc(g0.label.toUpperCase())}</b><br>${chunkChecks(g0Items)}</div>
    <div><b>${esc(g1.label.toUpperCase())}</b><br>${chunkChecks(g1.items)}</div>
    <div><b>${esc(g2.label.toUpperCase())}</b><br>${chunkChecks(g2.items)}</div>
  </div>
  <div class="stamp" style="left:526px;top:972px">CLEARED<br><span style="font-size:13px">FOR WINTER-OVER</span></div>
  <div class="stripe abs" style="bottom:0;left:0;right:0"></div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
