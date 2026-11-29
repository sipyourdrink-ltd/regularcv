import type { CVView, Template } from '../types.js';
import {
  contactLine,
  deriveYears,
  esc,
  hybridLine,
  jobFullText,
  jobHeader,
  languagesLine,
  proofSummary,
  roman,
  shortBase,
  stackGroupByIndex,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'score-opus';

const TEMPI = [
  'Allegro',
  'Andante',
  'Scherzo',
  'Adagio',
  'Presto',
  'Maestoso',
  'Finale',
];
const DYNAMICS = ['p', 'mp', 'mf', 'f', 'f', 'ff', 'fff'];

function pickNotes(text: string, fallback: string[]): string[] {
  const tokens = text
    .split(/[^A-Za-z0-9/.#+§-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && t.length <= 13);
  const uniq: string[] = [];
  for (const t of tokens) {
    if (!uniq.some((u) => u.toLowerCase() === t.toLowerCase())) uniq.push(t);
    if (uniq.length >= 7) break;
  }
  return uniq.length >= 2 ? uniq : fallback;
}

function renderStaff(notes: string[], mi: number, dyn: string): string {
  const W = 682;
  const H = 56;
  let s = `<svg width="${W}" height="${H}" aria-hidden="true">`;
  for (let l = 0; l < 5; l++) {
    s += `<line x1="0" x2="${W}" y1="${13 + l * 6.5}" y2="${13 + l * 6.5}" stroke="#141414" stroke-width=".8"/>`;
  }
  s += `<line x1="0" x2="0" y1="13" y2="39" stroke="#141414" stroke-width="1.5"/><line x1="${W - 1}" x2="${W - 1}" y1="13" y2="39" stroke="#141414" stroke-width="2.5"/>`;
  s += `<text x="6" y="36" font-size="28" font-family="serif">𝄞</text><text x="38" y="25" font-size="11" font-weight="700">${mi + 3}</text><text x="38" y="38" font-size="11" font-weight="700">4</text>`;
  const step = (W - 84) / Math.max(1, notes.length);
  notes.forEach((n, i) => {
    const x = 70 + i * step + step / 2;
    const pos = [3, 1, 4, 2, 0, 3, 1, 5][(i + mi * 2) % 8] ?? 3;
    const y = 13 + pos * 3.2 + 6;
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4.8" ry="3.4" transform="rotate(-20 ${x.toFixed(1)} ${y.toFixed(1)})" fill="#141414"/><line x1="${(x + 4.4).toFixed(1)}" x2="${(x + 4.4).toFixed(1)}" y1="${y.toFixed(1)}" y2="${(y - 20).toFixed(1)}" stroke="#141414" stroke-width="1.1"/>`;
    s += `<text x="${x.toFixed(1)}" y="${H - 3}" font-size="8.6" font-style="italic" text-anchor="middle">${esc(n)}</text>`;
    if (i % 2 === 1 && i < notes.length - 1) {
      s += `<line x1="${(x + step / 2).toFixed(1)}" x2="${(x + step / 2).toFixed(1)}" y1="13" y2="39" stroke="#141414" stroke-width=".8"/>`;
    }
  });
  s += `<text x="${W - 28}" y="11" font-size="11.5" font-weight="700" font-style="italic">${esc(dyn)}</text></svg>`;
  return s;
}

export const scoreOpusTemplate: Template = {
  id: ID,
  name: 'Score · Opus',
  formula: 'Chamber music score × engraved musical staves × movements',
  kind: 'static',
  personal: false,
  fonts: ['Libre Baskerville'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const base = shortBase(view.base);
    const yrs = deriveYears(view);
    const proofs = view.proof || [];
    const chrono = [...view.jobs].reverse();

    interface Movement {
      title: string;
      when: string;
      cap: string;
      dyn: string;
      notes: string[];
    }
    const mvts: Movement[] = [];
    // Compress up to 5-6 movements cleanly so page fits A4 1123px
    if (chrono.length <= 5) {
      chrono.forEach((j, i) => {
        const cap = `${jobHeader(j)} — ${jobFullText(j)}.`;
        mvts.push({
          title: `${roman(i + 1)}. ${TEMPI[i % TEMPI.length]}`,
          when: j.when,
          cap,
          dyn: DYNAMICS[i % DYNAMICS.length] ?? 'mf',
          notes: pickNotes(cap, [jobHeader(j).slice(0, 10), j.when]),
        });
      });
    } else {
      // Combine earliest two if >5 jobs so all jobs + highlight finale fit cleanly on 1 page
      const early = chrono.slice(0, 2);
      const earlyCap = early.map((j) => `${j.when}, ${jobHeader(j)}: ${jobFullText(j)}`).join('; ') + '.';
      mvts.push({
        title: `I. ${TEMPI[0]}`,
        when: `${early[0]?.when ?? ''} / ${early[1]?.when ?? ''}`,
        cap: earlyCap,
        dyn: 'p',
        notes: pickNotes(earlyCap, ['opening', 'prelude']),
      });
      chrono.slice(2).forEach((j, idx) => {
        const cap = `${jobHeader(j)} — ${jobFullText(j)}.`;
        mvts.push({
          title: `${roman(idx + 2)}. ${TEMPI[(idx + 1) % TEMPI.length]}`,
          when: j.when,
          cap,
          dyn: DYNAMICS[(idx + 1) % DYNAMICS.length] ?? 'mf',
          notes: pickNotes(cap, [jobHeader(j).slice(0, 10), j.when]),
        });
      });
    }

    if (h || proofs.length) {
      const finNum = roman(mvts.length + 1);
      const parts: string[] = [];
      if (h) {
        parts.push(
          `${h.name} (${h.role}, ${h.what}${h.license ? `, ${h.license}` : ''}): ${h.features.join(', ')}${h.duties.length ? '; ' + h.duties.join(', ') : ''}.`,
        );
      }
      if (proofs.length) {
        parts.push(`Cadenza: ${proofs.map(proofSummary).join('; ')}.`);
      }
      const finNotes = h
        ? [
            ...h.features.slice(0, 6).map((f) => f.split(/\s+/)[0] ?? ''),
            ...(proofs[0] ? [proofs[0].doc.split(/\s+/)[0] ?? ''] : []),
          ].filter(Boolean)
        : ['cadenza', 'finale'];
      mvts.push({
        title: `${finNum}. Finale${h ? `: ${h.name}` : ''}`,
        when: h ? `${h.since} →` : '',
        cap: parts.join(' '),
        dyn: 'ff',
        notes: finNotes.slice(0, 8),
      });
    }

    const mvtsHtml = mvts
      .map(
        (m, mi) =>
          `<div class="mv"><div class="tt">${esc(m.title)}${m.when ? ` <i>— ${esc(m.when)}</i>` : ''}</div><div class="cap">${esc(m.cap)}</div>${renderStaff(m.notes, mi, m.dyn)}</div>`,
      )
      .join('\n  ');

    const g0 = stackGroupByIndex(view, 0);
    const g1 = stackGroupByIndex(view, 1);
    const g2 = stackGroupByIndex(view, 2);
    const g0Items = view.stack.primary && !g0.items.includes(view.stack.primary)
      ? [`${view.stack.primary} (primo)`, ...g0.items]
      : g0.items;
    const hyb = hybridLine(view, ' · ');

    const css = `
#${ID}{background:#fbf8f0;font-family:'Libre Baskerville',serif;color:#141414}
#${ID} h1{font:400 13px 'Libre Baskerville',serif;letter-spacing:.35em;text-transform:uppercase;text-align:center;padding-top:28px}
#${ID} h2{font:400 italic 36px/1.05 'Libre Baskerville',serif;text-align:center;margin-top:6px}
#${ID} .by{display:flex;justify-content:space-between;padding:9px 56px 0;font-size:10.5px;font-style:italic}
#${ID} .sum{margin:6px 56px 0;font-size:10.5px;line-height:1.38;text-align:center;color:#333}
#${ID} .mv{margin:0 56px;position:relative}
#${ID} .mv .tt{font:700 11.5px 'Libre Baskerville',serif;margin-top:10px}
#${ID} .mv .tt i{font-weight:400}
#${ID} .mv .cap{font-size:10px;line-height:1.35;margin-top:2px;color:#333}
#${ID} svg text{font-family:'Libre Baskerville',serif}
`;

    const body = `
  <h1>${esc(view.name)}</h1>
  <h2>Opus ${yrs} for Systems &amp; Orchestra</h2>
  <div style="text-align:center;font-size:11.5px;margin-top:5px">${esc(view.role)}${base ? ` · ${esc(base)}` : ''} · ${esc(contactLine(view))}</div>
  <div class="sum">${esc(view.summary)}</div>
  <div class="by"><span>Tempo: deterministic (♩ = replayable)</span><span>${esc(h ? `Conducted by ${h.name}` : `Performed in ${base || 'concert'}`)}</span></div>
  ${mvtsHtml}
  <div class="mv" style="margin-top:12px;border-top:1px solid #141414;padding-top:9px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;font-size:10px;line-height:1.4">
    <div><b>${esc(g1.label)}</b><br>${esc(g1.items.join(', '))}</div>
    <div><b>${esc(g0.label)}</b><br>${esc(g0Items.join(', '))}</div>
    <div><b>${esc(g2.label)}</b><br>${esc(g2.items.join(', '))}</div>
  </div>
  <div class="mv" style="font-size:10px;margin-top:8px;font-style:italic;display:flex;justify-content:space-between"><span>Libretto in ${esc(languagesLine(view, ', ', 'paren'))}</span><span>${hyb ? `Performed ${esc(hyb)}` : esc(base)}</span></div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
