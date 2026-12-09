import type { Template } from "./types.js";
import { THIRTY_WORLDS_TEMPLATES } from "./layouts/thirty-worlds.js";
export { THIRTY_WORLDS_TEMPLATES, WORLD_DEFINITIONS } from "./layouts/thirty-worlds.js";
import { plainTemplate } from "./layouts/plain.js";
import { suprematismTemplate } from "./layouts/suprematism.js";
import { magritteTemplate } from "./layouts/magritte.js";
import { kintsugiTemplate } from "./layouts/kintsugi.js";
import { fmRundownTemplate } from "./layouts/fm-rundown.js";
import { auditChainTemplate } from "./layouts/audit-chain.js";
import { metroMapTemplate } from "./layouts/metro-map.js";
import { strataTemplate } from "./layouts/strata.js";
import { winterOverTemplate } from "./layouts/winter-over.js";
import { racingFormTemplate } from "./layouts/racing-form.js";
import { octopusPlateTemplate } from "./layouts/octopus-plate.js";
import { scoreOpusTemplate } from "./layouts/score-opus.js";
import { packageInsertTemplate } from "./layouts/package-insert.js";
import { tractateTemplate } from "./layouts/tractate.js";
import { replayJournalLpTemplate } from "./layouts/replay-journal-lp.js";
import { assemblyDrawingTemplate } from "./layouts/assembly-drawing.js";
import { uranographiaTemplate } from "./layouts/uranographia.js";
import { cuneiformTabletTemplate } from "./layouts/cuneiform-tablet.js";
import { operaGameTemplate } from "./layouts/opera-game.js";
import { fenestraRosaTemplate } from "./layouts/fenestra-rosa.js";
import { bayeuxEmbroideryTemplate } from "./layouts/bayeux-embroidery.js";
import { scatteringAmplitudeTemplate } from "./layouts/scattering-amplitude.js";
import { genomeBrowserTemplate } from "./layouts/genome-browser.js";
import { magnumOpusTemplate } from "./layouts/magnum-opus.js";
import { careerCrissCrossTemplate } from "./layouts/career-criss-cross.js";
import { holidayPooTemplate } from "./layouts/holiday-poo.js";
import { boleroMarchTemplate } from "./layouts/bolero-march.js";
import { desktop128kTemplate } from "./layouts/desktop-128k.js";
import { metamorphosisTemplate } from "./layouts/metamorphosis.js";
import { howToHireTemplate } from "./layouts/how-to-hire.js";

export type { CVView, SlotSpec, Template } from "./types.js";
export { fit } from "./types.js";
export { plainTemplate } from "./layouts/plain.js";

export const EDITORIAL_POSTER_TEMPLATES: Template[] = [
  suprematismTemplate,
  magritteTemplate,
  kintsugiTemplate,
  fmRundownTemplate,
  auditChainTemplate,
  metroMapTemplate,
  strataTemplate,
  winterOverTemplate,
  racingFormTemplate,
  octopusPlateTemplate,
  scoreOpusTemplate,
  packageInsertTemplate,
];

export const ARCHIVAL_PLATE_TEMPLATES: Template[] = [
  tractateTemplate,
  replayJournalLpTemplate,
  assemblyDrawingTemplate,
  uranographiaTemplate,
  cuneiformTabletTemplate,
  operaGameTemplate,
  fenestraRosaTemplate,
  bayeuxEmbroideryTemplate,
  scatteringAmplitudeTemplate,
  genomeBrowserTemplate,
  magnumOpusTemplate,
  careerCrissCrossTemplate,
];

export const ILLUSTRATED_PARODY_TEMPLATES: Template[] = [
  holidayPooTemplate,
  boleroMarchTemplate,
  desktop128kTemplate,
  metamorphosisTemplate,
  howToHireTemplate,
];

export const STATIC_TEMPLATES: Template[] = [
  plainTemplate,
  ...EDITORIAL_POSTER_TEMPLATES,
  ...ARCHIVAL_PLATE_TEMPLATES,
  ...ILLUSTRATED_PARODY_TEMPLATES,
  ...THIRTY_WORLDS_TEMPLATES,
];

export function getStaticTemplate(id: string): Template | undefined {
  return STATIC_TEMPLATES.find((t) => t.id === id);
}
