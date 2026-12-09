import { type KineticWorld, type WorldParts, label, action, repeat } from './worlds-core.js';

const svg = (body: string, cls: string, box = '0 0 720 240') => `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;
const auxiliary = (p: WorldParts, a = 'Education', b = 'Languages') => label(a, p.education) + label(b, p.languages);

const cat: KineticWorld = {
  id: 'cat-library', name: 'Cat Library', area: 'Nature',
  formula: 'midnight lending library × a cat who owns the desk × unruly book jackets',
  css: `
&{background:#f4d749;color:#17142b;font:12px/1.38 Georgia,serif;padding:26px;border:13px solid #17142b}
& .cat-sign{display:flex;justify-content:space-between;font:900 12px/1.2 'Courier New',monospace;letter-spacing:3px;border-block:3px solid;padding:8px 0}
& .cat-desk{display:grid;grid-template-columns:44% 56%;align-items:end;position:relative;border-bottom:14px solid #17142b;margin-top:12px;min-height:295px}
& .cat-desk .world-identity{background:#f8f0d1;box-shadow:8px 8px 0 #d54c3a;border:3px solid #17142b;transform:rotate(2deg);padding:20px;margin:8px 9px 22px -18px;position:relative;z-index:2}
& .cat-desk h1{font:900 48px/.96 Georgia,serif;letter-spacing:-2px;margin-bottom:12px}
& .cat-desk .world-role{font:700 14px 'Courier New',monospace;border-block:2px solid;padding:8px 0}
& .cat-desk .world-contact,& .world-career{font:10px/1.4 'Courier New',monospace;margin-top:7px}
& .cat-portrait{width:100%;align-self:end;overflow:visible}
& .cat-tail{transform-origin:46px 251px;animation:rc-cat-tail 3.8s ease-in-out infinite alternate}
& .cat-pupil{animation:rc-cat-eye 7s ease-in-out infinite;transition:transform .65s}
& .cat-paw{transform-origin:210px 260px;transition:transform .6s}
&[data-world-state='1'] .cat-paw{transform:rotate(-25deg) translateY(-18px)}
&[data-world-state='1'] .cat-pupil{transform:translateX(10px)}
&[data-world-state='2'] .cat-paw{transform:rotate(16deg)}
&[data-world-state='2'] .cat-pupil{transform:translateX(-10px)}
& .cat-summary{background:#17142b;color:#f4d749;padding:15px 18px;font:700 13px/1.4 'Courier New',monospace;display:grid;grid-template-columns:1fr auto;gap:14px;align-items:center}
& .world-action{background:#ed6049;color:#17142b;border:2px solid #f4d749;padding:12px;font:bold 11px 'Courier New',monospace;box-shadow:3px 3px 0 #f4d749;cursor:pointer}
& .cat-shelves{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 16px;margin:22px 0;align-items:start}
& .cat-shelves>div{border-bottom:10px solid #17142b;padding:0 0 7px 12px;position:relative}
& .cat-shelves>div:before{content:'RETURNED / READ / REPEAT';position:absolute;bottom:-15px;right:0;font:7px monospace;letter-spacing:2px;background:#f4d749}
& .world-job{border:2px solid #17142b;border-inline-start:16px solid #17142b;background:#e96851;padding:15px;box-shadow:4px 0 0 #17142b;transform:rotate(-1deg)}
& .cat-shelves>div:nth-child(4n+2) .world-job{background:#a9c2dc;transform:rotate(2deg)}
& .cat-shelves>div:nth-child(4n+3) .world-job{background:#f9efd3;transform:rotate(-3deg)}
& .cat-shelves>div:nth-child(4n) .world-job{background:#a3bd8a;transform:rotate(1deg)}
& .world-job-index{font:900 28px/1 'Courier New',monospace;float:right;margin-left:8px;opacity:.7}
& .world-when{font:700 10px 'Courier New',monospace;margin-bottom:4px}
& .world-job h3{font:bold 18px/1.08 Georgia,serif;margin-bottom:5px}
& .cat-loans{background:#f9efd3;border:3px solid #17142b;padding:18px;display:grid;grid-template-columns:1.2fr 1fr;gap:22px}
& h2{font:900 13px 'Courier New',monospace;text-transform:uppercase;letter-spacing:2px;border-bottom:2px solid;padding-bottom:5px;margin:12px 0 8px}
& .cat-loans>.world-section:first-child h2{margin-top:0}
& .cat-stamp{font:900 21px 'Courier New',monospace;color:#c9362e;border:4px double;transform:rotate(-7deg);width:max-content;padding:3px 12px;margin:16px auto 0;letter-spacing:3px}
& .world-chips li{display:inline-block;border:1px solid;padding:2px 5px;margin:2px;background:#f4d749}
@keyframes rc-cat-tail{from{transform:rotate(-9deg)}to{transform:rotate(13deg)}}
@keyframes rc-cat-eye{0%,35%,100%{transform:translateX(0)}45%,70%{transform:translateX(5px)}}`,
  render: p => `<div class="cat-sign"><span>THE NIGHT LIBRARY</span><span>HUMANS MAY APPLY</span></div><div class="cat-desk">${svg(`<path class="cat-tail" d="M70 270C-15 268-2 158 29 166C60 172 7 230 77 237" fill="none" stroke="#17142b" stroke-width="23" stroke-linecap="round"/><path d="M65 290Q57 206 83 167L57 48 131 84Q163 63 201 81L258 25 251 163Q291 213 276 290Z" fill="#17142b"/><path d="m77 65 18 77 24-48m94 0 31-48-6 83" fill="#e96851"/><path d="M104 139Q127 121 151 141Q127 161 104 139M184 140Q211 118 235 139Q209 162 184 140" fill="#f4d749"/><g class="cat-pupil" fill="#17142b"><ellipse cx="128" cy="140" rx="4" ry="13"/><ellipse cx="210" cy="140" rx="4" ry="13"/></g><path d="m160 165 12 10 12-10m-12 10v16m-10-1q10 12 20 0" stroke="#f4d749" fill="none" stroke-width="3"/><path d="m129 177-84-17m84 28-88 5m159-16 88-21m-88 32 90 8" stroke="#17142b" stroke-width="3"/><path class="cat-paw" d="M207 231q-8 28-42 38-15 18 16 26h64q20-20 4-51" fill="#17142b" stroke="#f4d749" stroke-width="3"/><path d="M84 275h70v20H84" fill="#e96851"/>`,'cat-portrait','0 0 320 300')}${p.identity}</div><div class="cat-summary">${p.summary}${action('MOVE THE CAT', ['STAMP THE BOOK', 'WAKE THE LIBRARIAN', 'MOVE THE CAT'])}</div><div class="cat-shelves">${p.jobs.map(j => `<div>${j}</div>`).join('')}</div><div class="cat-loans"><div>${label('Special collections',p.project)}${label('Borrowing record',p.proof)}</div><div>${label('Catalogue / skills',p.skills)}${auxiliary(p,'Previous shelves','Languages spoken here')}</div></div><div class="cat-stamp" aria-hidden="true">PLEASE RETURN</div>`,
};

const steam: KineticWorld = {
  id: 'steam-night-mail', name: 'Steam Night Mail', area: 'Transport',
  formula: 'midnight steam locomotive × station flap-board × career carried as night mail',
  css: `
&{background:#101b22;color:#e8dbc1;padding:22px;border:10px solid #344641;font:11px/1.4 'Courier New',monospace}
& .rail-kicker{color:#e6a845;border-block:1px solid #b8914a;display:flex;justify-content:space-between;padding:8px 0;letter-spacing:3px;font-weight:700}
& .world-identity{text-align:center;border:3px double #d1b579;background:#080e12;padding:20px 24px;margin-top:14px;box-shadow:inset 0 0 22px #000}
& h1{font:900 48px/.98 'Courier New',monospace;text-transform:uppercase;letter-spacing:2px;color:#ffe2a2;text-shadow:0 3px #86633e}
& .world-role{display:inline-block;background:#d3aa60;color:#101b22;padding:5px 12px;margin:10px 0;font-weight:bold;font-size:14px}
& .world-contact,& .world-career{font-size:9px;letter-spacing:.5px;line-height:1.6}
& .rail-scene{position:relative;height:252px;overflow:hidden;margin-top:6px;border-bottom:4px solid #b78a43;background:radial-gradient(ellipse at 20% 80%,#ad4d2c33,transparent 40%),repeating-linear-gradient(90deg,transparent 0 89px,#6c777b35 90px 92px,transparent 93px 180px)}
& .rail-scene:before{content:'NIGHT MAIL';position:absolute;right:10px;top:13px;font:900 43px Georgia,serif;letter-spacing:-2px;color:#e5c57e14}
& .rail-engine{position:absolute;inset:0;width:100%;height:100%;transition:transform 1.1s}
& .rail-wheel{transform-box:fill-box;transform-origin:center;animation:rc-rail-wheel 2.2s linear infinite}
& .rail-rod{animation:rc-rail-rod 2.2s linear infinite}
& .rail-smoke{animation:rc-rail-smoke 4.5s ease-out infinite;transform-origin:center;opacity:.6}
& .rail-smoke:nth-child(2){animation-delay:-1.4s}& .rail-smoke:nth-child(3){animation-delay:-2.9s}
&[data-world-state='1'] .rail-engine{transform:translateX(76px)}&[data-world-state='2'] .rail-engine{transform:translateX(-40px)}
&[data-world-state='1'] .rail-wheel,&[data-world-state='1'] .rail-rod{animation-duration:.8s}
& .rail-control{display:flex;align-items:center;gap:18px;background:#d8bd85;color:#142024;padding:10px 14px;font-weight:bold}
& .world-action{background:#972f20;color:#ffe2a2;border:2px solid #51251c;box-shadow:3px 3px 0 #101b22;padding:10px 14px;font:bold 11px 'Courier New',monospace;cursor:pointer}
& .rail-platform{position:relative;padding:14px 0 12px 30px;border-left:4px double #ac9167;margin:18px 0 18px 12px}
& .rail-platform:before{content:'';position:absolute;left:-12px;top:0;bottom:0;width:20px;background:repeating-linear-gradient(0deg,transparent 0 15px,#8d7957 15px 18px,transparent 18px 28px);z-index:0}
& .world-job{display:grid;grid-template-columns:52px 1fr;border:1px solid #667269;background:#15262b;margin:10px 0;position:relative}
& .world-job-index{display:grid;place-items:center;background:#e0b86a;color:#18222a;font:900 31px Georgia,serif;border-right:5px solid #172127}
& .world-job-copy{padding:10px 15px}
& .world-job h3{font:700 18px/1.12 Georgia,serif;color:#fff2d0}
& .world-when{float:right;color:#e6bd68;font-weight:bold;margin-left:10px}
& .rail-packets{display:grid;grid-template-columns:1fr 1fr;gap:16px}
& .rail-packet{background:#e7d4a7;color:#28342b;padding:18px;border:2px solid #a18a5d;position:relative}
& .rail-packet:first-child{background:#ad3e2d;color:#ffedcb;transform:rotate(-1deg)}
& h2{font:900 13px 'Courier New',monospace;letter-spacing:2px;text-transform:uppercase;margin:8px 0;border-bottom:2px solid;padding-bottom:5px}
& .rail-footer{display:flex;justify-content:space-between;border-top:1px solid #a18a5d;margin-top:20px;padding-top:8px;letter-spacing:3px;font-size:9px}
@keyframes rc-rail-wheel{to{transform:rotate(360deg)}}
@keyframes rc-rail-rod{0%,100%{transform:translate(0,-4px)}25%{transform:translate(4px,0)}50%{transform:translate(0,4px)}75%{transform:translate(-4px,0)}}
@keyframes rc-rail-smoke{0%{transform:translate(0,20px) scale(.55);opacity:.7}100%{transform:translate(-80px,-75px) scale(1.7);opacity:0}}`,
  render:p => `<div class="rail-kicker"><span>THE OVERNIGHT SERVICE</span><span>CV / NIGHT MAIL</span></div>${p.identity}<div class="rail-scene">${svg(`<g fill="#e7d4a7"><ellipse class="rail-smoke" cx="180" cy="66" rx="30" ry="20"/><ellipse class="rail-smoke" cx="180" cy="66" rx="25" ry="21"/><ellipse class="rail-smoke" cx="180" cy="66" rx="32" ry="24"/></g><path d="M39 204H680M25 218h680" stroke="#b19465" stroke-width="4"/><path d="M95 165h327v24H80Z" fill="#be8a40" stroke="#080f15" stroke-width="4"/><rect x="128" y="103" width="190" height="68" rx="29" fill="#3f6159" stroke="#d1ab5b" stroke-width="3"/><rect x="164" y="68" width="28" height="45" fill="#161d1e" stroke="#c49b56" stroke-width="3"/><path d="M157 67h42V57h-42" fill="#b17d3d"/><path d="M284 85h93v86h-93Z" fill="#913b29" stroke="#d4af67" stroke-width="4"/><path d="M300 98h24v30h-24Zm37 0h24v30h-24Z" fill="#ffcb67"/><path d="M274 82h114" stroke="#e1b969" stroke-width="8"/><rect x="392" y="117" width="175" height="60" rx="4" fill="#304d45" stroke="#cba861" stroke-width="3"/><path d="m400 115 16-23 27 11 24-18 25 14 29-8 22 25" fill="#080f15"/><text x="477" y="155" text-anchor="middle" fill="#e8c78c" font-family="Georgia" font-size="18">NIGHT MAIL</text>${[155,224,293,421,523].map((x,i)=>`<g class="rail-wheel"><circle cx="${x}" cy="184" r="${i<3?27:22}" fill="#111b20" stroke="#bd8e48" stroke-width="5"/>${repeat(8,j=>`<path d="M${x} 184v-${i<3?24:19}" stroke="#bfa265" stroke-width="3" transform="rotate(${j*45} ${x} 184)"/>`)}<circle cx="${x}" cy="184" r="5" fill="#debd72"/></g>`).join('')}<path class="rail-rod" d="M155 191h138" stroke="#e1bf7d" stroke-width="7" stroke-linecap="round"/><path d="m91 174-33 23h50" fill="#813b2b" stroke="#b68b50" stroke-width="3"/>`,'rail-engine','0 0 720 240')}</div><div class="rail-control">${action('PULL THE REGULATOR',['FULL STEAM','RETURN TO PLATFORM','PULL THE REGULATOR'])}<span>EXPERIENCE / ALL STATIONS SERVED</span></div>${p.summary}<div class="rail-platform">${p.jobs.join('')}</div><div class="rail-packets"><div class="rail-packet">${label('Special delivery',p.project)}${label('Signed receipt',p.proof)}</div><div class="rail-packet">${label('Freight manifest',p.skills)}${auxiliary(p,'Previous depots','Languages on board')}</div></div><div class="rail-footer"><span>DO NOT MISS THE CONNECTION</span><span>END OF THE LINE / START HERE</span></div>`,
};

const probe: KineticWorld = {
  id:'von-neumann-nursery',name:'Von Neumann Nursery',area:'Space',
  formula:'self-replicating probe nursery × branching mission graph × neon seed-ship terminal',
  css:`
&{background:#0a0919;color:#ccffe7;padding:25px;border:8px solid #31264a;font:11px/1.4 'Courier New',monospace;background-image:radial-gradient(circle at 20% 10%,#522e7760,transparent 35%),radial-gradient(#79e7b466 .7px,transparent .9px);background-size:auto,29px 31px}
& .probe-top{display:flex;justify-content:space-between;letter-spacing:3px;font-size:10px;color:#a5ff55;border-bottom:1px solid #6a4c97;padding-bottom:9px}
& .probe-command{display:grid;grid-template-columns:1fr 175px;align-items:center;margin:24px 0 16px;gap:18px}
& h1{font:900 52px/.95 'Courier New',monospace;letter-spacing:-3px;color:#beff6c;text-shadow:3px 3px 0 #623d9a}
& .world-role{margin-top:12px;text-transform:uppercase;letter-spacing:2px;font-size:13px;color:#dfc0ff}
& .world-contact,& .world-career{font-size:9px;line-height:1.5;margin-top:8px;color:#a2c8c4}
& .probe-counter{border:1px solid #a2fa69;padding:16px;text-align:center;color:#abff5a;box-shadow:6px 6px 0 #5b358d;background:#16112a}
& .probe-counter b{display:block;font-size:52px;font-weight:400;line-height:1.1}
& .probe-counter:after{content:'GENERATION 01';font-size:10px;letter-spacing:2px}
&[data-world-state='1'] .probe-counter:after{content:'GENERATION 02'}&[data-world-state='2'] .probe-counter:after{content:'GENERATION 03'}
& .probe-map{height:270px;position:relative;border:1px solid #655285;background:linear-gradient(#130e26d9,#090818);overflow:hidden}
& .probe-map svg{width:100%;height:100%}
& .probe-path{stroke-dasharray:7 9;animation:rc-probe-stream 2s linear infinite}
& .probe-satellite{animation:rc-probe-orbit 6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
& .probe-child{opacity:.25;transition:opacity .7s,filter .7s}
&[data-world-state='1'] .probe-child,&[data-world-state='2'] .probe-child{opacity:1;filter:drop-shadow(0 0 6px #b6ff66)}
& .probe-grandchild{opacity:.16;transition:opacity .7s}
&[data-world-state='2'] .probe-grandchild{opacity:1}
& .probe-map-caption{position:absolute;top:12px;left:14px;font-size:10px;letter-spacing:2px;color:#af8ad0}
& .probe-controls{display:flex;align-items:center;gap:18px;padding:14px 0;color:#a9ff65;letter-spacing:1px;font-size:10px}
& .world-action{padding:12px 16px;border:1px solid #b6ff66;background:#b6ff66;color:#201135;box-shadow:4px 4px 0 #7046ad;font:900 12px 'Courier New',monospace;cursor:pointer}
& .world-summary{border-left:5px solid #9a64c7;padding:11px 18px;background:#271439;margin:12px 0 22px;font-size:13px}
& .probe-branches{display:grid;grid-template-columns:1fr 1fr;gap:22px;position:relative;padding:0 12px}
& .probe-branches:before{content:'';position:absolute;left:50%;top:0;bottom:0;width:1px;background:#6d4d99}
& .world-job{background:#17152a;border:1px solid #6d4d99;box-shadow:5px 5px 0 #060711;padding:15px;position:relative;margin-bottom:5px}
& .world-job:before{content:'';position:absolute;top:-8px;left:16px;width:15px;height:15px;transform:rotate(45deg);background:#b6ff66;border:4px solid #17152a}
& .world-job-index{float:right;color:#fface2;font-size:23px;margin-left:7px}
& .world-job h3{font-size:16px;color:#d4ffb0;margin:5px 0}
& .world-when{color:#c5a1ec;font-size:10px}
& .probe-root{display:grid;grid-template-columns:1.4fr 1fr;gap:24px;border-top:2px solid #b6ff66;margin-top:26px;padding-top:16px}
& h2{font:700 11px 'Courier New',monospace;letter-spacing:2px;color:#b6ff66;margin:12px 0 8px;text-transform:uppercase}
& .world-chips{display:flex;flex-wrap:wrap;gap:3px;list-style:none;padding:0}
& .world-chips li{border:1px solid #594375;padding:3px 6px;background:#251934}
@keyframes rc-probe-stream{to{stroke-dashoffset:-64}}
@keyframes rc-probe-orbit{0%,100%{transform:translateY(0) rotate(-5deg)}50%{transform:translateY(-7px) rotate(5deg)}}`,
  render:p=>`<div class="probe-top"><span>NURSERY://DEEP.SPACE</span><span>REPLICATE / ADAPT / CONTINUE</span></div><div class="probe-command">${p.identity}<div class="probe-counter" aria-hidden="true"><b>2ⁿ</b></div></div><div class="probe-map"><div class="probe-map-caption">SELF-REPLICATING SEED MAP · ARTWORK</div>${svg(`<g stroke="#a2ff60" stroke-width="1.5" fill="none" class="probe-path"><path d="M360 65 185 145M360 65 535 145M185 145 95 235m90-90 95 90m255-90-95 90m95-90 95 90"/></g>${[[360,65,0],[185,145,1],[535,145,1],[95,235,2],[280,235,2],[440,235,2],[630,235,2]].map(([x,y,g])=>`<g class="${g===1?'probe-child':g===2?'probe-grandchild':''}"><g class="probe-satellite"><path d="M${x!-15} ${y!-14}h30v28h-30z" fill="#b6ff66" stroke="#efe0ff"/><path d="M${x!-46} ${y!-18}h23v36h-23zm69 0h23v36h-23" fill="#5d3c8e" stroke="#aa78e2"/><path d="M${x!-23} ${y}h8m30 0h8M${x} ${y!-14}v-16m-7 0 7-6 7 6" stroke="#b6ff66" fill="none"/><circle cx="${x}" cy="${y}" r="7" fill="#151124"/></g></g>`).join('')}<g fill="#d8bbff">${repeat(32,i=>`<circle cx="${17+(i*127)%680}" cy="${11+(i*71)%250}" r="${i%4===0?1.6:.7}"/>`)}</g>`,'probe-graphic','0 0 720 280')}</div><div class="probe-controls">${action('REPLICATE THE PROBE',['GROW A GENERATION','PROPAGATE AGAIN','RETURN TO SEED'])}<span>ONE ORIGIN / MANY CAPABILITIES</span></div>${p.summary}<div class="probe-branches">${p.jobs.join('')}</div><div class="probe-root"><div>${label('Seed payload / project',p.project)}${label('Verified transmissions',p.proof)}</div><div>${label('Genome / skills',p.skills)}${auxiliary(p,'Origin records','Translation modules')}</div></div>`,
};


const voyager: KineticWorld = {
  id:'voyager-golden-record',name:'Voyager / Golden Record',area:'Space',
  formula:'golden interstellar phonograph × pulsar-map sleeve × a résumé transmitted beyond the heliopause',
  css:`
&{background:#10151b;color:#dcc990;border:13px solid #92723c;padding:24px;font:11px/1.45 Georgia,serif;background-image:radial-gradient(#d6bd7344 .8px,transparent 1px);background-size:31px 37px}
& .voyager-mast{display:flex;justify-content:space-between;letter-spacing:4px;font:10px 'Courier New',monospace;border-bottom:1px solid #a18142;padding-bottom:12px}
& .voyager-aperture{display:grid;grid-template-columns:330px 1fr;gap:19px;align-items:center;position:relative;padding:20px 0 12px}
& .voyager-record{width:330px;filter:drop-shadow(0 8px 15px #000);overflow:visible}
& .voyager-grooves{transform-origin:180px 180px;animation:rc-voyager-spin 23s linear infinite}
& .voyager-arm{transform-origin:331px 41px;transition:transform 1s}
&[data-world-state='1'] .voyager-arm{transform:rotate(21deg)}&[data-world-state='2'] .voyager-arm{transform:rotate(40deg)}
& .world-identity{border-left:1px solid #9f7d3b;padding-left:20px}
& h1{font:400 50px/.97 Georgia,serif;letter-spacing:-2px;color:#f9e4ad;margin-bottom:15px}
& .world-role{font:13px/1.4 'Courier New',monospace;text-transform:uppercase;letter-spacing:1px;margin-bottom:15px}
& .world-contact,& .world-career{font:9px/1.5 'Courier New',monospace;color:#ae9b71;margin-top:8px}
& .voyager-transmit{display:flex;align-items:center;gap:18px;border-block:1px solid #a18142;padding:12px 0;color:#a99465;font:9px 'Courier New',monospace;letter-spacing:1px}
& .world-action{background:#dab66c;color:#10151b;padding:10px 18px;border:3px double #493e2a;font:700 11px 'Courier New',monospace;cursor:pointer}
& .voyager-pulse{width:65px;height:24px;position:relative;overflow:hidden;border-inline:1px solid #dac897;background:repeating-linear-gradient(90deg,transparent 0 7px,#dac897 8px 9px,transparent 10px 14px);clip-path:polygon(0 45%,15% 45%,22% 0,29% 100%,36% 45%,55% 45%,62% 18%,69% 80%,76% 45%,100% 45%,100% 55%,0 55%);animation:rc-voyager-pulse 2.4s linear infinite}
& .world-summary{font:italic 16px/1.45 Georgia,serif;color:#edddb9;padding:20px 8px;text-align:center}
& .voyager-tracks{border-top:4px double #92723c;margin-top:10px}
& .world-job{display:grid;grid-template-columns:54px 1fr;gap:15px;border-bottom:1px solid #594d37;padding:13px 0}
& .world-job-index{border:1px solid #92723c;border-radius:50%;width:40px;height:40px;display:grid;place-items:center;font:18px Georgia,serif;align-self:center}
& .world-when{float:right;margin:0 0 6px 10px;font:10px 'Courier New',monospace;color:#b49d67}
& .world-job h3{font:700 19px/1.15 Georgia,serif;color:#e9d4a0}
& .voyager-sleeve{display:grid;grid-template-columns:1.2fr 1fr;gap:25px;background:#d7c18b;color:#211f17;margin-top:24px;padding:22px;border:5px double #362f20}
& .voyager-sleeve h2{font:700 11px 'Courier New',monospace;letter-spacing:2px;text-transform:uppercase;border-bottom:1px solid #75643f;padding-bottom:7px;margin:10px 0}
& .voyager-sleeve .world-section:first-child h2{margin-top:0}
& .voyager-colophon{text-align:center;font:9px 'Courier New',monospace;letter-spacing:5px;margin:22px 0 3px;color:#a68f5e}
@keyframes rc-voyager-spin{to{transform:rotate(360deg)}}
@keyframes rc-voyager-pulse{to{background-position:28px 0}}`,
  render:p=>`<div class="voyager-mast"><span>VOYAGER / GOLDEN RECORD</span><span>TO THE NEXT LISTENER</span></div><div class="voyager-aperture">${svg(`<defs><radialGradient id="rc-voyager-gold"><stop stop-color="#9e6726"/><stop offset=".25" stop-color="#f6d382"/><stop offset=".6" stop-color="#a17a36"/><stop offset=".84" stop-color="#f5d999"/><stop offset="1" stop-color="#a17a36"/></radialGradient></defs><circle cx="180" cy="180" r="170" fill="url(#rc-voyager-gold)" stroke="#f6d588" stroke-width="3"/><g fill="none" stroke="#644b24" stroke-width=".8">${repeat(22,i=>`<circle cx="180" cy="180" r="${64+i*4.7}"/>`)}</g><g class="voyager-grooves" fill="none" stroke="#f2dda6" stroke-width="2"><path d="M54 114a142 142 0 0 1 213-46M67 276a146 146 0 0 0 226-23"/><path d="M118 48 242 312M47 167l268 25" opacity=".2"/></g><circle cx="180" cy="180" r="56" fill="#172226" stroke="#e4ca84" stroke-width="2"/><circle cx="180" cy="180" r="6" fill="#e4ca84"/><g stroke="#d8bb78" stroke-width="1.2">${repeat(12,i=>`<path d="M180 180v-${25+(i*7)%25}" transform="rotate(${i*30} 180 180)"/>`)}</g><text x="180" y="216" text-anchor="middle" fill="#d8bb78" font-family="monospace" font-size="8">33⅓ / EARTH</text><g class="voyager-arm"><circle cx="331" cy="41" r="13" fill="#485155" stroke="#d0b578" stroke-width="3"/><path d="M331 41 325 105 274 161" stroke="#d0b578" stroke-width="8" fill="none"/><rect x="261" y="157" width="18" height="27" rx="3" transform="rotate(39 270 170)" fill="#ad8650" stroke="#f5d28e"/></g>`,'voyager-record','0 0 360 360')}${p.identity}</div><div class="voyager-transmit">${action('LOWER THE STYLUS',['PLAY THE OUTER GROOVE','PLAY THE INNER GROOVE','LIFT THE STYLUS'])}<span class="voyager-pulse" aria-hidden="true"></span><span>THE RECORD TURNS. THE MESSAGE REMAINS.</span></div>${p.summary}<div class="voyager-tracks">${p.jobs.join('')}</div><div class="voyager-sleeve"><div>${label('Message on board',p.project)}${label('Transmission record',p.proof)}</div><div>${label('Index of capabilities',p.skills)}${auxiliary(p,'Point of departure','Greetings / languages')}</div></div><div class="voyager-colophon">A SMALL RECORD / A VERY LONG JOURNEY</div>`,
};

const engine: KineticWorld = {
  id:'difference-engine',name:'Difference Engine',area:'Computing',
  formula:'brass difference engine × travelling punched-paper register × mechanical career arithmetic',
  css:`
&{background:#332719;color:#2a2014;padding:22px;border:11px ridge #9d793e;font:11px/1.42 'Courier New',monospace;background-image:repeating-linear-gradient(90deg,#2c211833 0 2px,transparent 2px 80px)}
& .engine-maker{color:#e8cb85;text-align:center;font:900 17px Georgia,serif;letter-spacing:5px;padding:6px 0 15px;border-bottom:2px solid #a17b3f}
& .engine-nameplate{background:linear-gradient(110deg,#bd9854,#e9d294 45%,#aa803f);border:5px ridge #cbaa65;padding:22px;text-align:center;margin:18px 0;box-shadow:0 7px 0 #140e09}
& h1{font:900 45px/1.04 Georgia,serif;letter-spacing:-1.5px;text-shadow:1px 1px #f4e5bd}
& .world-role{font:700 14px/1.5 'Courier New',monospace;border-block:1px solid #70552b;margin:10px 0 8px;padding:6px}
& .world-contact,& .world-career{font-size:9px;margin-top:5px}
& .engine-machinery{height:230px;position:relative;background:#17140f;border:5px groove #aa8446;overflow:hidden}
& .engine-machinery svg{width:100%;height:100%}
& .engine-cog{transform-box:fill-box;transform-origin:center;animation:rc-engine-cog 14s linear infinite}
& .engine-cog:nth-child(even){animation-direction:reverse}
& .engine-drum{font:900 30px 'Courier New',monospace;letter-spacing:10px;color:#d9c39a;background:#29221b;border:3px groove #997c48;position:absolute;left:29%;right:13%;top:80px;overflow:hidden;height:48px;text-align:center}
& .engine-drum span{display:block;animation:rc-engine-count 6s steps(3) infinite}
& .engine-lever{transform-origin:630px 180px;transition:transform .5s}
&[data-world-state='1'] .engine-lever{transform:rotate(-24deg)}&[data-world-state='2'] .engine-lever{transform:rotate(28deg)}
&[data-world-state='1'] .engine-cog{animation-duration:5s}&[data-world-state='2'] .engine-cog{animation-direction:reverse}
& .engine-command{background:#b69a5d;border:3px ridge #e2c681;display:flex;gap:20px;align-items:center;padding:10px 15px;margin:13px 0}
& .world-action{background:#432718;color:#ffe2a1;border:3px outset #9f743c;font:bold 11px 'Courier New',monospace;padding:10px 15px;cursor:pointer}
& .engine-register{background:#eee0b4;border-inline:22px solid #c7b17a;position:relative;padding:20px 23px;box-shadow:6px 7px 0 #150f09}
& .engine-register:before,& .engine-register:after{content:'';position:absolute;top:0;bottom:0;width:10px;background:radial-gradient(circle,#312719 3px,transparent 3.5px);background-size:10px 20px}
& .engine-register:before{left:-16px}& .engine-register:after{right:-16px}
& .world-summary{font:italic 14px/1.4 Georgia,serif;border-bottom:2px solid #776442;padding-bottom:14px}
& .world-job{display:grid;grid-template-columns:43px 1fr;gap:10px;padding:12px 0;border-bottom:1px solid #ac986e;background:repeating-linear-gradient(0deg,transparent 0 22px,#bcaa8026 23px 24px)}
& .world-job-index{font:700 28px Georgia,serif;border-right:3px double #79643c;color:#75603b}
& .world-job h3{font:700 17px Georgia,serif;margin:3px 0}
& .world-when{font-weight:bold;font-size:10px}
& .engine-appendix{display:grid;grid-template-columns:1.3fr 1fr;gap:22px;border-top:4px double #806c45;margin-top:18px;padding-top:6px}
& h2{font:900 12px Georgia,serif;text-transform:uppercase;letter-spacing:2px;margin:13px 0 8px}
@keyframes rc-engine-cog{to{transform:rotate(360deg)}}
@keyframes rc-engine-count{0%{transform:translateY(0)}100%{transform:translateY(-126px)}}`,
  render:p=>`<div class="engine-maker">THE DIFFERENCE ENGINE</div><div class="engine-nameplate">${p.identity}</div><div class="engine-machinery">${svg(`<g fill="#ac8441" stroke="#e4c981" stroke-width="3">${[[95,116,70],[200,47,33],[205,187,37],[520,61,44]].map(([x,y,r])=>`<g class="engine-cog"><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y}" r="${r!-17}" fill="#2b251c"/>${repeat(12,i=>`<path d="M${x!-9} ${y!-r!-8}h18v20h-18Z" transform="rotate(${i*30} ${x} ${y})"/>`)}<circle cx="${x}" cy="${y}" r="9" fill="#e2c87f"/>${repeat(6,i=>`<path d="M${x} ${y!-10}v-${r!-27}" transform="rotate(${i*60} ${x} ${y})"/ >`.replace('/ >','/>'))}</g>`).join('')}</g><path d="M260 58h209M260 180h209M263 41v155m205-155v155" stroke="#806137" stroke-width="8"/><g class="engine-lever"><path d="M630 180 653 49" stroke="#d7b76e" stroke-width="10"/><circle cx="653" cy="49" r="20" fill="#762a20" stroke="#d1ae62" stroke-width="3"/></g><circle cx="630" cy="180" r="23" fill="#b09253" stroke="#e5cd85" stroke-width="4"/>`,'engine-works','0 0 720 230')}<div class="engine-drum" aria-hidden="true"><span>001 002<br>003 005<br>008 013<br>021 034</span></div></div><div class="engine-command">${action('TURN THE HANDLE',['FEED THE REGISTER','REVERSE THE SHAFT','TURN THE HANDLE'])}<span>NOTHING LOST IN THE CARRY.</span></div><div class="engine-register">${p.summary}${p.jobs.join('')}<div class="engine-appendix"><div>${label('Principal computation',p.project)}${label('Proof register',p.proof)}</div><div>${label('Available operations',p.skills)}${auxiliary(p,'Initial conditions','Symbol systems')}</div></div></div>`,
};

const eniac: KineticWorld = {
  id:'eniac-patchbay',name:'ENIAC Patchbay',area:'Computing',
  formula:'room-sized early electronic computer × glowing valve racks × a career wired by hand',
  css:`
&{background:#c8c5ad;color:#e4e3c8;border:11px ridge #6b7564;padding:19px;font:10.5px/1.4 'Courier New',monospace}
& .eniac-header{background:#344238;border:4px ridge #7c8974;padding:19px;box-shadow:inset 0 0 25px #112319}
& .eniac-mark{font:900 14px 'Courier New',monospace;letter-spacing:5px;color:#efb458;margin-bottom:12px}
& h1{font:900 40px/1.05 'Courier New',monospace;color:#e0ffb8;text-shadow:0 0 10px #7baa6866;letter-spacing:-2px}
& .world-role{color:#d1d8bd;margin:9px 0;font-size:13px;border-bottom:1px solid #8e9d7d;padding-bottom:8px}
& .world-contact,& .world-career{font-size:9px;color:#bfc5b1;margin-top:5px}
& .eniac-racks{height:293px;display:grid;grid-template-columns:repeat(3,1fr);position:relative;border:4px ridge #727b68;margin-top:15px;background:#29332c;overflow:hidden}
& .eniac-rack{border-inline:7px ridge #84907b;padding:13px 10px;background:repeating-linear-gradient(0deg,transparent 0 76px,#0c191d 77px 81px)}
& .eniac-rack-head{font-size:9px;letter-spacing:2px;text-align:center;color:#cac8ad;border:1px solid #788674;padding:5px;margin-bottom:12px}
& .eniac-valves{display:grid;grid-template-columns:repeat(5,1fr);gap:13px 9px;margin:14px 0}
& .eniac-valve{height:33px;border-radius:11px 11px 4px 4px;border:2px solid #8d927a;position:relative;background:linear-gradient(90deg,#151d18,#7e765c 50%,#151d18);box-shadow:inset 0 -7px #141d18}
& .eniac-valve:before{content:'';position:absolute;inset:5px 6px 8px;background:#e9a44c;border-radius:10px;box-shadow:0 0 10px #edb558;animation:rc-eniac-filament 4s ease-in-out infinite alternate;animation-delay:var(--delay)}
& .eniac-jacks{display:flex;justify-content:space-around;padding:7px;background:#17231e}
& .eniac-jacks i{width:12px;height:12px;border-radius:50%;background:#080e0c;border:3px solid #9d9b77}
& .eniac-wires{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
& .eniac-wire{transition:stroke .7s,transform .7s;transform-origin:center}
&[data-world-state='1'] .eniac-wire{transform:translateY(-24px);stroke:#b8e773}
&[data-world-state='2'] .eniac-wire{transform:translateY(13px);stroke:#efc45c}
& .eniac-controls{display:flex;gap:16px;align-items:center;background:#e2d4ab;color:#2d392f;padding:10px;border:3px ridge #92977b;margin:12px 0}
& .world-action{background:#314b3c;color:#e1e9bc;border:3px outset #8e9c78;padding:10px 15px;font:bold 11px 'Courier New',monospace;cursor:pointer}
& .eniac-roll{background:#ece5c7;color:#24362b;border:3px solid #536756;padding:17px;margin:15px 0;font-size:12px;box-shadow:4px 4px 0 #8e977c}
& .eniac-bank{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
& .world-job{background:#405246;border:5px ridge #83947c;padding:15px;position:relative;box-shadow:4px 4px 0 #78836d}
& .world-job:after{content:'●';position:absolute;right:8px;top:7px;color:#e3b04a;text-shadow:0 0 8px #e3b04a;font-size:15px}
& .world-job-index{font-size:21px;color:#edbe62;letter-spacing:4px;border-bottom:1px solid #7d937b;padding-bottom:4px;margin-bottom:8px}
& .world-job h3{font-size:15px;line-height:1.15;color:#f1f4d9;margin:4px 0}
& .world-when{font-weight:bold;color:#c5da9d}
& .eniac-operator{display:grid;grid-template-columns:1.2fr 1fr;gap:20px;background:#ece5c7;color:#293c30;padding:19px;border:3px solid #536756;margin-top:20px}
& h2{font:700 11px 'Courier New',monospace;letter-spacing:2px;text-transform:uppercase;border-bottom:1px solid;padding-bottom:5px;margin:13px 0 8px}
& .world-chips li{display:inline-block;background:#c7d4b6;border:1px solid #8b9d7a;padding:3px;margin:2px}
@keyframes rc-eniac-filament{from{opacity:.4;box-shadow:0 0 3px #bc6834}to{opacity:1;box-shadow:0 0 13px #edb558}}`,
  render:p=>`<div class="eniac-header"><div class="eniac-mark">ENIAC / THE HUMAN PROGRAM</div>${p.identity}</div><div class="eniac-racks">${['ACCUMULATOR','FUNCTION TABLE','MASTER PROGRAMMER'].map((t,k)=>`<div class="eniac-rack"><div class="eniac-rack-head">${t}</div><div class="eniac-valves">${repeat(15,i=>`<i class="eniac-valve" style="--delay:-${(i*1.3+k).toFixed(1)}s"></i>`)}</div><div class="eniac-jacks">${repeat(6,()=>'<i></i>')}</div></div>`).join('')}${svg(`<g fill="none" stroke-linecap="round" stroke-width="8"><path class="eniac-wire" d="M73 245C50 310 320 280 322 245" stroke="#d68c4d"/><path class="eniac-wire" d="M182 245C199 158 555 153 572 245" stroke="#b9aa62"/><path class="eniac-wire" d="M414 245C400 309 666 308 670 245" stroke="#b25745"/></g><g fill="#d6cb9d" stroke="#303b29" stroke-width="3">${[73,322,182,572,414,670].map(x=>`<circle cx="${x}" cy="245" r="8"/>`).join('')}</g>`,'eniac-wires','0 0 720 300')}</div><div class="eniac-controls">${action('REPATCH THE PROGRAM',['ROUTE THROUGH BANK B','ROUTE THROUGH BANK C','RESTORE THE PATCH'])}<span>PATCH ROUTING / PROGRAM CONTROL</span></div><div class="eniac-roll">${p.summary}</div><div class="eniac-bank">${p.jobs.join('')}</div><div class="eniac-operator"><div>${label('Program card',p.project)}${label('Output verification',p.proof)}</div><div>${label('Instruction set',p.skills)}${auxiliary(p,'Operator training','Input languages')}</div></div>`,
};


const berry: KineticWorld = {
  id:'berry-sisters-hava-nagila',name:'Berry Sisters / Hava Nagila',area:'Music',
  formula:'Berry Sisters revue poster × exuberant circle dance × a moving two-colour playbill',
  css:`
&{background:#f4b7ab;color:#172f40;border:12px double #154e5d;padding:23px;font:12px/1.4 Georgia,serif;background-image:radial-gradient(#bc584622 .8px,transparent 1px);background-size:5px 5px}
& .berry-marquee{font:900 16px/1.2 Georgia,serif;letter-spacing:5px;text-align:center;border-block:3px solid #173e4e;padding:9px;color:#183e50}
& .berry-credit{text-align:center;font:9px 'Courier New',monospace;letter-spacing:2px;margin-top:8px}
& .world-identity{position:relative;text-align:center;background:#fff0d4;border:2px solid #173e4e;box-shadow:8px 8px 0 #21616b;margin:20px 8px 18px;padding:20px 30px;transform:rotate(-2deg);z-index:2}
& h1{font:900 italic 57px/.96 Georgia,serif;letter-spacing:-3px;color:#b23945;text-shadow:2px 2px #efbb91}
& .world-role{font:700 16px/1.25 Georgia,serif;margin:9px 0;letter-spacing:1px}
& .world-contact,& .world-career{font:9px/1.5 'Courier New',monospace;margin-top:5px}
& .berry-stage{height:280px;background:#19556a;position:relative;overflow:hidden;border:5px solid #183946;margin:0 -5px}
& .berry-stage:before{content:'';position:absolute;inset:-30%;background:repeating-conic-gradient(from 15deg at 50% 85%,#f9cc8e22 0deg 12deg,transparent 12deg 24deg);animation:rc-berry-lights 38s linear infinite}
& .berry-show{position:absolute;inset:0;width:100%;height:100%}
& .berry-singer-left{transform-origin:180px 220px;animation:rc-berry-duet 2.8s ease-in-out infinite alternate}
& .berry-singer-right{transform-origin:540px 220px;animation:rc-berry-duet 2.8s ease-in-out -.8s infinite alternate-reverse}
& .berry-circle{transform-origin:360px 135px;animation:rc-berry-circle 28s linear infinite}
& .berry-curtain{fill:#a73449;transition:transform .9s}
&[data-world-state='1'] .berry-curtain-left{transform:translateX(-40px)}&[data-world-state='1'] .berry-curtain-right{transform:translateX(40px)}
&[data-world-state='2'] .berry-circle{animation-direction:reverse;animation-duration:16s}
&[data-world-state='2'] .berry-curtain-left{transform:translateX(20px)}&[data-world-state='2'] .berry-curtain-right{transform:translateX(-20px)}
& .berry-control{display:flex;align-items:center;justify-content:space-between;background:#fff0d4;padding:12px 14px;border:2px solid #173e4e;font:900 13px Georgia,serif;letter-spacing:2px}
& .world-action{background:#b63b4c;color:#fff0d4;border:2px solid #1e4050;box-shadow:4px 4px 0 #db977f;padding:10px 16px;font:900 12px Georgia,serif;letter-spacing:1px;cursor:pointer}
& .world-summary{font:italic 16px/1.5 Georgia,serif;text-align:center;padding:21px 25px 15px}
& .berry-program{display:grid;grid-template-columns:1.5fr 1fr;gap:22px;border-top:5px double #173e4e;padding-top:19px}
& .berry-acts{border-right:2px solid #173e4e;padding-right:18px}
& .world-job{display:grid;grid-template-columns:36px 1fr;gap:12px;padding:14px 0;border-bottom:1px solid #ac5c5b}
& .world-job-index{font:900 italic 33px/.9 Georgia,serif;color:#b23c4d;transform:rotate(-8deg)}
& .world-job h3{font:700 18px/1.05 Georgia,serif;margin:5px 0}
& .world-when{font:bold 10px 'Courier New',monospace;color:#925145}
& .berry-bill{background:#fff0d4;padding:16px;border:2px solid #173e4e;transform:rotate(1deg);align-self:start;box-shadow:5px 5px 0 #dc8b80}
& h2{font:900 13px Georgia,serif;text-transform:uppercase;letter-spacing:2px;text-align:center;border-block:2px solid #a73547;padding:7px 0;margin:12px 0}
& .berry-credits{display:grid;grid-template-columns:1.3fr 1fr;gap:20px;margin-top:20px;padding-top:8px;border-top:4px double #173e4e}
& .berry-last{text-align:center;font:900 italic 24px Georgia,serif;margin-top:20px;color:#a53745}
@keyframes rc-berry-duet{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
@keyframes rc-berry-circle{to{transform:rotate(360deg)}}
@keyframes rc-berry-lights{to{transform:rotate(360deg)}}`,
  render:p=>`<div class="berry-marquee">TONIGHT / A HUMAN ORIGINAL</div><div class="berry-credit">BERRY SISTERS × HAVA NAGILA · VISUAL TRIBUTE</div>${p.identity}<div class="berry-stage">${svg(`<g class="berry-circle" fill="#f4d28e" stroke="#173e50" stroke-width="2">${repeat(8,i=>`<g transform="rotate(${i*45} 360 135)"><circle cx="360" cy="55" r="9"/><path d="M356 65h8l16 35-20-5-20 5Z"/><path d="m355 95-12 23m23-23 13 23M352 70l-26 15m42-15 25 15" fill="none" stroke="#f4d28e" stroke-width="6" stroke-linecap="round"/></g>`)}</g><g class="berry-singer-left"><path d="M151 105q-25 46-40 110h119q-26-70-39-110Z" fill="#f6d39d" stroke="#173e50" stroke-width="3"/><circle cx="173" cy="72" r="24" fill="#f3b392"/><path d="M147 77q-14-42 21-45 40-3 33 45l-12-24q-21 16-42 24" fill="#2a2637"/><path d="m149 125-28 38m67-36 33 23" stroke="#f3b392" stroke-width="12" stroke-linecap="round"/><path d="M155 214v31m35-31 10 31" stroke="#152b3b" stroke-width="10"/><path d="M219 116v125m-14 0h28" stroke="#b7ccd0" stroke-width="4"/><rect x="210" y="95" width="18" height="34" rx="8" fill="#c6d3c7" stroke="#173e50" stroke-width="3"/></g><g class="berry-singer-right"><path d="M507 110q-22 53-36 106h121q-17-70-42-106Z" fill="#e68186" stroke="#173e50" stroke-width="3"/><circle cx="531" cy="74" r="24" fill="#f3b392"/><path d="M505 77q-13-43 23-45 39 0 29 45l-12-24q-22 20-40 24" fill="#30293b"/><path d="m508 126-29 26m65-27 29 39" stroke="#f3b392" stroke-width="12" stroke-linecap="round"/><path d="M511 214v30m37-30 8 30" stroke="#152b3b" stroke-width="10"/><path d="M479 115v125m-14 0h28" stroke="#b7ccd0" stroke-width="4"/><rect x="470" y="95" width="18" height="34" rx="8" fill="#c6d3c7" stroke="#173e50" stroke-width="3"/></g><path class="berry-curtain berry-curtain-left" d="M0 0h75Q18 110 62 240H0Z"/><path class="berry-curtain berry-curtain-right" d="M720 0h-75q57 110 13 240h62Z"/><path d="M0 250h720v30H0" fill="#2b2a35"/>`,'berry-show','0 0 720 280')}</div><div class="berry-control">${action('OPEN THE CURTAIN',['CIRCLE THE OTHER WAY','ONE MORE TURN','OPEN THE CURTAIN'])}<span>DUET / CIRCLE / ENCORE</span></div>${p.summary}<div class="berry-program"><div class="berry-acts">${label('The programme',p.jobs.join(''))}</div><div class="berry-bill">${label('The featured number',p.project)}${label('The reviews / proof',p.proof)}</div></div><div class="berry-credits"><div>${label('The repertoire',p.skills)}</div><div>${auxiliary(p,'Before this stage','Sung / spoken')}</div></div><div class="berry-last" aria-hidden="true">Everybody into the circle.</div>`,
};

const jacquard: KineticWorld = {
  id:'jacquard-loom',name:'Jacquard Loom',area:'Craft',
  formula:'Jacquard punch-card chain × woven career selvedge × a mechanical textile score',
  css:`
&{background:#d1c197;color:#201f29;border:15px solid #34334d;padding:22px;font:11px/1.42 Georgia,serif;background-image:repeating-linear-gradient(90deg,#573b2410 0 1px,transparent 1px 4px),repeating-linear-gradient(0deg,#fff5d440 0 1px,transparent 1px 4px)}
& .loom-selvedge{display:flex;justify-content:space-between;font:900 11px 'Courier New',monospace;letter-spacing:4px;border-block:6px double #9f3940;padding:8px 0}
& .loom-ticket{display:grid;grid-template-columns:1fr 180px;gap:18px;align-items:center;padding:24px 0}
& h1{font:900 49px/.98 Georgia,serif;color:#8d2f38;letter-spacing:-2px}
& .world-role{font:700 14px 'Courier New',monospace;line-height:1.4;border-top:2px dashed #5c4750;padding-top:8px;margin-top:12px}
& .world-contact,& .world-career{font:9px/1.5 'Courier New',monospace;margin-top:7px}
& .loom-punchcard{background:#eee1b9;border:2px solid #7d6753;padding:12px;transform:rotate(8deg);box-shadow:5px 5px 0 #8b715599}
& .loom-punchcard b{display:block;font:9px 'Courier New',monospace;margin-bottom:9px;letter-spacing:1px}
& .loom-holes{display:grid;grid-template-columns:repeat(8,1fr);gap:5px}
& .loom-holes i{height:13px;background:#b09c77;border-radius:2px;border-bottom:1px solid #fff2ce}
& .loom-holes i:nth-child(3n),& .loom-holes i:nth-child(7n){background:#34334d}
& .loom-machine{height:225px;background:#3c2b28;border:9px ridge #795a3c;position:relative;overflow:hidden}
& .loom-warp{position:absolute;inset:0;background:repeating-linear-gradient(90deg,#e9d7a1 0 2px,transparent 2px 11px);opacity:.85}
& .loom-cloth{position:absolute;left:8%;right:8%;bottom:0;height:145px;background:repeating-linear-gradient(0deg,#9f3940 0 12px,#d7be78 12px 24px,#34334d 24px 36px,#e9deba 36px 48px);border-inline:6px solid #d9ca9c;transition:height .8s,filter .8s}
& .loom-cloth:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,#e9d7a188 0 2px,transparent 2px 11px);mix-blend-mode:multiply}
& .loom-shuttle{position:absolute;top:49px;left:10%;width:110px;height:26px;background:#b58a4a;clip-path:polygon(0 50%,20% 0,80% 0,100% 50%,80% 100%,20% 100%);box-shadow:0 0 10px #000;animation:rc-loom-shuttle 4.6s ease-in-out infinite alternate;z-index:2}
& .loom-shuttle:before{content:'';position:absolute;inset:7px 28px;background:#9f3940;border-radius:20px}
& .loom-reed{position:absolute;top:23px;left:5%;right:5%;height:16px;border-block:5px solid #8f7651;background:#211f26;animation:rc-loom-reed 4.6s ease-in-out infinite}
&[data-world-state='1'] .loom-cloth{height:175px;filter:hue-rotate(50deg)}&[data-world-state='2'] .loom-cloth{height:110px;filter:hue-rotate(-65deg)}
& .loom-controls{display:flex;align-items:center;justify-content:space-between;gap:14px;background:#34334d;color:#eedcaa;padding:12px 15px;font:11px 'Courier New',monospace;letter-spacing:2px}
& .world-action{background:#e6cb8d;color:#34242a;padding:10px 15px;border:3px double #4b3842;font:bold 11px 'Courier New',monospace;cursor:pointer}
& .world-summary{font:italic 15px/1.45 Georgia,serif;margin:20px 10px}
& .loom-roll{border-inline:11px dashed #9e3942;background:#e6d9b1;padding:0 18px}
& .world-job{display:grid;grid-template-columns:35px 1fr;gap:14px;border-bottom:6px double #8f7458;padding:17px 4px}
& .world-job-index{writing-mode:vertical-rl;font:900 24px 'Courier New',monospace;letter-spacing:6px;color:#9d3d44}
& .world-job h3{font:700 19px Georgia,serif;color:#33334d;margin:4px 0}
& .world-when{font:700 10px 'Courier New',monospace;letter-spacing:1px}
& .loom-patternbook{display:grid;grid-template-columns:1.3fr 1fr;gap:22px;margin-top:22px;padding:18px;background:#34334d;color:#e5d7ae;border:5px double #e5d7ae}
& h2{font:900 11px 'Courier New',monospace;text-transform:uppercase;letter-spacing:2px;border-bottom:2px dotted;padding-bottom:7px;margin:12px 0 8px}
& .world-chips li{display:inline-block;border:1px solid #8c7690;padding:3px 5px;margin:2px}
@keyframes rc-loom-shuttle{from{left:7%}to{left:75%}}
@keyframes rc-loom-reed{0%,40%,100%{transform:translateY(0)}50%,90%{transform:translateY(40px)}}`,
  render:p=>`<div class="loom-selvedge"><span>JACQUARD / WOVEN FROM WORK</span><span>WARP × WEFT</span></div><div class="loom-ticket">${p.identity}<div class="loom-punchcard" aria-hidden="true"><b>PATTERN CARD / CV</b><div class="loom-holes">${repeat(64,()=>'<i></i>')}</div></div></div><div class="loom-machine" aria-hidden="true"><div class="loom-warp"></div><div class="loom-cloth"></div><div class="loom-shuttle"></div><div class="loom-reed"></div></div><div class="loom-controls">${action('FEED THE NEXT CARD',['WEAVE THE NEXT PATTERN','REVERSE THE WEFT','FEED THE NEXT CARD'])}<span>ONE THREAD / MANY CROSSINGS</span></div>${p.summary}<div class="loom-roll">${p.jobs.join('')}</div><div class="loom-patternbook"><div>${label('The principal pattern',p.project)}${label('Sample book / proof',p.proof)}</div><div>${label('Threads & techniques',p.skills)}${auxiliary(p,'First loom','Pattern languages')}</div></div>`,
};

const tide: KineticWorld = {
  id:'tide-pool-census',name:'Tide Pool Census',area:'Nature',
  formula:'illuminated tidal rock pool × living specimen census × a field station submerged at high water',
  css:`
&{background:#124e56;color:#e5f3d8;padding:25px;border:11px solid #153b43;font:11.5px/1.4 Georgia,serif;background-image:radial-gradient(ellipse at 20% 35%,#42b8a946,transparent 45%),repeating-linear-gradient(162deg,#b7e9cf08 0 2px,transparent 3px 38px)}
& .tide-census{font:900 12px 'Courier New',monospace;letter-spacing:5px;border-block:1px solid #9bd5bd;padding:10px 0;text-align:center}
& .tide-survey{position:relative;min-height:330px;display:grid;grid-template-columns:1fr 270px;align-items:center;gap:20px;padding:25px 0}
& h1{font:400 italic 60px/.92 Georgia,serif;letter-spacing:-2px;color:#e5eea6}
& .world-role{font:700 15px Georgia,serif;border-bottom:2px solid #77b6a2;padding:13px 0 10px;margin-bottom:9px}
& .world-contact,& .world-career{font:9px/1.5 'Courier New',monospace;margin-top:7px;color:#b7dbcd}
& .tide-dish{position:relative;width:270px;height:270px;border:9px solid #e0d7a9;border-radius:50%;box-shadow:0 0 0 3px #102f35,0 0 0 14px #78a49966,inset 0 0 25px #081e27;overflow:hidden;background:#082d3c}
& .tide-dish svg{position:absolute;inset:0;width:100%;height:100%;z-index:2}
& .tide-water{position:absolute;inset:40% -35% -40%;background:#7cd6b566;border:1px solid #a8efcc;border-radius:43%;animation:rc-tide-water 11s linear infinite;transition:top 1.2s}
&[data-world-state='1'] .tide-water{top:8%}&[data-world-state='2'] .tide-water{top:65%}
& .tide-anemone{transform-origin:122px 168px;animation:rc-tide-sway 4s ease-in-out infinite alternate}
& .tide-bubble{animation:rc-tide-bubble 6s ease-in infinite;animation-delay:var(--delay)}
& .tide-depth{position:absolute;right:5px;top:15px;bottom:15px;width:20px;border-left:2px solid #b6e9cf;background:repeating-linear-gradient(0deg,transparent 0 17px,#b6e9cf 18px 19px,transparent 20px 35px)}
& .tide-controls{display:flex;gap:18px;align-items:center;background:#e2dcb9;color:#164754;padding:12px 15px;font:700 10px 'Courier New',monospace;letter-spacing:2px;border:2px solid #84b6a2}
& .world-action{background:#164754;color:#eaf0c7;padding:11px 15px;border:3px double #b8d7c1;font:bold 11px 'Courier New',monospace;cursor:pointer}
& .world-summary{padding:19px 15px;font:italic 15px/1.5 Georgia,serif;text-align:center}
& .tide-specimens{position:relative;border-left:2px dashed #7db6a5;margin-left:22px;padding:0 8px 0 26px}
& .world-job{width:86%;background:#e6e5be;color:#214b4d;border:2px solid #86b7a1;padding:16px 18px;margin:16px 0;box-shadow:6px 6px 0 #0a343f;position:relative;border-radius:3px 23px 4px 3px}
& .world-job:nth-child(even){margin-left:14%;background:#b3dfc4;border-radius:23px 3px 3px 4px;transform:rotate(1deg)}
& .world-job-index{position:absolute;left:-42px;top:20px;width:36px;height:36px;display:grid;place-items:center;border:2px solid #b5dcc0;background:#154b52;color:#def1be;border-radius:50%;font:700 16px Georgia,serif}
& .world-job:nth-child(even) .world-job-index{left:-42px;background:#b3dfc4;color:#154b52}
& .world-job h3{font:700 19px/1.05 Georgia,serif;margin:4px 0 6px}
& .world-when{font:700 10px 'Courier New',monospace;color:#42726b}
& .tide-fieldnotes{display:grid;grid-template-columns:1.2fr 1fr;gap:25px;background:#d8dbb8;color:#174851;border:5px double #7bb2a2;padding:20px;margin-top:26px}
& h2{font:italic 19px Georgia,serif;border-bottom:1px solid #7eaba0;margin:12px 0 9px;padding-bottom:5px}
& .tide-footer{font:9px 'Courier New',monospace;letter-spacing:4px;text-align:center;margin-top:20px}
@keyframes rc-tide-water{to{transform:rotate(360deg)}}
@keyframes rc-tide-sway{from{transform:rotate(-5deg)}to{transform:rotate(6deg)}}
@keyframes rc-tide-bubble{from{transform:translateY(30px);opacity:.7}to{transform:translateY(-110px);opacity:0}}`,
  render:p=>`<div class="tide-census">INTERTIDAL / A CENSUS OF POSSIBILITY</div><div class="tide-survey">${p.identity}<div class="tide-dish" aria-hidden="true"><div class="tide-water"></div>${svg(`<path d="M-10 208q35-36 64-10t66-12 66 14 80-4v80H-10Z" fill="#3e7270"/><path d="m70 80 13 31 34-2-26 23 10 34-30-18-27 20 8-34-28-20 35 2Z" fill="#dc9786" stroke="#e6bd9c" stroke-width="3"/><path d="M178 145q42 2 42 38t-37 29q-27-8-13-34 11-22 30-7 15 16-4 21" fill="#b7cf9f" stroke="#dcdfb8" stroke-width="3"/><g class="tide-anemone" fill="none" stroke="#c7abce" stroke-width="4" stroke-linecap="round">${repeat(10,i=>`<path d="M122 205Q${95+i*6} ${165-(i%3)*12} ${84+i*8} ${139+(i%4)*9}"/>`)}</g><g fill="none" stroke="#b0e2cb" stroke-width="2">${repeat(6,i=>`<circle class="tide-bubble" style="--delay:-${i}s" cx="${32+i*33}" cy="${170+(i*13)%40}" r="${3+i%3}"/>`)}</g><path d="M21 44q23-25 52-26" fill="none" stroke="#f1f6df" stroke-width="5" opacity=".5"/>`,'tide-life','0 0 260 260')}</div></div><div class="tide-controls">${action('BRING IN THE TIDE',['LET THE WATER FALL','RETURN TO THE SHALLOWS','BRING IN THE TIDE'])}<span>LOOK CLOSER / THERE IS MORE HERE</span></div>${p.summary}<div class="tide-specimens">${p.jobs.join('')}</div><div class="tide-fieldnotes"><div>${label('A remarkable specimen',p.project)}${label('Observed evidence',p.proof)}</div><div>${label('Field equipment / skills',p.skills)}${auxiliary(p,'Collected knowledge','Communication')}</div></div><div class="tide-footer">LEAVE EVERY ROCK AS YOU FOUND IT</div>`,
};

const mycelium: KineticWorld = {
  id:'mycelium-exchange',name:'Mycelium Exchange',area:'Nature',
  formula:'underground fungal exchange × giant screen-printed mushroom × branching evidence network',
  css:`
&{background:#e9e0c6;color:#263529;border:12px solid #283e2d;padding:23px;font:12px/1.42 Georgia,serif;background-image:radial-gradient(#5e735620 .9px,transparent 1px);background-size:7px 9px}
& .myco-kicker{display:flex;justify-content:space-between;border-block:2px solid #3b5237;padding:9px 0;letter-spacing:3px;font:700 10px 'Courier New',monospace}
& .myco-canopy{position:relative;min-height:342px;margin-top:16px;padding:51px 45px 38px;display:flex;align-items:center;justify-content:center;text-align:center;overflow:hidden}
& .myco-cap{position:absolute;inset:0;width:100%;height:100%;z-index:0;transition:filter .9s}
& .myco-cap .myco-gill{animation:rc-myco-gill 6s ease-in-out infinite alternate;transform-origin:center}
& .world-identity{position:relative;z-index:1;color:#f6e8bd;max-width:570px;padding-bottom:24px}
& h1{font:900 57px/.94 Georgia,serif;letter-spacing:-2px;text-shadow:2px 2px #6f3727}
& .world-role{font:700 16px Georgia,serif;margin:12px 0 8px}
& .world-contact,& .world-career{font:9px/1.5 'Courier New',monospace;color:#f3d0a3;margin-top:6px}
& .myco-canopy .world-contact,& .myco-canopy .world-career{display:block;color:#fff2d2;background:#263d2e;padding:7px 10px;text-shadow:none;border:1px solid #dfd5b1}
& .myco-canopy .world-contact{margin-top:10px;border-bottom:0}
& .myco-canopy .world-career{margin-top:0;border-top:0}
& .myco-controls{display:flex;align-items:center;gap:18px;background:#2c442e;color:#e8dfb6;padding:12px 18px;font:10px 'Courier New',monospace;letter-spacing:2px;border-bottom:6px double #e9e0c6}
& .world-action{background:#c9553c;color:#fff0cc;border:2px solid #f6d5a5;box-shadow:3px 3px 0 #101f19;padding:11px 15px;font:bold 11px 'Courier New',monospace;cursor:pointer}
& .world-summary{font:italic 17px/1.45 Georgia,serif;margin:21px 20px;text-align:center}
& .myco-network{position:relative;padding:6px 6px 10px}
& .myco-network:before{content:'';position:absolute;left:50%;top:0;bottom:0;border-left:5px double #81966a}
& .world-job{width:76%;margin:15px 24% 24px 0;padding:17px 21px;background:#d0d6ae;border:2px solid #607c4d;border-radius:4px 40px 40px 4px;position:relative;box-shadow:5px 5px 0 #9fb58b;transition:background .8s}
& .world-job:nth-child(even){margin-left:24%;margin-right:0;border-radius:40px 4px 4px 40px;background:#f0ceaa;border-color:#ad7250;box-shadow:-5px 5px 0 #c79b78}
& .world-job:before{content:'';position:absolute;left:calc(65.8% - 2px);bottom:-27px;height:26px;border-left:3px solid #81966a}
& .world-job:nth-child(even):before{left:calc(34.2% - 2px)}
& .world-job-index{font:900 35px/1 Georgia,serif;float:right;color:#5b7449;margin:0 0 8px 15px}
& .world-job h3{font:700 20px/1.08 Georgia,serif;color:#2f482f;margin:4px 0 7px}
& .world-when{font:700 10px 'Courier New',monospace;text-transform:uppercase;letter-spacing:1px}
& .myco-spores{position:absolute;inset:0;pointer-events:none;overflow:hidden}
& .myco-spores i{position:absolute;width:7px;height:7px;border-radius:50%;background:#d26a47;opacity:.7;animation:rc-myco-spore 8s linear infinite;animation-delay:var(--delay)}
& .myco-spores{transition:translate 1s}
&[data-world-state='1'] .myco-spores{translate:55px -25px}
&[data-world-state='1'] .myco-spores i{animation-direction:reverse;animation-duration:4s;background:#61824c;width:10px;height:10px}
&[data-world-state='2'] .myco-spores{translate:-35px -90px}
&[data-world-state='2'] .myco-spores i{width:12px;height:12px;background:#c95337;animation-duration:3s}
&[data-world-state='1'] .myco-cap{filter:hue-rotate(55deg)}&[data-world-state='2'] .myco-cap{filter:hue-rotate(-35deg)}
&[data-world-state='1'] .world-job{background:#b9d2b0}&[data-world-state='2'] .world-job{background:#e6c7b9}
& .myco-underground{background:#293d2e;color:#e0e2bc;display:grid;grid-template-columns:1.25fr 1fr;gap:24px;padding:24px;border-top:8px double #a0b18a;margin-top:20px}
& h2{font:italic 20px Georgia,serif;color:#d6d99e;border-bottom:1px solid #738862;padding-bottom:6px;margin:13px 0 10px}
& .world-chips li{display:inline-block;padding:3px 6px;margin:2px;border:1px solid #738862;border-radius:30px}
& .myco-note{text-align:center;font:9px 'Courier New',monospace;letter-spacing:4px;margin-top:20px;color:#61714c}
@keyframes rc-myco-gill{from{opacity:.4}to{opacity:.8}}
@keyframes rc-myco-spore{0%{transform:translate(0,-20px);opacity:0}20%{opacity:.6}100%{transform:translate(25px,160px);opacity:0}}`,
  render:p=>`<div class="myco-kicker"><span>MYCELIUM / EXCHANGE NETWORK</span><span>NOTHING GROWS ALONE</span></div><div class="myco-canopy">${svg(`<path d="M15 218Q36 40 197 20q181-50 347 8 130 45 157 193-84 78-345 58Q83 300 15 218Z" fill="#b54c36" stroke="#643b2a" stroke-width="4"/><path d="M15 218q332-86 686 3-117 110-346 59Q88 303 15 218Z" fill="#dfb77b"/><g class="myco-gill" stroke="#7b573a" stroke-width="1.5" fill="none">${repeat(28,i=>`<path d="M${25+i*24} ${215+Math.sin(i)*5}Q${150+i*12} 290 357 307"/>`)}</g><path d="M318 274q27 20 76 0l18 70h-109Z" fill="#e9d5a3" stroke="#956b45" stroke-width="3"/><g fill="#edc89b" opacity=".5">${[[89,146,12],[166,77,18],[278,46,12],[389,44,20],[509,78,15],[625,159,22],[73,193,9],[573,124,8]].map(([x,y,r])=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r!*.55}" transform="rotate(-20 ${x} ${y})"/>`).join('')}</g>`,'myco-cap','0 0 720 344')}${p.identity}</div><div class="myco-controls">${action('FOLLOW THE HYPHAE',['EXCHANGE NUTRIENTS','SEND OUT SPORES','FOLLOW THE HYPHAE'])}<span>A CAREER IS A NETWORK OF CONTRIBUTIONS</span></div>${p.summary}<div class="myco-network"><div class="myco-spores" aria-hidden="true">${repeat(14,i=>`<i style="left:${5+(i*71)%90}%;top:${(i*43)%80}%;--delay:-${i*.7}s"></i>`)}</div>${p.jobs.join('')}</div><div class="myco-underground"><div>${label('Fruiting body / project',p.project)}${label('Signs of life / proof',p.proof)}</div><div>${label('The shared substrate',p.skills)}${auxiliary(p,'Roots','Signals / languages')}</div></div><div class="myco-note">ABOVE GROUND, A FRAGMENT / BELOW, A WORLD</div>`,
};

export const WORLDS_A: readonly KineticWorld[] = [cat, steam, probe, voyager, engine, eniac, berry, jacquard, tide, mycelium];
