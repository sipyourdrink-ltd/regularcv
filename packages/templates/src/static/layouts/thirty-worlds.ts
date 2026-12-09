/** Thirty independent kinetic artifacts. Data fragments are shared; compositions are not. */
import type { CVView, Template } from '../types.js';
import { standardSlots, wrapFragment } from '../helpers.js';
import { label, worldParts, type KineticWorld, type WorldParts } from './worlds-core.js';
import { WORLDS_A } from './worlds-a.js';
import { WORLDS_B } from './worlds-b.js';
import { WORLDS_C } from './worlds-c.js';

export const WORLD_DEFINITIONS: readonly KineticWorld[] = [...WORLDS_A, ...WORLDS_B, ...WORLDS_C];

function printDocument(p: WorldParts): string {
  return `<div class="world-print">${p.identity}${p.summary}${label('Selected project', p.project)}${label('Experience', p.jobs.join(''))}${label('Selected proof', p.proof)}${label('Education', p.education)}${label('Skills', p.skills)}${label('Languages', p.languages)}</div>`;
}

function controller(id: string): string {
  // No CV data enters executable source. Every scene is isolated to its root.
  return `(function(){
    var root=document.getElementById('${id}');
    if(!root || root.dataset.worldReady) return;
    root.dataset.worldReady='true'; root.dataset.worldState='0';
    var reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    var paused=reduced.matches, printing=false, hidden=document.hidden;
    var pause=root.querySelector('[data-world-pause]');
    var status=root.querySelector('.world-announcement');
    function sync(){
      root.dataset.worldPaused=String(paused || printing || hidden);
      pause.textContent=paused?'Play motion':'Pause motion';
      pause.setAttribute('aria-pressed',String(paused));
    }
    pause.addEventListener('click',function(){paused=!paused; sync();});
    root.querySelectorAll('[data-world-action]').forEach(function(button){
      var initial=button.textContent;
      button.addEventListener('click',function(){
        var state=(Number(root.dataset.worldState || '0')+1)%3;
        root.dataset.worldState=String(state);
        root.style.setProperty('--world-step',String(state));
        var labels=(button.dataset.labels || '').split('|');
        var next=labels[(state+2)%3] || initial;
        button.textContent=next;
        status.textContent=next;
      });
    });
    document.addEventListener('visibilitychange',function(){hidden=document.hidden;sync();});
    if(reduced.addEventListener) reduced.addEventListener('change',function(){paused=reduced.matches;sync();});
    window.addEventListener('beforeprint',function(){printing=true;sync();});
    window.addEventListener('afterprint',function(){printing=false;sync();});
    sync();
  })();`;
}

function renderWorld(world: KineticWorld, view: CVView): string {
  const parts=worldParts(view);
  const body=`<div class="world-screen"><nav class="world-motion-controls" aria-label="Scene motion"><button type="button" data-world-pause aria-pressed="false">Pause motion</button><span class="world-announcement" aria-live="polite"></span></nav>${world.render(parts,view)}</div>${printDocument(parts)}`;
  const base=`
&{height:auto;min-height:1123px;overflow:visible;font:13px/1.4 Arial,Helvetica,sans-serif;overflow-wrap:anywhere;--world-step:0}
& .world-screen{position:relative;isolation:isolate}
& h1{font-size:40px;line-height:1.02;letter-spacing:-.045em;overflow-wrap:anywhere}
& h2{font-size:13px;line-height:1.25;text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px}
& h3{font-size:14px;line-height:1.25;margin-bottom:3px}
& p{margin-bottom:5px}
& .world-role{font-size:16px;font-weight:bold;margin-top:7px}
& .world-contact,& .world-career{font:10px/1.5 'Courier New',monospace;margin-top:7px}
& .world-summary{font-size:13px;line-height:1.5}
& .world-job,& .world-project,& .world-proof,& .world-education{position:relative;min-width:0;margin-bottom:11px}
& .world-job-index{font:700 10px/1 'Courier New',monospace;margin-bottom:5px}
& .world-when,& .world-meta{font-size:10px;line-height:1.45}
& .world-when{font-weight:bold}
& ul{padding-inline-start:15px;margin:5px 0}
& li{margin-bottom:3px}
& .world-chips{list-style:none;padding:0}
& .world-chips li{display:inline}
& .world-chips li:not(:last-child):after{content:' / ';opacity:.65}
& .world-skills{margin-bottom:9px}
& .world-code,& .world-url{font:10px/1.4 'Courier New',monospace;overflow-wrap:anywhere}
& .world-section{min-width:0}
& .world-section + .world-section{margin-top:14px}
& button{font:700 10px/1.3 'Courier New',monospace;color:inherit;background:transparent;border:1px solid currentColor;padding:9px 13px;cursor:pointer;letter-spacing:.05em}
& button:focus-visible{outline:3px solid currentColor;outline-offset:4px}
& .world-action{position:relative;z-index:3}
& .world-motion-controls{position:sticky;top:6px;z-index:100;display:flex;justify-content:flex-end;align-items:center;margin:0 0 9px;padding:0;gap:12px;pointer-events:none}
& .world-motion-controls button{pointer-events:auto}
& .world-motion-controls button{font-size:10px;padding:7px 10px;background:#fff7df;color:#17222b;border:2px solid #17222b;box-shadow:0 0 0 1px #fff7df}
& .world-announcement{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
& .world-print{display:none}
`;
  const motion=`
& .world-education .world-when{color:inherit;opacity:1}
&[data-world-paused="true"] *,&[data-world-paused="true"] *:before,&[data-world-paused="true"] *:after{animation-play-state:paused!important}
@media(prefers-reduced-motion:reduce){
 &:not([data-world-paused="false"]) *,&:not([data-world-paused="false"]) *:before,&:not([data-world-paused="false"]) *:after{animation:none!important;transition:none!important}
}
@media print{
 @page{size:A4;margin:12mm}
 &{width:auto!important;height:auto!important;min-height:0!important;overflow:visible!important;background:white!important;color:#171717!important;padding:0!important;border:0!important;box-shadow:none!important;zoom:1!important;font:10pt/1.4 Arial,sans-serif!important}
 & .world-screen{display:none!important}
 & .world-print{display:block!important}
 & .world-print *{animation:none!important;transform:none!important;text-shadow:none!important;box-shadow:none!important;filter:none!important;color:#171717!important;background:transparent!important;border-color:#555!important;position:static!important;overflow:visible!important;max-height:none!important;letter-spacing:normal!important;word-spacing:normal!important;text-transform:none!important;hyphens:none!important}
 & .world-print h1{font:700 25pt/1.1 Arial,sans-serif!important;letter-spacing:-.03em!important}
 & .world-print h2{font:700 12pt/1.3 Arial,sans-serif!important;border-bottom:1px solid #555;padding-bottom:3px;margin:13px 0 7px!important;break-after:avoid}
 & .world-print h3{font:700 10pt/1.3 Arial,sans-serif!important;break-after:avoid}
 & .world-print .world-identity{break-inside:avoid;margin-bottom:13px}
 & .world-print .world-contact{display:flex!important;flex-direction:column;gap:1px;font:9pt/1.35 Arial,sans-serif!important}
 & .world-print .world-contact span[aria-hidden="true"]{display:none!important}
 & .world-print .world-job,& .world-print .world-project{display:block!important;width:auto!important;height:auto!important;min-height:0!important;padding:0!important;margin:0 0 11px!important;border:0!important;clip-path:none!important;break-inside:auto}
 & .world-print .world-job-index{display:none!important}
 & .world-print li,& .world-print p{orphans:2;widows:2}
}
`;
  return wrapFragment({id:world.id,name:world.name,formula:world.formula,view,body,css:(base+world.css+motion).replaceAll('&',`#${world.id}`),script:controller(world.id)});
}

export const THIRTY_WORLDS_TEMPLATES: Template[] = WORLD_DEFINITIONS.map(world=>({
  id:world.id,name:world.name,formula:world.formula,kind:'animated',area:`Creative · ${world.area}`,vol:5,personal:false,
  fonts:['Arial','Georgia','Courier New'],slots:standardSlots(),render(view:CVView):string{return renderWorld(world,view);},
}));
