import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  careerBounds,
  contactLine,
  deriveSpan,
  esc,
  hybridLine,
  initials,
  jobFullText,
  jobHeader,
  languagesLine,
  proofSummary,
  shortBase,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'replay-journal-lp';

const STUDIO_ROLES = [
  'lead', 'rhythm', 'low end', 'percussion', 'reverb', 'keys', 'patch bay',
  'mastering', 'session players', 'stage', 'tape op', 'studio', 'door', 'meters',
];

function buildSpiralPath(): string {
  const cx = 270;
  const cy = 270;
  const rOut = 262;
  const rIn = 104;
  const gap = 9.6;
  const turns = (rOut - rIn) / gap;
  const tmax = 2 * Math.PI * turns;
  const steps = Math.ceil(tmax / 0.045);
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * tmax;
    const r = rOut - ((rOut - rIn) * t) / tmax;
    const a = -Math.PI / 2 + t;
    d += `${i ? ' L ' : 'M '}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  }
  return d;
}

const SPIRAL_D = buildSpiralPath();

export const replayJournalLpTemplate: Template = {
  id: ID,
  name: 'Replay Journal (LP)',
  formula: 'vinyl culture × concrete poetry × radio',
  kind: 'static',
  personal: false,
  fonts: ['Syne', 'DM Mono'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const proofs = view.proof || [];
    const base = shortBase(view.base);
    const span = deriveSpan(view);
    const { maxYear } = careerBounds(view);
    const catNo = `${initials(view.name)}-${maxYear}`;
    const albumTitle = h ? `${h.name} · Replay Journal` : 'Replay Journal';
    const hyb = hybridLine(view, ' · ');

    // Groove text built entirely from CVView
    const grooveParts = [
      view.name.toUpperCase(),
      view.role.toUpperCase(),
      view.summary,
      h ? `${h.name.toUpperCase()} — ${h.role}, ${h.since}: ${h.what} — ${h.features.join(', ')}` : '',
      ...proofs.map(proofSummary),
      ...view.jobs.map((j) => `${jobHeader(j).toUpperCase()}, ${j.when}: ${jobFullText(j)}`),
      allStackItems(view).join(' · '),
      languagesLine(view),
      contactLine(view),
      '⟲ REPLAY ⟲',
    ].filter(Boolean);
    const grooveOne = grooveParts.join(' ◦ ') + ' ◦ ';
    const grooveText = grooveOne + grooveOne + grooveOne;

    // Side A tracks: highlight features + proof
    const sideA: string[] = [];
    if (h) {
      h.features.slice(0, 7).forEach((f, i) => {
        sideA.push(`<li><b>A${i + 1}</b>${esc(f)}</li>`);
      });
    } else {
      allStackItems(view).slice(0, 6).forEach((f, i) => {
        sideA.push(`<li><b>A${i + 1}</b>${esc(f)}</li>`);
      });
    }
    proofs.slice(0, 2).forEach((p) => {
      sideA.push(`<li><b>A${sideA.length + 1}</b>${esc([p.doc, p.section].filter(Boolean).join(' '))} <i>(single)</i></li>`);
    });

    const sideANote = [
      h ? `All tracks: <b>${esc(h.name)}</b>, ${esc(h.what)}${h.license ? ` · ${esc(h.license)}` : ''}${h.install ? ` · ${esc(h.install)}` : ''}${h.duties.length ? ` · ${esc(h.duties.join(', '))}` : ''}.` : '',
      ...proofs.map((p) => esc(proofSummary(p)) + '.'),
    ]
      .filter(Boolean)
      .join(' ');

    // Side B tracks: jobs newest first
    const sideB = view.jobs
      .map(
        (j, i) =>
          `<li><b>B${i + 1}</b>${esc(j.title)} <i>— ${esc(jobHeader(j))}, ${esc(j.when)}${j.notes?.length ? ': ' + esc(j.notes.join(', ')) : ''}</i></li>`,
      )
      .join('\n        ');

    // Personnel: stack items paired with studio credits
    const stackItems = allStackItems(view);
    const personnelLines: string[] = [];
    for (let i = 0; i < stackItems.length && i < 16; i += 2) {
      const pair = stackItems.slice(i, i + 2);
      const label = i === 0 && view.stack.primary === pair[0]
        ? `${pair[0]} (primary)${pair[1] ? ' · ' + pair[1] : ''}`
        : pair.join(' · ');
      const credit = STUDIO_ROLES[(i / 2) % STUDIO_ROLES.length];
      personnelLines.push(`${esc(label)} <span>— ${credit}</span>`);
    }

    const css = `
#${ID}{background:#ebe3d0;color:#151412;font-family:'DM Mono',monospace}
#${ID}:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.018) 0 1px,transparent 1px 3px),radial-gradient(ellipse at 30% 20%,rgba(255,255,255,.35),transparent 60%);pointer-events:none}
#${ID} .top{position:absolute;left:40px;right:40px;top:24px}
#${ID} .top h1{font:800 33px/1.02 'Syne',sans-serif;white-space:nowrap;letter-spacing:-.025em;text-transform:uppercase}
#${ID} .top h1 span{color:#ff5a1f}
#${ID} .top .meta{font-size:9.4px;line-height:1.55;letter-spacing:.03em;margin-top:7px}
#${ID} .top .bd{position:absolute;right:0;top:4px}
#${ID} .badge{display:inline-block;border:1.5px solid #151412;padding:3px 7px;font:500 9.2px 'DM Mono',monospace;letter-spacing:.2em;margin:0 0 4px 4px}
#${ID} .badge.o{background:#ff5a1f;border-color:#ff5a1f;color:#fff}
#${ID} .rec{position:absolute;left:127px;top:148px;width:540px;height:540px;border-radius:50%;cursor:pointer}
#${ID} .rec:hover{animation:${ID}-spin 1.8s linear infinite}
@keyframes ${ID}-spin{to{transform:rotate(360deg)}}
#${ID} .disc{position:absolute;inset:0;border-radius:50%;background:repeating-radial-gradient(circle at 50% 50%,#0c0c0c 0 1.3px,#181818 1.3px 2.6px);box-shadow:0 26px 50px rgba(0,0,0,.38),0 0 0 1px #000}
#${ID} .disc:after{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 25deg,transparent 0 7%,rgba(255,255,255,.10) 11%,transparent 17% 50%,rgba(255,255,255,.08) 61%,transparent 67%)}
#${ID} .rec svg{position:absolute;inset:0}
#${ID} .hint{position:absolute;left:0;right:0;top:694px;text-align:center;font-size:8.5px;letter-spacing:.28em;color:#7a7264}
#${ID} .notes{position:absolute;left:40px;right:40px;top:716px;display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:20px}
#${ID} h3{font:800 12.5px 'Syne',sans-serif;text-transform:uppercase;letter-spacing:.06em;border-bottom:2px solid #151412;padding-bottom:3px;margin-bottom:5px}
#${ID} ol{list-style:none;font-size:9.2px;line-height:1.38}
#${ID} ol li{padding:2px 0;border-bottom:1px dotted #a39a87}
#${ID} ol li b{display:inline-block;width:22px;color:#ff5a1f}
#${ID} ol li i{color:#5d574c;font-style:normal}
#${ID} .sm{font-size:8.6px;line-height:1.4;margin-top:5px}
#${ID} .cr{font-size:9px;line-height:1.48}
#${ID} .cr span{color:#6d665a}
#${ID} .liner{position:absolute;left:40px;right:40px;top:1004px;border-top:2px solid #151412;padding-top:7px;display:grid;grid-template-columns:2.2fr 1fr;gap:18px;font-size:8.9px;line-height:1.45}
#${ID} .liner b{font:800 9.6px 'Syne',sans-serif;text-transform:uppercase;letter-spacing:.08em}
#${ID} .bc{height:32px;background:repeating-linear-gradient(90deg,#151412 0 2px,transparent 2px 3px,#151412 3px 4px,transparent 4px 7px,#151412 7px 10px,transparent 10px 11px,#151412 11px 12px,transparent 12px 15px);margin-bottom:3px}
`;

    const body = `
  <div class="top">
    <h1>${esc(view.name)}<br><span>${esc(albumTitle)}</span></h1><div class="bd"><span class="badge o">LP</span><span class="badge">STEREO</span><span class="badge">33⅓</span><div style="text-align:right;font-size:9px;margin-top:3px;letter-spacing:.06em">cat. no. ${esc(catNo)} · ℗ ${esc(span)}</div></div>
    <div class="meta">${esc(view.role)}${base ? ` · ${esc(base)}` : ''} · ${esc(contactLine(view))}</div>
  </div>
  <div class="rec" title="hover: 33⅓ rpm">
    <div class="disc"></div>
    <svg width="540" height="540" viewBox="0 0 540 540">
      <defs>
        <path id="${ID}-spiral" d="${SPIRAL_D}"/>
        <path id="${ID}-top" d="M 270 270 m -76 0 a 76 76 0 1 1 152 0"/>
        <path id="${ID}-bot" d="M 270 270 m -82 0 a 82 82 0 0 0 164 0"/>
        <radialGradient id="${ID}-lab" cx="45%" cy="40%"><stop offset="0" stop-color="#ff7a45"/><stop offset="1" stop-color="#f04a10"/></radialGradient>
      </defs>
      <text font-family="DM Mono" font-size="7.9" fill="rgba(236,228,210,.62)" letter-spacing=".25"><textPath href="#${ID}-spiral">${esc(grooveText)}</textPath></text>
      <circle cx="270" cy="270" r="96" fill="url(#${ID}-lab)"/>
      <circle cx="270" cy="270" r="96" fill="none" stroke="#0c0c0c" stroke-width="2"/>
      <circle cx="270" cy="270" r="88" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>
      <text font-family="DM Mono" font-size="7.5" fill="#fff" letter-spacing="2.2"><textPath href="#${ID}-top" startOffset="50%" text-anchor="middle">${esc((base || 'STUDIO').toUpperCase())} RECORDS · SIDE A</textPath></text>
      <text font-family="DM Mono" font-size="6.7" fill="#fff" letter-spacing="1.5"><textPath href="#${ID}-bot" startOffset="50%" text-anchor="middle">℗ ${esc(span)} · ALL RUNS RECORDED · REPLAYABLE</textPath></text>
      <text x="270" y="250" text-anchor="middle" font-family="Syne" font-weight="800" font-size="12.5" fill="#fff">${esc(view.name.toUpperCase())}</text>
      <text x="270" y="295" text-anchor="middle" font-family="Syne" font-weight="500" font-size="10.5" fill="#fff">${esc(h?.name || 'Replay Journal')}</text>
      <text x="270" y="310" text-anchor="middle" font-family="DM Mono" font-size="6.6" fill="#fff" letter-spacing="1.2">33⅓ RPM · ${esc(catNo)}</text>
      <text x="222" y="273" text-anchor="middle" font-family="Syne" font-weight="800" font-size="11" fill="#fff">A</text><text x="318" y="273" text-anchor="middle" font-family="DM Mono" font-size="6.5" fill="#fff">STEREO</text>
      <circle cx="270" cy="270" r="5" fill="#ebe3d0"/>
    </svg>
  </div>
  <div class="hint">THE WHOLE CV IS IN THE GROOVE · HOVER TO PLAY AT 33⅓</div>
  <div class="notes">
    <div>
      <h3>Side A · ${esc(h ? `${h.since} →` : 'Featured')}</h3>
      <ol>${sideA.join('')}</ol>
      ${sideANote ? `<p class="sm">${sideANote}</p>` : ''}
    </div>
    <div>
      <h3>Side B · ${esc(span)}</h3>
      <ol>
        ${sideB}
      </ol>
    </div>
    <div>
      <h3>Personnel</h3>
      <p class="cr">${personnelLines.join('<br>')}</p>
      <p class="cr" style="margin-top:4px">Vocals: ${esc(languagesLine(view, ', ', 'paren'))}</p>
    </div>
  </div>
  <div class="liner">
    <div><b>Liner note</b> — A groove is an append-only log: you can replay it forever, and you can't edit it without leaving a scratch. Produced &amp; arranged by ${esc(view.name)}: ${esc(view.summary)}${base ? ` Recorded in ${esc(base)}` : ''}${hyb ? `; live dates ${esc(hyb)}` : ''}.</div>
    <div><div class="bc"></div>${esc(catNo)} · ${esc(view.contact.web || view.contact.email || '')}<br>${base ? `Pressed in ${esc(base)} · ` : ''}Do not skip</div>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
