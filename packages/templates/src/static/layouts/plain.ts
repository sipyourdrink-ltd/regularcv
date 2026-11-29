import type { CVView, Template } from '../types.js';
import {
  esc,
  hybridLine,
  languagesLine,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'plain';

function endPeriod(text: string): string {
  const t = text.trim();
  if (!t) return '';
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

export const plainTemplate: Template = {
  id: ID,
  name: 'Plain CV',
  formula: 'plain HTML × classic serif document × zero ornament',
  kind: 'static',
  area: 'Plain',
  personal: false,
  fonts: ['Times New Roman', 'Georgia', 'Menlo'],
  slots: standardSlots(),
  render(view: CVView): string {
    const name = view.name?.trim() || 'Candidate';
    const role = view.role?.trim() || '';
    const summary = view.summary?.trim() || '';
    const base = view.base?.trim() || '';
    const hyb = hybridLine(view);
    const h = view.highlight;
    const jobs = Array.isArray(view.jobs) ? view.jobs : [];
    const proofs = Array.isArray(view.proof) ? view.proof : [];
    const education = Array.isArray(view.education) ? view.education : [];
    const languages = Array.isArray(view.languages) ? view.languages : [];
    const stackPrimary = view.stack?.primary?.trim() || '';
    const stackGroups = Array.isArray(view.stack?.groups) ? view.stack.groups : [];

    // Contact & location line matching plain.html / plain.download.html structure
    const contactParts: string[] = [];
    if (view.contact?.email?.trim()) contactParts.push(esc(view.contact.email.trim()));
    if (base) contactParts.push(esc(base));
    if (hyb) contactParts.push(`${esc(hyb)} hybrid`);
    if (view.contact?.phone?.trim()) contactParts.push(esc(view.contact.phone.trim()));
    if (view.contact?.web?.trim()) {
      contactParts.push(`<span class="cv-link">${esc(view.contact.web.trim())}</span>`);
    }
    for (const l of view.contact?.links || []) {
      const lbl = l?.label?.trim();
      if (lbl) contactParts.push(esc(lbl));
    }

    const sections: string[] = [];
    sections.push(`<h1>${esc(name)}</h1>`);
    if (role) sections.push(`<p><strong>${esc(role)}</strong></p>`);
    if (contactParts.length > 0) sections.push(`<p>${contactParts.join(' · ')}</p>`);
    if (summary) sections.push(`<p>${esc(summary)}</p>`);

    // Experience (highlight + chronological jobs)
    if (h || jobs.length > 0) {
      sections.push(`<h2>Experience</h2>`);
      if (h && (h.name?.trim() || h.what?.trim())) {
        const hlTitle = [h.role?.trim(), h.name?.trim()].filter(Boolean).join(' - ');
        const hlWhen = h.since?.trim() ? ` · ${esc(h.since.trim())}` : '';
        if (hlTitle) sections.push(`<p><strong>${esc(hlTitle)}</strong>${hlWhen}</p>`);

        const hlMeta: string[] = [];
        if (h.url?.trim()) hlMeta.push(`<span class="cv-link">${esc(h.url.trim())}</span>`);
        if (h.license?.trim()) hlMeta.push(esc(h.license.trim()));
        if (h.install?.trim()) hlMeta.push(`<code>${esc(h.install.trim())}</code>`);
        if (hlMeta.length > 0) sections.push(`<p>${hlMeta.join(' · ')}</p>`);

        const featList = (h.features || []).map((f) => f.trim()).filter(Boolean);
        if (h.what?.trim() || featList.length > 0) {
          const whatStr = h.what?.trim() || '';
          const desc = whatStr && featList.length
            ? `${whatStr}: ${featList.join(', ')}`
            : whatStr || featList.join(', ');
          sections.push(`<p>${esc(endPeriod(desc))}</p>`);
        }

        const dutyList = (h.duties || []).map((d) => d.trim()).filter(Boolean);
        if (dutyList.length > 0) {
          sections.push(`<p>${esc(endPeriod(dutyList.join(', ')))}</p>`);
        }
      }

      for (const j of jobs) {
        const title = j.title?.trim() || '';
        const when = j.when?.trim() || '';
        const org = j.org?.trim() || '';
        const place = j.place?.trim() || '';
        const head = title || org || place;
        if (head || when) {
          sections.push(
            `<p><strong>${esc(head)}</strong>${when ? ` · ${esc(when)}` : ''}</p>`,
          );
        }
        const sub = [org, place].filter(Boolean);
        if (sub.length > 0 && !(sub.length === 1 && sub[0] === head)) {
          sections.push(`<p>${sub.map(esc).join(' · ')}</p>`);
        }
        const notes = (j.notes || []).map((n) => n.trim()).filter(Boolean);
        if (notes.length > 0) {
          sections.push(`<p>${esc(endPeriod(notes.join('. ')))}</p>`);
        }
      }
    }

    // Selected Proof
    if (proofs.length > 0) {
      sections.push(`<h2>Selected Proof</h2>`);
      for (const p of proofs) {
        const title = [p.doc?.trim(), p.section?.trim()].filter(Boolean).join(': ');
        const tailParts: string[] = [];
        if (p.what?.trim()) tailParts.push(endPeriod(p.what.trim()));
        if (typeof p.count === 'number' && Number.isFinite(p.count)) {
          tailParts.push(
            endPeriod(`${p.count} merged pull requests${p.extra?.trim() ? `, ${p.extra.trim()}` : ''}`),
          );
        } else if (p.extra?.trim()) {
          tailParts.push(endPeriod(p.extra.trim()));
        }
        const bodyTxt = tailParts.join(' ');
        if (title && bodyTxt) {
          sections.push(`<p><strong>${esc(title)}</strong> — ${esc(bodyTxt)}</p>`);
        } else if (title) {
          sections.push(`<p><strong>${esc(title)}</strong></p>`);
        } else if (bodyTxt) {
          sections.push(`<p>${esc(bodyTxt)}</p>`);
        }
      }
    }

    // Education
    if (education.length > 0) {
      sections.push(`<h2>Education</h2>`);
      for (const ed of education) {
        const school = ed.school?.trim() || '';
        const when = ed.when?.trim() || '';
        const what = ed.what?.trim() || '';
        if (!school && !what) continue;
        sections.push(
          `<p><strong>${esc(school || what)}</strong>${when ? ` · ${esc(when)}` : ''}${school && what ? ` — ${esc(what)}` : ''}</p>`,
        );
      }
    }

    // Core Stack
    if (stackPrimary || stackGroups.some((g) => (g.items || []).some((x) => x.trim()))) {
      sections.push(`<h2>Core Stack</h2>`);
      let primaryMarked = false;
      const nonEmptyGroups = stackGroups
        .map((g) => ({
          label: g.label?.trim() || 'Skills',
          items: (g.items || []).map((x) => x.trim()).filter(Boolean),
        }))
        .filter((g) => g.items.length > 0);

      if (nonEmptyGroups.length > 0) {
        for (let i = 0; i < nonEmptyGroups.length; i++) {
          const g = nonEmptyGroups[i]!;
          let items = [...g.items];
          if (stackPrimary && !primaryMarked) {
            const idx = items.findIndex((x) => x.toLowerCase() === stackPrimary.toLowerCase());
            if (idx >= 0) {
              items[idx] = `${items[idx]} (primary)`;
              primaryMarked = true;
            } else if (i === 0) {
              items = [`${stackPrimary} (primary)`, ...items];
              primaryMarked = true;
            }
          }
          sections.push(`<p><strong>${esc(g.label)}:</strong> ${esc(items.join(', '))}</p>`);
        }
      } else if (stackPrimary) {
        sections.push(`<p><strong>Primary:</strong> ${esc(stackPrimary)}</p>`);
      }
    }

    // Languages
    if (languages.length > 0) {
      const langStr = languagesLine(view, ' · ', 'plain').trim();
      if (langStr) {
        sections.push(`<h2>Languages</h2>`);
        sections.push(`<p>${esc(endPeriod(langStr))}</p>`);
      }
    }

    const css = `
#${ID}{background:#fff;color:#1a1a1a;padding:44px 54px;font-family:'Times New Roman',Times,Georgia,serif;font-size:12.6px;line-height:1.31;hyphens:auto;overflow-wrap:break-word}
#${ID} h1{margin:0 0 0.4em;font-size:1.95em;font-weight:700;line-height:1.1}
#${ID} h2{margin:0.95em 0 0.32em;font-size:1.35em;font-weight:700;line-height:1.18;border-bottom:1px solid #e5e5e5;padding-bottom:2px}
#${ID} p{margin:0.46em 0}
#${ID} a,#${ID} .cv-link{color:#1a1a1a;text-decoration:underline;text-underline-offset:0.15em}
#${ID} code{font-family:Menlo,Monaco,Consolas,monospace;font-size:85%}
`;

    const body = `<div id="cv-plain">\n${sections.join('\n')}\n</div>`;

    return wrapFragment({ id: ID, name: this.name, formula: this.formula, view, css, body });
  },
};
