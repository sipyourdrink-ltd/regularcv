import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  careerBounds,
  contactLine,
  deriveSpan,
  esc,
  hybridLine,
  jobFullText,
  jobHeader,
  languagesLine,
  lastName,
  proofSummary,
  shortBase,
  standardSlots,
  toCyrillicInitials,
  wrapFragment,
} from '../helpers.js';

const ID = 'assembly-drawing';

function buildGearPath(cx: number, cy: number, rp: number, n: number, h: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * 2 * Math.PI;
    const a1 = ((i + 0.25) / n) * 2 * Math.PI;
    const a2 = ((i + 0.5) / n) * 2 * Math.PI;
    const a3 = ((i + 0.75) / n) * 2 * Math.PI;
    const P = (r: number, a: number) =>
      `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
    d += `${i ? ' L ' : 'M '}${P(rp - h / 2, a0)} L ${P(rp + h / 2, a1)} L ${P(rp + h / 2, a2)} L ${P(rp - h / 2, a3)}`;
  }
  return d + ' Z';
}

const GEARS_SVG = `
  <path d="${buildGearPath(252, 300, 46, 20, 8)}" fill="#f2efe3"/>
  <circle cx="252" cy="300" r="46" stroke-dasharray="14 3 2 3" stroke-width=".7"/>
  <circle cx="252" cy="300" r="12.9"/>
  <path d="${buildGearPath(318, 276, 24, 11, 7)}" fill="#f2efe3"/>
  <circle cx="318" cy="276" r="24" stroke-dasharray="14 3 2 3" stroke-width=".7"/>
  <circle cx="318" cy="276" r="6.7"/>
  <circle cx="252" cy="300" r="18" stroke-dasharray="3 2" stroke-width="1"/>
`;

const COMPARTMENTS_SVG = Array.from({ length: 8 }, (_, i) => {
  const y = 210 + i * 22.5;
  return `<rect x="380" y="${y}" width="50" height="22.5" stroke-width="1.2"/><circle cx="405" cy="${y + 11.25}" r="4" stroke-width="1.1"/><rect x="430" y="${y + 8.25}" width="64" height="6" fill="#f2efe3" stroke-width="1.2"/><rect x="452" y="${y + 3.25}" width="38" height="16" stroke-width=".8" stroke-dasharray="9 2 1.5 2 1.5 2"/>`;
}).join('');

const CHAIN_SVG =
  [234, 270]
    .flatMap((x) =>
      Array.from(
        { length: 23 },
        (_, k) => `<rect x="${x - 3}" y="${302 + k * 8}" width="6" height="7" rx="2.5" fill="#f2efe3" stroke="#3b3786" stroke-width=".9"/>`,
      ),
    )
    .join('') +
  '<circle cx="252" cy="480" r="18" fill="none" stroke="#3b3786" stroke-width="1.2" stroke-dasharray="3 2"/>';

const SIDE_SVG =
  Array.from(
    { length: 8 },
    (_, i) => `<circle cx="680" cy="${221.25 + i * 22.5}" r="3" stroke-width="1" stroke-dasharray="3 2"/>`,
  ).join('') +
  [[632, 202], [728, 202], [632, 398], [728, 398]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" stroke-width="1.2"/>`)
    .join('');

const LEADERS: [number, [number, number], [number, number]][] = [
  [1, [236, 282], [118, 236]], [2, [405, 232], [432, 150]],
  [3, [504, 425], [572, 400]], [4, [300, 494], [352, 522]],
  [5, [234, 430], [136, 430]], [6, [240, 176], [196, 140]],
  [7, [471, 262], [540, 186]], [8, [176, 176], [108, 178]],
];

const LEADERS_SVG = LEADERS.map(([n, [x, y], [sx, sy]]) => {
  const left = sx < x;
  const ex = left ? sx - 22 : sx + 22;
  const tx = left ? sx - 11 : sx + 11;
  return `<circle cx="${x}" cy="${y}" r="1.8" fill="#3b3786" stroke="none"/><line x1="${x}" y1="${y}" x2="${sx}" y2="${sy}"/><line x1="${sx}" y1="${sy}" x2="${ex}" y2="${sy}"/><text x="${tx}" y="${sy - 4}" text-anchor="middle" font-size="14" stroke="none">${n}</text>`;
}).join('');

export const assemblyDrawingTemplate: Template = {
  id: ID,
  name: 'Assembly Drawing',
  formula: 'Soviet drafting standard (ЕСКД) × mechanical engineering × biography',
  kind: 'static',
  personal: false,
  fonts: ['Roboto Condensed', 'Kalam'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const proofs = view.proof || [];
    const base = shortBase(view.base);
    const { minYear, maxYear } = careerBounds(view);
    const code = `${toCyrillicInitials(view.name)}.${maxYear}.001 СБ`;
    const hyb = hybridLine(view, ' · ');
    const span = deriveSpan(view);

    // Spec table: 8 positions from highlight features + stack fallback
    const specPool = [...(h?.features || []), ...allStackItems(view)];
    const specRowsSvg = Array.from({ length: 8 }, (_, i) => {
      const y = 626 + i * 17;
      const name = (specPool[i] || `Module ${i + 1}`).slice(0, 30);
      return `<text x="529" y="${y + 12.5}" text-anchor="middle">${i + 1}</text><text x="548" y="${y + 12.5}">${esc(name)}</text><text x="756.5" y="${y + 12.5}" text-anchor="middle">1</text>${i < 7 ? `<line x1="516" y1="${y + 17}" x2="775" y2="${y + 17}" stroke="#3b3786" stroke-width=".7"/>` : ''}`;
    }).join('');

    const materialLine = [
      view.stack.primary ? `${view.stack.primary} (primary)` : '',
      ...allStackItems(view).filter((x) => x !== view.stack.primary).slice(0, 3),
    ]
      .filter(Boolean)
      .join(' · ');

    const chrono = [...view.jobs].reverse();
    const dimLabels = chrono.slice(0, 4).map((j) => `${j.when} ${j.place || j.org || ''}`.trim().slice(0, 18));
    while (dimLabels.length < 4) dimLabels.push(span);

    const reworkHistory = view.jobs
      .map((j) => `${jobHeader(j)}, ${j.when} — ${jobFullText(j)}`)
      .join(' · ');

    const p0 = proofs[0];
    const proofDoc = p0 ? [p0.doc, p0.section].filter(Boolean).join(' ') : span;
    const checker1 = h?.duties[3] || 'CI';
    const checker2 = h?.duties[4] || 'Audit';

    const css = `
#${ID}{background:#f2efe3;color:#3b3786;font-family:'Roboto Condensed',sans-serif;font-style:italic}
#${ID}:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 70% 30%,rgba(120,110,200,.07),transparent 60%),radial-gradient(ellipse at 20% 90%,rgba(90,80,170,.06),transparent 50%);pointer-events:none}
#${ID} svg{position:absolute;left:0;top:0}
#${ID} svg text{font-family:'Roboto Condensed',sans-serif;font-style:italic;fill:#3b3786}
#${ID} .tt{position:absolute;left:94px;top:598px;width:408px;font-size:9.3px;line-height:1.38}
#${ID} .tt h4{font-size:10.8px;font-weight:700;letter-spacing:.12em;text-align:center;margin-bottom:4px;font-style:italic}
#${ID} .tt p{margin-bottom:2px;padding-left:12px;text-indent:-12px}
#${ID} .pencil{position:absolute;left:584px;top:468px;width:182px;font:400 12px/1.24 'Kalam',cursive;color:#6b6b72;transform:rotate(-3deg);opacity:.85;font-style:normal}
`;

    const body = `
<svg width="794" height="1123" viewBox="0 0 794 1123">
  <defs>
    <pattern id="${ID}-h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#3b3786" stroke-width=".8"/></pattern>
    <marker id="${ID}-a" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 2.2 L10 5 L0 7.8 z" fill="#3b3786"/></marker>
  </defs>
  <g fill="none" stroke="#3b3786">
    <rect x="75.6" y="18.9" width="699.5" height="1085.2" stroke-width="2"/>
    <rect x="75.6" y="18.9" width="264.6" height="52.9" stroke-width="2"/>
    <g stroke-width="2"><rect x="30.2" y="556" width="45.4" height="548.1"/></g>
    <g stroke-width="1"><line x1="49.1" y1="556" x2="49.1" y2="1104.1"/>
      <line x1="30.2" y1="1009.6" x2="75.6" y2="1009.6"/><line x1="30.2" y1="877.3" x2="75.6" y2="877.3"/>
      <line x1="30.2" y1="782.8" x2="75.6" y2="782.8"/><line x1="30.2" y1="688.3" x2="75.6" y2="688.3"/></g>
    <rect x="75.6" y="896.2" width="699.5" height="207.9" stroke-width="2"/>
    <g stroke-width="2">
      <line x1="321.28" y1="896.2" x2="321.28" y2="1104.1"/><line x1="321.28" y1="952.9" x2="775.1" y2="952.9"/>
      <line x1="585.85" y1="952.9" x2="585.85" y2="1104.1"/><line x1="321.28" y1="1047.4" x2="775.1" y2="1047.4"/>
      <line x1="585.85" y1="971.8" x2="775.1" y2="971.8"/><line x1="585.85" y1="1028.5" x2="775.1" y2="1028.5"/>
      <line x1="642.54" y1="952.9" x2="642.54" y2="1028.5"/><line x1="706.8" y1="952.9" x2="706.8" y2="1028.5"/>
      <line x1="661.4" y1="1028.5" x2="661.4" y2="1047.4"/><line x1="75.6" y1="971.8" x2="321.28" y2="971.8"/>
      <line x1="75.6" y1="990.7" x2="321.28" y2="990.7"/><line x1="102.06" y1="896.2" x2="102.06" y2="990.7"/>
      <line x1="139.86" y1="896.2" x2="139.86" y2="1104.1"/><line x1="226.79" y1="896.2" x2="226.79" y2="1104.1"/>
      <line x1="283.48" y1="896.2" x2="283.48" y2="1104.1"/>
    </g>
    <g stroke-width=".7">
      <line x1="75.6" y1="915.1" x2="321.28" y2="915.1"/><line x1="75.6" y1="934" x2="321.28" y2="934"/><line x1="75.6" y1="952.9" x2="321.28" y2="952.9"/>
      <line x1="75.6" y1="1009.6" x2="321.28" y2="1009.6"/><line x1="75.6" y1="1028.5" x2="321.28" y2="1028.5"/><line x1="75.6" y1="1047.4" x2="321.28" y2="1047.4"/><line x1="75.6" y1="1066.3" x2="321.28" y2="1066.3"/><line x1="75.6" y1="1085.2" x2="321.28" y2="1085.2"/>
      <line x1="604.75" y1="971.8" x2="604.75" y2="1028.5"/><line x1="623.65" y1="971.8" x2="623.65" y2="1028.5"/>
    </g>
  </g>
  <g font-size="9.5">
    <text x="88.8" y="986" text-anchor="middle">Изм.</text><text x="121" y="986" text-anchor="middle">Лист</text><text x="183.3" y="986" text-anchor="middle">№ докум.</text><text x="255.1" y="986" text-anchor="middle">Подп.</text><text x="302.4" y="986" text-anchor="middle">Дата</text>
    <text x="88.8" y="967" text-anchor="middle">1</text><text x="121" y="967" text-anchor="middle">1</text><text x="183.3" y="967" text-anchor="middle" font-size="8.6">${esc(proofDoc.slice(0, 16))}</text><text x="302.4" y="967" text-anchor="middle">${String(maxYear).slice(-2)}</text>
    <text x="79" y="1005">Разраб.</text><text x="144" y="1005" font-size="10">${esc(lastName(view.name))}</text><text x="302.4" y="1005" text-anchor="middle">${String(maxYear).slice(-2)}</text>
    <text x="79" y="1024">Пров.</text><text x="144" y="1024">${esc(checker1.slice(0, 12))}</text><text x="302.4" y="1024" text-anchor="middle">${String(maxYear).slice(-2)}</text>
    <text x="79" y="1043">Т.контр.</text><text x="144" y="1043">${esc(checker2.slice(0, 12))}</text><text x="302.4" y="1043" text-anchor="middle">${String(maxYear).slice(-2)}</text>
    <text x="79" y="1081">Н.контр.</text><text x="144" y="1081">Merge gate</text><text x="302.4" y="1081" text-anchor="middle">${String(maxYear).slice(-2)}</text>
    <text x="79" y="1100">Утв.</text><text x="144" y="1100" opacity=".7">(вы / you)</text>
    <text x="614.2" y="966.5" text-anchor="middle">Лит.</text><text x="674.7" y="966.5" text-anchor="middle">Масса</text><text x="741" y="966.5" text-anchor="middle">Масштаб</text>
    <text x="614.2" y="1005" text-anchor="middle" font-size="14">А</text><text x="674.7" y="1005" text-anchor="middle" font-size="14">—</text><text x="741" y="1005" text-anchor="middle" font-size="14">1:1</text>
    <text x="592" y="1042">Лист 1</text><text x="668" y="1042">Листов 1</text>
  </g>
  <text x="548.2" y="933" text-anchor="middle" font-size="24" font-weight="700">${esc(code)}</text>
  <text x="453.6" y="982" text-anchor="middle" font-size="13.5" font-weight="700">${esc(view.name)}</text>
  <text x="453.6" y="1003" text-anchor="middle" font-size="10">${esc(view.role)}</text>
  <text x="453.6" y="1028" text-anchor="middle" font-size="11">Сборочный чертёж · Assembly drawing</text>
  <text x="453.6" y="1072" text-anchor="middle" font-size="9.8">${esc(materialLine)}</text>
  <text x="453.6" y="1088" text-anchor="middle" font-size="9">Материал · material</text>
  <text x="680.5" y="1069" text-anchor="middle" font-size="12.5" font-weight="700">${esc(view.contact.web || view.contact.email || '')}</text>
  <text x="680.5" y="1084" text-anchor="middle" font-size="8.6">${esc([view.contact.email, base].filter(Boolean).join(' · '))}</text>
  <text x="680.5" y="1097" text-anchor="middle" font-size="8.2">${hyb ? `hybrid: ${esc(hyb)}` : esc(span)}</text>
  <g fill="none" stroke="#3b3786" stroke-width="1">
    <path d="M232 1004 c6 -10 10 6 15 -2 s8 -8 12 2 s6 -6 14 -4"/>
    <path d="M232 966 c5 -8 9 4 13 -1 s7 -6 11 1"/>
    <path d="M240 1018 l5 5 l10 -12"/><path d="M240 1037 l5 5 l10 -12"/><path d="M240 1075 l5 5 l10 -12"/>
    <line x1="232" y1="1099" x2="278" y2="1099" stroke-dasharray="2 2"/>
  </g>
  <text transform="translate(207.9 45.3) rotate(180)" text-anchor="middle" dominant-baseline="middle" font-size="19" font-weight="700">${esc(code)}</text>
  <g font-size="8.5">
    <text transform="translate(42.5 1056.8) rotate(-90)" text-anchor="middle">Инв. № подл.</text>
    <text transform="translate(42.5 943.5) rotate(-90)" text-anchor="middle">Подп. и дата</text>
    <text transform="translate(42.5 830) rotate(-90)" text-anchor="middle">Взам. инв. №</text>
    <text transform="translate(42.5 735.5) rotate(-90)" text-anchor="middle">Инв. № дубл.</text>
    <text transform="translate(42.5 622) rotate(-90)" text-anchor="middle">Подп. и дата</text>
    <text transform="translate(66 1056.8) rotate(-90)" text-anchor="middle" font-size="11">${minYear}</text>
  </g>
  <text x="300" y="1117" font-size="9">Копировал</text><text x="680" y="1117" font-size="9">Формат А4</text>
  <text x="300" y="138" font-size="17">А–А</text>
  <path d="M178 190 H442 Q450 190 450 198 V402 Q450 410 442 410 H178 Q170 410 170 402 V198 Q170 190 178 190 Z M190 206 Q186 206 186 210 V390 Q186 394 190 394 H226 V410 H278 V394 H430 Q434 394 434 390 V210 Q434 206 430 206 Z" fill="url(#${ID}-h)" fill-rule="evenodd" stroke="#3b3786" stroke-width="2"/>
  <g fill="#f2efe3" stroke="#3b3786" stroke-width="1.6"><rect x="220" y="172" width="42" height="18"/><rect x="318" y="172" width="42" height="18"/><rect x="108" y="291" width="78" height="18"/></g>
  <g stroke="#3b3786" stroke-width=".8"><line x1="226" y1="181" x2="256" y2="181"/><line x1="324" y1="181" x2="354" y2="181"/><line x1="120" y1="295" x2="150" y2="295"/></g>
  <g fill="none" stroke="#3b3786" stroke-width="1.6">${GEARS_SVG}</g>
  <rect x="318" y="273" width="58" height="6" fill="#f2efe3" stroke="#3b3786" stroke-width="1.4"/>
  <rect x="372" y="214" width="7" height="172" fill="#f2efe3" stroke="#3b3786" stroke-width="1.4"/>
  <g fill="none" stroke="#3b3786">${COMPARTMENTS_SVG}</g>
  <rect x="494" y="208" width="20" height="184" rx="6" fill="#f2efe3" stroke="#3b3786" stroke-width="2"/>
  <path d="M499 392 V447 H588 M509 392 V457 H588" fill="none" stroke="#3b3786" stroke-width="1.6"/>
  <line x1="588" y1="452" x2="606" y2="452" stroke="#3b3786" stroke-width="1.2" marker-end="url(#${ID}-a)"/>
  <text x="560" y="443" font-size="10">main</text>
  <path d="M494 415 L514 435 V415 L494 435 Z" fill="#3b3786" stroke="#3b3786" stroke-width="1"/>
  <line x1="514" y1="425" x2="540" y2="425" stroke="#3b3786" stroke-width="1.4"/><line x1="540" y1="414" x2="540" y2="436" stroke="#3b3786" stroke-width="2.2"/>
  <g fill="#f2efe3" stroke="#3b3786" stroke-width="1.8"><rect x="192" y="460" width="128" height="40"/><ellipse cx="192" cy="480" rx="7" ry="20"/><ellipse cx="320" cy="480" rx="7" ry="20"/></g>
  <g stroke="#3b3786" stroke-width=".7"><line x1="200" y1="468" x2="313" y2="468"/><line x1="200" y1="474" x2="313" y2="474"/><line x1="200" y1="486" x2="313" y2="486"/><line x1="200" y1="492" x2="313" y2="492"/></g>
  <g>${CHAIN_SVG}</g>
  <circle cx="176" cy="176" r="10" fill="#f2efe3" stroke="#3b3786" stroke-width="1.4"/><path d="M171 176 l4 4 l7 -9" fill="none" stroke="#3b3786" stroke-width="1.4"/>
  <g stroke="#3b3786" stroke-width=".7" stroke-dasharray="18 3 2 3" fill="none"><line x1="96" y1="300" x2="600" y2="300"/><line x1="252" y1="228" x2="252" y2="520"/><line x1="318" y1="240" x2="318" y2="312"/><line x1="680" y1="160" x2="680" y2="440"/><line x1="600" y1="300" x2="760" y2="300"/></g>
  <g stroke="#3b3786" stroke-width=".8" fill="none">${LEADERS_SVG}</g>
  <line x1="590" y1="245" x2="560" y2="245" stroke="#3b3786" stroke-width="1.2" marker-end="url(#${ID}-a)"/><text x="576" y="236" font-size="16">Б</text>
  <text x="672" y="150" font-size="17">Б</text>
  <rect x="620" y="190" width="120" height="220" rx="8" fill="none" stroke="#3b3786" stroke-width="2"/>
  <rect x="664" y="172" width="32" height="18" fill="none" stroke="#3b3786" stroke-width="1.6"/>
  <rect x="665" y="208" width="30" height="184" rx="6" fill="none" stroke="#3b3786" stroke-width="1.8"/>
  <g fill="none" stroke="#3b3786">${SIDE_SVG}</g>
  <circle cx="680" cy="452" r="6" fill="none" stroke="#3b3786" stroke-width="1.4"/><line x1="680" y1="392" x2="680" y2="446" stroke="#3b3786" stroke-width="1.4" stroke-dasharray="5 3"/>
  <g transform="translate(704 92)" stroke="#3b3786" fill="none" stroke-width="1"><path d="M0 0 l5 9 l11 -20 h22"/><text x="18" y="-14" font-size="10" stroke="none">Ra 0,8</text><text x="42" y="2" font-size="12" stroke="none">(√)</text></g>
  <g stroke="#3b3786" stroke-width=".7" fill="none">
    <line x1="108" y1="309" x2="108" y2="586"/><line x1="514" y1="392" x2="514" y2="586"/>
    <line x1="270.4" y1="530" x2="270.4" y2="556"/><line x1="432.8" y1="530" x2="432.8" y2="556"/><line x1="473.4" y1="530" x2="473.4" y2="556"/>
    <line x1="108" y1="548" x2="270.4" y2="548" marker-start="url(#${ID}-a)" marker-end="url(#${ID}-a)"/>
    <line x1="270.4" y1="548" x2="432.8" y2="548" marker-start="url(#${ID}-a)" marker-end="url(#${ID}-a)"/>
    <line x1="432.8" y1="548" x2="473.4" y2="548" marker-start="url(#${ID}-a)" marker-end="url(#${ID}-a)"/>
    <line x1="473.4" y1="548" x2="514" y2="548" marker-start="url(#${ID}-a)" marker-end="url(#${ID}-a)"/>
    <line x1="108" y1="578" x2="514" y2="578" marker-start="url(#${ID}-a)" marker-end="url(#${ID}-a)"/>
  </g>
  <g font-size="10" text-anchor="middle">
    <text x="189" y="544">${esc(dimLabels[0])}</text><text x="351.6" y="544">${esc(dimLabels[1])}</text><text x="453" y="544">${esc((dimLabels[2] ?? '').slice(0, 9))}</text><text x="494" y="544">${esc((dimLabels[3] ?? '').slice(0, 8))}</text>
    <text x="311" y="574">${esc(span)}*</text>
  </g>
  <g stroke="#3b3786" fill="none">
    <rect x="516" y="606" width="259" height="278" stroke-width="2"/><line x1="516" y1="626" x2="775" y2="626" stroke-width="2"/>
    <line x1="542" y1="606" x2="542" y2="762" stroke-width="2"/><line x1="738" y1="606" x2="738" y2="762" stroke-width="2"/>
    <line x1="516" y1="762" x2="775" y2="762" stroke-width="2"/>
  </g>
  <g font-size="9.4">${specRowsSvg}</g>
  <text x="529" y="620" font-size="9.5" text-anchor="middle">Поз.</text><text x="640" y="620" font-size="9.5" text-anchor="middle">Наименование · Name</text><text x="756.5" y="620" font-size="9.5" text-anchor="middle">Кол.</text>
  <text x="645.5" y="777" font-size="10" font-weight="700" text-anchor="middle">Стандартные изделия · Standard parts</text>
  <foreignObject x="522" y="782" width="248" height="100"><div xmlns="http://www.w3.org/1999/xhtml" style="font:italic 9px/1.36 'Roboto Condensed',sans-serif;color:#3b3786">${esc(allStackItems(view).join(' · '))}.</div></foreignObject>
</svg>
  <div class="tt">
    <h4>ТЕХНИЧЕСКИЕ ТРЕБОВАНИЯ</h4>
    <p>1. * Размеры для справок — dimensions are years of service (${esc(span)}).</p>
    <p>2. Purpose: ${esc(view.summary)}</p>
    ${h ? `<p>3. Pos. 1–8 per <b>${esc(h.name)}</b> (${esc(h.role)}, ${esc(h.since)} →): ${esc(h.what)}${h.license ? `, ${esc(h.license)}` : ''}${h.install ? `, <i>${esc(h.install)}</i>` : ''}.${h.duties.length ? ' ' + esc(h.duties.join(', ')) + '.' : ''}</p>` : ''}
    <p>${h ? '4' : '3'}. Service history: ${esc(reworkHistory)}.</p>
    ${proofs.length ? `<p>${h ? '5' : '4'}. Verification: ${proofs.map((p) => esc(proofSummary(p))).join(' · ')}.</p>` : ''}
    <p>${h ? '6' : '5'}. Interfaces: ${esc(languagesLine(view, ', ', 'paren'))}.</p>
    <p>${h ? '7' : '6'}. Operation: ${esc(view.base || '')}${hyb ? `; hybrid ${esc(hyb)}` : ''} · ${esc(contactLine(view))}.</p>
  </div>
  <div class="pencil">штамп = provenance: who drew it, who checked it, who approved it →</div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
