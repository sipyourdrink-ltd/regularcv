import type { CVView, RenderOptions, Template } from '../types.js';
import {
  allStackItems,
  deriveSpan,
  esc,
  extractYears,
  firstName,
  hybridLine,
  jobHeader,
  languagesLine,
  mulberry32,
  proofSummary,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'how-to-hire';

function stripProto(s: string): string {
  return s.replace(/^https?:\/\//gi, '');
}

function safeContacts(view: CVView): string[] {
  const out: string[] = [];
  if (view.contact.email) out.push(stripProto(view.contact.email));
  if (view.contact.web) out.push(stripProto(view.contact.web));
  if (view.contact.phone) out.push(stripProto(view.contact.phone));
  for (const l of view.contact.links || []) {
    if (l.label) out.push(stripProto(l.label));
  }
  return out;
}

function groundedSpan(view: CVView): string {
  if (view.span && view.span.trim()) return view.span.trim();
  const hasYear =
    Boolean(view.highlight?.since && extractYears(view.highlight.since).length > 0) ||
    view.jobs.some((j) => extractYears(j.when).length > 0);
  return hasYear ? deriveSpan(view) : 'Active';
}

/**
 * Panel 1: Earnest engineer typing serenely at a laptop while two omniscient
 * wiener-dog supervisors in a golden aura cloud conduct their daily checkup.
 */
function svgStep1(wallHex: string): string {
  return `<svg class="step-art" viewBox="0 0 362 168" aria-hidden="true">
  <rect width="362" height="168" fill="${wallHex}"/>
  <polygon points="0,0 144,0 106,128 0,128" fill="#c7d8be" opacity="0.55"/>
  <!-- Office window blinds on left -->
  <g stroke="#8ea184" stroke-width="1.2">
    <rect x="14" y="14" width="60" height="54" rx="2" fill="#eef4ea" stroke="#2f2925" stroke-width="1.4"/>
    <line x1="16" y1="24" x2="72" y2="24"/>
    <line x1="16" y1="33" x2="72" y2="33"/>
    <line x1="16" y1="42" x2="72" y2="42"/>
    <polyline points="22,60 35,49 46,53 65,35" fill="none" stroke="#5d9448" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="65" cy="35" r="2.6" fill="#5d9448" stroke="none"/>
  </g>

  <!-- Desk surface -->
  <rect x="0" y="126" width="362" height="42" fill="#d6c8b2"/>
  <rect x="0" y="126" width="362" height="5" fill="#e4d8c5"/>
  <line x1="0" y1="126" x2="362" y2="126" stroke="#2f2925" stroke-width="1.5"/>

  <!-- Golden aura cloud for omniscient wiener-dog supervisors -->
  <path d="M192,76 C181,69 182,50 195,42 C200,22 225,14 244,23 C259,10 291,11 305,26 C324,21 345,35 342,54 C351,66 344,86 326,90 C313,99 285,100 269,92 C250,99 221,96 208,87 C197,88 189,82 192,76 Z" fill="#f7eed1" stroke="#cfb980" stroke-width="1.4"/>
  <path d="M201,74 C194,65 200,50 212,46 C221,29 252,25 269,33 C289,24 321,30 330,48 C338,61 331,79 315,83 C294,91 232,91 201,74 Z" fill="#fcf6e5"/>

  <!-- Left Wiener-Dog Supervisor (wearing tiny business tie, gazing straight at viewer!) -->
  <g stroke="#2f2925" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M208,87 C211,65 220,53 234,52 C247,52 255,64 258,87 Z" fill="#cf8d53"/>
    <path d="M235,52 C245,56 250,68 252,87 L258,87 C255,64 247,52 234,52 Z" fill="#b0703b" stroke="none"/>
    <!-- Floppy ears framing head -->
    <path d="M217,33 C209,37 206,51 211,61 C215,63 220,58 221,47 Z" fill="#874c24"/>
    <path d="M249,33 C257,37 259,51 254,60 C250,62 246,57 245,47 Z" fill="#874c24"/>
    <!-- Head & foreshortened dachshund snout -->
    <path d="M218,35 C219,22 246,22 248,35 C250,47 244,55 233,55 C222,55 217,47 218,35 Z" fill="#cf8d53"/>
    <ellipse cx="233" cy="46" rx="9" ry="6.5" fill="#df9f67" stroke="none"/>
    <!-- Uncanny serene human-like dog eyes staring at viewer -->
    <ellipse cx="226" cy="36.5" rx="3.3" ry="2.3" fill="#ffffff"/>
    <circle cx="226" cy="36.7" r="1.5" fill="#231c18" stroke="none"/>
    <ellipse cx="240" cy="36.5" rx="3.3" ry="2.3" fill="#ffffff"/>
    <circle cx="240" cy="36.7" r="1.5" fill="#231c18" stroke="none"/>
    <path d="M222,32.2 Q226,30.2 230,32.2 M236,32.2 Q240,30.2 244,32.2" fill="none" stroke-width="1.3"/>
    <!-- Shiny nose & calm mouth -->
    <ellipse cx="233" cy="44.5" rx="3.6" ry="2.5" fill="#231d1a"/>
    <circle cx="231.8" cy="43.7" r="0.8" fill="#ffffff" stroke="none"/>
    <path d="M233,47 L233,50 M228,50.2 Q233,52.5 238,50.2" fill="none" stroke-width="1.2"/>
    <!-- Crisp white shirt collar & tiny red striped business tie -->
    <polygon points="220,64 233,70 246,64 243,73 233,74 223,73" fill="#f7f9fa" stroke-width="1.3"/>
    <polygon points="231,70 235,70 238,87 233,90 229,87" fill="#c94137" stroke-width="1.2"/>
    <line x1="231" y1="77" x2="236" y2="79" stroke="#f7d6d2" stroke-width="1.3"/>
  </g>

  <!-- Right Wiener-Dog Supervisor (inspecting the laptop screen intently!) -->
  <g stroke="#2f2925" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M276,89 C279,67 290,55 304,55 C317,55 326,68 329,89 Z" fill="#da9f66"/>
    <path d="M305,55 C315,59 320,71 322,89 L329,89 C326,68 317,55 304,55 Z" fill="#bb7f48" stroke="none"/>
    <path d="M316,33 C325,36 329,51 323,63 C319,66 313,60 312,48 Z" fill="#8f552c"/>
    <!-- Profile snout aimed down-left toward engineer's laptop -->
    <path d="M317,36 C315,24 298,22 288,30 C281,36 269,41 267,46 C266,52 275,56 286,55 C295,55 302,57 309,54 C316,51 318,43 317,36 Z" fill="#da9f66"/>
    <path d="M298,26 C294,32 290,39 285,45 L290,46 C294,40 299,33 301,27 Z" fill="#f7efe4" stroke="none"/>
    <ellipse cx="268.5" cy="45.5" rx="3.3" ry="2.4" fill="#231d1a"/>
    <ellipse cx="294" cy="38.5" rx="3" ry="2.2" fill="#ffffff"/>
    <circle cx="292.6" cy="39" r="1.5" fill="#231d1a" stroke="none"/>
    <path d="M290,34.2 Q294,32.2 299,34.5" fill="none" stroke-width="1.3"/>
    <path d="M273,51.5 Q280,53.2 287,51" fill="none" stroke-width="1.2"/>
  </g>

  <!-- Approval check badge above cloud -->
  <g transform="translate(318,12)">
    <rect x="0" y="0" width="32" height="21" rx="10.5" fill="#ffffff" stroke="#2f2925" stroke-width="1.4"/>
    <polyline points="9,11 14,15.5 23,6.5" fill="none" stroke="#4f8f3c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>

  <!-- Earnest Engineer in powder-blue collared shirt -->
  <g stroke="#2f2925" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M66,134 C70,98 88,82 120,81 C152,81 170,97 176,134 Z" fill="#8bb4d4"/>
    <path d="M136,82 C155,86 169,102 175,134 L157,134 C152,112 143,96 129,88 Z" fill="#6f98b8" stroke="none"/>
    <path d="M66,134 C70,98 88,82 120,81 C152,81 170,97 176,134" fill="none"/>
    <path d="M91,103 L97,124 M149,101 L143,122 M120,93 L120,125" fill="none" stroke="#4a6984" stroke-width="1.2"/>
    <circle cx="120" cy="101" r="1.2" fill="#f4f8fb" stroke="none"/>
    <circle cx="120" cy="112" r="1.2" fill="#f4f8fb" stroke="none"/>
    <!-- Neck -->
    <path d="M109,65 L109,85 L132,85 L132,65 Z" fill="#e6b897"/>
    <path d="M109,71 C117,77 125,77 132,70 L132,80 L109,80 Z" fill="#ca9876" stroke="none"/>
    <!-- Shirt collar -->
    <polygon points="105,77 120,91 112,97 99,84" fill="#a8cae4"/>
    <polygon points="135,77 120,91 129,97 141,84" fill="#a8cae4"/>
    <!-- Head -->
    <path d="M98,39 C98,20 113,13 129,15 C142,17 148,30 146,46 C145,60 137,71 124,73 C111,74 100,65 99,52 Z" fill="#eac0a2"/>
    <path d="M131,18 C141,23 145,36 144,50 C142,61 135,70 123,72 C131,66 136,57 137,44 C137,33 135,24 131,18 Z" fill="#d19f7e" stroke="none"/>
    <path d="M99,43 C94,43 93,52 99,54" fill="#eac0a2"/>
    <!-- Sculpted hair -->
    <path d="M98,42 C95,25 106,12 125,12 C140,12 150,21 148,35 C142,29 134,27 123,28 C113,29 106,34 103,43 Z" fill="#533726"/>
    <path d="M110,18 Q124,15 137,20" fill="none" stroke="#362217" stroke-width="1.2"/>
    <!-- Serene wide eyes -->
    <ellipse cx="116" cy="43.5" rx="4.5" ry="2.8" fill="#ffffff"/>
    <circle cx="117.6" cy="43.8" r="1.9" fill="#2a211d" stroke="none"/>
    <circle cx="116.8" cy="43" r="0.65" fill="#ffffff" stroke="none"/>
    <ellipse cx="135" cy="43.5" rx="4.1" ry="2.7" fill="#ffffff"/>
    <circle cx="136.3" cy="43.8" r="1.8" fill="#2a211d" stroke="none"/>
    <circle cx="135.6" cy="43" r="0.65" fill="#ffffff" stroke="none"/>
    <path d="M110,38 Q116,35.5 122,37.8 M129,37.8 Q135,35.5 140,38.2" fill="none" stroke-width="1.6"/>
    <path d="M126.5,43 L129,53.5 Q126.5,55.2 123.8,54.2" fill="none" stroke-width="1.45"/>
    <path d="M117,60.5 Q125,64 133,60" fill="none" stroke-width="1.55"/>
    <path d="M121.5,65 Q125,66 128.5,65" fill="none" stroke="#b98667" stroke-width="1.1"/>
  </g>

  <!-- Coffee mug on left of desk -->
  <g stroke="#2f2925" stroke-width="1.45" stroke-linejoin="round">
    <path d="M55,125 C61,125 64,129 64,134 C64,139 60,142 55,142" fill="none" stroke-width="1.8"/>
    <rect x="35" y="119" width="20" height="27" rx="2" fill="#f3f6ef"/>
    <rect x="38" y="127" width="14" height="7" fill="#8db46e" stroke="none"/>
    <path d="M41,114 Q39,108 42,103 M49,114 Q47,108 50,103" fill="none" stroke="#8a9682" stroke-width="1.2"/>
  </g>

  <!-- Open Laptop in foreground -->
  <g stroke="#2f2925" stroke-width="1.55" stroke-linejoin="round">
    <path d="M98,136 C103,129 113,129 118,136 Z" fill="#eac0a2"/>
    <path d="M125,91 L218,91 L228,145 L135,145 Z" fill="#dce3e9"/>
    <polygon points="198,91 218,91 228,145 207,145" fill="#c7d0d8" stroke="none"/>
    <polygon points="125,91 218,91 228,145 135,145" fill="none"/>
    <polygon points="94,146 136,138 227,138 209,149" fill="#bcc5cd"/>
    <!-- Little pear/seedling logo -->
    <ellipse cx="176" cy="118" rx="6" ry="7.2" fill="#95ba77" stroke-width="1.2"/>
    <path d="M176,109.5 Q180,106 181.5,110.5" fill="none" stroke="#5d8342" stroke-width="1.4"/>
  </g>

  <text x="355" y="162" text-anchor="end" font-family="Helvetica Neue,Arial,sans-serif" font-size="8.5" font-weight="700" fill="#ffffff" opacity="0.72">howToGuide</text>
  <text x="354.5" y="161.5" text-anchor="end" font-family="Helvetica Neue,Arial,sans-serif" font-size="8.5" font-weight="700" fill="#3c4a35" opacity="0.45">howToGuide</text>
</svg>`;
}

/**
 * Panel 2: Two earnest office engineers seated at a table with a bold red
 * prohibition circle slashing through burning spaghetti cables between them.
 */
function svgStep2(wallHex: string): string {
  return `<svg class="step-art" viewBox="0 0 362 168" aria-hidden="true">
  <rect width="362" height="168" fill="${wallHex}"/>
  <rect x="0" y="112" width="362" height="56" fill="#c8d5df"/>
  <line x1="0" y1="112" x2="362" y2="112" stroke="#9fb1bf" stroke-width="1.5"/>
  <!-- Conference table -->
  <polygon points="0,134 362,134 362,168 0,168" fill="#e6ddd0"/>
  <rect x="0" y="134" width="362" height="4" fill="#efe7dc"/>
  <line x1="0" y1="134" x2="362" y2="134" stroke="#2f2925" stroke-width="1.5"/>

  <!-- Left Person: Mint collared shirt, folded hands, skeptical side-eye -->
  <g stroke="#2f2925" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M18,144 C22,102 41,85 71,85 C100,85 118,102 123,144 Z" fill="#cfe4d2"/>
    <path d="M18,144 C22,110 34,93 52,87 L59,144 Z" fill="#b4cfb8" stroke="none"/>
    <path d="M18,144 C22,102 41,85 71,85 C100,85 118,102 123,144" fill="none"/>
    <path d="M42,108 L47,132 M99,108 L94,132" fill="none" stroke="#7d9a82" stroke-width="1.2"/>
    <!-- Neck & collar -->
    <rect x="60" y="68" width="21" height="19" fill="#c58f6e"/>
    <polygon points="55,79 71,93 62,99 48,86" fill="#e5f2e7"/>
    <polygon points="86,79 71,93 79,99 93,86" fill="#e5f2e7"/>
    <line x1="71" y1="93" x2="71" y2="132" stroke="#7d9a82" stroke-width="1.2"/>
    <!-- Head -->
    <path d="M50,41 C50,22 64,14 80,16 C93,18 99,31 97,47 C95,62 86,72 73,73 C60,73 51,63 50,50 Z" fill="#c99372"/>
    <path d="M50,44 C51,60 59,71 72,73 C62,67 58,56 58,43 C58,30 62,21 69,16 C57,19 50,29 50,44 Z" fill="#ae7858" stroke="none"/>
    <path d="M50,41 C49,24 61,13 78,13 C92,13 100,22 98,36 C93,29 85,27 74,27 C63,27 56,32 52,41 Z" fill="#2c221e"/>
    <!-- Side-eye looking right -->
    <ellipse cx="67" cy="44" rx="4.3" ry="2.6" fill="#ffffff"/>
    <circle cx="69.5" cy="44" r="1.8" fill="#231c18" stroke="none"/>
    <ellipse cx="85" cy="44" rx="4" ry="2.6" fill="#ffffff"/>
    <circle cx="87.3" cy="44" r="1.8" fill="#231c18" stroke="none"/>
    <path d="M61,39 L73,38.8" fill="none" stroke-width="1.8"/>
    <path d="M79,36.2 Q86,32.8 92,36.8" fill="none" stroke-width="1.8"/>
    <path d="M78,43.5 L81,53.5 Q78.5,55.5 75.5,54.5" fill="none" stroke-width="1.45"/>
    <path d="M68,61.5 Q76,60 84,62" fill="none" stroke-width="1.55"/>
    <!-- Folded hands on table -->
    <path d="M46,141 C51,131 67,130 76,136 C85,130 99,132 103,141 C95,146 55,146 46,141 Z" fill="#c99372"/>
    <path d="M67,135 L76,139 M65,139.5 L75,143" fill="none" stroke-width="1.2"/>
  </g>

  <!-- Floating '?' thought dot next to skeptical left engineer -->
  <g transform="translate(18,16)">
    <circle cx="15" cy="15" r="13" fill="#ffffff" stroke="#2f2925" stroke-width="1.4"/>
    <circle cx="29" cy="28" r="2.8" fill="#ffffff" stroke="#2f2925" stroke-width="1.3"/>
    <text x="15" y="20.5" text-anchor="middle" font-family="Georgia,serif" font-size="16" font-weight="700" fill="#c93b33">?</text>
  </g>

  <!-- Center Red Prohibition Bubble over Burning Spaghetti Wires -->
  <g transform="translate(131,14)">
    <circle cx="46" cy="46" r="41" fill="#ffffff" stroke="#2f2925" stroke-width="1.5"/>
    <polygon points="79,68 97,77 84,57" fill="#ffffff" stroke="#2f2925" stroke-width="1.5"/>
    <polygon points="77,67 85,57 81,69" fill="#ffffff" stroke="none"/>
    <!-- Burning spaghetti wires -->
    <path d="M22,53 C29,28 59,68 66,38 C70,22 31,24 35,57 C39,72 66,59 70,48" fill="none" stroke="#5d6943" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M25,40 C44,66 51,22 68,55" fill="none" stroke="#c97d2e" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M46,19 C52,26 55,32 50,38 C47,41 42,40 40,35 C39,29 43,25 46,19 Z" fill="#f08c2e" stroke="#2f2925" stroke-width="1.1"/>
    <!-- Red Prohibition Ring & Slash -->
    <circle cx="46" cy="46" r="33.5" fill="none" stroke="#d63b34" stroke-width="7"/>
    <line x1="22.5" y1="22.5" x2="69.5" y2="69.5" stroke="#d63b34" stroke-width="7" stroke-linecap="round"/>
  </g>

  <!-- Right Person: Charcoal blazer + striped tie + open traced hand -->
  <g stroke="#2f2925" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M232,144 C237,101 255,84 287,84 C318,84 337,101 342,144 Z" fill="#636c75"/>
    <polygon points="271,84 303,84 287,122" fill="#f4f7f9"/>
    <polygon points="284,88 290,88 293,118 287,125 281,118" fill="#47799e"/>
    <polyline points="269,84 262,107 287,123 312,107 305,84" fill="none"/>
    <!-- Neck & Head -->
    <rect x="277" y="67" width="20" height="19" fill="#ecc4a6"/>
    <path d="M265,40 C265,22 279,13 295,16 C308,18 314,31 312,47 C310,62 301,72 287,72 C274,72 266,62 265,49 Z" fill="#ecc4a6"/>
    <path d="M296,17 C306,22 311,34 309,48 C307,60 299,69 288,71 C296,65 301,55 301,42 Z" fill="#d3a382" stroke="none"/>
    <path d="M265,39 C264,22 277,11 295,12 C309,13 316,24 313,37 C307,29 298,26 286,27 C276,28 269,32 266,40 Z" fill="#463325"/>
    <ellipse cx="277" cy="43.5" rx="3.9" ry="2.6" fill="#ffffff"/>
    <circle cx="275.6" cy="43.5" r="1.7" fill="#231c18" stroke="none"/>
    <ellipse cx="294" cy="43.5" rx="4.2" ry="2.6" fill="#ffffff"/>
    <circle cx="292.3" cy="43.5" r="1.7" fill="#231c18" stroke="none"/>
    <path d="M271,38 Q277,35.5 282,38 M288,38 Q295,35.5 300,38.2" fill="none" stroke-width="1.6"/>
    <path d="M283,43.5 L280.5,53 Q283,55 286,54" fill="none" stroke-width="1.45"/>
    <ellipse cx="286" cy="61" rx="4.8" ry="2.6" fill="#7c332e"/>
    <!-- Expressive traced open palm -->
    <path d="M210,115 C207,109 211,105 217,108 L224,113 L218,103 C216,98 221,96 225,101 L230,110 L228,100 C227,95 232,94 235,100 L237,111 L241,103 C243,99 247,102 245,108 L240,122 C236,129 225,129 218,123 Z" fill="#ecc4a6"/>
  </g>

  <!-- Manila specification folder on conference table -->
  <polygon points="122,146 196,143 206,156 130,159" fill="#efd99b" stroke="#2f2925" stroke-width="1.3"/>

  <!-- Caption pill -->
  <g transform="translate(128,111)">
    <rect x="0" y="0" width="102" height="20" rx="10" fill="#ffffff" stroke="#2f2925" stroke-width="1.35"/>
    <text x="51" y="13.3" text-anchor="middle" font-family="Helvetica Neue,Arial,sans-serif" font-size="8.8" font-weight="700" fill="#2f2925">Deterministic only.</text>
  </g>

  <text x="355" y="162" text-anchor="end" font-family="Helvetica Neue,Arial,sans-serif" font-size="8.5" font-weight="700" fill="#ffffff" opacity="0.72">howToGuide</text>
  <text x="354.5" y="161.5" text-anchor="end" font-family="Helvetica Neue,Arial,sans-serif" font-size="8.5" font-weight="700" fill="#3c4a35" opacity="0.45">howToGuide</text>
</svg>`;
}

/**
 * Panel 3: Reclining stoic colleague on a pillow having their necktie adjusted by
 * pale-blue surgical-gloved hands while a second gloved hand measures a node cube with calipers.
 */
function svgStep3(wallHex: string): string {
  return `<svg class="step-art" viewBox="0 0 362 168" aria-hidden="true">
  <rect width="362" height="168" fill="${wallHex}"/>
  <polygon points="0,42 362,18 362,168 0,168" fill="#dfd2c0"/>
  <line x1="0" y1="42" x2="362" y2="18" stroke="#bfa98e" stroke-width="1.5"/>

  <!-- Soft pillow under reclining colleague -->
  <path d="M188,28 C226,16 320,26 348,52 C356,74 345,110 318,117 C272,124 196,105 180,79 C171,62 173,36 188,28 Z" fill="#f6f1e7" stroke="#2f2925" stroke-width="1.45"/>
  <path d="M196,76 Q226,88 268,94" fill="none" stroke="#d8cebe" stroke-width="1.4"/>

  <!-- Reclining Colleague in slate suit, eyes serenely closed -->
  <g stroke="#2f2925" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M62,168 C80,112 124,88 184,92 C232,96 276,122 296,168 Z" fill="#778089"/>
    <path d="M184,92 C232,96 276,122 296,168 L254,168 C236,134 208,112 172,104 Z" fill="#5e666e" stroke="none"/>
    <path d="M62,168 C80,112 124,88 184,92 C232,96 276,122 296,168" fill="none"/>
    <polygon points="158,91 224,99 172,152 136,128" fill="#f3f6f8"/>
    <polyline points="150,91 126,126 168,156" fill="none"/>
    <polyline points="230,101 202,140 168,156" fill="none"/>

    <!-- Neck & Head -->
    <path d="M196,73 L224,64 L235,92 L201,101 Z" fill="#ebc0a0"/>
    <ellipse cx="258" cy="64" rx="38" ry="29" transform="rotate(-10 258 64)" fill="#ebc0a0"/>
    <path d="M224,73 C237,89 269,94 291,78 C280,92 248,97 226,82 Z" fill="#cf9d7b" stroke="none"/>
    <path d="M239,40 C259,28 291,33 299,53 C302,62 298,72 291,77 C292,64 285,53 272,48 C258,43 246,46 237,51 Z" fill="#4a3628"/>
    <!-- Peacefully closed serene eyelids -->
    <path d="M247,55 Q254,60 261,55" fill="none" stroke-width="1.7"/>
    <path d="M269,61 Q276,66 283,61" fill="none" stroke-width="1.7"/>
    <path d="M247,49.5 Q254,47 261,49.5 M270,55 Q277,52.5 284,55.5" fill="none" stroke-width="1.35"/>
    <path d="M262,58.5 L256.5,68 Q260,70.8 263.5,69.5" fill="none" stroke-width="1.45"/>
    <path d="M244,73.5 Q251,78 259,74.5" fill="none" stroke-width="1.55"/>

    <!-- Teal-striped Necktie being adjusted -->
    <polygon points="189,97 201,101 195,113 183,108" fill="#3c7d93"/>
    <polygon points="183,108 195,113 156,160 138,155 143,140" fill="#4f95ad"/>
    <line x1="171" y1="121" x2="183" y2="126" stroke="#c8e5ee" stroke-width="2.2"/>
    <line x1="158" y1="136" x2="171" y2="141" stroke="#c8e5ee" stroke-width="2.2"/>
  </g>

  <!-- Green curved how-to motion arrow -->
  <path d="M144,78 Q166,69 182,85" fill="none" stroke="#ffffff" stroke-width="4.8" stroke-linecap="round"/>
  <path d="M144,78 Q166,69 182,85" fill="none" stroke="#539956" stroke-width="2.6" stroke-linecap="round"/>
  <polygon points="185,90 175,87 183,79" fill="#539956"/>

  <!-- Upper-Left Blue Surgical-Gloved Hand delicately adjusting the necktie -->
  <g stroke="#2f2925" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M54,0 L102,49 C115,52 130,61 137,74 L184,93 C190,95 188,102 182,101 L138,89 C143,96 138,103 129,99 L108,89 C97,84 88,74 84,62 L28,0 Z" fill="#9fd2e6"/>
    <path d="M86,60 C96,57 103,51 101,47" fill="none" stroke="#5d95ac" stroke-width="1.3"/>
  </g>

  <!-- Lower-Left Vernier Caliper & Second Gloved Hand measuring Storage Cube -->
  <g transform="translate(12,96)" stroke="#2f2925" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="52" cy="50" rx="42" ry="15" fill="#eef4f6"/>
    <!-- Glowing green storage cube -->
    <rect x="40" y="28" width="24" height="21" rx="2" fill="#8db46e"/>
    <line x1="40" y1="35" x2="64" y2="35" stroke="#2f2925" stroke-width="1.2"/>
    <circle cx="45" cy="31.5" r="1.4" fill="#ffffff" stroke="none"/>
    <!-- Vernier Calipers with scale ticks -->
    <rect x="14" y="15" width="68" height="7" rx="1" fill="#c7d0d8"/>
    <line x1="24" y1="15" x2="24" y2="19" stroke-width="1"/>
    <line x1="32" y1="15" x2="32" y2="19" stroke-width="1"/>
    <line x1="48" y1="15" x2="48" y2="19" stroke-width="1"/>
    <line x1="56" y1="15" x2="56" y2="19" stroke-width="1"/>
    <line x1="72" y1="15" x2="72" y2="19" stroke-width="1"/>
    <polygon points="33,22 40,22 40,45 35,49 33,43" fill="#b4bec7"/>
    <polygon points="64,22 71,22 71,43 69,49 64,45" fill="#b4bec7"/>
    <!-- Second surgical-gloved hand gripping caliper beam from left -->
    <path d="M-12,28 L12,12 C18,9 23,14 19,19 L12,24 C17,25 18,31 12,33 L-12,42 Z" fill="#9fd2e6"/>
  </g>

  <text x="355" y="162" text-anchor="end" font-family="Helvetica Neue,Arial,sans-serif" font-size="8.5" font-weight="700" fill="#ffffff" opacity="0.72">howToGuide</text>
  <text x="354.5" y="161.5" text-anchor="end" font-family="Helvetica Neue,Arial,sans-serif" font-size="8.5" font-weight="700" fill="#3c4a35" opacity="0.45">howToGuide</text>
</svg>`;
}

/**
 * Panel 4: Determined engineer leaning down to desk level, pointing assertively
 * and shouting calmly back at a ringing twin-bell pager/alarm clock with a red '!' sign.
 */
function svgStep4(wallHex: string): string {
  return `<svg class="step-art" viewBox="0 0 362 168" aria-hidden="true">
  <rect width="362" height="168" fill="${wallHex}"/>
  <polygon points="0,0 172,0 140,128 0,128" fill="#cfd8c4" opacity="0.55"/>
  <!-- Framed wall calendar/schedule on upper right -->
  <g transform="translate(292,14)" stroke="#2f2925" stroke-width="1.3">
    <rect x="0" y="0" width="48" height="38" rx="2" fill="#f7f8f3"/>
    <rect x="0" y="0" width="48" height="9" fill="#8db46e"/>
    <line x1="12" y1="18" x2="36" y2="18" stroke="#9aa892"/>
    <line x1="12" y1="25" x2="30" y2="25" stroke="#9aa892"/>
  </g>

  <!-- Wooden desk surface -->
  <rect x="0" y="128" width="362" height="40" fill="#cca070"/>
  <rect x="0" y="128" width="362" height="5" fill="#dfb687"/>
  <line x1="0" y1="128" x2="362" y2="128" stroke="#2f2925" stroke-width="1.5"/>

  <!-- Red Warning Triangle above the Alarm Clock -->
  <g transform="translate(20,14)" stroke-linejoin="round">
    <polygon points="30,2 59,52 1,52" fill="#ffffff" stroke="#d63b34" stroke-width="4.5"/>
    <line x1="30" y1="18" x2="30" y2="36" stroke="#2f2925" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="30" cy="43.8" r="2.3" fill="#2f2925"/>
  </g>

  <!-- Ringing Twin-Bell Analog Alarm Clock -->
  <g transform="translate(52,80)" stroke="#2f2925" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <!-- Vibration arcs & lightning zaps -->
    <path d="M-7,9 Q-14,16 -8,25 M-13,5 Q-22,16 -14,29" fill="none" stroke="#525d56" stroke-width="1.5"/>
    <path d="M63,9 Q70,16 64,25 M69,5 Q78,16 70,29" fill="none" stroke="#525d56" stroke-width="1.5"/>
    <!-- Legs -->
    <line x1="12" y1="49" x2="6" y2="58" stroke-width="2.6"/>
    <line x1="44" y1="49" x2="50" y2="58" stroke-width="2.6"/>
    <!-- Twin chrome bells & hammer -->
    <path d="M2,16 C-2,5 10,-2 19,7 Z" fill="#d9e1e7"/>
    <path d="M54,16 C58,5 46,-2 37,7 Z" fill="#d9e1e7"/>
    <line x1="28" y1="0" x2="28" y2="10" stroke-width="2"/>
    <line x1="22" y1="0" x2="34" y2="0" stroke-width="2.5"/>
    <!-- Clock body & dial -->
    <circle cx="28" cy="30" r="22" fill="#48525b"/>
    <circle cx="28" cy="30" r="17" fill="#f7f4ea"/>
    <polyline points="28,19 28,30 36,34" fill="none" stroke="#2f2925" stroke-width="1.9"/>
    <line x1="28" y1="30" x2="19" y2="24" stroke="#d63b34" stroke-width="1.3"/>
  </g>

  <!-- Engineer in coral sweater leaning down & pointing assertively at clock -->
  <g stroke="#2f2925" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
    <path d="M168,140 C175,88 210,65 262,69 C304,73 332,99 342,140 Z" fill="#df8874"/>
    <path d="M258,69 C301,74 330,99 342,140 L306,140 C295,110 275,89 244,80 Z" fill="#c16a56" stroke="none"/>
    <path d="M168,140 C175,88 210,65 262,69 C304,73 332,99 342,140" fill="none"/>
    <path d="M206,83 C217,96 238,97 249,82" fill="#f6f8f9"/>
    <path d="M270,104 L290,127 M281,99 L298,118" fill="none" stroke="#9e4d3b" stroke-width="1.3"/>

    <!-- Right arm braced on desk -->
    <path d="M268,118 L308,141 L257,148 C248,148 246,139 255,137 L278,133" fill="#ecc1a1"/>

    <!-- Left arm & assertive traced index finger pointing straight at alarm clock -->
    <path d="M198,104 L156,116 L131,116 C125,116 125,122 131,122 L148,122 C145,125 146,130 151,130 C149,133 151,137 157,137 L174,135 L207,125 Z" fill="#ecc1a1"/>
    <path d="M153,121 L157,121 M154,129 L158,129" fill="none" stroke="#b98667" stroke-width="1.1"/>

    <!-- Head leaning forward -->
    <path d="M188,46 C188,24 205,14 226,17 C244,20 252,36 249,57 C247,77 234,92 216,92 C199,92 189,77 188,59 Z" fill="#ecc1a1"/>
    <path d="M228,18 C242,23 249,39 247,59 C245,76 233,89 218,91 C229,83 235,69 236,52 C237,37 233,25 228,18 Z" fill="#d19f7d" stroke="none"/>
    <path d="M248,49 C254,49 255,60 247,63" fill="#ecc1a1"/>
    <path d="M188,45 C186,23 203,12 225,13 C243,14 253,27 250,45 C244,35 234,30 219,30 C205,30 195,36 190,46 Z" fill="#6b442b"/>
    <!-- Intense focused eyes -->
    <ellipse cx="202" cy="51" rx="4.1" ry="2.8" fill="#ffffff"/>
    <circle cx="200.3" cy="51.3" r="1.8" fill="#231c18" stroke="none"/>
    <ellipse cx="220" cy="52" rx="4.5" ry="2.9" fill="#ffffff"/>
    <circle cx="218" cy="52.3" r="1.9" fill="#231c18" stroke="none"/>
    <path d="M195,44.8 L207,47.5 M214,47.5 L228,44.5" fill="none" stroke-width="1.9"/>
    <path d="M208.5,52 L204,62.5 Q207.5,64.8 211.2,63.8" fill="none" stroke-width="1.45"/>
    <!-- Open rotoscoped shouting mouth -->
    <path d="M202,71 C207,67.5 218,67.5 223,72 C225,79 220,85.5 212,85.5 C204,85.5 200,79 202,71 Z" fill="#7a2c28"/>
    <path d="M204,71.2 Q212,69.5 221,71.5 L219.5,74.8 Q212,73.5 205,74.5 Z" fill="#ffffff" stroke="none"/>
    <path d="M206,82.5 Q212,79 218,82.5 Q215,85.2 209.5,85 Z" fill="#d9756c" stroke="none"/>
  </g>

  <!-- Crisp speech bubble -->
  <g transform="translate(110,18)">
    <rect x="0" y="0" width="70" height="23" rx="11.5" fill="#ffffff" stroke="#2f2925" stroke-width="1.4"/>
    <polygon points="59,22 72,31 65,19" fill="#ffffff" stroke="#2f2925" stroke-width="1.4"/>
    <polygon points="58,21 65,19 63,23" fill="#ffffff" stroke="none"/>
    <text x="35" y="14.8" text-anchor="middle" font-family="Helvetica Neue,Arial,sans-serif" font-size="8.8" font-weight="700" fill="#2f2925">Quiet, pager!</text>
  </g>

  <text x="355" y="162" text-anchor="end" font-family="Helvetica Neue,Arial,sans-serif" font-size="8.5" font-weight="700" fill="#ffffff" opacity="0.72">howToGuide</text>
  <text x="354.5" y="161.5" text-anchor="end" font-family="Helvetica Neue,Arial,sans-serif" font-size="8.5" font-weight="700" fill="#3c4a35" opacity="0.45">howToGuide</text>
</svg>`;
}

function renderJobItem(j: CVView['jobs'][number]): string {
  const hdr = jobHeader(j);
  const showTitle = hdr !== j.title && Boolean(j.title);
  const notes = j.notes && j.notes.length > 0 ? ` — ${esc(j.notes.join(' · '))}` : '';
  return `<div class="job-row"><span class="job-when">${esc(j.when)}</span> <b>${esc(hdr)}</b>${showTitle ? ` · <span class="job-title">${esc(j.title)}</span>` : ''}${notes}</div>`;
}

export const howToHireTemplate: Template = {
  id: ID,
  name: 'How to Hire (with Pictures)',
  formula: 'earnest step-by-step how-to guide × uncanny traced pastel illustrations × Community Q&A',
  kind: 'static',
  area: 'internet culture',
  personal: false,
  fonts: ['Helvetica Neue', 'Arial', 'Georgia', 'sans-serif'],
  slots: standardSlots(),

  render(view: CVView, opts?: RenderOptions): string {
    const seed = opts?.seed ?? view.meta?.seed ?? 1;
    const rng = mulberry32(seed);
    const wallSets: [string, string, string, string][] = [
      ['#dce8d6', '#d8e4ec', '#ece2d3', '#e2e8d5'],
      ['#d8e6d9', '#dce3ec', '#e9dfd2', '#dfe7d6'],
      ['#e0ead6', '#d6e3ea', '#ede3d6', '#dde6d4'],
    ];
    const walls = wallSets[Math.floor(rng() * wallSets.length)] ?? wallSets[0]!;

    const displayName = view.name.trim() || 'the Candidate';
    const first = firstName(displayName);
    const roleText = view.role.trim();
    const spanText = groundedSpan(view);
    const summaryText =
      view.summary.trim() ||
      `Follow these verified steps to evaluate ${displayName} for ${roleText ? roleText + ' ' : ''}engagements.`;

    const h = view.highlight;
    const proofs = view.proof || [];
    const edu = view.education || [];
    const hyb = hybridLine(view, ', ');
    const langs = languagesLine(view, ' · ', 'paren');
    const contacts = safeContacts(view);
    const contactsStr = contacts.join(' · ');
    const allStack = allStackItems(view);

    // Things You'll Need checklist rows (primary + all stack.groups labels & items)
    const stackRows: string[] = [];
    if (view.stack.primary) {
      stackRows.push(
        `<div class="need-item"><span class="chk">✓</span><span><b>Primary:</b> ${esc(view.stack.primary)}</span></div>`,
      );
    }
    for (const g of view.stack.groups || []) {
      if (g.items && g.items.length > 0) {
        stackRows.push(
          `<div class="need-item"><span class="chk">✓</span><span><b>${esc(g.label || 'Tools')}:</b> ${esc(g.items.join(', '))}</span></div>`,
        );
      }
    }
    if (stackRows.length === 0) {
      stackRows.push(
        `<div class="need-item"><span class="chk">✓</span><span>Standard workstation &amp; direct brief</span></div>`,
      );
    }

    // Step 1 content: Highlight system when present, otherwise lead job or role brief
    let step1Ribbon = 'Flagship System Inspection';
    let step1Body = '';
    const remainingJobs = h ? view.jobs.slice() : view.jobs.slice(1);

    if (h) {
      const metaBits: string[] = [];
      if (h.role) metaBits.push(esc(h.role));
      if (h.since) metaBits.push(`since ${esc(h.since)}`);
      if (h.license) metaBits.push(esc(h.license));
      const urlClean = h.url ? stripProto(h.url) : '';
      const footBits: string[] = [];
      if (urlClean) footBits.push(`<code>${esc(urlClean)}</code>`);
      if (h.install) footBits.push(`<code>${esc(h.install)}</code>`);

      step1Body = `<p class="lead"><b>Inspect the flagship architecture calmly before panicking.</b> Review <b>${esc(h.name)}</b>${metaBits.length ? ` (${metaBits.join(' · ')})` : ''} — ${esc(h.what)}.</p>${
        h.features && h.features.length
          ? `<p class="sub-p"><b>Capabilities:</b> ${esc(h.features.join(', '))}.</p>`
          : ''
      }${
        h.duties && h.duties.length
          ? `<p class="sub-p"><b>Stewardship:</b> ${esc(h.duties.join(', '))}${footBits.length ? ` · ${footBits.join(' · ')}` : ''}.</p>`
          : footBits.length
            ? `<p class="sub-p">${footBits.join(' · ')}</p>`
            : ''
      }<p class="step-tip">• Check repository capabilities, license, and stewardship scope above.</p>`;
    } else if (view.jobs[0]) {
      step1Ribbon = 'Lead Production Role';
      step1Body = `<p class="lead"><b>Examine the primary production engagement first.</b> Confirm scope, ownership, and delivered systems under calm canine supervision:</p>${renderJobItem(view.jobs[0])}<p class="step-tip">• Review primary deliverables and production ownership above.</p>`;
    } else {
      step1Ribbon = 'Scope Alignment';
      step1Body = `<p class="lead"><b>Define the engineering engagement clearly.</b> Align target systems scope with <b>${esc(displayName)}</b> (${esc(roleText)}) before kickoff.</p><p class="step-tip">• Prepare architecture context before initial outreach.</p>`;
    }

    // Distribute remainingJobs cleanly across Step 2 and Step 3 so 0, 1, 2, 4, or 6+ jobs fit
    const mid = Math.ceil(remainingJobs.length / 2);
    const step2Jobs = remainingJobs.slice(0, mid);
    const step3Jobs = remainingJobs.slice(mid);
    const denseJobs = step2Jobs.length > 2 || step3Jobs.length > 2;

    const step2Body = step2Jobs.length
      ? `<p class="lead"><b>Audit recent production systems and reject spaghetti shortcuts.</b></p><div class="jobs-list${denseJobs ? ' dense' : ''}">${step2Jobs.map(renderJobItem).join('')}</div><p class="step-tip">• Verify ownership boundaries and operational reliability notes above.</p>`
      : `<p class="lead"><b>Reject brittle workarounds during architecture review.</b> Match team requirements against ${esc(first)}'s focus as ${esc(roleText)} (${esc(spanText)}).</p>`;

    const step3Body = step3Jobs.length
      ? `<p class="lead"><b>Measure earlier field history with surgical precision.</b></p><div class="jobs-list${denseJobs ? ' dense' : ''}">${step3Jobs.map(renderJobItem).join('')}</div><p class="step-tip">• Notice progression across systems layers over ${esc(spanText)}.</p>`
      : `<p class="lead"><b>Calibrate environment and language fit with precision.</b> Confirm ${esc(allStack.length ? allStack.join(', ') : roleText)} readiness${langs ? ` and communication (${esc(langs)})` : ''}.</p>`;

    // Step 4: Proof / Stack / Direct dispatch
    const proofInline = proofs.length
      ? proofs.map((p) => esc(proofSummary(p))).join(' · ')
      : '';
    const locInline = `${esc(view.base || 'Remote')}${hyb ? ` (hybrid: ${esc(hyb)})` : ''}`;
    const step4Body = `<p class="lead"><b>Silence on-call alarms by onboarding verified expertise.</b></p>${
      proofInline ? `<p class="sub-p"><b>Published proof:</b> ${proofInline}.</p>` : ''
    }<p class="sub-p"><b>Base &amp; stack:</b> ${locInline} · ${esc(allStack.length ? allStack.join(', ') : roleText)}.</p>${
      contactsStr ? `<p class="sub-p"><b>Direct line:</b> ${esc(contactsStr)}.</p>` : ''
    }<p class="step-tip">• Cross-checked against Community Q&amp;A and Tips below.</p>`;

    // Community Q&A answers
    const qaLocAnswer = `${esc(view.base || 'Remote')}${hyb ? ` (hybrid: ${esc(hyb)})` : ''}. Languages: ${esc(langs || 'Not listed')}.`;
    const qaProofParts: string[] = [];
    if (proofs.length) {
      qaProofParts.push(proofs.map((p) => esc(proofSummary(p))).join(' · '));
    }
    if (edu.length) {
      qaProofParts.push(
        `Academic: ${edu.map((e) => `${esc(e.school)} — ${esc(e.what)} (${esc(e.when)})`).join(' · ')}`,
      );
    }
    const qaProofAnswer = qaProofParts.length
      ? `${qaProofParts.join('. ')}.`
      : `Verified through production delivery (${esc(spanText)}) and hands-on technical review.`;

    const css = `
#${ID}{background:#f6f8f3;color:#232721;font-family:'Helvetica Neue',Arial,sans-serif;display:flex;flex-direction:column}
#${ID} .mast{height:38px;background:#8db46e;border-bottom:2px solid #739856;padding:0 24px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-shrink:0}
#${ID} .brand{display:flex;align-items:baseline;gap:2px;color:#fff;font-weight:800;font-size:18px;letter-spacing:-.02em;text-shadow:0 1px 0 rgba(35,55,22,.35)}
#${ID} .brand span{background:#344926;color:#eef6e6;font-size:11px;font-weight:700;padding:1px 5px;border-radius:3px;margin-left:3px;letter-spacing:.02em;text-shadow:none}
#${ID} .search-pill{flex:1;max-width:340px;height:24px;background:#fff;border:1px solid #6b8e4f;border-radius:12px;padding:0 10px;display:flex;align-items:center;gap:6px;font-size:10px;color:#5d6857;min-width:0}
#${ID} .search-pill i{font-style:normal;color:#6e9450;font-weight:700;flex-shrink:0}
#${ID} .search-pill .sp-txt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#${ID} .search-pill b{font-weight:700;color:#2d3629}
#${ID} .rev-badge{background:#eef6e7;border:1px solid #638748;color:#2f4a1e;border-radius:11px;padding:2px 9px;font-size:9.5px;font-weight:700;display:flex;align-items:center;gap:4px;white-space:nowrap;flex-shrink:0}
#${ID} .rev-badge .sh{display:inline-flex;width:13px;height:13px;border-radius:50%;background:#59913d;color:#fff;align-items:center;justify-content:center;font-size:8.5px;line-height:1}

#${ID} .hdr{background:#fff;border-bottom:1px solid #dce3d5;padding:7px 24px 8px;flex-shrink:0}
#${ID} .crumb-row{display:flex;justify-content:space-between;align-items:center;margin-bottom:2px;font-size:9px;color:#687660}
#${ID} .dl-tag{background:#f2f7ec;border:1px solid #bfd2ae;color:#41622b;border-radius:3px;padding:1px 7px;font-weight:700;font-size:8.5px}
#${ID} h1{font:800 19.5px/1.13 'Helvetica Neue',Arial,sans-serif;color:#1e231c;letter-spacing:-.015em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#${ID} .byline{margin-top:3px;font-size:9.5px;color:#4b5645;display:flex;align-items:center;gap:5px;min-width:0}
#${ID} .byline .chk-s{color:#508a35;font-weight:800;flex-shrink:0}
#${ID} .byline .by-txt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

#${ID} .intro-grid{margin-top:6px;display:grid;grid-template-columns:1.12fr 1fr;gap:10px;align-items:stretch}
#${ID} .intro-box{background:#f6f8f2;border:1px solid #dfe6d8;border-left:3.5px solid #8db46e;border-radius:3px;padding:5px 8px;font-size:9.5px;line-height:1.33;color:#2b3128;display:flex;flex-direction:column;justify-content:space-between}
#${ID} .intro-txt{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
#${ID} .parts-jump{margin-top:4px;font-size:8.4px;color:#556b45;font-weight:700}
#${ID} .need-box{background:#f3f7ee;border:1px solid #cad9bc;border-radius:3px;padding:4px 8px;font-size:8.9px;line-height:1.28;overflow:hidden}
#${ID} .need-hdr{font-size:8.5px;font-weight:800;letter-spacing:.06em;color:#3d5c28;text-transform:uppercase;border-bottom:1px solid #d6e2ca;padding-bottom:2px;margin-bottom:3px}
#${ID} .need-item{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-bottom:1.5px}
#${ID} .need-item .chk{color:#568d3a;font-weight:800;margin-right:4px}

#${ID} .steps-grid{flex:1;min-height:0;padding:8px 24px 6px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:9px}
#${ID} .step-card{background:#fff;border:1px solid #d1dbc8;border-radius:4px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 1px 2px rgba(40,55,30,.05)}
#${ID} .part-bar{height:21px;background:#edf3e6;border-bottom:1px solid #d3dfca;display:flex;align-items:center;font-size:9px;font-weight:700;color:#36472c;flex-shrink:0}
#${ID} .part-pill{height:100%;background:#8db46e;color:#fff;padding:0 8px;display:inline-flex;align-items:center;font-weight:800;letter-spacing:.02em;margin-right:7px}
#${ID} .art-wrap{width:100%;height:166px;border-bottom:1px solid #dce3d5;background:#e5ece0;flex-shrink:0;overflow:hidden}
#${ID} .step-art{width:100%;height:100%;display:block}
#${ID} .step-body{padding:7px 10px 6px 8px;display:flex;gap:8px;flex:1;min-height:0;overflow:hidden;font-size:9.4px;line-height:1.32}
#${ID} .step-num{font:800 26px/0.9 Georgia,'Helvetica Neue',serif;color:#7ca25e;flex-shrink:0;width:17px;text-align:center;padding-top:1px}
#${ID} .step-copy{flex:1;min-width:0;overflow:hidden;display:flex;flex-direction:column}
#${ID} .step-copy .lead{margin-bottom:3.5px;color:#1e231c}
#${ID} .step-copy .sub-p{margin-bottom:2.5px;color:#374034;font-size:8.9px;line-height:1.29}
#${ID} .step-copy .step-tip{margin-top:auto;padding-top:3px;border-top:1px dashed #e2eadb;color:#526644;font-size:8.3px;line-height:1.22}
#${ID} .step-copy code{font-family:ui-monospace,Menlo,monospace;font-size:8.3px;background:#eff3ea;padding:0 3px;border-radius:2px;color:#2f4720}
#${ID} .jobs-list{display:flex;flex-direction:column;gap:3.5px}
#${ID} .jobs-list.dense{gap:1.5px;font-size:8.3px;line-height:1.2}
#${ID} .job-row{color:#2b3228}
#${ID} .job-when{display:inline-block;background:#edf3e6;border:1px solid #cfe0c2;border-radius:2px;padding:0 4px;font-size:8.2px;font-weight:700;color:#3c572a;margin-right:2px}
#${ID} .job-title{font-weight:600;color:#1f241d}

#${ID} .wiki-foot{padding:2px 24px 10px;display:grid;grid-template-columns:1.14fr 1fr;gap:10px;flex-shrink:0}
#${ID} .qa-card{background:#fff;border:1px solid #d1dbc8;border-radius:4px;overflow:hidden;display:flex;flex-direction:column}
#${ID} .qa-hdr{background:#8db46e;color:#fff;font-size:9.5px;font-weight:800;padding:3px 9px;letter-spacing:.02em;display:flex;justify-content:space-between;align-items:center}
#${ID} .qa-hdr span{font-weight:600;font-size:8.3px;opacity:.92}
#${ID} .qa-body{padding:5px 9px;font-size:8.8px;line-height:1.29;display:flex;flex-direction:column;gap:4px}
#${ID} .qa-q{font-weight:700;color:#222820}
#${ID} .qa-a{color:#3c4539;padding-left:8px;border-left:2px solid #b8cfa4;margin-top:1px}
#${ID} .qa-tag{color:#4d7e34;font-weight:700;font-size:8.2px}

#${ID} .right-foot{display:flex;flex-direction:column;gap:5px;justify-content:space-between}
#${ID} .callout{border-radius:4px;padding:4px 8px;font-size:8.7px;line-height:1.27;border:1px solid transparent}
#${ID} .tips-box{background:#ebf4e3;border-color:#c6dbb6;border-left:3.5px solid #679946;color:#26331e}
#${ID} .warn-box{background:#fdf0ec;border-color:#ecc9c0;border-left:3.5px solid #d44738;color:#3b201d}
#${ID} .co-t{font-weight:800;text-transform:uppercase;font-size:8.2px;letter-spacing:.05em;margin-right:4px}
#${ID} .warn-ic{display:inline-block;width:12px;height:12px;line-height:12px;text-align:center;border-radius:2px;background:#d44738;color:#fff;font-weight:800;font-size:8.5px;margin-right:4px}

#${ID} .helpful-bar{background:#fff;border:1px solid #d1dbc8;border-radius:4px;padding:4px 8px;display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:8.8px;color:#333c30}
#${ID} .h-btns{display:flex;align-items:center;gap:4px;flex-shrink:0}
#${ID} .h-btn{all:unset;cursor:pointer;border:1px solid #739955;background:#f4f8ef;color:#355222;font-weight:700;font-size:8.5px;padding:1.5px 8px;border-radius:10px}
#${ID} .h-btn:hover,#${ID} .h-btn.on{background:#739955;color:#fff}
#${ID} .h-msg{font-size:8.3px;color:#486b31;font-weight:600}
@media print{#${ID} .helpful-bar{display:none}}
`;

    const body = `
  <header class="mast">
    <div class="brand">howTo<span>Guide</span></div>
    <div class="search-pill"><i>⌕</i><span class="sp-txt">How to evaluate <b>${esc(displayName)}</b>...</span></div>
    <div class="rev-badge"><span class="sh">✓</span>Expert Reviewed</div>
  </header>

  <div class="hdr">
    <div class="crumb-row">
      <span>Categories » Workplace &amp; Engineering » Hiring Specialists</span>
      <span class="dl-tag">⬇ Download Article</span>
    </div>
    <h1>How to Work With ${esc(displayName)} (with Pictures)</h1>
    <div class="byline">
      <span class="chk-s">✔</span>
      <span class="by-txt">Co-authored by Staff Reviewers · Active Span: <b>${esc(spanText)}</b>${roleText ? ' · Role: <b>' + esc(roleText) + '</b>' : ''}</span>
    </div>
    <div class="intro-grid">
      <div class="intro-box">
        <div class="intro-txt">${esc(summaryText)}</div>
        <div class="parts-jump">Steps: 1 Flagship · 2 Recent Roles · 3 Field History · 4 Proof &amp; Contact</div>
      </div>
      <div class="need-box">
        <div class="need-hdr">Things You'll Need</div>
        ${stackRows.join('')}
      </div>
    </div>
  </div>

  <div class="steps-grid">
    <article class="step-card">
      <div class="part-bar"><span class="part-pill">Part 1</span>${esc(step1Ribbon)}</div>
      <div class="art-wrap">${svgStep1(walls[0])}</div>
      <div class="step-body">
        <div class="step-num">1</div>
        <div class="step-copy">${step1Body}</div>
      </div>
    </article>

    <article class="step-card">
      <div class="part-bar"><span class="part-pill">Part 2</span>Recent Production Track Record</div>
      <div class="art-wrap">${svgStep2(walls[1])}</div>
      <div class="step-body">
        <div class="step-num">2</div>
        <div class="step-copy">${step2Body}</div>
      </div>
    </article>

    <article class="step-card">
      <div class="part-bar"><span class="part-pill">Part 3</span>Earlier Systems &amp; Precision Calibration</div>
      <div class="art-wrap">${svgStep3(walls[2])}</div>
      <div class="step-body">
        <div class="step-num">3</div>
        <div class="step-copy">${step3Body}</div>
      </div>
    </article>

    <article class="step-card">
      <div class="part-bar"><span class="part-pill">Part 4</span>Verification, Proof &amp; Dispatch</div>
      <div class="art-wrap">${svgStep4(walls[3])}</div>
      <div class="step-body">
        <div class="step-num">4</div>
        <div class="step-copy">${step4Body}</div>
      </div>
    </article>
  </div>

  <footer class="wiki-foot">
    <div class="qa-card">
      <div class="qa-hdr"><b>Community Q&amp;A</b><span>Verified Answers</span></div>
      <div class="qa-body">
        <div>
          <div class="qa-q">Q: Where is ${esc(first)} based, and which languages are supported?</div>
          <div class="qa-a"><span class="qa-tag">Top Answerer ✓</span> — ${qaLocAnswer}</div>
        </div>
        <div>
          <div class="qa-q">Q: Is there independent proof or academic background?</div>
          <div class="qa-a"><span class="qa-tag">Staff Reviewer ✓</span> — ${qaProofAnswer}</div>
        </div>
      </div>
    </div>

    <div class="right-foot">
      <div class="callout tips-box">
        <span class="co-t">Tips:</span>Reach out directly via <b>${esc(contactsStr || 'direct inquiry')}</b>. Verified toolkit: ${esc(allStack.length ? allStack.join(', ') : roleText)}.
      </div>
      <div class="callout warn-box">
        <span class="warn-ic">!</span><span class="co-t">Warning:</span>Skip vague hand-waving — ${esc(first)} expects minimal reproducers, clean interfaces, and tested rollouts.
      </div>
      <div class="helpful-bar">
        <span class="h-msg" data-how-msg>Did this summary help you?</span>
        <div class="h-btns">
          <button type="button" class="h-btn" data-how-btn="yes">Yes</button>
          <button type="button" class="h-btn" data-how-btn="no">No</button>
        </div>
      </div>
    </div>
  </footer>
`;

    const script = `(function(){var r=document.getElementById('${ID}');if(!r)return;var msg=r.querySelector('[data-how-msg]');var yes=r.querySelector('[data-how-btn="yes"]');var no=r.querySelector('[data-how-btn="no"]');if(!msg||!yes||!no)return;yes.onclick=function(){yes.classList.add('on');no.classList.remove('on');msg.textContent='Glad to hear it! Ready for onboarding.';};no.onclick=function(){no.classList.add('on');yes.classList.remove('on');msg.textContent='Try rolling the seed or checking Community Q&A above.';};})();`;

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
