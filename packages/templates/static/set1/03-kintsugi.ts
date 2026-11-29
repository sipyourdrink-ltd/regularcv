import type { CVView, Template } from '../types.ts';
import {
  contactLine,
  deriveSpan,
  esc,
  hybridLine,
  jobFullText,
  jobHeader,
  languagesLine,
  proofSummary,
  shortBase,
  standardSlots,
  wrapFragment,
} from '../helpers.ts';

const ID = 'kintsugi';

export const kintsugiTemplate: Template = {
  id: ID,
  name: 'Kintsugi',
  formula: 'Japanese gold-repaired lacquer × career fractures × shards',
  kind: 'static',
  personal: false,
  fonts: ['Cormorant Garamond', 'Shippori Mincho', 'IBM Plex Mono', 'Caveat'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const base = shortBase(view.base);
    const headerMeta = [base, view.contact.email, view.contact.web].filter(Boolean).join(' · ') || contactLine(view);

    const shardNow = h
      ? `<h2>Now · repaired with gold</h2>
    <div class="yr">${esc(h.since.toUpperCase())} — PRESENT</div>
    <p style="font-size:19px;font-weight:600">${esc(h.name)} — ${esc(h.role)}</p>
    <p>${esc(h.what)}${h.license ? ` (${esc(h.license)})` : ''}: ${esc(h.features.join(', '))}.${h.duties.length ? ' ' + esc(h.duties.join(', ')) + '.' : ''}${h.install ? ` ${esc(h.install)}.` : ''}</p>`
      : `<h2>Now · repaired with gold</h2>
    <div class="yr">${esc(deriveSpan(view))}</div>
    <p style="font-size:19px;font-weight:600">${esc(view.role)}</p>
    <p>${esc(view.summary)}</p>`;

    const proofs = view.proof || [];
    const proofList = proofs.length
      ? proofs.map((p) => `<li style="margin-top:4px"><span class="gold">◆</span> ${esc(proofSummary(p))}</li>`).join('')
      : `<li><span class="gold">◆</span> ${esc(view.summary)}</li>`;

    const j0 = view.jobs[0];
    const midJobs = view.jobs.slice(1, 4);
    const oldJobs = view.jobs.slice(4);

    const midHtml = midJobs
      .map(
        (j, i) =>
          `<h2${i > 0 ? ' style="margin-top:11px"' : ''}>${esc(j.when)}</h2>
    <p style="font-weight:600;font-size:14.5px">${esc(jobHeader(j))}</p>
    <p style="font-size:13px">${esc(jobFullText(j))}</p>`,
      )
      .join('\n    ');

    const oldHtml = oldJobs.length
      ? oldJobs
          .map((j) => `<b>${esc(j.when)}</b> ${esc(j.org ? jobHeader(j) : j.place || '')} — ${esc(jobFullText(j))}`)
          .join('<br>')
      : esc(deriveSpan(view));

    const glazeHtml = (view.stack.groups || [])
      .map((grp, i) => {
        const items = i === 0 && view.stack.primary && !grp.items.includes(view.stack.primary)
          ? [`${view.stack.primary} (primary)`, ...grp.items]
          : grp.items;
        return `<span class="gold">${esc(grp.label)}</span> — ${esc(items.join(', '))}`;
      })
      .join('<br>');

    const footParts = [
      hybridLine(view) ? `${hybridLine(view)} hybrid` : '',
      h?.url || '',
      ...view.contact.links.map((l) => l.label),
    ].filter(Boolean);

    const css = `
#${ID}{background:radial-gradient(ellipse at 30% 20%,#2a2724 0%,#141312 70%);color:#e9e2d3;font-family:'Cormorant Garamond',serif}
#${ID} .gold{color:#d9b25a}
#${ID} .kanji{position:absolute;right:40px;top:40px;writing-mode:vertical-rl;font:700 44px/1.2 'Shippori Mincho',serif;width:54px;color:#d9b25a;letter-spacing:.2em}
#${ID} h1{font:600 54px/1 'Cormorant Garamond',serif;letter-spacing:.02em}
#${ID} .shard{position:absolute;padding:4px}
#${ID} h2{font:600 12px/1 'IBM Plex Mono',monospace;letter-spacing:.22em;color:#d9b25a;margin-bottom:6px;text-transform:uppercase}
#${ID} p,#${ID} li{font-size:14px;line-height:1.32}
#${ID} .yr{font:400 10.5px 'IBM Plex Mono',monospace;color:#a89c86;letter-spacing:.1em}
#${ID} .note{position:absolute;font:500 17px 'Caveat',cursive;color:#d9b25a;transform:rotate(-4deg)}
#${ID} ul{list-style:none}
`;

    const body = `
  <svg class="abs" style="left:0;top:0" width="794" height="1123" aria-hidden="true">
    <defs><linearGradient id="${ID}-gg" x1="0" x2="1"><stop offset="0" stop-color="#a8822f"/><stop offset=".5" stop-color="#f3d88a"/><stop offset="1" stop-color="#b8913a"/></linearGradient>
    <filter id="${ID}-glow"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g fill="none" stroke="url(#${ID}-gg)" stroke-linecap="round" filter="url(#${ID}-glow)">
      <path stroke-width="4" d="M0 296 L90 284 L140 306 L230 278 L330 301 L400 286 L470 314 L560 292 L650 308 L794 286"/>
      <path stroke-width="3" d="M400 286 L392 356 L410 426 L398 516 L415 586 L402 682"/>
      <path stroke-width="4" d="M0 692 L120 682 L180 707 L300 686 L402 682 L520 704 L610 682 L700 697 L794 680"/>
      <path stroke-width="2.5" d="M300 686 L310 772 L294 852 L312 932 L300 1123"/>
      <path stroke-width="2" d="M650 308 L640 256 L668 196 L655 126 L690 56"/>
      <path stroke-width="1.5" d="M140 306 L160 346 L150 376"/>
      <path stroke-width="1.5" d="M610 682 L630 732 L622 762"/>
    </g>
  </svg>
  <div class="kanji">金継ぎ</div>
  <div class="shard" style="left:50px;top:46px;width:580px">
    <div class="yr">${esc(headerMeta)}</div>
    <h1>${esc(view.name)}</h1>
    <p style="font-style:italic;font-size:18px;margin-top:5px">${esc(view.role)}</p>
    <p class="gold" style="font-size:13.5px;margin-top:8px">${esc(view.summary)}</p>
  </div>
  <div class="note" style="left:450px;top:248px">every crack is a transition — kept, not hidden</div>
  <div class="shard" style="left:50px;top:330px;width:326px">
    ${shardNow}
  </div>
  <div class="shard" style="left:428px;top:330px;width:326px">
    <h2>Proof</h2>
    <ul>${proofList}</ul>
    ${j0 ? `<h2 style="margin-top:16px">${esc(j0.when)} · ${esc(jobHeader(j0))}</h2><p>${esc(jobFullText(j0))}</p>` : ''}
  </div>
  <div class="shard" style="left:50px;top:722px;width:236px">
    ${midHtml}
  </div>
  <div class="shard" style="left:332px;top:722px;width:426px">
    <h2>Earlier shards · ${esc(deriveSpan(view))}</h2>
    <p style="font-size:13.2px">${oldHtml}</p>
    <h2 style="margin-top:14px">Glaze</h2>
    <p style="font-size:13px">${glazeHtml}</p>
    <h2 style="margin-top:14px">Tongues</h2>
    <p style="font-size:13.5px">${esc(languagesLine(view))}</p>
  </div>
  <div class="yr abs" style="left:50px;bottom:24px">${esc(footParts.join(' · ').toUpperCase())}</div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
