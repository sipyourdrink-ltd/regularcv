import type { CVView } from '../types.js';
import { esc } from '../helpers.js';

/** Escaped factual fragments; each world chooses its own composition. */
export interface WorldParts {
  identity: string;
  summary: string;
  project: string;
  jobs: string[];
  proof: string;
  education: string;
  skills: string;
  languages: string;
  name: string;
  role: string;
}

export interface KineticWorld {
  id: string;
  name: string;
  area: string;
  formula: string;
  /** CSS uses & for this world's root. Keyframe names must be unique. */
  css: string;
  render(parts: WorldParts, view: CVView): string;
}

export function label(title: string, content: string, cls = ''): string {
  return content ? `<section class="world-section ${cls}"><h2>${esc(title)}</h2>${content}</section>` : '';
}

export function action(labelText: string, states: readonly string[]): string {
  return `<button type="button" class="world-action" data-world-action data-labels="${esc(states.join('|'))}">${esc(labelText)}</button>`;
}

export function repeat(count: number, render: (i: number) => string): string {
  return Array.from({ length: count }, (_, i) => render(i)).join('');
}

function p(value: string | undefined, cls = ''): string {
  return value?.trim() ? `<p class="${cls}">${esc(value)}</p>` : '';
}

function list(values: readonly string[] | undefined, cls = ''): string {
  const clean = (values || []).filter((x) => x.trim());
  return clean.length ? `<ul class="${cls}">${clean.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
}

export function worldParts(view: CVView): WorldParts {
  const h = view.highlight;
  const contact = [view.contact.email, view.contact.phone, view.contact.web, view.base,
    ...view.contact.links.map((l) => [l.label, l.url].filter(Boolean).join(' — '))]
    .filter((x): x is string => Boolean(x?.trim())).map((x) => `<span>${esc(x)}</span>`).join('<span aria-hidden="true"> / </span>');
  const career = [view.span, typeof view.years === 'number' && Number.isFinite(view.years) ? `${view.years} years` : '', ...(view.hybrid || [])].filter(Boolean).join(' · ');
  return {
    name: esc(view.name), role: esc(view.role),
    identity: `<header class="world-identity"><h1>${esc(view.name)}</h1>${p(view.role, 'world-role')}<div class="world-contact">${contact}</div>${p(career, 'world-career')}</header>`,
    summary: p(view.summary, 'world-summary'),
    project: h ? `<article class="world-project"><h3>${esc(h.name)}</h3>${p([h.role, h.since].filter(Boolean).join(' · '), 'world-meta')}${p(h.what)}${list(h.features, 'world-features')}${list(h.duties)}${p(h.url, 'world-url')}${p(h.license)}${p(h.install, 'world-code')}</article>` : '',
    jobs: view.jobs.map((j, i) => `<article class="world-job" data-job="${i}"><div class="world-job-index" aria-hidden="true">${String(i + 1).padStart(2, '0')}</div><div class="world-job-copy">${p(j.when, 'world-when')}<h3>${esc(j.title)}</h3>${p([j.org, j.place].filter(Boolean).join(' · '), 'world-meta')}${list(j.notes)}</div></article>`),
    proof: view.proof.map((v) => `<article class="world-proof"><h3>${esc([v.doc, v.section].filter(Boolean).join(' · '))}</h3>${p(v.what)}${p([typeof v.count === 'number' && Number.isFinite(v.count) ? `Count: ${v.count}` : '', v.extra].filter(Boolean).join(' · '))}</article>`).join(''),
    education: (view.education || []).map((e) => `<article class="world-education"><h3>${esc(e.school)}</h3>${p(e.when, 'world-when')}${p(e.what)}</article>`).join(''),
    skills: p(view.stack.primary, 'world-primary') + view.stack.groups.map((g) => `<div class="world-skills">${g.label ? `<h3>${esc(g.label)}</h3>` : ''}${list(g.items, 'world-chips')}</div>`).join(''),
    languages: view.languages.length ? `<ul class="world-languages">${view.languages.map(([n, l]) => `<li>${esc(n)}${l ? ` — ${esc(l)}` : ''}</li>`).join('')}</ul>` : '',
  };
}
