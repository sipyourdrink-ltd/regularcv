import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  contactLine,
  deriveSpan,
  esc,
  firstName,
  hybridLine,
  initials,
  jobFullText,
  jobHeader,
  languagesLine,
  lastName,
  proofSummary,
  shortBase,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'bayeux-embroidery';

interface SceneCaption {
  l1: string;
  l2: string;
}

function trunc(s: string | null | undefined, max: number): string {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return t.slice(0, Math.max(1, max - 1)).trimEnd() + '…';
}

function capUpper(s: string | null | undefined, max: number): string {
  return trunc(s, max).toUpperCase();
}

function buildTapestrySvg(captions: SceneCaption[], scrollLabel: string): string {
  const C = {
    ter: '#a94b2c', och: '#c99632', sag: '#7f9467', tea: '#4d7b74',
    ind: '#34416b', brn: '#3e2d22', buf: '#e2c68f', fle: '#ecd6af',
  } as const;
  type WoolKey = keyof typeof C;
  const dark: Record<WoolKey, string> = {
    ter: '#7d3218', och: '#9a6f1e', sag: '#5b6e47', tea: '#355b55',
    ind: '#222c4d', brn: '#2a1d15', buf: '#b99c62', fle: '#c9ad80',
  };
  let defs = '';
  for (const k of Object.keys(C) as WoolKey[]) {
    for (const rot of [0, 90]) {
      defs += `<pattern id="${ID}-w${k}${rot}" width="12" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})"><rect width="12" height="3" fill="${C[k]}"/><line x1="0" y1="2.6" x2="12" y2="2.6" stroke="${dark[k]}" stroke-width=".7" opacity=".75"/><line x1="6" y1="0" x2="6" y2="3" stroke="${dark[k]}" stroke-width=".5" opacity=".4"/></pattern>`;
    }
  }
  defs += `<pattern id="${ID}-sail" width="16" height="4" patternUnits="userSpaceOnUse"><rect width="8" height="4" fill="${C.och}"/><rect x="8" width="8" height="4" fill="${C.ter}"/></pattern>`;

  const W = (k: WoolKey, r = 0) => `url(#${ID}-w${k}${r})`;
  const ST = `stroke="${C.brn}" stroke-width="2" stroke-dasharray="3.2 1.4" stroke-linecap="round" stroke-linejoin="round"`;
  let g = '';
  const P = (d: string, fill = 'none', extra = '') => {
    g += `<path d="${d}" fill="${fill}" ${ST} ${extra}/>`;
  };
  const L = (x1: number, y1: number, x2: number, y2: number, col: string = C.brn, w = 2.2) => {
    g += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="${w}" stroke-dasharray="3.2 1.4" stroke-linecap="round"/>`;
  };
  const circ = (cx: number, cy: number, r: number, fill: string) => {
    g += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" ${ST}/>`;
  };
  const txt = (x: number, y: number, t: string, s = 11.5, col: string = C.ind) => {
    if (!t) return;
    g += `<text x="${x}" y="${y}" text-anchor="middle" font-family="Uncial Antiqua" font-size="${s}" fill="${col}" letter-spacing=".5">${esc(t)}</text>`;
  };
  const captionAt = (x: number, y: number, idx: number, max1: number, max2: number, size = 11) => {
    const c = captions[idx] || { l1: '', l2: '' };
    txt(x, y, capUpper(c.l1, max1), size);
    if (c.l2) txt(x, y + 15, capUpper(c.l2, max2), size);
  };

  function person(x: number, y: number, col: WoolKey = 'ter', pose = 'down', dir = 1, s = 1) {
    const X = (v: number) => x + v * s * dir;
    const Y = (v: number) => y - v * s;
    L(X(-5), y, X(-3), Y(35), C.brn, 2.4); L(X(5), y, X(3), Y(35), C.brn, 2.4);
    L(X(-5), y, X(-11), y, C.brn, 2.4); L(X(5), y, X(11), y, C.brn, 2.4);
    P(`M ${X(-10).toFixed(1)} ${Y(68).toFixed(1)} L ${X(10).toFixed(1)} ${Y(68).toFixed(1)} L ${X(15).toFixed(1)} ${Y(33).toFixed(1)} L ${X(-15).toFixed(1)} ${Y(33).toFixed(1)} Z`, W(col, 90));
    L(X(-12), Y(48), X(12), Y(48), C.brn, 1.6);
    const arm = (sx: number, ex: number, ey: number) => L(X(sx), Y(64), X(ex), Y(ey), C.brn, 2.6);
    arm(-8, -14, 42);
    if (pose === 'reach') arm(8, 30, 58);
    if (pose === 'up') arm(8, 22, 96);
    if (pose === 'down') arm(8, 14, 40);
    if (pose === 'hammer') {
      arm(8, 18, 90); L(X(18), Y(90), X(34), Y(104), C.brn, 2.2);
      P(`M ${X(30).toFixed(1)} ${Y(112).toFixed(1)} L ${X(42).toFixed(1)} ${Y(100).toFixed(1)} L ${X(36).toFixed(1)} ${Y(94).toFixed(1)} L ${X(24).toFixed(1)} ${Y(106).toFixed(1)} Z`, W('ind'));
    }
    circ(X(1), Y(78), 8 * s, W('fle'));
    P(`M ${X(-7).toFixed(1)} ${Y(80).toFixed(1)} Q ${X(-4).toFixed(1)} ${Y(90).toFixed(1)} ${X(6).toFixed(1)} ${Y(86).toFixed(1)}`, 'none', `stroke-width="3.4" stroke-dasharray="none"`);
    g += `<circle cx="${X(5).toFixed(1)}" cy="${Y(79).toFixed(1)}" r="${(1.2 * s).toFixed(1)}" fill="${C.brn}"/>`;
  }
  function rack(x: number, y: number) {
    P(`M ${x} ${y} V ${y - 92} H ${x + 44} V ${y}`, W('ind'));
    for (let i = 1; i < 6; i++) L(x + 3, y - 92 + i * 15, x + 41, y - 92 + i * 15, C.buf, 1.4);
    for (let i = 0; i < 6; i++) g += `<circle cx="${x + 9}" cy="${y - 85 + i * 15}" r="2.2" fill="${i % 2 ? C.och : C.ter}"/>`;
  }
  function tower(cx: number, y: number) {
    P(`M ${cx - 34} ${y} L ${cx} ${y - 150} L ${cx + 34} ${y}`, 'none', `stroke-width="2.6"`);
    for (let k = 0; k < 6; k++) {
      const t0 = k / 6, t1 = (k + 1) / 6;
      L(cx - 34 + 34 * t0, y - 150 * t0, cx + 34 - 34 * t1, y - 150 * t1, C.ter, 1.8);
      L(cx + 34 - 34 * t0, y - 150 * t0, cx - 34 + 34 * t1, y - 150 * t1, C.ter, 1.8);
    }
    circ(cx, y - 154, 5, W('och'));
    for (let k = 1; k <= 3; k++) P(`M ${cx + 8 + 10 * k} ${y - 170 - 6 * k} A ${16 * k} ${16 * k} 0 0 1 ${cx + 8 + 10 * k} ${y - 138 + 6 * k}`, 'none', `stroke="${C.tea}" stroke-width="2.4"`);
  }
  function note(x: number, y: number, col: string) {
    g += `<ellipse cx="${x}" cy="${y}" rx="6" ry="4.4" fill="${col}" transform="rotate(-20 ${x} ${y})" ${ST}/>`;
    L(x + 5, y - 1, x + 5, y - 24, C.brn, 2);
    P(`M ${x + 5} ${y - 24} q 9 4 8 12`, 'none');
  }
  function ship(x0: number, x1: number, y: number) {
    const m = (x0 + x1) / 2;
    const shieldCols: readonly WoolKey[] = ['och', 'ind', 'sag'];
    P(`M ${x0} ${y - 20} Q ${x0 + 14} ${y + 8} ${x0 + 50} ${y + 10} L ${x1 - 50} ${y + 10} Q ${x1 - 14} ${y + 8} ${x1} ${y - 20} L ${x1 - 20} ${y} L ${x0 + 20} ${y} Z`, W('ter'));
    for (let k = 0; k < 7; k++) circ(x0 + 34 + k * ((x1 - x0 - 68) / 6), y - 2, 5.5, W(shieldCols[k % 3] ?? 'och'));
    L(m, y - 2, m, y - 108, C.brn, 2.8);
    P(`M ${m - 42} ${y - 98} L ${m + 42} ${y - 98} L ${m + 50} ${y - 34} L ${m - 50} ${y - 34} Z`, `url(#${ID}-sail)`);
    L(m - 44, y - 98, m + 44, y - 98, C.brn, 3);
  }
  function waves(x0: number, x1: number, y: number) {
    for (let r = 0; r < 3; r++) {
      let d = `M ${x0} ${y + r * 7}`;
      for (let x = x0; x < x1; x += 16) d += ' q 4 -6 8 0 q 4 6 8 0';
      P(d, 'none', `stroke="${r % 2 ? C.ind : C.tea}" stroke-width="2.2"`);
    }
  }
  function gear(cx: number, cy: number, r: number, col: WoolKey = 'och') {
    let d = '';
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const rr = i % 2 ? r : r + 6;
      d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)} `;
    }
    P(d + 'Z', W(col)); circ(cx, cy, r * 0.35, W('brn'));
  }
  function gate(x: number, y: number) {
    P(`M ${x} ${y} V ${y - 110} h 8 v 8 h 8 v -8 h 8 v 8 h 8 v -8 h 4 V ${y}`, W('buf', 90));
    P(`M ${x + 86} ${y} V ${y - 110} h 8 v 8 h 8 v -8 h 8 v 8 h 8 v -8 h 4 V ${y}`, W('buf', 90));
    P(`M ${x + 36} ${y} V ${y - 70} Q ${x + 61} ${y - 104} ${x + 86} ${y - 70} V ${y}`, W('ter', 90));
    P(`M ${x + 44} ${y} V ${y - 66} Q ${x + 61} ${y - 90} ${x + 78} ${y - 66} V ${y} Z`, W('brn'));
    for (let k = 0; k < 4; k++) L(x + 48 + k * 9, y - 80, x + 48 + k * 9, y - 4, C.och, 1.6);
  }
  function tree(x: number, y0: number, y1: number) {
    const h = y1 - y0;
    P(`M ${x - 3} ${y1} C ${x - 6} ${y1 - h * 0.4}, ${x + 6} ${y1 - h * 0.6}, ${x} ${y0}`, 'none', `stroke-width="3.2"`);
    g += `<ellipse cx="${x}" cy="${y0 - 4}" rx="10" ry="8" fill="${W('ter')}" ${ST}/>`;
  }
  function spark(x: number, y: number, s = 6) {
    L(x - s, y, x + s, y, C.och, 2); L(x, y - s, x, y + s, C.och, 2);
  }
  function band(T: number) {
    const borderCols: readonly WoolKey[] = ['ind', 'ter', 'och'];
    g += `<rect x="24" y="${T}" width="746" height="248" fill="#efe4c9" opacity=".55"/>`;
    for (const [a, b] of [[T, T + 26], [T + 222, T + 248]] as const) {
      L(24, a, 770, a, C.ter, 2.4); L(24, b, 770, b, C.ter, 2.4);
      let i = 0;
      for (let x = 24; x < 770; x += 46) {
        L(x, a, x + (i % 2 ? 28 : 0), b, C.sag, 2);
        g += `<circle cx="${x + 23}" cy="${(a + b) / 2}" r="4" fill="${W(borderCols[i % 3] ?? 'ind')}"/>`;
        i++;
      }
    }
    L(24, T, 24, T + 248, C.ter, 2.4); L(770, T, 770, T + 248, C.ter, 2.4);
  }

  band(108); band(418); band(728);
  // Band 1: 2 scenes
  captionAt(213, 152, 0, 22, 22, 11.5);
  person(70, 314, 'ter', 'reach'); rack(108, 314); rack(164, 314);
  P('M 152 222 q 40 -26 86 4 q 30 16 52 -2', 'none', `stroke="${C.tea}" stroke-width="2.6"`);
  person(320, 314, 'sag', 'up', -1);
  for (let k = 0; k < 3; k++) spark(262 + k * 22, 268 - k * 14, 4);
  tree(400, 150, 314);
  captionAt(620, 152, 1, 20, 20, 11.5);
  person(440, 314, 'ind', 'up'); tower(516, 314);
  note(640, 224, C.ter); note(668, 206, C.och); note(700, 232, C.ter); note(726, 212, C.ind); person(728, 314, 'och', 'reach', -1);

  // Band 2: 3 scenes
  captionAt(148, 462, 2, 16, 16, 10.8);
  waves(34, 262, 600); ship(54, 244, 596); person(150, 592, 'ind', 'reach', 1, 0.62);
  tree(270, 462, 624);
  captionAt(400, 462, 3, 17, 17, 10.8);
  gear(356, 590, 20, 'och'); gear(408, 596, 14, 'ter'); gear(446, 584, 10, 'sag');
  person(498, 624, 'sag', 'reach', -1);
  tree(530, 462, 624);
  captionAt(649, 462, 4, 16, 16, 10.8);
  gate(626, 624); person(574, 624, 'ter', 'reach');
  circ(596, 566, 7, 'none'); L(603, 566, 626, 566, C.och, 3);

  // Band 3: 3 scenes
  captionAt(143, 772, 5, 16, 16, 10.8);
  person(84, 934, 'och', 'hammer');
  P('M 116 896 H 186 Q 204 896 212 904 Q 192 906 182 910 V 920 H 190 V 934 H 122 V 920 H 132 V 910 Q 118 908 116 896 Z', W('ind'));
  spark(168, 878, 6); spark(196, 866, 4); gear(220, 880, 11, 'sag');
  tree(260, 772, 934);
  captionAt(440, 772, 6, 24, 24, 11.2);
  person(288, 934, 'ind', 'up');
  const archCols: readonly WoolKey[] = ['sag', 'tea', 'och', 'sag', 'tea'];
  const archPeopleCols: readonly WoolKey[] = ['ter', 'ind', 'ter', 'ind', 'ter'];
  for (let k = 0; k < 5; k++) {
    const x = 314 + k * 32;
    P(`M ${x} 934 V 878 A 14 14 0 0 1 ${x + 28} 878 V 934`, W(archCols[k] ?? 'sag', 90));
    person(x + 14, 930, archPeopleCols[k] ?? 'ter', 'down', 1, 0.42);
  }
  P('M 524 854 L 560 860 L 596 854 L 596 890 L 560 896 L 524 890 Z', W('buf'));
  tree(620, 772, 934);
  captionAt(695, 772, 7, 11, 11, 10.5);
  P('M 642 846 H 738 V 914 H 642 Z', W('buf'));
  txt(690, 884, capUpper(scrollLabel, 9), 11, C.ter);

  return `<svg width="794" height="1123" viewBox="0 0 794 1123" aria-hidden="true"><defs>${defs}</defs><g>${g}</g></svg>`;
}

export const bayeuxEmbroideryTemplate: Template = {
  id: ID,
  name: 'The Embroidery',
  formula: 'Bayeux embroidery × Latin chronicle × career tapestry',
  kind: 'static',
  personal: false,
  fonts: ['Uncial Antiqua', 'Alegreya Sans'],
  slots: standardSlots(),
  render(view: CVView): string {
    const displayName = view.name?.trim() || 'Candidate';
    const role = view.role?.trim() || '';
    const summary = view.summary?.trim() || '';
    const h = view.highlight;
    const proofs = Array.isArray(view.proof) ? view.proof : [];
    const jobs = Array.isArray(view.jobs) ? view.jobs : [];
    const education = Array.isArray(view.education) ? view.education : [];
    const stackGroups = Array.isArray(view.stack?.groups) ? view.stack.groups : [];
    const stackItems = allStackItems(view);
    const languages = Array.isArray(view.languages) ? view.languages : [];
    const base = shortBase(view.base);
    const hyb = hybridLine(view);
    const contact = contactLine(view);
    const span = deriveSpan(view);
    const chrono = [...jobs].reverse();
    const firstCap = capUpper(firstName(displayName), 18);
    const lastCapRaw = capUpper(lastName(displayName), 18);
    const lastCap = lastCapRaw !== firstCap ? lastCapRaw : '';

    // Build all 8 SVG scene captions strictly from view (with neutral fallbacks for 0–5 jobs)
    const extraCaptions: SceneCaption[] = [];
    if (chrono.length === 0 && role) {
      extraCaptions.push({ l1: `HIC ${firstCap}`, l2: role });
    }
    if (base) {
      extraCaptions.push({ l1: 'SEDES', l2: base });
    }
    for (const g of stackGroups) {
      if (g.label?.trim()) {
        extraCaptions.push({ l1: 'ARS', l2: g.label.trim() });
      }
    }
    for (const ed of education) {
      if (ed.school?.trim()) {
        extraCaptions.push({ l1: ed.when?.trim() || 'SCHOLA', l2: ed.school.trim() });
      }
    }
    const neutralLatin: SceneCaption[] = [
      { l1: 'HISTORIA', l2: span },
      { l1: 'OPERA', l2: '' },
      { l1: 'ITER', l2: '' },
      { l1: 'LABOR', l2: '' },
      { l1: 'ARTES', l2: '' },
      { l1: 'CHRONICA', l2: '' },
    ];

    let extraIdx = 0;
    let neutralIdx = 0;
    const nextFallbackCaption = (): SceneCaption => {
      if (extraIdx < extraCaptions.length) return extraCaptions[extraIdx++]!;
      return neutralLatin[neutralIdx++ % neutralLatin.length]!;
    };

    const captions: SceneCaption[] = [];
    for (let i = 0; i < 6; i++) {
      const j = chrono[i];
      if (j) {
        captions.push({
          l1: j.when?.trim() || `ANNO ${i + 1}`,
          l2: j.org?.trim() || j.place?.trim() || j.title?.trim() || 'OPUS',
        });
      } else {
        captions.push(nextFallbackCaption());
      }
    }

    // Slot 6: highlight, else primary skill / role / summary
    if (h) {
      captions.push({
        l1: `OPUS · ${h.name}`,
        l2: [h.role, h.since].filter(Boolean).join(' · ') || 'CODEX',
      });
    } else if (view.stack?.primary?.trim()) {
      captions.push({
        l1: 'INSTRUMENTA',
        l2: view.stack.primary.trim(),
      });
    } else {
      captions.push({
        l1: 'SUMMA',
        l2: role || displayName,
      });
    }

    // Slot 7 & parchment scroll label: proof, else education, else span + initials
    let scrollLabel = initials(displayName);
    if (proofs.length > 0) {
      const p0 = proofs[0]!;
      const pTag = p0.section?.trim() || p0.doc?.trim() || 'LEX';
      captions.push({ l1: 'PROBATA', l2: pTag });
      scrollLabel = pTag;
    } else if (education.length > 0) {
      const ed0 = education[0]!;
      captions.push({ l1: 'SCHOLA', l2: ed0.when?.trim() || ed0.school?.trim() || 'LEX' });
      scrollLabel = initials(ed0.school || displayName);
    } else {
      captions.push({ l1: 'FINIS', l2: span });
    }

    const glBoxes: { style: string; html: string }[] = [
      { style: 'left:34px;top:360px;width:360px', html: '' },
      { style: 'left:410px;top:360px;width:352px', html: '' },
      { style: 'left:34px;top:670px;width:228px', html: '' },
      { style: 'left:278px;top:670px;width:246px', html: '' },
      { style: 'left:538px;top:670px;width:224px', html: '' },
      { style: 'left:34px;top:980px;width:220px', html: '' },
      { style: 'left:268px;top:980px;width:346px', html: '' },
      { style: 'left:628px;top:980px;width:136px', html: '' },
    ];

    chrono.slice(0, 6).forEach((j, i) => {
      const hasHeader = Boolean(j.org || j.place);
      glBoxes[i]!.html = hasHeader
        ? `<b>${esc(j.when)}.</b> ${esc(jobHeader(j))} — ${esc(jobFullText(j))}.`
        : `<b>${esc(j.when)}.</b> ${esc(jobFullText(j))}.`;
    });
    if (chrono.length === 0 && (role || summary)) {
      glBoxes[0]!.html = `<b>${esc(displayName)}.</b> ${esc([role, summary].filter(Boolean).join(' — '))}`;
    }
    if (h) {
      glBoxes[6]!.html = `<b>${esc(h.since)} →.</b> <b>${esc(h.name)}</b> (${esc(h.role)}${h.license ? `, ${esc(h.license)}` : ''}): ${esc(h.what)}${h.features.length ? ` — ${esc(h.features.join(', '))}` : ''}.${h.duties.length ? ' ' + esc(h.duties.join(', ')) + '.' : ''}`;
    } else if (summary) {
      glBoxes[6]!.html = `<b>Summary.</b> ${esc(summary)}`;
    }
    if (proofs.length) {
      glBoxes[7]!.html = `<b>Proof.</b> ${proofs.map((p) => esc(proofSummary(p))).join(' · ')}.`;
    } else if (education.length > 0) {
      const ed0 = education[0]!;
      glBoxes[7]!.html = `<b>Education.</b> ${esc(ed0.school)}${ed0.when ? ` (${esc(ed0.when)})` : ''}${ed0.what ? ` — ${esc(ed0.what)}` : ''}.`;
    }

    const glossHtml = glBoxes
      .filter((b) => b.html)
      .map((b) => `<div class="gl" style="${b.style}">${b.html}</div>`)
      .join('\n  ');

    const headParts = [
      role ? `${displayName} — ${role}` : displayName,
      base,
      contact,
    ].filter(Boolean);

    const footerHeading = languages.length
      ? `LINGUAE · ${languages.map(([n]) => n.toUpperCase()).join(' · ')}`
      : `CHRONICA · ${span}`;
    const footerLineParts: string[] = [];
    const langText = languagesLine(view);
    if (langText) footerLineParts.push(esc(langText));
    if (stackItems.length) footerLineParts.push(`<b>Instrumenta:</b> ${esc(stackItems.join(', '))}`);
    if (hyb) footerLineParts.push(`hybrid: ${esc(hyb)}`);

    const css = `
#${ID}{background:#e8dbbf;color:#3e2d22;font-family:'Alegreya Sans',sans-serif}
#${ID}:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(110,80,40,.07) 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,rgba(110,80,40,.06) 0 1px,transparent 1px 3px);pointer-events:none}
#${ID} svg{position:absolute;left:0;top:0}
#${ID} .hd{position:absolute;left:24px;right:24px;top:22px;text-align:center;overflow:hidden}
#${ID} .hd h1{font:400 32px/1 'Uncial Antiqua',serif;color:#34416b;letter-spacing:.06em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${ID} .hd h1 span{color:#a94b2c}
#${ID} .hd p{font:italic 12px 'Alegreya Sans',sans-serif;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${ID} .gl{position:absolute;max-height:54px;overflow:hidden;font:italic 10px/1.33 'Alegreya Sans',sans-serif;color:#4a3828;overflow-wrap:break-word}
#${ID} .gl b{font-style:normal;font-weight:700;color:#a94b2c}
#${ID} .ft{position:absolute;left:28px;right:28px;top:1036px;max-height:80px;overflow:hidden;font-size:10.1px;line-height:1.4;text-align:center;overflow-wrap:break-word}
#${ID} .ft .la{font:400 12px 'Uncial Antiqua',serif;color:#34416b;letter-spacing:.04em}
#${ID} .ft i{color:#6a5640}
`;

    const body = `
${buildTapestrySvg(captions, scrollLabel)}
  <div class="hd"><h1>HIC <span>${esc(firstCap)}</span>${lastCap ? ` ${esc(lastCap)}` : ''}</h1><p>${headParts.map(esc).join(' · ')}</p></div>
  ${glossHtml}
  <div class="ft">
    <div class="la">${esc(footerHeading)}</div>
    ${footerLineParts.join(' · ')}${summary ? `<br><i>${esc(summary)}</i>` : ''}
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
