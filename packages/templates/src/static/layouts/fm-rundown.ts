import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  careerBounds,
  contactLine,
  deriveYears,
  esc,
  hybridLine,
  jobHeader,
  langCode,
  lastName,
  proofSummary,
  shortBase,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'fm-rundown';

function fmtTC(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const fmRundownTemplate: Template = {
  id: ID,
  name: 'FM Rundown',
  formula: 'Broadcast studio rundown × analog radio dial × VU meter',
  kind: 'static',
  personal: false,
  fonts: ['IBM Plex Mono', 'Bebas Neue', 'Caveat'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const base = shortBase(view.base);
    const yrs = deriveYears(view);
    const { minYear, maxYear } = careerBounds(view);
    const span = Math.max(1, maxYear - minYear);

    // Pure SVG/HTML dial ticks & year labels (no JS needed)
    let dialMarks = '';
    for (let i = 0; i <= 50; i++) {
      dialMarks += `<i style="left:${(2 + i * 1.9).toFixed(1)}%;height:${i % 5 ? 8 : 16}px"></i>`;
    }
    const tickCount = Math.min(11, Math.max(2, span + 1));
    for (let i = 0; i < tickCount; i++) {
      const y = Math.round(minYear + (span * i) / (tickCount - 1));
      dialMarks += `<span style="left:${(i * (94 / (tickCount - 1))).toFixed(1)}%">${y}</span>`;
    }

    // Pure SVG VU bars
    const vuLevels = [0.3, 0.5, 0.7, 0.9, 0.6, 0.8, 1, 0.7, 0.5, 0.9, 0.8, 0.6];
    let vuBars = '';
    for (let i = 0; i < 24; i++) {
      const v = vuLevels[i % 12] ?? 0.5;
      const fill = i > 18 ? '#ff3b30' : i > 14 ? '#e9c46a' : '#3ccf6e';
      vuBars += `<rect x="${(12 + i * 7.4).toFixed(1)}" y="${(68 - v * 54).toFixed(1)}" width="5" height="${(v * 54).toFixed(1)}" fill="${fill}"/>`;
    }

    const rows: string[] = [];
    rows.push(
      `<tr class="ad"><td>00:00</td><td><b>STATION ID</b></td><td>“${esc(view.summary)}”</td><td>0:05</td><td>${esc(view.role)}</td></tr>`,
    );

    let tc = 5;
    if (h) {
      rows.push(
        `<tr class="live"><td>${fmtTC(tc)}</td><td><b>${esc(h.name.toUpperCase())}</b><span class="tag">LIVE</span></td><td>${esc(h.role)} · ${esc(h.what)}${h.license ? ` · ${esc(h.license)}` : ''}</td><td>${esc(h.since)}→</td><td>${esc(h.features.join(', '))}.${h.duties.length ? ' ' + esc(h.duties.join(' · ')) + '.' : ''}${h.install ? ' ' + esc(h.install) : ''}</td></tr>`,
      );
      tc += 36;
    }

    for (const p of view.proof || []) {
      rows.push(
        `<tr><td>${fmtTC(tc)}</td><td><b>${esc([p.doc, p.section].filter(Boolean).join(' '))}</b></td><td>specification proof</td><td>single</td><td>${esc(proofSummary(p).replace(/^[^—]+—\s*/, ''))}</td></tr>`,
      );
      tc += 21;
    }

    for (const j of view.jobs) {
      const notes = j.notes?.length ? j.notes.join(' · ') : j.place ? `${j.place}` : '';
      rows.push(
        `<tr><td>${fmtTC(tc)}</td><td><b>${esc(j.title)}</b></td><td>${esc(jobHeader(j))}</td><td>${esc(j.when)}</td><td>${esc(notes)}</td></tr>`,
      );
      tc += 28;
    }

    const stackTxt = allStackItems(view).join(' · ');
    rows.push(
      `<tr class="ad"><td>${fmtTC(tc)}</td><td><b>AD BREAK · STACK</b></td><td colspan="3">${esc(stackTxt)}</td></tr>`,
    );
    tc += 15;
    const langTxt = view.languages
      .map(([n, l]) => `${langCode(n)} ${n} (${l})`)
      .join(' · ');
    const hyb = hybridLine(view);
    rows.push(
      `<tr class="ad"><td>${fmtTC(tc)}</td><td><b>LANGUAGE ID</b></td><td colspan="3">${esc(langTxt)}${hyb ? ` · broadcasting ${esc(hyb)} hybrid` : ''}</td></tr>`,
    );

    const css = `
#${ID}{background:#f3ecd9;font-family:'IBM Plex Mono',monospace;color:#1f1d1a}
#${ID} .top{display:flex;justify-content:space-between;align-items:flex-start;padding:28px 40px 8px}
#${ID} .st{font:400 44px/0.9 'Bebas Neue',sans-serif;letter-spacing:.02em}
#${ID} .st small{display:block;font:400 10.5px 'IBM Plex Mono',monospace;letter-spacing:.18em;margin-top:5px}
#${ID} .onair{background:#d01818;color:#fff;font:400 24px 'Bebas Neue',sans-serif;letter-spacing:.12em;padding:7px 16px;border-radius:6px;box-shadow:0 0 18px rgba(240,30,30,.75),inset 0 0 8px rgba(255,255,255,.35)}
#${ID} .dial{margin:4px 40px 0;height:54px;background:#1d1b18;border-radius:8px;position:relative;overflow:hidden}
#${ID} .dial span{position:absolute;bottom:7px;font-size:9.5px;color:#e9c46a}
#${ID} .dial i{position:absolute;bottom:22px;width:1px;background:#e9c46a}
#${ID} .needle{position:absolute;top:0;bottom:0;width:3px;background:#ff3b30;box-shadow:0 0 8px #ff3b30}
#${ID} table{width:714px;margin:12px 40px 0;border-collapse:collapse;font-size:10.4px}
#${ID} th{text-align:left;font-weight:600;border-bottom:2px solid #1f1d1a;padding:4px 5px;font-size:9.5px;letter-spacing:.12em}
#${ID} td{border-bottom:1px dashed #9a917e;padding:7.5px 5px;vertical-align:top;line-height:1.34;font-size:10.4px}
#${ID} tr.ad td{background:#e6dcc2}
#${ID} tr.live td{background:#ffe3df}
#${ID} .hand{font:700 18px 'Caveat',cursive;color:#c21b1b}
#${ID} .tag{display:inline-block;border:1px solid #1f1d1a;padding:0 4px;font-size:8.5px;margin-left:4px}
`;

    const body = `
  <div class="top">
    <div class="st">${esc(lastName(view.name).toUpperCase())} FM<small>${esc(view.role.toUpperCase())}${base ? ` · ${esc(base.toUpperCase())}` : ''}</small></div>
    <div class="onair">● ON AIR</div>
  </div>
  <div class="dial">${dialMarks}<div class="needle" style="left:91%"></div></div>
  <div style="margin:8px 40px 0;display:flex;justify-content:space-between;font-size:10.5px">
    <span>RUNDOWN · PROGRAMME: ${esc(view.name.toUpperCase())}</span><span>${esc(contactLine(view))}</span>
  </div>
  <table>
    <tr><th>TC</th><th>ITEM</th><th>SOURCE</th><th>DUR</th><th>NOTES</th></tr>
    ${rows.join('\n    ')}
  </table>
  <div class="abs hand" style="left:48px;top:972px;transform:rotate(-2.5deg)">↑ ${esc(h ? `${h.name} — live feed, no fade-out` : `${view.name} — live on air`)}</div>
  <div class="abs hand" style="left:48px;top:1016px;transform:rotate(-1.8deg)">${yrs} years on air (${minYear}–${maxYear}). Book the slot →</div>
  <svg class="abs" style="left:554px;top:988px" width="200" height="86" aria-hidden="true">
    <rect width="200" height="86" rx="8" fill="#1d1b18"/>
    <g>${vuBars}</g>
    <text x="100" y="79" fill="#e9c46a" font-size="9" text-anchor="middle" font-family="IBM Plex Mono">VU · SIGNAL / NOISE</text>
  </svg>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
