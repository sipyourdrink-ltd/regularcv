import type { CVView, Template } from '../types.js';
import {
  chainHex16,
  esc,
  hybridLine,
  jobFullText,
  jobHeader,
  langCode,
  proofSummary,
  shortBase,
  slugHost,
  slugSurname,
  slugUser,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'audit-chain';

export const auditChainTemplate: Template = {
  id: ID,
  name: 'Audit Chain',
  formula: 'CRT terminal × HMAC-SHA256 hash chain × append-only log',
  kind: 'static',
  personal: false,
  fonts: ['JetBrains Mono'],
  slots: standardSlots(),
  render(view: CVView, opts?: { seed?: number }): string {
    const seed = opts?.seed ?? view.meta?.seed ?? 2026;
    const h = view.highlight;
    const user = slugUser(view);
    const host = slugHost(view);
    const subj = slugSurname(view);
    const base = shortBase(view.base);
    const hyb = hybridLine(view, ', ');

    // Chronological append-only chain: oldest job -> newest job -> highlight -> proof
    interface Record {
      tag: string;
      text: string;
      highlight?: boolean;
    }
    const records: Record[] = [];
    const chronological = [...view.jobs].reverse();
    chronological.forEach((j, idx) => {
      const verb = idx === 0 ? 'boot' : j.org === null ? 'migrate' : 'role';
      records.push({
        tag: `${j.when} ${verb}`,
        text: `${jobHeader(j)} — ${jobFullText(j)}`,
      });
    });
    if (h) {
      records.push({
        tag: `${h.since} spawn`,
        text: `${h.name.toLowerCase()}.${h.role.toLowerCase()} — ${h.what}${h.license ? ` (${h.license})` : ''}: ${h.features.join(' · ')}${h.duties.length ? ' · ' + h.duties.join(' · ') : ''}${h.install ? ' · ' + h.install : ''}`,
        highlight: true,
      });
    }
    for (const p of view.proof || []) {
      records.push({
        tag: 'commit',
        text: proofSummary(p),
      });
    }

    let prev = '0000000000000000';
    const blocks = records.map((rec, seq) => {
      const digest = chainHex16(prev, `${seq}|${rec.tag}|${rec.text}`, seed);
      const html = `<div class="blk"${rec.highlight ? ' style="border-color:#41ff7a"' : ''}><span class="dim">seq=${seq} prev=${prev}</span> <span class="amb">hmac=${digest}</span><br><span class="w">${esc(rec.tag)}</span> ${esc(rec.text)}</div>`;
      prev = digest;
      return html;
    });

    const stackLines = (view.stack.groups || []).map((grp, i) => {
      const k = grp.label.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 10).padEnd(9, ' ');
      const items = i === 0 && view.stack.primary && !grp.items.includes(view.stack.primary)
        ? [`${view.stack.primary}*`, ...grp.items]
        : grp.items;
      return `${esc(k)} = [${esc(items.join(', '))}]`;
    });
    const localeParts = view.languages.map(([n, l]) => `${langCode(n).toLowerCase()}(${n}): ${l}`);
    stackLines.push(`locale    = {${esc(localeParts.join(', '))}}`);

    const contactKv = [
      view.contact.email ? `mail: ${view.contact.email}` : '',
      view.contact.web ? `web: ${view.contact.web}` : '',
      base ? `loc: ${base}` : '',
      hyb ? `hybrid: [${hyb}]` : '',
      h?.url ? `project: ${h.url}` : '',
    ].filter(Boolean);

    const cliTool = h ? h.name.toLowerCase().replace(/[^a-z0-9]/g, '') : 'audit';

    const css = `
#${ID}{background:#050806;color:#41ff7a;font-family:'JetBrains Mono',monospace;font-size:10.4px;line-height:1.4}
#${ID}:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.25) 0 1px,transparent 1px 3px);pointer-events:none}
#${ID} .wrap{padding:24px 32px;position:relative;text-shadow:0 0 6px rgba(65,255,122,.45)}
#${ID} .dim{color:#1f8f45}
#${ID} .amb{color:#ffb000;text-shadow:0 0 6px rgba(255,176,0,.5)}
#${ID} .w{color:#d8ffe4}
#${ID} .blk{border:1px solid #1f8f45;padding:6px 9px;margin:6px 0;position:relative}
#${ID} .blk:before{content:"│";position:absolute;left:22px;top:-8px;color:#1f8f45}
#${ID} h1{font:700 28px/1 'JetBrains Mono',monospace;color:#d8ffe4;margin:5px 0}
#${ID} .cur{display:inline-block;width:8px;height:13px;background:#41ff7a;vertical-align:middle;animation:${ID}-bl 1s steps(1) infinite}
@keyframes ${ID}-bl{50%{opacity:0}}
`;

    const body = `
  <div class="wrap">
    <div class="dim">${esc(user)}@${esc(host)}:~$ <span class="w">${esc(cliTool)} audit verify --subject ${esc(subj)} --chain hmac-sha256</span></div>
    <h1>${esc(view.name.toUpperCase())}</h1>
    <div class="amb">role="${esc(view.role)}"</div>
    <div class="dim">contact={ ${esc(contactKv.join(', '))} }</div>
    <div style="margin:7px 0" class="w"># ${esc(view.summary)}</div>
    ${blocks.join('\n    ')}
    <div style="margin-top:8px" class="dim">$ <span class="w">cat stack.lock</span></div>
    <div>${stackLines.join('<br>')}</div>
    <div style="margin-top:10px"><span class="w">✓ ${records.length}/${records.length} records verified · chain intact · no gaps · replayable</span></div>
    <div class="dim">${esc(user)}@${esc(host)}:~$ <span class="w">hire --replay-safe</span> <span class="cur"></span></div>
  </div>
`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
