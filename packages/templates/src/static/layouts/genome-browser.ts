import type { CVView, Template } from '../types.js';
import {
  careerBounds,
  contactLine,
  esc,
  extractYears,
  hybridLine,
  initials,
  jobFullText,
  jobHeader,
  langCode,
  lastName,
  proofSummary,
  shortBase,
  stackGroupByIndex,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'genome-browser';

function geneCode(label: string, idx: number): string {
  const clean = label.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return (clean.slice(0, 5) || `GENE${idx + 1}`) + (clean.length < 4 ? String(idx + 1) : '');
}

export const genomeBrowserTemplate: Template = {
  id: ID,
  name: 'Genome Browser',
  formula: 'bioinformatics × genealogy × biography',
  kind: 'static',
  personal: false,
  fonts: ['IBM Plex Sans', 'IBM Plex Mono'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const proofs = view.proof || [];
    const base = shortBase(view.base);
    const hyb = hybridLine(view);
    const { minYear, maxYear } = careerBounds(view);
    const spanY = Math.max(1, maxYear - minYear + 0.9);
    const assembly = `GR${lastName(view.name).replace(/[^A-Za-z]/g, '') || 'CV'}`;
    const sampleId = `${initials(view.name)}-1`;
    const chrono = [...view.jobs].reverse();

    // Pure SVG browser tracks
    const X0 = 128;
    const X1 = 770;
    const yr = (y: number) => X0 + ((y - minYear) / spanY) * (X1 - X0);
    const NAVY = '#263b78';
    const GREEN = '#1d8a52';
    let svg = '';

    // Left track labels
    svg += `<rect x="20" y="132" width="100" height="470" fill="#f1f4f8"/><line x1="120" y1="132" x2="120" y2="602" stroke="#d5dbe5"/>`;
    const tl = (y: number, t: string, s: string) => {
      svg += `<text x="28" y="${y}" font-size="10.5" font-weight="600" fill="#263652">${esc(t)}</text><text x="28" y="${y + 12}" font-size="9" fill="#6b7a90">${esc(s)}</text>`;
    };
    tl(150, `chr${maxYear}`, 'ideogram');
    tl(196, 'Position', 'years');
    tl(232, 'Careers', `RefSeq · ${view.jobs.length + (h ? 1 : 0)} genes`);
    tl(478, 'Zoom', String(maxYear));

    // Ideogram
    const iy = 140;
    const ih = 16;
    const cenY = minYear + spanY * 0.4;
    const cen = yr(cenY);
    const bandColors = ['#555', '#ddd', '#999', '#e6e6e6', '#6a6a6a', '#d4d4d4', '#8a8a8a', '#222'];
    for (let i = 0; i < 8; i++) {
      const a = minYear + (i * spanY) / 8;
      const b = minYear + ((i + 1) * spanY) / 8;
      svg += `<rect x="${yr(a).toFixed(1)}" y="${iy}" width="${(yr(b) - yr(a)).toFixed(1)}" height="${ih}" fill="${bandColors[i]}"/>`;
      svg += `<text x="${((yr(a) + yr(b)) / 2).toFixed(1)}" y="${iy + 29}" text-anchor="middle" font-size="8" fill="#6b7a90">${i < 3 ? 'p' : 'q'}${11 + i * 3}</text>`;
    }
    svg += `<path d="M ${cen - 7} ${iy} L ${cen} ${iy + ih / 2} L ${cen - 7} ${iy + ih} Z M ${cen + 7} ${iy} L ${cen} ${iy + ih / 2} L ${cen + 7} ${iy + ih} Z" fill="#fff"/>`;
    svg += `<rect x="${X0 - 2}" y="${iy - 2}" width="${X1 - X0 + 4}" height="${ih + 4}" fill="none" stroke="#e02020" stroke-width="1.6"/>`;

    // Ruler & vertical grid
    svg += `<line x1="${X0}" y1="200" x2="${X1}" y2="200" stroke="#333"/>`;
    const stepYr = spanY > 12 ? 2 : 1;
    for (let y = minYear; y <= maxYear; y++) {
      const x = yr(y);
      svg += `<line x1="${x.toFixed(1)}" y1="200" x2="${x.toFixed(1)}" y2="${y % stepYr === 0 ? 207 : 204}" stroke="#333"/>`;
      if (y % stepYr === 0) {
        svg += `<text x="${x.toFixed(1)}" y="218" text-anchor="middle" font-size="9" fill="#333" font-family="IBM Plex Mono">${y}</text>`;
        svg += `<line x1="${x.toFixed(1)}" y1="224" x2="${x.toFixed(1)}" y2="430" stroke="#eef1f5"/>`;
      }
    }

    // RefSeq gene models for jobs
    chrono.forEach((j, idx) => {
      const ys = extractYears(j.when);
      const y0 = ys[0] ?? minYear;
      const y1 = ys[1] ?? Math.min(maxYear + 0.8, y0 + 0.85);
      const row = idx % 3;
      const y = 248 + row * 52;
      const x0 = Math.max(X0, yr(y0));
      const x1 = Math.min(X1 - 6, Math.max(x0 + 18, yr(Math.max(y1, y0 + 0.6))));
      const col = NAVY;
      const sym = geneCode(j.org || j.place || j.title, idx);
      svg += `<line x1="${x0.toFixed(1)}" y1="${y}" x2="${x1.toFixed(1)}" y2="${y}" stroke="${col}" stroke-width="1.4"/>`;
      const exons = Math.max(1, Math.min(5, (j.notes?.length || 1) + 1));
      const w = (x1 - x0) / (exons * 1.6);
      for (let e = 0; e < exons; e++) {
        const ex = x0 + ((e + 0.3) * (x1 - x0)) / exons;
        svg += `<rect x="${ex.toFixed(1)}" y="${y - 6}" width="${Math.max(w, 3).toFixed(1)}" height="12" fill="${col}"/>`;
      }
      const alignRight = x0 > 540;
      svg += `<text x="${alignRight ? (x0 - 6).toFixed(1) : x0.toFixed(1)}" y="${alignRight ? y + 4 : y - 10}" text-anchor="${alignRight ? 'end' : 'start'}" font-size="10" font-style="italic" font-weight="700" fill="${col}">${esc(sym)}</text>`;
      const subW = Math.min(230, Math.max(150, x1 - x0 + 50));
      const foX = alignRight ? Math.max(X0, x1 - subW) : Math.min(X1 - subW, x0);
      svg += `<foreignObject x="${foX.toFixed(1)}" y="${y + 7}" width="${subW.toFixed(0)}" height="36"><div xmlns="http://www.w3.org/1999/xhtml" style="font:8.6px/1.2 'IBM Plex Sans',sans-serif;color:#4a5568;text-align:${alignRight ? 'right' : 'left'}">${esc(j.when)} · ${esc(jobHeader(j))}: ${esc(jobFullText(j).slice(0, 92))}</div></foreignObject>`;
    });

    // Highlight gene on row 3
    if (h) {
      const hy = extractYears(h.since)[0] ?? maxYear;
      const x0 = Math.max(X0, yr(hy));
      const x1 = X1 - 6;
      const y = 406;
      svg += `<line x1="${x0.toFixed(1)}" y1="${y}" x2="${x1.toFixed(1)}" y2="${y}" stroke="${GREEN}" stroke-width="1.6"/>`;
      svg += `<rect x="${x0.toFixed(1)}" y="${y - 6}" width="${Math.max(14, x1 - x0).toFixed(1)}" height="12" fill="${GREEN}"/>`;
      svg += `<text x="${(x0 - 6).toFixed(1)}" y="${y + 4}" text-anchor="end" font-size="10" font-style="italic" font-weight="700" fill="${GREEN}">${esc(geneCode(h.name, 9))}</text>`;
    }

    // Zoom connector & zoom panel
    const zx0 = Math.max(X0, yr(maxYear));
    const zx1 = X1;
    svg += `<rect x="${zx0.toFixed(1)}" y="224" width="${Math.max(18, zx1 - zx0).toFixed(1)}" height="206" fill="#fff3b0" opacity=".55"/>`;
    svg += `<path d="M ${zx0.toFixed(1)} 430 L ${X0} 452 M ${zx1.toFixed(1)} 430 L ${X1} 452" stroke="#c9a400" stroke-dasharray="3 3" fill="none"/>`;
    svg += `<rect x="${X0}" y="452" width="${X1 - X0}" height="146" fill="#fffbe6" stroke="#e9d77a"/>`;
    const mo = (m: number) => X0 + 12 + (m / 11) * (X1 - X0 - 24);
    const months = 'JFMAMJJASOND';
    for (let m = 0; m < 12; m++) {
      svg += `<text x="${mo(m).toFixed(1)}" y="468" text-anchor="middle" font-size="9" fill="#7a6a1a" font-family="IBM Plex Mono">${months[m]}</text><line x1="${mo(m).toFixed(1)}" y1="472" x2="${mo(m).toFixed(1)}" y2="592" stroke="#f1e7b8"/>`;
    }
    // Latest job in zoom
    const jTop = view.jobs[0];
    if (jTop) {
      svg += `<line x1="${mo(0).toFixed(1)}" y1="492" x2="${mo(6).toFixed(1)}" y2="492" stroke="${NAVY}" stroke-width="1.4"/><rect x="${(mo(0) + 4).toFixed(1)}" y="486" width="${(mo(6) - mo(0) - 8).toFixed(1)}" height="12" fill="${NAVY}"/>`;
      svg += `<text x="${(mo(0) + 10).toFixed(1)}" y="496" font-size="9" fill="#fff">${esc(jobHeader(jTop))} · ${esc(jTop.title)} (${esc(jTop.when)})</text>`;
    }
    // Highlight features as exons in zoom
    if (h) {
      const yz = 548;
      svg += `<line x1="${mo(2).toFixed(1)}" y1="${yz}" x2="${X1 - 6}" y2="${yz}" stroke="${GREEN}" stroke-width="1.6"/>`;
      const feats = h.features.slice(0, 8);
      const fw = (X1 - 24 - mo(2)) / Math.max(1, feats.length);
      feats.forEach((f, i) => {
        const x = mo(2) + 4 + i * fw;
        svg += `<rect x="${x.toFixed(1)}" y="${yz - 8}" width="${Math.max(18, fw - 8).toFixed(1)}" height="16" fill="${GREEN}" rx="1"/>`;
        svg += `<text x="${(x + (fw - 8) / 2).toFixed(1)}" y="${yz + 4}" text-anchor="middle" font-size="7.6" fill="#fff">${esc(f.slice(0, 11))}</text>`;
      });
      svg += `<text x="${mo(2).toFixed(1)}" y="${yz - 14}" font-size="10.2" font-style="italic" font-weight="700" fill="${GREEN}">${esc(geneCode(h.name, 9))} · ${esc(h.name)} (${esc(h.since)} → present)</text>`;
    }
    // Proof lollipops
    const lollies: [string, string][] = [];
    for (const p of proofs) {
      lollies.push([[p.doc, p.section].filter(Boolean).join(' '), '#c0392b']);
      if (typeof p.count === 'number') lollies.push([`${p.count} merged PRs`, '#d35400']);
      if (p.extra) lollies.push([p.extra.slice(0, 16), '#d35400']);
    }
    for (const d of (h?.duties || []).slice(-2)) lollies.push([d.slice(0, 16), '#2c6fbb']);
    lollies.slice(0, 5).forEach(([t, c], i) => {
      const x = mo(3.5) + i * ((X1 - 56 - mo(3.5)) / Math.max(1, Math.min(5, lollies.length)));
      svg += `<line x1="${x.toFixed(1)}" y1="556" x2="${x.toFixed(1)}" y2="574" stroke="${c}" stroke-width="1.2"/><circle cx="${x.toFixed(1)}" cy="577" r="4" fill="${c}"/><text x="${(x + 7).toFixed(1)}" y="581" font-size="8.6" fill="${c}" font-weight="600">${esc(t)}</text>`;
    });
    svg += `<rect x="20" y="132" width="750" height="470" fill="none" stroke="#d5dbe5"/>`;
    svg += `<text x="24" y="620" font-size="9.6" fill="#6b7a90">Introns are the gaps, exons the work that was expressed. Every exon maps to a line of the CV; nothing is imputed.</text>`;

    // GO Annotation columns from view.stack.groups
    const g0 = stackGroupByIndex(view, 0);
    const g1 = stackGroupByIndex(view, 1);
    const g2 = stackGroupByIndex(view, 2);
    const g0Items = view.stack.primary && !g0.items.includes(view.stack.primary)
      ? [`${view.stack.primary} (primary)`, ...g0.items]
      : g0.items;
    const goList = (prefix: string, items: string[]) =>
      items.map((it, i) => `<code>${prefix}${String(i + 1).padStart(2, '0')}</code>${esc(it)}`).join('<br>');

    const alleleChips = view.languages
      .map(([n, l]) => `<span class="chip"><i>${esc(langCode(n))}</i>${esc(n)} · ${esc(l)}</span>`)
      .join('');

    const css = `
#${ID}{background:#fff;color:#1d2433;font-family:'IBM Plex Sans',sans-serif}
#${ID} .app{position:absolute;left:0;right:0;top:0;height:40px;background:#263652;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 20px;font-size:12px}
#${ID} .app b{font-size:14px;letter-spacing:.02em}
#${ID} .app .q{background:#fff;color:#263652;border-radius:4px;padding:4px 10px;font:500 11px 'IBM Plex Mono',monospace;min-width:270px}
#${ID} .app .q span{float:right;background:#3f7d5a;color:#fff;border-radius:3px;padding:0 6px;margin-right:-6px}
#${ID} .ttl{position:absolute;left:20px;right:20px;top:48px}
#${ID} .ttl h1{font:700 24px/1.1 'IBM Plex Sans',sans-serif}
#${ID} .ttl p{font-size:11.6px;color:#4a5568;margin-top:3px}
#${ID} svg{position:absolute;left:0;top:0}
#${ID} svg text{font-family:'IBM Plex Sans',sans-serif}
#${ID} .panel{position:absolute;left:20px;right:20px;border:1px solid #d5dbe5;border-radius:4px;background:#fff}
#${ID} .panel h4{font:600 10px 'IBM Plex Sans',sans-serif;text-transform:uppercase;letter-spacing:.12em;color:#5a6b85;background:#f1f4f8;border-bottom:1px solid #d5dbe5;padding:4px 10px}
#${ID} .go{display:grid;grid-template-columns:1fr 1fr 1fr;gap:0}
#${ID} .go>div{padding:6px 9px;font-size:10px;line-height:1.42;border-right:1px solid #e4e8ef}
#${ID} .go>div:last-child{border-right:none}
#${ID} .go b{display:block;font-size:10px;color:#263652;margin-bottom:2px}
#${ID} .go code{font:500 9px 'IBM Plex Mono',monospace;color:#7a8aa3;margin-right:4px}
#${ID} .al{display:flex;gap:8px;padding:7px 10px;font-size:10.5px;align-items:center;flex-wrap:wrap}
#${ID} .chip{border:1px solid #c9d2df;border-radius:12px;padding:2.5px 9px;font-size:10.5px}
#${ID} .chip i{font-style:normal;font-weight:700;margin-right:4px}
#${ID} .card{display:grid;grid-template-columns:1.35fr 1fr;gap:14px;padding:8px 11px;font-size:10.5px;line-height:1.42}
#${ID} .card .gn{font:700 15px 'IBM Plex Sans',sans-serif;color:#1d7a4a}
#${ID} .card dl{display:grid;grid-template-columns:80px 1fr;row-gap:2px;font-size:10px}
#${ID} .card dt{color:#6b7a90}
`;

    const body = `
  <div class="app"><b>Genome Browser</b><div class="q">chr${maxYear}:${minYear},000-${maxYear},999 <span>go</span></div><span>Assembly: <b style="font-size:12px">${esc(assembly)}</b> (${maxYear})</span></div>
  <div class="ttl"><h1>${esc(view.name)}</h1><p>${esc(view.role)} · sample ${esc(sampleId)}${base ? ` · ${esc(base)}` : ''} · ${esc(contactLine(view))}</p></div>
  <svg width="794" height="630" viewBox="0 0 794 630">${svg}</svg>
  <div class="panel" style="top:632px">
    <h4>Gene Ontology annotations (curated)</h4>
    <div class="go">
      <div><b>Biological process · ${esc(g1.label)}</b>${goList('CV:00', g1.items)}</div>
      <div><b>Molecular function · ${esc(g0.label)}</b>${goList('CV:01', g0Items)}</div>
      <div><b>Cellular component · ${esc(g2.label)}</b>${goList('CV:02', g2.items)}</div>
    </div>
  </div>
  <div class="panel" style="top:814px"><h4>Alleles · languages</h4>
    <div class="al">${alleleChips}${hyb ? `<span style="color:#6b7a90">· expressed hybrid in ${esc(hyb)}${base ? `; base ${esc(base)}` : ''}</span>` : ''}</div>
  </div>
  <div class="panel" style="top:884px;bottom:18px"><h4>Gene card · selected: ${esc(h ? geneCode(h.name, 9) : sampleId)}</h4>
    <div class="card">
      <div><span class="gn"><i>${esc(h ? geneCode(h.name, 9) : sampleId)}</i> · ${esc(h?.name || view.name)}</span><br>
      ${h ? `${esc(h.what)}: ${esc(h.features.join(', '))}. ${esc(h.role)} since ${esc(h.since)}: ${esc(h.duties.join(', '))}.<br>` : ''}
      <b>Summary:</b> ${esc(view.summary)}</div>
      <dl>
        <dt>Location</dt><dd>chr${maxYear} (${esc(h ? `${h.since} →` : `${minYear}–${maxYear}`)})</dd>
        ${h?.license ? `<dt>Licence</dt><dd>${esc(h.license)}</dd>` : ''}
        ${h?.install ? `<dt>Install</dt><dd style="font-family:'IBM Plex Mono';font-size:9.6px">${esc(h.install)}</dd>` : ''}
        ${proofs.length ? `<dt>Reference</dt><dd>${proofs.map((p) => esc(proofSummary(p))).join('; ')}</dd>` : ''}
        ${h?.url ? `<dt>Link</dt><dd>${esc(h.url)}</dd>` : ''}
      </dl>
    </div>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
