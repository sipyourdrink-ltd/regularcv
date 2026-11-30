import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  contactItems,
  deriveSpan,
  deriveYears,
  esc,
  extractYears,
  hybridLine,
  initials,
  jobHeader,
  languagesLine,
  proofSummary,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'metamorphosis';

function cleanStr(s: unknown): string {
  return String(s ?? '')
    .replace(/https?:\/\//gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function safeEsc(s: unknown): string {
  return esc(cleanStr(s));
}

function hasGroundedYears(view: CVView): boolean {
  if (view.span && extractYears(view.span).length > 0) return true;
  if (view.highlight?.since && extractYears(view.highlight.since).length > 0) return true;
  for (const j of view.jobs) {
    if (extractYears(j.when).length > 0) return true;
  }
  for (const ed of view.education ?? []) {
    if (extractYears(ed.when).length > 0) return true;
  }
  return false;
}

function buildCollageDefs(): string {
  return `<defs>
    <pattern id="${ID}-pleaf" width="24" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
      <rect width="24" height="16" fill="#2f7a3e"/>
      <path d="M0 3h24M0 11h24" stroke="#4da146" stroke-width="3.4" opacity=".65"/>
      <path d="M0 7h24" stroke="#1e552b" stroke-width="2.2" opacity=".55"/>
      <path d="M2 14l10-5 10 4" stroke="#8dc64b" stroke-width="2" fill="none" opacity=".5"/>
    </pattern>
    <pattern id="${ID}-pcat1" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
      <rect width="18" height="18" fill="#3a8c42"/>
      <rect x="0" y="0" width="9" height="18" fill="#5aa846" opacity=".55"/>
      <path d="M0 4h18M0 13h18" stroke="#96cc4f" stroke-width="2.2" opacity=".55"/>
      <path d="M0 9h18" stroke="#225c30" stroke-width="1.8" opacity=".5"/>
    </pattern>
    <pattern id="${ID}-pcat2" width="20" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(-22)">
      <rect width="20" height="16" fill="#77b642"/>
      <path d="M0 3h20" stroke="#b6d854" stroke-width="3.5" opacity=".65"/>
      <path d="M0 10h20" stroke="#42823b" stroke-width="3" opacity=".55"/>
      <circle cx="6" cy="7" r="2.2" fill="#d8e266" opacity=".45"/>
    </pattern>
    <pattern id="${ID}-pcocoon" width="16" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
      <rect width="16" height="22" fill="#7c4921"/>
      <rect x="0" y="0" width="5" height="22" fill="#563014" opacity=".65"/>
      <rect x="9" y="0" width="4" height="22" fill="#b97d32" opacity=".65"/>
      <path d="M0 5h16M0 12h16M0 18h16" stroke="#3e210c" stroke-width=".9" opacity=".45"/>
    </pattern>
    <pattern id="${ID}-psun" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(12)">
      <rect width="20" height="20" fill="#f39822"/>
      <path d="M0 4h20M0 14h20" stroke="#fac53b" stroke-width="4" opacity=".65"/>
      <path d="M0 9h20" stroke="#df681a" stroke-width="2.6" opacity=".55"/>
    </pattern>
    <pattern id="${ID}-pwing" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
      <rect width="18" height="18" fill="#2a739e"/>
      <path d="M0 4h18" stroke="#3ea66b" stroke-width="4.5" opacity=".7"/>
      <path d="M0 12h18" stroke="#eab938" stroke-width="3.4" opacity=".7"/>
      <path d="M0 16h18" stroke="#7d3f7c" stroke-width="2.2" opacity=".6"/>
    </pattern>
    <clipPath id="${ID}-ruler-inner">
      <rect x="2" y="2" width="71" height="1085" rx="2"/>
    </clipPath>
    <clipPath id="${ID}-cocoon-clip">
      <path d="M5 412 C5 392, 19 368, 44 362 C62 358, 71 373, 71 404 C71 434, 60 452, 41 454 C19 455, 5 432, 5 412 Z"/>
    </clipPath>
    <clipPath id="${ID}-leaf-clip">
      <path d="M12 979 C12 932, 45 916, 66 958 C72 975, 71 1018, 69 1049 C44 1054, 13 1056, 10 1018 C8 998, 16 990, 23 985 Z"/>
    </clipPath>
  </defs>`;
}

function buildGrowthRulerSvg(): string {
  // 24" at y=1048 up to 60" at y=40 -> 36 intervals * 28px = 1008px
  let ticks = '';
  for (let inch = 24; inch <= 60; inch++) {
    const y = 1048 - (inch - 24) * 28;
    const isMajor = inch % 6 === 0;
    const x1 = isMajor ? 67 : 71;
    const sw = isMajor ? '1.35' : '0.85';
    const col = isMajor ? '#8c3b23' : '#3a2c22';
    ticks += `<line x1="${x1}" y1="${y}" x2="76" y2="${y}" stroke="${col}" stroke-width="${sw}"/>`;
    ticks += `<text x="78" y="${y + 2.8}" font-family="'Trebuchet MS',sans-serif" font-size="7.9" font-weight="${isMajor ? '700' : '600'}" fill="${isMajor ? '#7a2f19' : '#2b2018'}">-${inch}&quot;</text>`;
  }

  // Sun rays around (37, 94)
  const sunRays = [
    [-28, -6, -46, -12], [-26, -14, -42, -28], [-18, -22, -30, -41], [-8, -26, -12, -47],
    [3, -27, 6, -48], [13, -24, 23, -44], [21, -17, 36, -30], [25, -8, 44, -14],
    [26, 3, 45, 7], [22, 12, 39, 22], [15, 20, 26, 35], [5, 25, 9, 44],
    [-6, 25, -12, 46], [-16, 21, -27, 38], [-23, 13, -40, 21], [-27, 4, -46, 5],
  ]
    .map(([x1, y1, x2, y2], idx) => {
      const c = idx % 3 === 0 ? '#f4b934' : idx % 3 === 1 ? '#eb7c1e' : '#f09a26';
      return `<line x1="${37 + (x1 ?? 0)}" y1="${94 + (y1 ?? 0)}" x2="${37 + (x2 ?? 0)}" y2="${94 + (y2 ?? 0)}" stroke="${c}" stroke-width="3.4" stroke-linecap="butt"/>`;
    })
    .join('');

  // Arched caterpillar segments (31"-36", y=712..852)
  const archPts: [number, number, number, string][] = [
    [13, 834, 8.5, '#3b8c42'],
    [17, 818, 9.2, `url(#${ID}-pcat1)`],
    [19, 801, 9.6, '#5fa944'],
    [22, 783, 10.0, `url(#${ID}-pcat2)`],
    [27, 767, 10.2, '#2d7a47'],
    [35, 756, 10.4, `url(#${ID}-pcat1)`],
    [44, 760, 10.0, '#6db344'],
    [49, 776, 9.6, '#2f7b65'],
    [52, 794, 9.5, `url(#${ID}-pcat2)`],
    [55, 811, 9.2, '#357b42'],
  ];
  const archSegs = archPts
    .map(
      ([cx, cy, r, fill]) =>
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="#1f4c28" stroke-width=".75"/>`,
    )
    .join('');

  // Plump caterpillar vertical pillow segments (38"-43", y=520..656)
  const plumpSegsData: [number, number, number, number, string][] = [
    [10, 594, 5.2, 16, '#65aa44'],
    [16, 593, 5.8, 22, '#2c6c45'],
    [22, 592, 6.4, 26, `url(#${ID}-pcat1)`],
    [29, 591, 6.8, 28, '#7ab843'],
    [36, 590, 7.2, 30, `url(#${ID}-pcat2)`],
    [43, 590, 7.0, 29, '#398643'],
    [50, 591, 6.6, 27, '#296c5a'],
    [56, 592, 6.0, 24, `url(#${ID}-pcat1)`],
  ];
  const plumpSegs = plumpSegsData
    .map(
      ([cx, cy, rx, ry, fill]) =>
        `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="#1e4926" stroke-width=".75"/>`,
    )
    .join('');

  return `<svg class="abs ruler-svg" style="left:16px;top:16px" width="104" height="1091" viewBox="0 0 104 1091" aria-hidden="true">
    ${buildCollageDefs()}
    <rect x="0.75" y="0.75" width="102.5" height="1089.5" rx="3" fill="#f5ede0" stroke="#bfb099" stroke-width="1.2"/>
    <rect x="3" y="3" width="69" height="1085" fill="#faf4e8" opacity=".75"/>
    <line x1="75.5" y1="28" x2="75.5" y2="1060" stroke="#3a2c22" stroke-width="1.2"/>
    <text x="51" y="19" text-anchor="middle" font-family="'Trebuchet MS',sans-serif" font-size="6.8" font-weight="700" letter-spacing="1.1" fill="#6b5443">GROWTH RULER</text>

    ${ticks}

    <g clip-path="url(#${ID}-ruler-inner)">
    <!-- 6. Crown Sun (56"-60") -->
    <g class="ruler-fig" data-ruler-stage="4">
      ${sunRays}
      <circle cx="38" cy="94" r="19.5" fill="url(#${ID}-psun)" stroke="#d96b1b" stroke-width="1"/>
      <path d="M24 88 Q38 74 52 89 Q43 108 25 99 Z" fill="#e86f1c" opacity=".45"/>
      <circle cx="32" cy="90" r="2.1" fill="#cc4e14" opacity=".65"/>
      <circle cx="44" cy="90" r="2.1" fill="#cc4e14" opacity=".65"/>
      <path d="M31 99 Q38 105 46 98" fill="none" stroke="#c44712" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
    </g>

    <!-- 5. Multi-Colored Collage Butterfly (51"-55") -->
    <g class="ruler-fig" data-ruler-stage="4">
      <!-- Left Forewing & Hindwing -->
      <path d="M37 254 C25 224, 15 196, 8 203 C3 208, 4 234, 4 247 C4 259, 15 266, 37 261 Z" fill="url(#${ID}-pwing)" stroke="#231b15" stroke-width="1"/>
      <path d="M37 259 C20 263, 5 261, 6 271 C7 281, 23 279, 37 267 Z" fill="#7c4789" stroke="#231b15" stroke-width=".9"/>
      <path d="M13 214 L35 251 L9 242 Z" fill="#69b848" opacity=".8"/>
      <path d="M18 205 L35 248 L24 203 Z" fill="#2c75a8" opacity=".72"/>
      <circle cx="19" cy="213" r="4.5" fill="#d93829" stroke="#231b15" stroke-width=".7"/>
      <circle cx="19" cy="213" r="1.8" fill="#fae255"/>
      <circle cx="11" cy="251" r="3.4" fill="#e65326"/><circle cx="11" cy="251" r="1.3" fill="#fff"/>
      <!-- Right Forewing & Hindwing -->
      <path d="M39 254 C51 224, 61 196, 68 203 C73 208, 72 234, 72 247 C72 259, 61 266, 39 261 Z" fill="url(#${ID}-pwing)" stroke="#231b15" stroke-width="1"/>
      <path d="M39 259 C56 263, 71 261, 70 271 C69 281, 53 279, 39 267 Z" fill="#7c4789" stroke="#231b15" stroke-width=".9"/>
      <path d="M63 214 L41 251 L67 242 Z" fill="#69b848" opacity=".8"/>
      <path d="M58 205 L41 248 L52 203 Z" fill="#2c75a8" opacity=".72"/>
      <circle cx="57" cy="213" r="4.5" fill="#d93829" stroke="#231b15" stroke-width=".7"/>
      <circle cx="57" cy="213" r="1.8" fill="#fae255"/>
      <circle cx="65" cy="251" r="3.4" fill="#e65326"/><circle cx="65" cy="251" r="1.3" fill="#fff"/>
      <!-- Body & Antennae -->
      <ellipse cx="38" cy="259" rx="2.3" ry="15" fill="#2b2118"/>
      <circle cx="38" cy="242" r="2.8" fill="#d63b29"/>
      <path d="M37 240 Q31 228 26 226 M39 240 Q45 228 50 226" fill="none" stroke="#2b2118" stroke-width=".9" stroke-linecap="round"/>
    </g>

    <!-- 4. Striated Brown Collage Cocoon (45"-49") -->
    <g class="ruler-fig" data-ruler-stage="3">
      <g clip-path="url(#${ID}-cocoon-clip)">
        <rect x="4" y="356" width="69" height="104" fill="url(#${ID}-pcocoon)"/>
        <polygon points="4,356 15,356 13,460 4,460" fill="#4b2b13" opacity=".84"/>
        <polygon points="15,356 23,356 21,460 13,460" fill="#9a6328" opacity=".8"/>
        <polygon points="23,356 30,356 27,460 21,460" fill="#d0963e" opacity=".88"/>
        <polygon points="30,356 41,356 39,460 27,460" fill="#583316" opacity=".84"/>
        <polygon points="41,356 51,356 48,460 39,460" fill="#8b5322" opacity=".8"/>
        <polygon points="51,356 58,356 55,460 48,460" fill="#d9a147" opacity=".9"/>
        <polygon points="58,356 73,356 73,460 55,460" fill="#5e3617" opacity=".86"/>
        <path d="M6 385 Q39 379 70 387 M6 408 Q39 404 71 410 M7 431 Q39 427 69 433" fill="none" stroke="#2d1708" stroke-width="1.1" opacity=".5"/>
      </g>
      <path d="M5 412 C5 392, 19 368, 44 362 C62 358, 71 373, 71 404 C71 434, 60 452, 41 454 C19 455, 5 432, 5 412 Z" fill="none" stroke="#3b210e" stroke-width="1"/>
    </g>

    <!-- 3. Plump Well-Fed Caterpillar (38"-43") -->
    <g class="ruler-fig" data-ruler-stage="2">
      <!-- Tiny brown prolegs -->
      <path d="M18 614v10m7-9v10m14-9v11m8-11v11m7-11v9" stroke="#7c4b23" stroke-width="2.4" stroke-linecap="round"/>
      ${plumpSegs}
      <!-- Scarlet collage head -->
      <ellipse cx="62" cy="593" rx="7.2" ry="18.5" fill="#d83c28" stroke="#8a2013" stroke-width=".8"/>
      <path d="M60 575 Q59 563 61 558 M64 575 Q66 563 68 559" fill="none" stroke="#6c3d77" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="60" cy="596" rx="2.1" ry="3.4" fill="#f5d23b"/><ellipse cx="60" cy="596" rx="1.1" ry="2" fill="#2f853c"/>
      <ellipse cx="65.2" cy="596" rx="2.1" ry="3.4" fill="#f5d23b"/><ellipse cx="65.2" cy="596" rx="1.1" ry="2" fill="#2f853c"/>
    </g>

    <!-- 2. Arched Segmented Caterpillar (31"-36") -->
    <g class="ruler-fig" data-ruler-stage="2">
      <!-- Dorsal bristles & prolegs -->
      <path d="M15 842l-2 7m6-4l-1 7m28-23l-2 6m7-4l-1 6m6-5l0 6" stroke="#734721" stroke-width="2" stroke-linecap="round"/>
      <path d="M16 792l-4-3m5-12l-4-3m7-12l-3-4m10-7l-1-5m11 1l2-5m8 6l4-3" stroke="#7ca63d" stroke-width="1.1"/>
      ${archSegs}
      <!-- Scarlet head -->
      <ellipse cx="62" cy="816" rx="6.8" ry="15.5" fill="#d83c28" stroke="#8a2013" stroke-width=".8"/>
      <path d="M60 801 Q59 790 61 786 M64 801 Q66 790 68 787" fill="none" stroke="#6c3d77" stroke-width="1.9" stroke-linecap="round"/>
      <ellipse cx="59.8" cy="819" rx="2" ry="3.1" fill="#f5d23b"/><ellipse cx="59.8" cy="819" rx="1" ry="1.8" fill="#2f853c"/>
      <ellipse cx="64.8" cy="819" rx="2" ry="3.1" fill="#f5d23b"/><ellipse cx="64.8" cy="819" rx="1" ry="1.8" fill="#2f853c"/>
    </g>

    <!-- 1. Layered Collage Leaf + White Egg (24"-29") -->
    <g class="ruler-fig" data-ruler-stage="1">
      <path d="M3 980 L23 983" stroke="#1d4d29" stroke-width="3.4" stroke-linecap="round"/>
      <g clip-path="url(#${ID}-leaf-clip)">
        <rect x="8" y="918" width="65" height="140" fill="url(#${ID}-pleaf)"/>
        <polygon points="8,982 72,1048 8,1056" fill="#5bb048" opacity=".68"/>
        <polygon points="14,922 68,956 44,996 12,976" fill="#256232" opacity=".62"/>
        <polygon points="26,994 58,1012 46,1048 16,1034" fill="#9bd052" opacity=".52"/>
      </g>
      <path d="M12 979 C12 932, 45 916, 66 958 C72 975, 71 1018, 69 1049 C44 1054, 13 1056, 10 1018 C8 998, 16 990, 23 985 Z" fill="none" stroke="#1d4d29" stroke-width="1"/>
      <path d="M18 982 Q45 1004 68 1047 M32 992 L41 966 M45 1007 L55 982 M36 998 L24 1024 M50 1015 L39 1040" fill="none" stroke="#a8d85c" stroke-width="1" opacity=".75"/>
      <!-- Tiny white egg on leaf -->
      <ellipse cx="53.5" cy="1008.5" rx="4.2" ry="4.8" fill="#1e4b28" opacity=".35"/>
      <ellipse cx="52.5" cy="1007" rx="3.9" ry="4.6" fill="#fffdf8" stroke="#cbbba0" stroke-width=".7"/>
      <circle cx="51.3" cy="1005.4" r="1.2" fill="#ffffff"/>
    </g>
    </g>

    <text x="51" y="1077" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="7.4" fill="#5b4636">ovum → larva → imago</text>
  </svg>`;
}

function buildCycleDiagramSvg(specimenCode: string): string {
  // 378 x 268 circular life-cycle diagram synthesizing uploaded_media_10 & uploaded_media_11
  return `<svg class="cycle-svg" width="378" height="268" viewBox="0 0 378 268" role="group" aria-label="Four-stage butterfly metamorphosis cycle">
    <!-- Soft dusty-rose botanical cycle ring (uploaded_media_11) -->
    <ellipse cx="189" cy="128" rx="124" ry="84" fill="none" stroke="#e3bfb8" stroke-width="15"/>
    <ellipse cx="189" cy="128" rx="108" ry="69" fill="none" stroke="#c79b92" stroke-width="1" stroke-dasharray="3 3"/>

    <!-- 4 Bold Curved Clockwise Directional Arrows (uploaded_media_10) -->
    <!-- Top-Left: Stage I -> Stage II -->
    <path d="M74 82 C72 48, 102 28, 134 32" fill="none" stroke="#281d16" stroke-width="6.5" stroke-linecap="round"/>
    <polygon points="146,35 129,22 131,43" fill="#281d16"/>
    <!-- Top-Right: Stage II -> Stage III -->
    <path d="M244 32 C278 28, 306 50, 304 82" fill="none" stroke="#281d16" stroke-width="6.5" stroke-linecap="round"/>
    <polygon points="301,94 293,76 314,79" fill="#281d16"/>
    <!-- Bottom-Right: Stage III -> Stage IV -->
    <path d="M312 184 C314 214, 286 234, 252 230" fill="none" stroke="#281d16" stroke-width="6.5" stroke-linecap="round"/>
    <polygon points="240,227 257,240 256,219" fill="#281d16"/>
    <!-- Bottom-Left: Stage IV -> Stage I -->
    <path d="M126 230 C92 234, 64 214, 66 184" fill="none" stroke="#281d16" stroke-width="6.5" stroke-linecap="round"/>
    <polygon points="69,172 57,189 78,187" fill="#281d16"/>

    <!-- Center Inscription -->
    <text x="189" y="114" text-anchor="middle" font-family="Georgia,serif" font-size="11" font-weight="700" fill="#8b3b25" letter-spacing=".8">LIFE CYCLE</text>
    <text x="189" y="127" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="9.5" fill="#5e493a">of Specimen</text>
    <text x="189" y="141" text-anchor="middle" font-family="Georgia,serif" font-size="11.5" font-weight="700" fill="#231b15">${safeEsc(specimenCode)}</text>
    <path d="M162 147 Q189 153 216 147" fill="none" stroke="#b98a68" stroke-width=".9"/>

    <!-- STAGE I (Left, 9 o'clock): Eggs / Ovum -->
    <g class="stage-node" data-stage="1" tabindex="0" role="button" aria-label="Highlight Stage I: Ovum">
      <circle class="med-ring" cx="56" cy="126" r="34" fill="#fffdf8" stroke="#231b15" stroke-width="1.8"/>
      <line x1="27" y1="108" x2="85" y2="108" stroke="#231b15" stroke-width="1.2"/>
      <text x="56" y="104" text-anchor="middle" font-family="Georgia,serif" font-size="8.6" font-weight="700" fill="#231b15">Stage I</text>
      <!-- Botanical leaf + golden-white egg cluster -->
      <path d="M27 134 Q42 115 82 128 Q64 150 34 139 Z" fill="#68a83e" stroke="#2c5e22" stroke-width=".8"/>
      <path d="M25 135 Q54 130 80 128" fill="none" stroke="#b8dc72" stroke-width=".9"/>
      <circle cx="51" cy="126" r="2.3" fill="#f7d560" stroke="#9d741a" stroke-width=".4"/>
      <circle cx="56" cy="125" r="2.3" fill="#fff8d9" stroke="#9d741a" stroke-width=".4"/>
      <circle cx="61" cy="127" r="2.3" fill="#f7d560" stroke="#9d741a" stroke-width=".4"/>
      <circle cx="53" cy="131" r="2.3" fill="#fff8d9" stroke="#9d741a" stroke-width=".4"/>
      <circle cx="58" cy="131" r="2.3" fill="#f4c441" stroke="#9d741a" stroke-width=".4"/>
      <circle cx="48" cy="130" r="2.1" fill="#fff8d9" stroke="#9d741a" stroke-width=".4"/>
      <circle cx="55" cy="135" r="2.1" fill="#f7d560" stroke="#9d741a" stroke-width=".4"/>
      <rect class="med-box" x="14" y="163" width="84" height="19" rx="1.5" fill="#fffdf8" stroke="#231b15" stroke-width="1.2"/>
      <text x="56" y="175.5" text-anchor="middle" font-family="Georgia,serif" font-size="8.4" font-weight="700" fill="#231b15">eggs (ovum)</text>
    </g>

    <!-- STAGE II (Top, 12 o'clock): Caterpillar / Larva -->
    <g class="stage-node" data-stage="2" tabindex="0" role="button" aria-label="Highlight Stage II: Larva">
      <circle class="med-ring" cx="189" cy="40" r="34" fill="#fffdf8" stroke="#231b15" stroke-width="1.8"/>
      <line x1="160" y1="22" x2="218" y2="22" stroke="#231b15" stroke-width="1.2"/>
      <text x="189" y="18" text-anchor="middle" font-family="Georgia,serif" font-size="8.6" font-weight="700" fill="#231b15">Stage II</text>
      <!-- Twig + striped monarch caterpillar -->
      <path d="M166 60 L210 42" stroke="#8b5528" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M203 44 Q206 32 212 35 Q209 44 203 44 Z" fill="#77b342"/>
      <path d="M174 55 C178 49, 188 42, 194 31" fill="none" stroke="#39a245" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M174 55 C178 49, 188 42, 194 31" fill="none" stroke="#1d1815" stroke-width="7.5" stroke-dasharray="1.6 3.6" stroke-linecap="butt"/>
      <path d="M194 29 Q189 25 186 26 M195 29 Q198 25 201 26" fill="none" stroke="#1d1815" stroke-width=".9"/>
      <rect class="med-box" x="140" y="77" width="98" height="19" rx="1.5" fill="#fffdf8" stroke="#231b15" stroke-width="1.2"/>
      <text x="189" y="89.5" text-anchor="middle" font-family="Georgia,serif" font-size="8.3" font-weight="700" fill="#231b15">caterpillar (larva)</text>
    </g>

    <!-- STAGE III (Right, 3 o'clock): Chrysalis / Pupa -->
    <g class="stage-node" data-stage="3" tabindex="0" role="button" aria-label="Highlight Stage III: Chrysalis">
      <circle class="med-ring" cx="322" cy="126" r="34" fill="#fffdf8" stroke="#231b15" stroke-width="1.8"/>
      <line x1="293" y1="108" x2="351" y2="108" stroke="#231b15" stroke-width="1.2"/>
      <text x="322" y="104" text-anchor="middle" font-family="Georgia,serif" font-size="8.6" font-weight="700" fill="#231b15">Stage III</text>
      <!-- Twig + hanging jade/gold chrysalis -->
      <path d="M303 118 Q320 123 339 116" fill="none" stroke="#8b5528" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M307 118 Q304 111 310 111 Q312 116 307 118 Z M335 117 Q339 110 343 112 Q341 118 335 117 Z" fill="#74b243"/>
      <line x1="324" y1="120" x2="324" y2="124" stroke="#231b15" stroke-width="1.1"/>
      <path d="M324 124 C317 126, 316 138, 319 152 C323 155, 329 150, 331 139 C332 131, 329 125, 324 124 Z" fill="#6ea63e" stroke="#3c6621" stroke-width=".9"/>
      <path d="M318 133 Q324 131 330 133" fill="none" stroke="#e8c352" stroke-width="1.2"/>
      <path d="M318 139 Q324 142 330 140 M319 145 Q324 147 328 146" fill="none" stroke="#487528" stroke-width=".8"/>
      <rect class="med-box" x="275" y="163" width="94" height="19" rx="1.5" fill="#fffdf8" stroke="#231b15" stroke-width="1.2"/>
      <text x="322" y="175.5" text-anchor="middle" font-family="Georgia,serif" font-size="8.3" font-weight="700" fill="#231b15">chrysalis (pupa)</text>
    </g>

    <!-- STAGE IV (Bottom, 6 o'clock): Adult Monarch Butterfly / Imago -->
    <g class="stage-node" data-stage="4" tabindex="0" role="button" aria-label="Highlight Stage IV: Imago">
      <circle class="med-ring" cx="189" cy="210" r="34" fill="#fffdf8" stroke="#231b15" stroke-width="1.8"/>
      <line x1="160" y1="192" x2="218" y2="192" stroke="#231b15" stroke-width="1.2"/>
      <text x="189" y="188" text-anchor="middle" font-family="Georgia,serif" font-size="8.6" font-weight="700" fill="#231b15">Stage IV</text>
      <!-- Detailed Monarch Butterfly -->
      <path d="M188 214 C178 202, 166 196, 164 202 C162 208, 168 217, 187 218 Z" fill="#e86b24" stroke="#1b1512" stroke-width="1.3"/>
      <path d="M190 214 C200 202, 212 196, 214 202 C216 208, 210 217, 191 218 Z" fill="#e86b24" stroke="#1b1512" stroke-width="1.3"/>
      <path d="M187 218 C174 220, 169 228, 175 234 C180 238, 186 233, 188 223 Z" fill="#f0892d" stroke="#1b1512" stroke-width="1.3"/>
      <path d="M191 218 C204 220, 209 228, 203 234 C198 238, 192 233, 190 223 Z" fill="#f0892d" stroke="#1b1512" stroke-width="1.3"/>
      <!-- Black Monarch venation + white marginal dots -->
      <path d="M170 204 L187 215 M173 211 L187 216 M208 204 L191 215 M205 211 L191 216 M176 229 L187 220 M202 229 L191 220" stroke="#1b1512" stroke-width=".9"/>
      <circle cx="166" cy="202" r=".9" fill="#fff"/><circle cx="166" cy="206" r=".9" fill="#fff"/>
      <circle cx="212" cy="202" r=".9" fill="#fff"/><circle cx="212" cy="206" r=".9" fill="#fff"/>
      <ellipse cx="189" cy="218" rx="1.6" ry="9.5" fill="#1b1512"/>
      <path d="M188 209 Q184 203 181 203 M190 209 Q194 203 197 203" fill="none" stroke="#1b1512" stroke-width=".8"/>
      <rect class="med-box" x="141" y="246" width="96" height="19" rx="1.5" fill="#fffdf8" stroke="#231b15" stroke-width="1.2"/>
      <text x="189" y="258.5" text-anchor="middle" font-family="Georgia,serif" font-size="8.3" font-weight="700" fill="#231b15">butterfly (adult)</text>
    </g>
  </svg>`;
}

function buildMonarchBadgeSvg(): string {
  return `<svg class="wing-badge" width="72" height="50" viewBox="0 0 72 50" aria-hidden="true">
    <path d="M35 28 C23 9, 6 3, 3 11 C1 19, 9 31, 34 31 Z" fill="#e86a24" stroke="#1d1612" stroke-width="1.6"/>
    <path d="M37 28 C49 9, 66 3, 69 11 C71 19, 63 31, 38 31 Z" fill="#e86a24" stroke="#1d1612" stroke-width="1.6"/>
    <path d="M34 31 C16 32, 10 40, 17 46 C23 49, 32 44, 35 35 Z" fill="#f2912f" stroke="#1d1612" stroke-width="1.5"/>
    <path d="M38 31 C56 32, 62 40, 55 46 C49 49, 40 44, 37 35 Z" fill="#f2912f" stroke="#1d1612" stroke-width="1.5"/>
    <path d="M8 11 L34 28 M11 19 L34 29 M16 26 L34 30 M64 11 L38 28 M61 19 L38 29 M56 26 L38 30 M19 42 L34 32 M25 45 L35 34 M53 42 L38 32 M47 45 L37 34" stroke="#1d1612" stroke-width=".95"/>
    <circle cx="6" cy="11" r="1.1" fill="#fff"/><circle cx="6.5" cy="16" r="1.1" fill="#fff"/><circle cx="8.5" cy="21" r="1" fill="#fff"/>
    <circle cx="66" cy="11" r="1.1" fill="#fff"/><circle cx="65.5" cy="16" r="1.1" fill="#fff"/><circle cx="63.5" cy="21" r="1" fill="#fff"/>
    <circle cx="15" cy="42" r=".95" fill="#fff"/><circle cx="20" cy="45.5" r=".95" fill="#fff"/>
    <circle cx="57" cy="42" r=".95" fill="#fff"/><circle cx="52" cy="45.5" r=".95" fill="#fff"/>
    <ellipse cx="36" cy="30" rx="2" ry="12" fill="#1d1612"/>
    <circle cx="36" cy="17" r="2.2" fill="#1d1612"/>
    <path d="M35 16 Q29 8 23 8 M37 16 Q43 8 49 8" fill="none" stroke="#1d1612" stroke-width="1"/>
  </svg>`;
}

function renderJobEntry(
  j: CVView['jobs'][number],
  maxNotes: number,
  compact = false,
): string {
  const hdr = jobHeader(j);
  const showTitleSeparately = cleanStr(hdr).toLowerCase() !== cleanStr(j.title).toLowerCase();
  const notes = (j.notes ?? []).slice(0, maxNotes);
  return `<div class="job-item${compact ? ' compact' : ''}">
    <div class="job-top">
      ${j.when ? `<span class="when-pill">${safeEsc(j.when)}</span>` : ''}
      <strong class="job-org">${safeEsc(hdr)}</strong>
      ${showTitleSeparately && j.title ? `<span class="job-sep">—</span><span class="job-title">${safeEsc(j.title)}</span>` : ''}
    </div>
    ${notes.length ? `<div class="job-notes">${notes.map((n) => safeEsc(n)).join(' · ')}</div>` : ''}
  </div>`;
}

export const metamorphosisTemplate: Template = {
  id: ID,
  name: 'Metamorphosis',
  formula: 'primordial larva to adult imago × four-stage life-cycle diagram × painted-collage growth ruler',
  kind: 'static',
  area: 'natural history',
  personal: false,
  fonts: ['Georgia', 'Palatino Linotype', 'Trebuchet MS', 'Courier New'],
  slots: standardSlots(),

  render(view: CVView): string {
    const grounded = hasGroundedYears(view);
    const spanText = grounded ? deriveSpan(view) : cleanStr(view.span);
    const yearsCount = grounded
      ? deriveYears(view)
      : typeof view.years === 'number' && view.years > 0
        ? view.years
        : 0;

    const specimenCode = `${initials(view.name || 'CV')}-${Math.max(1, view.jobs.length)}S`;
    const contactStr = contactItems(view).map(cleanStr).filter(Boolean).join(' · ');
    const hybStr = hybridLine(view, ' / ');
    const langStr = languagesLine(view, ' · ', 'paren');
    const stackAll = allStackItems(view);
    const stackGroups = view.stack.groups ?? [];
    const eduList = view.education ?? [];

    // Partition jobs across the metamorphosis arc:
    // jobs[0] -> Stage IV (Adult Imago / Current Peak)
    // older jobs -> chronological split between Stage II (Larval Instars) & Stage III (Chrysalis Molt)
    const peakJob = view.jobs[0];
    const olderJobs = view.jobs.slice(1);

    let larvaJobs: CVView['jobs'] = [];
    let chrysalisJobs: CVView['jobs'] = [];

    if (olderJobs.length === 1) {
      const onlyOlder = olderJobs[0];
      if (onlyOlder) larvaJobs = [onlyOlder];
    } else if (olderJobs.length >= 2) {
      const chrysalisCount = Math.max(1, Math.floor(olderJobs.length / 2));
      chrysalisJobs = olderJobs.slice(0, chrysalisCount).reverse();
      larvaJobs = olderJobs.slice(chrysalisCount).reverse();
    }

    // Stage I: Ovum & Substrate (Education, Languages, Nutrient Stack)
    const stackRowsHtml = stackGroups
      .slice(0, 4)
      .map(
        (g) =>
          `<div class="kv-row"><span class="kv-k">${safeEsc(g.label)}:</span> <span class="kv-v">${safeEsc((g.items ?? []).join(', '))}</span></div>`,
      )
      .join('');

    const eduHtml = eduList.length
      ? eduList
          .slice(0, 2)
          .map(
            (ed) =>
              `<div class="kv-row"><span class="kv-k">${ed.when ? `${safeEsc(ed.when)} · ` : ''}${safeEsc(ed.school)}:</span> <span class="kv-v">${safeEsc(ed.what)}</span></div>`,
          )
          .join('')
      : view.base || hybStr
        ? `<div class="kv-row"><span class="kv-k">Habitat:</span> <span class="kv-v">${safeEsc(view.base || '')}${view.base && hybStr ? ' · ' : ''}${hybStr ? `Hybrid: ${safeEsc(hybStr)}` : ''}</span></div>`
        : '';

    const stage1Body = `
      ${view.stack.primary ? `<div class="nutr-bar"><span class="nutr-lbl">PRIMARY SUBSTRATE</span><strong class="nutr-val">${safeEsc(view.stack.primary)}</strong></div>` : ''}
      ${stackRowsHtml || (stackAll.length ? `<div class="kv-row"><span class="kv-k">Nutrients:</span> <span class="kv-v">${safeEsc(stackAll.join(', '))}</span></div>` : '')}
      ${langStr ? `<div class="kv-row"><span class="kv-k">Linguae:</span> <span class="kv-v">${safeEsc(langStr)}</span></div>` : ''}
      ${eduHtml}
      ${!view.stack.primary && !stackRowsHtml && !langStr && !eduHtml ? `<div class="kv-row"><span class="kv-v">${safeEsc(view.role || view.name || 'Primordial substrate ready')}</span></div>` : ''}
    `;

    // Stage II: Larval Instars (Early Field Chew)
    const larvaMaxNotes = larvaJobs.length >= 3 ? 1 : 2;
    const stage2Body = larvaJobs.length
      ? larvaJobs.slice(0, 4).map((j) => renderJobEntry(j, larvaMaxNotes, larvaJobs.length >= 3)).join('')
      : peakJob
        ? `<div class="fallback-note"><strong>Foundational Instar:</strong> Early field conditioning leading into <em>${safeEsc(jobHeader(peakJob))}</em>${stackAll.length ? ` across ${safeEsc(stackAll.slice(0, 4).join(', '))}` : ''}.</div>`
        : `<div class="fallback-note"><strong>Foundational Instar:</strong> ${safeEsc(view.role || 'Field conditioning & raw problem ingestion')}.</div>`;

    // Stage III: Chrysalis Molt (Systems Hardening & Architecture)
    const chrysalisMaxNotes = chrysalisJobs.length >= 2 ? 2 : 3;
    const moltSynthesis =
      chrysalisJobs.length === 1 && stackAll.length
        ? `<div class="molt-note"><span class="kv-k">Pupal Synthesis:</span> ${safeEsc(stackAll.slice(0, 6).join(' · '))}</div>`
        : '';
    const chrysalisLeftHtml = chrysalisJobs.length
      ? chrysalisJobs.slice(0, 3).map((j) => renderJobEntry(j, chrysalisMaxNotes, chrysalisJobs.length >= 2)).join('') + moltSynthesis
      : peakJob
        ? `<div class="fallback-note"><strong>Metamorphic Restructuring:</strong> Structural synthesis bridging foundational work${larvaJobs[0] ? ` (${safeEsc(jobHeader(larvaJobs[0]))})` : ''} into <em>${safeEsc(peakJob.title)}</em> at <em>${safeEsc(jobHeader(peakJob))}</em>.</div>`
        : `<div class="fallback-note"><strong>Metamorphic Restructuring:</strong> ${safeEsc(view.summary || view.role || 'Architectural consolidation inside the pupal case')}.</div>`;

    const histoPillars = [
      ...(view.highlight?.duties ?? []),
      ...stackAll.slice(0, 8),
    ].slice(0, 8);

    const chrysalisRightHtml = `
      <div class="histo-box">
        <div class="histo-hd">STRUCTURAL HISTOGENESIS</div>
        <div class="chips">
          ${
            histoPillars.length
              ? histoPillars.map((item) => `<span class="chip">${safeEsc(item)}</span>`).join('')
              : `<span class="chip">${safeEsc(view.role || 'Systems Core')}</span>`
          }
        </div>
      </div>
    `;

    // Stage IV: Emerged Imago (Current Peak, Flagship Highlight & Proof)
    const h = view.highlight;
    const proofs = view.proof ?? [];
    const rangeSummary = [view.base, hybStr ? `Hybrid (${hybStr})` : '', spanText].filter(Boolean).join(' · ');

    const stage4LeftHtml = `
      <div class="sub-hd">CURRENT FLIGHT · LEAD ROLE</div>
      ${
        peakJob
          ? renderJobEntry(peakJob, 3, false)
          : `<div class="fallback-note"><strong>${safeEsc(view.name || 'Specialist')}</strong>${view.role ? ` — ${safeEsc(view.role)}` : ''}</div>`
      }
      ${
        h && h.duties && h.duties.length
          ? `<div class="duties-line"><span class="kv-k">Stewardship:</span> ${safeEsc(h.duties.join(' · '))}</div>`
          : ''
      }
      ${rangeSummary ? `<div class="duties-line"><span class="kv-k">Provenance:</span> ${safeEsc(rangeSummary)}</div>` : ''}
    `;

    const stage4RightHtml = h
      ? `
        <div class="sub-hd">FLAGSHIP SPECIMEN · FULL WINGSPAN</div>
        <div class="hl-head">
          <strong class="hl-name">${safeEsc(h.name)}</strong>
          ${h.role ? `<span class="hl-role">${safeEsc(h.role)}</span>` : ''}
          ${h.since ? `<span class="when-pill">${safeEsc(h.since)}</span>` : ''}
          ${h.license ? `<span class="lic-pill">${safeEsc(h.license)}</span>` : ''}
        </div>
        ${h.what ? `<div class="hl-what">${safeEsc(h.what)}</div>` : ''}
        ${
          h.url || h.install
            ? `<div class="hl-meta">${h.url ? `<span class="mono-tag">${safeEsc(h.url)}</span>` : ''}${h.install ? `<code class="mono-cmd">${safeEsc(h.install)}</code>` : ''}</div>`
            : ''
        }
        ${
          h.features && h.features.length
            ? `<div class="chips wing-chips">${h.features.slice(0, 8).map((f) => `<span class="chip imago-chip">${safeEsc(f)}</span>`).join('')}</div>`
            : ''
        }
      `
      : `
        <div class="sub-hd">EMERGED DISCIPLINE · INSTRUMENTATION</div>
        <div class="hl-what">${safeEsc(view.role || view.summary || 'Full operational wingspan')}</div>
        ${
          stackAll.length
            ? `<div class="chips wing-chips">${stackAll.slice(0, 8).map((s) => `<span class="chip imago-chip">${safeEsc(s)}</span>`).join('')}</div>`
            : ''
        }
      `;

    const proofHtml = proofs.length
      ? proofs
          .slice(0, 2)
          .map((p) => `<div class="proof-line"><span class="proof-badge">PROOF</span> ${safeEsc(proofSummary(p))}</div>`)
          .join('')
      : `<div class="proof-line"><span class="proof-badge">VERIFIED</span> ${safeEsc(
          [view.name, view.role, spanText, stackAll.slice(0, 4).join(', ')].filter(Boolean).join(' · ') ||
            'Complete metamorphic record',
        )}</div>`;

    // Masthead metadata parts
    const locParts: string[] = [];
    if (view.role) locParts.push(`<strong>${safeEsc(view.role)}</strong>`);
    if (view.base) locParts.push(safeEsc(view.base));
    if (hybStr) locParts.push(`Hybrid: ${safeEsc(hybStr)}`);

    const css = `
#${ID}{background:#faf5ed;color:#231b15;font-family:Georgia,'Palatino Linotype',serif}
#${ID}:before{content:"";position:absolute;inset:8px;border:1.5px solid #bda98e;outline:1px solid #dfd3c0;outline-offset:-4px;pointer-events:none;z-index:3}
#${ID} .main{position:absolute;left:130px;top:16px;width:646px;height:1091px}
#${ID} .mast{height:92px;border-bottom:2px double #b69e82;padding-bottom:5px;overflow:hidden}
#${ID} .kicker-row{display:flex;align-items:center;justify-content:space-between;gap:8px;height:18px}
#${ID} .kicker{font:700 8.5px/1 'Trebuchet MS',sans-serif;letter-spacing:.18em;color:#8c3b23;text-transform:uppercase;white-space:nowrap}
#${ID} .mast-right{display:flex;align-items:center;gap:6px;flex-shrink:0}
#${ID} .span-pill{font:700 8.8px/1 'Courier New',monospace;background:#efe4d2;color:#3d2b1e;border:1px solid #c5b093;border-radius:2px;padding:2px 6px;white-space:nowrap}
#${ID} .cycle-btn{font:700 8.5px/1 'Trebuchet MS',sans-serif;background:#fdf8ef;color:#8c3b23;border:1px solid #b85239;border-radius:2px;padding:2.5px 7px;cursor:pointer;letter-spacing:.04em}
#${ID} .cycle-btn:hover{background:#f5e3dc}
#${ID} h1{font:700 24px/1.12 Georgia,'Palatino Linotype',serif;color:#1e1610;letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
#${ID} .role-row{font-size:11px;line-height:1.28;color:#3f3025;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
#${ID} .role-row strong{color:#231b15}
#${ID} .contact-row{font:400 9.6px/1.25 'Courier New',monospace;color:#5a4636;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}

#${ID} .band-cycle{display:flex;gap:10px;height:270px;margin-top:6px;align-items:stretch}
#${ID} .syn-card{width:258px;flex-shrink:0;background:#fdf9f1;border:1px solid #cbb99f;border-radius:3px;padding:8px 10px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}
#${ID} .syn-hd{font:700 8px/1 'Trebuchet MS',sans-serif;letter-spacing:.15em;color:#7a331d;text-transform:uppercase;border-bottom:1px solid #e2d5c1;padding-bottom:4px}
#${ID} .syn-txt{font:italic 10.6px/1.36 Georgia,serif;color:#2e231b;margin-top:5px;max-height:102px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:7;-webkit-box-orient:vertical}
#${ID} .idx-box{margin-top:6px;border-top:1px dashed #d3c2aa;padding-top:5px;display:flex;flex-direction:column;gap:3.5px}
#${ID} .idx-hd{font:700 7.6px/1 'Trebuchet MS',sans-serif;letter-spacing:.13em;color:#6c5645;margin-bottom:1px}
#${ID} .idx-row{display:flex;align-items:center;justify-content:space-between;font:600 8.8px/1.2 'Trebuchet MS',sans-serif;color:#3a2b20;padding:2px 5px;border-radius:2px;background:#f5ede0;cursor:pointer;border:1px solid transparent}
#${ID} .idx-row span:last-child{font:700 8px/1 'Courier New',monospace;color:#8c3b23}
#${ID} .cycle-wrap{flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden}
#${ID} .stage-node{cursor:pointer}

#${ID} .stages-grid{margin-top:6px;display:flex;flex-direction:column;gap:7px;height:717px}
#${ID} .top-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px;height:204px}
#${ID} .stage-card{background:#fdf9f1;border:1px solid #c8b69b;border-radius:3px;overflow:hidden;display:flex;flex-direction:column;transition:border-color .18s,box-shadow .18s,opacity .18s}
#${ID} .sc-hd{display:flex;align-items:center;justify-content:space-between;padding:4.5px 9px;background:#efe5d4;border-bottom:1px solid #d1bfa4;flex-shrink:0}
#${ID} .sc-title{font:700 8.8px/1 'Trebuchet MS',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#2b2017}
#${ID} .sc-inch{font:700 8.4px/1 'Courier New',monospace;color:#7f341d;background:#fbf5ea;border:1px solid #ccb698;padding:1.5px 5px;border-radius:2px}
#${ID} .sc-body{padding:6px 9px;overflow:hidden;flex:1;font-size:10px;line-height:1.32}

#${ID} .stage-card[data-stage-card="1"] .sc-hd{border-left:4px solid #498f3e}
#${ID} .stage-card[data-stage-card="2"] .sc-hd{border-left:4px solid #2e7a53}
#${ID} .stage-card[data-stage-card="3"]{height:168px}
#${ID} .stage-card[data-stage-card="3"] .sc-hd{border-left:4px solid #9d6326;background:#efe2ce}
#${ID} .s3-grid{display:grid;grid-template-columns:1.65fr 1fr;gap:10px;height:136px;overflow:hidden}

#${ID} .stage-card[data-stage-card="4"]{height:331px;background:#fefaf1;border:1.6px solid #b55033;box-shadow:inset 0 0 0 2px #f4e3d3}
#${ID} .stage-card[data-stage-card="4"] .sc-hd{background:linear-gradient(90deg,#f5dfd4,#f4ead7);border-bottom:1px solid #cfa38e;padding:5px 10px}
#${ID} .stage-card[data-stage-card="4"] .sc-title{color:#7c2b16;font-size:9.2px}
#${ID} .s4-body{padding:7px 11px 5px;display:flex;flex-direction:column;justify-content:space-between;flex:1;overflow:hidden}
#${ID} .s4-cols{display:grid;grid-template-columns:1fr 1.22fr;gap:12px;height:218px;overflow:hidden}
#${ID} .s4-col{overflow:hidden;position:relative}
#${ID} .wing-float{float:right;margin:0 0 3px 6px}

#${ID} .nutr-bar{display:flex;align-items:center;justify-content:space-between;background:#ebf2e3;border:1px solid #b6cfa4;border-radius:2px;padding:3px 7px;margin-bottom:4px}
#${ID} .nutr-lbl{font:700 7.6px/1 'Trebuchet MS',sans-serif;letter-spacing:.1em;color:#2f6329}
#${ID} .nutr-val{font:700 10.4px/1 Georgia,serif;color:#1c4218}
#${ID} .kv-row{margin-bottom:3.2px;font-size:9.7px;line-height:1.28;overflow:hidden}
#${ID} .kv-k{font:700 8.6px/1.2 'Trebuchet MS',sans-serif;color:#654e3d;text-transform:uppercase;letter-spacing:.04em}
#${ID} .kv-v{color:#231b15}

#${ID} .job-item{margin-bottom:5px;padding-bottom:4px;border-bottom:1px dotted #dfd2be}
#${ID} .job-item:last-child{border-bottom:none;margin-bottom:0;padding-bottom:0}
#${ID} .job-item.compact{margin-bottom:3.5px;padding-bottom:2.5px}
#${ID} .job-top{font-size:10px;line-height:1.26;color:#231b15}
#${ID} .when-pill{display:inline-block;font:700 8.2px/1 'Courier New',monospace;background:#efe4d2;color:#5a3e28;border:1px solid #cbb699;border-radius:2px;padding:1.5px 4px;margin-right:4px;vertical-align:1px}
#${ID} .job-org{font-weight:700;color:#1e1610}
#${ID} .job-sep{margin:0 3px;color:#8a725d}
#${ID} .job-title{font-style:italic;color:#413124}
#${ID} .job-notes{font-size:9.3px;line-height:1.26;color:#4f3e30;margin-top:1.5px}
#${ID} .fallback-note{font-size:9.7px;line-height:1.34;color:#433427;padding:4px 0}

#${ID} .histo-box{background:#f7efe1;border:1px solid #d5c1a3;border-radius:2px;padding:6px 7px;height:100%;overflow:hidden}
#${ID} .histo-hd{font:700 7.6px/1 'Trebuchet MS',sans-serif;letter-spacing:.1em;color:#7d4c1e;margin-bottom:5px}
#${ID} .chips{display:flex;flex-wrap:wrap;gap:3.5px}
#${ID} .chip{font:600 8.4px/1.15 'Trebuchet MS',sans-serif;background:#fffcf6;border:1px solid #cbb697;color:#3c2d20;border-radius:2px;padding:2px 5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#${ID} .imago-chip{background:#fdf3eb;border-color:#d89c80;color:#5b2412}

#${ID} .sub-hd{font:700 7.9px/1 'Trebuchet MS',sans-serif;letter-spacing:.12em;color:#8c3b23;text-transform:uppercase;margin-bottom:4px;border-bottom:1px solid #ead8c7;padding-bottom:3px}
#${ID} .duties-line{margin-top:5px;font-size:9.4px;line-height:1.28;color:#3d2e22}
#${ID} .hl-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px;margin-bottom:2px}
#${ID} .hl-name{font:700 12.2px/1.15 Georgia,serif;color:#7c2914}
#${ID} .hl-role{font:italic 9.8px/1.15 Georgia,serif;color:#4b382a}
#${ID} .lic-pill{font:700 7.8px/1 'Courier New',monospace;background:#f4e3d7;color:#7c2914;border:1px solid #d39e84;border-radius:2px;padding:1.5px 4px}
#${ID} .hl-what{font-size:9.8px;line-height:1.28;color:#2b2018;margin-bottom:4px}
#${ID} .hl-meta{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:5px}
#${ID} .mono-tag,#${ID} .mono-cmd{font:600 8.5px/1.15 'Courier New',monospace;background:#f4ece0;border:1px solid #d2bfa4;color:#37291e;padding:1.5px 5px;border-radius:2px}
#${ID} .wing-chips{margin-top:2px}

#${ID} .molt-note{margin-top:6px;padding-top:5px;border-top:1px dashed #dfd1bc;font-size:9.3px;line-height:1.3;color:#4a392b}
#${ID} .proof-bar{border-top:1px dashed #cfa58c;background:#f8ede2;margin:4px -11px -5px;padding:5px 11px;min-height:48px;max-height:64px;overflow:hidden;display:flex;flex-direction:column;justify-content:center;gap:2.5px}
#${ID} .proof-line{font-size:9.3px;line-height:1.25;color:#2b1f17;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#${ID} .proof-badge{display:inline-block;font:700 7.5px/1 'Trebuchet MS',sans-serif;letter-spacing:.09em;background:#8c3b23;color:#fffdf8;padding:2px 4.5px;border-radius:2px;margin-right:5px;vertical-align:1px}

#${ID}.has-active .stage-card{opacity:.42}
#${ID}.has-active .stage-card.is-active{opacity:1;border-color:#c95026;box-shadow:0 0 0 2px rgba(201,80,38,.22)}
#${ID}.has-active .ruler-fig{opacity:.28;transition:opacity .18s}
#${ID}.has-active .ruler-fig.is-active{opacity:1}
#${ID} .stage-node.is-active .med-ring{stroke:#c95026;stroke-width:3}
#${ID} .stage-node.is-active .med-box{fill:#fbe9e1;stroke:#c95026}
#${ID} .idx-row.is-active{border-color:#c95026;background:#fbe9e1}

@media print{
  #${ID} .cycle-btn{display:none!important}
  #${ID}.has-active .stage-card,#${ID}.has-active .ruler-fig{opacity:1!important;box-shadow:none!important}
}
`;

    const body = `
  ${buildGrowthRulerSvg()}
  <div class="main">
    <header class="mast">
      <div class="kicker-row">
        <div class="kicker">Tabula Metamorphoseos · Metamorphosis of a Specialist</div>
        <div class="mast-right">
          ${spanText ? `<span class="span-pill">${safeEsc(spanText)}${yearsCount ? ` · ${yearsCount}y` : ''}</span>` : ''}
          <button type="button" class="cycle-btn" data-action="cycle">↻ Cycle Stages</button>
        </div>
      </div>
      <h1>${safeEsc(view.name || 'Unnamed Specimen')}</h1>
      ${locParts.length ? `<div class="role-row">${locParts.join(' · ')}</div>` : ''}
      ${contactStr ? `<div class="contact-row">${safeEsc(contactStr)}</div>` : ''}
    </header>

    <div class="band-cycle">
      <aside class="syn-card">
        <div>
          <div class="syn-hd">Observatio · Specimen Synopsis</div>
          <p class="syn-txt">${safeEsc(view.summary || view.role || 'Metamorphic progression from foundational substrate to full adult imago.')}</p>
        </div>
        <div class="idx-box">
          <div class="idx-hd">METAMORPHIC ELEVATION INDEX</div>
          <div class="idx-row" data-stage-jump="1"><span>I · Ovum &amp; Substrate</span><span>24&quot;–29&quot;</span></div>
          <div class="idx-row" data-stage-jump="2"><span>II · Larval Instars</span><span>31&quot;–43&quot;</span></div>
          <div class="idx-row" data-stage-jump="3"><span>III · Chrysalis Molt</span><span>45&quot;–49&quot;</span></div>
          <div class="idx-row" data-stage-jump="4"><span>IV · Emerged Imago</span><span>51&quot;–60&quot;</span></div>
        </div>
      </aside>
      <div class="cycle-wrap">
        ${buildCycleDiagramSvg(specimenCode)}
      </div>
    </div>

    <div class="stages-grid">
      <div class="top-pair">
        <article class="stage-card" data-stage-card="1">
          <div class="sc-hd">
            <span class="sc-title">Stage I · Ovum &amp; Substrate</span>
            <span class="sc-inch">24&quot;–29&quot;</span>
          </div>
          <div class="sc-body">${stage1Body}</div>
        </article>
        <article class="stage-card" data-stage-card="2">
          <div class="sc-hd">
            <span class="sc-title">Stage II · Larval Instars</span>
            <span class="sc-inch">31&quot;–43&quot;</span>
          </div>
          <div class="sc-body">${stage2Body}</div>
        </article>
      </div>

      <article class="stage-card" data-stage-card="3">
        <div class="sc-hd">
          <span class="sc-title">Stage III · Chrysalis Molt — Deep Architecture &amp; Hardening</span>
          <span class="sc-inch">45&quot;–49&quot;</span>
        </div>
        <div class="sc-body">
          <div class="s3-grid">
            <div style="overflow:hidden">${chrysalisLeftHtml}</div>
            <div>${chrysalisRightHtml}</div>
          </div>
        </div>
      </article>

      <article class="stage-card" data-stage-card="4">
        <div class="sc-hd">
          <span class="sc-title">Stage IV · Emerged Imago — Adult Butterfly, Flagship &amp; Proof</span>
          <span class="sc-inch">51&quot;–60&quot;</span>
        </div>
        <div class="s4-body">
          <div class="s4-cols">
            <div class="s4-col">${stage4LeftHtml}</div>
            <div class="s4-col">
              <div class="wing-float">${buildMonarchBadgeSvg()}</div>
              ${stage4RightHtml}
            </div>
          </div>
          <div class="proof-bar">${proofHtml}</div>
        </div>
      </article>
    </div>
  </div>
`;

    const script = `(function(){var root=document.getElementById('${ID}');if(!root)return;var cur=0;var labels=['\\u21bb Cycle Stages','Stage I \\u00b7 24"\\u201329"','Stage II \\u00b7 31"\\u201343"','Stage III \\u00b7 45"\\u201349"','Stage IV \\u00b7 51"\\u201360"'];var btn=root.querySelector('[data-action="cycle"]');var nodes=[].slice.call(root.querySelectorAll('[data-stage]'));var jumps=[].slice.call(root.querySelectorAll('[data-stage-jump]'));var cards=[].slice.call(root.querySelectorAll('[data-stage-card]'));var figs=[].slice.call(root.querySelectorAll('[data-ruler-stage]'));function setStage(n){cur=n;root.classList.toggle('has-active',cur>0);if(btn)btn.textContent=labels[cur]||labels[0];nodes.forEach(function(el){el.classList.toggle('is-active',Number(el.getAttribute('data-stage'))===cur);});jumps.forEach(function(el){el.classList.toggle('is-active',Number(el.getAttribute('data-stage-jump'))===cur);});cards.forEach(function(el){el.classList.toggle('is-active',Number(el.getAttribute('data-stage-card'))===cur);});figs.forEach(function(el){el.classList.toggle('is-active',Number(el.getAttribute('data-ruler-stage'))===cur);});}function toggle(n){setStage(cur===n?0:n);}if(btn){btn.addEventListener('click',function(){setStage((cur+1)%5);});}nodes.forEach(function(el){el.addEventListener('click',function(){toggle(Number(el.getAttribute('data-stage'))||0);});el.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle(Number(el.getAttribute('data-stage'))||0);}});});jumps.forEach(function(el){el.addEventListener('click',function(){toggle(Number(el.getAttribute('data-stage-jump'))||0);});});})();`;

    return wrapFragment({
      id: ID,
      name: this.name,
      formula: this.formula,
      view,
      css,
      body,
      script,
    });
  },
};
