import { type KineticWorld, label, action, repeat } from './worlds-core.js';

function gear(cx: number, cy: number, r: number, teeth: number, fill: string, cls: string): string {
  const points = Array.from({ length: teeth * 4 }, (_, i) => {
    const a = i * Math.PI * 2 / (teeth * 4);
    const radius = i % 4 < 2 ? r : r * .84;
    return `${(cx + Math.cos(a) * radius).toFixed(2)},${(cy + Math.sin(a) * radius).toFixed(2)}`;
  }).join(' ');
  return `<g class="${cls}"><polygon points="${points}" fill="${fill}" stroke="#211a15" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="${r * .61}" fill="#302c27" stroke="#eccd82" stroke-width="3"/>${repeat(5, (i) => `<path d="M${cx} ${cy}l${Math.cos(i * 1.256) * r * .65} ${Math.sin(i * 1.256) * r * .65}" stroke="${fill}" stroke-width="11"/>`)}<circle cx="${cx}" cy="${cy}" r="9" fill="#100f0e" stroke="#dfbd75" stroke-width="4"/></g>`;
}

const screw = '<i class="wc-screw" aria-hidden="true"></i>';

export const WORLDS_C: readonly KineticWorld[] = [
  {
    id: 'kite-festival', name: 'Kite Festival', area: 'Play',
    formula: 'cut-paper sky protest × kite rigging × a career hung out in the wind',
    render: (p) => `<div class="kf-sky"><div class="kf-wind" aria-hidden="true">EAST / WEST / ANYWHERE</div><div class="kf-kites" aria-hidden="true">${repeat(3, (i) => `<div class="kf-kite kf-k${i}"><i></i><b></b><span>${['UP', 'UP', 'AWAY'][i]}</span></div>`)}</div><div class="kf-flyer">${p.identity}</div><div class="kf-control">${action('CHANGE THE WIND', ['WIND: CROSSCURRENT', 'WIND: UPLIFT', 'CHANGE THE WIND'])}</div></div>
      <div class="kf-ribbon">FLIGHT IS A COLLECTIVE EXPERIMENT</div><div class="kf-editorial">${p.summary}</div>
      <div class="kf-bunting">${p.jobs.map((job, i) => `<div class="kf-job kf-paper${i % 3}"><div class="kf-tie" aria-hidden="true"></div>${job}</div>`).join('')}</div>
      <div class="kf-big-poster">${label('Featured flight', p.project)}${label('Evidence in the air', p.proof)}</div>
      <div class="kf-ground">${label('Rigging / tools', p.skills)}${label('Where it began', p.education)}${label('Across borders', p.languages)}</div>`,
    css: `
&{background:#f2e9c9;color:#17253e;font-family:Georgia,serif;padding:16px 24px 30px;border:12px solid #eb5632}
& .world-summary{font:inherit}
& .kf-sky{min-height:390px;position:relative;background:#b7e4ee;isolation:isolate;border:3px solid #17253e;overflow:hidden}
& .kf-wind{font:bold 40px/1 'Arial Black',Arial,sans-serif;letter-spacing:-3px;position:absolute;top:16px;left:14px;color:#3f919f;white-space:nowrap;transform:rotate(-5deg)}
& .kf-kites{position:absolute;inset:0;z-index:-1}
& .kf-kite{position:absolute;top:60px;left:400px;width:170px;height:205px;animation:wc-kite-drift 5s ease-in-out infinite;transform-origin:50% 90%;filter:drop-shadow(8px 10px 0 #17355325)}
& .kf-kite i{position:absolute;inset:0;background:conic-gradient(from 40deg,#fae360 0 90deg,#e63e3b 90deg 180deg,#f28a94 180deg 270deg,#9d3668 270deg);clip-path:polygon(50% 0,100% 40%,50% 100%,0 40%)}
& .kf-kite i:after{content:'';position:absolute;left:50%;top:0;width:2px;height:100%;background:#1d2448;transform:rotate(0deg)}
& .kf-kite b{position:absolute;top:180px;left:85px;width:70px;height:210px;border-left:3px solid #192848;transform:rotate(-12deg);border-radius:50%}
& .kf-kite b:after{content:'';position:absolute;inset:10px 35px 0 -16px;background:repeating-linear-gradient(0deg,transparent 0 28px,#ee5030 28px 42px,transparent 42px 65px,#234799 65px 80px);clip-path:polygon(0 0,100% 8%,0 16%,100% 24%,0 32%,100% 40%,0 48%,100% 56%,0 64%,100% 72%,0 80%,100% 90%,0 100%)}
& .kf-kite span{position:absolute;top:70px;left:55px;font:bold 26px Arial;color:#17253e;transform:rotate(-10deg)}
& .kf-k1{left:535px;top:2px;width:120px;height:145px;animation-delay:-2s;filter:hue-rotate(95deg)}
& .kf-k1 span{left:37px;top:45px;font-size:18px}
& .kf-k1 b{top:130px;left:60px}
& .kf-k2{left:425px;top:185px;width:105px;height:128px;animation-delay:-3s;filter:hue-rotate(200deg)}
& .kf-k2 span{left:23px;top:40px;font-size:16px}
& .kf-k2 b{top:112px;left:52px}
& .kf-flyer{position:relative;margin:100px 265px 35px 20px;background:#fff3bf;padding:22px 18px;border:2px solid #17253e;box-shadow:8px 8px 0 #e84c31;transform:rotate(-3deg)}
& h1{font:bold 49px/.93 Georgia,serif;letter-spacing:-2px;color:#e44431}
& .world-role{font-style:italic;font-size:17px;margin-top:14px}
& .world-contact{font:10px/1.5 'Courier New',monospace;margin-top:10px}
& .kf-control{position:relative;text-align:right;margin:0 16px 16px}
& .world-action{background:#17253e;color:#ffe664;border:0;padding:11px 15px;font:bold 11px 'Courier New',monospace;box-shadow:4px 4px 0 #f05636}
& .kf-ribbon{background:#e84c31;color:#fff5cf;padding:12px;margin:14px -10px 8px;font:bold 22px Arial;letter-spacing:-.5px;transform:rotate(1deg);text-align:center}
& .kf-editorial{font:italic 16px/1.45 Georgia;padding:12px 18px;border-bottom:2px dotted #17253e}
& .kf-bunting{display:grid;grid-template-columns:1fr 1fr;gap:30px 22px;padding:40px 10px 24px;background:repeating-linear-gradient(0deg,transparent 0 119px,#17253e44 119px 121px,transparent 121px 239px)}
& .kf-job{position:relative;background:#fff9df;padding:20px 15px 15px;border:2px solid #17253e;box-shadow:5px 6px 0 #1b34522b;transform:rotate(-1deg)}
& .kf-job:nth-child(even){transform:rotate(1.5deg);margin-top:14px}
& .kf-paper1{background:#f9c0c2}& .kf-paper2{background:#d8e78a}
& .kf-tie{position:absolute;width:3px;height:34px;top:-34px;left:50%;background:#17253e}
& .kf-tie:after{content:'';position:absolute;bottom:-5px;left:-6px;border:7px solid #e84c31;border-radius:50%}
& .world-job-index{font:bold 34px/.9 Arial;color:#e34330;border-bottom:3px solid #17253e;margin-bottom:8px}
& .world-when{font:bold 10px 'Courier New',monospace;letter-spacing:1px}
& .world-job h3{font-size:17px;line-height:1.1;margin:6px 0}
& .kf-big-poster{padding:20px 25px;background:#244a8b;color:#ffedb7;transform:rotate(-1deg);border:5px double #ffedb7;margin:10px 10px 20px}
& h2{font:bold 23px/.95 Arial;text-transform:uppercase;margin:12px 0;color:inherit}
& .kf-ground{display:grid;grid-template-columns:1.6fr 1fr;gap:18px;border-top:8px solid #e84c31;padding:16px 10px 0}
& .kf-ground .world-section:first-child{grid-row:span 2}
&[data-world-state="1"] .kf-kites{transform:translateX(-65px) rotate(-12deg);transition:transform 1s}
&[data-world-state="2"] .kf-kites{transform:translateY(-50px) rotate(8deg);transition:transform 1s}
&[data-world-state="1"] .kf-sky{background:#e3bde8}&[data-world-state="2"] .kf-sky{background:#f2ce78}
@keyframes wc-kite-drift{0%,100%{transform:rotate(-10deg) translateY(0)}50%{transform:rotate(8deg) translateY(-16px)}}
`,
  },
  {
    id: 'clockmakers-bench', name: 'Clockmaker’s Bench', area: 'Craft',
    formula: 'eccentric escapement × open brass movement × a career winding through time',
    render: (p) => `<div class="cb-nameplate"><span class="cb-maker">THE HOROLOGICAL DEPARTMENT / OPEN MOVEMENT</span>${p.identity}</div>
      <div class="cb-movement">${screw}${screw}${screw}${screw}<svg class="cb-gears" viewBox="0 0 720 310" aria-hidden="true"><rect x="10" y="10" width="700" height="290" rx="30" fill="#38352d" stroke="#bea46d" stroke-width="3"/>${gear(165, 150, 128, 20, '#caa65c', 'cb-g1')}${gear(375, 95, 100, 16, '#a98a4b', 'cb-g2')}${gear(535, 200, 113, 18, '#e3c88c', 'cb-g3')}<g class="cb-pendulum"><path d="M367 20V249" stroke="#e9ce93" stroke-width="8"/><circle cx="367" cy="250" r="35" fill="#bd8b38" stroke="#f1d898" stroke-width="6"/></g><g><circle cx="165" cy="150" r="54" fill="#ede6ca" stroke="#4b321d" stroke-width="4"/>${repeat(12, (i) => `<text x="${165 + Math.sin(i * Math.PI / 6) * 42}" y="${155 - Math.cos(i * Math.PI / 6) * 42}" text-anchor="middle" fill="#302316" font-size="11" font-family="Georgia">${i || 12}</text>`)}<path class="cb-hand" d="M165 150V119" stroke="#382a1e" stroke-width="4"/><circle cx="165" cy="150" r="5" fill="#8c3024"/></g></svg><div class="cb-switch">${action('WIND THE MAINSPRING', ['ESCAPEMENT: RELEASED', 'TRAIN: REVERSED', 'WIND THE MAINSPRING'])}</div></div>
      <div class="cb-inscription">${p.summary}</div><div class="cb-roll"><div class="cb-roll-title">SERVICE HISTORY / CHRONOMETRIC RECORD</div>${p.jobs.map((j) => `<div class="cb-station">${j}</div>`).join('')}</div>
      <div class="cb-tray">${label('The principal movement', p.project)}${label('Calibration record', p.proof)}</div>
      <div class="cb-drawers">${label('Tools on the bench', p.skills)}${label('Apprenticeship / education', p.education)}${label('Dial inscriptions', p.languages)}</div>`,
    css: `
&{padding:23px 25px 32px;background:repeating-linear-gradient(4deg,#332c25 0 3px,#3c3126 3px 6px,#2d2923 6px 9px);color:#eee3c6;font-family:'Courier New',monospace;border:11px solid #1c1c19}
& .cb-nameplate{padding:20px 25px;background:linear-gradient(110deg,#d6bc7a,#f2dfaa 45%,#bc9d60);color:#31271d;border:4px double #45331e;box-shadow:0 5px 0 #191b17}
& .cb-maker{font:9px 'Courier New',monospace;letter-spacing:3px;border-bottom:1px solid #554126;display:block;padding-bottom:10px;margin-bottom:10px}
& h1{font:700 49px/.95 Georgia,serif;letter-spacing:-1.6px;text-shadow:0 1px #fff8dc}
& .world-role{font:italic 17px Georgia;margin:7px 0}
& .world-contact{font-size:10px}
& .cb-movement{position:relative;margin-top:18px;background:#262722;border:6px ridge #9c824b;border-radius:14px}
& .cb-gears{width:100%;display:block}
& .cb-g1,& .cb-g2,& .cb-g3{transform-box:fill-box;transform-origin:center;animation:wc-clock-turn 26s linear infinite}
& .cb-g2{animation-direction:reverse;animation-duration:20.8s}& .cb-g3{animation-duration:23.4s}
& .cb-pendulum{transform-origin:367px 20px;animation:wc-clock-tick 2s ease-in-out infinite}
& .cb-hand{transform-origin:165px 150px;animation:wc-clock-turn 18s linear infinite}
& .wc-screw{position:absolute;width:9px;height:9px;border-radius:50%;border:1px solid #1a1712;background:linear-gradient(45deg,#9b8e6c 45%,#211f17 45% 55%,#d4c99e 55%);z-index:1}
& .wc-screw:nth-child(1){left:7px;top:7px}& .wc-screw:nth-child(2){right:7px;top:7px}& .wc-screw:nth-child(3){left:7px;bottom:7px}& .wc-screw:nth-child(4){right:7px;bottom:7px}
& .cb-switch{text-align:right;padding:0 15px 14px}
& .world-action{background:#a8452e;color:#fff1cd;border:3px outset #cc8060;padding:11px 18px;font:bold 11px 'Courier New',monospace;box-shadow:0 4px 0 #140f0b}
& .cb-inscription .world-summary{font:inherit}
& .cb-inscription{padding:22px 28px;text-align:center;font:italic 17px/1.5 Georgia;color:#dbc398}
& .cb-roll{background:#f0e7cc;color:#392f22;border:1px solid #dac49b;padding:0 26px;box-shadow:inset 13px 0 #d9caa8,inset -13px 0 #d9caa8;position:relative}
& .cb-roll:before,& .cb-roll:after{content:'';position:absolute;top:0;bottom:0;width:5px;background:radial-gradient(circle,#443a2a 2px,transparent 2.5px) 0 0/5px 17px}
& .cb-roll:before{left:4px}& .cb-roll:after{right:4px}
& .cb-roll-title{font:bold 10px 'Courier New',monospace;letter-spacing:2px;border-bottom:3px double #50412a;padding:12px 0}
& .cb-station{padding:15px 0;border-bottom:1px solid #b9aa89}
& .world-job{display:grid;grid-template-columns:60px 1fr;gap:10px}
& .world-job-index{width:48px;height:48px;border:3px double #715b36;border-radius:50%;text-align:center;padding-top:8px;font:22px Georgia;color:#8b482d;background:#f9f1d6}
& .world-when{font:bold 10px 'Courier New',monospace;color:#8a452d;letter-spacing:1px}
& .world-job h3{font:700 19px/1.15 Georgia;margin:5px 0}
& .cb-tray{display:grid;grid-template-columns:1.3fr 1fr;gap:20px;border:5px ridge #7f6943;padding:20px;margin-top:18px;background:#1e211c}
& h2{font:700 16px Georgia;color:#e0c180;border-bottom:1px solid #8d784d;margin-bottom:12px;padding-bottom:7px}
& .cb-drawers{display:grid;grid-template-columns:1.4fr 1fr;gap:12px;margin-top:16px}
& .cb-drawers .world-section{border:1px solid #ae956a;padding:15px;background:#453d2e;box-shadow:inset 0 0 0 4px #332c22}
& .cb-drawers .world-section:first-child{grid-row:span 2}
&[data-world-state="1"] .cb-g1,&[data-world-state="1"] .cb-g2,&[data-world-state="1"] .cb-g3{animation-duration:8s}
&[data-world-state="1"] .cb-movement{background:#54432b;border-color:#e0bd6d}
&[data-world-state="2"] .cb-g1,&[data-world-state="2"] .cb-g3{animation-direction:reverse}
&[data-world-state="2"] .cb-g2{animation-direction:normal}
&[data-world-state="2"] .cb-movement{filter:sepia(.4) hue-rotate(12deg);border-color:#b95f3e}
@keyframes wc-clock-turn{to{transform:rotate(360deg)}}
@keyframes wc-clock-tick{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(12deg)}}
`,
  },
  {
    id: 'monsoon-observatory', name: 'Monsoon Observatory', area: 'Weather',
    formula: 'storm radar × shipping forecast × a paper weather chart slowly getting wet',
    render: (p) => `<div class="mo-station"><span class="mo-station-tag">MONSOON OBSERVATORY / FIELD RECEIVER 03</span><div class="mo-console"><div class="mo-radar"><div class="mo-sweep"></div><div class="mo-storm mo-storm1"></div><div class="mo-storm mo-storm2"></div><span class="mo-cross">+</span><span class="mo-north">N</span><span class="mo-range">WEATHER / NOT A SKILL SCORE</span></div><div class="mo-plate">${p.identity}</div></div><div class="mo-controls">${action('MOVE THE FRONT', ['FRONT: INCOMING', 'FRONT: PASSING', 'MOVE THE FRONT'])}<span aria-hidden="true">1013 / 1008 / 1002 / 998</span></div></div>
      <div class="mo-bulletin"><b>RAIN<br>INCOMING</b><div>${p.summary}</div></div>
      <div class="mo-chart" aria-hidden="true"><span>PLUVIOGRAPH / CONTINUOUS TRACE</span><svg viewBox="0 0 720 100"><path class="mo-rainline" d="M-30 70l30 0 8-40 8 40 20 0 15-55 15 55 25 0 10-25 10 25 30 0 20-60 20 60 30 0 10-45 10 45 30 0 15-30 15 30 20 0 20-55 20 55 25 0 10-20 10 20 30 0 18-48 18 48 30 0 18-60 18 60 30 0 18-25 18 25 30 0 18-45 18 45 30 0" fill="none" stroke="#e33d2c" stroke-width="3"/></svg></div>
      <div class="mo-observations"><div class="mo-strip-title">OBSERVATIONS / EXPERIENCE</div>${p.jobs.map((j) => `<div class="mo-report">${j}</div>`).join('')}</div>
      <div class="mo-folio">${label('Special bulletin', p.project)}${label('Instrument record', p.proof)}</div>
      <div class="mo-lower">${label('Equipment', p.skills)}${label('Training station', p.education)}${label('Transmission languages', p.languages)}</div>`,
    css: `
&{background:#e7e8d6;color:#142f37;padding:20px 23px 28px;font-family:'Courier New',monospace;border:10px solid #233d40}
& .mo-station{background:#223b3c;color:#e8f5bc;border:4px ridge #607475;box-shadow:0 6px 0 #102728}
& .mo-station-tag{display:block;padding:9px 15px;border-bottom:1px solid #9ead88;font:bold 10px 'Courier New',monospace;letter-spacing:2px}
& .mo-console{display:grid;grid-template-columns:310px 1fr;gap:18px;padding:20px 16px}
& .mo-radar{width:290px;height:290px;border:9px ridge #8a9580;border-radius:50%;position:relative;overflow:hidden;background:repeating-radial-gradient(circle,transparent 0 36px,#64a46655 37px 38px),linear-gradient(90deg,transparent 49.5%,#64a46666 49.5% 50.5%,transparent 50.5%),linear-gradient(0deg,transparent 49.5%,#64a46666 49.5% 50.5%,transparent 50.5%),#102b25;box-shadow:inset 0 0 40px #000}
& .mo-sweep{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 10deg,transparent 0 270deg,#a8e76b55 330deg,#c0fa87 359deg,transparent 360deg);animation:wc-monsoon-scan 9s linear infinite}
& .mo-storm{position:absolute;width:70px;height:110px;border-radius:47% 23% 60% 40%;background:radial-gradient(ellipse at 45% 48%,#f9ed4c 0 16%,#db7e3a 17% 24%,#8bc058 25% 40%,#7cbd7666 41% 65%,transparent 67%);transform:rotate(38deg);transition:transform 1s,left 1s,top 1s}
& .mo-storm1{left:40px;top:35px}& .mo-storm2{left:145px;top:135px;transform:rotate(-30deg) scale(.75)}
& .mo-cross{position:absolute;top:115px;left:125px;font:30px monospace;color:#d3ef98}
& .mo-north{position:absolute;top:10px;left:132px;font:bold 13px monospace}
& .mo-range{position:absolute;bottom:20px;left:55px;width:160px;font:8px monospace;text-align:center;letter-spacing:1px}
& .mo-plate{align-self:center;background:#d9e3c4;color:#1d3534;padding:18px;border:2px solid #afba9f;box-shadow:4px 4px 0 #091f23;transform:rotate(1deg)}
& h1{font:900 42px/.95 'Arial Black',Arial,sans-serif;letter-spacing:-2px;text-transform:uppercase}
& .world-role{font:bold 13px/1.3 'Courier New',monospace;border-block:1px solid #617264;padding:8px 0;margin:10px 0}
& .world-contact{font-size:9px;line-height:1.5}
& .mo-controls{display:flex;justify-content:space-between;align-items:center;padding:8px 15px 18px;gap:10px}
& .mo-controls span{font:10px monospace;letter-spacing:2px;color:#b6c79b}
& .world-action{padding:10px 15px;background:#e75932;color:#101f22;border:3px outset #f68b53;font:bold 11px 'Courier New',monospace}
& .mo-bulletin{display:grid;grid-template-columns:230px 1fr;gap:20px;align-items:center;margin:23px 0 14px}
& .mo-bulletin b{font:900 43px/.9 'Arial Black',Arial,sans-serif;letter-spacing:-3px;white-space:nowrap;color:#cf402d;transform:rotate(-5deg)}
& .mo-bulletin>div .world-summary{font:inherit}
& .mo-bulletin>div{font:italic 15px/1.45 Georgia;border-left:6px solid #263d40;padding-left:15px}
& .mo-chart{height:125px;overflow:hidden;border:2px solid #213b3e;background:repeating-linear-gradient(90deg,transparent 0 19px,#5d8b8055 19px 20px),repeating-linear-gradient(0deg,transparent 0 19px,#5d8b8055 19px 20px),#eff3dc;position:relative}
& .mo-chart span{position:absolute;top:7px;left:10px;font:8px monospace;letter-spacing:2px}
& .mo-chart svg{width:100%;height:100%;padding-top:12px}
& .mo-rainline{animation:wc-monsoon-trace 8s linear infinite}
& .mo-observations{margin-top:14px;border:2px solid #29494b;background:#f2efdc}
& .mo-strip-title{padding:9px 13px;background:#263f41;color:#eef4cb;font:bold 11px monospace;letter-spacing:2px}
& .mo-report{padding:14px 16px;border-bottom:1px dashed #6b8275}
& .world-job{display:grid;grid-template-columns:58px 1fr;gap:12px}
& .world-job-index{font:900 36px Arial;color:#d34631;line-height:1;border-right:3px solid #2b4547}
& .world-when{font:bold 10px 'Courier New',monospace;letter-spacing:2px;color:#c4402b}
& .world-job h3{font:bold 16px Arial;line-height:1.2;margin:6px 0}
& .mo-folio{display:grid;grid-template-columns:1.2fr 1fr;gap:20px;padding:20px 0;border-bottom:5px solid #263f41}
& .mo-folio .world-section{background:#e1dabc;border:1px solid #b7b794;padding:14px;box-shadow:3px 4px 0 #b7ba9f}
& h2{font:900 18px/1 Arial;text-transform:uppercase;border-bottom:3px solid #29454a;padding-bottom:7px;margin-bottom:10px;color:#223b3c}
& .mo-lower{display:grid;grid-template-columns:1.4fr 1fr;gap:15px;padding-top:20px}
& .mo-lower .world-section:first-child{grid-row:span 2}
&[data-world-state="1"] .mo-storm1{left:110px;top:110px;transform:rotate(80deg) scale(1.5)}
&[data-world-state="1"] .mo-storm2{left:30px;top:70px;transform:rotate(20deg) scale(1.2)}
&[data-world-state="2"] .mo-storm1{left:180px;top:30px;transform:rotate(140deg) scale(.9)}
&[data-world-state="2"] .mo-storm2{left:100px;top:10px;transform:rotate(100deg) scale(.6)}
&[data-world-state="1"] .mo-chart{background-color:#f6d78f}&[data-world-state="2"] .mo-chart{background-color:#c7e4dc}
@keyframes wc-monsoon-scan{to{transform:rotate(360deg)}}
@keyframes wc-monsoon-trace{from{transform:translateX(0)}to{transform:translateX(-110px)}}
`,
  },
  {
    id: 'submarine-watch', name: 'Submarine Watch', area: 'Transport',
    formula: 'submarine bulkhead × glowing periscope × a watch log from below the surface',
    render: (p) => `<div class="sw-bulkhead"><div class="sw-id">${p.identity}</div><div class="sw-port"><div class="sw-water"><div class="sw-landscape"></div><div class="sw-sub" aria-hidden="true"><i></i><b></b></div>${repeat(10, (i) => `<i class="sw-bubble" style="--i:${i};left:${10 + i * 8}%" aria-hidden="true"></i>`)}<div class="sw-reticle" aria-hidden="true"></div><span class="sw-viewfinder" aria-hidden="true">PERISCOPE / OPTICAL WATCH</span></div>${repeat(12, (i) => `<i class="sw-bolt" style="--a:${i * 30}deg" aria-hidden="true"></i>`)}</div><div class="sw-dials" aria-hidden="true">${['DEPTH', 'TRIM', 'BALLAST'].map((t, i) => `<div class="sw-dial"><i style="--r:${-40 + i * 38}deg"></i><b>${t}</b></div>`).join('')}</div><div class="sw-control">${action('FLOOD THE BALLAST', ['DIVE: DEEP WATER', 'SURFACE: DAYLIGHT', 'FLOOD THE BALLAST'])}</div></div>
      <div class="sw-signal"><b>RECEIVED / PERSONAL TRANSMISSION</b>${p.summary}${label('Signal payload', p.project)}</div>
      <div class="sw-book"><h2>THE WATCH BOOK</h2>${p.jobs.map((j) => `<div class="sw-watch">${j}</div>`).join('')}${label('Evidence recovered', p.proof)}</div>
      <div class="sw-lockers">${label('Equipment locker', p.skills)}${label('Training record', p.education)}${label('Signal languages', p.languages)}</div>`,
    css: `
&{background:#4b574c;color:#e5e4c9;padding:22px 26px 30px;border:12px ridge #75806c;font-family:'Courier New',monospace;background-image:repeating-linear-gradient(90deg,transparent 0 182px,#152c2444 182px 185px)}
& .sw-bulkhead{background:linear-gradient(90deg,#617361,#3b5043 42%,#59715e);border:4px solid #203a31;border-radius:30px;padding:20px 25px;box-shadow:inset 0 0 0 2px #89957a,inset 0 0 35px #172c26}
& .sw-id{text-align:center;padding:0 0 15px;border-bottom:2px solid #9ba384}
& h1{font:900 48px/.9 'Arial Black',Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;color:#e5e4cb;text-shadow:2px 2px #192d24}
& .world-role{font-size:14px;letter-spacing:2px;margin:12px 0 8px;color:#d6d6b5}
& .world-contact{font-size:10px;line-height:1.6}
& .sw-port{position:relative;width:460px;height:270px;border:22px ridge #9ca688;border-radius:50%;margin:22px auto 15px;background:#071d22;box-shadow:0 8px 15px #10241d,inset 0 0 0 3px #142922}
& .sw-water{position:absolute;inset:0;border-radius:50%;overflow:hidden;background:linear-gradient(#456e74,#153e55 50%,#071e37);transition:background 1s}
& .sw-landscape{position:absolute;bottom:-30px;left:-20px;width:110%;height:110px;background:#071727;clip-path:polygon(0 50%,15% 30%,24% 40%,38% 0,49% 55%,65% 30%,76% 47%,100% 12%,100% 100%,0 100%);transition:transform 1s}
& .sw-reticle{position:absolute;inset:15%;border:1px solid #b3e6c577;border-radius:50%;background:linear-gradient(90deg,transparent 49.7%,#e3f0ce 49.7% 50.3%,transparent 50.3%),linear-gradient(0deg,transparent 49.7%,#e3f0ce 49.7% 50.3%,transparent 50.3%)}
& .sw-reticle:after{content:'';position:absolute;inset:20%;border:1px dashed #e4edb1;border-radius:50%;animation:wc-sub-scan 18s linear infinite}
& .sw-sub{position:absolute;top:40%;left:23%;width:190px;height:47px;background:#a5bfaf;border-radius:50% 40% 40% 50%;border-bottom:9px solid #688c85;animation:wc-sub-cruise 9s ease-in-out infinite;filter:drop-shadow(0 0 14px #b0cdb76b)}
& .sw-sub:before{content:'';position:absolute;top:-20px;left:88px;width:35px;height:22px;background:#a5bfaf;border-radius:7px 12px 0 0}
& .sw-sub:after{content:'';position:absolute;right:-18px;top:-8px;width:30px;height:60px;background:#74988c;clip-path:polygon(0 34%,100% 0,100% 100%,0 65%)}
& .sw-sub i{position:absolute;top:-38px;left:101px;width:8px;height:26px;background:#abc7b5;border-top:5px solid #cfdbc1}
& .sw-sub b{position:absolute;left:25px;top:17px;width:110px;height:6px;border-block:1px solid #315b5b;background:repeating-linear-gradient(90deg,transparent 0 15px,#305b60 15px 20px)}
& .sw-viewfinder{position:absolute;bottom:25px;left:95px;font:9px 'Courier New',monospace;letter-spacing:2px;color:#c3dfbd}
& .sw-bolt{position:absolute;left:calc(50% - 6px);top:calc(50% - 6px);width:12px;height:12px;background:linear-gradient(45deg,#bdc1a2 43%,#243a2c 43% 57%,#929b80 57%);border:1px solid #22392b;border-radius:50%;transform:rotate(var(--a)) translateY(-135px)}
& .sw-bubble{position:absolute;bottom:-12px;width:calc(3px + var(--i)*.7px);height:calc(3px + var(--i)*.7px);border:1px solid #c1e5d58c;border-radius:50%;animation:wc-sub-bubble calc(4s + var(--i)*.5s) linear infinite;animation-delay:calc(var(--i)*-.7s)}
& .sw-dials{display:flex;gap:40px;justify-content:center}
& .sw-dial{width:78px;height:78px;border:6px ridge #8f9e82;border-radius:50%;position:relative;background:repeating-conic-gradient(#3d4a3d 0 2deg,#dedcc1 2deg 30deg);box-shadow:0 3px 3px #183225}
& .sw-dial:before{content:'';position:absolute;inset:8px;background:#dedcc1;border-radius:50%}
& .sw-dial i{position:absolute;width:3px;height:24px;background:#bd4837;top:12px;left:30px;transform-origin:50% 100%;transform:rotate(var(--r));transition:transform 1s}
& .sw-dial b{position:absolute;bottom:11px;left:0;width:100%;text-align:center;font:7px 'Courier New',monospace;color:#213c2f}
& .sw-control{text-align:center;margin-top:17px}
& .world-action{padding:10px 23px;border:3px outset #b8bca0;background:#b6b998;color:#1a3028;font:bold 11px monospace;letter-spacing:1px}
& .sw-signal .world-summary{font:inherit}
& .sw-signal{margin:20px 6px;padding:18px 24px;background:#122e27;color:#c3e8b7;border-inline:8px solid #263e31;font:12px/1.5 'Courier New',monospace}
& .sw-signal>b{display:block;border-bottom:1px dashed #9abe8e;padding-bottom:7px;margin-bottom:10px;font-size:10px;letter-spacing:1px}
& .sw-book{background:#eee7cb;color:#253b32;padding:22px 27px;border-left:14px solid #252f26;box-shadow:8px 8px 0 #26392c;transform:rotate(-.5deg)}
& h2{font:bold 17px Georgia;letter-spacing:1px;border-bottom:3px double currentColor;padding-bottom:7px;margin-bottom:12px;color:inherit}
& .sw-watch{border-bottom:1px solid #a6ad8f;padding:14px 0}
& .world-job{display:grid;grid-template-columns:43px 1fr;gap:12px}
& .world-job-index{font:bold 28px Georgia;color:#8b4b35}
& .world-when{font:bold 10px monospace;border-bottom:1px dotted #687b60;padding-bottom:4px}
& .world-job h3{font:bold 18px/1.2 Georgia;margin:6px 0}
& .sw-lockers{margin-top:25px;display:grid;grid-template-columns:1.4fr 1fr;gap:12px}
& .sw-lockers .world-section{border:3px ridge #8f9d7e;padding:15px;background:#354d3e;border-radius:6px}
& .sw-lockers .world-section:first-child{grid-row:span 2}
&[data-world-state="1"] .sw-water{background:linear-gradient(#14263c,#080e28 70%,#020611)}
&[data-world-state="1"] .sw-landscape{transform:translateY(30px)}
&[data-world-state="1"] .sw-dial i{transform:rotate(calc(var(--r) + 90deg))}
&[data-world-state="2"] .sw-water{background:linear-gradient(#e8c384 0 27%,#79b1ac 28%,#477d83 75%,#30545b)}
&[data-world-state="2"] .sw-landscape{transform:translateY(70px)}
&[data-world-state="2"] .sw-dial i{transform:rotate(calc(var(--r) - 45deg))}
@keyframes wc-sub-scan{to{transform:rotate(360deg)}}
@keyframes wc-sub-cruise{0%,100%{transform:translate(-13px,3px) rotate(-2deg)}50%{transform:translate(16px,-7px) rotate(2deg)}}
@keyframes wc-sub-bubble{to{transform:translateY(-230px)}}
`,
  },
  {
    id: 'seed-vault', name: 'Seed Vault', area: 'Nature',
    formula: 'cryogenic seed bank × speculative vending wall × work waiting to germinate',
    render: (p) => `<div class="sv-head"><div class="sv-serial">SEED VAULT / PLEASE KEEP THE FUTURE COOL</div>${p.identity}<div class="sv-window" aria-hidden="true"><div class="sv-frost"></div>${repeat(7, (i) => `<div class="sv-vial" style="--i:${i}"><b>${String(i + 1).padStart(2, '0')}</b><div class="sv-seed"></div><div class="sv-stem"><i></i><i></i><i></i></div><span></span></div>`)}</div><div class="sv-console">${action('THAW A DRAWER', ['GERMINATION: AWAKE', 'CANOPY: RELEASED', 'THAW A DRAWER'])}<span aria-hidden="true">PRESERVE / GROW / BEGIN AGAIN</span></div></div>
      <div class="sv-note">${p.summary}</div><div class="sv-packets">${p.jobs.map((j, i) => `<div class="sv-packet"><div class="sv-packet-top" aria-hidden="true"><span>ACCESSION / ${String(i + 1).padStart(3, '0')}</span><svg viewBox="0 0 140 70"><path d="M70 65V25M70 45Q18 52 26 13Q64 7 70 45M70 32Q115 41 114 5Q78 1 70 32" fill="none" stroke="currentColor" stroke-width="3"/>${repeat(8, (s) => `<circle cx="${13 + s * 16}" cy="60" r="2" fill="currentColor"/>`)}</svg></div>${j}</div>`).join('')}</div>
      <div class="sv-master">${label('The living collection', p.project)}${label('Viability record', p.proof)}</div>
      <div class="sv-inventory">${label('Stored capabilities', p.skills)}${label('Provenance', p.education)}${label('Label languages', p.languages)}</div>`,
    css: `
&{background:#dcece4;color:#173b36;padding:20px 23px 30px;font-family:'Courier New',monospace;border-top:14px solid #f16b2f;background-image:linear-gradient(90deg,#7bb6a629 1px,transparent 1px),linear-gradient(#7bb6a629 1px,transparent 1px);background-size:24px 24px}
& .sv-head{border:3px solid #215047;background:#f1faed;padding:19px 20px 0;box-shadow:8px 8px 0 #a3c6b6}
& .sv-serial{font:bold 10px monospace;letter-spacing:2px;border-block:1px solid #367568;padding:7px 0;margin-bottom:15px}
& h1{font:900 58px/.91 'Arial Black',Arial,sans-serif;letter-spacing:-3px;color:#164d3c;text-transform:uppercase}
& .world-role{font:700 16px Arial;margin-top:9px;color:#c44c23}
& .world-contact{font-size:10px;line-height:1.5;margin-top:10px}
& .sv-window{height:210px;display:flex;align-items:center;justify-content:space-around;gap:10px;background:#093b3a;border:9px ridge #b2d6c5;margin:20px -8px 0;position:relative;overflow:hidden}
& .sv-vial{width:65px;height:150px;background:linear-gradient(90deg,#9ae6d033,#dafff37c 30%,#63bdac33);border:2px solid #c0eee099;border-radius:8px 8px 22px 22px;position:relative;z-index:1;box-shadow:inset 8px 0 8px #d3fff22b,0 0 15px #052a21}
& .sv-vial:before{content:'';position:absolute;top:-6px;left:-5px;width:71px;height:18px;border:2px solid #0c3a36;background:repeating-linear-gradient(90deg,#c7d9bd 0 4px,#84b09a 4px 6px)}
& .sv-vial b{position:absolute;top:20px;left:8px;font:9px monospace;color:#d5efd6}
& .sv-vial>span{position:absolute;bottom:16px;left:0;width:100%;height:30px;background:#d9e8c5;opacity:.75;border-block:1px solid #517d65}
& .sv-seed{position:absolute;bottom:26px;left:24px;width:18px;height:26px;border-radius:70% 20% 65% 30%;background:#e8b36b;transform:rotate(-22deg);box-shadow:inset 4px 1px #946536}
& .sv-stem{height:75px;width:3px;background:#a4df6d;position:absolute;bottom:43px;left:31px;transform:scaleY(.18);transform-origin:bottom;transition:transform 1.5s;z-index:2;animation:wc-seed-sway 5s ease-in-out infinite;animation-delay:calc(var(--i)*-.6s)}
& .sv-stem i{position:absolute;top:20px;left:0;width:22px;height:13px;background:#9cda65;border-radius:0 90% 0 90%;transform:rotate(-28deg)}
& .sv-stem i:nth-child(2){top:43px;left:-20px;transform:rotate(15deg)}
& .sv-stem i:nth-child(3){top:0;left:-15px;width:18px;height:20px;transform:rotate(-10deg);background:#d3ed8e}
& .sv-frost{position:absolute;inset:-40px;background:repeating-linear-gradient(115deg,transparent 0 50px,#b7e7de3d 51px 53px,transparent 54px 90px),radial-gradient(ellipse at 20% 50%,#cdf3df88,transparent 55%);animation:wc-seed-fog 12s ease-in-out infinite;z-index:2;pointer-events:none}
& .sv-console{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:16px 0}
& .sv-console>span{font:8px monospace;letter-spacing:1px;color:#376e5d}
& .world-action{background:#ed773b;color:#113d34;padding:11px 15px;border:2px solid #164c3b;box-shadow:3px 3px 0 #1a5043;font:bold 10px monospace}
& .sv-note .world-summary{font:inherit}
& .sv-note{padding:28px 22px 16px;font:italic 16px/1.45 Georgia;color:#234f3e}
& .sv-packets{display:grid;grid-template-columns:1fr 1fr;gap:20px;padding:10px 7px 20px}
& .sv-packet{padding:14px 16px 18px;background:#f1ead0;border:1px solid #54775c;box-shadow:4px 5px 0 #49795a3b;border-top:10px solid #d9dcc1;position:relative}
& .sv-packet:nth-child(3n+2){background:#e0ebc4;border-top-color:#bfd09d}
& .sv-packet:nth-child(3n){background:#f1d9b7;border-top-color:#e4ba8c}
& .sv-packet-top{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #356447;padding-bottom:5px;margin-bottom:12px;color:#31684c}
& .sv-packet-top span{font:bold 9px monospace;width:90px;letter-spacing:1px}
& .sv-packet-top svg{width:110px;height:55px}
& .world-job-index{display:none}
& .world-when{font:bold 10px monospace;color:#9c4728}
& .world-job h3{font:bold 20px/1.05 Georgia;margin:7px 0}
& .sv-master{border:4px double #2a6046;padding:20px 24px;background:#184a38;color:#e3edc8}
& .sv-master h2{color:#d0e68c;border-color:#adc37c}
& h2{font:bold 18px/1.1 'Courier New',monospace;text-transform:uppercase;color:#204c3b;margin:10px 0;border-bottom:2px solid #628971;padding-bottom:7px}
& .sv-inventory{display:grid;grid-template-columns:1.4fr 1fr;gap:16px;margin-top:24px;padding:18px;background:#eff3da;border-block:7px solid #d9ab62}
& .sv-inventory .world-section:first-child{grid-row:span 2}
&[data-world-state="1"] .sv-stem{height:90px;transform:scaleY(.8);animation-name:wc-seed-grown}
&[data-world-state="1"] .sv-frost{opacity:.4}
&[data-world-state="2"] .sv-stem{height:120px;transform:scaleY(1);animation-name:wc-seed-grown}
&[data-world-state="2"] .sv-stem i{width:33px;height:21px;background:#cced5b}
&[data-world-state="2"] .sv-window{background:#4d733b}&[data-world-state="2"] .sv-frost{opacity:.15}
@keyframes wc-seed-fog{0%,100%{transform:translateX(-25px)}50%{transform:translateX(25px)}}
@keyframes wc-seed-sway{0%,100%{transform:scaleY(.18) rotate(-6deg)}50%{transform:scaleY(.18) rotate(8deg)}}
@keyframes wc-seed-grown{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(8deg)}}
`,
  },
  {
    id: 'pottery-kiln', name: 'Pottery Kiln', area: 'Craft',
    formula: 'glowing kiln cross-section × revolving wet clay × a wall of maker’s test tiles',
    render: (p) => `<div class="pk-title"><span>AN EXPERIMENT IN FIRING / NOT ALL WORK COMES OUT THE SAME</span>${p.identity}</div><div class="pk-furnace"><div class="pk-bricks" aria-hidden="true"></div><div class="pk-mouth"><div class="pk-fire" aria-hidden="true"></div><div class="pk-pot" aria-hidden="true"><div class="pk-pot-rim"></div><div class="pk-pot-line"></div></div><div class="pk-wheel" aria-hidden="true"></div></div><div class="pk-fire-label" aria-hidden="true">HANDLE WITH INTENTION</div></div><div class="pk-control">${action('TURN THE POTTER’S WHEEL', ['PROFILE: WIDE VESSEL', 'PROFILE: TALL VESSEL', 'TURN THE POTTER’S WHEEL'])}</div>
      <div class="pk-slab">${p.summary}</div><div class="pk-tiles">${p.jobs.map((j, i) => `<div class="pk-tile pk-glaze${i % 4}"><div class="pk-tile-stamp" aria-hidden="true">TEST TILE / ${String(i + 1).padStart(2, '0')}</div>${j}</div>`).join('')}</div>
      <div class="pk-masterwork">${label('From the wheel', p.project)}${label('Firing notes', p.proof)}</div><div class="pk-shelf">${label('Materials / tools', p.skills)}${label('Learning the craft', p.education)}${label('Marks / languages', p.languages)}</div>`,
    css: `
&{padding:20px 28px 32px;background:#eab574;color:#3c231d;font-family:Georgia,serif;border:12px solid #713e2f;background-image:radial-gradient(#a66c4055 .8px,transparent 1px);background-size:7px 7px}
& .pk-title{text-align:center;padding:14px 20px 22px;color:#572d23;border-bottom:5px solid #743d2a}
& .pk-title>span{display:block;font:9px 'Courier New',monospace;letter-spacing:1px;margin-bottom:14px}
& h1{font:900 57px/.95 Georgia,serif;letter-spacing:-3px;text-transform:uppercase;transform:rotate(-2deg)}
& .world-role{font:italic 18px Georgia;margin:12px 0 9px}
& .world-contact{font:11px/1.5 'Courier New',monospace}
& .pk-furnace{height:330px;position:relative;border-radius:180px 180px 0 0;margin:22px 42px 0;overflow:hidden;border:12px solid #774432;background:#ba6940;box-shadow:10px 9px 0 #61382b44}
& .pk-bricks{position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent 0 34px,#63392a 34px 40px),repeating-linear-gradient(90deg,transparent 0 72px,#63392a 72px 78px);transform:scale(1.1)}
& .pk-mouth{position:absolute;inset:45px 46px 0;background:radial-gradient(ellipse at 50% 80%,#ffc158,#d6552b 45%,#7a2c27 74%);border-radius:150px 150px 0 0;border:8px solid #572f27;overflow:hidden}
& .pk-fire{position:absolute;inset:40px -25px -20px;background:repeating-conic-gradient(from 10deg at 50% 100%,#f4ad4288 0 8deg,transparent 8deg 20deg);filter:blur(8px);animation:wc-pottery-heat 4.5s ease-in-out infinite;transform-origin:50% 100%}
& .pk-pot{width:190px;height:180px;position:absolute;left:calc(50% - 95px);bottom:30px;background:linear-gradient(90deg,#79482f,#d39c54 22%,#f3c77b 45%,#b67a40 75%,#62382d);border-radius:40% 40% 35% 35%;clip-path:polygon(24% 0,76% 0,69% 10%,70% 20%,95% 40%,100% 60%,91% 90%,70% 100%,30% 100%,9% 90%,0 60%,5% 40%,30% 20%,31% 10%);transition:clip-path 1s,width 1s,height 1s,left 1s}
& .pk-pot:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent 0 10px,#43251f55 11px 13px);opacity:.45}
& .pk-pot-line{position:absolute;inset:50px -10px 50px;background:repeating-linear-gradient(90deg,#5c392b 0 5px,transparent 5px 28px);transform:skewY(8deg);animation:wc-pottery-slip 5s linear infinite;opacity:.4}
& .pk-pot-rim{width:100%;height:20px;background:#f6cd89;border:8px solid #895132;border-radius:50%;position:absolute;top:-5px}
& .pk-wheel{height:25px;width:240px;border-radius:50%;position:absolute;left:calc(50% - 120px);bottom:10px;background:repeating-conic-gradient(#5a3c2e 0 12deg,#9c6740 12deg 28deg);border:4px solid #39261e;animation:wc-pottery-wheel 2s linear infinite;transform:scaleY(.35)}
& .pk-fire-label{position:absolute;left:0;bottom:0;width:100%;height:18px;background:#603c2b;text-align:center;color:#e8bb7a;font:8px monospace;letter-spacing:2px}
& .pk-control{text-align:center;margin:18px 0 12px}
& .world-action{font:bold 11px 'Courier New',monospace;letter-spacing:1px;padding:11px 17px;color:#f6d794;background:#4d3026;border:3px double #d49b59;box-shadow:3px 3px 0 #ae7346}
& .pk-slab .world-summary{font:inherit}
& .pk-slab{padding:14px 30px;font:italic 17px/1.5 Georgia;text-align:center;border-block:2px solid #78412c;margin:18px 10px}
& .pk-tiles{display:grid;grid-template-columns:1fr 1fr;gap:22px;padding:12px 7px 20px}
& .pk-tile{border:7px solid #764a33;background:#e8ca8e;padding:15px 14px;border-radius:6px 15px 9px 6px;box-shadow:5px 6px 0 #643e2c55;transform:rotate(-1deg)}
& .pk-tile:nth-child(even){transform:rotate(1deg)}
& .pk-glaze1{background:#b7b58e;border-color:#667c68;color:#263f36}& .pk-glaze2{background:#dcbfa9;border-color:#97543d;color:#4d2b24}& .pk-glaze3{background:#c7d1c0;border-color:#577c73;color:#29483c}
& .pk-tile-stamp{font:9px monospace;letter-spacing:1px;border-bottom:1px solid currentColor;padding-bottom:7px;margin-bottom:10px}
& .world-job-index{display:none}
& .world-when{font:bold 10px 'Courier New',monospace}
& .world-job h3{font:bold 19px/1.1 Georgia;margin:7px 0}
& .pk-masterwork{padding:22px 26px;background:#663c2d;color:#f1d29b;border:7px double #b97d49;border-radius:16px 6px 26px 6px;margin:8px 4px 18px}
& h2{font:700 22px/1 Georgia;margin:12px 0;border-bottom:2px solid currentColor;padding-bottom:7px}
& .pk-shelf{display:grid;grid-template-columns:1.4fr 1fr;gap:18px;border-bottom:12px solid #68412c;padding:8px 12px 22px;background:#eacb95}
& .pk-shelf .world-section:first-child{grid-row:span 2}
&[data-world-state="1"] .pk-pot{width:250px;height:140px;left:calc(50% - 125px);clip-path:polygon(5% 0,95% 0,100% 20%,90% 70%,72% 100%,28% 100%,10% 70%,0 20%)}
&[data-world-state="2"] .pk-pot{width:135px;height:200px;left:calc(50% - 67px);clip-path:polygon(30% 0,70% 0,64% 35%,90% 52%,100% 85%,80% 100%,20% 100%,0 85%,10% 52%,36% 35%)}
&[data-world-state="1"] .pk-mouth{background:radial-gradient(ellipse at 50% 80%,#f7cf65,#bf6735 55%,#6f3528)}
&[data-world-state="2"] .pk-mouth{background:radial-gradient(ellipse at 50% 80%,#f4e3ad,#df7542 45%,#943f2c 75%)}
@keyframes wc-pottery-heat{0%,100%{transform:scale(1) rotate(-3deg);opacity:.6}50%{transform:scale(1.15) rotate(4deg);opacity:1}}
@keyframes wc-pottery-slip{to{transform:translateX(28px) skewY(8deg)}}
@keyframes wc-pottery-wheel{to{transform:scaleY(.35) rotate(360deg)}}
`,
  },
  {
    id: 'letterpress-specimen', name: 'Letterpress Specimen', area: 'Print',
    formula: 'misregistered type specimen × travelling ink roller × a career locked into the chase',
    render: (p) => `<div class="lp-chase"><div class="lp-corners" aria-hidden="true">${repeat(4, () => '<i></i>')}</div><div class="lp-printer">A WORKING PROOF / PULL ANOTHER IMPRESSION</div><div class="lp-sheet">${p.identity}</div><div class="lp-cylinder" aria-hidden="true"><span>TYPE / INK / PRESS / TYPE / INK / PRESS</span></div><div class="lp-impression" aria-hidden="true"><b>Aa</b><strong>01<br>23</strong><i>!</i><em>WORK<br>IN TYPE</em></div><div class="lp-control">${action('PULL THE PRESS', ['IMPRESSION: CYAN SHIFT', 'IMPRESSION: DOUBLE STRIKE', 'PULL THE PRESS'])}</div></div>
      <div class="lp-deck">${p.summary}</div><div class="lp-work"><h2>EXPERIENCE<br><span>SET IN MOVABLE TYPE</span></h2>${p.jobs.map((j, i) => `<div class="lp-slug lp-slug${i % 3}">${j}</div>`).join('')}</div>
      <div class="lp-feature">${label('The large form', p.project)}${label('Proof before publication', p.proof)}</div><div class="lp-cases">${label('A case of tools', p.skills)}${label('Type foundry / education', p.education)}${label('More than one alphabet', p.languages)}</div>`,
    css: `
&{padding:21px 25px 30px;background:#e9e4d4;color:#181a19;font-family:Georgia,serif;border:12px solid #252624;background-image:radial-gradient(#77705d33 .8px,transparent 1px);background-size:5px 5px}
& .lp-chase{position:relative;border:9px ridge #5d6059;background:#eae7d6;padding:18px 17px 13px;overflow:hidden}
& .lp-printer{font:bold 10px 'Courier New',monospace;letter-spacing:2px;background:#222522;color:#f2eedb;padding:8px;margin-bottom:18px}
& .lp-sheet{position:relative;z-index:1;transform:rotate(-2deg);padding:0 8px 17px;transition:transform .8s}
& h1{font:900 76px/.84 'Arial Black',Arial,sans-serif;letter-spacing:-6px;text-transform:uppercase;color:#181a19;text-shadow:3px 0 #db4b3e,-3px 2px #3e9fa2;mix-blend-mode:multiply;transition:text-shadow .8s}
& .world-role{font:700 23px/.95 Georgia;margin:14px 0 12px;letter-spacing:-.8px;border-block:3px solid #202320;padding:8px 0}
& .world-contact{font:11px/1.4 'Courier New',monospace}
& .lp-cylinder{height:40px;margin:0 -18px;background:linear-gradient(#141713,#8c8d7b 18%,#e5e5cc 43%,#7b7e6e 64%,#1a1e17);border-block:3px solid #20261f;box-shadow:0 9px 0 #272f2044;overflow:hidden;position:relative;z-index:2;transition:transform .8s}
& .lp-cylinder span{display:block;font:bold 17px/.9 'Courier New',monospace;letter-spacing:6px;text-align:center;color:#1b2518;animation:wc-press-roller 4s linear infinite;opacity:.7}
& .lp-impression{display:flex;align-items:center;justify-content:space-around;gap:10px;padding:25px 8px 16px;line-height:.8;border-bottom:5px solid #202320;background:linear-gradient(105deg,transparent 0 45%,#d44633 45% 69%,transparent 69%)}
& .lp-impression b{font:900 116px/.8 Georgia;letter-spacing:-13px;transform:rotate(5deg)}
& .lp-impression strong{font:900 48px/.78 'Courier New',monospace;transform:rotate(-5deg);color:#2c8b96}
& .lp-impression i{font:900 150px/.7 Georgia;transform:rotate(12deg);color:#eedbb8}
& .lp-impression em{font:900 36px/.9 Arial;font-style:normal;letter-spacing:-2px;transform:rotate(-7deg)}
& .lp-control{position:relative;text-align:right;margin-top:12px;z-index:3}
& .world-action{padding:10px 14px;border:3px solid #252923;background:#d44531;color:#fff0da;font:bold 11px 'Courier New',monospace;box-shadow:4px 4px 0 #242922}
& .lp-corners i{position:absolute;width:30px;height:30px;border:3px solid #d34232;z-index:4;pointer-events:none}
& .lp-corners i:nth-child(1){left:5px;top:5px;border-right:0;border-bottom:0}& .lp-corners i:nth-child(2){right:5px;top:5px;border-left:0;border-bottom:0}& .lp-corners i:nth-child(3){left:5px;bottom:5px;border-right:0;border-top:0}& .lp-corners i:nth-child(4){right:5px;bottom:5px;border-left:0;border-top:0}
& .lp-deck .world-summary{font:inherit}
& .lp-deck{padding:22px 6px;font:bold 20px/1.3 Georgia;border-bottom:2px solid #202320}
& .lp-work{padding-top:14px}
& .lp-work>h2{font:900 43px/.8 'Arial Black',Arial,sans-serif;letter-spacing:-2px;border-bottom:8px solid #252923;padding-bottom:13px;margin:0 0 15px}
& .lp-work>h2 span{font:10px 'Courier New',monospace;letter-spacing:4px}
& .lp-slug{background:#252923;color:#eee9d5;padding:16px 18px;margin:0 20px 15px 0;box-shadow:5px 5px 0 #d44831;transform:rotate(-.6deg)}
& .lp-slug1{background:#d64935;color:#f9ebcd;margin:0 0 15px 35px;box-shadow:-5px 5px 0 #273029;transform:rotate(.5deg)}
& .lp-slug2{background:#2a8990;color:#f5edcb;margin:0 12px 15px 12px;box-shadow:5px 5px 0 #26312c;transform:rotate(-1deg)}
& .world-job{display:grid;grid-template-columns:65px 1fr;gap:14px}
& .world-job-index{font:900 57px/.9 'Arial Black',Arial,sans-serif;letter-spacing:-4px;border-right:4px solid currentColor}
& .world-when{font:bold 10px 'Courier New',monospace;letter-spacing:2px}
& .world-job h3{font:700 22px/1.02 Georgia;margin:7px 0}
& .lp-feature{display:grid;grid-template-columns:1.4fr 1fr;gap:19px;padding:20px 0;border-block:7px solid #252923;margin-top:25px}
& h2{font:900 25px/.9 Arial;text-transform:uppercase;letter-spacing:-1px;margin:0 0 14px}
& .lp-feature .world-section{border-left:8px solid #d64832;padding-left:13px}
& .lp-cases{display:grid;grid-template-columns:1.4fr 1fr;gap:17px;margin-top:20px;padding:16px;border:4px solid #252923;background:repeating-linear-gradient(0deg,transparent 0 29px,#36392a22 29px 30px)}
& .lp-cases .world-section:first-child{grid-row:span 2}
& .lp-cases h2{font-size:19px;line-height:1.05;border-bottom:4px solid #202621;padding-bottom:8px}
&[data-world-state="1"] h1{text-shadow:10px 0 #df4262,-10px 4px #19a8af}
&[data-world-state="1"] .lp-sheet{transform:rotate(2deg) translateX(5px)}
&[data-world-state="1"] .lp-cylinder{transform:translateY(-30px)}
&[data-world-state="2"] h1{text-shadow:6px 7px #d54631,-6px -5px #2c9b99}
&[data-world-state="2"] .lp-sheet{transform:rotate(-3deg) translateY(6px)}
&[data-world-state="2"] .lp-cylinder{transform:translateY(24px)}
&[data-world-state="2"] .lp-impression{background-color:#e8c34b}
@keyframes wc-press-roller{0%{transform:translateY(-14px) scaleY(.3)}50%{transform:translateY(12px) scaleY(1)}100%{transform:translateY(40px) scaleY(.3)}}
`,
  },
  {
    id: 'paper-lantern-festival', name: 'Paper Lantern Festival', area: 'Play',
    formula: 'night parade × suspended paper architecture × a career reflected in a river of light',
    render: (p) => `<div class="lf-night"><div class="lf-wire" aria-hidden="true"></div><div class="lf-lanterns" aria-hidden="true">${repeat(5, (i) => `<div class="lf-lantern lf-l${i}" style="--i:${i}"><b>${['光', '灯', '火', '風', '夜'][i]}</b><i></i></div>`)}</div><div class="lf-title">${p.identity}</div><div class="lf-river" aria-hidden="true"></div></div><div class="lf-control">${action('LIGHT THE NEXT LANTERN', ['PARADE: FULL GLOW', 'LANTERNS: ASCENDING', 'LIGHT THE NEXT LANTERN'])}</div>
      <div class="lf-invitation">${p.summary}</div><div class="lf-wishes">${p.jobs.map((j, i) => `<div class="lf-paper lf-paper${i % 3}"><span class="lf-knot" aria-hidden="true"></span>${j}</div>`).join('')}</div>
      <div class="lf-stage">${label('A light worth carrying', p.project)}${label('What remains in the morning', p.proof)}</div>
      <div class="lf-programme">${label('The craft behind the light', p.skills)}${label('Origins / education', p.education)}${label('Across the river', p.languages)}</div>`,
    css: `
&{background:#172038;color:#f4dfb0;padding:16px 24px 32px;border:10px solid #39334d;font-family:Georgia,serif;background-image:radial-gradient(#e4cf9966 .7px,transparent 1px);background-size:27px 31px}
& .lf-night{position:relative;min-height:440px;isolation:isolate;border:1px solid #9d754b;background:linear-gradient(#16182c,#322848 70%,#324155);overflow:hidden}
& .lf-wire{position:absolute;left:-10px;right:-10px;top:21px;height:45px;border-bottom:2px solid #b79663;border-radius:50%;transform:rotate(-5deg)}
& .lf-lanterns{height:230px;position:relative;z-index:-1}
& .lf-lantern{position:absolute;top:45px;left:25px;width:114px;height:150px;border:2px solid #efb363;border-radius:45% 45% 40% 40%;background:repeating-linear-gradient(90deg,transparent 0 17px,#692c4133 17px 20px),radial-gradient(ellipse,#ffe894,#ef9a57 60%,#a83b50);box-shadow:0 0 35px #f8b35466,inset 6px 0 12px #722a3a66;transform-origin:50% -25px;animation:wc-lantern-sway 6s ease-in-out infinite;animation-delay:calc(var(--i)*-.7s);transition:filter 1s,top 1.5s}
& .lf-lantern:before,& .lf-lantern:after{content:'';position:absolute;left:25%;width:50%;height:12px;background:#823b49;border:2px solid #d89a56}
& .lf-lantern:before{top:-8px}& .lf-lantern:after{bottom:-7px}
& .lf-lantern b{position:absolute;top:38px;left:0;width:100%;text-align:center;font:57px Georgia,serif;font-weight:400;color:#9d3b42;opacity:.9}
& .lf-lantern i{position:absolute;top:100%;left:50%;width:20px;height:70px;border-inline:2px solid #df9d55;transform:translateX(-50%);background:repeating-linear-gradient(90deg,#e8b76c 0 1px,transparent 1px 4px)}
& .lf-l1{left:167px;top:70px;width:94px;height:126px;filter:hue-rotate(-22deg);animation-duration:7s}
& .lf-l2{left:295px;top:28px;width:130px;height:170px;background:repeating-linear-gradient(0deg,transparent 0 16px,#6e384330 16px 19px),radial-gradient(ellipse,#fff0b3,#efb66a 60%,#bc6c57)}
& .lf-l3{left:458px;top:84px;width:91px;height:115px;filter:hue-rotate(25deg);animation-duration:8s}
& .lf-l4{left:580px;top:32px;width:100px;height:139px;filter:hue-rotate(-30deg)}
& .lf-title{position:relative;padding:24px 30px 38px;text-align:center;color:#f5dfa9;text-shadow:0 2px #1d1b2b}
& h1{font:700 54px/.95 Georgia,serif;letter-spacing:-2px}
& .world-role{font:italic 19px Georgia;color:#edae91;margin:12px 0}
& .world-contact{font:10px/1.6 'Courier New',monospace}
& .lf-river{position:absolute;bottom:0;left:0;right:0;height:32px;background:repeating-linear-gradient(0deg,transparent 0 3px,#e0ad6b88 3px 4px,transparent 4px 7px),repeating-linear-gradient(90deg,#212d44 0 50px,#c28a5433 50px 91px,#212d44 91px 131px);animation:wc-lantern-river 8s linear infinite}
& .lf-control{text-align:right;margin:13px 0 0}
& .world-action{font:bold 11px 'Courier New',monospace;padding:10px 14px;border:2px solid #dbac68;background:#b14d55;color:#fff0bd;box-shadow:4px 4px 0 #0c152c}
& .lf-invitation .world-summary{font:inherit}
& .lf-invitation{text-align:center;font:italic 17px/1.5 Georgia;padding:22px 32px;border-bottom:1px solid #b78b59}
& .lf-wishes{display:grid;grid-template-columns:1fr 1fr;gap:32px 24px;padding:40px 14px 24px}
& .lf-paper{position:relative;background:#e8c790;color:#3d283b;border:1px solid #d9ac6e;padding:22px 18px 20px;box-shadow:6px 6px 0 #090e2155;transform:rotate(-1deg)}
& .lf-paper:nth-child(even){transform:rotate(1deg)}
& .lf-paper1{background:#dfaaa0}& .lf-paper2{background:#d6d6a1}
& .lf-paper:after{content:'';position:absolute;inset:6px;border:1px solid #91586555;pointer-events:none}
& .lf-knot{position:absolute;width:2px;height:28px;background:#dfac6a;top:-28px;left:50%}
& .lf-knot:after{content:'';position:absolute;width:12px;height:12px;border:3px solid #ba4857;border-radius:50%;bottom:-6px;left:-6px}
& .world-job-index{font:24px Georgia;color:#a34451;border-bottom:3px double #8f5f57;margin-bottom:8px}
& .world-when{font:bold 10px 'Courier New',monospace;letter-spacing:1px}
& .world-job h3{font:bold 20px/1.1 Georgia;margin:8px 0}
& .lf-stage{background:#51324b;border:5px double #c49c62;margin:7px 12px 22px;padding:23px 27px;color:#f7dfad}
& h2{font:italic 24px/1.1 Georgia;color:inherit;border-bottom:1px solid #bb8e6b;padding-bottom:9px;margin:12px 0}
& .lf-programme{display:grid;grid-template-columns:1.3fr 1fr;gap:20px;border-top:7px solid #96604e;padding:18px 14px 0}
& .lf-programme .world-section:first-child{grid-row:span 2}
&[data-world-state="1"] .lf-lantern{filter:brightness(1.3) saturate(1.5);box-shadow:0 0 65px #f4b84ba8,inset 5px 0 15px #b84c3866}
&[data-world-state="1"] .lf-night{background:linear-gradient(#32223f,#77424c 70%,#424e63)}
&[data-world-state="2"] .lf-lantern{top:-50px;filter:brightness(1.2)}
&[data-world-state="2"] .lf-l1,&[data-world-state="2"] .lf-l3{top:8px}
&[data-world-state="2"] .lf-night{background:linear-gradient(#1c243a,#344865 70%,#55667d)}
@keyframes wc-lantern-sway{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
@keyframes wc-lantern-river{to{background-position:100px 0,131px 0}}
`,
  },
  {
    id: 'soap-bubble-laboratory', name: 'Soap Bubble Laboratory', area: 'Science',
    formula: 'iridescent membrane physics × a pressure chamber × knowledge touching without merging',
    render: (p) => `<div class="bl-chamber"><div class="bl-gauge" aria-hidden="true">SURFACE TENSION / LABORATORY No. 08</div><div class="bl-cloud" aria-hidden="true">${repeat(6, (i) => `<i class="bl-orb bl-orb${i}" style="--i:${i}"></i>`)}</div><div class="bl-id">${p.identity}</div><div class="bl-control">${action('CHANGE THE PRESSURE', ['PRESSURE: EXPANDING', 'PRESSURE: COALESCING', 'CHANGE THE PRESSURE'])}</div></div><div class="bl-abstract">${p.summary}</div>
      <div class="bl-cells">${p.jobs.map((j, i) => `<div class="bl-cell bl-cell${i % 4}"><span class="bl-cell-label" aria-hidden="true">MEMBRANE ${String(i + 1).padStart(2, '0')}</span>${j}</div>`).join('')}</div>
      <div class="bl-slide">${label('A stable experiment', p.project)}${label('Observed / recorded', p.proof)}</div><div class="bl-lab-notes">${label('Reagents / tools', p.skills)}${label('Background research', p.education)}${label('Communication medium', p.languages)}</div>`,
    css: `
&{background:#f1eadb;color:#343341;padding:20px 23px 30px;border:11px solid #bfcac4;font-family:Arial,sans-serif;background-image:radial-gradient(ellipse at 10% 25%,#dfb7cd88,transparent 40%),radial-gradient(ellipse at 90% 70%,#b8e0d388,transparent 40%)}
& .bl-chamber{min-height:380px;position:relative;isolation:isolate;border:3px solid #798d8d;border-radius:35px 35px 10px 10px;overflow:hidden;background:radial-gradient(ellipse at 70% 30%,#eef1c4,#b5d7d6 50%,#b9add0);box-shadow:inset 0 0 30px #6e90a15c,5px 7px 0 #9caaa580}
& .bl-gauge{position:relative;z-index:2;border-bottom:1px solid #778f91;padding:13px 19px;font:bold 10px 'Courier New',monospace;letter-spacing:2px;color:#344e54;background:#ecf0d480}
& .bl-cloud{position:absolute;inset:40px 0 0;z-index:-1;transition:transform 1.3s}
& .bl-orb{position:absolute;left:230px;top:18px;width:290px;height:290px;border-radius:50%;border:2px solid #fff9;box-shadow:inset 8px 5px 22px #fff9,inset -20px -15px 27px #9cb8dd6e,0 0 0 1px #62879055;animation:wc-bubble-float 8s ease-in-out infinite;animation-delay:calc(var(--i)*-1s);background:conic-gradient(from 70deg,#fff8,#f1c1db6b,#b1ddf488,#e8eaa867,#f2bddb75,#fff7);transition:left 1s,top 1s,width 1s,height 1s}
& .bl-orb:before{content:'';position:absolute;left:13%;top:12%;width:40%;height:20%;border-top:6px solid #fff9;border-radius:50%;transform:rotate(-35deg)}
& .bl-orb0{left:-40px;top:5px;width:220px;height:220px}
& .bl-orb1{left:115px;top:115px;width:180px;height:180px;animation-duration:9s}
& .bl-orb2{left:435px;top:100px;width:210px;height:210px;animation-duration:10s}
& .bl-orb3{left:555px;top:-30px;width:150px;height:150px}
& .bl-orb4{left:315px;top:220px;width:110px;height:110px}
& .bl-orb5{left:80px;top:-55px;width:130px;height:130px}
& .bl-id{position:relative;margin:50px 50px 30px;text-align:center;padding:17px 23px;background:#faf5e7b3;border:1px solid #ffffffb3;border-radius:44% 35% 43% 32%;backdrop-filter:blur(3px);box-shadow:0 0 35px #e5e9e39e}
& h1{font:400 55px/.95 Georgia,serif;letter-spacing:-3px;color:#433759;text-shadow:1px 1px #fff8}
& .world-role{font:italic 19px/1.15 Georgia;margin:11px 0;color:#3d5b64}
& .world-contact{font:10px/1.5 'Courier New',monospace;color:#3a4e53}
& .bl-control{position:relative;z-index:2;text-align:center;padding-bottom:19px}
& .world-action{font:bold 11px 'Courier New',monospace;color:#344652;border:2px solid #788da0;background:#e5e5c8;border-radius:24px;padding:10px 18px;box-shadow:4px 4px 0 #8ba3a180}
& .bl-abstract .world-summary{font:inherit}
& .bl-abstract{font:italic 17px/1.45 Georgia;text-align:center;margin:22px 25px;padding-bottom:16px;border-bottom:2px solid #9aa8a4;color:#435359}
& .bl-cells{display:grid;grid-template-columns:1fr 1fr;gap:19px 14px;padding:8px 0 20px}
& .bl-cell{position:relative;padding:30px 25px 24px;border-radius:45px 70px 50px 75px;background:linear-gradient(#fbf7e8,#fbf7e8) padding-box,conic-gradient(#9bbfd5,#f1b7cc,#e4d995,#a8d7bf,#b1bfd9) border-box;border:4px solid transparent;box-shadow:inset 6px 7px 0 #ffffff80,5px 6px 0 #a8b4ab28;transition:border-radius 1s}
& .bl-cell1{background:linear-gradient(#f8e6e6,#f8e6e6) padding-box,conic-gradient(#ddb3d9,#ddc99a,#9fd5d2,#d9a2b7) border-box;border-radius:70px 35px 80px 35px}
& .bl-cell2{background:linear-gradient(#e6efd9,#e6efd9) padding-box,conic-gradient(#a9d6c4,#c6c3dd,#f0c2cc,#d4dc9d) border-box;border-radius:75px 45px 35px 65px}
& .bl-cell3{background:linear-gradient(#e7e5ef,#e7e5ef) padding-box,conic-gradient(#bcb8d8,#e8bfc9,#d8dea6,#9dcdd0) border-box;border-radius:35px 65px 70px 45px}
& .bl-cell-label{display:block;font:8px 'Courier New',monospace;letter-spacing:2px;text-align:center;color:#7c7080;border-bottom:1px solid #b6b5a7;padding-bottom:8px;margin-bottom:11px}
& .world-job-index{display:none}
& .world-when{font:bold 10px monospace;letter-spacing:1px;color:#775679}
& .world-job h3{font:400 22px/1.05 Georgia;margin:8px 0;color:#433f56}
& .bl-slide{padding:22px 27px;background:#f4f1e6;border:3px double #829e9a;border-radius:8px;box-shadow:inset 0 0 0 7px #d4e0d6;display:grid;grid-template-columns:1.2fr 1fr;gap:24px}
& h2{font:italic 23px/1.05 Georgia;color:#536579;border-bottom:1px solid #a2ada7;padding-bottom:8px;margin-bottom:12px}
& .bl-lab-notes{display:grid;grid-template-columns:1.4fr 1fr;gap:20px;padding:22px 15px 0}
& .bl-lab-notes .world-section:first-child{grid-row:span 2}
&[data-world-state="1"] .bl-cloud{transform:scale(1.2)}
&[data-world-state="1"] .bl-chamber{background:radial-gradient(ellipse,#f4efbb,#e5bfd4 50%,#adcbd5)}
&[data-world-state="1"] .bl-cell{border-radius:75px 35px 70px 35px}
&[data-world-state="2"] .bl-orb{left:180px;top:5px;width:320px;height:320px}
&[data-world-state="2"] .bl-orb:nth-child(even){left:300px;top:60px;width:220px;height:220px}
&[data-world-state="2"] .bl-cell{border-radius:25px 80px 25px 80px}
@keyframes wc-bubble-float{0%,100%{transform:translate(0,0) rotate(-5deg)}50%{transform:translate(9px,-13px) rotate(7deg)}}
`,
  },
  {
    id: 'weather-balloon-notebook', name: 'Weather Balloon Notebook', area: 'Weather',
    formula: 'stratospheric radiosonde × a cutaway atmosphere × a career recorded on the way up',
    render: (p) => `<div class="wb-sky"><div class="wb-stars" aria-hidden="true">${repeat(25, (i) => `<i style="left:${(i * 37) % 100}%;top:${(i * 23) % 70}%"></i>`)}</div><div class="wb-altitudes" aria-hidden="true"><span>STRATOSPHERE</span><span>TROPOPAUSE</span><span>CLOUD DECK</span></div><div class="wb-balloon" aria-hidden="true"><div class="wb-envelope"><i></i></div><div class="wb-cord"></div><div class="wb-sonde"><b>R / S</b></div></div><div class="wb-parachute" aria-hidden="true"><i></i><b></b></div><div class="wb-clouds" aria-hidden="true"></div><div class="wb-caption" aria-hidden="true">SEND YOUR WORK<br>INTO THE ATMOSPHERE</div></div>
      <div class="wb-receiver"><span class="wb-panel-label">GROUND STATION / RECEIVING CANDIDATE</span>${p.identity}<div class="wb-console">${action('RELEASE THE BALLOON', ['ASCENT: FREE FLIGHT', 'DESCENT: RECOVERY', 'RELEASE THE BALLOON'])}<span class="wb-led" aria-hidden="true"></span></div></div>
      <div class="wb-weather-note">${p.summary}</div><div class="wb-flight"><h2>FLIGHT RECORD / EXPERIENCE</h2>${p.jobs.map((j, i) => `<div class="wb-sounding"><div class="wb-level" aria-hidden="true">OBS.<br>${String(i + 1).padStart(2, '0')}</div><div class="wb-readout">${j}</div></div>`).join('')}</div>
      <div class="wb-telemetry">${label('Payload', p.project)}${label('Recovered observations', p.proof)}</div><div class="wb-ground">${label('Ground equipment', p.skills)}${label('Launch site / education', p.education)}${label('Radio languages', p.languages)}</div>`,
    css: `
&{padding:17px 22px 30px;background:#e6e0c8;color:#253f4b;border:10px solid #324854;font-family:'Courier New',monospace}
& .wb-sky{height:360px;background:linear-gradient(#101b35 0 22%,#24577a 45%,#729fae 72%,#dccbab);position:relative;overflow:hidden;border:3px solid #263d49}
& .wb-stars{position:absolute;inset:0}
& .wb-stars i{position:absolute;width:2px;height:2px;background:#f0e9ba}
& .wb-altitudes{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-around;color:#e5e4c2;font:8px monospace;letter-spacing:2px}
& .wb-altitudes span{display:block;border-bottom:1px dashed #d2e3d33b;padding:0 0 8px 9px}
& .wb-balloon{position:absolute;top:48px;left:calc(50% - 75px);width:150px;height:270px;animation:wc-balloon-drift 8s ease-in-out infinite;transition:top 1.4s,left 1.4s,opacity 1s;transform-origin:50% 10%}
& .wb-envelope{width:150px;height:170px;border-radius:50% 50% 45% 45%;position:absolute;top:0;left:0;background:linear-gradient(90deg,#b94530,#e68e51 22%,#f3bf74 45%,#e49a55 65%,#b64736);border:1px solid #f3c488;box-shadow:inset 13px 0 15px #d25e3670,4px 3px 20px #0b1d2e55}
& .wb-envelope:after{content:'';position:absolute;left:48px;right:48px;top:0;bottom:0;border-inline:1px solid #a85c428c;border-radius:50%}
& .wb-envelope i{position:absolute;top:165px;left:67px;width:16px;height:15px;background:#e4a361;clip-path:polygon(0 0,100% 0,60% 100%,40% 100%)}
& .wb-cord{position:absolute;top:180px;left:74px;height:62px;width:1px;background:#f2d8ac}
& .wb-sonde{position:absolute;left:59px;top:241px;width:31px;height:39px;background:#e6e2c2;border:2px solid #3e5a64;transform:rotate(-8deg);box-shadow:3px 2px #0f30453b}
& .wb-sonde b{position:absolute;left:4px;top:8px;font:bold 8px monospace;color:#315969}
& .wb-sonde:after{content:'';position:absolute;left:8px;top:35px;width:1px;height:28px;background:#dfd3a8}
& .wb-caption{position:absolute;top:36px;right:18px;font:900 25px/.9 Arial;letter-spacing:-1px;text-align:right;color:#f0d7a0;transform:rotate(4deg);width:205px}
& .wb-clouds{position:absolute;bottom:-55px;left:-30px;width:115%;height:130px;background:radial-gradient(ellipse at 10% 70%,#eee6c8 0 20%,transparent 21%),radial-gradient(ellipse at 40% 70%,#e9dfbe 0 35%,transparent 36%),radial-gradient(ellipse at 72% 80%,#f4ead0 0 35%,transparent 36%);animation:wc-balloon-clouds 18s ease-in-out infinite}
& .wb-parachute{position:absolute;left:430px;top:160px;width:90px;height:140px;opacity:0;transition:opacity 1s;animation:wc-balloon-drift 6s ease-in-out infinite}
& .wb-parachute>i{position:absolute;width:90px;height:45px;top:0;border-radius:90px 90px 0 0;background:repeating-linear-gradient(90deg,#f6e5b1 0 18px,#d87048 18px 36px)}
& .wb-parachute:before{content:'';position:absolute;top:45px;left:10px;width:70px;height:80px;clip-path:polygon(0 0,2% 0,50% 100%,98% 0,100% 0,50% 100%);background:#f2ddac}
& .wb-parachute>b{position:absolute;top:120px;left:36px;width:18px;height:23px;background:#e6dab8;border:1px solid #375367}
& .wb-receiver{margin:0 20px;padding:17px 23px 18px;border:6px ridge #83988b;background:#2c494b;color:#dbe7c6;box-shadow:5px 7px #2644494d;position:relative;margin-top:-14px}
& .wb-panel-label{display:block;font:9px monospace;letter-spacing:2px;border-bottom:1px solid #91a290;padding-bottom:8px;margin-bottom:12px;color:#bfd3b3}
& h1{font:900 45px/.95 Arial;letter-spacing:-2px;color:#e5e8ba;text-transform:uppercase}
& .world-role{font:13px/1.2 monospace;margin:9px 0;color:#b5d5c6}
& .world-contact{font:10px/1.5 monospace}
& .wb-console{display:flex;gap:20px;align-items:center;justify-content:space-between;margin-top:14px}
& .world-action{background:#e68b4e;color:#253f42;border:3px outset #e6b47c;padding:10px 13px;font:bold 10px monospace}
& .wb-led{display:block;width:90px;height:13px;background:repeating-linear-gradient(90deg,#becd76 0 6px,#263f3c 6px 9px);box-shadow:0 0 9px #b2ce5c77}
& .wb-weather-note .world-summary{font:inherit}
& .wb-weather-note{padding:25px 28px 17px;font:italic 17px/1.5 Georgia;color:#314f57}
& .wb-flight{border-block:5px double #41606b;padding:14px 4px;background:linear-gradient(90deg,transparent 73px,#809e99 73px 75px,transparent 75px)}
& .wb-flight>h2{font:bold 11px monospace;letter-spacing:2px;padding-left:88px;margin-bottom:18px}
& .wb-sounding{display:grid;grid-template-columns:73px 1fr;gap:20px;margin-bottom:18px;padding-right:10px}
& .wb-level{font:900 23px/.95 Arial;color:#c3613b;letter-spacing:-1px;text-align:right;padding:10px 14px 0 0;border-top:1px solid #91a19b}
& .wb-readout{padding:15px 18px;background:#f2ead1;border:1px solid #8da39a;box-shadow:4px 5px #9aa99855;position:relative}
& .wb-readout:before{content:'';position:absolute;left:-24px;top:20px;width:8px;height:8px;background:#cc7448;border:2px solid #f1e9cb;border-radius:50%}
& .world-job-index{display:none}
& .world-when{font:bold 10px monospace;letter-spacing:1px;color:#b35b39}
& .world-job h3{font:700 19px/1.1 Georgia;margin:6px 0}
& .wb-telemetry{display:grid;grid-template-columns:1.25fr 1fr;gap:20px;padding:22px 24px;margin-top:19px;border:2px solid #52716d;background:#d4dfc7}
& h2{font:700 20px/1.1 Georgia;border-bottom:1px solid #93a28f;padding-bottom:8px;margin-bottom:12px;color:#2d5559}
& .wb-ground{display:grid;grid-template-columns:1.4fr 1fr;gap:17px;padding:20px 13px 0}
& .wb-ground .world-section:first-child{grid-row:span 2}
&[data-world-state="1"] .wb-balloon{top:-50px;left:calc(50% - 30px)}
&[data-world-state="1"] .wb-sky{background:linear-gradient(#080f29,#182e50 50%,#49738e)}
&[data-world-state="2"] .wb-balloon{top:-240px;opacity:0}
&[data-world-state="2"] .wb-parachute{opacity:1}
&[data-world-state="2"] .wb-sky{background:linear-gradient(#1e334e,#6e8297 50%,#cda989)}
@keyframes wc-balloon-drift{0%,100%{transform:rotate(-4deg) translateY(0)}50%{transform:rotate(5deg) translateY(-10px)}}
@keyframes wc-balloon-clouds{0%,100%{transform:translateX(-15px)}50%{transform:translateX(20px)}}
`,
  },
];
