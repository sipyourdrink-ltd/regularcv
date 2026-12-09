/**
 * Thirty original creative layouts. Six information architectures share a complete,
 * flowing CV renderer: decoration never owns, truncates, or fabricates CV facts.
 * Motifs are original inline geometry; no lyrics, recordings, logos or remote assets.
 */
import type { CVView, Template } from '../types.js';
import { esc, standardSlots, wrapFragment } from '../helpers.js';

export type WorldFamily = 'dossier' | 'timetable' | 'console' | 'atlas' | 'playbill' | 'field';

interface World {
  id: string;
  name: string;
  family: WorldFamily;
  area: string;
  formula: string;
  paper: string;
  accent: string;
  soft: string;
  motif: string;
  detail: string;
}

// Each SVG is an original visual analogy, not a chart of the candidate's abilities.
const MOTIFS: Record<string, string> = {
  cat: '<path d="M28 74V34l21 15q26-14 51 0l21-15v40q0 35-46 35T28 74Z"/><path d="M48 70h10m31 0h10M70 80l5 5 5-5M75 85v8m-40-9-25-4m25 12-25 4m105-12 25-4m-25 12 25 4"/><path d="M45 101q30 15 60 0"/>',
  steam: '<path d="M15 81h123v14H15zM35 81V53h48v28m6 0V40h38v41M42 53V37h12v16M90 40l10-12h26l12 12"/><circle cx="42" cy="98" r="12"/><circle cx="79" cy="98" r="12"/><circle cx="117" cy="98" r="12"/><path d="M42 98h75M11 114h138M47 26q-13-9 1-14m13 16q-10-10 1-18"/>',
  probe: '<path d="M75 17v24M75 41 35 64m40-23 40 23M35 64 16 91m19-27 20 27m60-27-20 27m20-27 20 27"/><rect x="63" y="5" width="24" height="24"/><rect x="24" y="54" width="22" height="22"/><rect x="104" y="54" width="22" height="22"/><path d="M6 97h20v20H6zm40 0h20v20H46zm40 0h20v20H86zm40 0h20v20h-20z"/>',
  voyager: '<circle cx="61" cy="61" r="48"/><circle cx="61" cy="61" r="36"/><circle cx="61" cy="61" r="25"/><circle cx="61" cy="61" r="4"/><path d="m61 61 78-42M92 46l23 21m-5-31 16 15M114 98l24-24m-7 0h7v7"/><path d="M9 116h102m-42-8h42"/>',
  engine: '<path d="M14 31h124v61H14zM29 31V15h11v16m33 0V15h11v16m33 0V15h11v16"/><circle cx="35" cy="62" r="16"/><circle cx="77" cy="62" r="16"/><circle cx="119" cy="62" r="16"/><path d="M35 46v32M19 62h32m26-16v32M61 62h32m26-16v32m-16-16h32M17 105h121m-115 8h109"/>',
  eniac: '<path d="M9 14h38v96H9zm48 0h38v96H57zm48 0h38v96h-38z"/><path d="M18 26h20M66 26h20m48 0h-20M18 37h20m28 0h20m28 0h20"/><circle cx="28" cy="59" r="5"/><circle cx="76" cy="59" r="5"/><circle cx="124" cy="59" r="5"/><path d="M28 64v24q0 18 24 18t24-18V64m0 0v12q0 16 24 16t24-16V64"/>',
  duet: '<path d="M20 30v55m110-55v55M12 26q8-18 16 0v22H12zm110 0q8-18 16 0v22h-16zM8 91h24m86 0h24M28 112q47-34 94 0"/><circle cx="50" cy="73" r="5"/><circle cx="75" cy="65" r="5"/><circle cx="100" cy="73" r="5"/><path d="m45 83 10 12 15-19 10 0 15 19 10-12M48 93l-5 12m59-12 5 12"/>',
  loom: '<path d="M17 11v102m20-102v102m20-102v102m20-102v102m20-102v102m20-102v102m20-102v102M8 23h138M8 43h138M8 63h138M8 83h138M8 103h138"/><path d="m9 94 128-67 9 14-128 67Z"/>',
  tide: '<path d="M9 29q20-15 40 0t40 0 40 0M9 42q20-15 40 0t40 0 40 0"/><path d="m47 59 8 18 20-3-13 16 8 19-20-8-16 13 1-21-18-10 21-5Z"/><path d="M100 68q28 0 28 27t-28 18q-17-7-8-22 8-14 20-5 11 9 0 16"/>',
  fungus: '<path d="M32 70q0-48 48-48t48 48ZM80 70v35m-34-9 34 9 34-9M80 105l-21 13m21-13 21 13M47 70l33-42 31 42"/><path d="M23 102l18-13m-18 13-12-4m12 4 1 13M132 91l12 14m-12-14-11-2"/>',
  bee: '<path d="m36 13 21 12v24L36 61 15 49V25Zm42 0 21 12v24L78 61 57 49V25Zm42 0 21 12v24l-21 12-21-12V25ZM57 49l21 12v24L57 97 36 85V61Zm42 0 21 12v24L99 97 78 85V61Z"/><path d="M47 112q30-25 60 0m-8-9 8 9-11 2"/>',
  glider: '<path d="m11 69 63-24 65 24-64-8ZM75 61v42m0-42-4-34 4-12 4 12-4 34M59 99h32M14 108h36"/><path d="M25 42q11-17 26-18m48 0q15 1 26 18"/>',
  post: '<path d="M12 17h125v24H12zm0 66h125v24H12zM27 41v42m95-42v42"/><rect x="44" y="47" width="61" height="29" rx="14"/><path d="M56 51v21m37-21v21m-55-11H5m112 0h28M10 56l-5 5 5 5"/>',
  tea: '<path d="M28 59h82q0 43-41 43T28 59Zm82 7h13q26 22-15 26M19 110h104M48 43q-11-11 0-22m21 22q-11-11 0-22m21 22q-11-11 0-22"/>',
  glass: '<path d="M19 17h106M77 17v28q-38 23-28 56 27 26 54 0 10-33-26-56M53 84q22-16 45 0M77 48v58M34 17v-8"/><path d="m121 71 8-12 8 12-8 12z"/>',
  cabinet: '<path d="M10 12h132v101H10ZM10 45h132M10 79h132M54 12v101M98 12v101"/><path d="M25 28h14m30 0h14m30 0h14M25 61h14m30 0h14m30 0h14M25 95h14m30 0h14m30 0h14"/>',
  coral: '<path d="M18 112h120M77 112V54m0 26L48 61V28m0 18L30 33m18 0 14-17m15 60 31-24V27m0 14 19-16M32 112V83L17 68m15 23 17-10m65 31V86l16-15m-16 27-13-10"/>',
  lunar: '<path d="m50 32 25-19 25 19v35H50ZM50 67l-22 40m72-40 22 40M20 110h22m68 0h22M60 67l-6 19h42l-6-19M75 13V4M59 43h32v14H59Z"/><circle cx="128" cy="22" r="9"/>',
  migration: '<path d="M8 95q25-53 64-46t71-35M18 28l12 8 12-8m25 52 12 8 12-8m25-35 12 8 12-8"/><circle cx="14" cy="96" r="7"/><circle cx="72" cy="49" r="7"/><path d="M41 112h73m-14-7 14 7-14 7"/>',
  cipher: '<circle cx="75" cy="63" r="50"/><circle cx="75" cy="63" r="34"/><circle cx="75" cy="63" r="12"/><path d="M75 13v16m0 68v16M25 63h16m68 0h16M40 28l12 12m46 46 12 12m0-70L98 40M52 86 40 98M75 63l21-15"/>',
  kite: '<path d="m75 10 45 40-45 40-45-40ZM30 50h90M75 10v80q-32 14-10 21t24-7M54 104l11 7-8 8m23-20 9 5 9-7"/>',
  clock: '<circle cx="74" cy="58" r="43"/><path d="M74 15V8m0 100v-7M31 58h-8m102 0h-8M74 58V30m0 28 24 14M42 97l-10 17m74-17 10 17"/><circle cx="74" cy="58" r="4"/>',
  monsoon: '<path d="M20 60q-22-25 5-35 13-35 40-12 34-14 44 19 32-2 28 28Z"/><path d="m32 76-10 18m35-18L47 94m35-18L72 94m35-18-10 18M30 108h90M41 119h68"/>',
  submarine: '<path d="M27 62h89q36 0 21 29H18Q3 71 27 62ZM57 62V45h28v17M68 45V26h31v12H80v7M16 91l-9 14m130-14 9 14"/><circle cx="43" cy="77" r="6"/><circle cx="76" cy="77" r="6"/><circle cx="109" cy="77" r="6"/><path d="M10 113q20-10 40 0t40 0 40 0"/>',
  seed: '<path d="M17 20h118v93H17ZM17 44h118M17 88h118M34 29h84"/><path d="M76 83V59q-27-20-31 0 4 18 31 7m0-7q27-20 31 0-4 18-31 7M60 101h31"/>',
  kiln: '<path d="M24 107V41q51-56 102 0v66ZM49 107V65h52v42M17 107h116"/><path d="M61 93q-15-16 3-27-4 17 11 21 12-17 16-9 8 18-10 22"/>',
  letterpress: '<path d="M16 13h118v100H16ZM16 44h118M16 79h118M52 13v100M95 13v100"/><path d="m26 35 8-16 8 16m-13-5h10M64 20v15h15m32-15v15m0-15h11m-11 8h8M26 58h15m26 0h15m25 0h15M26 93h15m26 0h15m25 0h15"/>',
  lantern: '<path d="M9 20q65 23 132 0M37 29v13m39-7v28m39-35v14M25 44h24v39H25Zm39 21h24v39H64zm39-21h24v39h-24Z"/><path d="M31 83v14m6-14v20m6-20v14m27 7v14m6-14v20m6-20v14m27-35v14m6-14v20m6-20v14"/>',
  bubble: '<circle cx="57" cy="59" r="37"/><circle cx="101" cy="73" r="31"/><circle cx="102" cy="28" r="15"/><circle cx="34" cy="108" r="9"/><path d="M31 49q4-18 24-18m27 37q2-14 17-16m-10-28 8-6"/>',
  balloon: '<path d="M38 47q0-42 37-42t37 42q0 19-37 47Q38 66 38 47ZM75 5q-37 37 0 89 37-57 0-89M64 93l-4 22h30l-4-22M38 47h74M60 115h30"/>'
};

export const WORLD_DEFINITIONS: readonly World[] = [
  { id: 'cat-library', name: 'Cat Library', family: 'dossier', area: 'Nature', formula: 'library catalogue × a cat curled between the shelves', paper: '#fcf6ea', accent: '#763f31', soft: '#eddbc8', motif: 'cat', detail: '& .tw-head{border-radius:28px 28px 4px 4px}& .tw-entry{border-radius:3px 18px 18px 3px}' },
  { id: 'steam-night-mail', name: 'Steam Night Mail', family: 'timetable', area: 'Transport', formula: 'steam locomotive × railway working timetable × night mail', paper: '#f4efe1', accent: '#243b36', soft: '#cbd7c8', motif: 'steam', detail: '& .tw-head{border-top:12px double var(--tw-accent)}& .tw-entry{border-bottom:1px dashed var(--tw-accent)}' },
  { id: 'von-neumann-nursery', name: 'Von Neumann Nursery', family: 'console', area: 'Space', formula: 'self-replicating probes × branching modules × seed-ship manifest', paper: '#eef5f0', accent: '#245243', soft: '#cedfd0', motif: 'probe', detail: '& .tw-main{border-inline-start:2px solid var(--tw-accent);padding-inline-start:18px}& .tw-entry{border-inline-start:6px solid var(--tw-soft)}' },
  { id: 'voyager-golden-record', name: 'Voyager / Golden Record', family: 'atlas', area: 'Space', formula: 'deep-space telemetry × record grooves × a message carried outward', paper: '#f9f4df', accent: '#5d431d', soft: '#e6d5a3', motif: 'voyager', detail: '& .tw-head{border-bottom:6px double var(--tw-accent)}& h1{font-family:Georgia,serif;letter-spacing:-.04em}' },
  { id: 'difference-engine', name: 'Difference Engine', family: 'timetable', area: 'Computing', formula: 'mechanical calculating engine × brass registers × ruled computation', paper: '#f6efdf', accent: '#61451f', soft: '#decdaa', motif: 'engine', detail: '& .tw-entry{border-inline:1px solid var(--tw-soft)}& .tw-when{border-inline-end:3px double var(--tw-accent)}' },
  { id: 'eniac-patchbay', name: 'ENIAC Patchbay', family: 'console', area: 'Computing', formula: 'early electronic computer × patch-panel cabinets × operator cards', paper: '#eff2ed', accent: '#3d4b36', soft: '#d1d9cb', motif: 'eniac', detail: '& .tw-head{border-radius:5px;box-shadow:inset 0 0 0 5px var(--tw-soft)}& .tw-section{border-top:5px solid var(--tw-accent)}' },
  { id: 'berry-sisters-hava-nagila', name: 'Berry Sisters / Hava Nagila', family: 'playbill', area: 'Music', formula: 'vocal duet × circle-dance geometry × an original concert program', paper: '#fff2e8', accent: '#7a2e48', soft: '#f0c4ba', motif: 'duet', detail: '& .tw-head{border-block:5px double var(--tw-accent)}& h1{font-style:italic}& .tw-entry h3{font-family:Georgia,serif}' },
  { id: 'jacquard-loom', name: 'Jacquard Loom', family: 'field', area: 'Craft', formula: 'woven selvedge × loom punch cards × patterns made from work', paper: '#f7efe5', accent: '#644133', soft: '#d7bea7', motif: 'loom', detail: '&{border-inline:14px double var(--tw-accent)}& h2{border-bottom:3px dotted var(--tw-accent)}' },
  { id: 'tide-pool-census', name: 'Tide Pool Census', family: 'dossier', area: 'Nature', formula: 'tidal specimen tray × shell spirals × coastal field labels', paper: '#edf5f1', accent: '#265955', soft: '#c2ddd6', motif: 'tide', detail: '& .tw-entry{border-radius:18px 4px 18px 4px}& .tw-head{border-bottom:4px double var(--tw-accent)}' },
  { id: 'mycelium-exchange', name: 'Mycelium Exchange', family: 'atlas', area: 'Nature', formula: 'fungal exchange network × branching paths × a forest field map', paper: '#f4f1e4', accent: '#56603c', soft: '#d9dfbe', motif: 'fungus', detail: '& .tw-entry{border-inline-start:3px dotted var(--tw-accent)}& .tw-section h2{font-family:Georgia,serif;font-style:italic}' },
  { id: 'bee-dance-fieldbook', name: 'Bee Dance Fieldbook', family: 'field', area: 'Nature', formula: 'waggle-dance route × honeycomb cells × apiarist annotations', paper: '#fff7df', accent: '#745009', soft: '#efda94', motif: 'bee', detail: '& .tw-side{border:2px dashed var(--tw-accent)}& .tw-head{border-bottom:9px double var(--tw-accent)}' },
  { id: 'glider-flight-card', name: 'Glider Flight Card', family: 'timetable', area: 'Flight', formula: 'silent glider × flight card × a line through rising air', paper: '#f0f5f8', accent: '#35576c', soft: '#cbdde7', motif: 'glider', detail: '& .tw-head{border-block:2px solid var(--tw-accent)}& .tw-when{font-family:Arial,sans-serif;font-weight:700}' },
  { id: 'pneumatic-post', name: 'Pneumatic Post', family: 'dossier', area: 'Communication', formula: 'pneumatic capsule × dispatch cards × a message in motion', paper: '#faf0e8', accent: '#8a4427', soft: '#efd2b8', motif: 'post', detail: '& .tw-entry{border-radius:24px;padding-inline:20px}& .tw-head{border:3px solid var(--tw-accent);border-radius:12px}' },
  { id: 'tea-ceremony', name: 'Tea Ceremony', family: 'playbill', area: 'Craft', formula: 'tea bowl × quiet ceremony menu × deliberate negative space', paper: '#f7f7ed', accent: '#485a3b', soft: '#dce2cd', motif: 'tea', detail: '&{padding-inline:64px}& .tw-head{border:0;border-bottom:1px solid var(--tw-accent)}& h1{font-weight:400}& .tw-entry{padding-block:15px}' },
  { id: 'glassblower-ledger', name: 'Glassblower Ledger', family: 'console', area: 'Craft', formula: 'hot-glass workshop × furnace panel × translucent maker marks', paper: '#eff7f6', accent: '#306467', soft: '#c5e2df', motif: 'glass', detail: '& .tw-head{border-radius:32px 4px 32px 4px}& .tw-entry{border-radius:16px;border-bottom:2px solid var(--tw-soft)}' },
  { id: 'apothecary-cabinet', name: 'Apothecary Cabinet', family: 'dossier', area: 'Archives', formula: 'specimen drawers × apothecary labels × botanical index cards', paper: '#f6f0e6', accent: '#5d492e', soft: '#e3d7bc', motif: 'cabinet', detail: '& .tw-entry{border:3px double var(--tw-accent)}& h2{font-family:Georgia,serif;text-transform:uppercase;letter-spacing:.12em}' },
  { id: 'coral-city', name: 'Coral City', family: 'atlas', area: 'Nature', formula: 'coral reef structure × civic street plan × accumulated growth', paper: '#fff0e8', accent: '#88473f', soft: '#f0c9b9', motif: 'coral', detail: '& .tw-entry{border-inline-start:5px solid var(--tw-soft);border-radius:0 15px 15px 0}& h1{font-family:Georgia,serif}' },
  { id: 'lunar-lander-checklist', name: 'Lunar Lander Checklist', family: 'console', area: 'Space', formula: 'landing module × flight checklist × compact instrument labels', paper: '#f2f3f0', accent: '#344957', soft: '#d4dce0', motif: 'lunar', detail: '& .tw-entry{border:1px solid var(--tw-accent);padding:12px}& .tw-head{border-inline-end:10px solid var(--tw-soft)}' },
  { id: 'migration-passport', name: 'Migration Passport', family: 'field', area: 'Nature', formula: 'migratory birds × field passport × routes across seasons', paper: '#eef4e8', accent: '#3c5b41', soft: '#cfddc0', motif: 'migration', detail: '& .tw-head{border:3px double var(--tw-accent);padding:22px}& .tw-side{border-radius:3px 28px 3px 3px}' },
  { id: 'cipher-bureau', name: 'Cipher Bureau', family: 'timetable', area: 'Communication', formula: 'cipher wheel × dispatch register × exact textual evidence', paper: '#f4f0dd', accent: '#4c4c38', soft: '#dcd9b6', motif: 'cipher', detail: '&{font-family:"Courier New",monospace}& h1{font-family:Georgia,serif}& .tw-entry{border-top:1px solid var(--tw-accent)}' },
  { id: 'kite-festival', name: 'Kite Festival', family: 'playbill', area: 'Play', formula: 'paper kite geometry × festival program × a generous open sky', paper: '#fff5e2', accent: '#9b392c', soft: '#efc18c', motif: 'kite', detail: '& .tw-head{border-bottom:8px solid var(--tw-soft);border-top:3px solid var(--tw-accent)}& h2{letter-spacing:.1em}' },
  { id: 'clockmakers-bench', name: 'Clockmaker’s Bench', family: 'console', area: 'Craft', formula: 'escapement diagram × watchmaker bench card × measured intervals', paper: '#f4eddf', accent: '#655130', soft: '#d9c8a1', motif: 'clock', detail: '& .tw-head{border:6px double var(--tw-accent);background:var(--tw-paper);color:var(--tw-accent)}& .tw-section{border-bottom:3px double var(--tw-soft)}' },
  { id: 'monsoon-observatory', name: 'Monsoon Observatory', family: 'atlas', area: 'Weather', formula: 'rain gauge × monsoon chart × weather-station notebook', paper: '#edf3f6', accent: '#365d7b', soft: '#c7d8e8', motif: 'monsoon', detail: '& .tw-entry{border-inline-start:4px double var(--tw-accent)}& .tw-head{border-bottom:3px dashed var(--tw-accent)}' },
  { id: 'submarine-watch', name: 'Submarine Watch', family: 'timetable', area: 'Transport', formula: 'submarine watch log × porthole details × quiet chronological duty', paper: '#edf4f1', accent: '#265456', soft: '#bdd5ce', motif: 'submarine', detail: '& .tw-head{border-radius:28px;border:4px solid var(--tw-accent)}& .tw-when{background:var(--tw-soft);padding:8px}' },
  { id: 'seed-vault', name: 'Seed Vault', family: 'field', area: 'Nature', formula: 'seed packets × preservation ledger × a future library of growth', paper: '#f5f1e2', accent: '#4b6242', soft: '#d7dfbb', motif: 'seed', detail: '& .tw-side{border:4px double var(--tw-accent)}& h2{border-top:1px solid var(--tw-accent);padding-top:7px}' },
  { id: 'pottery-kiln', name: 'Pottery Kiln', family: 'dossier', area: 'Craft', formula: 'kiln arch × ceramic test tiles × a maker’s process record', paper: '#fff0e3', accent: '#87452b', soft: '#eac3a0', motif: 'kiln', detail: '& .tw-head{border-radius:70px 70px 0 0;padding-top:30px}& .tw-entry{border-bottom:5px solid var(--tw-soft)}' },
  { id: 'letterpress-specimen', name: 'Letterpress Specimen', family: 'playbill', area: 'Print', formula: 'typecase drawers × letterpress broadside × typographic contrast', paper: '#fcf1df', accent: '#8c3026', soft: '#edc5a8', motif: 'letterpress', detail: '& h1{font-family:Georgia,serif;font-weight:900;text-transform:uppercase;letter-spacing:-.04em}& h2{border-bottom:5px double var(--tw-accent)}' },
  { id: 'paper-lantern-festival', name: 'Paper Lantern Festival', family: 'playbill', area: 'Play', formula: 'hanging lanterns × evening program × warm paper light', paper: '#fff1de', accent: '#93452c', soft: '#f0c99c', motif: 'lantern', detail: '& .tw-head{border:2px solid var(--tw-accent);border-radius:4px 4px 60px 60px}& .tw-entry{border-top:1px dotted var(--tw-accent)}' },
  { id: 'soap-bubble-laboratory', name: 'Soap Bubble Laboratory', family: 'atlas', area: 'Science', formula: 'soap-film boundaries × laboratory plate × the geometry of lightness', paper: '#f3eff8', accent: '#664e80', soft: '#ded2e9', motif: 'bubble', detail: '& .tw-head{border-radius:60px 12px 60px 12px;background:var(--tw-soft);padding:24px}& .tw-entry{border-radius:18px;padding:12px;border:1px solid var(--tw-soft)}' },
  { id: 'weather-balloon-notebook', name: 'Weather Balloon Notebook', family: 'field', area: 'Weather', formula: 'weather balloon × ascent notebook × observations on an open page', paper: '#eef6f8', accent: '#3b6270', soft: '#c9e1e6', motif: 'balloon', detail: '& .tw-head{border-bottom:3px double var(--tw-accent)}& .tw-side{border-inline-end:3px dashed var(--tw-accent)}' },
];

const FAMILY_CSS: Record<WorldFamily, string> = {
  dossier: `
& .tw-head{background:var(--tw-soft);padding:22px}
& .tw-columns{display:block}
& .tw-jobs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
& .tw-entry{background:var(--tw-paper);border:1px solid var(--tw-accent);padding:14px;margin:0}
& .tw-side{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 22px;border-top:2px solid var(--tw-accent);margin-top:20px;padding-top:4px}
& h2{font-family:Georgia,serif}
`,
  timetable: `
&{font-family:Arial,Helvetica,sans-serif}
& .tw-head{border-bottom:2px solid var(--tw-accent);padding:18px 0}
& h1{font-family:Georgia,serif}
& .tw-columns{display:block}
& .tw-job{display:grid;grid-template-columns:112px minmax(0,1fr);gap:16px;padding-block:13px}
& .tw-when{font-family:'Courier New',monospace;font-size:11px}
& .tw-job .tw-entry-body{border-inline-start:1px solid var(--tw-soft);padding-inline-start:16px}
& .tw-side{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 20px;border-top:2px solid var(--tw-accent);margin-top:16px}
& h2{font:700 12px 'Courier New',monospace;letter-spacing:.06em;text-transform:uppercase}
`,
  console: `
& .tw-head{background:var(--tw-accent);color:var(--tw-paper);padding:24px;border-bottom:7px solid var(--tw-soft)}
& .tw-head .tw-role,& .tw-head .tw-contact,& .tw-head .tw-kicker{color:inherit}
& h1{font-family:'Courier New',monospace;letter-spacing:-.05em}
& .tw-columns{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:24px}
& .tw-side{background:var(--tw-soft);padding:4px 16px 16px;border:1px solid var(--tw-accent)}
& h2{font:700 12px 'Courier New',monospace;text-transform:uppercase;letter-spacing:.08em;border-bottom:1px solid var(--tw-accent);padding-bottom:6px}
& .tw-entry{padding:10px;margin-bottom:10px;background:var(--tw-paper);border-bottom:1px solid var(--tw-soft)}
`,
  atlas: `
& .tw-head{padding-block:20px;border-top:1px solid var(--tw-accent)}
& .tw-motif{width:174px;height:140px}
& h1{font-family:Georgia,serif;font-weight:400;font-size:39px}
& .tw-columns{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:30px}
& .tw-side{padding-inline-start:18px;border-inline-start:1px solid var(--tw-accent)}
& .tw-job{padding-inline-start:17px;border-inline-start:2px solid var(--tw-accent);position:relative;margin-bottom:18px}
& .tw-job:before{content:'';position:absolute;width:8px;height:8px;border:2px solid var(--tw-accent);background:var(--tw-paper);border-radius:50%;inset-inline-start:-5px;top:3px}
& h2{font:italic 19px Georgia,serif}
`,
  playbill: `
&{font-family:Georgia,'Times New Roman',serif}
& .tw-head{display:flex;flex-direction:column;text-align:center;border-block:3px double var(--tw-accent);padding:16px 30px}
& .tw-motif{order:-1;width:120px;height:96px;margin:auto}
& h1{font:700 38px Georgia,serif;letter-spacing:-.03em}
& .tw-role{font-style:italic;font-size:16px}
& .tw-kicker{letter-spacing:.18em}
& .tw-lede{text-align:center;font-size:14px;max-width:58ch;margin-inline:auto}
& .tw-columns{display:block}
& h2{text-align:center;font-size:17px;letter-spacing:.06em;border-bottom:1px solid var(--tw-accent);padding-bottom:7px}
& .tw-entry{padding:10px 0;border-bottom:1px solid var(--tw-soft)}
& .tw-when{font-style:italic}
& .tw-side{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 28px;margin-top:16px}
`,
  field: `
& .tw-head{padding:20px 0;border-bottom:2px solid var(--tw-accent)}
& h1{font-family:Georgia,serif;font-style:italic;font-weight:400}
& .tw-columns{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:28px}
& .tw-main{grid-column:2;grid-row:1}
& .tw-side{grid-column:1;grid-row:1;background:var(--tw-soft);padding:8px 16px 16px}
& h2{font-family:Georgia,serif;border-bottom:1px solid var(--tw-accent);padding-bottom:5px}
& .tw-entry{border-bottom:1px dashed var(--tw-soft);padding-bottom:13px;margin-bottom:13px}
& .tw-side h2{font-size:16px}
`,
};

function paragraph(value: string | undefined, cls = ''): string {
  return value?.trim() ? `<p${cls ? ` class="${cls}"` : ''}>${esc(value)}</p>` : '';
}
function items(values: readonly string[] | undefined, inline = false): string {
  const clean = (values || []).filter((value) => value.trim());
  return clean.length ? `<ul${inline ? ' class="tw-inline-list"' : ''}>${clean.map((value) => `<li>${esc(value)}</li>`).join('')}</ul>` : '';
}
function section(title: string, body: string, cls = ''): string {
  return body ? `<section class="tw-section ${cls}"><h2>${esc(title)}</h2>${body}</section>` : '';
}
function contact(view: CVView): string {
  const values = [view.contact.email, view.contact.phone, view.contact.web, view.base]
    .filter((value): value is string => Boolean(value?.trim()));
  const links = view.contact.links.map((link) => [link.label, link.url].filter(Boolean).join(' — '));
  return [...values, ...links].map((value) => `<span>${esc(value)}</span>`).join('<span aria-hidden="true" class="tw-contact-sep"> · </span>');
}

function renderWorld(world: World, view: CVView): string {
  const highlight = view.highlight;
  const featured = highlight ? section('Selected project', `<article class="tw-entry">
    <h3>${esc(highlight.name)}</h3>${paragraph([highlight.role, highlight.since].filter(Boolean).join(' · '), 'tw-sub')}
    ${paragraph(highlight.what)}${items(highlight.features, true)}${items(highlight.duties, true)}
    ${paragraph(highlight.url, 'tw-url')}${paragraph(highlight.license)}${paragraph(highlight.install, 'tw-code')}
  </article>`) : '';
  const jobs = section('Experience', `<div class="tw-jobs">${view.jobs.map((job) => `<article class="tw-entry tw-job">
    ${paragraph(job.when, 'tw-when')}<div class="tw-entry-body"><h3>${esc(job.title)}</h3>
    ${paragraph([job.org, job.place].filter(Boolean).join(' · '), 'tw-sub')}${items(job.notes)}</div>
  </article>`).join('')}</div>`, 'tw-experience');
  const proof = section('Selected proof', view.proof.map((entry) => `<article class="tw-entry">
    <h3>${esc([entry.doc, entry.section].filter(Boolean).join(' · '))}</h3>${paragraph(entry.what)}
    ${paragraph([typeof entry.count === 'number' && Number.isFinite(entry.count) ? `${entry.count} merged pull requests` : '', entry.extra].filter(Boolean).join(' · '))}
  </article>`).join(''));
  const education = section('Education', (view.education || []).map((entry) => `<article class="tw-entry">
    <h3>${esc(entry.school)}</h3>${paragraph(entry.when, 'tw-when')}${paragraph(entry.what)}
  </article>`).join(''));
  const skills = section('Skills', paragraph(view.stack.primary, 'tw-primary') + view.stack.groups.map((group) =>
    `<div class="tw-skill-group">${group.label ? `<h3>${esc(group.label)}</h3>` : ''}${items(group.items, true)}</div>`).join(''));
  const languages = section('Languages', view.languages.length ? `<ul>${view.languages.map(([name, level]) => `<li>${esc(name)}${level ? ` — ${esc(level)}` : ''}</li>`).join('')}</ul>` : '');
  const availability = view.hybrid?.length ? paragraph(view.hybrid.join(' · '), 'tw-hybrid') : '';
  const career = paragraph([view.span, typeof view.years === 'number' && Number.isFinite(view.years) ? `${view.years} years` : ''].filter(Boolean).join(' · '), 'tw-career');
  const body = `<div class="tw-document" data-world-family="${world.family}">
    <header class="tw-head"><div class="tw-identity"><p class="tw-kicker">${esc(world.name)}</p><h1>${esc(view.name)}</h1>
      ${paragraph(view.role, 'tw-role')}<div class="tw-contact">${contact(view)}</div>${availability}${career}
    </div><svg class="tw-motif" viewBox="0 0 152 128" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${MOTIFS[world.motif]}</svg></header>
    ${paragraph(view.summary, 'tw-lede')}
    <div class="tw-columns"><main class="tw-main">${featured}${view.jobs.length ? jobs : ''}${proof}</main><aside class="tw-side">${education}${skills}${languages}</aside></div>
  </div>`;
  const css = `
#${world.id}{--tw-paper:${world.paper};--tw-accent:${world.accent};--tw-soft:${world.soft};height:auto;min-height:1123px;overflow:visible;background:var(--tw-paper);color:#20272c;padding:38px 44px;font:13px/1.48 Arial,Helvetica,sans-serif;overflow-wrap:anywhere;hyphens:auto}
#${world.id} .tw-document,#${world.id} .tw-head,#${world.id} .tw-identity,#${world.id} .tw-columns,#${world.id} .tw-main,#${world.id} .tw-side,#${world.id} .tw-entry,#${world.id} .tw-entry-body{min-width:0}
#${world.id} .tw-head{display:flex;align-items:center;justify-content:space-between;gap:24px;color:var(--tw-accent)}
#${world.id} .tw-identity{flex:1}
#${world.id} .tw-motif{flex:none;width:145px;height:122px;max-width:25%}
#${world.id} .tw-kicker{font:700 10px/1.5 'Courier New',monospace;letter-spacing:.08em;text-transform:uppercase;margin-bottom:9px}
#${world.id} h1{font-size:34px;line-height:1.08;margin-bottom:12px;overflow-wrap:anywhere}
#${world.id} .tw-role{font-size:15px;line-height:1.3;font-weight:700;margin-bottom:10px}
#${world.id} .tw-contact{font-size:11px;line-height:1.6}
#${world.id} .tw-hybrid,#${world.id} .tw-career{font-size:11px;margin-top:5px}
#${world.id} .tw-lede{font-size:14px;line-height:1.55;margin:23px 0;padding-bottom:18px;border-bottom:1px solid var(--tw-soft)}
#${world.id} .tw-section{margin-top:22px}
#${world.id} .tw-section:first-child{margin-top:0}
#${world.id} h2{font-size:17px;line-height:1.25;color:var(--tw-accent);margin-bottom:12px;break-after:avoid}
#${world.id} h3{font-size:13px;line-height:1.4;margin-bottom:4px;break-after:avoid}
#${world.id} p{margin-bottom:7px}
#${world.id} .tw-entry{margin-bottom:15px}
#${world.id} .tw-sub{font-weight:600;font-size:12px}
#${world.id} .tw-when{font-size:11px;color:var(--tw-accent);font-weight:600}
#${world.id} ul{padding-inline-start:16px;margin:6px 0 10px}
#${world.id} li{padding-inline-start:1px;margin-bottom:4px}
#${world.id} .tw-inline-list{list-style:none;padding:0;margin:8px 0;line-height:1.6}
#${world.id} .tw-inline-list li{display:inline;padding:0;margin:0}
#${world.id} .tw-inline-list li:not(:last-child):after{content:" · ";color:var(--tw-accent);font-weight:700}
#${world.id} .tw-code,#${world.id} .tw-url{font:11px/1.5 'Courier New',monospace;overflow-wrap:anywhere}
#${world.id} .tw-skill-group{margin-bottom:12px}
#${world.id} .tw-primary{font-weight:700}
${FAMILY_CSS[world.family].replaceAll('&', `#${world.id}`)}
${world.detail.replaceAll('&', `#${world.id}`)}
/* New collection only: real text may flow past a single A4 sheet. Print uses
 * one semantic column so a long grid item cannot create clipped page fragments. */
@media print{
 @page{size:A4;margin:12mm}
 #${world.id}{width:auto!important;min-height:0;height:auto;overflow:visible;padding:0!important;border:0;box-shadow:none;background:#fff;color:#20272c;font-size:10pt;zoom:1!important}
 #${world.id} .tw-columns,#${world.id} .tw-jobs,#${world.id} .tw-side{display:block!important}
 #${world.id} .tw-main,#${world.id} .tw-side{border:0;background:transparent;padding:0}
 #${world.id} .tw-head{break-inside:avoid;background:transparent;color:var(--tw-accent)}
 #${world.id} .tw-entry{break-inside:auto}
 #${world.id} .tw-job{display:block}
 #${world.id} .tw-entry-body{border:0;padding:0}
 #${world.id} .tw-section{break-inside:auto}
 #${world.id} h2,#${world.id} h3,#${world.id} .tw-when{break-after:avoid}
 #${world.id} li,#${world.id} p{orphans:2;widows:2}
 #${world.id} .tw-motif{width:100px;height:86px}
}
`;
  return wrapFragment({ id: world.id, name: world.name, formula: world.formula, view, css, body });
}

export const THIRTY_WORLDS_TEMPLATES: Template[] = WORLD_DEFINITIONS.map((world) => ({
  id: world.id,
  name: world.name,
  formula: world.formula,
  kind: 'static',
  area: `Creative · ${world.area}`,
  vol: 5,
  personal: false,
  fonts: ['Arial', 'Georgia', 'Courier New'],
  slots: standardSlots(),
  render(view: CVView): string { return renderWorld(world, view); },
}));
