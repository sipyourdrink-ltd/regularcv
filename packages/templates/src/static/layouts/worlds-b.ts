import { type KineticWorld, label, action, repeat } from './worlds-core.js';

const bee = `<g fill="#ffdc19" stroke="#11130d" stroke-width="5"><ellipse rx="26" ry="17"/><path d="M-8-16v32M7-16v32"/><path d="M-7-15Q-35-56-40-24Q-36-10-7-15M7-15Q35-56 40-24Q36-10 7-15" fill="#fff9c6"/><circle cx="28" cy="-4" r="12"/><path d="m35-11 10-12m-6 21 11 4" fill="none"/></g>`;
const bird = `<path d="M-20 7Q-8-17 0 0Q9-18 24-9Q10-6 0 6Z" fill="currentColor"/>`;
const pipe = `<svg class="post-pipes" viewBox="0 0 720 220" aria-hidden="true"><path d="M-30 54H160Q205 54 205 99V160Q205 200 250 200H472Q520 200 520 155V70Q520 25 565 25H750M-20 160H115Q155 160 155 118V65Q155 20 200 20H405Q460 20 460 65V150Q460 193 505 193H750" fill="none" stroke="#102d29" stroke-width="34"/><path d="M-30 54H160Q205 54 205 99V160Q205 200 250 200H472Q520 200 520 155V70Q520 25 565 25H750M-20 160H115Q155 160 155 118V65Q155 20 200 20H405Q460 20 460 65V150Q460 193 505 193H750" fill="none" stroke="#b4c5a3" stroke-width="24"/><path d="M-30 47H160M252 194H470M567 18H750M-20 153H110M202 13H404M510 186H750" stroke="#e7efd0" stroke-width="3" fill="none"/></svg>`;

export const WORLDS_B: readonly KineticWorld[] = [
  {
    id: 'bee-dance-fieldbook', name: 'Bee Dance Fieldbook', area: 'Nature',
    formula: 'waggle-dance choreography × hexagonal rave flyer × hive labour exchange',
    render: (p) => `<div class="bee-mast"><span>THE WAGGLE EXCHANGE</span><b>FIELD / 06</b></div>
      <div class="bee-floor"><div class="bee-big" aria-hidden="true">HIVE<br>SHIFT</div><svg viewBox="0 0 720 290" aria-hidden="true"><defs><pattern id="b-honey" width="96" height="84" patternUnits="userSpaceOnUse"><path d="m24 0 48 0 24 42-24 42H24L0 42Z" fill="none" stroke="#fdce16" stroke-width="2"/></pattern></defs><rect x="310" width="410" height="290" fill="url(#b-honey)"/><path class="bee-route" d="M370 145C190-30 650-20 530 145S300 310 370 145S650-20 530 145" fill="none" stroke="#fff8ce" stroke-width="7" stroke-dasharray="8 14"/><g transform="translate(444 140)"><g class="bee-fly">${bee}</g></g><path class="bee-heading" d="m650 225-54-90m54 90-3-42m3 42-39-17" stroke="#fff8ce" fill="none" stroke-width="8"/></svg><div class="bee-control">${action('CHANGE DANCE / FIND THE SUN', ['SUNWARD / NEXT PATTERN', 'CROSSWIND / RESET DANCE', 'CHANGE DANCE / FIND THE SUN'])}<span>FOLLOW THE WORK. BRING BACK THE GOOD STUFF.</span></div></div>
      <div class="bee-pass">${p.identity}${p.summary}</div>
      <div class="bee-combs">${p.jobs.map((j, i) => `<div class="bee-cell"><span class="bee-cell-code">CELL ${String(i + 1).padStart(2, '0')}</span>${j}</div>`).join('')}</div>
      <div class="bee-pollen">${label('Pollen carried home', p.project)}${label('Observed in the field', p.proof)}</div>
      <div class="bee-bottom">${label('What is in the hive', p.skills)}${label('Flight school', p.education)}${label('Signals understood', p.languages)}</div>`,
    css: `
&{background:#ffdc19;color:#17190d;padding:20px 24px 28px;font-family:Arial,sans-serif}
& .bee-mast{display:flex;justify-content:space-between;border-block:4px solid #15170e;padding:7px 0;letter-spacing:3px;font:900 14px monospace}
& .bee-floor{height:295px;position:relative;background:#11150e;margin-top:12px;overflow:hidden}
& .bee-big{position:absolute;inset:15px auto auto 12px;font:1000 100px/.77 Impact,'Arial Black',sans-serif;letter-spacing:-5px;color:#ffdc19;transform:rotate(-6deg);z-index:1}
& .bee-floor svg{width:100%;height:265px;position:absolute;top:0;left:0}
& .bee-route{stroke-dashoffset:0;animation:b-bee-route 12s linear infinite}
& .bee-fly{transform-origin:0 0;animation:b-bee-fly 5s ease-in-out infinite}
& .bee-heading{transform-origin:640px 217px;transition:transform .6s}
&[data-world-state="1"] .bee-heading{transform:rotate(80deg)}&[data-world-state="2"] .bee-heading{transform:rotate(-75deg)}
&[data-world-state="1"] .bee-route{stroke:#f08fc4}&[data-world-state="2"] .bee-route{stroke:#b4fb75}
& .bee-control{position:absolute;bottom:9px;left:14px;right:14px;display:flex;align-items:center;gap:16px;color:#ffdc19;font:9px monospace}
& .bee-control button{background:#ffdc19;color:#111;border:0;padding:9px;font-weight:900}
& .bee-pass{border:5px solid #16180f;padding:14px 18px;margin:15px 0;box-shadow:7px 7px 0 #16180f;background:#fff8d7}
& .world-identity h1{font:900 47px/.95 Impact,'Arial Black',sans-serif;text-transform:uppercase;letter-spacing:-1px}
& .world-role{font-weight:900;font-size:17px;text-transform:uppercase}& .world-summary{margin-top:10px;max-width:68ch}
& .bee-combs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:22px 0}
& .bee-cell{position:relative;padding:19px 17px 15px;background:#fff8d7;border:3px solid #17190d;clip-path:polygon(14px 0,calc(100% - 14px) 0,100% 14px,100% calc(100% - 14px),calc(100% - 14px) 100%,14px 100%,0 calc(100% - 14px),0 14px)}
& .bee-cell:nth-child(2n){background:#17190d;color:#ffdc19}
& .bee-cell-code{font:900 9px monospace;display:block;letter-spacing:3px;margin-bottom:7px}
& .world-job-index{font:900 40px/.8 Impact,sans-serif;float:right;opacity:.28;margin-left:8px}
& .bee-pollen{border-block:6px solid #17190d;padding:14px 0;display:grid;grid-template-columns:1.25fr 1fr;gap:24px}
& h2{font:900 20px/.95 Impact,sans-serif;text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px}
& .bee-bottom{margin-top:20px;display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:17px}
@keyframes b-bee-route{to{stroke-dashoffset:-264}}@keyframes b-bee-fly{0%,100%{transform:translate(0,0) rotate(-13deg)}50%{transform:translate(60px,30px) rotate(15deg)}}`,
  },
  {
    id: 'glider-flight-card', name: 'Glider Flight Card', area: 'Flight',
    formula: 'sailplane cockpit × moving attitude indicator × a career plotted as a flight plan',
    render: (p) => `<div class="glider-callsign">SILENT FLIGHT / PERSONAL NAVIGATION CHART <span>NO ENGINE. KEEP CLIMBING.</span></div>
      <div class="glider-pilot">${p.identity}</div>
      <div class="glider-panel"><div class="glider-left"><span>AIRFRAME</span><b>SOAR</b><div class="glider-strip" aria-hidden="true">${repeat(12, (i) => `<i>${i % 3 === 0 ? String(12 - i) : '—'}</i>`)}</div></div><div class="glider-attitude"><div class="glider-horizon"><div class="glider-sky" aria-hidden="true">${repeat(5, (i) => `<i style="top:${30 + i * 45}px">${20 - i * 10}</i>`)}</div></div><svg viewBox="0 0 350 350" aria-hidden="true"><circle cx="175" cy="175" r="163" fill="none" stroke="#dddcca" stroke-width="3" stroke-dasharray="2 20"/><path d="m77 175h68l30 13 30-13h68M175 35v24m-105 44 18 12m192-12-18 12" fill="none" stroke="#ffe565" stroke-width="8"/><path d="M161 30h28l-14 14Z" fill="#fff"/></svg><span class="glider-horizon-label">ATTITUDE / RELATIVE</span></div><div class="glider-vario"><span>THERMAL</span><div class="glider-dial"><i></i><b>+ / −</b></div><div class="glider-bank">${action('BANK LEFT', ['BANK RIGHT', 'WINGS LEVEL', 'BANK LEFT'])}</div></div></div>
      <div class="glider-brief">${p.summary}</div>
      <div class="glider-route"><h2>FLIGHT PLAN / EXPERIENCE</h2>${p.jobs.map((j, i) => `<div class="glider-leg"><div class="glider-waypoint">${String(i + 1).padStart(2, '0')}<svg viewBox="0 0 80 40" aria-hidden="true"><path d="m5 22 31-9V5h8v8l31 9-31-2v12l10 4H26l10-4V20Z"/></svg></div>${j}</div>`).join('')}</div>
      <div class="glider-notam">${label('Flight evidence / NOTAM', p.project + p.proof)}</div>
      <div class="glider-checklist">${label('On board', p.skills)}${label('Training log', p.education)}${label('Radio proficiency', p.languages)}</div>`,
    css: `
&{padding:20px;background:#eee9d5;color:#17303d;font-family:'Courier New',monospace;background-image:linear-gradient(#2c7c8e12 1px,transparent 1px),linear-gradient(90deg,#2c7c8e12 1px,transparent 1px);background-size:22px 22px}
& .glider-callsign{font:900 11px monospace;border-bottom:2px solid #17303d;padding-bottom:7px}& .glider-callsign span{float:right;font-size:8px}
& .glider-pilot{padding:14px 8px}& .world-identity h1{font:900 42px/1 Arial,sans-serif;text-transform:uppercase;letter-spacing:2px}& .world-role{font-size:16px;letter-spacing:1px}
& .glider-panel{height:335px;padding:12px;display:grid;grid-template-columns:110px 1fr 150px;gap:12px;align-items:center;background:#21312e;border:8px ridge #8d9485;border-radius:48px 48px 15px 15px;box-shadow:inset 0 0 25px #000a;color:#f6f0ce}
& .glider-left{height:255px;text-align:center;background:#131a18;border:3px inset #718274;padding:12px 7px}& .glider-left span,& .glider-vario>span{font-size:9px;letter-spacing:2px}& .glider-left b{display:block;font-size:22px}
& .glider-strip{height:175px;overflow:hidden;border-left:4px solid #eee6b2;margin:10px 14px;transform:skewY(-4deg)}& .glider-strip i{display:block;font:10px monospace;text-align:right;height:21px}
& .glider-attitude{position:relative;aspect-ratio:1;width:100%;max-width:285px;max-height:285px;justify-self:center;border-radius:50%;border:12px solid #111a19;box-shadow:0 0 0 2px #899189,inset 0 0 20px #000;overflow:hidden}
& .glider-horizon{position:absolute;inset:-30%;background:linear-gradient(#4b9bba 49%,#fff3c7 49% 51%,#a96f42 51%);animation:b-glider-drift 16s ease-in-out infinite;transition:rotate 1s;rotate:0deg}
& .glider-sky i{position:absolute;left:25%;width:50%;border-top:2px solid #ffffffaa;text-align:center;font:12px monospace;padding-top:3px;color:#fff}
& .glider-attitude svg{position:absolute;inset:0;width:100%;height:100%;z-index:2}
& .glider-horizon-label{position:absolute;bottom:30px;left:0;right:0;text-align:center;font:8px monospace;letter-spacing:2px}
& .glider-vario{text-align:center}& .glider-vario>span{display:block}
& .glider-dial{position:relative;margin:14px auto;width:124px;height:124px;border-radius:50%;border:9px ridge #778078;background:repeating-conic-gradient(from 30deg,#ecedc6 0deg 2deg,#17211f 2deg 30deg);box-shadow:inset 0 0 0 9px #17211f}
& .glider-dial i{position:absolute;top:12px;left:51px;height:48px;width:4px;background:#e9643a;transform-origin:50% 100%;animation:b-glider-vario 8s ease-in-out infinite}
& .glider-dial b{position:absolute;left:31px;bottom:24px;font-size:13px;background:#17211f;padding:3px}
& .glider-bank button{padding:10px 8px;background:#f5cf57;color:#17211f;font:900 10px monospace;border:2px outset #f8e4a5}
&[data-world-state="1"] .glider-horizon{rotate:-28deg}&[data-world-state="2"] .glider-horizon{rotate:28deg}
& .glider-brief{margin:15px 0;border-block:2px dashed #37697c;padding:12px 8px;font-style:italic;font-family:Georgia,serif;font-size:16px}
& .glider-route{border:2px solid #17303d;background:#fffaf0}& .glider-route>h2{padding:9px 13px;background:#17303d;color:#fffaf0;letter-spacing:2px;font-size:13px}
& .glider-leg{display:grid;grid-template-columns:76px 1fr;border-bottom:1px solid #17303d60;gap:14px;padding:13px}
& .glider-waypoint{border-right:2px dashed #477183;font-size:26px;font-weight:bold;display:flex;flex-direction:column;align-items:center;justify-content:center}& .glider-waypoint svg{width:58px;height:32px;fill:#37697c}
& .world-job-index{display:none}& .world-job h3{font:900 16px Arial,sans-serif}& .world-when{float:right;font-size:10px}
& .glider-notam{border-left:9px solid #ce6b3e;padding:13px 17px;margin:18px 0;background:#fffaf0}
& .glider-checklist{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:17px;border-top:3px solid #17303d;padding-top:14px}
& h2{font:900 12px monospace;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px}
@keyframes b-glider-drift{0%,100%{transform:rotate(-4deg) translateY(-4px)}50%{transform:rotate(5deg) translateY(6px)}}@keyframes b-glider-vario{0%,100%{transform:rotate(-25deg)}50%{transform:rotate(45deg)}}`,
  },
  {
    id: 'pneumatic-post', name: 'Pneumatic Post', area: 'Communication',
    formula: 'Victorian pneumatic exchange × travelling mail capsules × dispatch docket career',
    render: (p) => `<div class="post-marquee"><span>THE MUNICIPAL</span><strong>PNEUMATIC POST</strong><span>DEPARTMENT OF IMPROBABLE DELIVERIES</span></div>
      <div class="post-machine">${pipe}<div class="post-capsule"><span>EXPRESS</span></div><div class="post-valve"><i></i><b>III</b></div><div class="post-dispatch">${action('ROUTE TO PLATFORM B', ['ROUTE TO PLATFORM C', 'RETURN TO PLATFORM A', 'ROUTE TO PLATFORM B'])}<span>PRESSURE / NOMINAL</span></div></div>
      <div class="post-address"><span class="post-stamp" aria-hidden="true">BY AIR<br>NOT EMAIL</span>${p.identity}${p.summary}</div>
      <div class="post-tickets">${p.jobs.map((j, i) => `<div class="post-ticket"><span class="post-ticket-title">DISPATCH ${String(i + 1).padStart(3, '0')} / CARRIAGE PAID</span>${j}<div class="post-barcode" aria-hidden="true"></div></div>`).join('')}</div>
      <div class="post-ledger">${label('Special delivery', p.project)}${label('Delivery receipts', p.proof)}</div>
      <div class="post-register">${label('Contents declaration', p.skills)}${label('Origin station', p.education)}${label('Sorting languages', p.languages)}</div>`,
    css: `
&{background:#133c35;color:#efe9cd;padding:18px 24px 28px;background-image:repeating-linear-gradient(90deg,transparent 0 45px,#9fb18b12 45px 47px);font-family:'Courier New',monospace}
& .post-marquee{text-align:center;border:5px double #c5ae70;padding:12px 8px;background:#092c26;color:#f9e9b8;box-shadow:0 4px 0 #071d18}
& .post-marquee strong{font:900 45px/.95 Georgia,serif;display:block;letter-spacing:-1px;margin:7px 0}& .post-marquee>span{font:10px monospace;letter-spacing:4px}
& .post-machine{position:relative;height:230px;margin:10px -10px 8px;background:#416554;border:2px solid #0c2d24;overflow:hidden;border-radius:12px}
& .post-pipes{width:100%;height:100%;position:absolute;inset:0}
& .post-capsule{position:absolute;top:31px;left:12px;height:43px;width:93px;background:linear-gradient(#e5b979,#9b4829 30%,#b85c35 65%,#703419);border:4px solid #d1c69d;border-radius:30px;box-shadow:0 3px 5px #0006;animation:b-post-travel 12s ease-in-out infinite;transition:top .7s}
& .post-capsule span{display:block;font:900 9px monospace;letter-spacing:2px;text-align:center;margin-top:12px;color:#fff0c2}
& .post-valve{position:absolute;left:290px;top:55px;width:102px;height:102px;border:9px solid #b4863e;border-radius:50%;background:radial-gradient(#593d1c 16%,transparent 17%),conic-gradient(transparent 0deg 80deg,#bd944a 80deg 100deg,transparent 100deg 170deg,#bd944a 170deg 190deg,transparent 190deg 260deg,#bd944a 260deg 280deg,transparent 280deg 350deg,#bd944a 350deg);box-shadow:0 0 0 3px #392914,inset 0 0 0 3px #392914;transition:transform .7s}
& .post-valve b{position:absolute;top:105px;left:30px;color:#cfc3a1;font-size:10px}
& .post-dispatch{position:absolute;right:20px;top:80px;width:155px;background:#071f1b;padding:14px;border:4px ridge #bd9a59}
& .post-dispatch button{background:#d4b76f;color:#09251e;font:900 10px monospace;padding:8px;border:2px outset #e8d5a6}
& .post-dispatch>span{display:block;font:8px monospace;margin-top:10px;color:#cce4a0;letter-spacing:1px}
&[data-world-state="1"] .post-capsule{top:137px}&[data-world-state="2"] .post-capsule{top:176px}&[data-world-state="1"] .post-valve{transform:rotate(90deg)}&[data-world-state="2"] .post-valve{transform:rotate(180deg)}
& .post-address{position:relative;background:#f6edd5;color:#26352a;padding:20px 145px 18px 23px;border:1px solid #0c201b;box-shadow:5px 6px 0 #061f19;margin:15px 0 25px;transform:rotate(-1deg)}
& .post-stamp{position:absolute;right:18px;top:22px;width:100px;height:100px;border:4px double #9a3d2e;border-radius:50%;color:#9a3d2e;font:900 16px/1.3 Georgia,serif;text-align:center;padding-top:24px;transform:rotate(14deg)}
& h1{font:900 38px/1 Georgia,serif}& .world-summary{margin-top:12px;font-style:italic}
& .post-tickets{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:17px;margin-bottom:20px}
& .post-ticket{position:relative;padding:17px 16px 25px;background:#e2d8af;color:#28372a;border-block:3px dashed #173c31;box-shadow:3px 4px 0 #09251c}
& .post-ticket:nth-child(2n){background:#dfc598;transform:rotate(1deg)}& .post-ticket-title{font:900 9px monospace;letter-spacing:1px;display:block;border-bottom:1px solid #26372b;padding-bottom:6px;margin-bottom:10px}
& .world-job-index{float:right;font:900 39px Georgia,serif;opacity:.22;margin-left:8px}& .post-barcode{height:10px;background:repeating-linear-gradient(90deg,#243a2e 0 2px,transparent 2px 4px,#243a2e 4px 5px,transparent 5px 9px);width:80px;position:absolute;bottom:9px;right:16px;opacity:.6}
& .post-ledger{border:5px double #c5ae70;padding:16px;display:grid;grid-template-columns:1.3fr 1fr;gap:24px;background:#0b3029}
& .post-register{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:20px;padding:18px 4px}
& h2{font:900 16px Georgia,serif;letter-spacing:1px;margin-bottom:9px;color:inherit}
@keyframes b-post-travel{0%,10%,100%{transform:translateX(0)}50%,60%{transform:translateX(580px)}}`,
  },
  {
    id: 'tea-ceremony', name: 'Tea Ceremony', area: 'Craft',
    formula: 'cosmic tea ceremony × orbital porcelain × a very serious menu for an impossible afternoon',
    render: (p) => `<div class="tea-topline"><b>THE VERY LONG AFTERNOON</b><span>EST. OUTSIDE ORDINARY TIME</span></div>
      <div class="tea-cosmos"><div class="tea-disc" aria-hidden="true"></div><svg class="tea-table" viewBox="0 0 720 330" aria-hidden="true"><defs><pattern id="b-tea-check" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="skewX(-20)"><rect width="40" height="40" fill="#ffb8c8"/><path d="M0 0h20v20H0ZM20 20h20v20H20Z" fill="#a72f75"/></pattern></defs><ellipse cx="355" cy="290" rx="340" ry="65" fill="url(#b-tea-check)" stroke="#4e194c" stroke-width="7"/><g class="tea-pot"><path d="M232 150Q240 93 330 94Q422 98 425 158L466 111L499 120Q485 180 422 198Q392 263 305 246Q234 233 232 150Z" fill="#ffead0" stroke="#512048" stroke-width="6"/><path d="M239 145Q164 104 168 175Q174 216 241 203" fill="none" stroke="#ffead0" stroke-width="23"/><path d="M239 145Q164 104 168 175Q174 216 241 203" fill="none" stroke="#512048" stroke-width="5"/><path d="M260 110Q330 62 395 108Z" fill="#ffb6b9" stroke="#512048" stroke-width="5"/><ellipse cx="326" cy="79" rx="13" ry="12" fill="#512048"/><path d="M260 168q33-34 66 0t68 0M267 197q33-34 66 0t59 0" stroke="#ea6a82" stroke-width="5" fill="none"/></g><g class="tea-cup"><path d="M511 215h91q-5 57-46 57t-45-57Z" fill="#ffebbd" stroke="#512048" stroke-width="5"/><path d="M599 225q46-8 27 26l-28 8" fill="none" stroke="#512048" stroke-width="5"/><ellipse cx="555" cy="216" rx="46" ry="9" fill="#813836" stroke="#512048" stroke-width="4"/></g><path class="tea-pour" d="M493 125Q540 151 552 210" stroke="#e5a932" stroke-width="12" fill="none" stroke-dasharray="7 12"/><g class="tea-stars" fill="#f8da5f">${repeat(9, (i) => `<path d="M${35 + i * 80} ${30 + (i % 3) * 40}l4 11 12 1-10 7 3 12-9-7-10 7 4-12-10-7 12-1Z"/>`)}</g></svg><div class="tea-orbit-text" aria-hidden="true">TIME IS STEEPING</div><div class="tea-switch">${action('REVERSE THE GRAVITY', ['POUR INTO TOMORROW', 'RETURN TO AFTERNOON', 'REVERSE THE GRAVITY'])}</div></div>
      <div class="tea-invitation"><span class="tea-salute">You are cordially invited to the working life of</span>${p.identity}${p.summary}</div>
      <div class="tea-menu"><h2>THE MANY COURSES OF AN AFTERNOON</h2>${p.jobs.map((j, i) => `<div class="tea-course"><span class="tea-course-no">${['I', 'II', 'III', 'IV', 'V', 'VI'][i % 6]}</span>${j}</div>`).join('')}</div>
      <div class="tea-saucer">${label('House speciality', p.project)}${label('Tasted and documented', p.proof)}</div>
      <div class="tea-cupboard">${label('In the cupboard', p.skills)}${label('Rituals learned', p.education)}${label('Table conversation', p.languages)}</div>`,
    css: `
&{background:#5b245c;color:#fae4b3;padding:16px 25px 25px;background-image:radial-gradient(#f9c9b81c 1px,transparent 1px);background-size:16px 16px;font-family:Georgia,serif}
& .tea-topline{display:flex;justify-content:space-between;border-block:1px solid #efb49d;padding:8px 0;font:10px monospace;letter-spacing:2px}
& .tea-topline span{font-size:8px;letter-spacing:1px}
& .tea-cosmos{position:relative;height:365px;overflow:hidden}
& .tea-disc{position:absolute;width:290px;height:290px;border:40px solid #ef8b9d;border-radius:50%;top:25px;left:214px;box-shadow:0 0 0 8px #fae4b3,0 0 0 13px #d9678a;background:#ba507c;transform:rotateX(30deg)}
& .tea-table{position:absolute;inset:20px 0 0;width:100%;height:330px}
& .tea-pot{transform-origin:340px 175px;animation:b-tea-levitate 7s ease-in-out infinite;transition:rotate 1s}
& .tea-cup{transform-origin:556px 242px;animation:b-tea-cup 8s ease-in-out infinite;transition:translate 1s}
& .tea-pour{animation:b-tea-pour 4s linear infinite;transition:opacity 1s}
& .tea-orbit-text{position:absolute;top:82px;left:5px;width:190px;transform:rotate(-14deg);font:italic 900 37px/.9 Georgia,serif;color:#fae4b3;text-shadow:3px 3px #8c3b72}
& .tea-stars{animation:b-tea-stars 10s ease-in-out infinite}
& .tea-switch{position:absolute;right:10px;bottom:4px;z-index:5}
& .tea-switch button{background:#f7df64;color:#572357;border:3px solid #f8bdc4;border-radius:50%;padding:14px 22px;transform:rotate(4deg);box-shadow:4px 4px #361b47}
&[data-world-state="1"] .tea-pot{rotate:-20deg}&[data-world-state="1"] .tea-cup{translate:0 -70px}&[data-world-state="1"] .tea-pour{opacity:.15}
&[data-world-state="2"] .tea-pot{rotate:18deg}&[data-world-state="2"] .tea-cup{translate:-80px -40px}
& .tea-invitation{background:#fbe9c5;color:#652a57;border:6px double #b9517b;padding:22px 30px;text-align:center;transform:rotate(-1deg);box-shadow:8px 8px #321739;margin:0 8px 25px}
& .tea-salute{display:block;font-style:italic;font-size:12px;margin-bottom:10px}& h1{font:italic 900 44px/.95 Georgia,serif}& .world-role{font-style:italic;font-size:16px}
& .world-summary{margin-top:12px;text-align:center;font-size:14px}
& .tea-menu>h2{text-align:center;font:900 13px monospace;letter-spacing:3px;margin-bottom:20px}
& .tea-course{position:relative;border-block:2px solid #efb49d;margin:0 0 18px 18px;padding:13px 16px 13px 65px;background:#783666;border-radius:70px 8px 8px 70px}
& .tea-course:nth-child(2n){margin-left:0;margin-right:18px;background:#914269}
& .tea-course-no{position:absolute;left:14px;top:21px;font:italic 28px Georgia,serif;color:#f7d773}
& .world-job-index{display:none}& .world-when{float:right;color:#f7d773;font-size:10px}& .world-job h3{font:900 18px Georgia,serif}
& .tea-saucer{padding:24px;background:#f5c5b5;color:#5a2353;border-radius:90px 90px 30px 30px;display:grid;grid-template-columns:1.3fr 1fr;gap:24px;border:5px double #94466b}
& .tea-cupboard{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:20px;margin-top:24px;padding:0 8px}
& h2{font:italic 900 19px Georgia,serif;letter-spacing:0;text-transform:none;margin-bottom:9px}
@keyframes b-tea-levitate{0%,100%{transform:translateY(-8px) rotate(-4deg)}50%{transform:translateY(7px) rotate(2deg)}}@keyframes b-tea-cup{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}@keyframes b-tea-pour{to{stroke-dashoffset:-76}}@keyframes b-tea-stars{50%{transform:translateY(10px)}}`,
  },
  {
    id: 'glassblower-ledger', name: 'Glassblower Ledger', area: 'Craft',
    formula: 'glassblowing furnace × iridescent molten object × workshop specimens of a working life',
    render: (p) => `<div class="glass-sign"><span>HOT SHOP / DO NOT TOUCH THE SUN</span><b>GLASS / WORKS</b></div>
      <div class="glass-hotshop"><div class="glass-mouth"><div class="glass-fire"></div></div><div class="glass-pipe" aria-hidden="true"></div><svg class="glass-object" viewBox="0 0 400 330" aria-hidden="true"><defs><linearGradient id="b-glass-color" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#70e1d7"/><stop offset=".35" stop-color="#ccf1b8"/><stop offset=".6" stop-color="#fa8b71"/><stop offset=".85" stop-color="#b975b4"/><stop offset="1" stop-color="#3daea9"/></linearGradient></defs><g class="glass-vessel"><path d="M162 38h76l-10 38q-5 26 20 48c94 78 87 171-48 177C64 295 57 202 151 124q25-22 20-48Z" fill="url(#b-glass-color)" fill-opacity=".88" stroke="#affff4" stroke-width="4"/><path d="M165 103q43 20 72 0M134 143q85 25 134 0M111 181q89 23 178 0M101 222q101 26 200 0M116 262q87 19 168 0" fill="none" stroke="#073c4a" stroke-width="10" opacity=".4"/><path d="M181 73q17 30-26 95t-17 83" fill="none" stroke="#e5ffed" stroke-width="14" stroke-linecap="round" opacity=".65"/></g></svg><div class="glass-controls"><span>FORM STUDIES / LIVE</span>${action('TURN THE BLOWPIPE', ['STRETCH THE NECK', 'RETURN TO THE FURNACE', 'TURN THE BLOWPIPE'])}<div class="glass-knobs"><i></i><i></i><i></i></div></div></div>
      <div class="glass-maker">${p.identity}${p.summary}</div>
      <div class="glass-specimens">${p.jobs.map((j, i) => `<div class="glass-specimen"><span class="glass-specimen-mark">FORM ${String(i + 1).padStart(2, '0')} / ANNEALED</span>${j}</div>`).join('')}</div>
      <div class="glass-ledger">${label('Signature piece', p.project)}${label('Maker’s marks', p.proof)}</div>
      <div class="glass-tools">${label('Tools on the bench', p.skills)}${label('Apprenticeship', p.education)}${label('Shop languages', p.languages)}</div>`,
    css: `
&{padding:18px 22px 24px;background:#142d37;color:#daf8e9;font-family:Arial,sans-serif;background-image:repeating-linear-gradient(0deg,transparent 0 61px,#8cc2bc10 61px 62px)}
& .glass-sign{display:flex;align-items:flex-end;justify-content:space-between;border-bottom:4px solid #f39e6a;padding:8px 0 12px}& .glass-sign span{font:9px monospace;letter-spacing:2px;width:185px}& .glass-sign b{font:900 43px/.9 Impact,sans-serif;color:#f39e6a;letter-spacing:1px}
& .glass-hotshop{position:relative;height:320px;overflow:hidden;border-bottom:2px solid #5f9c9c;background:radial-gradient(ellipse at 10% 70%,#8b3d22,transparent 45%),#0d202b}
& .glass-mouth{position:absolute;left:-70px;top:48px;width:220px;height:245px;border:30px ridge #814a36;border-radius:50%;background:#f9d666;overflow:hidden;box-shadow:0 0 35px #fc6b2144}
& .glass-fire{position:absolute;inset:-20px;background:repeating-conic-gradient(from 12deg,#f8ce69 0deg 20deg,#e65e27 20deg 40deg,#b03e20 40deg 50deg);animation:b-glass-fire 20s linear infinite;filter:blur(12px)}
& .glass-pipe{position:absolute;left:50px;top:119px;width:350px;height:9px;background:linear-gradient(#fff8cf,#999b8d,#353b3b);transform:rotate(-19deg);transform-origin:0 50%;z-index:2}
& .glass-object{position:absolute;left:195px;top:5px;width:350px;height:305px;filter:drop-shadow(0 12px 15px #00141c)}
& .glass-vessel{transform-origin:200px 168px;animation:b-glass-turn 13s ease-in-out infinite;transition:scale 1.3s,rotate 1.3s}
& .glass-controls{position:absolute;right:14px;top:88px;width:151px;padding:13px;border:2px solid #628681;background:#183f43}
& .glass-controls>span{font:9px monospace;letter-spacing:2px;display:block;margin-bottom:12px;color:#d7c79f}
& .glass-controls button{background:#ef9c6b;color:#273633;border:3px outset #f8b582;font-size:10px;padding:10px}
& .glass-knobs{display:flex;gap:9px;margin-top:16px}& .glass-knobs i{width:30px;height:30px;border-radius:50%;background:conic-gradient(#c9ccaf,#526d65,#c9ccaf);border:3px solid #102b2c;box-shadow:1px 3px #0005}
&[data-world-state="1"] .glass-vessel{rotate:25deg;scale:1 .94}&[data-world-state="2"] .glass-vessel{rotate:-8deg;scale:.78 1.08}
& .glass-maker{margin:22px 0;padding:0 18px 18px;border-bottom:1px solid #8fd7cb}
& h1{font:900 48px/.95 Arial,sans-serif;letter-spacing:-2px;color:#c8f2cf}& .world-role{color:#eead82}& .world-summary{margin-top:15px;max-width:64ch}
& .glass-specimens{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
& .glass-specimen{background:linear-gradient(135deg,#407771,#244c59 60%,#73546a);border:2px solid #a4dac4;border-radius:70px 12px 35px 12px;padding:28px 22px 18px;box-shadow:inset 8px 8px 0 #b2f4d815,5px 6px 0 #061e27}
& .glass-specimen:nth-child(3n){background:linear-gradient(140deg,#815b67,#346b69);border-radius:12px 50px 12px 50px}
& .glass-specimen-mark{display:block;font:8px monospace;letter-spacing:3px;color:#eac296;margin-bottom:12px}
& .world-job-index{display:none}& .world-job h3{font-size:17px}& .world-when{border-bottom:1px solid #99cbbb66;padding-bottom:7px}
& .glass-ledger{margin-top:24px;padding:20px 18px;background:#d7e3c9;color:#193d41;display:grid;grid-template-columns:1.2fr 1fr;gap:24px;border-inline:8px double #53847b}
& .glass-tools{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:22px;margin-top:20px;padding:0 8px}
& h2{font:900 12px monospace;letter-spacing:2px;text-transform:uppercase}
@keyframes b-glass-fire{to{transform:rotate(360deg)}}@keyframes b-glass-turn{0%,100%{transform:rotate(-3deg) scaleX(.94)}50%{transform:rotate(4deg) scaleX(1.04)}}`,
  },
  {
    id: 'apothecary-cabinet', name: 'Apothecary Cabinet', area: 'Archives',
    formula: 'curiosity apothecary × impossible specimen bottles × drawers full of actual experience',
    render: (p) => `<div class="apo-pediment"><span>THE CABINET OF USEFUL PECULIARITIES</span><b>NO CURE FOR CURIOSITY</b></div>
      <div class="apo-shelf"><div class="apo-bottle apo-tall"><i></i><em>ESSENCE<br>OF<br>DOING</em><div class="apo-bubbles">${repeat(5, (i) => `<b style="--bubble:${i}"></b>`)}</div></div><div class="apo-bottle apo-round"><i></i><em>ONE<br>MORE<br>QUESTION</em></div><div class="apo-moth"><svg viewBox="0 0 190 150" aria-hidden="true"><g class="apo-wing"><path d="M95 69Q14-19 11 73Q13 114 91 84Q7 92 41 137Q74 150 95 86" fill="#d4ad68" stroke="#442f24" stroke-width="4"/><path d="M95 69Q176-19 179 73Q177 114 99 84Q183 92 149 137Q116 150 95 86" fill="#ba7d42" stroke="#442f24" stroke-width="4"/><circle cx="51" cy="70" r="17" fill="#463627"/><circle cx="139" cy="70" r="17" fill="#463627"/><circle cx="51" cy="70" r="8" fill="#e6c69b"/><circle cx="139" cy="70" r="8" fill="#e6c69b"/></g><path d="M95 53v73m0-73-13-19m13 19 13-19" stroke="#422d22" stroke-width="8" fill="none"/></svg><span>SPECIMEN / RESTLESS</span></div><div class="apo-switch">${action('INSPECT THE SPECIMENS', ['AGITATE THE ELIXIR', 'RESEAL THE CABINET', 'INSPECT THE SPECIMENS'])}</div></div>
      <div class="apo-label">${p.identity}${p.summary}</div>
      <div class="apo-drawers">${p.jobs.map((j, i) => `<div class="apo-drawer"><div class="apo-drawer-front"><span>DRAWER ${String(i + 1).padStart(2, '0')}</span><i></i></div><div class="apo-drawer-card">${j}</div></div>`).join('')}</div>
      <div class="apo-prescription">${label('Proven preparation', p.project)}${label('Evidence, not folklore', p.proof)}</div>
      <div class="apo-index">${label('Ingredients', p.skills)}${label('Lineage', p.education)}${label('Labels available in', p.languages)}</div>`,
    css: `
&{background:#3c2b21;color:#eee1ba;padding:22px 25px 25px;font-family:Georgia,serif;border:12px ridge #765034;background-image:repeating-linear-gradient(4deg,#4b352800 0 9px,#a3774933 10px 11px)}
& .apo-pediment{text-align:center;border:5px double #c89d62;border-radius:50% 50% 0 0;padding:21px 8px 10px;background:#2c241a;color:#f0daa3}
& .apo-pediment span{font:900 15px Georgia,serif;letter-spacing:2px}& .apo-pediment b{display:block;font:8px monospace;letter-spacing:3px;margin-top:9px}
& .apo-shelf{position:relative;height:255px;background:linear-gradient(90deg,#080f0dcc,#1f3025 50%,#090f0b);border-bottom:16px ridge #775238;box-shadow:inset 0 8px 20px #0008;overflow:hidden}
& .apo-bottle{position:absolute;border:5px solid #79916d;box-shadow:inset 8px 0 0 #b6c89e44,inset -12px 0 0 #07251f77,5px 8px 5px #0006;background:linear-gradient(transparent 15%,#41613a 16%,#698943);bottom:5px;transition:rotate 1s,translate 1s}
& .apo-tall{left:45px;width:99px;height:174px;border-radius:24px 24px 10px 10px;transform:rotate(-5deg)}
& .apo-round{left:185px;width:133px;height:146px;border-radius:45% 45% 25% 25%;background:linear-gradient(#8b633633,#b28a3c 40%,#654c25);border-color:#ae9c5f;transform:rotate(3deg)}
& .apo-bottle i{position:absolute;width:45px;height:34px;left:calc(50% - 22px);top:-35px;background:repeating-linear-gradient(90deg,#775336 0 5px,#b28555 5px 10px);border:4px solid #39291d;z-index:2}
& .apo-bottle em{display:block;position:absolute;inset:43px 8px 18px;border:4px double #6b4c2e;background:#e6d5a6;color:#4e3928;text-align:center;padding-top:8px;font:bold 12px/1.2 Georgia,serif;font-style:normal;z-index:2}
& .apo-round em{inset:30px 14px 17px;font-size:13px}
& .apo-bubbles b{position:absolute;left:calc(15px + var(--bubble)*12px);width:8px;height:8px;border:1px solid #cce097;border-radius:50%;bottom:0;animation:b-apo-bubble 5s linear infinite;animation-delay:calc(var(--bubble)*-.9s)}
& .apo-moth{position:absolute;right:25px;top:24px;width:210px;height:175px;border:8px ridge #9a714b;background:#d7c18d;transform:rotate(4deg);box-shadow:6px 9px #0006;color:#462f21;padding:5px}
& .apo-moth svg{width:100%;height:130px}& .apo-moth span{display:block;text-align:center;font:8px monospace;letter-spacing:2px}& .apo-wing{transform-origin:95px 75px;animation:b-apo-moth 6s ease-in-out infinite}
& .apo-switch{position:absolute;right:24px;bottom:7px;z-index:4}& .apo-switch button{background:#be9554;color:#2f281b;font-size:9px;border:3px outset #ddba7c}
&[data-world-state="1"] .apo-moth{transform:rotate(-6deg)}&[data-world-state="1"] .apo-tall{rotate:12deg}&[data-world-state="2"] .apo-round{rotate:-12deg;translate:0 -15px}
& .apo-label{padding:22px 27px;margin:20px 10px;background:#ead9ad;color:#4b3425;border:7px double #9d7447;box-shadow:4px 5px #201b14;text-align:center}
& h1{font:900 39px/1 Georgia,serif}& .world-role{font-style:italic}& .world-summary{margin-top:12px;font-style:italic}
& .apo-drawers{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;border:6px ridge #6e492c;background:#211b15;padding:9px}
& .apo-drawer{border:3px outset #93704c;background:#6e4e32;padding:8px;transition:transform .6s}
& .apo-drawer-front{display:flex;align-items:center;justify-content:space-between;color:#e6c78c;padding:5px 7px;font:9px monospace;letter-spacing:1px}
& .apo-drawer-front i{width:33px;height:12px;border:3px solid #b28d4e;border-radius:0 0 10px 10px;box-shadow:1px 2px #2e2318}
& .apo-drawer-card{margin-top:8px;background:#ded1ab;color:#433323;padding:14px;box-shadow:inset 0 2px 7px #6b583633}
& .world-job-index{display:none}& .world-when{font:10px monospace;border-bottom:1px solid #a28d60;padding-bottom:5px}
&[data-world-state="1"] .apo-drawer:nth-child(2n){transform:translateX(3px)}&[data-world-state="2"] .apo-drawer:nth-child(2n+1){transform:translateY(-4px)}
& .apo-prescription{margin:23px 8px 12px;background:#d1bd8d;color:#433323;display:grid;grid-template-columns:1.3fr 1fr;gap:24px;padding:24px 22px;border-radius:3px 3px 25px 3px;transform:rotate(-.5deg)}
& .apo-index{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:20px;border-top:3px double #b79a63;padding:18px 3px 0}
& h2{font:bold 15px Georgia,serif;text-transform:none;letter-spacing:0}
@keyframes b-apo-bubble{0%{transform:translateY(0);opacity:0}20%{opacity:.8}90%{opacity:.8}100%{transform:translateY(-145px);opacity:0}}@keyframes b-apo-moth{0%,100%{transform:scaleX(.98)}50%{transform:scaleX(.73)}}`,
  },
  {
    id: 'coral-city', name: 'Coral City', area: 'Nature',
    formula: 'living reef megacity × polyp architecture × the accumulated structure of a career',
    render: (p) => `<div class="coral-banner"><span>MUNICIPALITY OF THE</span><strong>LIVING REEF</strong><em>EVERY FLOOR WAS BUILT BY SOMEBODY</em></div>
      <div class="coral-ocean"><svg viewBox="0 0 720 310" aria-hidden="true"><defs><linearGradient id="b-coral-sea" x2="0" y2="1"><stop stop-color="#075c75"/><stop offset="1" stop-color="#102c58"/></linearGradient></defs><rect width="720" height="310" fill="url(#b-coral-sea)"/><g class="coral-light" stroke="#88e6cb" stroke-width="40" opacity=".12"><path d="M120-30 20 350M270-30 220 350M450-30 470 350M600-30 700 350"/></g><g class="coral-growing" fill="none" stroke="#fd927b" stroke-linecap="round" stroke-linejoin="round"><path d="M175 310V166L122 120V64M175 227l77-67V85M175 168V59m-53 66-52-18V54m52 28 39-33m91 87 34-20V56m-111 40 36-26V24" stroke-width="21"/><path d="M520 310V143l-55-40V44m55 180 76-62V95m-76 68 36-71V35m40 116 46-28V60m-122 94-89 65v-70m34-40-33-25V18" stroke-width="16"/></g><g fill="#ffe3a8">${repeat(16, (i) => `<circle cx="${65 + (i * 43) % 595}" cy="${56 + (i * 59) % 210}" r="${4 + i % 3}"/>`)}</g><g class="coral-school" fill="#9ee2cf">${repeat(7, (i) => `<path d="M${290 + i * 24} ${72 + (i % 3) * 18}q18-12 27 0-9 12-27 0l-9 8v-16Z"/>`)}</g><path d="M0 289q52-28 98-6t95 0 86 6 83-10 84 8 87-10 91 7 96-2v35H0Z" fill="#d17883"/></svg><div class="coral-plaque">${action('OPEN THE NIGHT REEF', ['FOLLOW THE CURRENT', 'RETURN TO DAYLIGHT', 'OPEN THE NIGHT REEF'])}<span>PUBLIC WORKS / CONTINUOUS GROWTH</span></div></div>
      <div class="coral-citizen">${p.identity}${p.summary}</div>
      <div class="coral-neighbourhoods"><div class="coral-spine" aria-hidden="true"></div>${p.jobs.map((j, i) => `<div class="coral-district"><span class="coral-lot">LIVING STRUCTURE ${String(i + 1).padStart(2, '0')}</span>${j}</div>`).join('')}</div>
      <div class="coral-foundations">${label('Load-bearing work', p.project)}${label('Built, recorded, retained', p.proof)}</div>
      <div class="coral-services">${label('The city’s systems', p.skills)}${label('Foundations', p.education)}${label('Across the reef', p.languages)}</div>`,
    css: `
&{padding:18px 24px 26px;background:#102d50;color:#c5eee0;font-family:Arial,sans-serif;background-image:radial-gradient(#77baa91c 2px,transparent 2px);background-size:25px 25px}
& .coral-banner{border:3px solid #ef937f;padding:12px 17px;color:#ffb28c;position:relative}
& .coral-banner>span{font:10px monospace;letter-spacing:5px;display:block}& .coral-banner strong{font:900 64px/.9 Impact,sans-serif;letter-spacing:1px;display:block;margin:6px 0}
& .coral-banner em{position:absolute;right:10px;top:19px;writing-mode:vertical-rl;font:7px monospace;letter-spacing:1px}
& .coral-ocean{height:310px;position:relative;border-inline:3px solid #ed927f;overflow:hidden;margin-bottom:25px}
& .coral-ocean svg{width:100%;height:100%}& .coral-growing{transform-origin:360px 310px;animation:b-coral-sway 12s ease-in-out infinite}
& .coral-school{animation:b-coral-school 18s linear infinite;transition:fill 1s}
& .coral-light{animation:b-coral-light 10s ease-in-out infinite}
& .coral-plaque{position:absolute;left:20px;bottom:15px;right:20px;display:flex;gap:18px;align-items:center}
& .coral-plaque button{background:#faac88;color:#13394f;border:3px solid #ffdbb0;box-shadow:4px 4px #082033}
& .coral-plaque span{font:8px monospace;letter-spacing:2px;color:#fff0bd;background:#123650;padding:8px}
&[data-world-state="1"] .coral-ocean{filter:hue-rotate(48deg) brightness(.72)}&[data-world-state="1"] .coral-school{fill:#f9d2ff}
&[data-world-state="2"] .coral-school{animation-direction:reverse;fill:#f2cf70}&[data-world-state="2"] .coral-growing{stroke:#ffd098}
& .coral-citizen{padding:20px 26px 25px;background:#d3ede0;color:#164359;border-radius:48px 8px 48px 8px;border:5px solid #ec9987;box-shadow:7px 7px #081d39}
& h1{font:900 44px/.96 Arial,sans-serif;letter-spacing:-2px}& .world-role{font-size:17px;color:#914d62}& .world-summary{margin-top:12px}
& .coral-neighbourhoods{position:relative;padding:28px 0 14px;display:flex;flex-direction:column;gap:20px}
& .coral-spine{position:absolute;left:50%;width:18px;top:15px;bottom:0;background:repeating-linear-gradient(#eea083 0 22px,#c56886 22px 28px);border-radius:18px}
& .coral-district{position:relative;width:86%;padding:17px 20px;background:#225972;border:3px solid #a1daca;border-radius:28px 6px 28px 6px;box-shadow:5px 5px #051e37}
& .coral-district:nth-child(2n+1){align-self:flex-end;background:#754662;border-color:#ebaf98;border-radius:6px 28px 6px 28px}
& .coral-lot{font:9px monospace;letter-spacing:2px;color:#f8d6aa;display:block;margin-bottom:9px}
& .world-job-index{float:right;font:900 41px/.9 Impact,sans-serif;opacity:.35;margin:4px 0 6px 13px}& .world-when{display:inline-block;background:#0c3045;color:#e6d8a7;padding:4px 7px;margin-bottom:7px}
& .world-job h3{font-size:18px}& .coral-foundations{margin-top:16px;padding:20px 24px;background:#d79586;color:#25374f;display:grid;grid-template-columns:1.2fr 1fr;gap:24px;border-radius:10px 50px 10px 50px}
& .coral-services{display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:20px;margin-top:22px;border-top:3px double #8ec4ba;padding-top:18px}
& h2{font:900 14px Arial,sans-serif;text-transform:uppercase;letter-spacing:1px}
@keyframes b-coral-sway{0%,100%{transform:skewX(-1.5deg)}50%{transform:skewX(2deg)}}@keyframes b-coral-school{0%{transform:translateX(-320px)}100%{transform:translateX(390px)}}@keyframes b-coral-light{50%{transform:translateX(27px)}}`,
  },
  {
    id: 'lunar-lander-checklist', name: 'Lunar Lander Checklist', area: 'Space',
    formula: 'lunar lander flight deck × vector arcade descent × mission cards as career evidence',
    render: (p) => `<div class="lunar-top"><span>PERSONNEL / FLIGHT OPERATIONS</span><b>LM—CV</b></div><div class="lunar-pilot">${p.identity}</div>
      <div class="lunar-console"><div class="lunar-screen"><svg viewBox="0 0 570 300" aria-hidden="true"><defs><pattern id="b-lunar-grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#3c7553" stroke-width=".5"/></pattern></defs><rect width="570" height="300" fill="#061813"/><rect width="570" height="300" fill="url(#b-lunar-grid)"/><circle cx="455" cy="65" r="34" fill="none" stroke="#83bf91"/><path d="M433 39q32 12 11 55m-20-32h61" fill="none" stroke="#83bf91"/><path d="M0 257 31 244 51 250 84 220 130 242 184 240 216 252 277 252 322 222 358 239 383 226 420 252 459 224 492 251 529 219 570 241V300H0Z" fill="#183e2d" stroke="#b6e7aa" stroke-width="2"/><path class="lunar-path" d="M37 26Q91 152 270 117T365 211" fill="none" stroke="#86c792" stroke-width="2" stroke-dasharray="6 9"/><g class="lunar-lander"><path d="m263 125 25-18 25 18v30h-50Zm0 30-18 35m68-35 18 35m-95 0h22m63 0h22M272 155l-5 17h42l-5-17M288 107V88m-9 0h18" fill="#172e27" stroke="#d3ecc4" stroke-width="3"/><rect x="274" y="129" width="28" height="16" fill="#8fc79d"/><path class="lunar-plume" d="m276 174 12 38 12-38" fill="#e6c866"/></g><path d="M230 258h85m-85 7h85" stroke="#e6c866" stroke-width="4"/><text x="236" y="284" fill="#e6c866" font-size="10" font-family="monospace">LANDING ZONE</text><g fill="#ccf2bd">${repeat(13, (i) => `<circle cx="${20 + (i * 89) % 530}" cy="${12 + (i * 37) % 135}" r="1.4"/>`)}</g></svg><span class="lunar-screen-note">DESIGN SIMULATION / MANUAL THRUST</span></div><div class="lunar-switches"><span>DESCENT<br>CONTROL</span><div class="lunar-meter"><i></i></div>${action('FIRE THRUSTER', ['COAST TO THE RIGHT', 'RESET DESCENT', 'FIRE THRUSTER'])}<div class="lunar-lights"><i></i><i></i><i></i></div><em>VISUAL / NO AUDIO</em></div></div>
      <div class="lunar-brief">${p.summary}</div><div class="lunar-manifest"><h2>FLIGHT HISTORY / HUMAN READABLE</h2>${p.jobs.map((j, i) => `<div class="lunar-mission"><div class="lunar-mission-no">${String(i + 1).padStart(2, '0')}<i>STAGE</i></div>${j}</div>`).join('')}</div>
      <div class="lunar-paper">${label('Payload manifest', p.project)}${label('Returned evidence', p.proof)}</div><div class="lunar-systems">${label('On-board systems', p.skills)}${label('Flight training', p.education)}${label('Ground communications', p.languages)}</div>`,
    css: `
&{padding:18px 22px 28px;background:#202c28;color:#dae7c9;font-family:'Courier New',monospace;border:9px ridge #7d8976}
& .lunar-top{display:flex;justify-content:space-between;border-bottom:4px solid #d6a744;padding:0 0 8px;color:#e0b45a;font-size:11px;letter-spacing:3px}& .lunar-top b{font-size:18px}
& .lunar-pilot{padding:17px 9px}& h1{font:900 44px/.96 Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;color:#f0dfae}& .world-role{font-size:15px}
& .lunar-console{display:grid;grid-template-columns:minmax(0,1fr) 137px;gap:12px;background:#131e19;border:7px ridge #818776;padding:12px;box-shadow:0 8px #0a1710}
& .lunar-screen{position:relative;min-height:282px;border:8px inset #4f6454;background:#071c13;border-radius:8px;overflow:hidden}
& .lunar-screen svg{width:100%;height:100%;display:block}& .lunar-screen:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(transparent 0 3px,#00190a55 3px 4px);pointer-events:none}
& .lunar-screen-note{position:absolute;top:10px;left:9px;font:7px monospace;letter-spacing:1px;color:#b1d999}
& .lunar-path{animation:b-lunar-route 10s linear infinite}& .lunar-lander{transform-origin:288px 160px;animation:b-lunar-hover 8s ease-in-out infinite;transition:translate 1.2s}
& .lunar-plume{transform-origin:288px 174px;animation:b-lunar-plume 2s ease-in-out infinite}
& .lunar-switches{text-align:center;padding:12px 4px}& .lunar-switches>span{font:900 12px monospace;letter-spacing:2px;color:#d4b45b}
& .lunar-meter{height:66px;width:86px;margin:14px auto;border:4px inset #4d5b45;background:repeating-linear-gradient(90deg,#d8d7b7 0 2px,#283a2b 2px 13px);position:relative;overflow:hidden}
& .lunar-meter i{position:absolute;left:0;top:30px;width:78px;height:27px;background:#d4bd6c;clip-path:polygon(0 95%,20% 80%,35% 50%,50% 65%,65% 15%,83% 40%,100% 0,100% 100%,0 100%);animation:b-lunar-meter 7s ease-in-out infinite}
& .lunar-switches button{background:#b44f32;color:#fff0c7;border:4px outset #d17b52;padding:11px 5px;width:100%;font-size:9px;box-shadow:0 3px #0b140e}
& .lunar-lights{display:flex;justify-content:center;gap:8px;margin:17px 0}& .lunar-lights i{width:13px;height:13px;border-radius:50%;background:#aacf70;box-shadow:0 0 8px #9fc76466;border:2px solid #d6d49b}& .lunar-lights i:nth-child(2){background:#d6a744}
& .lunar-switches em{font:7px monospace;letter-spacing:1px;color:#a9b99d}
&[data-world-state="1"] .lunar-lander{translate:0 -50px}&[data-world-state="2"] .lunar-lander{translate:75px -20px}&[data-world-state="1"] .lunar-plume{fill:#fff3b5;scale:1.4}
& .lunar-brief{padding:18px 12px;border-bottom:2px solid #77906c;margin:13px 0;color:#d5d9b5}
& .lunar-manifest>h2{font:900 11px monospace;letter-spacing:2px;background:#d4c393;color:#293b2e;padding:9px 12px}
& .lunar-mission{display:grid;grid-template-columns:60px 1fr;gap:18px;padding:15px 8px;border-bottom:1px solid #788e6688}
& .lunar-mission-no{font:900 33px Arial,sans-serif;color:#d5b15e;border:2px solid #7e926b;text-align:center;align-self:start;padding:9px 3px}& .lunar-mission-no i{font:7px monospace;display:block;letter-spacing:2px}
& .world-job-index{display:none}& .world-job h3{font:900 17px Arial,sans-serif}& .world-when{float:right;color:#cbbd85}
& .lunar-paper{background:#e7dfbd;color:#213b2b;display:grid;grid-template-columns:1.3fr 1fr;gap:25px;padding:21px;margin:22px 7px;transform:rotate(-1deg);box-shadow:5px 5px #07180d;border-top:8px solid #677b5a}
& .lunar-systems{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:18px;padding:0 8px}& h2{font:900 12px monospace;letter-spacing:1px}
@keyframes b-lunar-hover{0%,100%{transform:translateY(-2px) rotate(-2deg)}50%{transform:translateY(10px) rotate(2deg)}}@keyframes b-lunar-plume{0%,100%{transform:scaleY(.7)}50%{transform:scaleY(1.2)}}@keyframes b-lunar-route{to{stroke-dashoffset:-150}}@keyframes b-lunar-meter{50%{transform:translateY(-13px)}}`,
  },
  {
    id: 'migration-passport', name: 'Migration Passport', area: 'Nature',
    formula: 'bird migration customs × stamped field passport × a flying career across imagined borders',
    render: (p) => `<div class="migration-cover"><div class="migration-seal" aria-hidden="true"><svg viewBox="-30 -30 60 60">${bird}</svg></div><div><span>UNION OF UNBORDERED SKIES</span><b>PASSPORT</b><em>FOR BIRDS WITH WORK TO SHOW</em></div></div>
      <div class="migration-map"><svg viewBox="0 0 720 255" aria-hidden="true"><defs><pattern id="b-migration-grid" width="60" height="45" patternUnits="userSpaceOnUse"><path d="M60 0H0V45" fill="none" stroke="#486a702b"/></pattern></defs><rect width="720" height="255" fill="#d8e2ca"/><rect width="720" height="255" fill="url(#b-migration-grid)"/><path d="m36 35 94-12 43 24 35-3 39 38-47 25 20 37-36 65-33-20-17-56-64-35-24-41Zm279 1 52-11 61 42-31 31 29 40-44 80-33-20-15-66-26-23 16-34Zm163 12 54-22 86 16 26 42-69 39-43-24-66-15Zm94 123 54-14 50 30-25 43-69-3Z" fill="#9aa986" stroke="#758765" stroke-width="2"/><path class="migration-route" d="M115 72Q263-6 365 84T604 191" fill="none" stroke="#b45137" stroke-width="4" stroke-dasharray="8 8"/><g fill="#ab5036"><circle cx="115" cy="72" r="7"/><circle cx="365" cy="84" r="7"/><circle cx="604" cy="191" r="7"/></g><g class="migration-flock" fill="#263d45">${repeat(7, (i) => `<g transform="translate(${200 + i * 39},${130 + Math.abs(i - 3) * 17}) scale(.65)">${bird}</g>`)}</g><path d="m45 190 0 32m-16-16h32m-16-16-7 14h14Z" fill="none" stroke="#344f58" stroke-width="2"/><text x="39" y="182" font-size="11" fill="#344f58" font-family="monospace">N</text></svg><div class="migration-weather">${action('FOLLOW THE WARM FRONT', ['CROSS THE NIGHT SKY', 'RETURN WITH THE SPRING', 'FOLLOW THE WARM FRONT'])}<span>SEASONAL ROUTE / VISUAL MAP</span></div></div>
      <div class="migration-identity"><div class="migration-watermark" aria-hidden="true">${bird.replace('<path', '<svg viewBox="-30 -30 60 60"><path').replace('/>', '/></svg>')}</div><span class="migration-field">IDENTITY OF THE BEARER</span>${p.identity}${p.summary}</div>
      <div class="migration-stamps">${p.jobs.map((j, i) => `<div class="migration-entry"><span class="migration-stamp">PASSAGE<br>${String(i + 1).padStart(2, '0')}<br>RECORDED</span>${j}</div>`).join('')}</div>
      <div class="migration-annex">${label('Carried across borders', p.project)}${label('Evidence in the field', p.proof)}</div><div class="migration-folio">${label('Permitted cargo', p.skills)}${label('Places of learning', p.education)}${label('Calls recognised', p.languages)}</div>`,
    css: `
&{padding:22px 25px 28px;background:#e8e2c9;color:#293f45;font-family:Georgia,serif;border:12px solid #294c49;background-image:repeating-radial-gradient(ellipse at 50% 30%,transparent 0 17px,#718f7f13 17px 18px)}
& .migration-cover{display:flex;align-items:center;gap:24px;background:#294c49;color:#dec990;padding:20px 22px;margin:-6px -9px 14px;border:4px double #beae70}
& .migration-cover span{font:9px monospace;letter-spacing:3px}& .migration-cover b{display:block;font:900 52px/.95 Georgia,serif;letter-spacing:4px;margin:7px 0}& .migration-cover em{font:9px monospace;letter-spacing:2px}
& .migration-seal{width:102px;height:102px;flex-shrink:0;border:4px double #d9c58c;border-radius:50%;display:grid;place-items:center}& .migration-seal svg{width:76px;height:76px;color:#d9c58c}
& .migration-map{position:relative;height:255px;border:3px solid #6b8273;margin:0 -2px;overflow:hidden;transition:filter 1s}
& .migration-map>svg{width:100%;height:100%}& .migration-route{animation:b-migration-route 14s linear infinite}& .migration-flock{animation:b-migration-fly 12s ease-in-out infinite}
& .migration-flock{transition:translate 1s,scale 1s;transform-origin:360px 130px}
&[data-world-state="1"] .migration-flock{translate:95px -45px;scale:1.2;animation-direction:reverse}
&[data-world-state="2"] .migration-flock{translate:-95px 28px;scale:1 -1}
&[data-world-state="1"] .migration-route{animation-direction:reverse;stroke:#a36b24}
&[data-world-state="2"] .migration-route{stroke:#f4edb8;stroke-dasharray:3 12}
& .migration-weather{position:absolute;bottom:9px;left:12px;right:12px;display:flex;align-items:center;gap:12px}
& .migration-weather button{background:#294e4b;color:#f5e8b5;border:2px solid #bcc596;font:900 9px monospace;padding:9px 13px}& .migration-weather span{font:7px monospace;background:#e3e4cce0;padding:7px;color:#42595b}
&[data-world-state="1"] .migration-map{filter:sepia(.45) saturate(1.4)}&[data-world-state="2"] .migration-map{filter:hue-rotate(85deg) brightness(.8)}
& .migration-identity{position:relative;padding:23px 25px;border:4px double #819180;margin:17px 0;overflow:hidden;background:#f4eacf99}
& .migration-watermark{position:absolute;right:20px;top:10px;width:160px;height:160px;opacity:.09;transform:rotate(-12deg);pointer-events:none}& .migration-watermark svg{width:100%;height:100%}
& .migration-field{font:8px monospace;letter-spacing:3px;display:block;color:#9f5d3d;margin-bottom:10px}& h1{font:900 39px/.96 Georgia,serif;text-transform:uppercase;letter-spacing:1px}& .world-role{font-size:15px}& .world-summary{margin-top:12px;max-width:62ch}
& .migration-stamps{position:relative;padding:0 4px;background:linear-gradient(90deg,transparent 49.8%,#998d6e55 50%,transparent 50.3%);display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 28px}
& .migration-entry{padding:17px 12px 14px;border-bottom:2px solid #8fa084;position:relative}
& .migration-stamp{float:right;width:88px;height:88px;border:3px double #a35748;border-radius:50%;color:#a35748;font:900 10px/1.3 monospace;text-align:center;padding-top:21px;margin:0 0 10px 10px;transform:rotate(12deg)}
& .migration-entry:nth-child(2n) .migration-stamp{color:#356578;border-color:#356578;transform:rotate(-15deg);border-radius:8px}
& .world-job-index{display:none}& .world-when{font:900 10px monospace;color:#46685b}& .world-job h3{font-size:16px}
& .migration-annex{display:grid;grid-template-columns:1.2fr 1fr;gap:28px;padding:20px;background:#c4cba9;border-inline:6px double #47645b;margin:20px 0;transform:rotate(-.6deg)}
& .migration-folio{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:23px;padding:4px 12px}& h2{font:900 11px monospace;letter-spacing:2px;text-transform:uppercase}
@keyframes b-migration-route{to{stroke-dashoffset:-160}}@keyframes b-migration-fly{0%,100%{transform:translate(-30px,10px)}50%{transform:translate(45px,-18px)}}`,
  },
  {
    id: 'cipher-bureau', name: 'Cipher Bureau', area: 'Communication',
    formula: 'rotary cipher desk × alphabet wheels × plaintext employment intercepts',
    render: (p) => `<div class="cipher-heading"><b>THE CIPHER BUREAU</b><span>READ THE PERSON / TURN THE MACHINE</span></div>
      <div class="cipher-machine"><div class="cipher-wheel"><div class="cipher-outer">${repeat(26, (i) => `<span style="transform:rotate(${i * 360 / 26}deg) translateY(-143px)">${String.fromCharCode(65 + i)}</span>`)}</div><div class="cipher-inner">${repeat(26, (i) => `<span style="transform:rotate(${i * 360 / 26}deg) translateY(-101px)">${String.fromCharCode(90 - i)}</span>`)}</div><div class="cipher-hub"><b>CV</b><span>PLAIN<br>TEXT</span></div><div class="cipher-pointer"></div></div><div class="cipher-operator"><div class="cipher-lamp"><i></i><span>SIGNAL PRESENT</span></div><div class="cipher-tape">THERE IS NO SUBSTITUTE<br>FOR THE ACTUAL WORK.<br>————————————<br>READ THE RECEIPTS.</div>${action('ADVANCE THE ROTOR', ['SHIFT THE ALPHABET', 'RESET THE KEY', 'ADVANCE THE ROTOR'])}<div class="cipher-keys" aria-hidden="true">${'QWERTYUIOP'.split('').map((k) => `<i>${k}</i>`).join('')}</div></div></div>
      <div class="cipher-transcript"><span>DECODED IDENTITY / LEAVE IN PLAIN TEXT</span>${p.identity}${p.summary}</div>
      <div class="cipher-messages">${p.jobs.map((j, i) => `<div class="cipher-message"><div class="cipher-routing"><span>MESSAGE ${String(i + 1).padStart(3, '0')}</span><b>KEEP / FILE</b></div>${j}</div>`).join('')}</div>
      <div class="cipher-case">${label('Key evidence', p.project)}${label('Source documents', p.proof)}</div>
      <div class="cipher-codebook">${label('Working vocabulary', p.skills)}${label('Training record', p.education)}${label('Readable languages', p.languages)}</div>`,
    css: `
&{background:#5e6251;color:#262f29;padding:18px 24px 26px;font-family:'Courier New',monospace;background-image:repeating-linear-gradient(90deg,transparent 0 40px,#29382d15 40px 41px)}
& .cipher-heading{border-block:5px double #d7d2ae;color:#eee8c5;padding:11px 0;display:flex;justify-content:space-between;align-items:center}
& .cipher-heading>b{font:900 31px/.9 Georgia,serif;letter-spacing:1px}& .cipher-heading>span{font:8px monospace;width:150px;letter-spacing:2px;text-align:right}
& .cipher-machine{position:relative;padding:17px 14px;background:#252e28;margin-top:15px;display:grid;grid-template-columns:355px 1fr;gap:18px;border:9px ridge #9a936e;box-shadow:0 7px #2d352c}
& .cipher-wheel{position:relative;width:334px;height:334px;border-radius:50%;background:#c8ba83;border:8px solid #857746;box-shadow:inset 0 0 0 3px #f7e7ad,0 0 0 2px #131d17}
& .cipher-outer{position:absolute;inset:5px;border:2px solid #574a30;border-radius:50%}& .cipher-inner{position:absolute;inset:45px;border:5px double #574a30;border-radius:50%;background:#828972;animation:b-cipher-turn 60s linear infinite;transition:rotate 1s}
& .cipher-outer>span,& .cipher-inner>span{position:absolute;top:calc(50% - 9px);left:calc(50% - 6px);font:900 16px monospace;transform-origin:6px 9px}
& .cipher-inner>span{font-size:13px;color:#f4edc4}
& .cipher-hub{position:absolute;inset:102px;border:7px ridge #aba47b;background:radial-gradient(#c6bb8f,#7c785a);border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:4px 5px 8px #16211955;z-index:2}
& .cipher-hub>b{font:900 35px Georgia,serif;color:#394235}& .cipher-hub>span{font:8px monospace;text-align:center;letter-spacing:2px}
& .cipher-pointer{position:absolute;width:20px;height:43px;top:-6px;left:148px;background:#a84e31;clip-path:polygon(0 0,100% 0,50% 100%);z-index:3}
& .cipher-operator{padding:8px 0;color:#e4dec1;display:flex;flex-direction:column;justify-content:space-between;gap:15px}
& .cipher-lamp{display:flex;align-items:center;gap:9px;border-bottom:1px solid #959b7a;padding:0 0 12px;font:8px monospace;letter-spacing:2px}
& .cipher-lamp i{width:19px;height:19px;border:3px solid #c0c29d;border-radius:50%;background:#c5d68a;box-shadow:0 0 12px #c5d68a44}
& .cipher-tape{background:#e2dbb5;color:#34402e;font:900 11px/1.8 monospace;padding:12px 13px;transform:rotate(-3deg);box-shadow:3px 4px #101c1455;border-bottom:3px dashed #7d7d5a}
& .cipher-operator button{background:#a55139;color:#faedc6;border:4px outset #cb8262;padding:12px 8px;font:900 10px monospace}
& .cipher-keys{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}& .cipher-keys i{display:grid;place-items:center;border:3px outset #868b6d;background:#19251e;color:#eee7bc;font:900 12px monospace;height:27px;border-radius:50%}
&[data-world-state="1"] .cipher-inner{rotate:83deg}&[data-world-state="2"] .cipher-inner{rotate:193deg}&[data-world-state="1"] .cipher-tape{transform:translateY(-4px) rotate(2deg)}&[data-world-state="2"] .cipher-tape{transform:translateY(4px) rotate(-1deg)}
& .cipher-transcript{position:relative;margin:26px 12px 22px;padding:18px 23px;background:#e9e0b8;border-inline:4px double #a1a17b;box-shadow:5px 6px #2c382a}
& .cipher-transcript>span{font:9px monospace;letter-spacing:2px;color:#9b4b35;display:block;border-bottom:1px solid #9b9976;padding-bottom:7px;margin-bottom:12px}
& h1{font:900 38px/.96 'Courier New',monospace;letter-spacing:-1px}& .world-role{font-size:14px}& .world-summary{margin-top:13px}
& .cipher-messages{display:flex;flex-direction:column;gap:13px;padding:0 9px}
& .cipher-message{padding:13px 20px 10px;background:#d4ceab;border-left:9px solid #8d4938;transform:rotate(-.4deg);box-shadow:3px 4px #29382a88}
& .cipher-message:nth-child(2n){transform:rotate(.6deg);background:#c7c9a4;border-left-color:#3f6057}
& .cipher-routing{display:flex;justify-content:space-between;border-bottom:1px dashed #75866b;padding-bottom:7px;margin-bottom:8px;font:9px monospace;letter-spacing:2px;color:#6a4b31}
& .world-job-index{display:none}& .world-job h3{font:900 16px 'Courier New',monospace}& .world-when{float:right;font-size:10px}
& .cipher-case{margin:24px 0;background:#e0d7a9;display:grid;grid-template-columns:1.3fr 1fr;gap:25px;padding:20px;border-top:12px solid #404d37}
& .cipher-codebook{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:19px;color:#eee9c6;border-top:3px double #b9be99;padding-top:18px}& h2{font:900 11px monospace;letter-spacing:2px}
@keyframes b-cipher-turn{to{transform:rotate(360deg)}}`,
  },
];
