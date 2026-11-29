import type { CVView, Template } from '../types.ts';
import {
  contactLine,
  deriveSpan,
  esc,
  hybridLine,
  jobFullText,
  jobHeader,
  languagesLine,
  proofSummary,
  shortBase,
  standardSlots,
  wrapFragment,
} from '../helpers.ts';

const ID = 'magritte';

export const magritteTemplate: Template = {
  id: ID,
  name: 'Magritte',
  formula: "Surrealist Belgian painting × ceci n'est pas × cloud cards",
  kind: 'static',
  personal: false,
  fonts: ['EB Garamond', 'Fredericka the Great'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const base = shortBase(view.base);
    const card1Items: string[] = [];
    if (h) {
      card1Items.push(
        `<div class="fr"><b>${esc(h.since)} → now · ${esc(h.name)}</b>${esc(h.role)} — ${esc(h.what)}${h.license ? ` (${esc(h.license)})` : ''}: ${esc(h.features.join(', '))}.${h.duties.length ? ' ' + esc(h.duties.join(' · ')) + '.' : ''}</div>`,
      );
    }
    const splitAt = h ? 1 : 2;
    for (const j of view.jobs.slice(0, splitAt)) {
      card1Items.push(
        `<div class="fr"><b>${esc(j.when)} · ${esc(jobHeader(j))}</b>${esc(jobFullText(j))}</div>`,
      );
    }

    const card2Items = view.jobs.slice(splitAt).map(
      (j, idx) =>
        `<div class="fr"${idx === 0 ? ' style="margin-top:4px"' : ''}><b>${esc(j.when)} · ${esc(jobHeader(j))}</b>${esc(jobFullText(j))}</div>`,
    );

    const memItems: string[] = [];
    if (h) {
      memItems.push(`<li><b>${esc(h.name)}</b> — ${esc(h.what)}${h.url ? ` (${esc(h.url)})` : ''}</li>`);
      if (h.install) memItems.push(`<li><b>Install</b> — ${esc(h.install)}</li>`);
    }
    for (const p of view.proof || []) {
      memItems.push(`<li><b>${esc([p.doc, p.section].filter(Boolean).join(' '))}</b> — ${esc(proofSummary(p).replace(/^[^—]+—\s*/, ''))}</li>`);
    }
    if (!memItems.length) {
      memItems.push(`<li><b>${esc(deriveSpan(view))}</b> — ${esc(view.role)}</li>`);
    }

    const skillPills = (view.stack.groups || []).slice(0, 3).map((grp, i, arr) => {
      const items = i === 0 && view.stack.primary && !grp.items.includes(view.stack.primary)
        ? [`${view.stack.primary} (primary)`, ...grp.items]
        : grp.items;
      return `<div class="pill"${i === arr.length - 1 ? ' style="margin:0"' : ''}><b>${esc(grp.label)}</b>${esc(items.join(' · '))}</div>`;
    });

    const langTxt = languagesLine(view, ' · ', 'dash');
    const hyb = hybridLine(view);

    const css = `
#${ID}{background:linear-gradient(180deg,#9fcdf2 0%,#cfe3f7 55%,#f2f3fb 100%);font-family:'EB Garamond',serif;color:#222}
#${ID} .cloud{position:absolute;background:#fff;border-radius:50%;filter:blur(1px);opacity:.85}
#${ID} .card{position:absolute;background:#f6f6fd;border:2px solid #2f3742;box-shadow:5px 5px 0 #2f3742;padding:12px 15px}
#${ID} .hd{left:140px;top:24px;width:514px;text-align:center;padding:14px 18px 16px;clip-path:polygon(2% 0,98% 0,100% 100%,0 100%);border:none;box-shadow:none;background:#f6f6fd}
#${ID} .hd h1{font:400 38px/1 'Fredericka the Great',serif;letter-spacing:.03em}
#${ID} .hd i{display:block;font-size:14.5px;margin:5px 0 3px}
#${ID} .hd small{font-size:12px;font-style:italic;color:#444}
#${ID} .hd .c{font-size:11.5px;color:#9b1c1c;margin-top:4px}
#${ID} h2{font:400 19.5px/1 'Fredericka the Great',serif;color:#5b4b92;margin-bottom:6px}
#${ID} .fr{border:1px solid #2f3742;padding:7px 9px 6px;margin-top:9px;position:relative;font-size:11.3px;line-height:1.3}
#${ID} .fr:before{content:"Ceci n'est pas";position:absolute;top:-7.5px;left:10px;background:#f6f6fd;padding:0 5px;font-size:9.5px;font-style:italic;color:#777}
#${ID} .fr b{font:400 13px 'Fredericka the Great',serif;display:block;margin-bottom:2px}
#${ID} .bubble{left:168px;top:178px;width:458px;background:#fff;border-radius:14px;padding:9px 16px;font-style:italic;font-size:12.5px;line-height:1.32;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.08)}
#${ID} .bubble:after{content:"";position:absolute;left:30px;bottom:-12px;width:12px;height:12px;background:#fff;border-radius:50%}
#${ID} ul{list-style:none;font-size:11.8px;line-height:1.38}
#${ID} li:before{content:"◉ ";font-size:9px}
#${ID} .pill{background:#fff;border-radius:10px;padding:5px 9px;font-size:10.6px;line-height:1.3;margin-bottom:6px}
#${ID} .pill b{font:400 12.2px 'Fredericka the Great',serif;display:block}
`;

    const body = `
  <div class="cloud" style="left:40px;top:150px;width:120px;height:44px"></div>
  <div class="cloud" style="left:640px;top:420px;width:150px;height:52px"></div>
  <div class="cloud" style="left:30px;top:640px;width:110px;height:40px"></div>
  <svg class="abs" style="left:0;top:0" width="794" height="1123" aria-hidden="true">
    <path d="M70 180 C 200 240, 520 220, 700 300 S 760 470, 700 520 M 690 720 C 560 740, 360 760, 300 830 S 160 900, 120 940" fill="none" stroke="#5b4b92" stroke-width="2" stroke-dasharray="7 7"/>
    <g transform="translate(655 142) rotate(-8)"><ellipse cx="0" cy="22" rx="46" ry="9" fill="#1d1d1f"/><path d="M-28 22 C -30 -14, 30 -14, 28 22 Z" fill="#1d1d1f"/><rect x="-28" y="12" width="56" height="6" fill="#3a3a3d"/></g>
    <g transform="translate(96 66)"><circle cx="0" cy="12" r="24" fill="#7cbd3f"/><circle cx="-7" cy="4" r="7" fill="#a6d86a" opacity=".7"/><path d="M0 -12 q2 -12 6 -16" stroke="#4a2e14" stroke-width="3" fill="none"/><path d="M4 -16 q16 -10 22 2 q-12 6 -22 -2z" fill="#4f8f2a"/></g>
    <g transform="translate(720 640)"><circle r="16" fill="#fff" stroke="#2f3742" stroke-width="2"/><circle r="8" fill="#2f3742"/></g>
    <g transform="translate(78 1018)"><circle r="16" fill="#fff" stroke="#2f3742" stroke-width="2"/><circle r="8" fill="#2f3742" cx="3"/></g>
    <g transform="translate(566 1054)"><path d="M0 0 h120 q10 0 10 8 v4 h-90 q-10 30 -40 30 q-20 0 -22 -24 z" fill="#5a3a1e"/><rect x="0" y="-6" width="40" height="40" rx="6" fill="#4a2e14"/></g>
  </svg>
  <div class="card hd"><h1>${esc(view.name.toUpperCase())}</h1><i>“Ceci n'est pas un CV”</i><small>${esc(view.role)}${base ? ` · ${esc(base)}` : ''}</small><div class="c">${esc(contactLine(view))}</div></div>
  <div class="abs bubble">“${esc(view.summary)}”</div>
  <div class="card" style="left:46px;top:246px;width:476px;transform:rotate(-.7deg)">
    <h2>The Persistence of Experience</h2>
    ${card1Items.join('\n    ')}
  </div>
  <div class="card" style="left:256px;top:468px;width:496px;transform:rotate(.8deg)">
    ${card2Items.join('\n    ')}
  </div>
  <div class="abs" style="left:272px;top:762px;font-style:italic;font-size:11.5px">Ceci n'est pas une expérience professionnelle · ${esc(deriveSpan(view))}</div>
  <div class="card" style="left:36px;top:794px;width:350px;background:#e3cfa7;transform:rotate(-1deg)">
    <h2>The Projects of Memory</h2>
    <ul>${memItems.join('')}</ul>
  </div>
  <div class="card" style="left:406px;top:792px;width:354px;background:#cfe3f7">
    <h2>The Treachery of Skills</h2>
    ${skillPills.join('\n    ')}
  </div>
  <div class="card" style="left:122px;top:1006px;width:420px;padding:9px 14px">
    <h2 style="font-size:16px;margin-bottom:3px">Cabinet of Languages</h2>
    <div style="font-size:11.5px">${esc(langTxt)}${hyb ? ` · Hybrid: ${esc(hyb)}` : ''}</div>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
