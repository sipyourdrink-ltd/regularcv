import type { Template } from '../types.ts';
import { tractateTemplate } from './01-tractate.ts';
import { replayJournalLpTemplate } from './02-replay-journal-lp.ts';
import { assemblyDrawingTemplate } from './03-assembly-drawing.ts';
import { uranographiaTemplate } from './04-uranographia.ts';
import { cuneiformTabletTemplate } from './05-cuneiform-tablet.ts';
import { operaGameTemplate } from './06-opera-game.ts';
import { fenestraRosaTemplate } from './07-fenestra-rosa.ts';
import { bayeuxEmbroideryTemplate } from './08-bayeux-embroidery.ts';
import { scatteringAmplitudeTemplate } from './09-scattering-amplitude.ts';
import { genomeBrowserTemplate } from './10-genome-browser.ts';
import { magnumOpusTemplate } from './11-magnum-opus.ts';
import { careerCrissCrossTemplate } from './12-career-criss-cross.ts';

export const SET2_TEMPLATES: Template[] = [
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
