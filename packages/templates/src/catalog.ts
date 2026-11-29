import type { SlotSpec, TemplateMeta } from "@regularcv/schema";
export { VOL4_TEMPLATE_META, type Vol4MetaEntry } from "./generated/vol4-catalog.generated.js";

/**
 * Shared common slot specs for vol.3 animated templates (used by fit() in both client and Worker).
 * Note: This file exports METADATA ONLY — zero template HTML or render functions live here,
 * so apps/builder static assets can safely display the gallery without shipping export renderers.
 */
const COMMON_ANIMATED_SLOTS: SlotSpec[] = [
  { id: "name", source: "name", maxChars: 42 },
  { id: "role", source: "role", maxChars: 68 },
  { id: "summary", source: "summary", maxChars: 210, maxLines: 3, person: "first" },
  { id: "jobTitle", source: "jobs[*].title", maxChars: 64 },
  { id: "jobOrg", source: "jobs[*].org", maxChars: 48 },
  { id: "jobNotes", source: "jobs[*].notes", maxChars: 160 },
  { id: "highlightWhat", source: "highlight.what", maxChars: 120 },
  { id: "proofWhat", source: "proof[*].what", maxChars: 120 },
];

export interface Vol3MetaEntry extends TemplateMeta {
  vol3Id: string;
  personalReason?: string;
}

export const VOL3_TEMPLATE_META: Vol3MetaEntry[] = [
  {
    id: "vol3-d01-castle-3d",
    vol3Id: "d1",
    name: "Castle 3D",
    formula: "1992 raycaster × castle crawl × shareware order form",
    kind: "animated",
    fonts: ["Press Start 2P", "Silkscreen", "Bungee", "Courier Prime"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d02-acid-line",
    vol3Id: "d2",
    name: "Acid Line",
    formula: "acid bassline × variable-legibility type × the filter as the act of reading",
    kind: "animated",
    fonts: ["Space Grotesk", "Space Mono", "Barlow Condensed"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d03-suitcase",
    vol3Id: "d3",
    name: "The Suitcase (Чемодан)",
    formula: "émigré suitcase × deadpan short prose × objects as jobs",
    kind: "animated",
    personal: false,
    fonts: ["Ruslan Display", "Special Elite", "Reenie Beanie"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d04-sixty-minutes",
    vol3Id: "d4",
    name: "Sixty Minutes",
    formula: "1989 rotoscoped platformer × deterministic replay ghost × an interview hour",
    kind: "animated",
    fonts: ["Cinzel Decorative", "Crimson Pro", "Space Mono"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d05-cr717-receipt",
    vol3Id: "d5",
    name: "CR-717 Live Print",
    formula: "drum machine × thermal receipt printer × UK garage 2-step",
    kind: "animated",
    fonts: ["Space Mono", "Bungee", "Space Grotesk", "Share Tech Mono", "Silkscreen", "Libre Barcode 39"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d06-amber",
    vol3Id: "d6",
    name: "Amber (Succinite)",
    formula: "amber × fossil inclusions × the record that cannot be edited",
    kind: "animated",
    fonts: ["Fraunces", "Manrope", "Space Mono"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d07-realms-of-replay",
    vol3Id: "d7",
    name: "Realms of Replay",
    formula: "90s turn-based fantasy strategy × the career as a campaign",
    kind: "animated",
    fonts: ["MedievalSharp", "Vollkorn", "Space Mono"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d08-governance-flyer",
    vol3Id: "d8",
    name: "Governance Flyer",
    formula: "1992 photocopied rave flyer × house-organ chord pads × the line-up as a CV",
    kind: "animated",
    fonts: ["Anton", "Bungee Shade", "Permanent Marker", "Courier Prime", "Barlow Condensed", "Special Elite", "Reenie Beanie"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d09-physarum",
    vol3Id: "d9",
    name: "Physarum",
    formula: "slime mould simulation × career network in a petri dish",
    kind: "animated",
    fonts: ["Space Grotesk", "Space Mono", "Fraunces"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d10-haunted-house",
    vol3Id: "d10",
    name: "The House of Unreplayed Runs",
    formula: "point-and-click haunted-house quest × 1798 magic-lantern phantasmagoria",
    kind: "animated",
    personal: false,
    fonts: ["Metamorphous", "Vollkorn", "Press Start 2P", "Courier Prime"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d11-karaoke-replay",
    vol3Id: "d11",
    name: "Replay (Karaoke Laserdisc)",
    formula: "1990s karaoke laserdisc × M1 organ pads × CV as lyrics",
    kind: "animated",
    personal: false,
    fonts: ["M PLUS Rounded 1c", "Bungee", "Space Mono", "VT323"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d12-darkroom",
    vol3Id: "d12",
    name: "Darkroom",
    formula: "photographic print developing under safelight × fixed for good",
    kind: "animated",
    fonts: ["Space Mono", "Courier Prime", "Patrick Hand", "Oswald"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d13-last-merge",
    vol3Id: "d13",
    name: "The Last Merge",
    formula: "side-scrolling beat-'em-up × three eras of one career",
    kind: "animated",
    personal: false,
    fonts: ["Bungee", "Press Start 2P", "Oswald", "Space Mono"],
    slots: COMMON_ANIMATED_SLOTS,
  },
  {
    id: "vol3-d14-tape-vhs",
    vol3Id: "d14",
    name: "Tape 0x0000",
    formula: "lo-fi VHS × bitcrushed synth loop × a record that repairs itself",
    kind: "animated",
    fonts: ["Oswald", "VT323", "Rubik Glitch", "Permanent Marker"],
    slots: COMMON_ANIMATED_SLOTS,
  },
];
