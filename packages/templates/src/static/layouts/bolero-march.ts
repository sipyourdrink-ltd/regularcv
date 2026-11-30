import type { CVView, RenderOptions, Template } from '../types.js';
import {
  contactLine,
  deriveSpan,
  esc,
  extractYears,
  fnv1a,
  hybridLine,
  languagesLine,
  mulberry32,
  proofSummary,
  roman,
  standardSlots,
  toCyrillicInitials,
  wrapFragment,
} from '../helpers.js';

const ID = 'bolero-march';

const DYNAMICS_LADDER = ['pp', 'p', 'mp', 'mf', 'f', 'ff'] as const;

function safeGroundedSpan(view: CVView): string {
  if (view.span && view.span.trim()) return view.span.trim();
  const ys: number[] = [];
  if (view.highlight?.since) ys.push(...extractYears(view.highlight.since));
  for (const j of view.jobs) ys.push(...extractYears(j.when));
  for (const ed of view.education ?? []) ys.push(...extractYears(ed.when));
  if (ys.length === 0) return '';
  return deriveSpan(view);
}

function formatOrgPlace(job: CVView['jobs'][number]): string {
  const org = job.org ? job.org.trim() : '';
  const place = job.place ? job.place.trim() : '';
  if (org && place) return `${org}, ${place}`;
  if (org) return org;
  if (place) return place;
  return '';
}

function dynamicForJob(indexFromNewest: number, total: number): string {
  if (total <= 1) return 'f';
  const chronologicalIdx = total - 1 - indexFromNewest;
  const scaled = Math.round(
    (chronologicalIdx / Math.max(1, total - 1)) * (DYNAMICS_LADDER.length - 1),
  );
  return DYNAMICS_LADDER[Math.max(0, Math.min(DYNAMICS_LADDER.length - 1, scaled))] ?? 'mf';
}

function buildStippleDots(
  rng: () => number,
  count: number,
  x0: number,
  y0: number,
  w: number,
  h: number,
  rMin: number,
  rMax: number,
  opMin: number,
  opMax: number,
  color = '#141413',
): string {
  let out = '';
  for (let i = 0; i < count; i++) {
    const cx = x0 + rng() * w;
    const cy = y0 + rng() * h;
    const r = rMin + rng() * (rMax - rMin);
    const op = opMin + rng() * (opMax - opMin);
    out += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(2)}" fill="${color}" opacity="${op.toFixed(2)}"/>`;
  }
  return out;
}

/**
 * Full-page 794x1123 background SVG:
 * - Organic non-repeating-feel 180x180 Rapidograph stippled silver-parchment ground
 * - Left & Right 24px 35mm celluloid filmstrip borders with 62 crisp sprocket perforations per side
 */
function buildPageBackdropSvg(seed: number): string {
  const rng = mulberry32(seed ^ 0x517cc1b7);

  let wallPattern = `<rect width="180" height="180" fill="#dcd9d0"/>`;
  wallPattern += buildStippleDots(rng, 520, 0, 0, 180, 180, 0.38, 0.92, 0.14, 0.44, '#171715');
  wallPattern += buildStippleDots(rng, 42, 0, 0, 180, 180, 0.95, 1.32, 0.28, 0.52, '#121210');
  wallPattern += buildStippleDots(rng, 95, 0, 0, 180, 180, 0.5, 1.05, 0.22, 0.42, '#f0eee7');

  let shadowPattern = `<rect width="48" height="48" fill="#a8a49a"/>`;
  shadowPattern += buildStippleDots(rng, 175, 0, 0, 48, 48, 0.48, 1.15, 0.42, 0.85, '#131311');

  let voidPattern = `<rect width="28" height="28" fill="#131311"/>`;
  for (let y = 2.2; y < 28; y += 4.2) {
    const dy = (rng() - 0.5) * 1.5;
    voidPattern += `<path d="M0 ${y.toFixed(1)} Q 14 ${(y + dy).toFixed(1)} 28 ${y.toFixed(1)}" fill="none" stroke="#2c2b27" stroke-width="0.85"/>`;
  }
  voidPattern += buildStippleDots(rng, 52, 0, 0, 28, 28, 0.45, 1.0, 0.35, 0.75, '#3d3b35');

  let cobblePattern = `<rect width="64" height="26" fill="#e2dfd6"/>`;
  for (let row = 0; row < 3; row++) {
    const cyBase = 4.5 + row * 8.5;
    const offset = row % 2 === 0 ? 1.5 : 5.8;
    for (let col = 0; col < 7; col++) {
      const cx = offset + col * 9.0 + (rng() - 0.5) * 1.4;
      const cy = cyBase + (rng() - 0.5) * 1.1;
      const rx = 2.1 + rng() * 0.85;
      const ry = 0.95 + rng() * 0.42;
      const fill = rng() > 0.42 ? '#171715' : 'none';
      cobblePattern += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(2)}" ry="${ry.toFixed(2)}" fill="${fill}" stroke="#171715" stroke-width="0.75" opacity="0.76"/>`;
    }
  }

  let paperPattern = `<rect width="96" height="96" fill="#f5f3ed"/>`;
  paperPattern += buildStippleDots(rng, 58, 0, 0, 96, 96, 0.35, 0.68, 0.05, 0.12, '#181816');

  let sprockets = '';
  for (let i = 0; i < 62; i++) {
    const y = 7.5 + i * 18;
    sprockets += `<rect x="4.6" y="${(y - 0.7).toFixed(1)}" width="11.4" height="8.4" rx="2" fill="#090908"/>`;
    sprockets += `<rect x="5.3" y="${y.toFixed(1)}" width="10" height="7" rx="1.5" fill="#efede6" stroke="#2d2c28" stroke-width="0.45"/>`;
    sprockets += `<rect x="778.0" y="${(y - 0.7).toFixed(1)}" width="11.4" height="8.4" rx="2" fill="#090908"/>`;
    sprockets += `<rect x="778.7" y="${y.toFixed(1)}" width="10" height="7" rx="1.5" fill="#efede6" stroke="#2d2c28" stroke-width="0.45"/>`;
    if (i % 8 === 2) {
      const code = String(Math.floor(i / 8) + 1).padStart(2, '0') + 'A';
      const ty = y + 6;
      sprockets += `<text x="21.5" y="${ty.toFixed(1)}" font-family="Courier New,monospace" font-size="4.8" fill="#9e9a8e" text-anchor="middle" transform="rotate(-90 21.5 ${ty.toFixed(1)})">${code}</text>`;
      sprockets += `<text x="772.5" y="${ty.toFixed(1)}" font-family="Courier New,monospace" font-size="4.8" fill="#9e9a8e" text-anchor="middle" transform="rotate(90 772.5 ${ty.toFixed(1)})">35MM</text>`;
    }
  }

  return `<svg class="bg-svg" width="794" height="1123" viewBox="0 0 794 1123" aria-hidden="true">
  <defs>
    <pattern id="${ID}-wall" width="180" height="180" patternUnits="userSpaceOnUse">${wallPattern}</pattern>
    <pattern id="${ID}-shadow" width="48" height="48" patternUnits="userSpaceOnUse">${shadowPattern}</pattern>
    <pattern id="${ID}-void" width="28" height="28" patternUnits="userSpaceOnUse">${voidPattern}</pattern>
    <pattern id="${ID}-cobble" width="64" height="26" patternUnits="userSpaceOnUse">${cobblePattern}</pattern>
    <pattern id="${ID}-paper" width="96" height="96" patternUnits="userSpaceOnUse">${paperPattern}</pattern>
  </defs>
  <rect x="24" y="0" width="746" height="1123" fill="url(#${ID}-wall)"/>
  <path d="M 28 214 L 28 1114 M 766 214 L 766 1114" stroke="#181816" stroke-width="0.7" stroke-dasharray="5 3" opacity="0.42"/>
  <path d="M 25 462 L 31 468 L 28 481 M 769 638 L 762 645 L 765 659 M 25 884 L 32 892 L 29 904" fill="none" stroke="#181816" stroke-width="0.75" opacity="0.5"/>
  <rect x="0" y="0" width="24" height="1123" fill="#171715"/>
  <rect x="19.5" y="0" width="4.5" height="1123" fill="#262522"/>
  <line x1="24" y1="0" x2="24" y2="1123" stroke="#0d0d0c" stroke-width="1.3"/>
  <line x1="2.2" y1="0" x2="2.2" y2="1123" stroke="#2c2b27" stroke-width="0.55"/>
  <rect x="770" y="0" width="24" height="1123" fill="#171715"/>
  <rect x="770" y="0" width="4.5" height="1123" fill="#262522"/>
  <line x1="770" y1="0" x2="770" y2="1123" stroke="#0d0d0c" stroke-width="1.3"/>
  <line x1="791.8" y1="0" x2="791.8" y2="1123" stroke="#2c2b27" stroke-width="0.55"/>
  ${sprockets}
</svg>`;
}

/**
 * Top Courtyard Panorama (730x196):
 * Twin Romanesque stone arches, dark cross-hatched passages, backpack walker,
 * tiny wheeled spiky pull-toy, bespectacled long-trunked elder in wicker rocker,
 * and rabbit-eared battery snare drummer.
 */
function buildCourtyardFriezeSvg(seed: number): string {
  const rng = mulberry32(seed ^ 0x2c9277b5);

  const archVoussoirs = (cx: number, cy: number, rIn: number, rOut: number, steps: number): string => {
    let lines = '';
    for (let i = 1; i < steps; i++) {
      const ang = Math.PI + (i / steps) * Math.PI;
      const x1 = cx + rIn * Math.cos(ang);
      const y1 = cy + rIn * Math.sin(ang);
      const x2 = cx + rOut * Math.cos(ang);
      const y2 = cy + rOut * Math.sin(ang);
      lines += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#141413" stroke-width="1.05"/>`;
    }
    return lines;
  };

  let walkerShade = '';
  for (let i = 0; i < 95; i++) {
    const t = rng();
    const x = 104 + t * 96;
    const baseCurve = t < 0.55 ? 128 + t * 56 : 159 - (t - 0.55) * 18;
    const y = baseCurve + (rng() - 0.35) * 11;
    if (y > 118 && y < 166) {
      walkerShade += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.55 + rng() * 0.65).toFixed(2)}" fill="#141413" opacity="${(0.35 + rng() * 0.45).toFixed(2)}"/>`;
    }
  }

  let elderShade = '';
  for (let i = 0; i < 90; i++) {
    const t = rng();
    const x = 562 + rng() * 22;
    const y = 78 + t * 66;
    if (x < 587) {
      elderShade += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + rng() * 0.62).toFixed(2)}" fill="#141413" opacity="${(0.32 + rng() * 0.45).toFixed(2)}"/>`;
    }
  }

  let rockerRibs = '';
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const rx = 490 + t * 118;
    const ry = 166 + Math.sin(t * Math.PI) * 17;
    rockerRibs += `<line x1="${rx.toFixed(1)}" y1="${(ry - 2.6).toFixed(1)}" x2="${(rx + 1.4).toFixed(1)}" y2="${(ry + 2.6).toFixed(1)}" stroke="#141413" stroke-width="1.0"/>`;
  }
  for (let i = 0; i <= 14; i++) {
    const by = 70 + i * 6;
    const bx = 594 - Math.sin((i / 14) * Math.PI) * 4;
    rockerRibs += `<line x1="${(bx - 3).toFixed(1)}" y1="${by.toFixed(1)}" x2="${(bx + 3).toFixed(1)}" y2="${(by + 1.2).toFixed(1)}" stroke="#141413" stroke-width="0.95"/>`;
  }

  let flagstones = '';
  const floorJointsX = [46, 118, 194, 272, 354, 438, 524, 616];
  for (const jx of floorJointsX) {
    const bx = jx + (jx - 340) * 0.24;
    flagstones += `<line x1="${jx}" y1="146" x2="${bx.toFixed(1)}" y2="196" stroke="#181816" stroke-width="0.95" opacity="0.78"/>`;
  }
  flagstones += `<line x1="0" y1="163" x2="730" y2="163" stroke="#181816" stroke-width="0.8" opacity="0.62"/>`;
  flagstones += `<line x1="0" y1="180" x2="730" y2="180" stroke="#181816" stroke-width="0.85" opacity="0.7"/>`;
  flagstones += buildStippleDots(rng, 185, 4, 147, 722, 47, 0.45, 1.15, 0.22, 0.58, '#161614');

  return `<svg class="frieze-svg" width="730" height="196" viewBox="0 0 730 196" aria-hidden="true">
  <rect x="0" y="0" width="730" height="146" fill="url(#${ID}-wall)"/>
  <rect x="0" y="0" width="730" height="15" fill="url(#${ID}-shadow)" opacity="0.3"/>

  <!-- Wall fissures & tiny spider -->
  <path d="M 458 0 L 461 52 L 456 96 L 463 144 M 461 52 L 478 63 M 456 96 L 434 118 L 418 144" fill="none" stroke="#151513" stroke-width="1.05" opacity="0.82"/>
  <path d="M 457 108 L 476 124 L 492 144 M 618 4 L 614 38 L 623 64" fill="none" stroke="#151513" stroke-width="0.75" opacity="0.68"/>
  <line x1="474" y1="59" x2="474" y2="71" stroke="#141413" stroke-width="0.6"/>
  <circle cx="474" cy="73" r="2.1" fill="#141413"/>
  <path d="M471 71 L468 69 M471 73 L467 73 M471 75 L468 77 M477 71 L480 69 M477 73 L481 73 M477 75 L480 77" stroke="#141413" stroke-width="0.65"/>

  <!-- Central recessed chiseled stone relief niche -->
  <rect x="168" y="6" width="86" height="96" fill="url(#${ID}-void)" stroke="#141413" stroke-width="1.5"/>
  <rect x="172" y="10" width="78" height="88" fill="url(#${ID}-shadow)" opacity="0.45"/>
  <path d="M172 24 Q192 21 212 25 T250 23 M172 38 Q195 41 215 37 T250 39 M172 52 Q190 49 212 53 T250 51 M172 66 Q194 69 216 65 T250 67 M172 80 Q192 77 214 81 T250 79 M172 91 L250 91" fill="none" stroke="#141413" stroke-width="1.15"/>
  <rect x="165" y="99" width="92" height="5" fill="#e5e2d8" stroke="#141413" stroke-width="1.1"/>

  <!-- Stepped stone bench between arches -->
  <rect x="148" y="114" width="132" height="13" fill="#dbd8ce" stroke="#141413" stroke-width="1.25"/>
  <rect x="148" y="127" width="132" height="7" fill="url(#${ID}-shadow)" stroke="#141413" stroke-width="1.1"/>
  <rect x="148" y="134" width="132" height="12" fill="#cecbc0" stroke="#141413" stroke-width="1.25"/>
  <line x1="192" y1="134" x2="192" y2="146" stroke="#141413" stroke-width="1.0"/>
  <line x1="238" y1="134" x2="238" y2="146" stroke="#141413" stroke-width="1.0"/>

  <rect x="398" y="136" width="332" height="10" fill="#d3d0c6" stroke="#141413" stroke-width="1.2"/>
  <rect x="0" y="136" width="24" height="10" fill="#d3d0c6" stroke="#141413" stroke-width="1.2"/>

  <!-- Perspective flagstone floor -->
  <rect x="0" y="146" width="730" height="50" fill="#e6e3da"/>
  <path d="M 608 146 L 730 146 L 730 196 L 586 196 Z" fill="url(#${ID}-cobble)" opacity="0.68"/>
  ${flagstones}
  <ellipse cx="566" cy="186" rx="28" ry="6.2" fill="none" stroke="#181816" stroke-width="0.7" opacity="0.65"/>
  <ellipse cx="566" cy="186" rx="16" ry="3.4" fill="none" stroke="#181816" stroke-width="0.75" opacity="0.75"/>
  <ellipse cx="566" cy="186" rx="6.5" ry="1.6" fill="#181816" opacity="0.82"/>

  <!-- LEFT ROMANESQUE STONE ARCHWAY -->
  <path d="M 38 150 L 38 72 A 48 48 0 0 1 134 72 L 134 150 Z" fill="url(#${ID}-shadow)" stroke="#141413" stroke-width="1.4"/>
  <path d="M 46 150 L 46 74 A 40 42 0 0 1 126 74 L 126 150 Z" fill="url(#${ID}-void)" stroke="#121210" stroke-width="1.5"/>
  <path d="M 46 112 L 88 142 L 126 142" fill="none" stroke="#3c3a34" stroke-width="1.0"/>
  <path d="M 24 72 A 62 60 0 0 1 148 72 L 134 72 A 48 46 0 0 0 38 72 Z" fill="#e8e5dc" stroke="#141413" stroke-width="1.55"/>
  ${archVoussoirs(86, 72, 48, 62, 9)}
  <rect x="20" y="70" width="20" height="5" fill="#efede5" stroke="#141413" stroke-width="1.3"/>
  <rect x="132" y="70" width="20" height="5" fill="#efede5" stroke="#141413" stroke-width="1.3"/>
  <rect x="23" y="75" width="15" height="68" fill="#dedbd1" stroke="#141413" stroke-width="1.4"/>
  <rect x="134" y="75" width="15" height="68" fill="#dedbd1" stroke="#141413" stroke-width="1.4"/>
  <line x1="23" y1="98" x2="38" y2="98" stroke="#141413" stroke-width="1.0"/>
  <line x1="23" y1="121" x2="38" y2="121" stroke="#141413" stroke-width="1.0"/>
  <line x1="134" y1="98" x2="149" y2="98" stroke="#141413" stroke-width="1.0"/>
  <line x1="134" y1="121" x2="149" y2="121" stroke="#141413" stroke-width="1.0"/>
  <rect x="20" y="142" width="20" height="9" fill="#d2cfc4" stroke="#141413" stroke-width="1.35"/>
  <rect x="132" y="142" width="20" height="9" fill="#d2cfc4" stroke="#141413" stroke-width="1.35"/>

  <!-- SECOND ROMANESQUE STONE ARCHWAY -->
  <path d="M 294 152 L 294 76 A 44 46 0 0 1 382 76 L 382 152 Z" fill="url(#${ID}-shadow)" stroke="#141413" stroke-width="1.4"/>
  <path d="M 302 152 L 302 78 A 36 39 0 0 1 374 78 L 374 152 Z" fill="url(#${ID}-void)" stroke="#121210" stroke-width="1.5"/>
  <path d="M 281 76 A 57 56 0 0 1 395 76 L 382 76 A 44 43 0 0 0 294 76 Z" fill="#e8e5dc" stroke="#141413" stroke-width="1.55"/>
  ${archVoussoirs(338, 76, 44, 57, 9)}
  <rect x="278" y="74" width="18" height="5" fill="#efede5" stroke="#141413" stroke-width="1.25"/>
  <rect x="380" y="74" width="18" height="5" fill="#efede5" stroke="#141413" stroke-width="1.25"/>
  <rect x="281" y="79" width="14" height="64" fill="#dedbd1" stroke="#141413" stroke-width="1.4"/>
  <rect x="381" y="79" width="14" height="64" fill="#dedbd1" stroke="#141413" stroke-width="1.4"/>
  <line x1="281" y1="102" x2="295" y2="102" stroke="#141413" stroke-width="1.0"/>
  <line x1="281" y1="124" x2="295" y2="124" stroke="#141413" stroke-width="1.0"/>
  <line x1="381" y1="102" x2="395" y2="102" stroke="#141413" stroke-width="1.0"/>
  <line x1="381" y1="124" x2="395" y2="124" stroke="#141413" stroke-width="1.0"/>
  <rect x="275" y="142" width="22" height="11" fill="#d2cfc4" stroke="#141413" stroke-width="1.35"/>
  <rect x="379" y="142" width="22" height="11" fill="#d2cfc4" stroke="#141413" stroke-width="1.35"/>

  <!-- Forgotten small stone sphere -->
  <ellipse cx="246" cy="150" rx="6.5" ry="2.2" fill="#141413" opacity="0.45"/>
  <circle cx="245" cy="145.5" r="5.6" fill="#e7e4da" stroke="#141413" stroke-width="1.35"/>
  <circle cx="247" cy="147.2" r="1.1" fill="#141413" opacity="0.55"/>
  <circle cx="244" cy="148.5" r="0.9" fill="#141413" opacity="0.55"/>

  <!-- CHARACTER 1: Patient wide-eyed backpack walker -->
  <g id="${ID}-walker">
    <ellipse cx="174" cy="179" rx="34" ry="6.2" fill="url(#${ID}-shadow)" opacity="0.82"/>
    <path d="M 192 156 Q 198 164 199 171 L 206 171 Q 207 167 201 165 L 198 153 Z" fill="#dfdcd2" stroke="#121211" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M 88 117 Q 124 136 156 140 Q 168 139 175 129 Q 178 119 174 106 Q 170 94 181 89 Q 193 85 203 94 Q 212 100 209 106 Q 205 110 194 108 Q 187 108 186 116 Q 186 127 195 136 Q 206 147 201 159 Q 194 170 172 169 Q 146 167 122 146 Q 100 128 88 121 Z" fill="#f3f1e9" stroke="#121211" stroke-width="1.75" stroke-linejoin="round"/>
    ${walkerShade}
    <path d="M 146 138 Q 145 126 156 126 L 168 128 Q 173 130 171 141 Q 169 147 156 146 Q 147 145 146 138 Z" fill="#e5e2d7" stroke="#121211" stroke-width="1.5"/>
    <path d="M 149 132 L 169 134 M 157 131 L 156 141" fill="none" stroke="#121211" stroke-width="1.2"/>
    <rect x="154" y="135" width="4.5" height="4.5" fill="#f5f3ec" stroke="#121211" stroke-width="1.1"/>
    <path d="M 170 132 Q 182 141 193 134 Q 195 138 182 145 Q 171 143 168 137 Z" fill="#ebe8de" stroke="#121211" stroke-width="1.35"/>
    <path d="M 193 88 Q 197 85 200 89" fill="none" stroke="#121211" stroke-width="1.3"/>
    <circle cx="191" cy="96.5" r="5.6" fill="#fbf9f3" stroke="#121211" stroke-width="1.45"/>
    <circle cx="193.2" cy="96.5" r="1.5" fill="#121211"/>
    <path d="M 199 105 Q 204 106 208 104" fill="none" stroke="#121211" stroke-width="1.1"/>
    <path d="M 174 152 Q 170 164 164 174 L 163 181 Q 169 184 175 181 L 174 175 Q 180 165 184 155" fill="#f3f1e9" stroke="#121211" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>
  </g>

  <!-- CHARACTER 2: Tiny wheeled spiky pull-toy -->
  <g>
    <path d="M 372 174 Q 390 179 408 173" fill="none" stroke="#141413" stroke-width="1.05"/>
    <ellipse cx="436" cy="185" rx="24" ry="4.5" fill="#141413" opacity="0.38"/>
    <polygon points="407,171 446,169 456,176 417,179" fill="#dedbd0" stroke="#121211" stroke-width="1.35" stroke-linejoin="round"/>
    <path d="M 411 166 L 407 158 M 415 163 L 412 154 M 420 161 L 418 152 M 425 160 L 425 151 M 430 160 L 432 152 M 435 161 L 438 154" stroke="#121211" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M 412 169 Q 413 157 428 157 Q 442 157 451 165 Q 463 169 462 175 Q 460 179 449 176 Q 440 174 426 174 Z" fill="#ece9df" stroke="#121211" stroke-width="1.45" stroke-linejoin="round"/>
    <circle cx="441" cy="166.5" r="3.4" fill="#fbf9f3" stroke="#121211" stroke-width="1.2"/>
    <circle cx="442" cy="167" r="1.2" fill="#121211"/>
    <circle cx="417" cy="180.5" r="4.6" fill="#f3f1e9" stroke="#121211" stroke-width="1.35"/>
    <circle cx="417" cy="180.5" r="1.3" fill="#121211"/>
    <circle cx="441" cy="182" r="4.6" fill="#f3f1e9" stroke="#121211" stroke-width="1.35"/>
    <circle cx="441" cy="182" r="1.3" fill="#121211"/>
  </g>

  <!-- CHARACTER 3: Bespectacled long-trunked elder in woven wicker rocking chair (clean continuous silhouette) -->
  <g>
    <ellipse cx="550" cy="180" rx="48" ry="7" fill="url(#${ID}-shadow)" opacity="0.72"/>
    <path d="M 580 72 Q 598 64 600 88 Q 601 122 588 158" fill="none" stroke="#121211" stroke-width="5.2" stroke-linecap="round"/>
    <path d="M 580 72 Q 598 64 600 88 Q 601 122 588 158" fill="none" stroke="#e9e6dc" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M 526 144 L 586 144 L 582 169 L 522 167 Z" fill="url(#${ID}-shadow)" stroke="#121211" stroke-width="1.2"/>
    <path d="M 528 148 L 582 166 M 542 146 L 584 160 M 580 148 L 530 166 M 566 146 L 526 160" stroke="#121211" stroke-width="1.1"/>

    <ellipse cx="505" cy="153" rx="12" ry="4.5" fill="#e6e3d8" stroke="#121211" stroke-width="1.35"/>
    <ellipse cx="511" cy="161" rx="13" ry="4.8" fill="#f2f0e8" stroke="#121211" stroke-width="1.45"/>
    <path d="M 515 156 L 520 164" stroke="#121211" stroke-width="2.2"/>
    <path d="M 518 134 Q 510 144 514 159 L 527 160 Q 527 146 535 138 Z" fill="#f2f0e8" stroke="#121211" stroke-width="1.5"/>

    <!-- Clean continuous outer contour: seated pear body + overhead arching trunk -->
    <path d="M 532 142 Q 519 131 523 115 Q 527 101 541 90 Q 554 80 551 73 Q 547 66 533 69 Q 517 73 511 89 Q 508 97 515 99 Q 519 100 518 105 Q 515 109 506 105 Q 496 99 501 83 Q 508 61 534 55 Q 564 49 581 73 Q 594 94 588 136 Q 584 150 562 150 L 534 146 Z" fill="#f3f1e9" stroke="#121211" stroke-width="1.65" stroke-linejoin="round"/>
    ${elderShade}
    <path d="M 531 119 A 4.4 4.4 0 1 1 535 124 A 2.4 2.4 0 1 1 532 121" fill="none" stroke="#121211" stroke-width="1.25" stroke-linecap="round"/>
    <circle cx="534" cy="98" r="3.6" fill="#faf8f2" stroke="#121211" stroke-width="1.15"/>
    <circle cx="549" cy="102" r="4.3" fill="#faf8f2" stroke="#121211" stroke-width="1.2"/>
    <line x1="537.5" y1="99" x2="544.8" y2="101" stroke="#121211" stroke-width="1.1"/>
    <path d="M 553 93 Q 556 91 558 94" fill="none" stroke="#121211" stroke-width="1.05"/>
    <path d="M 571 119 Q 552 124 538 134 Q 534 138 539 141 Q 546 140 566 135" fill="#f3f1e9" stroke="#121211" stroke-width="1.45" stroke-linecap="round"/>

    <path d="M 588 139 L 544 139 A 11 11 0 1 0 555 150 A 6.5 6.5 0 1 0 548 144" fill="none" stroke="#121211" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M 588 139 L 544 139 A 11 11 0 1 0 555 150 A 6.5 6.5 0 1 0 548 144" fill="none" stroke="#ebe8de" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M 488 165 Q 548 191 608 164" fill="none" stroke="#121211" stroke-width="5.2" stroke-linecap="round"/>
    <path d="M 488 165 Q 548 191 608 164" fill="none" stroke="#ebe8de" stroke-width="2.4" stroke-linecap="round"/>
    ${rockerRibs}
  </g>

  <!-- CHARACTER 4: Rabbit-eared battery-pack snare drummer -->
  <g>
    <ellipse cx="674" cy="182" rx="38" ry="6.8" fill="#141413" opacity="0.72"/>
    <path d="M 631 162 Q 618 171 606 168" fill="none" stroke="#121211" stroke-width="1.2"/>
    <rect x="629" y="114" width="14" height="46" rx="2.5" fill="#efede5" stroke="#121211" stroke-width="1.45"/>
    <ellipse cx="636" cy="114" rx="7" ry="2.6" fill="#f7f5ef" stroke="#121211" stroke-width="1.3"/>
    <rect x="633.5" y="110.5" width="5" height="2.8" fill="#121211"/>
    <rect x="629" y="149" width="14" height="5" fill="#121211"/>
    <path d="M 633.5 126 L 638.5 126 M 636 123.5 L 636 128.5" stroke="#121211" stroke-width="1.35"/>

    <g id="${ID}-stick">
      <path d="M 669 112 L 676 104" stroke="#121211" stroke-width="3.2" stroke-linecap="round"/>
      <line x1="675" y1="105" x2="667" y2="83" stroke="#121211" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="666.5" cy="81.5" r="3.4" fill="#121211"/>
    </g>

    <path d="M 646 95 Q 629 77 633 72 Q 638 69 653 89 Q 644 71 649 67 Q 655 65 663 89 Q 676 92 681 108 Q 685 117 681 126 Q 677 131 667 131 L 666 156 Q 655 164 644 156 L 644 126 Q 639 112 646 95 Z" fill="#f5f3ec" stroke="#121211" stroke-width="1.65" stroke-linejoin="round"/>
    <path d="M 644 126 Q 657 124 670 130 L 668 148 Q 654 152 643 146 Z" fill="url(#${ID}-shadow)" stroke="#121211" stroke-width="1.35"/>
    <line x1="636" y1="122" x2="676" y2="144" stroke="#121211" stroke-width="2.5"/>
    <circle cx="671" cy="105" r="1.6" fill="#121211"/>
    <path d="M 646 152 Q 656 146 664 156 L 664 174 Q 668 176 668 179 L 659 179 L 657 163 L 647 162 Z" fill="#f5f3ec" stroke="#121211" stroke-width="1.45" stroke-linejoin="round"/>

    <path d="M 671 146 L 674 168 Q 694 175 714 166 L 716 144 Z" fill="#efede5" stroke="#121211" stroke-width="1.55" stroke-linejoin="round"/>
    <ellipse cx="693.5" cy="145" rx="22.5" ry="7.2" fill="#fbf9f3" stroke="#121211" stroke-width="1.55"/>
    <path d="M 674 150 L 680 169 L 687 152 L 694 171 L 701 152 L 708 169 L 714 149" fill="none" stroke="#121211" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M 656 136 Q 667 137 675 141" fill="none" stroke="#f5f3ec" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M 656 136 Q 667 137 675 141" fill="none" stroke="#121211" stroke-width="1.5" stroke-linecap="round"/>
    <line x1="675" y1="141" x2="695" y2="134" stroke="#121211" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="696.5" cy="133.5" r="3.2" fill="#121211"/>
  </g>
</svg>`;
}

/**
 * Second Panoramic Frieze — Cobblestone Old-Town Ostinato Procession (730x114):
 * - Crisp pen-and-ink gabled European facades & multi-pane windows along the horizon
 * - Dense cobblestone pebble plaza stretching forward
 * -Gentle surreal walkers marching patiently in 3/4 crescendo (sleeping curb cat,
 *   four-booted long-snouted walker, rolling wheel-walker, lantern/hat greeter, horn player)
 */
function buildPromenadeSvg(seed: number): string {
  const rng = mulberry32(seed ^ 0x7f4a7c15);

  // Old-town gabled facades row (y=4..48)
  let houses = '';
  const houseSpecs: [number, number, number, boolean][] = [
    [0, 74, 10, true],
    [74, 82, 8, false],
    [156, 76, 12, true],
    [232, 98, 6, false],
    [330, 86, 11, true],
    [416, 104, 7, false],
    [520, 84, 10, true],
    [604, 72, 9, false],
    [676, 54, 11, true],
  ];
  for (const [hx, hw, hy, gabled] of houseSpecs) {
    houses += `<rect x="${hx}" y="${hy + 10}" width="${hw}" height="${48 - (hy + 10)}" fill="#f3f1ea" stroke="#141413" stroke-width="1.25"/>`;
    if (gabled) {
      houses += `<polygon points="${hx},${hy + 10} ${hx + hw / 2},${hy - 2} ${hx + hw},${hy + 10}" fill="url(#${ID}-shadow)" stroke="#141413" stroke-width="1.2"/>`;
    } else {
      houses += `<rect x="${hx}" y="${hy + 4}" width="${hw}" height="6" fill="url(#${ID}-shadow)" stroke="#141413" stroke-width="1.15"/>`;
    }
    const cols = Math.max(2, Math.floor((hw - 12) / 16));
    for (let c = 0; c < cols; c++) {
      const wx = hx + 8 + c * ((hw - 16) / Math.max(1, cols));
      for (const wy of [hy + 15, hy + 28]) {
        if (wy + 8 < 46) {
          houses += `<rect x="${wx.toFixed(1)}" y="${wy}" width="7.5" height="8.5" fill="#faf8f2" stroke="#141413" stroke-width="0.95"/>`;
          houses += `<line x1="${(wx + 3.75).toFixed(1)}" y1="${wy}" x2="${(wx + 3.75).toFixed(1)}" y2="${wy + 8.5}" stroke="#141413" stroke-width="0.65"/>`;
          houses += `<line x1="${wx.toFixed(1)}" y1="${(wy + 4.2).toFixed(1)}" x2="${(wx + 7.5).toFixed(1)}" y2="${(wy + 4.2).toFixed(1)}" stroke="#141413" stroke-width="0.65"/>`;
        }
      }
    }
  }
  // Arched town gate in house 4
  houses += `<path d="M 271 48 L 271 33 A 9 9 0 0 1 289 33 L 289 48 Z" fill="#181816" stroke="#141413" stroke-width="1.1"/>`;

  // Extra foreground pebble dots
  const extraPebbles = buildStippleDots(rng, 160, 4, 52, 722, 58, 0.55, 1.35, 0.25, 0.65, '#151513');

  return `<svg class="prom-svg" width="730" height="114" viewBox="0 0 730 114" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <rect x="0" y="0" width="730" height="48" fill="#dbd8cf"/>
  ${houses}
  <!-- Cobblestone plaza -->
  <rect x="0" y="48" width="730" height="66" fill="url(#${ID}-cobble)"/>
  <line x1="0" y1="48" x2="730" y2="48" stroke="#141413" stroke-width="1.4"/>
  ${extraPebbles}

  <!-- VIGNETTE 1 (x=28..108): Curled sleeping stippled cat & tiny toddler patting it -->
  <g>
    <ellipse cx="74" cy="100" rx="34" ry="5" fill="#141413" opacity="0.45"/>
    <!-- Little long-crested child sitting left -->
    <path d="M 42 96 Q 38 82 47 76 Q 43 64 53 63 Q 63 62 63 73 Q 63 79 58 81 L 67 86 L 64 90 L 54 86 L 52 98 Z" fill="#f4f2ea" stroke="#121211" stroke-width="1.45" stroke-linejoin="round"/>
    <circle cx="55" cy="76" r="1.3" fill="#121211"/>
    <!-- Sleeping stippled cat -->
    <path d="M 65 94 Q 65 83 79 83 Q 94 83 98 92 Q 109 90 111 96 Q 112 101 104 100 Q 98 99 95 96 Q 89 101 74 100 Q 65 100 65 94 Z" fill="#ece9df" stroke="#121211" stroke-width="1.45" stroke-linejoin="round"/>
    <path d="M 68 87 L 66 81 L 73 84 M 81 84 L 86 80 L 87 86" fill="#f4f2ea" stroke="#121211" stroke-width="1.25" stroke-linejoin="round"/>
    <path d="M 71 91 Q 73 93 75 91 M 79 91 Q 81 93 83 91" fill="none" stroke="#121211" stroke-width="1.05"/>
  </g>

  <!-- VIGNETTE 2 (x=176..292): Plump four-booted long-snouted walker marching patiently right -->
  <g>
    <ellipse cx="234" cy="102" rx="44" ry="5.8" fill="#141413" opacity="0.55"/>
    <!-- Four little black boots -->
    <path d="M 196 90 L 195 101 Q 195 105 203 104 L 203 100 L 200 90 Z" fill="#141413"/>
    <path d="M 209 89 L 209 98 Q 209 101 216 100 L 216 97 L 213 89 Z" fill="#141413"/>
    <path d="M 244 90 L 244 101 Q 244 105 252 104 L 252 100 L 249 90 Z" fill="#141413"/>
    <path d="M 255 89 L 255 98 Q 255 101 262 100 L 262 97 L 259 89 Z" fill="#141413"/>
    <!-- Curled tail -->
    <path d="M 197 68 Q 191 62 195 58" fill="none" stroke="#121211" stroke-width="1.6" stroke-linecap="round"/>
    <!-- Rounded body & drooping snout -->
    <path d="M 194 90 Q 193 64 224 62 Q 254 60 267 76 Q 277 88 274 97 Q 270 104 261 99 Q 255 94 252 88 Q 232 93 194 90 Z" fill="#e9e5da" stroke="#121211" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M 232 62 Q 230 71 234 76" fill="none" stroke="#121211" stroke-width="1.2"/>
    <circle cx="253" cy="69.5" r="1.6" fill="#121211"/>
    <circle cx="261" cy="69" r="1.5" fill="#121211"/>
  </g>

  <!-- VIGNETTE 3 (x=348..458): Bespectacled wheel-ring acrobat rolling forward in 3/4 -->
  <g>
    <ellipse cx="404" cy="102" rx="40" ry="5.5" fill="#141413" opacity="0.55"/>
    <!-- Ribbed tire/wheel ring -->
    <ellipse cx="392" cy="79" rx="9" ry="22" fill="#f5f3ec" stroke="#121211" stroke-width="1.55"/>
    <path d="M 392 57 L 401 57 A 9 22 0 0 1 401 101 L 392 101" fill="#dfdcd1" stroke="#121211" stroke-width="1.45"/>
    <path d="M 393 63 L 401 63 M 395 69 L 403 69 M 396 75 L 404 75 M 396 81 L 404 81 M 395 87 L 403 87 M 394 93 L 402 93" stroke="#121211" stroke-width="1.05"/>
    <!-- Trailing leg left of wheel -->
    <path d="M 386 81 L 372 86 L 367 98 L 373 99 L 377 90 L 387 88 Z" fill="#f4f2ea" stroke="#121211" stroke-width="1.4" stroke-linejoin="round"/>
    <!-- Forward body & bespectacled long nose emerging right of wheel -->
    <path d="M 401 73 L 422 74 L 436 79 L 434 85 L 417 84 L 423 95 L 414 98 L 405 86 L 400 86 Z" fill="#f4f2ea" stroke="#121211" stroke-width="1.45" stroke-linejoin="round"/>
    <path d="M 418 74 Q 421 63 433 65 Q 445 67 449 74 Q 451 79 444 79 Q 436 78 424 75 Z" fill="#f4f2ea" stroke="#121211" stroke-width="1.45"/>
    <circle cx="437" cy="71" r="2.6" fill="#faf8f2" stroke="#121211" stroke-width="1.1"/>
    <line x1="429" y1="70" x2="434.4" y2="71" stroke="#121211" stroke-width="1.0"/>
  </g>

  <!-- VIGNETTE 4 (x=518..624): Courteous robed canister-walker tipping wide-brimmed hat -->
  <g>
    <ellipse cx="578" cy="102" rx="34" ry="5.5" fill="#141413" opacity="0.58"/>
    <!-- Tipped wide-brimmed hat -->
    <ellipse cx="534" cy="84" rx="16" ry="4.5" transform="rotate(-14 534 84)" fill="#f5f3ec" stroke="#121211" stroke-width="1.4"/>
    <ellipse cx="534" cy="84" rx="9" ry="2.4" transform="rotate(-14 534 84)" fill="#141413"/>
    <path d="M 526 86 Q 534 95 543 83" fill="#f5f3ec" stroke="#121211" stroke-width="1.35"/>
    <!-- Robed figure with goggle-visor & ribbed hose to canister -->
    <path d="M 564 73 L 555 93 L 591 93 L 584 73 Z" fill="#f4f2ea" stroke="#121211" stroke-width="1.45" stroke-linejoin="round"/>
    <line x1="566" y1="93" x2="566" y2="101" stroke="#121211" stroke-width="1.8"/>
    <line x1="580" y1="93" x2="580" y2="101" stroke="#121211" stroke-width="1.8"/>
    <path d="M 560 72 Q 560 56 575 56 Q 589 56 588 70 Q 587 76 572 76 Z" fill="#f4f2ea" stroke="#121211" stroke-width="1.5"/>
    <ellipse cx="568" cy="66" rx="4.5" ry="6.2" fill="#faf8f2" stroke="#121211" stroke-width="1.2"/>
    <!-- Ribbed hose & side canister -->
    <path d="M 558 72 Q 548 82 566 84" fill="none" stroke="#121211" stroke-width="3.6" stroke-dasharray="2 1.4"/>
    <rect x="590" y="79" width="12" height="15" rx="2" fill="#e7e4da" stroke="#121211" stroke-width="1.35"/>
    <line x1="572" y1="74" x2="594" y2="80" stroke="#121211" stroke-width="1.8"/>
  </g>

  <!-- VIGNETTE 5 (x=654..714): Small signpost & rhythmic measure milestone -->
  <g>
    <line x1="684" y1="62" x2="684" y2="96" stroke="#121211" stroke-width="2.0"/>
    <polygon points="664,62 699,62 706,69 699,76 664,76" fill="#faf8f2" stroke="#121211" stroke-width="1.35" stroke-linejoin="round"/>
    <text x="682" y="72" font-family="Courier New,monospace" font-size="8.5" font-weight="700" fill="#121211" text-anchor="middle">3/4</text>
  </g>
</svg>`;
}

/**
 * Engraved 3/4 Snare Ostinato Rhythm Bar (730x28) — clean vector notehead & zero overlap
 */
function buildOstinatoBarSvg(): string {
  const W = 730;
  const H = 28;
  let staff = '';
  for (let i = 0; i < 5; i++) {
    const y = 6 + i * 4;
    staff += `<line x1="158" y1="${y}" x2="552" y2="${y}" stroke="#242320" stroke-width="0.65" opacity="0.68"/>`;
  }
  for (const bx of [158, 190, 310, 430, 552]) {
    staff += `<line x1="${bx}" y1="6" x2="${bx}" y2="22" stroke="#141413" stroke-width="${bx === 552 ? '1.8' : '1.0'}"/>`;
  }
  staff += `<rect x="163" y="10" width="2.2" height="8" fill="#141413"/><rect x="167.5" y="10" width="2.2" height="8" fill="#141413"/>`;
  staff += `<text x="179" y="13.5" font-family="Georgia,serif" font-size="9.5" font-weight="700" fill="#141413" text-anchor="middle">3</text>`;
  staff += `<text x="179" y="22" font-family="Georgia,serif" font-size="9.5" font-weight="700" fill="#141413" text-anchor="middle">4</text>`;

  const beatX = [204, 244, 280, 324, 364, 402];
  let beats = '';
  beatX.forEach((x, bi) => {
    const hasTriplet = bi % 3 !== 2;
    let g = `<g class="ost-beat" data-beat="${bi}">`;
    g += `<ellipse cx="${x}" cy="15.5" rx="3.0" ry="2.1" transform="rotate(-18 ${x} 15.5)" fill="#141413"/>`;
    g += `<line x1="${x + 2.6}" y1="15.5" x2="${x + 2.6}" y2="5.5" stroke="#141413" stroke-width="1.0"/>`;
    if (hasTriplet) {
      for (let t = 1; t <= 3; t++) {
        const tx = x + t * 8.2;
        g += `<ellipse cx="${tx.toFixed(1)}" cy="15.5" rx="2.4" ry="1.75" transform="rotate(-18 ${tx.toFixed(1)} 15.5)" fill="#141413"/>`;
        g += `<line x1="${(tx + 2.1).toFixed(1)}" y1="15.5" x2="${(tx + 2.1).toFixed(1)}" y2="5.5" stroke="#141413" stroke-width="0.85"/>`;
      }
      g += `<line x1="${x + 2.6}" y1="5.8" x2="${(x + 26.8).toFixed(1)}" y2="5.8" stroke="#141413" stroke-width="1.5"/>`;
      g += `<line x1="${(x + 10.4).toFixed(1)}" y1="8.3" x2="${(x + 26.8).toFixed(1)}" y2="8.3" stroke="#141413" stroke-width="1.2"/>`;
    } else {
      const tx = x + 11.5;
      g += `<ellipse cx="${tx.toFixed(1)}" cy="15.5" rx="3.0" ry="2.1" transform="rotate(-18 ${tx.toFixed(1)} 15.5)" fill="#141413"/>`;
      g += `<line x1="${(tx + 2.6).toFixed(1)}" y1="15.5" x2="${(tx + 2.6).toFixed(1)}" y2="5.5" stroke="#141413" stroke-width="1.0"/>`;
      g += `<line x1="${x + 2.6}" y1="5.8" x2="${(tx + 2.6).toFixed(1)}" y2="5.8" stroke="#141413" stroke-width="1.5"/>`;
    }
    g += `</g>`;
    beats += g;
  });

  const cresc = `<path d="M 442 14 L 542 9.5 M 442 14 L 542 18.5" fill="none" stroke="#141413" stroke-width="1.1"/>`;

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
  <rect x="0.7" y="0.7" width="${W - 1.4}" height="${H - 1.4}" fill="#e6e3da" stroke="#141413" stroke-width="1.35"/>
  <text x="10" y="17.5" font-family="Courier New,monospace" font-size="9.2" font-weight="700" fill="#121211">3/4 ·</text>
  <ellipse cx="45" cy="16.2" rx="2.9" ry="2.0" transform="rotate(-20 45 16.2)" fill="#121211"/>
  <line x1="47.5" y1="16.2" x2="47.5" y2="7.2" stroke="#121211" stroke-width="1.15"/>
  <text x="52" y="17.5" font-family="Courier New,monospace" font-size="9.2" font-weight="700" fill="#121211">=72 · OSTINATO</text>
  ${staff}
  ${beats}
  ${cresc}
  <text x="562" y="17.5" font-family="Georgia,serif" font-style="italic" font-size="10.2" font-weight="700" fill="#121211">pp → mp → mf → f → ff</text>
</svg>`;
}

function buildMiniArchEmblemSvg(measureRoman: string, dyn: string): string {
  return `<svg class="mini-arch" width="44" height="48" viewBox="0 0 44 48" aria-hidden="true">
  <path d="M 4 46 L 4 21 A 18 18 0 0 1 40 21 L 40 46 Z" fill="#dedbd1" stroke="#141413" stroke-width="1.3"/>
  <path d="M 9.5 46 L 9.5 22 A 12.5 12.5 0 0 1 34.5 22 L 34.5 46 Z" fill="#181816"/>
  <line x1="22" y1="3" x2="22" y2="9.5" stroke="#141413" stroke-width="0.95"/>
  <line x1="9.5" y1="9.5" x2="14" y2="13.5" stroke="#141413" stroke-width="0.95"/>
  <line x1="34.5" y1="9.5" x2="30" y2="13.5" stroke="#141413" stroke-width="0.95"/>
  <text x="22" y="30" font-family="Courier New,monospace" font-size="8.8" font-weight="700" fill="#f3f1e9" text-anchor="middle">${esc(measureRoman)}</text>
  <text x="22" y="41.5" font-family="Georgia,serif" font-style="italic" font-size="9.8" font-weight="700" fill="#e5e2d7" text-anchor="middle">${esc(dyn)}</text>
</svg>`;
}

const OSTINATO_SCRIPT = `(function(){
  var root = document.getElementById('bolero-march');
  if (!root) return;
  var btn = root.querySelector('.ost-btn');
  if (!btn) return;
  var beats = root.querySelectorAll('.ost-beat');
  var cards = root.querySelectorAll('.arch-card');
  var walker = document.getElementById('bolero-march-walker');
  var stick = document.getElementById('bolero-march-stick');
  var step = -1;
  var dyns = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];
  btn.addEventListener('click', function(){
    step = (step + 1) % 6;
    for (var i = 0; i < beats.length; i++) {
      beats[i].setAttribute('opacity', i === step ? '1' : '0.42');
    }
    if (cards.length > 0) {
      var activeCard = cards.length - 1 - (step % cards.length);
      for (var c = 0; c < cards.length; c++) {
        if (c === activeCard) cards[c].classList.add('is-active');
        else cards[c].classList.remove('is-active');
      }
    }
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      if (walker) {
        var dx = (step + 1) * 5;
        var dy = (step % 2 === 0) ? -1.5 : 0;
        walker.setAttribute('transform', 'translate(' + dx + ',' + dy + ')');
      }
      if (stick) {
        var rot = (step % 2 === 0) ? 16 : -4;
        stick.setAttribute('transform', 'rotate(' + rot + ' 672 108)');
      }
    }
    btn.textContent = '\u25b8 Beat ' + ((step % 3) + 1) + '/3 \u00b7 ' + dyns[step];
  });
})();`;

export const boleroMarchTemplate: Template = {
  id: ID,
  name: 'Ostinato March (Болеро)',
  formula: 'stippled pen-and-ink ostinato × 35mm stone-arch filmstrip × patient long-snouted walkers',
  kind: 'static',
  area: 'animation',
  personal: false,
  fonts: ['Georgia', 'Courier New', 'Times New Roman'],
  slots: standardSlots(),

  render(view: CVView, opts?: RenderOptions): string {
    const rawSeed = opts?.seed ?? view.meta?.seed ?? 20261128;
    const seed = ((rawSeed >>> 0) ^ parseInt(fnv1a(ID, view.name, view.role), 16)) >>> 0;

    const displayName = view.name.trim() || 'Curriculum Vitae';
    const cyrSeal = toCyrillicInitials(displayName);
    const spanText = safeGroundedSpan(view);
    const yearsBadge =
      typeof view.years === 'number' && view.years > 0 ? `${view.years} yrs` : '';
    const baseText = (view.base ?? '').trim();
    const hybText = hybridLine(view, ' / ');
    const contactText = contactLine(view, ' · ');
    const summaryText = view.summary.trim();

    const nameSize =
      displayName.length > 56 ? '14.5px' : displayName.length > 34 ? '18px' : '22.5px';
    const roleSize = view.role.length > 76 ? '10.6px' : '12px';

    const metaPills: string[] = [];
    if (spanText) metaPills.push(esc(spanText));
    if (yearsBadge) metaPills.push(esc(yearsBadge));
    if (baseText) metaPills.push(esc(baseText));
    if (hybText) metaPills.push(`Hybrid: ${esc(hybText)}`);

    const jobs = view.jobs.slice(0, 8);
    const twoColJobs = jobs.length >= 5;
    const stretchRows = jobs.length >= 1 && jobs.length <= 4;

    let archesHtml = '';
    if (jobs.length === 0) {
      archesHtml = `<div class="arch-card arch-empty">
        ${buildMiniArchEmblemSvg('I', 'pp')}
        <div class="arch-body">
          <div class="arch-top"><span class="arch-title">Open Courtyard — Tacet</span><span class="arch-when">3/4 Ostinato</span></div>
          <div class="arch-notes">Stone archway passage ready for upcoming movements and engineering milestones.</div>
        </div>
      </div>`;
    } else {
      archesHtml = jobs
        .map((j, idx) => {
          const dyn = dynamicForJob(idx, jobs.length);
          const measureNum = roman(jobs.length - idx);
          const orgPlace = formatOrgPlace(j);
          const notes = (j.notes ?? []).filter(Boolean);
          return `<div class="arch-card">
            ${buildMiniArchEmblemSvg(measureNum, dyn)}
            <div class="arch-body">
              <div class="arch-top">
                <div class="arch-head">
                  <span class="arch-title">${esc(j.title)}</span>${orgPlace ? ` <span class="arch-org">— ${esc(orgPlace)}</span>` : ''}
                </div>
                ${j.when ? `<span class="arch-when">${esc(j.when)}</span>` : ''}
              </div>
              ${notes.length > 0 ? `<div class="arch-notes">${notes.map((n) => esc(n)).join(' · ')}</div>` : ''}
            </div>
          </div>`;
        })
        .join('\n');
    }

    const h = view.highlight;
    const proofs = view.proof ?? [];
    const education = view.education ?? [];
    const hasLeftCadenza = Boolean(h);
    const hasRightCadenza = proofs.length > 0 || education.length > 0;

    let soloHtml = '';
    if (h) {
      const hMeta = [h.role, h.since, h.license ? `[${h.license}]` : ''].filter(Boolean);
      const hSub = [h.what, h.url, h.install].filter(Boolean);
      soloHtml = `<div class="stone-panel">
        <div class="panel-kicker"><span>SOLO VOICE · CADENZA</span><span>ff</span></div>
        <div class="solo-head"><b>${esc(h.name)}</b>${hMeta.length ? ` <span class="muted">· ${hMeta.map(esc).join(' · ')}</span>` : ''}</div>
        ${hSub.length ? `<div class="solo-what">${hSub.map(esc).join(' · ')}</div>` : ''}
        ${h.features.length ? `<div class="solo-list"><b>Motifs:</b> ${h.features.map(esc).join(' · ')}</div>` : ''}
        ${h.duties.length ? `<div class="solo-list"><b>Stewardship:</b> ${h.duties.map(esc).join(' · ')}</div>` : ''}
      </div>`;
    }

    let proofEduHtml = '';
    if (hasRightCadenza) {
      const pLines = proofs.map((p) => `<div class="pe-item">◆ ${esc(proofSummary(p))}</div>`).join('');
      const eLines = education
        .map(
          (ed) =>
            `<div class="pe-item">◇ <b>${esc(ed.school)}</b>${ed.when ? ` (${esc(ed.when)})` : ''}${ed.what ? ` — ${esc(ed.what)}` : ''}</div>`,
        )
        .join('');
      const heading =
        proofs.length > 0 && education.length > 0
          ? 'VERIFIED PROOF & SCHOLIA'
          : proofs.length > 0
            ? 'VERIFIED PROOF · ДОКАЗАТЕЛЬСТВА'
            : 'ACADEMIA · ОБРАЗОВАНИЕ';
      proofEduHtml = `<div class="stone-panel">
        <div class="panel-kicker"><span>${heading}</span><span>3/4</span></div>
        <div class="pe-list">${pLines}${eLines}</div>
      </div>`;
    }

    const cadenzaGridCols =
      hasLeftCadenza && hasRightCadenza ? '1.38fr 1fr' : '1fr';
    const cadenzaSection =
      hasLeftCadenza || hasRightCadenza
        ? `<div class="cadenza-row" style="grid-template-columns:${cadenzaGridCols}">${soloHtml}${proofEduHtml}</div>`
        : '';

    const primary = (view.stack.primary ?? '').trim();
    const groups = (view.stack.groups ?? []).filter((g) => g.items && g.items.length > 0);
    let stackGroupsHtml = '';
    if (groups.length > 0) {
      stackGroupsHtml = `<div class="stack-grid" style="grid-template-columns:repeat(${Math.min(4, groups.length)},1fr)">
        ${groups
          .map(
            (g) =>
              `<div class="stack-cell"><div class="stack-lbl">${esc(g.label)}</div><div class="stack-items">${g.items.map(esc).join(', ')}</div></div>`,
          )
          .join('')}
      </div>`;
    } else if (primary) {
      stackGroupsHtml = `<div class="stack-empty">Primary instrument: <b>${esc(primary)}</b></div>`;
    }

    const langText = languagesLine(view, ' · ', 'paren');
    const locColophon = [baseText, hybText ? `↔ ${hybText}` : ''].filter(Boolean).join(' ');

    const css = `
#${ID}{background:#dcd9d0;color:#121211;font-family:Georgia,'Times New Roman',serif}
#${ID} .bg-svg{position:absolute;left:0;top:0;width:794px;height:1123px;pointer-events:none;z-index:0}
#${ID} .sheet{position:absolute;left:32px;top:10px;width:730px;height:1103px;display:flex;flex-direction:column;gap:6px;z-index:2;overflow:hidden}
#${ID} .frieze{position:relative;width:730px;height:196px;flex:0 0 196px;border:1.6px solid #121211;background:#dcd9d0;box-shadow:2px 2px 0 #141413;overflow:hidden}
#${ID} .frieze-svg{display:block;width:730px;height:196px}
#${ID} .frieze-tag{position:absolute;left:7px;top:6px;padding:1.5px 6px;background:rgba(244,242,236,.93);border:1px solid #141413;font:700 8px/1.2 'Courier New',monospace;letter-spacing:.08em;color:#121211}
#${ID} .ost-btn{position:absolute;right:7px;top:6px;padding:2px 7px;background:#f4f2ec;border:1.2px solid #121211;box-shadow:1.5px 1.5px 0 #121211;font:700 8.5px/1.2 'Courier New',monospace;color:#121211;cursor:pointer}
#${ID} .ost-btn:hover{background:#e7e4da}
#${ID} .ost-btn:active{transform:translate(1px,1px);box-shadow:none}
#${ID} .lintel{flex:0 0 auto;background:url(#${ID}-paper) #f5f3ed;border:1.6px solid #121211;box-shadow:2px 2px 0 #141413;padding:7px 11px}
#${ID} .lintel-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
#${ID} .id-left{display:flex;align-items:center;gap:9px;min-width:0;flex:1}
#${ID} .seal{flex:0 0 30px;width:30px;height:30px;border:1.4px solid #121211;background:#e5e2d8;display:flex;align-items:center;justify-content:center;font:700 10.5px/1 'Courier New',monospace;letter-spacing:.04em;box-shadow:inset 0 0 0 1.5px #f5f3ed}
#${ID} .title-blk{min-width:0;flex:1}
#${ID} h1{font-family:Georgia,'Times New Roman',serif;font-weight:700;line-height:1.08;letter-spacing:.015em;color:#111110;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
#${ID} .role{font-style:italic;line-height:1.22;color:#22211e;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#${ID} .meta-col{flex:0 0 auto;max-width:252px;text-align:right;font:700 9px/1.3 'Courier New',monospace;color:#1b1a18}
#${ID} .meta-pill{display:inline-block;padding:1px 5px;background:#e6e3da;border:1px solid #141413;margin-bottom:2px}
#${ID} .contact-row{margin-top:4px;font:400 9.5px/1.25 'Courier New',monospace;color:#1f1e1c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${ID} .summary{margin-top:5px;padding-top:4px;border-top:1px dashed #6b685f;font-size:10.3px;line-height:1.34;color:#191816;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#${ID} .ost-bar{flex:0 0 28px;height:28px;box-shadow:1.5px 1.5px 0 #141413}
#${ID} .arches-sec{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:5px;overflow:hidden}
#${ID} .sec-hdr{display:flex;justify-content:space-between;align-items:center;padding:2.5px 8px;background:#181816;color:#f3f1e9;font:700 8.8px/1.2 'Courier New',monospace;letter-spacing:.1em}
#${ID} .arches-grid{flex:1 1 auto;display:grid;gap:5.5px;align-content:space-evenly}
#${ID} .arches-grid.stretch-rows{grid-auto-rows:minmax(58px,96px)}
#${ID} .arches-grid.two-col{grid-template-columns:1fr 1fr;grid-auto-rows:minmax(56px,94px);align-content:space-evenly}
#${ID} .arch-card{display:flex;align-items:center;gap:9px;background:url(#${ID}-paper) #f5f3ed;border:1.4px solid #121211;box-shadow:1.8px 1.8px 0 #141413;padding:6px 11px 6px 8px;overflow:hidden;transition:background-color .15s}
#${ID} .arch-card.is-active{background:#e7e3d6;outline:1.5px solid #121211}
#${ID} .mini-arch{flex:0 0 44px}
#${ID} .arch-body{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center}
#${ID} .arch-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
#${ID} .arch-head{min-width:0;font-size:11.6px;line-height:1.24;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#${ID} .arch-title{font-weight:700;color:#111110}
#${ID} .arch-org{font-style:italic;color:#2c2b27;font-size:10.8px}
#${ID} .arch-when{flex:0 0 auto;font:700 9.3px/1.15 'Courier New',monospace;padding:1.5px 5.5px;background:#e6e3da;border:1px solid #141413;color:#121211}
#${ID} .arch-notes{margin-top:3.5px;font-size:10.1px;line-height:1.3;color:#252421;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#${ID} .promenade{position:relative;flex:0 1 124px;min-height:54px;border:1.5px solid #121211;background:#dcd9d0;box-shadow:2px 2px 0 #141413;overflow:hidden}
#${ID} .prom-svg{display:block;width:730px;height:100%}
#${ID} .prom-tag{position:absolute;right:7px;bottom:4px;padding:1px 5px;background:rgba(245,243,237,.92);border:1px solid #141413;font:700 7.6px/1.15 'Courier New',monospace;letter-spacing:.07em;color:#121211}
#${ID} .cadenza-row{flex:0 0 auto;display:grid;gap:6px}
#${ID} .stone-panel{background:url(#${ID}-paper) #f5f3ed;border:1.5px solid #121211;box-shadow:1.8px 1.8px 0 #141413;padding:6px 10px;overflow:hidden}
#${ID} .panel-kicker{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #141413;padding-bottom:2.5px;margin-bottom:4px;font:700 8.4px/1.1 'Courier New',monospace;letter-spacing:.08em;color:#181816}
#${ID} .solo-head{font-size:11.3px;line-height:1.22}
#${ID} .muted{color:#35342f;font-size:9.8px}
#${ID} .solo-what{font-style:italic;font-size:9.9px;line-height:1.26;color:#23221f;margin-top:2px}
#${ID} .solo-list{font-size:9.5px;line-height:1.28;color:#1d1c1a;margin-top:2.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#${ID} .pe-list{display:flex;flex-direction:column;gap:3px;font-size:9.6px;line-height:1.3;color:#1c1b19}
#${ID} .pe-item{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#${ID} .pediment{flex:0 0 auto;background:url(#${ID}-paper) #f5f3ed;border:1.6px solid #121211;box-shadow:2px 2px 0 #141413;padding:6px 10px}
#${ID} .ped-hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #141413;padding-bottom:3px;margin-bottom:4px;font:700 8.6px/1.15 'Courier New',monospace;letter-spacing:.08em}
#${ID} .primo-badge{padding:1px 6px;background:#181816;color:#f4f2ec;font:700 8.8px/1.2 'Courier New',monospace}
#${ID} .stack-grid{display:grid;gap:6px}
#${ID} .stack-cell{padding-right:4px;border-right:1px dotted #78756c}
#${ID} .stack-cell:last-child{border-right:none;padding-right:0}
#${ID} .stack-lbl{font:700 8.3px/1.15 'Courier New',monospace;text-transform:uppercase;color:#2b2a26}
#${ID} .stack-items{font-size:9.6px;line-height:1.28;color:#141413;margin-top:1.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#${ID} .stack-empty{font-size:9.6px;line-height:1.25}
#${ID} .colophon{margin-top:5px;padding-top:4px;border-top:1px solid #141413;display:flex;justify-content:space-between;align-items:center;gap:8px;font:400 8.9px/1.2 'Courier New',monospace;color:#1a1917}
#${ID} .colophon b{font-weight:700}
#${ID} .col-mid{letter-spacing:.06em;color:#3a3934;white-space:nowrap}
@media print{#${ID} .ost-btn{display:none!important}}
`;

    const body = `
  ${buildPageBackdropSvg(seed)}
  <div class="sheet">
    <div class="frieze">
      ${buildCourtyardFriezeSvg(seed)}
      <div class="frieze-tag">БОЛЕРО · OSTINATO MARCH</div>
      <button type="button" class="ost-btn">▸ Step 3/4 Ostinato</button>
    </div>

    <header class="lintel">
      <div class="lintel-top">
        <div class="id-left">
          <div class="seal" aria-hidden="true">${esc(cyrSeal)}</div>
          <div class="title-blk">
            <h1 style="font-size:${nameSize}">${esc(displayName)}</h1>
            ${view.role ? `<div class="role" style="font-size:${roleSize}">${esc(view.role)}</div>` : ''}
          </div>
        </div>
        ${metaPills.length > 0 ? `<div class="meta-col">${metaPills.map((m) => `<span class="meta-pill">${m}</span>`).join(' ')}</div>` : ''}
      </div>
      ${contactText ? `<div class="contact-row">${esc(contactText)}</div>` : ''}
      ${summaryText ? `<div class="summary">${esc(summaryText)}</div>` : ''}
    </header>

    <div class="ost-bar">${buildOstinatoBarSvg()}</div>

    <section class="arches-sec" aria-label="Experience">
      <div class="sec-hdr">
        <span>SEQUENTIAL ARCHWAYS · ПРОХОДЫ ОПЫТА</span>
        <span>${jobs.length} ${jobs.length === 1 ? 'MEASURE' : 'MEASURES'} IN 3/4</span>
      </div>
      <div class="arches-grid${twoColJobs ? ' two-col' : stretchRows ? ' stretch-rows' : ''}">
        ${archesHtml}
      </div>
    </section>

    <div class="promenade" aria-hidden="true">
      ${buildPromenadeSvg(seed)}
      <div class="prom-tag">MOTO PERPETUO · ПЛОЩАДЬ</div>
    </div>

    ${cadenzaSection}

    <footer class="pediment">
      <div class="ped-hdr">
        <span>ORCHESTRATION &amp; INSTRUMENTA · ИНСТРУМЕНТОВКА</span>
        ${primary ? `<span class="primo-badge">PRIMO: ${esc(primary)}</span>` : '<span>OSTINATO ENSEMBLE</span>'}
      </div>
      ${stackGroupsHtml}
      <div class="colophon">
        <div><b>LANGUAGES:</b> ${langText ? esc(langText) : '—'}</div>
        <div class="col-mid">● ○ ○ · ● ○ ○ · 35MM PLATE</div>
        <div>${locColophon ? esc(locColophon) : esc(displayName)}</div>
      </div>
    </footer>
  </div>
`;

    return wrapFragment({
      id: ID,
      name: this.name,
      formula: this.formula,
      view,
      css,
      body,
      script: OSTINATO_SCRIPT,
    });
  },
};
