import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  careerBounds,
  contactLine,
  esc,
  extractYears,
  hybridLine,
  jobFullText,
  jobHeader,
  langCode,
  proofSummary,
  shortBase,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'scattering-amplitude';

function buildWavy(x1: number, y1: number, x2: number, y2: number, amp: number, wl: number, col: string): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const Lg = Math.hypot(dx, dy) || 1;
  const ux = dx / Lg;
  const uy = dy / Lg;
  let d = '';
  for (let s = 0; s <= Lg; s += 2) {
    const o = amp * Math.sin((s / wl) * 2 * Math.PI);
    const x = x1 + ux * s - uy * o;
    const y = y1 + uy * s + ux * o;
    d += `${s ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return `<path d="${d}" stroke="${col}"/>`;
}

function buildCurly(x1: number, y1: number, x2: number, y2: number, r: number, k: number, col: string): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const Lg = Math.hypot(dx, dy) || 1;
  const ux = dx / Lg;
  const uy = dy / Lg;
  let d = '';
  for (let s = 0; s <= Lg; s += 1.2) {
    const th = s * k;
    const a = s + r * Math.cos(th) - r;
    const b = r * Math.sin(th);
    const x = x1 + ux * a - uy * b;
    const y = y1 + uy * a + ux * b;
    d += `${s ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return `<path d="${d}" stroke="${col}"/>`;
}

export const scatteringAmplitudeTemplate: Template = {
  id: ID,
  name: 'Scattering Amplitude',
  formula: 'particle physics × chalkboard pedagogy × career path',
  kind: 'static',
  personal: false,
  fonts: ['Kalam'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const proofs = view.proof || [];
    const base = shortBase(view.base);
    const hyb = hybridLine(view);
    const { minYear, maxYear } = careerBounds(view);
    const chrono = [...view.jobs].reverse();
    const firstPlace = chrono[0]?.place || chrono[0]?.org || String(minYear);
    const outLabel = h?.name || view.name;

    // Feynman diagram SVG built dynamically for 1..6 job vertices
    const Y = 390;
    const nVerts = Math.max(1, Math.min(6, chrono.length));
    const xs = Array.from({ length: nVerts }, (_, i) =>
      nVerts === 1 ? 360 : Math.round(130 + (i * (630 - 130)) / (nVerts - 1)),
    );

    let fg = `<line x1="44" y1="${Y}" x2="684" y2="${Y}"/>`;
    const arrow = (x: number) =>
      `<path d="M ${x - 7} ${Y - 6} L ${x + 3} ${Y} L ${x - 7} ${Y + 6}"/>`;
    fg += arrow(86);
    for (let i = 0; i < xs.length; i++) {
      const curX = xs[i] ?? 360;
      const nextX = (i < xs.length - 1 ? xs[i + 1] : 684) ?? 684;
      fg += arrow(Math.round((curX + nextX) / 2));
      fg += `<circle cx="${curX}" cy="${Y}" r="3.5" fill="rgba(242,242,234,.95)"/>`;
    }
    // Replay loop on right
    fg += `<circle cx="712" cy="${Y}" r="28" stroke="#f4a9b8"/><path d="M 712 ${Y - 34} l 8 6 l -8 6" stroke="#f4a9b8"/><path d="M 712 ${Y + 22} l -8 6 l 8 6" stroke="#f4a9b8"/>`;
    fg += `<line x1="740" y1="${Y}" x2="772" y2="${Y}"/><path d="M 762 ${Y - 6} L 772 ${Y} L 762 ${Y + 6}"/>`;

    const bosons: [string, string, 'wavy' | 'curly' | 'dash'][] = [
      ['γ', 'y', 'wavy'], ['γ', 'y', 'wavy'], ['W⁺', 'p', 'wavy'],
      ['g', 'y', 'curly'], ['Z⁰', 'b', 'wavy'], ['H', 'y', 'dash'],
    ];
    const colHex: Record<string, string> = { y: '#f3e38a', p: '#f4a9b8', b: '#a6d8f2' };

    const vertexLabels: string[] = [];
    const timeTicks: string[] = ['<div class="ch" style="left:48px;top:617px;font-size:13px;opacity:.88">t →</div>'];
    fg += `<line x1="44" y1="612" x2="740" y2="612" stroke-width="1.6"/><path d="M 730 606 L 742 612 L 730 618" stroke-width="1.6"/>`;

    chrono.slice(0, 6).forEach((j, i) => {
      const vx = xs[i] ?? 360;
      const goUp = i % 2 === 1;
      const [sym, cls, kind] = bosons[i % bosons.length] ?? ['γ', 'y', 'wavy'];
      const col = colHex[cls] ?? '#f3e38a';
      const ty = goUp ? 274 : 514;
      if (kind === 'curly') fg += buildCurly(vx, Y, vx, ty, 6.5, 0.85, col);
      else if (kind === 'dash') fg += `<line x1="${vx}" y1="${Y}" x2="${vx}" y2="${ty}" stroke-dasharray="8 7" stroke="${col}"/>`;
      else fg += buildWavy(vx, Y, vx, ty, 6.5, 16, col);

      fg += `<line x1="${vx}" y1="606" x2="${vx}" y2="618" stroke-width="1.4"/>`;
      const yrTick = extractYears(j.when)[0] || minYear;
      timeTicks.push(`<div class="ch" style="left:${vx - 14}px;top:617px;font-size:12.5px;opacity:.88">${yrTick}</div>`);

      const lx = Math.max(36, Math.min(590, vx - 72));
      const ly = goUp ? 196 : 522;
      vertexLabels.push(
        `<div class="ch lbl" style="left:${lx}px;top:${ly}px;width:154px"><b class="${cls}">${sym}</b> ${esc(j.when)}, ${esc(jobHeader(j))}: ${esc(jobFullText(j).slice(0, 96))}</div>`,
      );
    });

    const consItems = h
      ? [...h.features.map(esc), ...h.duties.map(esc), ...(h.license ? [esc(h.license)] : [])]
      : [esc(view.summary)];

    const ketTerms = view.languages
      .map(([n, l]) => `|${esc(langCode(n))}⟩<sub style="font-size:9.5px">${esc(n)} ${esc(l)}</sub>`)
      .join(' + ');

    const css = `
#${ID}{background:radial-gradient(ellipse at 45% 40%,#2d463a 0%,#233a30 55%,#1b2e25 100%);color:rgba(242,242,234,.93);font-family:'Kalam',cursive}
#${ID} .smudge{position:absolute;border-radius:50%;background:rgba(255,255,255,.045);filter:blur(30px)}
#${ID} .frame{position:absolute;inset:0;border:16px solid #6e4a2a;box-shadow:inset 0 0 0 2px #4b311b,inset 0 0 40px rgba(0,0,0,.45);pointer-events:none;border-image:linear-gradient(135deg,#7d5531,#5a3a1f 40%,#86603a 70%,#5a3a1f) 1}
#${ID} .tray{position:absolute;left:16px;right:16px;bottom:16px;height:20px;background:linear-gradient(#7d5531,#4f331b);box-shadow:0 -3px 6px rgba(0,0,0,.35)}
#${ID} .chalk{position:absolute;height:7px;border-radius:3px;bottom:22px}
#${ID} .ch{position:absolute;filter:url(#${ID}-rough)}
#${ID} h1{font:700 28px/1.1 'Kalam',cursive;letter-spacing:.01em}
#${ID} .y{color:#f3e38a}#${ID} .p{color:#f4a9b8}#${ID} .b{color:#a6d8f2}
#${ID} .lbl{position:absolute;font-size:11.2px;line-height:1.18}
#${ID} .box{position:absolute;border:2px solid rgba(242,242,234,.75);border-radius:6px 10px 5px 12px;padding:8px 12px;font-size:12.4px;line-height:1.28}
#${ID} .box h3{font:700 15px 'Kalam',cursive;margin-bottom:3px}
#${ID} .box ul{list-style:none}#${ID} .box li:before{content:"→ ";color:#f3e38a}
#${ID} svg{position:absolute;left:0;top:0}
`;

    const body = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="${ID}-rough"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6"/></filter></svg>
  <div class="smudge" style="left:80px;top:150px;width:420px;height:160px"></div>
  <div class="smudge" style="left:380px;top:620px;width:380px;height:200px"></div>
  <div class="smudge" style="left:40px;top:860px;width:300px;height:140px"></div>
  <div class="ch" style="left:44px;top:32px;width:440px">
    <h1>Lecture ${String(maxYear).slice(-2)}: the scattering amplitude of a career</h1>
    <div class="y" style="font-size:17px;margin-top:4px">${esc(view.name)} — ${esc(view.role)}</div>
    <div style="font-size:12.8px;margin-top:2px">${esc(contactLine(view))}${base ? ` · ${esc(base)}` : ''}${hyb ? ` (hybrid ${esc(hyb)})` : ''}</div>
  </div>
  <div class="ch" style="left:496px;top:38px;width:270px;font-size:15.5px;line-height:1.38">
    <i>𝓜</i> = ⟨ ${esc(outLabel)} | <i>Ŝ</i> | ${esc(firstPlace)} ⟩<br>&nbsp;&nbsp;&nbsp;= Σ<sub style="font-size:10.5px">histories</sub> e<sup style="font-size:11.5px"><i>iS/ħ</i></sup>
    <div class="p" style="font-size:12.8px;line-height:1.24;margin-top:5px">Every path contributes.<br>Record the one that actually happened.</div>
  </div>
  <svg width="794" height="640" viewBox="0 0 794 640" style="top:0" aria-hidden="true"><g filter="url(#${ID}-rough)" fill="none" stroke="rgba(242,242,234,.92)" stroke-width="2.2" stroke-linecap="round">${fg}</g></svg>
  <div class="ch lbl" style="left:28px;top:344px;width:88px">e⁻<br><span class="y">${esc(firstPlace)}, ${minYear}</span></div>
  ${vertexLabels.join('\n  ')}
  <div class="ch lbl" style="left:686px;top:314px;width:92px;text-align:center"><span class="y">${esc(outLabel)}</span><br>${esc(h ? `${h.since} →` : String(maxYear))}</div>
  <div class="ch lbl p" style="left:656px;top:434px;width:116px;text-align:center">${esc(h ? `replay loop: ${h.what.slice(0, 34)}` : 'replay loop')}</div>
  ${timeTicks.join('')}
  <div class="ch box" style="left:40px;top:656px;width:370px">
    <h3>Conservation laws ${h ? `<span class="y" style="font-weight:400;font-size:12.5px">· ${esc(h.name)}, ${esc(h.since)} →</span>` : ''}</h3>
    <ul>${consItems.slice(0, 8).map((c) => `<li>${c}</li>`).join('')}</ul>
  </div>
  <div class="ch box" style="left:428px;top:656px;width:330px">
    <h3>Measured ★</h3>
    ${proofs.length ? proofs.map((p) => esc(proofSummary(p))).join('<br>') : esc(view.summary)}
  </div>
  <div class="ch box" style="left:428px;top:776px;width:330px;font-size:11.6px">
    <h3>Detector</h3>
    ${esc(allStackItems(view).join(' · '))}
  </div>
  <div class="ch" style="left:44px;top:912px;width:540px;font-size:14.5px;line-height:1.34">
    <span class="b">|ψ⟩ = ${ketTerms}</span><br>
    <span style="font-size:13px">${esc(view.summary)}</span>
  </div>
  <div class="ch" style="left:638px;top:1012px;font:700 25px 'Kalam',cursive">Q.E.D.</div>
  <div class="tray"></div>
  <div class="chalk" style="left:120px;width:46px;background:#f2f2ea"></div>
  <div class="chalk" style="left:178px;width:30px;background:#f3e38a"></div>
  <div class="chalk" style="left:222px;width:38px;background:#f4a9b8"></div>
  <div style="position:absolute;left:560px;bottom:22px;width:80px;height:16px;background:linear-gradient(#cfc6b8,#9c9384);border-radius:3px;box-shadow:0 -6px 0 #3d3a3a inset"></div>
  <div class="frame"></div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
