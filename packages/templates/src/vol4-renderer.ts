import { escapeHtml, type CVView, type RenderOptions, type Template } from "@regularcv/schema";
import {
  DPR_CLAMP_SCRIPT,
  injectInlinePageWatermarks,
  makePreviewView,
  PREVIEW_WATERMARK_CSS,
  replaceRange,
  safeScriptJson,
  VOL3_PREVIEW_CANVAS_HOOK,
  type DocumentRenderOptions,
} from "./watermark.js";
import { VOL3_HEAD_AFTER_CV, VOL3_HEAD_BEFORE_CV, VOL3_TAIL } from "./generated/vol3-fragments.generated.js";
import { VOL4_TEMPLATE_META } from "./generated/vol4-catalog.generated.js";
import { VOL4_FRAGMENTS } from "./generated/vol4-fragments.generated.js";

const VOL4_ID_SET = new Set(VOL4_TEMPLATE_META.map((m) => m.id));

export function isVol4Template(id: string): boolean {
  return VOL4_ID_SET.has(id);
}

/**
 * Defensive normalizer for vol.4 `VIEW` payload: guarantees every expected array/object exists
 * so minimal or partial user CVs never throw at runtime, without inventing facts or owner text.
 */
function ensureVol4View(raw: CVView): CVView {
  const contact = raw.contact ?? { links: [] };
  const stack = raw.stack ?? { groups: [] };
  const out: CVView = {
    name: String(raw.name ?? ""),
    role: String(raw.role ?? ""),
    summary: String(raw.summary ?? ""),
    contact: {
      ...(contact.email ? { email: String(contact.email) } : {}),
      ...(contact.web ? { web: String(contact.web) } : {}),
      ...(contact.phone ? { phone: String(contact.phone) } : {}),
      links: Array.isArray(contact.links)
        ? contact.links.map((l) => ({
            label: String(l?.label ?? ""),
            ...(l?.url ? { url: String(l.url) } : {}),
          }))
        : [],
    },
    languages: Array.isArray(raw.languages)
      ? raw.languages.map((pair) => [String(pair?.[0] ?? ""), String(pair?.[1] ?? "")] as [string, string])
      : [],
    proof: Array.isArray(raw.proof)
      ? raw.proof.map((p) => ({
          doc: String(p?.doc ?? ""),
          ...(p?.section ? { section: String(p.section) } : {}),
          what: String(p?.what ?? ""),
          ...(typeof p?.count === "number" && Number.isFinite(p.count) ? { count: p.count } : {}),
          ...(p?.extra ? { extra: String(p.extra) } : {}),
        }))
      : [],
    jobs: Array.isArray(raw.jobs)
      ? raw.jobs.map((j) => ({
          when: String(j?.when ?? ""),
          org: j?.org == null || String(j.org).trim() === "" ? null : String(j.org),
          ...(j?.place ? { place: String(j.place) } : {}),
          title: String(j?.title ?? ""),
          ...(Array.isArray(j?.notes) ? { notes: j.notes.map((n) => String(n)) } : {}),
        }))
      : [],
    stack: {
      ...(stack.primary ? { primary: String(stack.primary) } : {}),
      groups: Array.isArray(stack.groups)
        ? stack.groups.map((g) => ({
            label: String(g?.label ?? ""),
            items: Array.isArray(g?.items) ? g.items.map((x) => String(x)) : [],
          }))
        : [],
    },
  };
  if (raw.base) out.base = String(raw.base);
  if (Array.isArray(raw.hybrid) && raw.hybrid.length > 0) out.hybrid = raw.hybrid.map((s) => String(s));
  if (raw.span) out.span = String(raw.span);
  if (typeof raw.years === "number" && Number.isFinite(raw.years)) out.years = raw.years;
  if (raw.highlight) {
    out.highlight = {
      name: String(raw.highlight.name ?? ""),
      role: String(raw.highlight.role ?? ""),
      since: String(raw.highlight.since ?? ""),
      what: String(raw.highlight.what ?? ""),
      ...(raw.highlight.license ? { license: String(raw.highlight.license) } : {}),
      features: Array.isArray(raw.highlight.features) ? raw.highlight.features.map((f) => String(f)) : [],
      duties: Array.isArray(raw.highlight.duties) ? raw.highlight.duties.map((d) => String(d)) : [],
      ...(raw.highlight.url ? { url: String(raw.highlight.url) } : {}),
      ...(raw.highlight.install ? { install: String(raw.highlight.install) } : {}),
    };
  }
  if (Array.isArray(raw.education) && raw.education.length > 0) {
    out.education = raw.education.map((ed) => ({
      when: String(ed?.when ?? ""),
      school: String(ed?.school ?? ""),
      what: String(ed?.what ?? ""),
    }));
  }
  if (raw.meta) {
    out.meta = {
      ...(raw.meta.locale ? { locale: String(raw.meta.locale) } : {}),
      ...(raw.meta.dir === "rtl" || raw.meta.dir === "ltr" ? { dir: raw.meta.dir } : {}),
      ...(typeof raw.meta.seed === "number" && Number.isFinite(raw.meta.seed) ? { seed: raw.meta.seed } : {}),
    };
  }
  return out;
}

/**
 * Server-side mirror of HARNESS-REQUEST p.2 (`#cv-plain` built strictly from `VIEW`).
 * Provides accessible fallback markup even before JS executes, with zero owner tokens.
 */
export function buildVol4PlainHtml(view: CVView): string {
  const v = ensureVol4View(view);
  const e = escapeHtml;
  const has = (x: unknown): x is string => x != null && String(x).trim() !== "";

  const contactParts: string[] = [];
  if (has(v.contact.email)) contactParts.push(e(v.contact.email));
  if (has(v.contact.web)) contactParts.push(e(v.contact.web));
  if (has(v.contact.phone)) contactParts.push(e(v.contact.phone));
  for (const l of v.contact.links) {
    if (has(l.label)) {
      contactParts.push(e(l.label) + (has(l.url) ? ` (${e(l.url)})` : ""));
    }
  }
  const loc = has(v.base)
    ? e(v.base) + (v.hybrid && v.hybrid.length ? ` (hybrid: ${v.hybrid.map(e).join(", ")})` : "")
    : "";
  if (loc) contactParts.push(loc);
  const spanTxt = [has(v.span) ? e(v.span) : "", v.years ? `${e(String(v.years))} years` : ""]
    .filter(Boolean)
    .join(" · ");
  if (spanTxt) contactParts.push(spanTxt);

  const hl =
    v.highlight && has(v.highlight.name)
      ? `<h3>${e(v.highlight.name)}${has(v.highlight.role) ? " — " + e(v.highlight.role) : ""}${has(v.highlight.since) ? ", " + e(v.highlight.since) : ""}</h3>` +
        `<p>${e(v.highlight.what)}${has(v.highlight.license) ? ` (${e(v.highlight.license)})` : ""}${v.highlight.features.length ? ": " + v.highlight.features.map(e).join(", ") : ""}${v.highlight.duties.length ? ". " + v.highlight.duties.map(e).join(", ") : ""}${has(v.highlight.url) ? ". " + e(v.highlight.url) : ""}${has(v.highlight.install) ? ` (${e(v.highlight.install)})` : ""}</p>`
      : "";

  const jobsHtml = v.jobs
    .map(
      (j) =>
        `<h3>${e(j.title)}${has(j.org) ? " — " + e(j.org) : ""}${has(j.place) ? ", " + e(j.place) : ""}${has(j.when) ? " · " + e(j.when) : ""}</h3>` +
        (j.notes && j.notes.length ? `<p>${j.notes.map(e).join("; ")}</p>` : ""),
    )
    .join("");

  const proofHtml = v.proof.length
    ? "<h2>Selected proof</h2>" +
      v.proof
        .map(
          (p) =>
            `<p>${e(p.doc)}${has(p.section) ? " " + e(p.section) : ""}${has(p.what) ? ": " + e(p.what) : ""}${p.count != null ? `. ${p.count} items` : ""}${has(p.extra) ? " " + e(p.extra) : ""}</p>`,
        )
        .join("")
    : "";

  const eduHtml =
    v.education && v.education.length
      ? "<h2>Education</h2>" +
        v.education
          .map(
            (ed) =>
              `<p>${e(ed.school)}${has(ed.what) ? " — " + e(ed.what) : ""}${has(ed.when) ? " · " + e(ed.when) : ""}</p>`,
          )
          .join("")
      : "";

  const stackParts: string[] = [];
  if (has(v.stack.primary)) stackParts.push(`${e(v.stack.primary)} (primary)`);
  for (const g of v.stack.groups) {
    if (g.items.length) {
      stackParts.push(`${has(g.label) ? e(g.label) + ": " : ""}${g.items.map(e).join(", ")}`);
    }
  }
  const stackHtml = stackParts.length ? `<h2>Stack</h2><p>${stackParts.join("; ")}.</p>` : "";

  const langHtml = v.languages.length
    ? `<h2>Languages</h2><p>${v.languages.map((l) => e(l[0]) + (has(l[1]) ? " " + e(l[1]) : "")).join(" · ")}</p>`
    : "";

  return (
    `<h1>${e(v.name)}</h1>` +
    (has(v.role) ? `<p>${e(v.role)}</p>` : "") +
    (has(v.summary) ? `<p>${e(v.summary)}</p>` : "") +
    (contactParts.length ? `<p>${contactParts.join(" · ")}</p>` : "") +
    (hl || jobsHtml ? `<h2>Experience</h2>${hl}${jobsHtml}` : "") +
    proofHtml +
    eduHtml +
    stackHtml +
    langHtml
  );
}

/**
 * Runtime HARNESS-REQUEST p.2 replacement for `cvPlainHTML()`:
 * reads strictly from frozen `VIEW`, never from an owner `CV` literal.
 */
const VOL4_CV_PLAIN_FN = `function cvPlainHTML(){
  const v = VIEW;
  const e = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const has = x => x != null && String(x).trim() !== '';
  const contactParts = [];
  if (v.contact) {
    if (has(v.contact.email)) contactParts.push(e(v.contact.email));
    if (has(v.contact.web)) contactParts.push(e(v.contact.web));
    if (has(v.contact.phone)) contactParts.push(e(v.contact.phone));
    if (Array.isArray(v.contact.links)) {
      for (const l of v.contact.links) {
        if (l && has(l.label)) contactParts.push(e(l.label) + (has(l.url) ? ' (' + e(l.url) + ')' : ''));
      }
    }
  }
  const loc = has(v.base) ? e(v.base) + (Array.isArray(v.hybrid) && v.hybrid.length ? ' (hybrid: ' + v.hybrid.map(e).join(', ') + ')' : '') : '';
  if (loc) contactParts.push(loc);
  const spanTxt = [has(v.span) ? e(v.span) : '', v.years ? e(v.years) + ' years' : ''].filter(Boolean).join(' · ');
  if (spanTxt) contactParts.push(spanTxt);
  const hl = v.highlight && has(v.highlight.name)
    ? \`<h3>\${e(v.highlight.name)}\${has(v.highlight.role) ? ' — ' + e(v.highlight.role) : ''}\${has(v.highlight.since) ? ', ' + e(v.highlight.since) : ''}</h3><p>\${e(v.highlight.what || '')}\${has(v.highlight.license) ? ' (' + e(v.highlight.license) + ')' : ''}\${Array.isArray(v.highlight.features) && v.highlight.features.length ? ': ' + v.highlight.features.map(e).join(', ') : ''}\${Array.isArray(v.highlight.duties) && v.highlight.duties.length ? '. ' + v.highlight.duties.map(e).join(', ') : ''}\${has(v.highlight.url) ? '. ' + e(v.highlight.url) : ''}\${has(v.highlight.install) ? ' (' + e(v.highlight.install) + ')' : ''}</p>\`
    : '';
  const jobsHtml = (Array.isArray(v.jobs) ? v.jobs : []).map(j =>
    \`<h3>\${e(j.title)}\${has(j.org) ? ' — ' + e(j.org) : ''}\${has(j.place) ? ', ' + e(j.place) : ''}\${has(j.when) ? ' · ' + e(j.when) : ''}</h3>\` +
    (Array.isArray(j.notes) && j.notes.length ? '<p>' + j.notes.map(e).join('; ') + '</p>' : '')
  ).join('');
  const proofHtml = Array.isArray(v.proof) && v.proof.length
    ? '<h2>Selected proof</h2>' + v.proof.map(p =>
        \`<p>\${e(p.doc)}\${has(p.section) ? ' ' + e(p.section) : ''}\${has(p.what) ? ': ' + e(p.what) : ''}\${p.count != null ? '. ' + e(p.count) + ' items' : ''}\${has(p.extra) ? ' ' + e(p.extra) : ''}</p>\`
      ).join('')
    : '';
  const eduHtml = Array.isArray(v.education) && v.education.length
    ? '<h2>Education</h2>' + v.education.map(ed =>
        \`<p>\${e(ed.school)}\${has(ed.what) ? ' — ' + e(ed.what) : ''}\${has(ed.when) ? ' · ' + e(ed.when) : ''}</p>\`
      ).join('')
    : '';
  const stackParts = [];
  if (v.stack) {
    if (has(v.stack.primary)) stackParts.push(e(v.stack.primary) + ' (primary)');
    if (Array.isArray(v.stack.groups)) {
      for (const g of v.stack.groups) {
        if (g && Array.isArray(g.items) && g.items.length) {
          stackParts.push((has(g.label) ? e(g.label) + ': ' : '') + g.items.map(e).join(', '));
        }
      }
    }
  }
  const stackHtml = stackParts.length ? \`<h2>Stack</h2><p>\${stackParts.join('; ')}.</p>\` : '';
  const langHtml = Array.isArray(v.languages) && v.languages.length
    ? \`<h2>Languages</h2><p>\${v.languages.map(l => e(l[0]) + (has(l[1]) ? ' ' + e(l[1]) : '')).join(' · ')}</p>\`
    : '';
  return \`<h1>\${e(v.name)}</h1>\` +
    (has(v.role) ? \`<p>\${e(v.role)}</p>\` : '') +
    (has(v.summary) ? \`<p>\${e(v.summary)}</p>\` : '') +
    (contactParts.length ? \`<p>\${contactParts.join(' · ')}</p>\` : '') +
    (hl || jobsHtml ? \`<h2>Experience</h2>\${hl}\${jobsHtml}\` : '') +
    proofHtml + eduHtml + stackHtml + langHtml;
}`;

/**
 * Pure, deterministic fragment render for any vol.4 template (`d15`..`d44`).
 * Updates the section's static `aria-label` to carry `VIEW.name` (HARNESS-REQUEST p.1).
 */
export function renderVol4Fragment(vol4Id: string, view: CVView): string {
  const raw = VOL4_FRAGMENTS[vol4Id];
  if (!raw) throw new Error(`Unknown vol.4 template id: ${vol4Id}`);
  const safeName = String(view.name ?? "").trim();
  const label = safeName ? `${escapeHtml(raw.name)}: CV of ${escapeHtml(safeName)}` : `${escapeHtml(raw.name)}: CV`;
  return raw.html.replace(/aria-label="[^"]*"/, `aria-label="${label}"`);
}

/**
 * All 30 vol.4 templates implementing the CVView `Template` interface.
 * All 30 have `personal: false` and carry `kind` (`animated` | `still` | `game`), `area`, `lists`, `slots`, `fonts`.
 */
export const VOL4_TEMPLATES: Template[] = VOL4_TEMPLATE_META.map((meta) => ({
  id: meta.id,
  name: meta.name,
  formula: meta.formula,
  kind: meta.kind,
  area: meta.area,
  vol: 4,
  lists: meta.lists,
  personal: false,
  fonts: meta.fonts,
  slots: meta.slots,
  render(view: CVView, _opts?: RenderOptions): string {
    return renderVol4Fragment(meta.vol4Id, view);
  },
}));

/**
 * Wrap any vol.4 Template (`d15`..`d44`) into a complete standalone HTML5 document:
 * - Injects deeply frozen `const VIEW = ...` (exact `CVView` shape) and aliases `const CV = VIEW` (zero owner `CV` literal!).
 * - HARNESS-REQUEST p.1: `aria-label` uses `VIEW.name` both in static markup and in `bootV3()`.
 * - HARNESS-REQUEST p.2: `#cv-plain` (`cvPlainHTML()`) builds strictly from `VIEW` (plus SSR fallback markup).
 * - HARNESS-REQUEST p.3: Strips Google Fonts `<link>` completely (zero external network requests).
 * - HARNESS-REQUEST p.5: Exposes deterministic `H.viewSeed` on `H`.
 * - Full preview watermark parity (`makePreviewView`, `#aj-wm`, inline `.aj-wm-band`, `stampPreview(P)`, `noindex`, print disabled, DPR <= 2).
 */
export function renderVol4DocumentHtml(
  template: Template,
  view: CVView,
  opts: DocumentRenderOptions,
): string {
  const seed = opts.seed ?? view.meta?.seed ?? 20261128;
  const isPreview = opts.mode === "preview";
  const normalizedView = ensureVol4View(view);
  const effectiveView = isPreview ? makePreviewView(normalizedView) : normalizedView;

  const metaTags = [
    isPreview ? '<meta name="robots" content="noindex, nofollow">' : "",
    opts.recipeSha256 ? `<meta name="cv-recipe" content="sha256:${escapeHtml(opts.recipeSha256)}">` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const wmMarkup = isPreview
    ? `<div id="aj-wm" aria-hidden="true"></div><div id="aj-wm-tag" aria-hidden="true">PREVIEW &middot; regularcv.com</div>`
    : "";

  const lang = escapeHtml(effectiveView.meta?.locale || "en");
  const dir = effectiveView.meta?.dir === "rtl" ? "rtl" : "ltr";

  const headBefore = VOL3_HEAD_BEFORE_CV
    .replace(/<html lang="en">/, `<html lang="${lang}" dir="${dir}">`)
    .replace(
      /<title>[\s\S]*?<\/title>/,
      `<title>${escapeHtml(effectiveView.name || "CV")} — ${escapeHtml(template.name)}</title>\n${metaTags}\n${DPR_CLAMP_SCRIPT}`,
    )
    .replace(
      "</style>",
      `\n#bar .nav,#bar #dots{display:none!important}\n${isPreview ? PREVIEW_WATERMARK_CSS : ""}\n</style>`,
    );

  let headAfter = VOL3_HEAD_AFTER_CV
    // HARNESS-REQUEST p.5: expose deterministic H.viewSeed
    .replace(
      "get seed(){ return P.seed; },",
      "get seed(){ return P.seed; }, get viewSeed(){ return P.viewSeed; },",
    )
    // HARNESS-REQUEST p.1: aria-label reads VIEW.name (never hardcoded owner)
    .replace(
      "el.setAttribute('aria-label', el.dataset.name + ': CV of Candidate');",
      "el.setAttribute('aria-label', el.dataset.name + (VIEW && VIEW.name ? ': CV of ' + VIEW.name : ': CV'));",
    )
    // Safe history.replaceState inside opaque-origin sandbox="allow-scripts" iframes
    .replace(
      "history.replaceState(null, '', location.search + '#' + (i+1));",
      "try { history.replaceState(null, '', location.search + '#' + (i+1)); } catch(e){}",
    )
    // Deterministic user seed + H.viewSeed (p.5)
    .replace(
      "const seed = parseInt(fnv1a('vol3', id), 16) >>> 0;",
      `const seed = (${Math.trunc(seed) >>> 0}) >>> 0; const viewSeed = (VIEW && VIEW.meta && typeof VIEW.meta.seed === 'number' && Number.isFinite(VIEW.meta.seed)) ? (Math.trunc(VIEW.meta.seed) >>> 0) : (parseInt(fnv1a('vol4', id, (VIEW && VIEW.name) || ''), 16) >>> 0);`,
    )
    .replace("formula: el.dataset.formula, seed,", "formula: el.dataset.formula, seed, viewSeed,")
    // Fast offline fallback (400ms instead of 4000ms)
    .replace("new Promise(r => setTimeout(r, 4000))", "new Promise(r => setTimeout(r, 400))")
    // SSR fallback #cv-plain populated from VIEW (HARNESS-REQUEST p.2)
    .replace(
      '<article id="cv-plain" class="sr-only"></article>',
      `<article id="cv-plain" class="sr-only">${buildVol4PlainHtml(effectiveView)}</article>`,
    );

  // HARNESS-REQUEST p.2: replace owner cvPlainHTML() with VIEW-driven version
  headAfter = replaceRange(headAfter, "function cvPlainHTML(){", "\nwindow.V3 = ", VOL4_CV_PLAIN_FN);

  // Preview mode: watermark canvas frames & poster + tamper guard (SEC-1)
  if (isPreview) {
    headAfter = headAfter
      .replace(
        "P.mod.render(P.paused ? 0 : P.acc / DT);",
        "P.mod.render(P.paused ? 0 : P.acc / DT); stampPreview(P);",
      )
      .replace(
        "function posterPage(P){ ensureInit(P); P.replay = null; resetPage(P); P.mod.poster(); P.mod.render(0); }",
        `function posterPage(P){ ensureInit(P); P.replay = null; resetPage(P); P.mod.poster(); P.mod.render(0); stampPreview(P); }\n${VOL3_PREVIEW_CANVAS_HOOK}`,
      );
  }

  const rawFrag = template.render(effectiveView, { seed });
  const fragment = isPreview ? injectInlinePageWatermarks(rawFrag) : rawFrag;
  const tail = VOL3_TAIL.replace("</body>", `${wmMarkup}\n</body>`);

  const viewBlock =
    `const VIEW = ${safeScriptJson(effectiveView)};` +
    `(function freeze(o){ if (!o || typeof o !== 'object') return; Object.freeze(o); for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object' && !Object.isFrozen(o[k])) freeze(o[k]); })(VIEW);` +
    `const CV = VIEW;`;

  return `${headBefore}${viewBlock}${headAfter}${fragment}${tail}`;
}
