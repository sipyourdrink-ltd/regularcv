import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  contactLine,
  deriveSpan,
  deriveYears,
  esc,
  hybridLine,
  jobHeader,
  languagesLine,
  proofSummary,
  shortBase,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'suprematism';

export const suprematismTemplate: Template = {
  id: ID,
  name: 'Suprematism',
  formula: 'Russian avant-garde × geometric manifesto × poster',
  kind: 'static',
  personal: false,
  fonts: ['Rubik'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const yrs = deriveYears(view);
    const base = shortBase(view.base);
    const contactParts: string[] = [];
    if (base) contactParts.push(esc(base));
    if (view.contact.email) contactParts.push(`<b>${esc(view.contact.email)}</b>`);
    if (view.contact.web) contactParts.push(`<b>${esc(view.contact.web)}</b>`);
    if (!contactParts.length) contactParts.push(esc(contactLine(view)));

    const jobsTop = view.jobs.slice(0, 3);
    const jobsRest = view.jobs.slice(3);
    const jobCoords = [
      'left:128px;top:526px',
      'left:336px;top:522px',
      'left:552px;top:518px',
    ];

    const jobsHtml = jobsTop
      .map((j, i) => {
        const lines: string[] = [];
        if (j.org && j.place) lines.push(esc(j.place));
        lines.push(esc(j.title));
        if (j.notes?.length) lines.push(...j.notes.slice(0, 3).map(esc));
        return `<div class="abs job" style="${jobCoords[i]}"><h4>${esc(j.when)} · ${esc(jobHeader(j))}</h4><div class="t" style="font-size:10px">${lines.join('<br>')}</div></div>`;
      })
      .join('\n  ');

    const originLines = jobsRest.length
      ? jobsRest.map(
          (j) =>
            `<b>${esc(j.when)}</b> ${esc(j.org ? jobHeader(j) : j.place || '')}<br>${esc(j.title)}${j.notes?.length ? ' · ' + esc(j.notes.slice(0, 2).join(', ')) : ''}`,
        )
      : [esc(deriveSpan(view)), esc(view.role)];

    const constructHtml = h
      ? `<h3>Construct</h3>
    <h4 style="font:900 13px Rubik;margin-bottom:6px">${esc(h.since)} → · ${esc(h.name)}</h4>
    <div class="t" style="font-size:10px">${esc(h.role)} · ${esc(h.what)}${h.license ? ` (${esc(h.license)})` : ''}<br>${h.features.map(esc).join(' · ')}${h.duties.length ? '<br>' + h.duties.map(esc).join(' · ') : ''}</div>`
      : `<h3>Construct</h3>
    <h4 style="font:900 13px Rubik;margin-bottom:6px">${esc(deriveSpan(view))}</h4>
    <div class="t" style="font-size:10.5px">${esc(view.role)}</div>`;

    const compItems: string[] = [];
    if (h) compItems.push(`${esc(h.name)} — ${esc(h.what)}`);
    for (const p of view.proof || []) compItems.push(esc(proofSummary(p)));
    if (!compItems.length) compItems.push(esc(view.summary));

    const stackItems = allStackItems(view);
    const stackLines: string[] = [];
    for (let i = 0; i < stackItems.length; i += 3) {
      stackLines.push(stackItems.slice(i, i + 3).map(esc).join(' · '));
    }

    const langHtml = view.languages
      .map(([n, l]) => `${esc(n)} — ${esc(l)}`)
      .join('<br>');

    const places = [...new Set([base, ...view.jobs.map((j) => j.place).filter(Boolean) as string[]])];
    const originSummary = `${yrs} years · ${deriveSpan(view)}${places.length ? ' — ' + places.slice(0, 3).join(' · ') : ''}`;

    const footParts: string[] = [];
    const hyb = hybridLine(view);
    if (hyb) footParts.push(`${esc(hyb)} hybrid`);
    if (h?.install) footParts.push(esc(h.install));
    if (h?.url) footParts.push(esc(h.url));
    const links = view.contact.links.map((l) => esc(l.label)).join(' · ');
    if (links) footParts.push(links);

    const css = `
#${ID}{font-family:Rubik,sans-serif;color:#111;text-transform:uppercase;background:#fff}
#${ID} .name{left:58px;top:50px;font:900 48px/1 Rubik;color:#e10600;transform:rotate(-2.5deg);letter-spacing:.01em}
#${ID} .sub{left:62px;top:106px;font:700 11.5px/1.45 Rubik;transform:rotate(-2.5deg)}
#${ID} .sub b{color:#0a2ad0}
#${ID} .slab{left:470px;top:60px;width:290px;height:115px;background:#111;transform:rotate(-12deg)}
#${ID} .sq{left:76px;top:178px;width:56px;height:38px;background:#0a2ad0}
#${ID} .diam{left:-75px;top:270px;width:175px;height:175px;background:#e10600;transform:rotate(45deg)}
#${ID} .man{left:186px;top:236px;width:348px;border:1px solid #111;padding:18px 20px;transform:rotate(1.4deg);background:#fff}
#${ID} h3{font:900 14.5px/1 Rubik;letter-spacing:.04em;margin-bottom:8px}
#${ID} .blue{color:#0a2ad0}#${ID} .red{color:#e10600}
#${ID} .t{font:400 11px/1.48 Rubik}
#${ID} .con{left:552px;top:230px;width:222px;transform:rotate(-2.6deg)}
#${ID} .bar1{left:110px;top:448px;width:540px;height:20px;background:#111;transform:rotate(-4deg)}
#${ID} .diag{left:22px;top:470px;width:9px;height:400px;background:#111;transform:rotate(-26deg);transform-origin:top}
#${ID} .job{width:198px}
#${ID} .job h4{font:900 12px/1.18 Rubik;margin-bottom:4px}
#${ID} .rr{left:40px;top:725px;width:95px;height:54px;background:#e10600}
#${ID} .bp{left:470px;top:636px;width:260px;height:62px;background:#0a2ad0;transform:rotate(7deg);clip-path:polygon(0 18%,30% 18%,32% 0,100% 12%,96% 100%,0 90%)}
#${ID} .comp{left:275px;top:694px;width:292px;background:#efefef;padding:18px 20px;transform:rotate(2deg)}
#${ID} .tech{left:592px;top:710px;width:184px;transform:rotate(-1.5deg)}
#${ID} .yel{left:165px;top:836px;width:90px;height:48px;background:#ffc400;clip-path:polygon(15% 0,100% 25%,88% 100%,0 95%)}
#${ID} .vbar{left:505px;top:876px;width:13px;height:132px;background:#e10600}
#${ID} .foot{left:240px;top:1032px;width:380px;background:#111;color:#fff;padding:15px 20px}
`;

    const body = `
  <div class="abs slab"></div>
  <div class="abs name">${esc(view.name)}</div>
  <div class="abs sub">${esc(view.role)}<br>${contactParts.join(' · ')}</div>
  <div class="abs sq"></div>
  <div class="abs diam"></div>
  <div class="abs man">
    <h3 class="blue">Manifesto</h3>
    <h3 class="red" style="font-size:11.5px">${esc(h ? `${h.name} · ${h.role}` : view.role)}</h3>
    <div class="t">${esc(view.summary)}<br>${esc(originSummary)}</div>
  </div>
  <div class="abs con">
    ${constructHtml}
  </div>
  <div class="abs bar1"></div>
  <div class="abs diag"></div>
  ${jobsHtml}
  <div class="abs rr"></div>
  <div class="abs bp"></div>
  <div class="abs comp">
    <h3 class="red">Compositions</h3>
    <div class="t" style="font-size:10px">${compItems.join('<br>')}</div>
  </div>
  <div class="abs tech">
    <h3>Technics</h3>
    <div class="t" style="font-size:9.5px">${stackLines.join('<br>')}</div>
  </div>
  <div class="abs yel"></div>
  <div class="abs" style="left:60px;top:886px;width:236px"><h3>Origin</h3><div class="t" style="font-size:9.6px">${originLines.join('<br>')}</div></div>
  <div class="abs" style="left:316px;top:896px;width:176px"><h3 class="blue">Languages</h3><div class="t" style="font-size:10px">${langHtml || esc(languagesLine(view))}</div></div>
  <div class="abs vbar"></div>
  <div class="abs" style="left:538px;top:896px;width:228px"><h3>Principles</h3><div class="t" style="font-size:10px">${esc(deriveSpan(view))} · ${yrs} years<br>${esc(view.stack.primary ? `Primary: ${view.stack.primary}` : view.role)}<br>${esc(base || contactLine(view))}</div></div>
  <div class="abs foot"><h3 style="color:#fff">Footnotes</h3><div class="t" style="font-size:9.8px">${footParts.join(' · ')}</div></div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
