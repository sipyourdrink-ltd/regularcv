import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  careerBounds,
  contactLine,
  deriveSpan,
  esc,
  extractYears,
  hybridLine,
  jobFullText,
  jobHeader,
  languagesLine,
  lastName,
  proofSummary,
  shortBase,
  standardSlots,
  toSumerian60,
  translitCuneiform,
  wrapFragment,
} from '../helpers.js';

const ID = 'cuneiform-tablet';

const JOB_SIGNS = ['𒆳 𒄑', '𒅗 𒇸', '𒈣 𒆠', '𒄑 𒂍', '𒆍', '𒋗 𒁹'];

export const cuneiformTabletTemplate: Template = {
  id: ID,
  name: 'Cuneiform Tablet',
  formula: 'Mesopotamian archaeology × accounting × cryptographic seals',
  kind: 'static',
  personal: false,
  fonts: ['Alegreya Sans', 'Noto Sans Cuneiform', 'IBM Plex Mono'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const proofs = view.proof || [];
    const { minYear, maxYear } = careerBounds(view);
    const invTag = `${lastName(view.name).replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'TAB'} ${maxYear}.1`;
    const span = deriveSpan(view);
    const hyb = hybridLine(view);
    const chrono = [...view.jobs].reverse();

    // Dynamic cuneiform rows on clay tablet
    const clayRows: string[] = [`<div class="ln">𒁾 ${translitCuneiform(view.name)}</div>`];
    chrono.slice(0, 6).forEach((j, i) => {
      const y = extractYears(j.when)[0] || minYear;
      clayRows.push(`<div class="ln">𒈬 ${toSumerian60(y)} ${JOB_SIGNS[i % JOB_SIGNS.length]}</div>`);
    });
    if (h) {
      const hy = extractYears(h.since)[0] || maxYear;
      clayRows.push(`<div class="ln">𒈬 ${toSumerian60(hy)} 𒁲 𒅆 𒁾</div>`);
    }

    // Museum translation obverse
    const obverse: string[] = [
      `<li><b>1</b>Tablet of ${esc(view.name)}, ${esc(view.role)}: ${esc(view.summary)}</li>`,
    ];
    chrono.forEach((j, i) => {
      obverse.push(
        `<li><b>${i + 2}</b>${esc(j.when)}: ${esc(jobHeader(j))} — ${esc(jobFullText(j))}.</li>`,
      );
    });
    if (h) {
      obverse.push(
        `<li><b>${chrono.length + 2}</b>${esc(h.since)} →: <b style="width:auto;color:#2b2118">${esc(h.name)}</b>, ${esc(h.role)}${h.license ? ` (${esc(h.license)})` : ''} — ${esc(h.what)}: ${esc(h.features.join(', '))}.${h.duties.length ? ' ' + esc(h.duties.join(', ')) + '.' : ''}${h.install ? ' ' + esc(h.install) + '.' : ''}</li>`,
      );
    }

    const base60Hi = Math.floor(minYear / 60);
    const base60Lo = minYear % 60;

    const css = `
#${ID}{background:radial-gradient(ellipse at 50% 22%,#54473b 0%,#2e2621 48%,#1c1714 100%);font-family:'Alegreya Sans',sans-serif;color:#2b2118}
#${ID} .gal{position:absolute;left:0;right:0;top:24px;text-align:center;font:400 10.5px 'Alegreya Sans',sans-serif;letter-spacing:.3em;color:#cdbb9b;text-transform:uppercase}
#${ID} .shadow{position:absolute;left:170px;top:468px;width:460px;height:40px;border-radius:50%;background:rgba(0,0,0,.55);filter:blur(16px)}
#${ID} .tab{position:absolute;left:150px;top:48px;width:494px;height:436px;border-radius:52px 46px 58px 50px/62px 58px 66px 60px;
 background:radial-gradient(ellipse at 38% 28%,#d5a678 0%,#bd8a5a 40%,#9c6a3e 78%,#7d5130 100%);
 box-shadow:inset 0 0 34px rgba(70,35,12,.55),inset 10px 12px 22px rgba(255,226,190,.28),inset -10px -14px 26px rgba(60,28,8,.45);
 clip-path:polygon(0 4%,3% 0,96% 0,100% 5%,100% 78%,97% 84%,93% 83%,90% 90%,86% 92%,84% 100%,6% 100%,0 95%);padding:20px 28px 16px;overflow:hidden}
#${ID} .seal{position:relative;height:56px;margin:0 -8px 8px;border-top:2px solid rgba(70,40,18,.55);border-bottom:2px solid rgba(70,40,18,.55);box-shadow:0 1px 0 rgba(255,225,190,.35),inset 0 1px 0 rgba(255,225,190,.25);
 background:linear-gradient(180deg,rgba(255,220,180,.14),rgba(60,30,10,.12));display:flex;align-items:center;justify-content:space-around;overflow:hidden}
#${ID} .seal span{font:400 24px/1 'Noto Sans Cuneiform',serif;color:rgba(92,56,26,.55);text-shadow:1px 1px 0 rgba(255,228,195,.35),-1px -1px 1px rgba(50,24,6,.4)}
#${ID} .ln{position:relative;height:39px;border-bottom:1.5px solid rgba(70,40,18,.5);box-shadow:0 1px 0 rgba(255,225,190,.3);display:flex;align-items:center;gap:10px;font:400 22px 'Noto Sans Cuneiform',serif;color:#5a381c;letter-spacing:3px;
 text-shadow:1px 1px 0 rgba(255,228,195,.42),-1px -1px 1px rgba(50,24,6,.5);white-space:nowrap}
#${ID} .ln:last-child{border-bottom:none;box-shadow:none}
#${ID} .ln i{font-style:normal;opacity:.92}
#${ID} .museum{position:absolute;left:190px;top:446px;font:400 10px 'IBM Plex Mono',monospace;color:#fbf7ee;opacity:.9;transform:rotate(-4deg);letter-spacing:.05em}
#${ID} .label{position:absolute;left:46px;right:46px;top:514px;bottom:20px;background:#efe7d4;box-shadow:0 10px 30px rgba(0,0,0,.45);padding:16px 22px 12px}
#${ID} .label h1{font:700 20px/1.1 'Alegreya Sans',sans-serif}
#${ID} .label .m{font-size:11px;color:#6a5a45;margin-top:3px}
#${ID} .cols{display:grid;grid-template-columns:1.08fr 1fr;gap:20px;margin-top:9px;font-size:10.3px;line-height:1.38}
#${ID} h3{font:700 9.2px 'Alegreya Sans',sans-serif;letter-spacing:.22em;text-transform:uppercase;color:#8a5a2e;margin:6px 0 3px;border-bottom:1px solid #cdbd9e;padding-bottom:2px}
#${ID} h3:first-child{margin-top:0}
#${ID} ol{list-style:none}
#${ID} ol li{margin-bottom:2.8px;padding-left:16px;text-indent:-16px}
#${ID} ol li b{display:inline-block;width:16px;text-indent:0;color:#8a5a2e;font-weight:700}
#${ID} .cu{font-family:'Noto Sans Cuneiform',serif;font-size:12.5px}
#${ID} .sg{display:grid;grid-template-columns:auto 1fr auto 1fr;column-gap:6px;row-gap:1px;font-size:9.6px;line-height:1.28}
#${ID} .sg span:nth-child(odd){font-family:'Noto Sans Cuneiform',serif;font-size:13px;text-align:center}
#${ID} .tiny{font-size:9.2px;color:#7a6a55;font-style:italic;margin-top:4px}
`;

    const body = `
  <div class="gal">Gallery 3 · The birth of writing: accounting, seals &amp; trust</div>
  <div class="shadow"></div>
  <div class="tab">
    <div class="seal"><span>𒀭</span><span>𒂗</span><span>𒌓</span><span>𒀭</span><span>𒂗</span><span>𒌓</span><span>𒀭</span><span>𒂗</span></div>
    ${clayRows.join('\n    ')}
  </div>
  <div class="museum">${esc(invTag)}</div>
  <div class="label">
    <h1>Clay tablet with seal impression: the ledger of ${esc(view.name)}</h1>
    <div class="m">${esc(view.role)}${view.base ? ` · ${esc(view.base)}` : ''} · ${esc(span)} CE · clay, cuneiform · Inv. ${esc(invTag)}</div>
    <div class="cols">
      <div>
        <h3>Translation · obverse</h3>
        <ol>
          ${obverse.join('\n          ')}
        </ol>
      </div>
      <div>
        <h3>Reverse · stores</h3>
        ${esc(allStackItems(view).join(', '))}. <b>Tongues:</b> ${esc(languagesLine(view, ', ', 'paren'))}.
        <h3>Seal</h3>
        ${proofs.length ? proofs.map((p) => esc(proofSummary(p))).join(' · ') : esc(h ? `${h.name} (${h.license || 'verified'})` : span)}.
        <h3>Edge · how to reach</h3>
        ${esc(contactLine(view))}${hyb ? ` · hybrid: ${esc(hyb)}` : ''}${shortBase(view.base) ? ` · ${esc(shortBase(view.base))}` : ''}
        <h3>Commentary</h3>
        Writing was invented for audit. Earliest ledgers rolled with cylinder seals kept anyone from changing the count unnoticed — every act recorded in order, every release sealed.
        <h3>Sign list</h3>
        <div class="sg"><span>𒁾</span><span>DUB, tablet → ledger</span><span>𒅆</span><span>IGI, eye → observability</span><span>𒁲</span><span>DI, judgement → gate</span><span>𒆍</span><span>KA₂, gate → identity</span><span>𒈬</span><span>MU, year</span><span>𒋗</span><span>ŠU, hand → craft</span></div>
        <div class="tiny" style="font-style:normal">Years are written in base 60: <span class="cu">${toSumerian60(minYear)}</span> = ${base60Hi} × 60 + ${base60Lo} = ${minYear}.</div>
      </div>
    </div>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
