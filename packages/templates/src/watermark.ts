import type { CVView } from "@regularcv/schema";

export interface DocumentRenderOptions {
  seed?: number;
  mode: "preview" | "export";
  recipeSha256?: string;
}

/**
 * Safely serialize any JS value for embedding inside a <script> tag without allowing
 * `</script>` breakout, HTML comment injection, or line-separator syntax errors.
 */
export function safeScriptJson(val: unknown): string {
  return JSON.stringify(val)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/\//g, "\\/")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function replaceRange(src: string, startMarker: string, endMarker: string, replacement: string): string {
  const i = src.indexOf(startMarker);
  if (i < 0) throw new Error(`harness rewrite: start marker not found: ${startMarker.slice(0, 60)}`);
  const j = endMarker === "" ? src.length : src.indexOf(endMarker, i + startMarker.length);
  if (j < 0) throw new Error(`harness rewrite: end marker not found: ${endMarker.slice(0, 60)}`);
  return src.slice(0, i) + replacement + src.slice(j);
}

/**
 * Deep preview watermarking (`SEC-1`):
 * Mutates a copy of CVView BEFORE rendering so `PREVIEW · regularcv.com` and masked contact info
 * are woven directly into DOM text, `const CV`/`const VIEW`, and canvas pixels — making preview HTML
 * structurally distinct from clean Magic Link exports (impossible to clean by stripping 1 CSS overlay).
 */
export function makePreviewView(view: CVView): CVView {
  const links = Array.isArray(view.contact?.links) ? view.contact.links : [];
  const jobs = Array.isArray(view.jobs) ? view.jobs : [];
  const proof = Array.isArray(view.proof) ? view.proof : [];
  const languages = Array.isArray(view.languages) ? view.languages : [];
  const groups = Array.isArray(view.stack?.groups) ? view.stack.groups : [];

  return {
    ...view,
    summary: `${view.summary ? view.summary + " · " : ""}PREVIEW · regularcv.com (download link required for clean export)`,
    span: view.span ? `${view.span} · PREVIEW` : "PREVIEW",
    contact: {
      email: "preview@regularcv.com",
      web: "regularcv.com/preview",
      links: links.slice(0, 2).map((l) => ({ label: l.label })),
    },
    ...(view.highlight
      ? {
          highlight: {
            ...view.highlight,
            url: "regularcv.com",
            install: "PREVIEW · regularcv.com",
            features: [...(view.highlight.features ?? [])],
            duties: [...(view.highlight.duties ?? [])],
          },
        }
      : {}),
    jobs: jobs.map((j, idx) => ({
      ...j,
      ...(j.notes
        ? { notes: idx === 0 ? ["PREVIEW · regularcv.com", ...j.notes] : [...j.notes] }
        : idx === 0
          ? { notes: ["PREVIEW · regularcv.com"] }
          : {}),
    })),
    proof: proof.map((p) => ({ ...p })),
    languages: languages.map(([a, b]) => [a, b]),
    stack: {
      ...(view.stack?.primary ? { primary: view.stack.primary } : {}),
      groups: groups.map((g) => ({ label: g.label, items: [...(g.items ?? [])] })),
    },
  };
}

export const PREVIEW_WATERMARK_CSS = `
#aj-wm{position:fixed;inset:0;z-index:99999;pointer-events:none;overflow:hidden;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='210'%3E%3Cg transform='rotate(-26 160 105)'%3E%3Ctext x='16' y='96' fill='rgba(180,82,18,0.25)' font-family='Inter,system-ui,sans-serif' font-size='18' font-weight='800' letter-spacing='2'%3EPREVIEW · regularcv.com%3C/text%3E%3Ctext x='42' y='120' fill='rgba(20,16,12,0.18)' font-family='monospace' font-size='10' letter-spacing='1'%3EDOWNLOAD LINK REQUIRED FOR CLEAN EXPORT%3C/text%3E%3C/g%3E%3C/svg%3E");
  background-repeat:repeat}
#aj-wm-tag{position:fixed;right:10px;bottom:10px;z-index:100000;pointer-events:none;
  background:rgba(20,16,12,0.9);color:#f7d58b;border:1px solid #d98a24;
  font:700 11px/1 Inter,system-ui,sans-serif;letter-spacing:.08em;padding:7px 11px;border-radius:4px}
.aj-wm-band{position:absolute;left:-40px;right:-40px;z-index:85;pointer-events:none;text-align:center;
  font:800 15px/1.1 Inter,system-ui,sans-serif;letter-spacing:.26em;text-transform:uppercase;
  color:rgba(180,82,18,0.32);background:rgba(255,244,218,0.22);border-top:1px dashed rgba(180,82,18,0.34);
  border-bottom:1px dashed rgba(180,82,18,0.34);padding:5px 0;transform:rotate(-8deg);user-select:none}
@media print{html,body{display:none!important;visibility:hidden!important}}
`;

export const INLINE_PAGE_WATERMARKS = `<div class="aj-wm-band" style="top:18%" aria-hidden="true" data-aj-wm="1">PREVIEW &middot; regularcv.com &middot; DOWNLOAD LINK REQUIRED</div><div class="aj-wm-band" style="top:50%" aria-hidden="true" data-aj-wm="2">PREVIEW &middot; regularcv.com &middot; CLEAN EXPORT LOCKED</div><div class="aj-wm-band" style="top:82%" aria-hidden="true" data-aj-wm="3">PREVIEW &middot; regularcv.com &middot; DOWNLOAD LINK REQUIRED</div>`;

/**
 * Preview-only harness render hook:
 * 1. Verifies #aj-wm & inline watermark bands haven't been removed or hidden.
 * 2. Stamps diagonal "PREVIEW · regularcv.com" directly into every <canvas> 2D bitmap
 *    (every frame for animated/game layouts; once per static canvas on still layouts to avoid opaque buildup).
 */
export const VOL3_PREVIEW_CANVAS_HOOK = `
function stampPreview(P){
  try {
    var wm=document.getElementById('aj-wm'), bands=document.querySelectorAll('[data-aj-wm]');
    var ok=!!wm && bands.length>=3;
    if(ok){
      var cs=getComputedStyle(wm);
      if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)<0.5) ok=false;
    }
    if(!ok){
      P.running=false;
      P.root.innerHTML='<div style="padding:48px;font:700 18px monospace;color:#b45212;text-align:center">PREVIEW · regularcv.com — download link required for clean export</div>';
      return;
    }
    var isStill=P.el && P.el.dataset && P.el.dataset.kind==='still';
    var cvs=P.root.querySelectorAll('canvas');
    for(var i=0;i<cvs.length;i++){
      var cv=cvs[i];
      if(isStill && cv._ajWmStamped) continue;
      var ctx=cv.getContext('2d');
      if(!ctx||cv.width<80||cv.height<40) continue;
      if(isStill) cv._ajWmStamped=true;
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      ctx.translate(cv.width/2, cv.height/2);
      ctx.rotate(-0.42);
      ctx.font='700 '+Math.max(12,Math.round(cv.width/22))+'px monospace';
      ctx.textAlign='center';
      ctx.fillStyle='rgba(255,190,72,0.34)';
      ctx.strokeStyle='rgba(20,12,4,0.36)';
      ctx.lineWidth=2;
      for(var yy=-cv.height;yy<=cv.height;yy+=Math.max(54,Math.round(cv.height/3.2))){
        ctx.strokeText('PREVIEW · regularcv.com',0,yy);
        ctx.fillText('PREVIEW · regularcv.com',0,yy);
      }
      ctx.restore();
    }
  } catch(e){}
}
`;

export const DPR_CLAMP_SCRIPT = `<script>(function(){try{var d=window.devicePixelRatio||1;if(d>2){Object.defineProperty(window,'devicePixelRatio',{get:function(){return 2;}});}}catch(e){}})();</script>`;

export function injectInlinePageWatermarks(fragment: string): string {
  const idx = fragment.lastIndexOf("</section>");
  if (idx >= 0) {
    return fragment.slice(0, idx) + INLINE_PAGE_WATERMARKS + fragment.slice(idx);
  }
  const divIdx = fragment.lastIndexOf("</div>");
  if (divIdx >= 0) {
    return fragment.slice(0, divIdx) + INLINE_PAGE_WATERMARKS + fragment.slice(divIdx);
  }
  return fragment + INLINE_PAGE_WATERMARKS;
}
