import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  contactLine,
  deriveSpan,
  esc,
  hybridLine,
  jobFullText,
  jobHeader,
  languagesLine,
  proofSummary,
  roman,
  shortBase,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'fenestra-rosa';

export const fenestraRosaTemplate: Template = {
  id: ID,
  name: 'Fenestra Rosa',
  formula: 'Gothic architecture × software architecture × stained-glass optics',
  kind: 'static',
  personal: false,
  fonts: ['Marcellus', 'Marcellus SC'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const proofs = view.proof || [];
    const base = shortBase(view.base);
    const hyb = hybridLine(view);
    const cx = 397;
    const cy = 430;
    const LEAD = '#141215';
    const P = (r: number, a: number): [number, number] => [
      cx + r * Math.cos((a * Math.PI) / 180),
      cy + r * Math.sin((a * Math.PI) / 180),
    ];
    const fmt = (p: [number, number]) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    const sector = (r0: number, r1: number, a0: number, a1: number) =>
      `M ${fmt(P(r0, a0))} L ${fmt(P(r1, a0))} A ${r1} ${r1} 0 0 1 ${fmt(P(r1, a1))} L ${fmt(P(r0, a1))} A ${r0} ${r0} 0 0 0 ${fmt(P(r0, a0))} Z`;

    const jewel = ['#b3132b', '#1f4fbf', '#e0a526', '#138a52', '#6b3fa0', '#127f8c'];
    let defsExtra = '';
    let glassSvg = '';
    let textSvg = '';
    let cuspsSvg = '';

    const grad = (gid: string, c: string) => {
      defsExtra += `<radialGradient id="${ID}-${gid}"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".35" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".95"/></radialGradient>`;
      return `url(#${ID}-${gid})`;
    };

    // Outer ring: up to 24 panes from view.stack
    const rawStack = allStackItems(view);
    const panes = rawStack.length ? rawStack.slice(0, 24) : [view.role];
    const outerCount = Math.max(8, Math.min(24, panes.length));
    const outerStep = 360 / outerCount;
    for (let i = 0; i < outerCount; i++) {
      const a0 = -90 - outerStep / 2 + i * outerStep;
      const a1 = a0 + outerStep;
      const am = a0 + outerStep / 2;
      glassSvg += `<path d="${sector(250, 322, a0, a1)}" fill="${grad('o' + i, jewel[i % 6] ?? '#b3132b')}" stroke="${LEAD}" stroke-width="4"/>`;
      const lbl = panes[i % panes.length] ?? '';
      const [x, y] = P(286, am);
      let rot = am + 90;
      if (am > 0 && am < 180) rot = am - 90;
      textSvg += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" text-anchor="middle" dominant-baseline="middle" font-size="7.8" fill="#fff" letter-spacing=".3" style="paint-order:stroke;stroke:rgba(0,0,0,.45);stroke-width:2px">${esc(lbl.toUpperCase().slice(0, 14))}</text>`;
    }

    // Second ring background + job medallions
    for (let i = 0; i < 24; i++) {
      const a0 = -90 + i * 15;
      glassSvg += `<path d="${sector(158, 250, a0, a0 + 15)}" fill="${i % 2 ? '#1b3a86' : '#244a9e'}" stroke="${LEAD}" stroke-width="3"/>`;
    }
    const chrono = [...view.jobs].reverse();
    const medJobs = chrono.slice(0, 6);
    const mcol = ['#6b3fa0', '#e0a526', '#127f8c', '#b3132b', '#138a52', '#d4511e'];
    const mStep = 360 / Math.max(1, medJobs.length);
    medJobs.forEach((j, i) => {
      const a = -90 + i * mStep;
      const [x, y] = P(204, a);
      glassSvg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="41" fill="#0f0d10"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="38" fill="${grad('m' + i, mcol[i % 6] ?? '#6b3fa0')}" stroke="${LEAD}" stroke-width="4"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="30" fill="none" stroke="${LEAD}" stroke-width="1.6" opacity=".7"/>`;
      textSvg += `<text x="${x.toFixed(1)}" y="${(y - 8).toFixed(1)}" text-anchor="middle" font-size="15" fill="#fff" font-family="Marcellus SC" style="paint-order:stroke;stroke:rgba(0,0,0,.5);stroke-width:2.4px">${roman(i + 1)}</text>`;
      textSvg += `<text x="${x.toFixed(1)}" y="${(y + 7).toFixed(1)}" text-anchor="middle" font-size="7.2" fill="#fff" style="paint-order:stroke;stroke:rgba(0,0,0,.55);stroke-width:2px">${esc(jobHeader(j).toUpperCase().slice(0, 12))}</text>`;
      textSvg += `<text x="${x.toFixed(1)}" y="${(y + 17).toFixed(1)}" text-anchor="middle" font-size="7.2" fill="#fff" style="paint-order:stroke;stroke:rgba(0,0,0,.55);stroke-width:2px">${esc(j.when.slice(0, 11))}</text>`;
      const ta = a + mStep / 2;
      const [tx, ty] = P(206, ta);
      for (let k = 0; k < 3; k++) {
        const qx = tx + 11 * Math.cos(((ta + k * 120) * Math.PI) / 180);
        const qy = ty + 11 * Math.sin(((ta + k * 120) * Math.PI) / 180);
        glassSvg += `<circle cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="9" fill="${grad(`t${i}_${k}`, '#e0a526')}" stroke="${LEAD}" stroke-width="2.8"/>`;
      }
    });

    // Inner ring: 8 lancets (highlight features or top stack)
    for (let i = 0; i < 8; i++) {
      const a0 = -90 - 22.5 + i * 45;
      glassSvg += `<path d="${sector(74, 156, a0, a0 + 45)}" fill="${i % 2 ? '#0f6e45' : '#4c2a80'}" stroke="${LEAD}" stroke-width="3"/>`;
    }
    const lancets = (h?.features?.length ? h.features : rawStack).slice(0, 8);
    const lStep = 360 / Math.max(1, lancets.length);
    lancets.forEach((ft, i) => {
      const a = -90 + i * lStep;
      const d = Math.min(17, lStep * 0.38);
      const b0 = P(80, a - d);
      const b1 = P(80, a + d);
      const tip = P(152, a);
      const c0 = P(128, a - d * 1.05);
      const c1 = P(128, a + d * 1.05);
      glassSvg += `<path d="M ${fmt(b0)} Q ${fmt(c0)} ${fmt(tip)} Q ${fmt(c1)} ${fmt(b1)} A 80 80 0 0 0 ${fmt(b0)} Z" fill="${grad('p' + i, i % 2 ? '#1f4fbf' : '#b3132b')}" stroke="${LEAD}" stroke-width="4"/>`;
      const [x, y] = P(112, a);
      let rot = a;
      if (a > 90 && a < 270) rot = a + 180;
      textSvg += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" text-anchor="middle" dominant-baseline="middle" font-size="7.2" fill="#fff" style="paint-order:stroke;stroke:rgba(0,0,0,.5);stroke-width:2px">${esc(ft.toUpperCase().slice(0, 12))}</text>`;
    });

    // Centre sunburst
    glassSvg += `<circle cx="${cx}" cy="${cy}" r="72" fill="#0f0d10"/><circle cx="${cx}" cy="${cy}" r="68" fill="url(#${ID}-gold)" stroke="${LEAD}" stroke-width="4"/>`;
    let star = '';
    for (let k = 0; k < 16; k++) {
      const r = k % 2 ? 13 : 28;
      const [x, y] = P(r, -90 + k * 22.5);
      star += `${k ? 'L' : 'M'}${x.toFixed(1)} ${(y - 20).toFixed(1)} `;
    }
    glassSvg += `<path d="${star}Z" fill="#b3132b" stroke="${LEAD}" stroke-width="2"/>`;
    textSvg += `<text x="${cx}" y="${cy + 22}" text-anchor="middle" font-size="12.5" fill="#3a1d00" font-family="Marcellus SC" letter-spacing="1.4">${esc((h?.name || view.name).toUpperCase().slice(0, 14))}</text>`;
    textSvg += `<text x="${cx}" y="${cy + 36}" text-anchor="middle" font-size="7.8" fill="#3a1d00" letter-spacing="1">${esc(h ? `${h.since.toUpperCase()} →` : deriveSpan(view))}</text>`;

    // Stone cusps
    for (let i = 0; i < 24; i++) {
      const [x, y] = P(326, -90 + i * 15);
      cuspsSvg += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="#a39a8b" stroke="#4b463e" stroke-width="1.5"/>`;
    }
    cuspsSvg += `<circle cx="${cx}" cy="${cy}" r="322" fill="none" stroke="${LEAD}" stroke-width="5"/>`;

    const jobsList = chrono
      .map(
        (j, i) =>
          `<p><span class="rn">${roman(i + 1)}</span><b>${esc(jobHeader(j))}</b> ${esc(j.when)} — ${esc(jobFullText(j))}</p>`,
      )
      .join('\n      ');

    const css = `
#${ID}{background:#1d1b21;color:#ece3cf;font-family:'Marcellus',serif}
#${ID} svg{position:absolute;left:0;top:0}
#${ID} svg text{font-family:'Marcellus','Marcellus SC',serif}
#${ID} .hd{position:absolute;left:0;right:0;top:20px;text-align:center}
#${ID} .hd h1{font:400 25px 'Marcellus SC',serif;letter-spacing:.4em;color:#efe2c2}
#${ID} .hd p{font-size:11.5px;letter-spacing:.12em;color:#b9ab8c;margin-top:2px}
#${ID} .sched{position:absolute;left:32px;right:32px;top:804px;bottom:18px;display:grid;grid-template-columns:1fr 1.18fr 1fr;gap:18px;font-size:10.3px;line-height:1.4;color:#e4dac4}
#${ID} .sched h3{font:400 11px 'Marcellus SC',serif;letter-spacing:.18em;color:#e9c46a;border-bottom:1px solid rgba(233,196,106,.45);padding-bottom:2px;margin-bottom:4px}
#${ID} .sched b{color:#fff;font-weight:400;letter-spacing:.03em}
#${ID} .sched .rn{color:#e9c46a;display:inline-block;width:20px}
#${ID} .sched p{margin-bottom:3.5px}
#${ID} .sched .q{font-style:italic;color:#bfb293;font-size:10px}
`;

    const body = `
<svg width="794" height="1123" viewBox="0 0 794 1123">
  <defs>
    <pattern id="${ID}-wall" width="132" height="44" patternUnits="userSpaceOnUse"><rect width="132" height="44" fill="#1f1d23"/><path d="M0 0.5H132M0 22.5H132M0.5 0V22M66.5 22V44" stroke="#2c2931" stroke-width="1"/></pattern>
    <radialGradient id="${ID}-stone" cx="50%" cy="50%" r="50%"><stop offset=".9" stop-color="#a39a8b"/><stop offset="1" stop-color="#6d665b"/></radialGradient>
    <radialGradient id="${ID}-gold"><stop offset="0" stop-color="#fff3c4"/><stop offset=".55" stop-color="#f0b73a"/><stop offset="1" stop-color="#a86a12"/></radialGradient>
    <radialGradient id="${ID}-light" cx="38%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient>
    <filter id="${ID}-mott"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.1"/></filter>
    <clipPath id="${ID}-clip"><circle cx="397" cy="430" r="322"/></clipPath>
    ${defsExtra}
  </defs>
  <rect width="794" height="1123" fill="url(#${ID}-wall)"/>
  <circle cx="397" cy="436" r="360" fill="#000" opacity=".45" filter="blur(6px)"/>
  <circle cx="397" cy="430" r="350" fill="url(#${ID}-stone)" stroke="#4b463e" stroke-width="2"/>
  <circle cx="397" cy="430" r="336" fill="none" stroke="#5f584e" stroke-width="1.2"/>
  <g>${glassSvg}</g>
  <g clip-path="url(#${ID}-clip)"><rect x="70" y="100" width="660" height="660" filter="url(#${ID}-mott)" opacity=".16"/><circle cx="397" cy="430" r="322" fill="url(#${ID}-light)"/></g>
  <g>${cuspsSvg}</g>
  <g>${textSvg}</g>
</svg>
  <div class="hd"><h1>FENESTRA ROSA</h1><p>${esc(view.name.toUpperCase())} · ${esc(view.role.toUpperCase())}${base ? ` · ${esc(base.toUpperCase())}` : ''}</p></div>
  <div class="sched">
    <div>
      <h3>Centre &amp; first lights</h3>
      ${h ? `<p><b>${esc(h.name)}</b> · ${esc(h.role)}, ${esc(h.since)} → — ${esc(h.what)}${h.license ? ` (${esc(h.license)}${h.url ? ', ' + esc(h.url) : ''})` : ''}. Lancets: ${esc(h.features.join(', '))}.${h.duties.length ? ' ' + esc(h.duties.join(', ')) + '.' : ''}</p>` : ''}
      <p class="q">${esc(view.summary)}</p>
    </div>
    <div>
      <h3>Second ring · ${chrono.length} lives</h3>
      ${jobsList}
    </div>
    <div>
      <h3>Outer ring · materials</h3>
      <p>${outerCount} panes: ${esc(rawStack.join(', '))}.</p>
      ${proofs.length ? `<p><b>Mason's mark</b> — ${proofs.map((p) => esc(proofSummary(p))).join(' · ')}.</p>` : ''}
      <p><b>Tongues</b> — ${esc(languagesLine(view))}</p>
      <p><b>Workshop</b> — ${esc(contactLine(view))}${hyb ? ` · hybrid ${esc(hyb)}` : ''}</p>
    </div>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
