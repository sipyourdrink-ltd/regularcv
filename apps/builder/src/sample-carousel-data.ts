export interface SampleCarouselItem {
  id: string;
  name: string;
  group: "Static" | "Vol. 3" | "Vol. 4";
  thumb: string;
  alt: string;
}

/**
 * Curated 12-layout showcase across static set 1, static set 2, vol. 3, and vol. 4.
 * Every thumbnail is pre-rendered from SAMPLE_SYNTHETIC_CV (Priya Nair) into
 * apps/builder/public/samples/ via `npm run generate:thumbs`.
 */
export const SAMPLE_CAROUSEL_ITEMS: readonly SampleCarouselItem[] = [
  {
    id: "suprematism",
    name: "Suprematism",
    group: "Static",
    thumb: "/samples/suprematism.webp",
    alt: "Sample CV for Priya Nair rendered in the Suprematism geometric poster layout",
  },
  {
    id: "vol3-d02-acid-line",
    name: "Acid Line",
    group: "Vol. 3",
    thumb: "/samples/vol3-d02-acid-line.webp",
    alt: "Sample CV for Priya Nair rendered in the Acid Line synthesizer layout",
  },
  {
    id: "metro-map",
    name: "Metro Map",
    group: "Static",
    thumb: "/samples/metro-map.webp",
    alt: "Sample CV for Priya Nair rendered in the Metro Map transit diagram layout",
  },
  {
    id: "vol4-d20-ransom-note",
    name: "Ransom Note",
    group: "Vol. 4",
    thumb: "/samples/vol4-d20-ransom-note.webp",
    alt: "Sample CV for Priya Nair rendered in the Ransom Note collage poster layout",
  },
  {
    id: "uranographia",
    name: "Uranographia",
    group: "Static",
    thumb: "/samples/uranographia.webp",
    alt: "Sample CV for Priya Nair rendered in the Uranographia star-chart layout",
  },
  {
    id: "vol3-d05-cr717-receipt",
    name: "CR-717 Live Print",
    group: "Vol. 3",
    thumb: "/samples/vol3-d05-cr717-receipt.webp",
    alt: "Sample CV for Priya Nair rendered in the CR-717 Live Print receipt layout",
  },
  {
    id: "bayeux-embroidery",
    name: "Bayeux Embroidery",
    group: "Static",
    thumb: "/samples/bayeux-embroidery.webp",
    alt: "Sample CV for Priya Nair rendered in the Bayeux Embroidery tapestry layout",
  },
  {
    id: "vol4-d16-red-string",
    name: "Red String",
    group: "Vol. 4",
    thumb: "/samples/vol4-d16-red-string.webp",
    alt: "Sample CV for Priya Nair rendered in the Red String evidence board layout",
  },
  {
    id: "vol3-d09-physarum",
    name: "Physarum",
    group: "Vol. 3",
    thumb: "/samples/vol3-d09-physarum.webp",
    alt: "Sample CV for Priya Nair rendered in the Physarum petri-dish layout",
  },
  {
    id: "vol4-d25-page-100",
    name: "Page 100",
    group: "Vol. 4",
    thumb: "/samples/vol4-d25-page-100.webp",
    alt: "Sample CV for Priya Nair rendered in the Page 100 teletext screen layout",
  },
  {
    id: "kintsugi",
    name: "Kintsugi",
    group: "Static",
    thumb: "/samples/kintsugi.webp",
    alt: "Sample CV for Priya Nair rendered in the Kintsugi ceramic repair layout",
  },
  {
    id: "plain",
    name: "Plain CV",
    group: "Static",
    thumb: "/samples/plain.webp",
    alt: "Sample CV for Priya Nair rendered in the Plain CV clean document layout",
  },
];
