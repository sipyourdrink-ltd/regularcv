import { cvViewToVol3CV, escapeHtml, type CVView, type Template } from "@regularcv/schema";
import {
  VOL3_HEAD_AFTER_CV,
  VOL3_HEAD_BEFORE_CV,
  VOL3_TAIL,
} from "./generated/vol3-fragments.generated.js";
import { isVol4Template, renderVol4DocumentHtml } from "./vol4-renderer.js";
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

export type { DocumentRenderOptions };

const DYNAMIC_CV_PLAIN_FN = `function cvPlainHTML(){ const c = CV, b = c.highlight, t = c.proof; const e = s => String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const loc = c.base ? e(c.base) + (c.hybrid && c.hybrid.length ? ' (hybrid: ' + c.hybrid.map(e).join(', ') + ')' : '') : '';
  const hl = b && b.name && b.what ? \`<h3>\${e(b.name)}\${b.role ? ' — ' + e(b.role) : ''}\${b.since ? ', ' + e(b.since) : ''}</h3><p>\${e(b.what)}\${b.license ? ' (' + e(b.license) + ')' : ''}\${b.features && b.features.length ? ': ' + b.features.map(e).join(', ') : ''}.\${b.duties && b.duties.length ? ' ' + b.duties.map(e).join(', ') + '.' : ''}</p>\` : '';
  const pr = t && t.doc ? \`<h2>Selected proof</h2><p>\${e(t.doc)}\${t.section ? ' ' + e(t.section) : ''}: \${e(t.what)}.\${t.prs ? ' ' + e(t.prs) + ' merged pull requests' : ''}\${t.extra ? ' ' + e(t.extra) : ''}.</p>\` : '';
  const st = [c.stack.primary ? e(c.stack.primary) + ' (primary)' : '', c.stack.backend.length ? c.stack.backend.map(e).join(', ') : '', c.stack.ai.length ? c.stack.ai.map(e).join(', ') : '', c.stack.infra.length ? c.stack.infra.map(e).join(', ') : ''].filter(Boolean).join('; ');
  return \`<h1>\${e(c.name)}</h1><p>\${e(c.role)}</p><p>\${e(c.summary)}</p><p>\${[c.contact.email, c.contact.web].filter(Boolean).map(e).join(' · ')}\${loc ? ' · ' + loc : ''}</p>
  <h2>Experience</h2>\${hl}
  \${c.jobs.map(j => \`<h3>\${e(j.title)}\${j.org ? ' — ' + e(j.org) : ''}\${j.place ? ', ' + e(j.place) : ''} · \${e(j.when)}</h3>\${j.notes ? '<p>' + j.notes.map(e).join('; ') + '</p>' : ''}\`).join('')}
  \${pr}
  <h2>Stack</h2><p>\${st}.</p>
  <h2>Languages</h2><p>\${c.languages.map(l => e(l[0]) + ' ' + e(l[1])).join(' · ')}</p>\`; }`;

/**
 * Wrap any Template (vol.4 CVView-native, animated vol.3, OR static set 1/2) into a complete standalone HTML5 document.
 * - Preview mode: deeply woven `PREVIEW · regularcv.com` data + inline bands + canvas bitmap stamp + integrity guard + `noindex` + print disabled + DPR <= 2.
 * - Export mode: clean self-contained HTML, zero watermark, zero external Google Fonts requests, recipe sha256 meta tag, offline-ready.
 */
export function renderDocumentHtml(
  template: Template,
  view: CVView,
  opts: DocumentRenderOptions,
): string {
  if (template.vol === 4 || isVol4Template(template.id)) {
    return renderVol4DocumentHtml(template, view, opts);
  }
  const seed = opts.seed ?? view.meta?.seed ?? 20261128;
  const isPreview = opts.mode === "preview";
  const effectiveView = isPreview ? makePreviewView(view) : view;
  const metaTags = [
    isPreview ? '<meta name="robots" content="noindex, nofollow">' : "",
    opts.recipeSha256 ? `<meta name="cv-recipe" content="sha256:${escapeHtml(opts.recipeSha256)}">` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const wmMarkup = isPreview
    ? `<div id="aj-wm" aria-hidden="true"></div><div id="aj-wm-tag" aria-hidden="true">PREVIEW &middot; regularcv.com</div>`
    : "";

  // Vol. 5 scenes own their scoped HTML/CSS controller; Vol. 3 needs the legacy canvas harness.
  if (template.kind === "animated" && template.vol !== 5) {
    const vol3CV = cvViewToVol3CV(effectiveView);
    // Patch vol3 harness: strip external Google Fonts completely (SEC-7) & author comment, single-page mode, deterministic seed
    let headBefore = VOL3_HEAD_BEFORE_CV
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(effectiveView.name || "CV")} — ${escapeHtml(template.name)}</title>\n${metaTags}\n${DPR_CLAMP_SCRIPT}`)
      .replace("</style>", `\n#bar .nav,#bar #dots{display:none!important}\n${isPreview ? PREVIEW_WATERMARK_CSS : ""}\n</style>`);

    let headAfter = VOL3_HEAD_AFTER_CV
      // Replace hardcoded author aria-label in vol.3 harness with dynamic CV.name
      .replace(
        "el.setAttribute('aria-label', el.dataset.name + ': CV of Candidate');",
        "el.setAttribute('aria-label', el.dataset.name + ': CV of ' + CV.name);",
      )
      // Safe history.replaceState inside opaque-origin sandbox="allow-scripts" iframes
      .replace(
        "history.replaceState(null, '', location.search + '#' + (i+1));",
        "try { history.replaceState(null, '', location.search + '#' + (i+1)); } catch(e){}",
      )
      // Deterministic user seed
      .replace(
        "const seed = parseInt(fnv1a('vol3', id), 16) >>> 0;",
        `const seed = (${Math.trunc(seed) >>> 0}) >>> 0;`,
      )
      // Fast offline fallback (400ms instead of 4000ms)
      .replace("new Promise(r => setTimeout(r, 4000))", "new Promise(r => setTimeout(r, 400))");

    // Replace cvPlainHTML() with dynamic CVView renderer (dynamic CV fallback)
    headAfter = replaceRange(headAfter, "function cvPlainHTML(){", "\nwindow.V3 = ", DYNAMIC_CV_PLAIN_FN);

    // In preview mode, stamp diagonal watermark into every <canvas> frame & poster + tamper guard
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
    const tail = wmMarkup
      ? VOL3_TAIL.replace("<script>bootV3();</script>", `${wmMarkup}\n<script>bootV3();</script>`)
      : VOL3_TAIL;
    const freezeCv = `(function freeze(o){ if (!o || typeof o !== 'object') return; Object.freeze(o); for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object' && !Object.isFrozen(o[k])) freeze(o[k]); })(CV);`;
    return `${headBefore}const CV = ${safeScriptJson(vol3CV)};${freezeCv}${headAfter}${fragment}${tail}`;
  }

  // Static template (set 1 / set 2) — ZERO external Google Fonts requests in preview or export (SEC-7)
  const rawFrag = template.render(effectiveView, { seed });
  const fragment = isPreview ? injectInlinePageWatermarks(rawFrag) : rawFrag;

  return `<!DOCTYPE html>
<html lang="${escapeHtml(effectiveView.meta?.locale || "en")}" dir="${effectiveView.meta?.dir === "rtl" ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(effectiveView.name || "CV")} — ${escapeHtml(template.name)}</title>
${metaTags}
${DPR_CLAMP_SCRIPT}
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#d9d6cf;font-family:Inter,system-ui,-apple-system,sans-serif;overflow-x:hidden}
#stage{padding:20px 8px 36px;display:flex;justify-content:center}
.page{width:794px;height:1123px;position:relative;overflow:hidden;background:#fff;box-shadow:0 6px 30px rgba(0,0,0,.2)}
@media print{#stage{padding:0;display:block}html,body{background:#fff}.page{box-shadow:none;zoom:1!important;page-break-after:always;break-after:page}@page{size:A4;margin:0}}
${isPreview ? PREVIEW_WATERMARK_CSS : ""}
</style>
</head>
<body>
<div id="stage">
${fragment}
</div>
${wmMarkup}
<script>
(function(){
  function fit(){
    var el = document.querySelector('.page');
    if(!el) return;
    var z = Math.min(1, (window.innerWidth - 16) / 794);
    el.style.zoom = String(z);
  }
  window.addEventListener('resize', fit);
  fit();
})();
</script>
</body>
</html>`;
}
