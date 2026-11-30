import type { CVView, RenderOptions, Template } from '../types.js';
import {
  contactItems,
  deriveSpan,
  esc,
  extractYears,
  hybridLine,
  jobHeader,
  langCode,
  languagesLine,
  proofSummary,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'holiday-poo';

function cleanUrlText(raw?: string): string {
  if (!raw) return '';
  return raw.trim().replace(/^https?:\/\//i, '');
}

function safeSpan(view: CVView): string {
  if (view.span && view.span.trim()) return view.span.trim();
  const ys: number[] = [];
  if (view.highlight?.since) ys.push(...extractYears(view.highlight.since));
  for (const j of view.jobs) ys.push(...extractYears(j.when));
  for (const ed of view.education ?? []) ys.push(...extractYears(ed.when));
  if (ys.length === 0) return '';
  return deriveSpan(view);
}

function hollyCornerSvg(cls = 'holly-svg'): string {
  return `<svg class="${cls}" viewBox="0 0 30 24" width="26" height="21" aria-hidden="true">
    <polygon points="14,12 5,4 9,10 2,11 8,15 4,20 13,16" fill="#1d7c2a" stroke="#1c1410" stroke-width="1.4" stroke-linejoin="round"/>
    <polygon points="15,12 25,4 21,10 28,12 21,16 25,21 16,16" fill="#259434" stroke="#1c1410" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="14" cy="14" r="3.1" fill="#d41128" stroke="#1c1410" stroke-width="1.3"/>
    <circle cx="18" cy="11.5" r="2.8" fill="#e01e34" stroke="#1c1410" stroke-width="1.3"/>
    <circle cx="11" cy="11.2" r="2.7" fill="#c30d22" stroke="#1c1410" stroke-width="1.3"/>
  </svg>`;
}

function smudgePinSvg(seedIdx: number): string {
  const rot = ((seedIdx * 37) % 28) - 14;
  return `<svg class="smudge-pin" viewBox="0 0 24 18" width="21" height="16" aria-hidden="true">
    <g transform="rotate(${rot} 12 9)">
      <path d="M3,9 C2,5 7,2 13,3 C18,3 22,6 20,10 C19,14 14,16 9,15 C5,15 3,12 3,9 Z" fill="#5b2812" stroke="#24130a" stroke-width="1.2"/>
      <path d="M7,8 C7,6 10,5 14,6 C16,7 17,9 15,11 C13,12 8,11 7,8 Z" fill="#3c1809"/>
      <ellipse cx="14" cy="6.3" rx="2.3" ry="0.95" fill="#fff7eb" opacity="0.76"/>
    </g>
  </svg>`;
}

function buildSceneBackdropSvg(): string {
  const bulbColors = ['#d8192b', '#f2b518', '#239436', '#2b68d8', '#c82582'];
  let bulbs = '';
  for (let i = 0; i < 13; i++) {
    const x = 32 + i * 61;
    const sag = i % 2 === 0 ? 15 : 22;
    const col = bulbColors[i % bulbColors.length] ?? '#d8192b';
    const tilt = i % 2 === 0 ? -14 : 13;
    bulbs += `<g transform="translate(${x},${sag}) rotate(${tilt})">
      <rect x="-3" y="-4" width="6" height="4.5" fill="#2a3529" stroke="#151210" stroke-width="1.1"/>
      <path d="M-4.5,0.5 C-6,5 -4,11 0,13 C4,11 6,5 4.5,0.5 Z" fill="${col}" stroke="#151210" stroke-width="1.3"/>
      <ellipse cx="-1.3" cy="4.8" rx="1.1" ry="2.4" fill="#fffdf6" opacity="0.68"/>
    </g>`;
  }

  let slats = '';
  for (let x = 24; x < 794; x += 32) {
    slats += `<line x1="${x}" y1="154" x2="${x}" y2="226" stroke="#5c5b6b" stroke-width="1.4"/>`;
  }

  let tiles = '';
  for (let x = 38; x < 794; x += 42) {
    tiles += `<line x1="${x}" y1="238" x2="${x}" y2="1098" stroke="#d5d3e0" stroke-width="1"/>`;
  }
  for (let y = 274; y < 1098; y += 42) {
    tiles += `<line x1="0" y1="${y}" x2="794" y2="${y}" stroke="#d5d3e0" stroke-width="1"/>`;
  }

  return `<svg class="scene-bg" viewBox="0 0 794 1123" width="794" height="1123" aria-hidden="true">
    <defs>
      <filter id="${ID}-cut" x="-0.06" y="-0.06" width="1.15" height="1.15">
        <feDropShadow dx="2.5" dy="3" stdDeviation="0" flood-color="#1b1410" flood-opacity="0.34"/>
      </filter>
      <filter id="${ID}-paper" x="-0.08" y="-0.08" width="1.18" height="1.18">
        <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" seed="19" result="fib"/>
        <feColorMatrix in="fib" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.09 0" result="fiba"/>
        <feComposite in="fiba" in2="SourceAlpha" operator="in" result="clipped"/>
        <feBlend in="SourceGraphic" in2="clipped" mode="multiply" result="grained"/>
        <feDropShadow in="grained" dx="2.5" dy="3" stdDeviation="0" flood-color="#18110c" flood-opacity="0.4"/>
      </filter>
    </defs>

    <!-- Construction-paper winter sky -->
    <rect x="0" y="0" width="794" height="154" fill="#cbc9d8"/>

    <!-- Cutout snowy mountain range -->
    <g filter="url(#${ID}-cut)">
      <polygon points="0,148 0,74 96,34 198,88 308,28 432,86 548,30 668,78 756,36 794,62 794,148" fill="#234e2a" stroke="#18271a" stroke-width="1.8"/>
      <polygon points="62,48 96,34 134,54 114,59 98,51 81,58" fill="#f1f3f8"/>
      <polygon points="268,46 308,28 352,52 330,56 310,46 289,55" fill="#f1f3f8"/>
      <polygon points="508,49 548,30 590,52 569,57 549,47 528,56" fill="#f1f3f8"/>
      <polygon points="722,52 756,36 786,56 766,60 752,50 737,58" fill="#f1f3f8"/>
    </g>

    <!-- Evergreen cutout pines with chunky white snow tiers -->
    <g filter="url(#${ID}-cut)">
      <g transform="translate(8,18)">
        <polygon points="28,8 6,46 18,46 3,82 16,82 0,122 56,122 40,82 53,82 38,46 50,46" fill="#1e7d2b" stroke="#142917" stroke-width="1.6"/>
        <polygon points="28,8 14,32 23,29 28,35 34,28 42,32" fill="#f5f6fa"/>
        <polygon points="15,52 5,74 17,70 28,77 39,70 50,74 41,52 30,57" fill="#f5f6fa"/>
      </g>
      <g transform="translate(534,26)">
        <polygon points="26,6 6,42 16,42 2,76 15,76 0,114 52,114 37,76 50,76 36,42 46,42" fill="#1b6e26" stroke="#142917" stroke-width="1.6"/>
        <polygon points="26,6 13,29 21,26 26,32 32,26 39,29" fill="#f5f6fa"/>
        <polygon points="13,48 4,68 16,65 26,71 36,65 47,68 38,48 26,53" fill="#f5f6fa"/>
      </g>
      <g transform="translate(742,22)">
        <polygon points="26,6 6,44 16,44 2,80 14,80 0,118 52,118 38,80 50,80 36,44 46,44" fill="#1e7d2b" stroke="#142917" stroke-width="1.6"/>
        <polygon points="26,6 14,30 22,27 27,33 33,27 40,30" fill="#f5f6fa"/>
      </g>
    </g>

    <!-- Paper-punch snowflakes -->
    <circle cx="164" cy="44" r="2.6" fill="#fafbfe"/>
    <circle cx="238" cy="64" r="2.1" fill="#fafbfe"/>
    <circle cx="388" cy="40" r="2.5" fill="#fafbfe"/>
    <circle cx="474" cy="58" r="2.2" fill="#fafbfe"/>
    <circle cx="634" cy="42" r="2.6" fill="#fafbfe"/>

    <!-- Slanted paper snowbank -->
    <polygon points="0,128 240,116 530,130 794,118 794,152 0,152" fill="#eef0f6" stroke="#b5b7c6" stroke-width="1.2"/>

    <!-- Bathroom grey wainscoting + lime counter trim + pale tile wall -->
    <rect x="0" y="146" width="794" height="8" fill="#e9e8f1" stroke="#262329" stroke-width="1.5"/>
    <rect x="0" y="154" width="794" height="72" fill="#706f80"/>
    ${slats}
    <rect x="0" y="226" width="794" height="12" fill="#98f22a" stroke="#222e12" stroke-width="1.6"/>
    <rect x="0" y="238" width="794" height="860" fill="#e6e4ee"/>
    ${tiles}

    <!-- Festive string lights along top -->
    <path d="M0,8 Q62,25 124,11 Q186,25 248,11 Q310,25 372,11 Q434,25 496,11 Q558,25 620,11 Q682,25 744,11 L794,16" fill="none" stroke="#1d1918" stroke-width="2.2"/>
    <g filter="url(#${ID}-cut)">${bulbs}</g>

    <!-- Dark bathroom wood floorboard & cocoa smudge trail at bottom -->
    <rect x="0" y="1098" width="794" height="25" fill="#492516" stroke="#201009" stroke-width="1.8"/>
    <line x1="0" y1="1107" x2="794" y2="1107" stroke="#34190e" stroke-width="1"/>
    <g opacity="0.95">
      <ellipse cx="596" cy="1110" rx="13" ry="4" fill="#2c1207"/>
      <ellipse cx="644" cy="1113" rx="17" ry="4.6" fill="#361609"/>
      <ellipse cx="696" cy="1109" rx="19" ry="4.8" fill="#2c1207"/>
      <ellipse cx="748" cy="1112" rx="14" ry="4.2" fill="#361609"/>
    </g>
  </svg>`;
}

function buildMascotHeroSvg(): string {
  return `<svg class="mascot-svg" viewBox="0 0 220 214" width="214" height="208" aria-hidden="true">
    <!-- Gleaming white porcelain tank & bowl rim -->
    <g filter="url(#${ID}-cut)">
      <polygon points="38,28 184,26 186,112 36,114" fill="#f1f3f9" stroke="#232028" stroke-width="2.1" stroke-linejoin="round"/>
      <polygon points="31,18 191,16 189,30 33,32" fill="#fbfcff" stroke="#232028" stroke-width="2.1" stroke-linejoin="round"/>
      <rect x="44" y="38" width="18" height="6" rx="2" fill="#b7bccb" stroke="#232028" stroke-width="1.6"/>
      <circle cx="44" cy="41" r="4" fill="#d8dce8" stroke="#232028" stroke-width="1.6"/>

      <!-- Oval porcelain toilet seat upright backdrop + gleaming front rim ledge -->
      <ellipse cx="112" cy="138" rx="74" ry="44" fill="#f8f9fd" stroke="#232028" stroke-width="2.2"/>
      <ellipse cx="112" cy="142" rx="46" ry="25" fill="#dfe3f0" stroke="#9ca2b8" stroke-width="1.6"/>
      <rect x="74" y="128" width="12" height="9" fill="#1b191e"/>
      <rect x="136" y="128" width="12" height="9" fill="#1b191e"/>
      <polygon points="18,166 204,166 198,191 24,191" fill="#fafbfe" stroke="#232028" stroke-width="2.1"/>
    </g>

    <!-- Comedic glossy brown cocoa-smudge trail clearly splashed across white porcelain rim -->
    <g class="cocoa-smear">
      <path d="M44,176 C58,169 88,168 114,169 C142,169 168,171 180,177 C174,183 154,187 136,185 C124,189 94,189 78,185 C62,188 42,183 44,176 Z" fill="#4b1f0c" stroke="#260f05" stroke-width="1.3"/>
      <path d="M62,177 C80,172 126,171 162,177 C150,183 98,185 62,177 Z" fill="#733517"/>
      <path d="M84,178 C100,175 124,175 142,179 C128,182 98,182 84,178 Z" fill="#321306"/>
      <ellipse cx="35" cy="179" rx="6.5" ry="2.5" fill="#592610"/>
      <ellipse cx="52" cy="186" rx="5" ry="1.8" fill="#6b3015"/>
      <ellipse cx="188" cy="180" rx="6" ry="2.3" fill="#592610"/>
      <ellipse cx="169" cy="186" rx="4.5" ry="1.7" fill="#4b1f0c"/>
      <ellipse cx="92" cy="175.5" rx="7.5" ry="1.25" fill="#fff8ee" opacity="0.78"/>
      <ellipse cx="142" cy="178" rx="5.5" ry="1.05" fill="#fff8ee" opacity="0.7"/>
    </g>

    <!-- Cheerful segmented construction-paper holiday mascot -->
    <g class="poo-char" filter="url(#${ID}-paper)">
      <!-- Left waving stick arm & puffy white mitten -->
      <g class="arm-l">
        <line x1="86" y1="104" x2="42" y2="73" stroke="#151213" stroke-width="5.2" stroke-linecap="round"/>
        <path d="M26,63 C21,56 28,48 36,52 C41,48 49,53 46,61 C51,64 48,72 41,72 L32,74 C26,73 24,68 26,63 Z" fill="#fbfcff" stroke="#201c1e" stroke-width="2" stroke-linejoin="round"/>
        <path d="M19,54 Q14,63 18,72" fill="none" stroke="#231c18" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M14,58 Q10,64 13,70" fill="none" stroke="#231c18" stroke-width="1.5" stroke-linecap="round"/>
      </g>

      <!-- Right stick arm & puffy white mitten -->
      <g class="arm-r">
        <line x1="138" y1="106" x2="177" y2="86" stroke="#151213" stroke-width="5.2" stroke-linecap="round"/>
        <path d="M174,76 C178,69 187,70 189,77 C196,78 197,87 190,91 L179,93 C173,91 171,82 174,76 Z" fill="#fbfcff" stroke="#201c1e" stroke-width="2" stroke-linejoin="round"/>
      </g>

      <!-- Scissor-cut 4-segment brown construction-paper body -->
      <path d="M84,41 C81,57 81,76 88,89 C81,100 80,116 87,128 C82,139 84,151 92,161 C97,170 104,177 112,178 C120,177 127,169 132,160 C139,150 141,138 136,127 C143,115 142,99 135,88 C142,75 142,56 138,41 Z" fill="#4e3523" stroke="#21140b" stroke-width="2.2" stroke-linejoin="round"/>
      <!-- Subtle paper segment creases -->
      <path d="M89,89 Q112,96 134,88" fill="none" stroke="#362214" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M88,128 Q112,134 135,127" fill="none" stroke="#362214" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M93,160 Q112,165 131,159" fill="none" stroke="#362214" stroke-width="1.6" stroke-linecap="round"/>

      <!-- Two huge touching vertical white paper oval eyes with pie-wedge pupils -->
      <g class="eyes">
        <line x1="84" y1="55" x2="79" y2="52" stroke="#16110e" stroke-width="1.6" stroke-linecap="round"/>
        <line x1="83" y1="61" x2="78" y2="60" stroke="#16110e" stroke-width="1.6" stroke-linecap="round"/>
        <line x1="139" y1="55" x2="144" y2="52" stroke="#16110e" stroke-width="1.6" stroke-linecap="round"/>
        <line x1="140" y1="61" x2="145" y2="60" stroke="#16110e" stroke-width="1.6" stroke-linecap="round"/>

        <ellipse cx="100" cy="60" rx="12.5" ry="16.5" transform="rotate(6 100 60)" fill="#fcfdff" stroke="#1e1510" stroke-width="1.6"/>
        <ellipse cx="123" cy="60" rx="12.5" ry="16.5" transform="rotate(-6 123 60)" fill="#fcfdff" stroke="#1e1510" stroke-width="1.6"/>
        <ellipse cx="111.5" cy="61" rx="4.5" ry="11" fill="#fcfdff"/>

        <!-- Left & right pie-cut pupils -->
        <ellipse cx="102" cy="61" rx="7" ry="10" fill="#111012"/>
        <polygon points="93,56 102,61 93,64" fill="#fcfdff"/>
        <ellipse cx="120" cy="61" rx="7" ry="10" fill="#111012"/>
        <polygon points="111,56 120,61 111,64" fill="#fcfdff"/>

        <!-- Joyous lower-eye cutout crease -->
        <path d="M86,73 Q99,68 111.5,72 Q124,68 137,73" fill="none" stroke="#18100c" stroke-width="2.1" stroke-linecap="round"/>
      </g>

      <!-- Cheek dimples & wide red-tongued paper grin -->
      <path d="M89,75 Q85,80 89,86" fill="none" stroke="#1b110c" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M134,75 Q138,80 134,86" fill="none" stroke="#1b110c" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M93,78 Q111.5,82 130,78 Q126,96 111.5,97 Q97,96 93,78 Z" fill="#181214" stroke="#181214" stroke-width="1.4" stroke-linejoin="round"/>
      <polygon points="98,79 125,79 123,83.5 100,83.5" fill="#fafbfd"/>
      <line x1="107" y1="79" x2="107" y2="83.5" stroke="#181214" stroke-width="1.1"/>
      <line x1="116" y1="79" x2="116" y2="83.5" stroke="#181214" stroke-width="1.1"/>
      <path d="M99,88 Q111.5,84 124,88 Q120,96 111.5,96.5 Q103,96 99,88 Z" fill="#d6112b"/>

      <!-- Tilted crimson felt holiday cap with white paper cuff & pom-pom -->
      <path d="M84,34 C72,40 63,52 58,65 L68,69 C74,58 80,48 89,42 Z" fill="#b70820" stroke="#221013" stroke-width="2" stroke-linejoin="round"/>
      <path d="M81,41 C83,13 112,3 135,16 C144,21 147,32 144,43 Z" fill="#cc0a25" stroke="#221013" stroke-width="2" stroke-linejoin="round"/>
      <path d="M78,39 Q112,30 147,41 Q149,48 144,51 Q112,41 80,49 Q75,45 78,39 Z" fill="#fafbfe" stroke="#22191b" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="58" cy="69" r="9.8" fill="#fafbfe" stroke="#22191b" stroke-width="2"/>
    </g>

    <!-- Crooked ransom-cutout mascot stamp banner below the smear -->
    <g transform="rotate(-1.2 112 202)" filter="url(#${ID}-cut)">
      <polygon points="8,193 214,192 211,211 11,212" fill="#f5cd4c" stroke="#231710" stroke-width="2"/>
      <text x="111" y="205" text-anchor="middle" font-family="Trebuchet MS, Comic Sans MS, sans-serif" font-weight="900" font-size="9.3" fill="#23160f" letter-spacing="0.4">HOWDY-HO! SEASON&#39;S CREDENTIALS!</text>
    </g>
  </svg>`;
}

function buildHolidayTrailSvg(): string {
  return `<svg class="trail-art" viewBox="0 0 440 42" width="436" height="40" aria-hidden="true">
    <!-- Snow ground strip -->
    <polygon points="0,32 110,27 230,33 350,26 440,31 440,42 0,42" fill="#eef1f7" stroke="#2b1d14" stroke-width="1.3"/>
    <!-- Cutout mini pine trees -->
    <polygon points="18,6 7,26 14,26 5,36 31,36 22,26 29,26" fill="#1e7d2b" stroke="#182419" stroke-width="1.3"/>
    <polygon points="418,5 407,25 414,25 405,35 431,35 422,25 429,25" fill="#1e7d2b" stroke="#182419" stroke-width="1.3"/>
    <!-- Festive cocoa-smudge footprints hopping across the snow -->
    <g fill="#5b2811" stroke="#261006" stroke-width="1">
      <ellipse cx="66" cy="34" rx="9" ry="3.2" transform="rotate(-8 66 34)"/>
      <ellipse cx="118" cy="31" rx="10" ry="3.4" transform="rotate(7 118 31)"/>
      <ellipse cx="174" cy="35" rx="9.5" ry="3.1" transform="rotate(-6 174 35)"/>
      <ellipse cx="232" cy="32" rx="10.5" ry="3.5" transform="rotate(8 232 32)"/>
      <ellipse cx="290" cy="35" rx="9" ry="3.2" transform="rotate(-7 290 35)"/>
      <ellipse cx="348" cy="31" rx="10" ry="3.4" transform="rotate(6 348 31)"/>
    </g>
    <!-- Red & gold paper ornaments along ribbon -->
    <path d="M38,12 Q130,22 220,11 Q310,22 398,11" fill="none" stroke="#231710" stroke-width="1.5" stroke-dasharray="4 3"/>
    <circle cx="92" cy="16" r="4" fill="#d41128" stroke="#1e1410" stroke-width="1.2"/>
    <circle cx="160" cy="15" r="4" fill="#f2b518" stroke="#1e1410" stroke-width="1.2"/>
    <circle cx="220" cy="11" r="4" fill="#239436" stroke="#1e1410" stroke-width="1.2"/>
    <circle cx="284" cy="16" r="4" fill="#2b68d8" stroke="#1e1410" stroke-width="1.2"/>
    <circle cx="354" cy="15" r="4" fill="#d41128" stroke="#1e1410" stroke-width="1.2"/>
  </svg>`;
}

export const holidayPooTemplate: Template = {
  id: ID,
  name: 'Festive Cutout',
  formula: 'construction-paper cutout cartoon × cheerful porcelain holiday mascot × cocoa-smudge stamps',
  kind: 'static',
  area: 'parody',
  personal: false,
  fonts: ['Trebuchet MS', 'Comic Sans MS', 'Courier New', 'Georgia'],
  slots: standardSlots(),

  render(view: CVView, _opts?: RenderOptions): string {
    const rawName = view.name.trim();
    const displayName = rawName || 'Unnamed Applicant';
    const nameLen = displayName.length;
    const nameSize = nameLen > 62 ? 13.5 : nameLen > 38 ? 17.5 : nameLen > 24 ? 22 : 26;

    const rawRole = view.role.trim();
    const roleSize = rawRole.length > 72 ? 10.8 : 12.4;

    const spanText = safeSpan(view);
    const hyb = hybridLine(view, ' / ');
    const locParts = [view.base?.trim() || '', hyb ? `Hybrid: ${hyb}` : ''].filter(Boolean);
    const locLine = locParts.join(' · ');

    const contacts = contactItems(view).map((c) => cleanUrlText(c)).filter(Boolean);
    const summaryRaw = view.summary.trim();
    const summaryHtml = summaryRaw
      ? esc(summaryRaw)
      : 'Season&#39;s greetings! Scissor-cut career records, verified deliverables, and technical fibre are pinned below.';

    // 1. Flagship Holiday Gift (view.highlight)
    const hl = view.highlight;
    let highlightHtml = '';
    if (hl) {
      const hlUrl = cleanUrlText(hl.url);
      const hlMetaParts: string[] = [];
      if (hl.role) hlMetaParts.push(esc(hl.role));
      if (hl.since) hlMetaParts.push(`since ${esc(hl.since)}`);
      if (hl.license) hlMetaParts.push(`License: ${esc(hl.license)}`);
      if (hlUrl) hlMetaParts.push(esc(hlUrl));

      const featLine =
        hl.features.length > 0
          ? `<div class="hl-list"><b>Gift Features:</b> ${hl.features.map((f) => `<span class="chip">${esc(f)}</span>`).join(' ')}</div>`
          : '';
      const dutyLine =
        hl.duties.length > 0
          ? `<div class="hl-duties"><b>Caretaker Duties:</b> ${hl.duties.map((d) => esc(d)).join(' · ')}</div>`
          : '';

      highlightHtml = `
      <div class="card hl-card">
        <div class="ribbon-v" aria-hidden="true"></div>
        ${smudgePinSvg(1)}
        ${hollyCornerSvg('holly-tr')}
        <div class="hl-top">
          <span class="tag-red">FLAGSHIP HOLIDAY GIFT</span>
          <strong class="hl-name">${esc(hl.name)}</strong>
          ${hlMetaParts.length ? `<span class="hl-meta">${hlMetaParts.join(' · ')}</span>` : ''}
          ${hl.install ? `<code class="hl-cmd">$ ${esc(hl.install)}</code>` : ''}
        </div>
        ${hl.what ? `<div class="hl-what">${esc(hl.what)}</div>` : ''}
        ${featLine}
        ${dutyLine}
      </div>`;
    }

    // 2. Work History (view.jobs)
    const jobs = view.jobs;
    const denseJobs = jobs.length >= 5 || Boolean(hl && jobs.length >= 4 && rawName.length > 55);
    const primaryJobs = jobs.length > 4 ? jobs.slice(0, 4) : jobs;
    const overflowJobs = jobs.length > 4 ? jobs.slice(4) : [];

    let jobsInnerHtml = '';
    if (jobs.length === 0) {
      jobsInnerHtml = `
        <div class="card job-card empty-card">
          ${smudgePinSvg(2)}
          <div class="job-hdr"><b>Fresh Porcelain Slate</b></div>
          <p class="job-empty">No prior work entries pinned on this holiday cutout sheet yet.</p>
        </div>`;
    } else {
      jobsInnerHtml = primaryJobs
        .map((j, idx) => {
          const hdr = jobHeader(j);
          const showTitle = Boolean(j.title && j.title !== hdr);
          const notes = j.notes ?? [];
          const notesHtml =
            notes.length > 0
              ? denseJobs
                ? `<p class="job-notes-inline">${notes.map((n) => esc(n)).join(' · ')}</p>`
                : `<ul class="job-notes">${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`
              : '';
          const tintCls = idx % 2 === 0 ? 'tint-cream' : 'tint-warm';
          return `
          <article class="card job-card ${tintCls}${denseJobs ? ' job-compact' : ''}">
            ${smudgePinSvg(idx + 2)}
            ${idx === 0 ? hollyCornerSvg('holly-tr') : ''}
            <div class="job-head">
              <strong class="job-org">${esc(hdr)}</strong>
              ${j.when ? `<span class="job-when">${esc(j.when)}</span>` : ''}
            </div>
            ${showTitle ? `<div class="job-title">${esc(j.title)}</div>` : ''}
            ${notesHtml}
          </article>`;
        })
        .join('');

      if (overflowJobs.length > 0) {
        const extraRows = overflowJobs
          .map((j) => {
            const hdr = jobHeader(j);
            const sub = j.title && j.title !== hdr ? ` — ${esc(j.title)}` : '';
            const noteTail = j.notes && j.notes.length ? ` (${j.notes.map((n) => esc(n)).join('; ')})` : '';
            return `<div class="ov-row"><span class="ov-when">${esc(j.when)}</span> <b>${esc(hdr)}</b>${sub}${noteTail}</div>`;
          })
          .join('');
        jobsInnerHtml += `
          <div class="card ov-card">
            ${smudgePinSvg(9)}
            <div class="sec-mini">EARLIER CUTOUT LOGS</div>
            ${extraRows}
          </div>`;
      } else {
        const trailStops = jobs
          .slice()
          .reverse()
          .map(
            (j, i) =>
              `<span class="trail-stop"><i>${i + 1}</i> ${esc(j.when || 'Season')} · ${esc(jobHeader(j))}</span>`,
          )
          .join('<span class="trail-arrow" aria-hidden="true">➔</span>');
        jobsInnerHtml += `
          <div class="card trail-card">
            ${smudgePinSvg(11)}
            ${hollyCornerSvg('holly-tr')}
            <div class="trail-hd">COCOA-STAMPED HOLIDAY CAREER TRAIL</div>
            ${!denseJobs ? buildHolidayTrailSvg() : ''}
            <div class="trail-row">${trailStops}</div>
          </div>`;
      }
    }

    // 3. Sidebar: Technical Fibre (view.stack), Proof, Education, Languages
    const stackPrimary = view.stack.primary?.trim() || '';
    const stackGroups = view.stack.groups ?? [];
    const stackGroupsHtml = stackGroups
      .filter((g) => g.label || g.items.length > 0)
      .map(
        (g) => `
        <div class="st-grp">
          <span class="st-lbl">${esc(g.label)}:</span>
          <span class="st-items">${g.items.map((it) => `<span class="st-chip">${esc(it)}</span>`).join(' ')}</span>
        </div>`,
      )
      .join('');

    const stackCardHtml = `
      <div class="card side-card">
        ${smudgePinSvg(6)}
        ${hollyCornerSvg('holly-tr')}
        <div class="side-hd pine-hd">TECHNICAL FIBRE</div>
        ${stackPrimary ? `<div class="pri-pill">PRIMARY FIBRE: <b>${esc(stackPrimary)}</b></div>` : ''}
        ${stackGroupsHtml || (!stackPrimary ? '<div class="muted-note">No stack groups listed.</div>' : '')}
      </div>`;

    const proofs = view.proof ?? [];
    const proofCardHtml =
      proofs.length > 0
        ? `
      <div class="card side-card">
        ${smudgePinSvg(7)}
        <div class="side-hd red-hd">VERIFIED PROOF</div>
        ${proofs
          .map(
            (p) => `<div class="pr-item">${esc(proofSummary(p))}</div>`,
          )
          .join('')}
      </div>`
        : '';

    const edu = view.education ?? [];
    const eduCardHtml =
      edu.length > 0
        ? `
      <div class="card side-card">
        ${smudgePinSvg(8)}
        <div class="side-hd gold-hd">EDUCATION CUTOUTS</div>
        ${edu
          .map(
            (e) =>
              `<div class="ed-item"><b>${esc(e.school)}</b>${e.when ? ` <span class="ed-when">(${esc(e.when)})</span>` : ''}${e.what ? `<div class="ed-what">${esc(e.what)}</div>` : ''}</div>`,
          )
          .join('')}
      </div>`
        : '';

    const langs = view.languages ?? [];
    const langPlain = languagesLine(view, ' · ', 'paren');
    const langCardHtml =
      langs.length > 0
        ? `
      <div class="card side-card">
        ${smudgePinSvg(10)}
        <div class="side-hd pine-hd">SPOKEN TONGUES</div>
        <div class="lang-badges">
          ${langs
            .map(
              ([n, lv]) =>
                `<span class="lang-pill"><b>${esc(langCode(n))}</b> ${esc(n)}${lv ? ` (${esc(lv)})` : ''}</span>`,
            )
            .join(' ')}
        </div>
        <div class="sr-lang">${esc(langPlain)}</div>
      </div>`
        : '';

    const sealCardHtml = `
      <div class="card seal-card">
        ${smudgePinSvg(12)}
        ${hollyCornerSvg('holly-tr')}
        <div class="seal-row">
          <svg viewBox="0 0 46 44" width="42" height="40" aria-hidden="true">
            <circle cx="23" cy="22" r="19" fill="#f5cf58" stroke="#22150e" stroke-width="1.8" stroke-dasharray="4 2"/>
            <path d="M9,25 C6,16 13,8 23,9 C33,9 39,16 37,25 C35,32 27,36 18,34 C11,33 10,29 9,25 Z" fill="#5a2711" stroke="#221008" stroke-width="1.5"/>
            <path d="M14,22 C14,17 20,14 26,16 C30,18 31,23 27,27 C22,29 15,27 14,22 Z" fill="#3a1708"/>
            <ellipse cx="25" cy="16.5" rx="3.8" ry="1.4" fill="#fff8ee" opacity="0.76"/>
          </svg>
          <div class="seal-copy">
            <b>PORCELAIN SEAL OF APPROVAL</b>
            <span>Hand-Scissored Construction Paper · High-Fibre Holiday Dossier</span>
          </div>
        </div>
      </div>`;

    const css = `
#${ID}{background:#e6e4ee;color:#1e1612;font-family:'Trebuchet MS','Comic Sans MS',sans-serif;user-select:text}
#${ID} .scene-bg{position:absolute;left:0;top:0;width:794px;height:1123px;pointer-events:none;z-index:0}
#${ID} .sheet{position:relative;z-index:1;width:794px;height:1123px;padding:28px 20px 28px;display:flex;flex-direction:column;gap:8px}
#${ID} .hdr-grid{display:grid;grid-template-columns:530px 214px;gap:10px;height:204px;flex-shrink:0;align-items:stretch}
#${ID} .hdr-left{display:flex;flex-direction:column;gap:5px;min-width:0}
#${ID} .top-tags{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-height:22px}
#${ID} .tag-pine,#${ID} .tag-red,#${ID} .tag-gold{display:inline-block;padding:2px 7px;font:900 9.5px/1.2 'Trebuchet MS',sans-serif;letter-spacing:.05em;border:1.8px solid #1e1510;box-shadow:2px 2px 0 #261810;text-transform:uppercase}
#${ID} .tag-pine{background:#1f822c;color:#fffdf7;transform:rotate(-0.8deg)}
#${ID} .tag-red{background:#c80c25;color:#fffdf7;transform:rotate(0.6deg)}
#${ID} .tag-gold{background:#f5cf58;color:#20150e;max-width:265px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${ID} .wave-btn{margin-left:auto;padding:2px 8px;background:#fff9e6;color:#8f0b1e;border:1.8px solid #1e1510;box-shadow:2px 2px 0 #261810;font:900 9.5px/1.2 'Comic Sans MS','Trebuchet MS',sans-serif;cursor:pointer;transform:rotate(-1deg)}
#${ID} .wave-btn:hover{background:#f5cf58;color:#1e1510}
#${ID} .wave-btn:focus-visible{outline:2px solid #1f822c;outline-offset:1px}
#${ID} .name-plaque{position:relative;background:#fffaf0;border:2.4px solid #201510;box-shadow:3.5px 4px 0 #3f2719;padding:6px 11px 7px;transform:rotate(-0.35deg)}
#${ID} .name-plaque h1{font-family:'Trebuchet MS','Comic Sans MS',sans-serif;font-weight:900;font-size:${nameSize}px;line-height:1.08;color:#231610;letter-spacing:.01em;overflow-wrap:anywhere;max-height:34px;overflow:hidden}
#${ID} .role-strip{margin-top:3px;display:inline-block;background:#e5c694;border:1.6px solid #231610;padding:1.5px 7px;font:800 ${roleSize}px/1.18 'Trebuchet MS',sans-serif;color:#7a0919;max-width:500px;max-height:30px;overflow:hidden}
#${ID} .contact-bar{background:#f2f8ec;border:1.8px solid #201510;box-shadow:2.5px 2.5px 0 #352318;padding:3px 9px;font:700 10px/1.25 'Courier New',monospace;color:#1c2b1e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${ID} .speech-wrap{position:relative;flex:1;min-height:48px;background:#ffffff;border:2.2px solid #201510;box-shadow:3px 3.5px 0 #3b2417;padding:6px 14px 6px 10px;display:flex;align-items:center}
#${ID} .speech-wrap:after{content:"";position:absolute;right:-11px;top:18px;width:0;height:0;border-top:8px solid transparent;border-bottom:8px solid transparent;border-left:11px solid #201510}
#${ID} .speech-wrap:before{content:"";position:absolute;right:-8px;top:19px;width:0;height:0;border-top:7px solid transparent;border-bottom:7px solid transparent;border-left:9px solid #ffffff;z-index:2}
#${ID} .speech-txt{font:italic 10.8px/1.3 'Georgia',serif;color:#241914;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#${ID} .speech-txt b{font:900 9.5px/1 'Trebuchet MS',sans-serif;font-style:normal;color:#b80b22;letter-spacing:.04em;margin-right:5px;text-transform:uppercase}
#${ID} .howdy-toast{display:none;margin-left:6px;padding:1px 5px;background:#c80c25;color:#fff;font:900 9px/1.2 'Comic Sans MS','Trebuchet MS',sans-serif;border:1.4px solid #1e1510}
#${ID}[data-waving="1"] .howdy-toast{display:inline-block}

#${ID} .mascot-box{position:relative;width:214px;height:204px;display:flex;align-items:flex-start;justify-content:center}
#${ID} .mascot-svg{display:block;overflow:visible}
@keyframes ${ID}-jig{
  0%{transform:rotate(0deg) translateY(0)}
  25%{transform:rotate(-5deg) translateY(-3px)}
  50%{transform:rotate(4deg) translateY(-1px)}
  75%{transform:rotate(-4deg) translateY(-3px)}
  100%{transform:rotate(0deg) translateY(0)}
}
#${ID}[data-waving="1"] .poo-char{transform-origin:112px 170px;animation:${ID}-jig .55s steps(4,end) infinite}
@media (prefers-reduced-motion:reduce){
  #${ID}[data-waving="1"] .poo-char{animation:none;transform:translateY(-2px)}
}

#${ID} .card{position:relative;background:#fffdf7;border:2.2px solid #231710;box-shadow:3.5px 4px 0 #3a2418}
#${ID} .smudge-pin{position:absolute;left:10px;top:-8px;pointer-events:none;z-index:2}
#${ID} .holly-tr{position:absolute;right:6px;top:-9px;pointer-events:none;z-index:2}

#${ID} .hl-card{margin-top:3px;padding:8px 12px 8px 18px;background:#fff8e8;flex-shrink:0;transform:rotate(0.16deg)}
#${ID} .ribbon-v{position:absolute;left:0;top:0;bottom:0;width:7px;background:repeating-linear-gradient(180deg,#c80c25 0 9px,#1f822c 9px 18px);border-right:1.6px solid #231710}
#${ID} .hl-top{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
#${ID} .hl-name{font:900 14px/1.15 'Trebuchet MS',sans-serif;color:#1e140e}
#${ID} .hl-meta{font:700 10.3px/1.2 'Trebuchet MS',sans-serif;color:#5a3c28}
#${ID} .hl-cmd{margin-left:auto;background:#e8f4e5;border:1.5px solid #231710;padding:1px 6px;font:700 9.8px/1.2 'Courier New',monospace;color:#173b1c}
#${ID} .hl-what{margin-top:3px;font:700 11.2px/1.26 'Georgia',serif;color:#2b1d14}
#${ID} .hl-list{margin-top:3px;font:700 10px/1.32 'Trebuchet MS',sans-serif;color:#2b1d14}
#${ID} .hl-list .chip{display:inline-block;background:#fffdf9;border:1.3px solid #3c281b;padding:0.5px 5px;margin:1px 1px 1px 0;font:700 9.6px/1.25 'Courier New',monospace;color:#231710}
#${ID} .hl-duties{margin-top:2px;font:italic 10.2px/1.25 'Georgia',serif;color:#4a3323}
#${ID} .hl-duties b{font-style:normal;font-family:'Trebuchet MS',sans-serif;color:#8f0b1e}

#${ID} .body-grid{flex:1;min-height:0;display:grid;grid-template-columns:468px 274px;gap:12px;align-items:stretch}
#${ID} .col-main{display:flex;flex-direction:column;gap:9px;min-height:0;padding:2px 5px 5px 2px;overflow:hidden}
#${ID} .col-side{display:flex;flex-direction:column;gap:10px;min-height:0;padding:9px 5px 5px 2px;overflow:hidden}

#${ID} .sec-banner{display:flex;align-items:center;justify-content:space-between;background:#4e3523;color:#fff9ec;border:2.2px solid #1e130c;box-shadow:3px 3px 0 #261810;padding:5px 10px;font:900 11.2px/1.15 'Trebuchet MS',sans-serif;letter-spacing:.05em;transform:rotate(-0.22deg);flex-shrink:0}
#${ID} .sec-banner span{background:#f5cf58;color:#20140d;padding:1px 6px;border:1.4px solid #1e130c;font-size:9.5px}

#${ID} .tint-cream{background:#fffdf7;transform:rotate(-0.18deg)}
#${ID} .tint-warm{background:#fbf3e1;transform:rotate(0.2deg)}
#${ID} .job-card{padding:10px 12px 10px 13px}
#${ID} .job-card.job-compact{padding:6px 10px}
#${ID} .job-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
#${ID} .job-org{font:900 13.4px/1.2 'Trebuchet MS',sans-serif;color:#1f150f}
#${ID} .job-compact .job-org{font-size:12.4px}
#${ID} .job-when{flex-shrink:0;background:#1f822c;color:#fffef9;border:1.5px solid #1c130d;padding:1.5px 6.5px;font:700 9.8px/1.2 'Courier New',monospace}
#${ID} .job-title{margin-top:2.5px;font:800 11.5px/1.22 'Trebuchet MS',sans-serif;color:#980c21}
#${ID} .job-notes{margin-top:4.5px;padding-left:16px;font:400 10.9px/1.34 'Georgia',serif;color:#2b1e16}
#${ID} .job-notes li{margin-bottom:2px}
#${ID} .job-notes-inline{margin-top:2.5px;font:400 10.1px/1.26 'Georgia',serif;color:#2b1e16}
#${ID} .job-empty{margin-top:4px;font:italic 11px/1.35 'Georgia',serif;color:#4c382a}

#${ID} .ov-card{padding:6px 10px;background:#f8eedb}
#${ID} .sec-mini{font:900 9.5px/1.2 'Trebuchet MS',sans-serif;color:#8f0b1e;letter-spacing:.04em;margin-bottom:2px}
#${ID} .ov-row{font:400 9.8px/1.28 'Georgia',serif;color:#241811}
#${ID} .ov-when{font:700 9.4px/1.2 'Courier New',monospace;color:#1a5e23}

#${ID} .trail-card{margin-top:auto;padding:8px 10px 9px;background:#f6ebd5;transform:rotate(-0.14deg)}
#${ID} .trail-hd{font:900 9.8px/1.15 'Trebuchet MS',sans-serif;color:#5a2811;letter-spacing:.05em;margin-bottom:4px}
#${ID} .trail-art{display:block;width:100%;height:auto;margin-bottom:5px}
#${ID} .trail-row{display:flex;flex-wrap:wrap;align-items:center;gap:4px}
#${ID} .trail-stop{display:inline-flex;align-items:center;gap:4px;background:#fffdf8;border:1.4px solid #2b1c12;padding:1.5px 5.5px;font:700 9.4px/1.2 'Trebuchet MS',sans-serif;color:#231710}
#${ID} .trail-stop i{display:inline-block;width:13px;height:13px;line-height:13px;text-align:center;font-style:normal;background:#5a2711;color:#fff9ec;border-radius:50%;font-size:8.5px}
#${ID} .trail-arrow{font-size:9.5px;color:#8f0b1e;font-weight:900}

#${ID} .side-card{padding:9px 11px 10px;background:#fffdf8}
#${ID} .side-hd{display:inline-block;padding:2px 7px;margin-bottom:6px;border:1.6px solid #1e130c;font:900 9.8px/1.15 'Trebuchet MS',sans-serif;letter-spacing:.05em;color:#fffdf8}
#${ID} .pine-hd{background:#1f822c}
#${ID} .red-hd{background:#c80c25}
#${ID} .gold-hd{background:#f5cf58;color:#20140d}
#${ID} .pri-pill{margin-bottom:6px;padding:3px 7px;background:#fbf0d9;border:1.5px solid #2b1c12;font:700 10.4px/1.2 'Trebuchet MS',sans-serif;color:#5b2710}
#${ID} .pri-pill b{color:#980c21}
#${ID} .st-grp{margin-top:4.5px;font-size:10.2px;line-height:1.36}
#${ID} .st-lbl{font:900 10.1px/1.2 'Trebuchet MS',sans-serif;color:#2b1c12;margin-right:3px}
#${ID} .st-chip{display:inline-block;background:#f3efe4;border:1.3px solid #38261a;padding:1px 5px;margin:1px 1px 1px 0;font:700 9.5px/1.22 'Courier New',monospace;color:#1f1610}
#${ID} .pr-item{font:400 10.5px/1.35 'Georgia',serif;color:#241912;margin-top:2px}
#${ID} .ed-item{font:400 10.4px/1.32 'Georgia',serif;color:#241912;margin-top:2px}
#${ID} .ed-when{font:700 9.5px/1.2 'Courier New',monospace;color:#1c6626}
#${ID} .ed-what{font-size:10px;color:#4a3526}
#${ID} .lang-badges{display:flex;flex-wrap:wrap;gap:5px}
#${ID} .lang-pill{display:inline-block;background:#eef7ea;border:1.5px solid #231710;padding:2.5px 6.5px;font:700 9.9px/1.2 'Trebuchet MS',sans-serif;color:#1c2b1e}
#${ID} .lang-pill b{background:#1f822c;color:#fff;padding:0 3.5px;margin-right:3px;font-family:'Courier New',monospace;font-size:9px}
#${ID} .sr-lang{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
#${ID} .muted-note{font:italic 10px/1.25 'Georgia',serif;color:#5c4738}

#${ID} .seal-card{margin-top:auto;padding:9px 10px;background:#f7ead2;transform:rotate(0.22deg)}
#${ID} .seal-row{display:flex;align-items:center;gap:9px}
#${ID} .seal-copy{display:flex;flex-direction:column;gap:2px}
#${ID} .seal-copy b{font:900 9.8px/1.15 'Trebuchet MS',sans-serif;color:#5b2710;letter-spacing:.03em}
#${ID} .seal-copy span{font:700 9px/1.24 'Courier New',monospace;color:#3d281a}

#${ID} .floor-note{position:absolute;left:22px;bottom:6px;z-index:2;font:900 9.2px/1 'Courier New',monospace;color:#f7e4c6;letter-spacing:.06em}
@media print{
  #${ID} .wave-btn,#${ID} .howdy-toast{display:none!important}
  #${ID}[data-waving="1"] .poo-char{animation:none!important;transform:none!important}
}
`;

    const body = `
  ${buildSceneBackdropSvg()}
  <div class="sheet">
    <header class="hdr-grid">
      <div class="hdr-left">
        <div class="top-tags">
          <span class="tag-pine">FESTIVE CUTOUT DOSSIER</span>
          ${spanText ? `<span class="tag-red">${esc(spanText)}</span>` : ''}
          ${locLine ? `<span class="tag-gold">${esc(locLine)}</span>` : ''}
          <button type="button" class="wave-btn" data-howdy-btn="1">[Wave Howdy-Ho!]</button>
        </div>
        <div class="name-plaque">
          ${hollyCornerSvg('holly-tr')}
          <h1>${esc(displayName)}</h1>
          ${rawRole ? `<div class="role-strip">${esc(rawRole)}</div>` : ''}
        </div>
        ${contacts.length ? `<div class="contact-bar">${contacts.map((c) => esc(c)).join(' · ')}</div>` : ''}
        <div class="speech-wrap">
          <div class="speech-txt"><b>Howdy-Ho:</b>${summaryHtml}<span class="howdy-toast">HOWDY-HO!</span></div>
        </div>
      </div>
      <div class="mascot-box">
        ${buildMascotHeroSvg()}
      </div>
    </header>

    ${highlightHtml}

    <div class="body-grid">
      <div class="col-main">
        <div class="sec-banner">
          <b>WORK HISTORY &amp; PORCELAIN LOGBOOK</b>
          ${jobs.length > 0 ? `<span>${jobs.length} ${jobs.length === 1 ? 'ENTRY' : 'ENTRIES'}</span>` : '<span>OPEN SLATE</span>'}
        </div>
        ${jobsInnerHtml}
      </div>
      <aside class="col-side">
        ${stackCardHtml}
        ${proofCardHtml}
        ${eduCardHtml}
        ${langCardHtml}
        ${sealCardHtml}
      </aside>
    </div>
  </div>
  <div class="floor-note">FESTIVE CUTOUT EDITION · ALL FIBRE, ZERO TINSEL · CRAFTED ON CONSTRUCTION PAPER</div>
`;

    const script = `(function(){
  var root = document.getElementById('${ID}');
  if (!root) return;
  var btn = root.querySelector('[data-howdy-btn]');
  if (!btn) return;
  btn.addEventListener('click', function(){
    var on = root.getAttribute('data-waving') === '1';
    if (on) {
      root.removeAttribute('data-waving');
      btn.textContent = '[Wave Howdy-Ho!]';
    } else {
      root.setAttribute('data-waving', '1');
      btn.textContent = '[Stop Waving]';
    }
  });
})();`;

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
