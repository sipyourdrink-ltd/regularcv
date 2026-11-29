import {
  cvViewToVol3CV,
  deriveSpanAndYears,
  escapeHtml,
  type CVView,
  type Template,
} from "@regularcv/schema";
import {
  DPR_CLAMP_SCRIPT,
  injectInlinePageWatermarks,
  makePreviewView,
  PREVIEW_WATERMARK_CSS,
  replaceRange,
  safeScriptJson,
  VOL3_PREVIEW_CANVAS_HOOK,
  type DocumentRenderOptions,
} from "./harness-shared.js";
import {
  VOL3_FRAGMENTS,
  VOL3_HEAD_AFTER_CV,
  VOL3_HEAD_BEFORE_CV,
  VOL3_TAIL,
} from "./vol3-data.generated.js";
import { isVol4Template, renderVol4DocumentHtml } from "./vol4-renderer.js";

export type { DocumentRenderOptions };

function splitFragment(rawHtml: string): { head: string; script: string; tail: string } {
  const sIdx = rawHtml.lastIndexOf("<script>");
  const eIdx = rawHtml.lastIndexOf("</script>");
  if (sIdx < 0 || eIdx < sIdx) {
    throw new Error("Malformed vol.3 fragment: missing <script>...</script>");
  }
  return {
    head: rawHtml.slice(0, sIdx),
    script: rawHtml.slice(sIdx + 8, eIdx),
    tail: rawHtml.slice(eIdx),
  };
}

function replaceExact(src: string, target: string, replacement: string): string {
  const idx = src.indexOf(target);
  if (idx < 0) throw new Error(`vol.3 rewrite: exact target not found: ${target.slice(0, 80)}`);
  return src.slice(0, idx) + replacement + src.slice(idx + target.length);
}

function trunc(s: string, max: number): string {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return t.slice(0, Math.max(1, max - 1)).trimEnd() + "…";
}

/** Pure-ASCII truncation for 5x7 pixel-font canvas labels (no Unicode ellipsis or en-dash). */
function truncAscii(s: string, max: number): string {
  const t = String(s || "")
    .replace(/[–—]/g, "-")
    .replace(/[·•]/g, " ")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (t.length <= max) return t;
  return t.slice(0, Math.max(1, max)).trimEnd();
}

function surname(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return parts[parts.length - 1] || fullName || "Candidate";
}

function shortInitialName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return fullName || "Candidate";
  return `${parts[0]![0]!.toUpperCase()}. ${parts[parts.length - 1]!}`;
}

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CV";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

function extractYear(s: string, fallback: string): string {
  const m = /\b(19\d{2}|20\d{2})\b/.exec(String(s || ""));
  return m ? m[1]! : fallback;
}

function getDerivedSpan(view: CVView): { span: string; years: number; startYear: number; endYear: number } {
  const derived = deriveSpanAndYears(view.jobs, view.highlight?.since);
  const span = view.span || derived.span || "";
  const years = view.years ?? derived.years ?? Math.max(1, view.jobs.length);
  const allYears = (span.match(/\b(19\d{2}|20\d{2})\b/g) || []).map(Number);
  const startYear = allYears.length ? Math.min(...allYears) : 2020;
  const endYear = allYears.length ? Math.max(...allYears) : new Date().getUTCFullYear();
  return { span, years, startYear, endYear };
}

function formatLanguages(view: CVView): string {
  if (!view.languages.length) return "English fluent";
  return view.languages.map(([n, l]) => `${n} ${l}`).join(" · ");
}

function formatLangCodes(view: CVView): string {
  if (!view.languages.length) return "EN";
  return view.languages
    .slice(0, 3)
    .map(([n]) => n.slice(0, 2).toUpperCase())
    .join(" ");
}

function formatStackFlat(view: CVView): string {
  const seen = new Set<string>();
  const items: string[] = [];
  if (view.stack.primary) {
    seen.add(view.stack.primary.toLowerCase());
    items.push(view.stack.primary);
  }
  for (const g of view.stack.groups) {
    for (const it of g.items) {
      if (!seen.has(it.toLowerCase())) {
        seen.add(it.toLowerCase());
        items.push(it);
      }
    }
  }
  return items.join(" · ");
}

function formatStackItems(view: CVView): string[] {
  const seen = new Set<string>();
  const items: string[] = [];
  if (view.stack.primary) {
    seen.add(view.stack.primary.toLowerCase());
    items.push(view.stack.primary);
  }
  for (const g of view.stack.groups) {
    for (const it of g.items) {
      if (!seen.has(it.toLowerCase())) {
        seen.add(it.toLowerCase());
        items.push(it);
      }
    }
  }
  return items;
}

function formatContactLine(view: CVView): string {
  return [
    view.contact.email,
    view.contact.web,
    ...view.contact.links.map((l) => l.label),
    view.highlight?.url,
    view.highlight?.install,
  ]
    .filter(Boolean)
    .join(" · ");
}

function formatLocationLine(view: CVView): string {
  const hyb = view.hybrid && view.hybrid.length ? ` (hybrid: ${view.hybrid.join(", ")})` : "";
  return (view.base || "Remote") + hyb;
}

function baseCityOf(view: CVView): string {
  return (view.base || "Remote").split(",")[0]!.trim() || "Remote";
}

interface Milestone {
  shortName: string;
  when: string;
  year: string;
  title: string;
  org: string;
  notes: string;
  kind: "job" | "highlight" | "proof" | "edu" | "stack" | "overview";
}

/**
 * Collect chronological career milestones strictly from the user's CVView, padded cleanly
 * to `count` entries without ever injecting third-party/owner text.
 */
function collectMilestones(view: CVView, count: number): Milestone[] {
  const { span, startYear, endYear } = getDerivedSpan(view);
  const out: Milestone[] = [];

  for (const j of [...view.jobs].reverse()) {
    const orgPlace = [j.org, j.place].filter(Boolean).join(", ");
    const sn = (j.org || j.place || j.title || "ROLE").split(/[\/,]/)[0]!.trim();
    out.push({
      shortName: trunc(sn, 18),
      when: j.when || span || String(endYear),
      year: extractYear(j.when, String(startYear)),
      title: j.title || "Role",
      org: orgPlace,
      notes: (j.notes ?? []).join(" · "),
      kind: "job",
    });
  }

  if (view.highlight) {
    const h = view.highlight;
    out.push({
      shortName: trunc(h.name, 18),
      when: h.since ? `${h.since} →` : "Current",
      year: extractYear(h.since, String(endYear)),
      title: `${h.role} · ${h.name}`.trim(),
      org: [h.url, h.license].filter(Boolean).join(" · "),
      notes: [h.what, ...h.features.slice(0, 4)].filter(Boolean).join(" · "),
      kind: "highlight",
    });
  }

  if (view.proof[0]) {
    const p = view.proof[0];
    out.push({
      shortName: trunc(p.doc, 18),
      when: p.count != null ? `${p.count} items` : p.section || String(endYear),
      year: extractYear(p.doc, String(endYear)),
      title: [p.doc, p.section].filter(Boolean).join(" · "),
      org: p.extra || "",
      notes: p.what || "",
      kind: "proof",
    });
  }

  if (view.education?.[0] && out.length < count) {
    const ed = view.education[0];
    out.push({
      shortName: trunc(ed.school, 18),
      when: ed.when || "Education",
      year: extractYear(ed.when, String(startYear)),
      title: ed.school,
      org: "",
      notes: ed.what,
      kind: "edu",
    });
  }

  for (const g of view.stack.groups) {
    if (out.length >= count) break;
    out.push({
      shortName: trunc(g.label, 18),
      when: "Stack",
      year: String(endYear),
      title: g.label,
      org: view.stack.primary || "",
      notes: g.items.join(" · "),
      kind: "stack",
    });
  }

  const extras: Milestone[] = [
    {
      shortName: trunc(baseCityOf(view), 18),
      when: span || String(endYear),
      year: String(endYear),
      title: view.role || "Engineer",
      org: formatLocationLine(view),
      notes: view.summary || "",
      kind: "overview",
    },
    {
      shortName: "LANGUAGES",
      when: "Languages",
      year: String(endYear),
      title: formatLanguages(view),
      org: view.base || "Remote",
      notes: [view.contact.email, view.contact.web].filter(Boolean).join(" · "),
      kind: "overview",
    },
    {
      shortName: "CORE STACK",
      when: view.stack.primary || "Stack",
      year: String(endYear),
      title: view.stack.primary || "Primary Stack",
      org: "",
      notes: formatStackFlat(view),
      kind: "stack",
    },
  ];
  let ei = 0;
  while (out.length < count) {
    out.push(extras[ei % extras.length]!);
    ei++;
  }

  return out.length > count ? out.slice(-count) : out;
}

function wrapUpperLines(text: string, maxLen: number, maxLines: number): string[] {
  const words = text
    .toUpperCase()
    .replace(/[^A-Z0-9 .,:;!?\-+\/&%@#*→←·]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const piece = w.length > maxLen ? w.slice(0, maxLen) : w;
    const next = cur ? `${cur} ${piece}` : piece;
    if (next.length > maxLen && cur) {
      lines.push(cur);
      cur = piece;
      if (lines.length >= maxLines) break;
    } else {
      cur = next;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines.length ? lines : ["CV"];
}

/* ============================================================================
 * Per-template structural rewriters for ALL 10 public vol.3 templates
 * (d1, d2, d4, d5, d6, d7, d8, d9, d12, d14)
 * Every HTML slot uses escapeHtml(); every JS payload uses safeScriptJson().
 * ============================================================================ */

function adaptD1(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years } = getDerivedSpan(view);
  const nameUpper = (view.name || "Candidate").toUpperCase();
  const brand = `${trunc((view.highlight?.name || surname(view.name)).toUpperCase(), 14)} 3D`;
  const milestones = collectMilestones(view, 7);

  // Head: CSS fix for pre clipX (+3px -> 0px) + clean escaped header
  let head = origHead.replace(
    "#d1 pre{position:absolute;left:400px;top:598px;width:370px;margin:0;font:10.4px/12px 'Courier Prime',monospace;color:#c8ccd2;background:#0b0b6a;padding:6px 3px;border:2px solid #aaa;white-space:pre;overflow:hidden;text-shadow:0 0 1px #46f}",
    "#d1 pre{position:absolute;left:400px;top:598px;width:370px;margin:0;font:9.2px/11.2px 'Courier Prime',monospace;color:#c8ccd2;background:#0b0b6a;padding:6px 4px;border:2px solid #aaa;white-space:pre;overflow:hidden;text-shadow:0 0 1px #46f}",
  );
  head = head
    .replace(/data-name="[^"]*"/, `data-name="${escapeHtml(brand)}"`)
    .replace(
      /<div class="ti">[\s\S]*?<\/div>/,
      `<div class="ti">${escapeHtml(brand)}</div>`,
    )
    .replace(
      /<div class="sub">[\s\S]*?<\/div>/,
      `<div class="sub">EPISODE 1: ${escapeHtml(trunc((view.role || "CAREER CASTLE").toUpperCase(), 32))} &middot; SHAREWARE v1.0 &middot; &copy; ${escapeHtml(span || String(years))} ${escapeHtml(trunc(nameUpper, 22))}</div>`,
    );

  // JS data strictly built from user's milestones
  const plData = milestones.map((m) => [
    wrapUpperLines(`${m.shortName} ${m.when}`, 10, 4),
    wrapUpperLines(`${m.title}`, 10, 4),
    wrapUpperLines(m.notes || m.org || view.stack.primary || m.shortName, 10, 4),
  ]);
  const flData = milestones.map((m) => [
    m.shortName.toUpperCase().slice(0, 18),
    m.year.slice(0, 4),
    trunc(`${m.title}${m.org ? " · " + m.org : ""}${m.notes ? ": " + m.notes : ""}`, 110).toUpperCase(),
    "100%",
    "100%",
    "100%",
    trunc(m.when, 18).toUpperCase(),
  ]);
  const secData = milestones.map((m, idx) => {
    if (idx === 0) return `${years} YEARS. ${view.jobs.length} ROLES.`;
    if (idx === 6 && view.highlight?.install) return view.highlight.install.toUpperCase();
    return trunc(`${m.shortName}: ${m.title}`, 40).toUpperCase();
  });
  const floorRows = milestones.map((m) => ({
    era: m.shortName.toUpperCase().slice(0, 18),
    when: trunc(m.when, 16),
    role: trunc(`${m.title}${m.org ? " · " + m.org : ""}`, 56),
    notes: trunc(m.notes, 72),
  }));
  const proofMsg = view.proof[0]
    ? trunc(`SCROLL ${view.proof[0].doc} ${view.proof[0].section || ""}`, 28).toUpperCase()
    : "VERIFIED RECORD";
  const endCmd = (view.highlight?.install || view.contact.web || view.contact.email || "VERIFIED CV").toUpperCase();
  const langCodes = formatLangCodes(view);
  const endCredit = trunc(`${nameUpper}${span ? " · " + span : ""}`, 34);

  let script = origScript;
  script = replaceRange(script, "const PL=[", "\nconst FL=[", `const PL=${safeScriptJson(plData)};`);
  script = replaceRange(script, "const FL=[", "\nconst SEC=[", `const FL=${safeScriptJson(flData)};`);
  script = replaceRange(script, "const SEC=[", "\nconst TY=[", `const SEC=${safeScriptJson(secData)};`);
  script = replaceExact(script, "msg('__D1_SEAL__')", "msg('VERIFIED SEAL')");
  script = replaceExact(script, "msg('__D1_LENS__')", "msg('AUDIT LENS')");
  script = replaceExact(script, "msg('__D1_PROOF__')", `msg(${safeScriptJson(proofMsg)})`);
  script = replaceExact(script, "ctr('__D1_CMD__',166,'#8f8',1)", `ctr(${safeScriptJson(endCmd)},166,'#8f8',1)`);
  script = replaceExact(script, "L('__D1_LANG__',99,229);", `L(${safeScriptJson(langCodes)},99,229);`);
  script = replaceExact(
    script,
    "ctr('__D1_CREDIT__',156,'#e8e0b0')",
    `ctr(${safeScriptJson(endCredit)},156,'#e8e0b0')`,
  );

  // Replace build(root) completely with XSS-safe esc() and zero hardcoded candidate strings
  const stackLines = [
    ...(view.stack.primary ? [`PRIMARY: ${view.stack.primary}`] : []),
    ...view.stack.groups.slice(0, 3).map((g) => `${g.label.toUpperCase()}: ${g.items.join(", ")}`),
  ];
  const regLines: string[] = [];
  if (view.highlight) {
    const h = view.highlight;
    regLines.push(
      `${h.name.toUpperCase()}, ${h.role.toLowerCase()}${h.since ? " since " + h.since : ""}: ${h.what}${h.license ? ". " + h.license : ""}.`,
    );
    if (h.features.length) regLines.push(`FEATURES: ${h.features.join(", ")}`);
    if (h.duties.length) regLines.push(`DUTIES: ${h.duties.join(", ")}`);
  }
  if (view.proof[0]) {
    const p = view.proof[0];
    regLines.push(`${[p.doc, p.section].filter(Boolean).join(" ")}: ${p.what}`);
    if (p.count != null || p.extra) {
      regLines.push(`${p.count != null ? p.count + " items " : ""}${p.extra || ""}`.trim());
    }
  }
  if (regLines.length === 0) {
    for (const j of view.jobs.slice(0, 3)) {
      regLines.push(`${j.title}${j.org ? " @ " + j.org : ""} (${j.when})`);
    }
  }
  const contactOrderLines = [
    view.contact.email || "",
    [view.contact.web, ...view.contact.links.map((l) => l.label)].filter(Boolean).join(" · "),
    [view.highlight?.url, view.highlight?.install].filter(Boolean).join(" · "),
    formatLocationLine(view),
  ].filter(Boolean);
  const hlBadge = view.highlight
    ? `${view.highlight.name} ${view.highlight.role.toLowerCase()}${view.highlight.since ? " since " + view.highlight.since : ""}. `
    : "";

  const newBuildFn = `function build(root){
 const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
 const q=s=>root.querySelector(s),FLOORS=${safeScriptJson(floorRows)};
 let h='';for(let f=0;f<FLOORS.length;f++){const fl=FLOORS[f];
  h+='<button class="fl" data-f="'+f+'"><b>'+(f+1)+'</b><span class="t">'+esc(fl.era)+'<i>'+esc(fl.when)+'</i></span><span class="r">'+esc(fl.role)+'</span>'+(fl.notes?'<span class="n">'+esc(fl.notes)+'</span>':'')+'</button>';}
 q('.fls').innerHTML=h;
 const cLine=[CV.contact.email,CV.contact.web].filter(Boolean).join(' · ');
 const mLine=(${safeScriptJson(hlBadge)}?'<b>'+esc(${safeScriptJson(hlBadge)})+'</b>':'')+esc(${safeScriptJson([span, years ? `${years} years` : ""].filter(Boolean).join(" · "))});
 q('.id').innerHTML='<div class="nm">'+esc(CV.name)+'</div><div class="rl">'+esc(CV.role)+'</div>'+(cLine?'<div class="ln">'+esc(cLine)+'</div>':'')+(mLine?'<div class="ln">'+mLine+'</div>':'')+'<div class="sm">'+esc(CV.summary)+'</div>';
 const BW=54,IN=BW-4,wr=(t,ind)=>{const w=String(t||'').split(' '),o=[];let c='';for(const x of w){const piece=x.length>IN?x.slice(0,IN):x;const n=c?c+' '+piece:piece;if(n.length>IN-(o.length?ind:0)&&c){o.push(c);c=piece}else c=n}o.push(c);return o.map((l,i)=>((i?' '.repeat(ind):'')+l).slice(0,IN))},
  ln=t=>'║ '+String(t||'').slice(0,IN).padEnd(IN)+' ║',dv='╠'+'═'.repeat(BW-2)+'╣';
 let L=['╔'+'═'.repeat(BW-2)+'╗',ln(${safeScriptJson(`${brand} - ORDER FORM v1.0`)}),ln('THIS IS SHAREWARE. PLEASE REGISTER.'),dv,ln('SYSTEM REQUIREMENTS:')];
 ${safeScriptJson(stackLines)}.forEach(a=>wr(' '+a,3).forEach(l=>L.push(ln(l))));
 L.push(dv,ln('REGISTERED VERSION INCLUDES:'));
 ${safeScriptJson(regLines)}.forEach(a=>wr(' '+a,3).forEach(l=>L.push(ln(l))));
 L.push(dv,ln('LANGUAGES SUPPORTED:'),ln(' '+${safeScriptJson(formatLanguages(view))}),dv,ln('TO ORDER, CONTACT:'));
 ${safeScriptJson(contactOrderLines)}.forEach(a=>wr(' '+a,3).forEach(l=>L.push(ln(l))));
 L.push(dv,ln('PRICE: one interview.'),'╚'+'═'.repeat(BW-2)+'╝');q('pre').textContent=L.join('\\n');}\n`;

  script = replaceRange(script, "function build(root){", "return{capturesKeys:true,", newBuildFn);

  return `${head}<script>${script}${tail}`;
}

function adaptD2(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years } = getDerivedSpan(view);
  const milestones = collectMilestones(view, 8);

  // CSS hardening to eliminate .tag (+121px) / .dev (+97px) and long-title clipX
  let head = origHead
    .replace(
      "#d2 .nm{position:absolute;left:30px;top:26px;font:700 38px/1 'Barlow Condensed',sans-serif;letter-spacing:.04em;color:#f3f3ec;white-space:nowrap}",
      "#d2 .nm{position:absolute;left:30px;top:24px;max-width:436px;overflow:hidden;text-overflow:ellipsis;font:700 34px/1.18 'Barlow Condensed',sans-serif;letter-spacing:.04em;color:#f3f3ec;white-space:nowrap}",
    )
    .replace(
      "#d2 .rl{position:absolute;left:30px;top:68px;font:500 13.5px/1 'Space Grotesk';color:#c6ff00;letter-spacing:.01em;white-space:nowrap}",
      "#d2 .rl{position:absolute;left:30px;top:68px;max-width:436px;overflow:hidden;text-overflow:ellipsis;font:500 13.5px/1 'Space Grotesk';color:#c6ff00;letter-spacing:.01em;white-space:nowrap}",
    )
    .replace(
      "#d2 .tag{position:absolute;left:472px;width:250px;text-align:right;font:600 10.5px 'Barlow Condensed';letter-spacing:.16em;color:#9a9a92;text-transform:uppercase;white-space:nowrap}",
      "#d2 .tag{position:absolute;left:472px;width:250px;text-align:right;font:600 10px 'Barlow Condensed';letter-spacing:.1em;color:#9a9a92;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    )
    .replace(
      "#d2 .bd2{position:relative}",
      "#d2 .bd2{position:relative;min-width:0;overflow:hidden}",
    )
    .replace(
      "#d2 .t{font:600 28px/33px 'Space Grotesk';color:#f7f7f0;letter-spacing:0;white-space:nowrap}",
      "#d2 .t{font:600 24px/30px 'Space Grotesk';color:#f7f7f0;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}",
    )
    .replace(
      "#d2 .o{font:500 18px 'Space Grotesk';color:#c6ff00;white-space:nowrap}",
      "#d2 .o{font:500 15px 'Space Grotesk';color:#c6ff00;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0;max-width:260px}",
    )
    .replace(
      "#d2 .n{font:400 18px/22px 'Space Grotesk';color:#c9c9c0;margin:0}",
      "#d2 .n{font:400 14.5px/18.5px 'Space Grotesk';color:#c9c9c0;margin:0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}",
    );

  const tag1Html = view.highlight
    ? `<b>${escapeHtml(trunc(view.highlight.name, 14))}</b> ${escapeHtml(trunc(view.highlight.role, 12))}`
    : `<b>${escapeHtml(trunc(view.jobs[0]?.org || baseCityOf(view), 22))}</b>`;
  const tag2Text = [span, years ? `${years} yrs` : ""].filter(Boolean).join(" · ") || baseCityOf(view);

  const devInner = `<div class="dev">
 <i class="scr" style="left:9px;top:9px"></i><i class="scr" style="right:9px;top:9px"></i><i class="scr" style="left:9px;bottom:9px"></i><i class="scr" style="right:9px;bottom:9px"></i>
 <div class="lg" style="left:30px;top:13px">CA-26 &nbsp;&middot;&nbsp; ACID LINE</div>
 <div class="nm">${escapeHtml((view.name || "Candidate").toUpperCase())}</div>
 <div class="rl">${escapeHtml(view.role || "Engineer")}</div>
 <div class="sm">${escapeHtml(trunc(view.summary || "", 190))}</div>
 <div class="dsp"></div>
 <div class="tag" style="top:86px">${tag1Html}</div>
 <div class="tag" style="top:100px">${escapeHtml(trunc(tag2Text, 28))}</div>
 <div class="hr"></div>
 <div class="rl2" style="top:226px">CHAR</div><div class="rl2" style="top:242px">NOTE</div><div class="rl2" style="top:258px">ACCENT</div><div class="rl2" style="top:273px">SLIDE</div>
 <div class="lbl" style="left:510px;top:214px">PATTERN &middot; BLOCK</div><div class="lbl" style="left:652px;top:214px">SEQUENCER</div>
</div>\n`;

  const roHtml = milestones
    .map((m, i) => {
      const ptn = `PTN 0${i + 1}`;
      return ` <div class="bk"><div class="gt"><s>${ptn}</s><span>${escapeHtml(trunc(m.when, 14))}</span></div><div class="bd2"><div class="tt"><div class="t">${escapeHtml(trunc(m.title, 44))}</div>${m.org ? `<div class="o">${escapeHtml(trunc(m.org, 32))}</div>` : ""}</div>${m.notes ? `<p class="n">${escapeHtml(trunc(m.notes, 145))}</p>` : ""}</div></div>`;
    })
    .join("\n");

  const ftHtml = `<div class="ft"><b>STACK</b>${escapeHtml(trunc(formatStackFlat(view), 185))}<br><b>LANG</b>${escapeHtml(formatLanguages(view))} &nbsp;&nbsp;<b>BASE</b>${escapeHtml(formatLocationLine(view))} &nbsp;&nbsp;<b>CONTACT</b><em>${escapeHtml(formatContactLine(view))}</em></div>\n`;

  head = replaceRange(head, '<div class="dev">', '<div class="ro">', devInner);
  head = replaceRange(head, '<div class="ro">', "<canvas ", `<div class="ro">\n${roHtml}\n</div>\n`);
  head = replaceRange(head, '<div class="ft">', "", ftHtml);

  // Fix DOM-XSS inside d2's wire() where t.textContent was spliced back into t.innerHTML unescaped!
  const script = replaceExact(
    origScript,
    "return `<span>${s}</span>`;",
    "return `<span>${s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</span>`;",
  );

  return `${head}<script>${script}${tail}`;
}

function adaptD4(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years } = getDerivedSpan(view);
  const nameUpper = (view.name || "Candidate").toUpperCase();
  const roleUpper = (view.role || "Engineer").toUpperCase();
  const milestones = collectMilestones(view, 7);

  const hlLine = view.highlight
    ? `${view.highlight.name} ${view.highlight.role.toLowerCase()}${view.highlight.since ? " since " + view.highlight.since : ""}`
    : "";
  const s2Text = [
    years ? `${years} years` : "",
    span,
    hlLine,
    view.contact.email,
    view.contact.web,
  ]
    .filter(Boolean)
    .join(" · ");

  const stackSummary = [
    view.stack.primary ? `<b>${escapeHtml(view.stack.primary)}.</b>` : "",
    ...view.stack.groups.map((g) => `<b>${escapeHtml(g.label)}:</b> ${escapeHtml(g.items.join(", "))}.`),
  ]
    .filter(Boolean)
    .join(" ");

  const ghostPara = view.highlight
    ? `${escapeHtml(view.highlight.name)}: ${escapeHtml(view.highlight.what)}${view.highlight.license ? `, ${escapeHtml(view.highlight.license)}` : ""}. ${escapeHtml(view.highlight.features.join(", "))}. Press ⟲ REPLAY in the bar to watch your own session again, with its journal chain verified.`
    : `Deterministic fixed-step replay: every input journal is HMAC-chained so any run replays bit-exact from the same seed. Press ⟲ REPLAY in the bar to watch your own session again.`;

  const potionLabel = view.highlight?.install || "clean build";
  const mechanics = [
    "Loose floor tiles; the first sword. Guard: FLAKY TEST.",
    "Choppers on a 60 BPM clock: time to the second. Guard: DEAD AIR.",
    "A long bridge over water, then server rooms. No guard.",
    "Plates and gates joined by wires. Guard: CONFIG DRIFT.",
    "One plate opens every gate. Guard: VENDOR LOCK-IN.",
    "No guards, no potions, no help: one long climb.",
    "Plate A, gate B, and you. Guard: THE MONOLITH.",
  ];

  const towerHtml = milestones
    .map((m, idx) => {
      const desc = [m.org, m.title, m.notes ? trunc(m.notes, 90) : ""].filter(Boolean).join(": ");
      return `<p><b>${idx + 1} &middot; ${escapeHtml(m.shortName.toUpperCase())} ${escapeHtml(m.when)}.</b> ${escapeHtml(trunc(desc, 130))}. <i>${mechanics[idx]}</i></p>`;
    })
    .join("\n");

  const manHtml = `<div class="man">
<div class="pg l">
<h3>THE STORY</h3>
<p>The agents have taken main. The release is in sixty minutes. At the top of the tower, the replay journal is still recording.</p>
<p>Seven levels across ${escapeHtml(span || `${years} years`)}. Each level has one mechanic and, where there is one, a guard who drops a scroll with the full entry when beaten.</p>
<h3>CONTROLS</h3>
<p><b>&larr; &rarr;</b> step; hold to run. <b>&uarr;</b> jump: with &larr; &rarr; a running jump of 2&frac12; tiles; alone, climb a ledge. <b>&darr;</b> crouch. <b>Space</b> strike. <b>E</b> parry. <b>G</b> replay ghost. <b>Esc</b> release keys. WASD works too.</p>
<p>Falls: one row is free, two cost 1 HP, three are fatal. Potions: coffee +1 HP &middot; <i>${escapeHtml(trunc(potionLabel, 28))}</i> +1 max HP &middot; unpinned dependency &minus;1 HP.</p>
<h3>THE REPLAY GHOST</h3>
<p>Every attempt's input journal is stored per level. Press G, or die, and the level restarts with a ghost that consumes your previous journal at identical step indices. <b>ISOLATED WORKTREES: 2 OF YOU, 0 COLLISIONS.</b></p>
<p>${ghostPara}</p>
<h3>BILL OF MATERIALS</h3>
<p>${stackSummary || escapeHtml(formatStackFlat(view))}</p>
</div>
<div class="pg r">
<h3>THE TOWER</h3>
${towerHtml}
<h3>ABOUT THE AUTHOR</h3>
<p><b>${escapeHtml(view.name || "Candidate")}</b> &middot; ${escapeHtml(view.role || "Engineer")}${span ? ` &middot; ${escapeHtml(span)}` : ""}${hlLine ? `. ${escapeHtml(hlLine)}.` : "."}</p>
<p>${escapeHtml(trunc(view.summary || "", 190))}</p>
<p><b>Languages:</b> ${escapeHtml(formatLanguages(view))}. <b>Base:</b> ${escapeHtml(formatLocationLine(view))}.</p>
<p><b>Contact:</b> ${escapeHtml(formatContactLine(view))}</p>
</div>
</div>\n`;

  let head = origHead
    .replace(/<div class="s1">[\s\S]*?<\/div>/, `<div class="s1">A GAME BY ${escapeHtml(nameUpper)} &middot; ${escapeHtml(trunc(roleUpper, 52))}</div>`)
    .replace(/<div class="s2">[\s\S]*?<\/div>/, `<div class="s2">${escapeHtml(trunc(s2Text, 110))}</div>`);
  head = replaceRange(head, '<div class="man">', "", manHtml);

  // JS arrays strictly from user's milestones
  const nmArr = milestones.map((m) => trunc(`${m.shortName} ${m.when}`, 22).toUpperCase());
  const factArr = milestones.map((m) =>
    trunc(`${m.shortName} ${m.when}: ${m.title}${m.org ? " — " + m.org : ""}${m.notes ? ". " + m.notes : ""}`, 140).toUpperCase(),
  );
  const hintArr = [
    "LOOSE TILES ARE TICKETS. CLOSE THEM FAST.",
    "CHOPPERS KEEP 60 BPM. CROSS ON THE BEAT.",
    "THE LONG WAY OVER THE WATER. KEEP MOVING.",
    "WIRES JOIN PLATES TO GATES: INTEGRATIONS.",
    "ONE PLATE, EVERY GATE. STAY DETERMINISTIC.",
    "NO GUARDS. NO POTIONS. ONE LONG CLIMB.",
    "HOLD PLATE A WHILE YOU CROSS GATE B. PRESS G.",
  ];

  let script = origScript;
  script = replaceRange(script, "const FL='............',NM=[", "\nconst GN=[", `const FL='............',NM=${safeScriptJson(nmArr)};`);
  script = replaceRange(script, "const FACT=[", "\nconst HINT=[", `const FACT=${safeScriptJson(factArr)};`);
  script = replaceRange(script, "const HINT=[", "\nconst LV=[", `const HINT=${safeScriptJson(hintArr)};`);
  script = replaceExact(
    script,
    "S.msg='__D4_POTION__'",
    `S.msg=${safeScriptJson(trunc(potionLabel.toUpperCase(), 26) + ": +1 MAX HP")}`,
  );
  script = replaceExact(
    script,
    "c('__D4_BY__',164,1,'#8d97b8')",
    `c(${safeScriptJson("A GAME BY " + trunc(nameUpper, 32))},164,1,'#8d97b8')`,
  );

  return `${head}<script>${script}${tail}`;
}

function adaptD5(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years } = getDerivedSpan(view);

  // CSS fixes: zero clipX on .feed / .ink / .ln.bc / .ro / .nm even with fallback monospace fonts!
  let head = origHead
    .replace(
      "#d5 .ink{position:absolute;left:0;top:0;width:300px;padding:8px 0 14px 30px;box-sizing:border-box;color:rgba(42,42,42,.92);font-size:10.5px;white-space:pre}",
      "#d5 .ink{position:absolute;left:0;top:0;width:300px;padding:8px 0 14px 12px;box-sizing:border-box;color:rgba(42,42,42,.92);font-size:8.8px;white-space:pre;overflow:hidden}",
    )
    .replace(
      "#d5 .ln.bc{height:36px;line-height:36px;font-family:'Libre Barcode 39';font-size:34px;color:#1a1a1a;margin-left:-30px;width:300px;text-align:center;white-space:nowrap}",
      "#d5 .ln.bc{height:28px;line-height:26px;font-family:'Space Mono',monospace;font-size:11px;font-weight:700;letter-spacing:1.5px;color:#1a1a1a;margin-left:-12px;width:300px;padding:0 8px;box-sizing:border-box;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-top:1px dashed #333;border-bottom:1px dashed #333}",
    )
    .replace(
      "#d5 .nm{font:400 30px/1.05 Bungee;margin:14px 0 5px;color:#fff}",
      "#d5 .nm{font:400 26px/1.05 Bungee;margin:12px 0 5px;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    )
    .replace(
      "#d5 .ro{font:600 12.5px/1.25 'Space Grotesk';color:#ffb08f;margin-bottom:8px;white-space:nowrap}",
      "#d5 .ro{font:600 12px/1.25 'Space Grotesk';color:#ffb08f;margin-bottom:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    );

  // Build 8 feature labels strictly from user's CV
  const rawFeats: string[] = [
    ...(view.highlight?.features ?? []),
    ...(view.highlight?.duties ?? []),
    ...formatStackItems(view),
    ...view.jobs.map((j) => j.title),
  ]
    .map((s) => trunc(s, 28).toUpperCase())
    .filter(Boolean);
  while (rawFeats.length < 8) rawFeats.push(`TRACK 0${rawFeats.length + 1}`);
  const eightFeats = rawFeats.slice(0, 8);

  const receiptItems: { label: string; when: string; sub: string[] }[] = [];
  if (view.highlight) {
    const h = view.highlight;
    receiptItems.push({
      label: `${h.name} · ${h.role}`.toUpperCase(),
      when: h.since ? `${h.since}→` : "NOW",
      sub: [h.what, h.license || "", ...h.duties.slice(0, 3)].filter(Boolean),
    });
  }
  if (view.proof[0]) {
    const p = view.proof[0];
    receiptItems.push({
      label: `${p.doc}${p.section ? " " + p.section : ""}`.toUpperCase(),
      when: p.count != null ? `${p.count} PRS` : "PROOF",
      sub: [p.what, p.extra || ""].filter(Boolean),
    });
  }
  for (const j of view.jobs.slice(0, 6)) {
    receiptItems.push({
      label: (j.org || j.title || j.place || "ROLE").toUpperCase(),
      when: j.when || "",
      sub: [j.org ? j.title : "", j.place || "", ...(j.notes ?? []).slice(0, 3)].filter(Boolean),
    });
  }

  const stackLines = [
    view.stack.primary ? `${view.stack.primary} (primary)` : "",
    ...view.stack.groups.map((g) => `${g.label}: ${g.items.join(" · ")}`),
  ].filter(Boolean);

  const barcodeText = `*${trunc((view.contact.web || surname(view.name)).replace(/[^A-Za-z0-9.-]/g, "").toUpperCase(), 18)}*`;

  const totRows: [string, string][] = [];
  if (view.highlight) {
    totRows.push([
      "NOW",
      trunc(`${view.highlight.name} ${view.highlight.role}${view.highlight.since ? " since " + view.highlight.since : ""}`, 34).toUpperCase(),
    ]);
  }
  if (span || years) {
    totRows.push(["SPAN", [span, years ? `${years} YEARS` : ""].filter(Boolean).join(" · ")]);
  }
  if (view.proof[0]) {
    const p = view.proof[0];
    totRows.push([
      trunc(`${p.doc} ${p.section || ""}`.trim(), 16).toUpperCase(),
      p.count != null ? `${p.count} MERGED PRS` : trunc(p.what, 24).toUpperCase(),
    ]);
  }
  if (view.contact.email) totRows.push(["MAIL", trunc(view.contact.email, 32)]);
  const webLine = [view.contact.web, view.highlight?.url].filter(Boolean).join(" · ");
  if (webLine) totRows.push(["WEB", trunc(webLine, 34)]);
  totRows.push(["BASE", trunc(formatLocationLine(view), 34).toUpperCase()]);
  totRows.push(["TONGUES", trunc(formatLanguages(view), 34).toUpperCase()]);
  totRows.push(["PAYMENT", "1 INTERVIEW"]);

  const newLinesFn = `function lines(hex){
 const P=SYN.CR_PATTERNS,B=(l)=>l+' · '+P[l].bpm,d='-'.repeat(36),c=CV.contact;
 const padLR=(a,b,w)=>{a=String(a||'').slice(0,w-2);b=String(b||'').slice(0,12);const sp=Math.max(1,w-a.length-b.length);return a.slice(0,Math.max(1,w-b.length-1))+' '.repeat(sp)+b;};
 const L=['        CR-717 · LIVE PRINT','     STORE #2026 · '+String(CV.base||'REMOTE').toUpperCase().slice(0,18),'  CASHIER: '+String(CV.name||'CANDIDATE').toUpperCase().slice(0,22),'  28.11.2026  RUN #'+hex,d]
  .concat(wrap(String(CV.role||'ENGINEER').toUpperCase(),36),wrap(String(CV.summary||''),36),[d,'QTY ITEM                       YEARS']);
 ${safeScriptJson(receiptItems)}.forEach(it=>{
  L.push(padLR('1   '+it.label,it.when,36));
  const txt=it.sub.join(' · ');
  if(txt)wrap(txt,32).slice(0,3).forEach(w=>L.push('    '+w));
 });
 L.push(d,'INCLUDED FEATURES      PATTERN · BPM');
 ${safeScriptJson(eightFeats)}.forEach((f,i)=>{const a=SEQ[i]+' '+f.slice(0,22),b=B(SEQ[i]);L.push(a+' '.repeat(Math.max(1,36-a.length-b.length))+b)});
 L.push(d,'STACK');
 ${safeScriptJson(stackLines)}.forEach(s=>wrap(s,36).slice(0,2).forEach(w=>L.push(w)));
 L.push(d,padLR('SUBTOTAL',(CV.years||CV.jobs.length)+' YEARS',36),padLR('LANGUAGES',${safeScriptJson(trunc(formatLanguages(view), 24))},36),padLR('TAX','0.00',36),padLR('TOTAL','1 ENGINEER',36),padLR('PAYMENT','1 INTERVIEW',36),d,
  ${safeScriptJson(trunc(formatLocationLine(view).toUpperCase(), 36))},
  c.email||'',
  ${safeScriptJson(trunc([view.contact.web, ...view.contact.links.map((l) => l.label)].filter(Boolean).join(" · "), 36))},
  ${safeScriptJson(trunc([view.highlight?.install, view.highlight?.url].filter(Boolean).join(" · "), 36))},
  ${safeScriptJson(barcodeText)},
  '   THIS RECEIPT CAN BE REPRINTED',
  '   BIT-EXACT FROM THE SAME SEED.',
  '       THANK YOU · COME AGAIN');
 return L.filter((x,idx)=>idx<5||x!=='');
}\n`;

  let script = origScript;
  script = replaceRange(script, "function lines(hex){", "function build(){", newLinesFn);
  script = replaceExact(script, "l[0]==='*'?36:11", "l[0]==='*'?28:11");
  script = replaceRange(
    script,
    "const P=SYN.CR_PATTERNS,F=CV.highlight.features;",
    "const q=s=>root.querySelector(s);",
    `const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const P=SYN.CR_PATTERNS,FEATS=${safeScriptJson(eightFeats)};
  root.querySelector('.tbl').innerHTML='<h4><span>PATTERN BANK · A–H</span><span>BPM · SWING → FEATURE</span></h4>'+SEQ.map((l,i)=>'<div class="row" data-l="'+l+'"><b>'+l+'</b><i>'+esc(P[l].name.replace(/‑/g,'-'))+'</i><u>'+P[l].bpm+' · '+P[l].swing.toFixed(2)+'</u><s>▸ '+esc(FEATS[i])+'</s></div>').join('');
  R.rows=[...root.querySelectorAll('.row')];
  const TROWS=${safeScriptJson(totRows)};
  root.querySelector('.tot').innerHTML='<div class="t1"><h2>TOTAL</h2><span>1 ENGINEER<br>TAX 0.00</span></div><div class="nm">'+esc(CV.name.toUpperCase())+'</div><div class="ro">'+esc(CV.role)+'</div><div class="su">'+esc(CV.summary)+'</div><div class="fx">'+TROWS.map(r=>'<div><span>'+esc(r[0])+'</span><b>'+esc(r[1])+'</b></div>').join('')+'</div>';
  `,
  );
  script = replaceExact(script, "g.fillText('__D5_LOGO__',14,28)", "g.fillText('SYNTH',14,28)");

  return `${head}<script>${script}${tail}`;
}

function adaptD6(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years } = getDerivedSpan(view);
  const milestones = collectMilestones(view, 8);
  const h1Label = trunc(view.highlight?.name || surname(view.name), 16);
  const h1FontSize = Math.min(56, Math.max(32, Math.floor(390 / Math.max(6, h1Label.length * 0.86))));

  // CSS fix for dt clipX (+5px -> 0px) and clean h1 sizing
  let head = origHead
    .replace(
      "#d6 h1{position:absolute;left:46px;top:16px;margin:0;font:600 64px/1 Fraunces,serif;font-variation-settings:'opsz' 144;color:#3a1d08;letter-spacing:.005em}",
      `#d6 h1{position:absolute;left:46px;top:14px;margin:0;max-width:410px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 ${h1FontSize}px/1.18 Fraunces,serif;font-variation-settings:'opsz' 144;color:#3a1d08;letter-spacing:.005em}`,
    )
    .replace(
      "#d6 dl{margin:0;display:grid;grid-template-columns:66px 1fr;align-content:start}",
      "#d6 dl{margin:0;display:grid;grid-template-columns:82px 1fr;align-content:start}",
    )
    .replace(
      "#d6 .rp{position:absolute;left:47px;top:688px;width:700px;height:428px;border-top:2px solid #3a1d08;font-size:11px;line-height:1.25}",
      "#d6 .rp{position:absolute;left:47px;top:688px;width:700px;height:428px;border-top:2px solid #3a1d08;font-size:10px;line-height:1.22;overflow:hidden}",
    )
    .replace(
      "#d6 .lg{margin:0;padding:0;list-style:none;font-size:9.5px;line-height:1.24}",
      "#d6 .lg{margin:0;padding:0;list-style:none;font-size:9px;line-height:1.18}",
    );

  const hlLine = view.highlight
    ? `${view.highlight.name} ${view.highlight.role.toLowerCase()}${view.highlight.since ? " since " + view.highlight.since : ""}`
    : "";
  const spanYears = [span, years ? `${years} years` : ""].filter(Boolean).join(" · ");

  head = head
    .replace(/data-name="[^"]*"/, `data-name="${escapeHtml(h1Label)} = Amber"`)
    .replace(/data-formula="[^"]*"/, `data-formula="amber × fossil inclusions × the record that cannot be edited"`)
    .replace(/<h1>[\s\S]*?<\/h1>/, `<h1>${escapeHtml(h1Label.toUpperCase())}</h1>`)
    .replace(
      /<div class="sub">[\s\S]*?<\/div>/,
      `<div class="sub"><i>${escapeHtml(h1Label)}</i>: fossil resin that keeps what happened, exactly as it happened.</div>`,
    )
    .replace(
      /<div class="id">[\s\S]*?<\/div>/,
      `<div class="id"><b>${escapeHtml(view.name || "Candidate")}</b><br>${escapeHtml(trunc(view.role || "Engineer", 48))}<br>${escapeHtml([view.contact.email, view.contact.web].filter(Boolean).join(" · "))}${hlLine ? `<br>${escapeHtml(trunc(hlLine, 44))}` : ""}${spanYears ? `<br>${escapeHtml(spanYears)}` : ""}</div>`,
    );

  const stackMatrixHtml = [
    view.stack.primary ? `<b>Primary</b> ${escapeHtml(view.stack.primary)}` : "",
    ...view.stack.groups.slice(0, 3).map((g) => `<b>${escapeHtml(g.label)}</b> ${escapeHtml(trunc(g.items.join(", "), 64))}`),
  ]
    .filter(Boolean)
    .join(" &middot; ");

  const currentDd = view.highlight
    ? `${escapeHtml(view.highlight.role)} of ${escapeHtml(view.highlight.name)}${view.highlight.since ? " since " + escapeHtml(view.highlight.since) : ""}${view.highlight.url ? " · " + escapeHtml(view.highlight.url) : ""}${view.highlight.install ? " · " + escapeHtml(view.highlight.install) : ""}`
    : `${escapeHtml(view.jobs[0]?.title || view.role || "Engineer")}${view.jobs[0]?.org ? " at " + escapeHtml(view.jobs[0].org) : ""}`;

  const incHtml = milestones
    .map(
      (m, idx) =>
        `<li><i>${idx + 1}</i><span><b>${escapeHtml(trunc(m.when, 16))}</b> &middot; ${escapeHtml(trunc([m.org || m.shortName, m.title, m.notes ? trunc(m.notes, 56) : ""].filter(Boolean).join(" · "), 102))}</span></li>`,
    )
    .join("\n");

  const rpHtml = `<div class="rp">
<div class="rh"><b>Gemmological report</b><span>REPORT NO. 2026-1128-${escapeHtml(initialsOf(view.name))} &middot; VERIFIED RECORD</span></div>
<dl class="L">
<dt>Item</dt><dd>One polished amber cabochon</dd>
<dt>Identification</dt><dd>Natural amber (succinite) &middot; Specimen: ${escapeHtml(h1Label)}</dd>
<dt>Weight</dt><dd>${escapeHtml(spanYears || `${view.jobs.length} roles`)} &middot; Origin: ${escapeHtml(baseCityOf(view))}</dd>
<dt>Treatment</dt><dd>None detected. Not heated, not pressed, not edited.</dd>
<dt>Submitted by</dt><dd><b>${escapeHtml(view.name || "Candidate")}</b>, ${escapeHtml(trunc(view.role || "Engineer", 48))} &middot; ${escapeHtml(formatLocationLine(view))}</dd>
<dt>Contact</dt><dd>${escapeHtml(trunc([view.contact.email, view.contact.web, ...view.contact.links.map((l) => l.label)].filter(Boolean).join(" · "), 74))}</dd>
<dt>Languages</dt><dd>${escapeHtml(formatLanguages(view))}</dd>
<dt>Current</dt><dd>${currentDd}</dd>
<dt>Summary</dt><dd>${escapeHtml(trunc(view.summary || "", 150))}</dd>
<dt>Matrix</dt><dd>${stackMatrixHtml}</dd>
</dl>
<div class="R"><div class="pl"><svg id="d6-plot" viewBox="50 50 600 480"></svg><dl>
<dt>Inclusions</dt><dd>8, in order of deposition (see plot). Older layers sit deeper.</dd>
<dt>Comments</dt><dd>&ldquo;Later layers do not alter earlier ones.&rdquo;</dd></dl></div>
<ol class="lg" style="padding:0">
${incHtml}
</ol></div>
</div>\n`;

  head = replaceRange(head, '<div class="rp">', "", rpHtml);

  const yrArr = milestones.map((m) => trunc(m.when, 14));
  const lbArr = milestones.map((m) => [
    trunc(`${m.shortName} · ${m.title}${m.notes ? " · " + m.notes : ""}`, 76),
  ]);

  let script = origScript;
  script = replaceRange(script, "const YR=[", "\n const LB=[", `const YR=${safeScriptJson(yrArr)};`);
  script = replaceRange(script, "const LB=[", "\n const TK=", `const LB=${safeScriptJson(lbArr)};`);
  // Harden SVG textPath escaping against < and >
  script = replaceExact(
    script,
    "t.replace(/&/g,'&amp;')",
    "t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')",
  );

  return `${head}<script>${script}${tail}`;
}

function adaptD7(rawHtml: string, view: CVView): string {
  const { head, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years, startYear, endYear } = getDerivedSpan(view);
  const milestones = collectMilestones(view, 7);
  const sixTowns = milestones.slice(0, 6);
  const capital = milestones[6]!;

  const jbData = sixTowns.map((m) => ({
    when: m.when,
    org: m.org || m.shortName,
    place: "",
    title: m.title,
    notes: m.notes ? [trunc(m.notes, 90)] : [],
  }));
  const tnArr = milestones.map((m) => trunc(m.shortName, 18));
  const townYears = milestones.map((m) => trunc(m.when, 14));

  const capTitle = view.highlight?.name || capital.shortName;
  const capRole = view.highlight?.role || capital.title;
  const capSince = view.highlight?.since || capital.when;
  const capWhat = view.highlight?.what || capital.notes || view.summary || "";
  const capLic = view.highlight?.license || "";
  const capFeats = view.highlight?.features?.length
    ? view.highlight.features
    : formatStackItems(view).slice(0, 6);
  const capDuties = view.highlight?.duties ?? [];

  const blSource = [
    ...capFeats,
    ...capDuties,
    ...formatStackItems(view),
    "Merge Gate",
    "Replay Hall",
    "Audit Tower",
    "Test Guild",
    "Docs Library",
    "Release Guild",
    "Core Foundry",
    "Build Yard",
    "Watchtower",
    "Observatory",
  ];
  const blArr = blSource.slice(0, 10).map((s) => trunc(s, 18));

  const iconKeys = ["py", "pg", "ch", "rd", "qd", "k8", "tf"];
  const stackItems = formatStackItems(view);
  const rbItems = (stackItems.length ? stackItems : ["Core"]).slice(0, 7).map((item, i) => [
    iconKeys[i % iconKeys.length]!,
    i === 0 && view.stack.primary ? `${trunc(item, 14)} (primary)` : trunc(item, 16),
  ]);

  const artLabels = [
    view.proof[0] ? trunc(`${view.proof[0].doc} ${view.proof[0].section || ""}`.trim(), 18) : "Verified Spec",
    trunc(capFeats[0] || "Audit Seal", 18),
    trunc(capFeats[1] || "Static Lens", 18),
    trunc(stackItems[0] || "Primary Key", 18),
    trunc(stackItems[1] || "Build Clock", 18),
    trunc(stackItems[2] || "Patch Cable", 18),
  ];
  const artKeys = ["a1", "a2", "a3", "a4", "a5", "a6"];
  const artifacts = artKeys.map((k, i) => [k, artLabels[i]!]);

  const armyItems = [
    ["wt", trunc(capFeats[0] || "Worktrees", 20), 8],
    ["sc", trunc(capFeats[1] || "Scheduler", 20), 1],
    ["mg", trunc(capFeats[2] || "Merge Gate", 20), 1],
    ["rj", trunc(capFeats[3] || "Replay Journal", 20), 1],
    ["hm", trunc(capFeats[4] || "Audit Chain", 20), 1],
    ["ev", trunc(capFeats[5] || "Envoy", 20), 1],
    ["sb", trunc(capFeats[6] || "Sandboxes", 20), "∞"],
  ];

  const advLog: { k: number; when: string; text: string }[] = sixTowns.map((m, idx) => ({
    k: idx,
    when: m.year,
    text: trunc(`${m.org || m.shortName}: ${m.title}${m.notes ? " — " + m.notes : ""}.`, 95),
  }));
  advLog.push({
    k: 6,
    when: trunc(capSince, 10),
    text: trunc(`${capTitle}: ${capRole}. ${capWhat}.`, 95),
  });
  if (view.proof[0]) {
    const p = view.proof[0];
    advLog.push({
      k: 6,
      when: String(endYear),
      text: trunc(`${p.doc}${p.section ? " " + p.section : ""}: ${p.count != null ? p.count + " items, " : ""}${p.extra || p.what}.`, 95),
    });
  }

  const stackGroupsDom = [
    ...(view.stack.primary ? [["Primary", view.stack.primary]] : []),
    ...view.stack.groups.slice(0, 4).map((g) => [g.label, g.items.join(", ")]),
  ];

  const marketLine = `${trunc(view.highlight?.install || view.contact.web || view.contact.email || capTitle, 28)} — open`;
  const rumourLine = trunc(
    view.summary || `Every run in ${capTitle} can be replayed deterministically.`,
    52,
  );
  const spoils1 = `${years} years · ${view.jobs.length} roles${capFeats.length ? ` · ${capFeats.length} skills` : ""}`;
  const spoils2 = view.proof[0]?.count
    ? `${view.proof[0].count} merged PRs · Reward: 1 interview`
    : "Verified record · Reward: 1 interview";

  const metaLine = [
    view.highlight ? `${view.highlight.name} ${view.highlight.role.toLowerCase()}${view.highlight.since ? " since " + view.highlight.since : ""}` : "",
    span,
    years ? `${years} years` : "",
    formatLocationLine(view),
  ]
    .filter(Boolean)
    .join(" · ");

  const contactMetaLine = [
    view.contact.email,
    view.contact.web,
    ...view.contact.links.map((l) => l.label),
    view.highlight?.url,
    view.highlight?.install,
    formatLanguages(view),
  ]
    .filter(Boolean)
    .join(" · ");

  let script = origScript;
  script = replaceExact(
    script,
    "const TN=['__D7_TN__'];",
    `const TN=${safeScriptJson(tnArr)};`,
  );
  script = replaceExact(
    script,
    "const JB=['__D7_JB__'];",
    `const JB=${safeScriptJson(jbData)};`,
  );
  script = replaceExact(
    script,
    "return `${__D7_START__+Math.floor(M/12)} · MONTH ${Math.floor(M%12)+1} · WEEK ${Math.floor(dm/7)+1} · DAY ${dm%7+1}`",
    `return \`\${${startYear}+Math.floor(M/12)} · MONTH \${Math.floor(M%12)+1} · WEEK \${Math.floor(dm/7)+1} · DAY \${dm%7+1}\``,
  );
  script = replaceExact(
    script,
    "TX('__D7_INIT__',x-3,y-41.5-b+Math.sin(n/5)*.8,'bold 7px Vollkorn','#f3d58a','center');",
    `TX(${safeScriptJson(initialsOf(view.name))},x-3,y-41.5-b+Math.sin(n/5)*.8,'bold 7px Vollkorn','#f3d58a','center');`,
  );
  script = replaceExact(
    script,
    "if (k===6){return __D7_CAP__;}",
    `if (k===6){return {h: ${safeScriptJson(`${capTitle}, capital · ${capSince}`)},s: ${safeScriptJson([capRole, capWhat, capLic].filter(Boolean).join(" · "))},t: '',l: ${safeScriptJson(capFeats.map((f) => "+" + f).join("  "))}}}`,
  );
  script = replaceExact(
    script,
    "TX(__D7_TY__[k],q[0],q[1]+26,'10px Vollkorn','#f3d58a','center','#3a2610')",
    `TX(${safeScriptJson(townYears)}[k],q[0],q[1]+26,'10px Vollkorn','#f3d58a','center','#3a2610')`,
  );
  script = replaceExact(
    script,
    "const BL=['__D7_BL__'];",
    `const BL=${safeScriptJson(blArr)};`,
  );
  script = replaceExact(
    script,
    "TX('__D7_CAP_HD__',280,28,'15px MedievalSharp','#f3d58a','center');",
    `TX(${safeScriptJson(`${trunc(capTitle, 16).toUpperCase()} · CAPITAL · ${trunc(capSince, 12)}`)},280,28,'15px MedievalSharp','#f3d58a','center');`,
  );
  script = replaceExact(
    script,
    "__D7_TAVERN__",
    `TX(${safeScriptJson(marketLine)},298,392,'bold 13px Vollkorn','#2c1d0b');hd('Tavern',298,416);g.font='12.5px Vollkorn';let y=438;for (const l of wrap('Hero for hire: '+CV.name+', '+CV.role+'. Cost: 1 interview.',244)){TX(l,298,y,'12.5px Vollkorn','#2c1d0b');y+=15}`,
  );
  script = replaceExact(
    script,
    "const ru='__D7_RU__'",
    `const ru=${safeScriptJson(rumourLine)}`,
  );
  script = replaceExact(
    script,
    "for (const l of __D7_SPOILS__)",
    `for (const l of ${safeScriptJson([spoils1, spoils2])})`,
  );

  // Replace entire buildDom() with XSS-safe esc() & user-derived data
  const newBuildDom = `function buildDom(){
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const rb=root.querySelector('.rb');
rb.innerHTML=${safeScriptJson(rbItems)}.map(r=>'<i>'+svg(r[0],13)+esc(r[1])+'</i>').join('')+'<span class="cal"></span>';dom.cal=rb.querySelector('.cal');
root.querySelector('.hp').innerHTML='<div class="av"><svg width="72" height="72" viewBox="0 0 72 72"><path d="M6 72c2-16 14-20 30-20s28 4 30 20z" fill="#3d5a6c"/><rect x="30" y="40" width="12" height="14" fill="#d9b48a"/><ellipse cx="36" cy="30" rx="12" ry="14" fill="#e7c49c"/><path d="M23 29c-2-14 8-19 15-18s13 6 11 18c-2-5-4-8-8-9-6 2-14 1-18 9z" fill="#2b1d14"/><circle cx="31" cy="31" r="1.4" fill="#2b1d14"/><circle cx="41" cy="31" r="1.4" fill="#2b1d14"/><path d="M32 38q4 3 8 0" stroke="#8a5a3a" fill="none" stroke-width="1.2"/></svg><div><div class="nm">'+esc(CV.name)+'</div><div class="lv">Level '+esc(${years})+'</div></div></div>'+
'<div class="cn"><b><span>'+esc(CV.jobs.length)+'</span>Roles</b><b><span>'+esc(${years})+'</span>Years</b><b><span>'+esc(CV.proof.prs||CV.stack.backend.length)+'</span>Proof</b><b><span>'+esc(CV.languages.length||1)+'</span>Languages</b></div>'+
'<h4>Army</h4>'+${safeScriptJson(armyItems)}.map(a=>'<div class="ar">'+svg(a[0],20)+'<span>'+esc(a[1])+'</span><em>'+esc(a[2])+'</em></div>').join('')+
'<h4 style="margin-top:8px">Artifacts</h4><div class="af">'+${safeScriptJson(artifacts)}.map(a=>'<span>'+svg(a[0],20)+esc(a[1])+'</span>').join('')+'</div>';
const rows=JB.map((j,k)=>'<div data-k="'+k+'"><b>'+esc(TN[k])+'</b><span>'+esc(j.when)+'</span><span><b>'+esc(j.title)+'</b>'+(j.org?' · '+esc(j.org):'')+(j.notes&&j.notes.length?' · '+j.notes.map(n=>'+'+esc(n)).join(' '):'')+'</span></div>').join('');
const logHtml=${safeScriptJson(advLog)}.map(l=>'<p data-k="'+l.k+'"><b>'+esc(l.when)+'</b>'+esc(l.text)+'</p>').join('');
const mnHtml=${safeScriptJson(stackGroupsDom)}.map(g=>'<p><b>'+esc(g[0])+':</b> '+esc(g[1])+'</p>').join('');
root.querySelector('.bp').innerHTML='<div class="pr fr"><div class="nm" style="font-size:25px">'+esc(CV.name)+'</div><div class="r">'+esc(CV.role)+'</div><p>'+esc(CV.summary)+'</p><p>'+esc(${safeScriptJson(metaLine)})+'</p><p>'+esc(${safeScriptJson(contactMetaLine)})+'</p></div>'+
'<div class="et fr"><button>END TURN</button><div class="tw"></div><div style="margin-top:3px;font-style:italic;color:#6b4a14">Every run in this realm can be replayed.</div></div>'+
'<div class="kg fr"><h4>Kingdom overview — towns · founded · daily income</h4><div class="h"><span>Town</span><span>Years</span><span>Daily income</span></div>'+rows+'<div data-k="6"><b>'+esc(${safeScriptJson(`${capTitle} · capital`)})+'</b><span>'+esc(${safeScriptJson(capSince)})+'</span><span><b>'+esc(${safeScriptJson(capRole)})+'</b> · '+esc(${safeScriptJson(trunc(capWhat, 90))})+'</span></div></div>'+
'<div class="lg fr"><h4>Adventure log</h4>'+logHtml+'</div>'+
'<div class="mn fr"><h4>Mines &amp; guilds</h4>'+mnHtml+'</div>';
dom.rows=root.querySelectorAll('.kg [data-k],.lg [data-k]');dom.tw=root.querySelector('.tw');dom.snd=root.querySelector('.snd');dom.last='';
root.querySelector('.et button').onclick=()=>H.input({t: 'pd',k: 'end',x: 0,y: 0});dom.snd.onclick=()=>{if (!H.bus.on) document.getElementById('snd').click()};
}\n`;

  script = replaceRange(script, "function buildDom(){", "function sync(){", newBuildDom);

  return `${head}<script>${script}${tail}`;
}

function adaptD8(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years } = getDerivedSpan(view);
  const nameUpper = (view.name || "Candidate").toUpperCase();
  const baseCity = baseCityOf(view);
  const bannerWord = trunc((view.highlight?.name || surname(view.name) || "SHOWCASE").toUpperCase(), 11);
  const gvFontSize = Math.min(126, Math.max(74, Math.floor(740 / Math.max(6, bannerWord.length * 0.82))));

  // Build balanced <div class="tn">...</div> cleanly (NO fragile lazy regexes on nested divs!)
  const lineupHtml = [...view.jobs]
    .reverse()
    .slice(0, 6)
    .map(
      (j) =>
        `<div class="i">${escapeHtml(trunc(j.title, 44))} <small>&mdash; ${escapeHtml(trunc([j.org, j.place, j.when].filter(Boolean).join(" · "), 48))}${j.notes?.length ? ": " + escapeHtml(trunc(j.notes.join(", "), 68)) : ""}</small></div>`,
    )
    .join("");
  const hlLine = view.highlight
    ? `<div class="hy i" style="font-size:14px">${escapeHtml(trunc(view.highlight.role, 26).toUpperCase())} <small style="font-size:12px">&mdash; ${escapeHtml(view.highlight.name)} ${escapeHtml(view.highlight.since)}</small></div>`
    : "";

  const livePaHead = view.proof[0]
    ? `LIVE PA: ${trunc(view.proof[0].doc, 22).toUpperCase()}`
    : `LIVE PA: ${trunc(view.stack.primary || "CORE STACK", 22).toUpperCase()}`;
  const livePaBody = view.proof[0]
    ? [
        [view.proof[0].doc, view.proof[0].section].filter(Boolean).join(" "),
        view.proof[0].what,
        view.proof[0].count != null ? `${view.proof[0].count} merged PRs` : "",
        view.proof[0].extra,
      ]
        .filter(Boolean)
        .join(" · ")
    : trunc(view.summary || formatStackFlat(view), 120);

  const room1Head = view.highlight
    ? `ROOM 1 &mdash; ${escapeHtml(trunc(view.highlight.name, 16).toUpperCase())}`
    : `ROOM 1 &mdash; ${escapeHtml(trunc(view.jobs[0]?.org || "FEATURED", 16).toUpperCase())}`;
  const room1Body = view.highlight
    ? `<b>Features:</b> ${escapeHtml(trunc(view.highlight.features.join(" · "), 140))}${view.highlight.duties.length ? `. <b>Duties:</b> ${escapeHtml(trunc(view.highlight.duties.join(" · "), 100))}` : ""}`
    : escapeHtml(trunc((view.jobs[0]?.notes ?? []).join(" · ") || view.summary || view.role, 180));

  const g0 = view.stack.groups[0];
  const g1 = view.stack.groups[1];
  const g2 = view.stack.groups[2];
  const room2Head = g2 ? `ROOM 2 &mdash; ${escapeHtml(trunc(g2.label, 18).toUpperCase())}` : `ROOM 2 &mdash; ${escapeHtml(trunc(view.stack.primary || "CORE", 18).toUpperCase())}`;
  const room2Body = g2 ? g2.items.join(" · ") : [view.stack.primary, view.role].filter(Boolean).join(" · ");
  const room3Head = g0 ? `ROOM 3 &mdash; ${escapeHtml(trunc(g0.label, 18).toUpperCase())}` : "ROOM 3 &mdash; STACK";
  const room3Body = g0 ? g0.items.join(" · ") : formatStackFlat(view) || view.role;
  const room4Head = g1 ? `${escapeHtml(trunc(g1.label, 18).toUpperCase())} ROOM` : "SYSTEMS ROOM";
  const room4Body = g1 ? g1.items.join(" · ") : trunc(view.summary || formatLocationLine(view), 80);

  const coachesLine = view.hybrid?.length
    ? `coaches from ${view.hybrid.join(" / ")}`
    : `base: ${view.base || "Remote"}`;

  const tnHtml = `<div class="tn">
  <div class="A pres">${escapeHtml(trunc(nameUpper, 26))} presents</div>
  <div class="A gv k">${escapeHtml(bannerWord)}</div>
  <div class="A bs">${escapeHtml(trunc(view.role || "all-night engineering session", 46))} &middot; ${escapeHtml(span || "LIVE")} &rarr; till late</div>
  <div class="col" style="left:36px;top:306px;width:412px">
   <div class="hd hp">LINE-UP <span style="font:400 13px 'Special Elite'">(in order of appearance)</span></div>
   <div class="li">
    <div class="sec" data-s="1">${lineupHtml}${hlLine}</div>
   </div>
   <div class="sec" data-s="2" style="margin-top:12px"><div class="hd hp" style="font-size:20px">${escapeHtml(livePaHead)}</div><div class="li"><div style="text-indent:0;padding:0;font-weight:400;font-size:12.2px">${escapeHtml(trunc(livePaBody, 140))}</div></div></div>
  </div>
  <div class="col" style="left:36px;top:748px;width:236px"><div class="sec rm" data-s="0"><div class="hd hp">${room1Head}</div><div>${room1Body}</div></div></div>
  <div class="col" style="left:290px;top:748px;width:230px">
   <div class="sec rm" data-s="3"><div class="hd hp">${room2Head}</div><div>${escapeHtml(trunc(room2Body, 95))}</div></div>
   <div class="sec rm" data-s="4"><div class="hd hp">${room3Head}</div><div>${escapeHtml(trunc(room3Body, 95))}</div></div></div>
  <div class="col" style="left:540px;top:748px;width:224px">
   <div class="sec rm" data-s="5"><div class="hd hp">${room4Head}</div><div>${escapeHtml(trunc(room4Body, 95))}</div></div>
   <div class="sec rm" data-s="6"><div class="hd hp">CHILL-OUT</div><div>${escapeHtml(trunc(formatLanguages(view), 75))}</div></div></div>
  <svg class="A" style="left:36px;top:898px" width="410" height="107" viewBox="0 0 410 125" preserveAspectRatio="xMinYMin meet" fill="none" stroke="#0a0a0a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" filter="url(#d8w)">
   <path d="M12 74C40 56 60 66 90 48 118 30 140 52 170 40 200 28 220 48 250 42 285 36 300 52 330 46"/>
   <path d="M30 68l-4 7M62 58l-5 8M100 42l-4 8M140 48l-5 7M182 38l-4 8M226 44l-4 7M272 40l-3 8" stroke-width="1.6"/>
   <path d="M286 104l12-12M298 104l-12-12" stroke-width="5"/><circle cx="292" cy="98" r="14" stroke-width="2"/>
   <path d="M60 122C100 118 170 112 262 104M150 124C190 122 230 116 266 108" stroke-dasharray="6 6" stroke-width="2.2"/>
   <path d="M262 98l8 6-9 4" stroke-width="2"/>
   <text x="8" y="94" font-family="Permanent Marker" font-size="13" fill="#0a0a0a" stroke="none">north ridge</text>
   <text x="330" y="118" font-family="Permanent Marker" font-size="12" fill="#0a0a0a" stroke="none">the bay</text>
   <text x="236" y="76" font-family="Permanent Marker" font-size="15" fill="#0a0a0a" stroke="none" transform="rotate(-3 236 76)">venue: ${escapeHtml(trunc(baseCity, 14).toUpperCase())}</text>
   <text x="4" y="16" font-family="Reenie Beanie" font-size="21" fill="#0a0a0a" stroke="none">${escapeHtml(trunc(coachesLine, 42))}</text></svg>
  <div class="A info"><div class="hd">INFO LINE</div><div>${escapeHtml(view.contact.email || "")}<br>${escapeHtml(view.contact.web || "")}</div><div class="sp" style="margin-top:6px">No ATS parsers after 2 a.m.</div></div>
 </div>\n `;

  const stampText = trunc(view.jobs[0]?.when || span || "VERIFIED", 20).toUpperCase();
  const slipHl = view.highlight
    ? `<em>${escapeHtml(view.highlight.name)} ${escapeHtml(view.highlight.role.toLowerCase())}${view.highlight.since ? " since " + escapeHtml(view.highlight.since) : ""}</em> &middot; `
    : "";
  const slipHtml = `<div class="A slip"><h2>${escapeHtml(trunc(nameUpper, 26))}</h2><b>${escapeHtml(trunc(view.role || "Engineer", 54))}</b><br>${escapeHtml(trunc(view.summary || "", 150))}<br>${slipHl}${escapeHtml([span, years ? `${years} years` : ""].filter(Boolean).join(", "))}<br>${escapeHtml([view.contact.email, view.contact.web].filter(Boolean).join(" · "))}<br>${escapeHtml(formatLocationLine(view))}</div>\n`;

  let head = origHead.replace(
    "#d8 .gv{left:22px;top:48px;font:400 150px/150px Anton,sans-serif;letter-spacing:.005em;white-space:nowrap;transform:rotate(-4deg);transform-origin:0 60%}",
    `#d8 .gv{left:22px;top:56px;font:900 ${gvFontSize}px/${gvFontSize}px Anton,Impact,sans-serif;letter-spacing:.005em;white-space:nowrap;transform:rotate(-4deg);transform-origin:0 60%}`,
  );
  head = replaceExact(head, '<div class="A gv p">GOVERNANCE</div>', `<div class="A gv p">${escapeHtml(bannerWord)}</div>`);
  head = replaceRange(head, '<div class="tn">', '<div class="fls">', tnHtml);
  head = replaceRange(
    head,
    '<div class="fls">',
    "\n</div>\n<canvas class=\"gr\"",
    `<div class="fls"><div class="A stamp">${escapeHtml(stampText)}</div></div>`,
  );
  head = replaceRange(head, '<div class="A slip">', '<div class="A stk">', slipHtml);

  const subPads = [
    "ROOM 1",
    trunc(baseCity, 8).toUpperCase(),
    trunc(view.proof[0]?.doc.split(/\s+/)[0] || view.stack.primary || "LIVE", 8).toUpperCase(),
    "ROOM 2",
    "ROOM 3",
    trunc(g1?.label.split(/\s+/)[0] || "STACK", 8).toUpperCase(),
    "CHILL",
    extractYear(span, "LIVE"),
    "CLAP",
  ];

  let script = origScript;
  script = replaceExact(
    script,
    "SUB=['__D8_SUB__'];",
    `SUB=${safeScriptJson(subPads)};`,
  );
  script = replaceExact(
    script,
    "<u>${SUB[i]}</u>",
    "<u>${String(SUB[i]).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</u>",
  );

  return `${head}<script>${script}${tail}`;
}

function adaptD9(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years, startYear, endYear } = getDerivedSpan(view);
  const milestones = collectMilestones(view, 8);

  // CSS fix: tighten .nb font & line-height so article.nb never clips vertically (+73px -> 0px)
  let head = origHead
    .replace(
      "#d9 .nb{position:absolute;left:16px;top:682px;width:762px;height:418px;overflow:hidden;background-color:#fbfbf6;background-image:linear-gradient(#cfe0e8 1px,transparent 1px),linear-gradient(90deg,#cfe0e8 1px,transparent 1px);background-size:18.9px 18.9px;background-position:6px 4px;box-shadow:0 6px 18px rgba(0,0,0,.55),inset 0 0 0 1px #b9c9cf;color:#1d3a8a;font:400 14px/18.9px 'Patrick Hand',cursive}",
      "#d9 .nb{position:absolute;left:16px;top:682px;width:762px;height:418px;overflow:hidden;background-color:#fbfbf6;background-image:linear-gradient(#cfe0e8 1px,transparent 1px),linear-gradient(90deg,#cfe0e8 1px,transparent 1px);background-size:18.9px 18.9px;background-position:6px 4px;box-shadow:0 6px 18px rgba(0,0,0,.55),inset 0 0 0 1px #b9c9cf;color:#1d3a8a;font:400 11.5px/14.4px 'Patrick Hand',cursive}",
    )
    .replace(
      "#d9 .nb h4{font:700 10.5px/18.9px 'Courier Prime',monospace;letter-spacing:.14em;text-transform:uppercase;color:#222}",
      "#d9 .nb h4{font:700 9.5px/14px 'Courier Prime',monospace;letter-spacing:.12em;text-transform:uppercase;color:#222;margin-top:2px}",
    )
    .replace(
      "#d9 .nb p i{font-style:normal;font-family:'Courier Prime',monospace;font-size:11px;color:#222;font-weight:700}",
      "#d9 .nb p i{font-style:normal;font-family:'Courier Prime',monospace;font-size:9.5px;color:#222;font-weight:700}",
    )
    .replace(
      "#d9 .nb .slip{position:relative;margin:3px 0 4px -4px;padding:5px 8px 5px;background:#fffef9;border:1px solid #d8d3be;box-shadow:1px 2px 4px rgba(0,0,0,.2);transform:rotate(-.5deg);font:400 10px/12.6px 'Courier Prime',monospace;color:#161616}",
      "#d9 .nb .slip{position:relative;margin:3px 0 4px -4px;padding:4px 7px;background:#fffef9;border:1px solid #d8d3be;box-shadow:1px 2px 4px rgba(0,0,0,.2);transform:rotate(-.5deg);font:400 8.8px/11.2px 'Courier Prime',monospace;color:#161616}",
    );

  head = head
    .replace(
      /<div class="ttl">[\s\S]*?<\/div>/,
      `<div class="ttl">Physarum polycephalum &times; ${escapeHtml(trunc(surname(view.name), 20))}${span ? `, ${escapeHtml(span)}` : ""}</div>`,
    )
    .replace(
      /<div class="idl">[\s\S]*?<\/div>/,
      `<div class="idl"><b>${escapeHtml(view.name || "Candidate")}</b> &middot; ${escapeHtml(trunc(view.role || "Engineer", 48))} &middot; ${escapeHtml([view.contact.email, view.contact.web].filter(Boolean).join(" · "))}</div>`,
    )
    .replace(
      /<text class="yr" x="397" y="652" opacity="0">[\s\S]*?<\/text>/,
      `<text class="yr" x="397" y="652" opacity="0">${escapeHtml(String(startYear))}</text>`,
    )
    .replace(
      /<text class="cap" x="397" y="596" opacity="0">[\s\S]*?<\/text>/,
      `<text class="cap" x="397" y="596" opacity="0"><tspan x="397">The slime mould found the shortest</tspan><tspan x="397" dy="14">path through ${escapeHtml(years ? `${years} years.` : "the career.")}</tspan></text>`,
    );

  const siteLetters = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const logRowsHtml = milestones
    .map(
      (m, i) =>
        `      <p><i>${escapeHtml(trunc(m.when, 12))}</i> flake at ${siteLetters[i]}. ${escapeHtml(trunc(`${m.shortName}: ${m.title}${m.notes ? " — " + m.notes : ""}`, 74))}.</p>`,
    )
    .join("\n");

  const slipRowsHtml = [...milestones]
    .reverse()
    .map(
      (m) =>
        `        <div><b>${escapeHtml(trunc(m.when, 12))}</b><span>${escapeHtml(trunc(`${m.shortName} · ${m.title}`, 54))}</span></div>`,
    )
    .join("\n");

  const hlSentence = view.highlight
    ? ` ${view.highlight.name} ${view.highlight.role.toLowerCase()}${view.highlight.since ? " since " + view.highlight.since : ""}.`
    : "";

  const nbHtml = `<article class="nb">
    <div class="c c1">
      <h4>Methods</h4>
      <p>Medium: 1.5% agar. Food: oat flakes at 8 sites in chronological order. Same seed, same dish, same network.</p>
      <h4>Log</h4>
${logRowsHtml}
    </div>
    <div class="c c2">
      <h4>Results</h4>
      <p>Exploratory tubes that carried nothing were retracted. Remaining network:</p>
      <div class="slip">
${slipRowsHtml}
      </div>
      <h4>t = 0</h4>
      <p>${escapeHtml(view.name || "Candidate")}, ${escapeHtml(trunc(view.role || "Engineer", 48))}.${span ? ` ${escapeHtml(span)}.` : ""}${escapeHtml(hlSentence)} ${escapeHtml(trunc(view.summary || "", 125))}</p>
      <p>${view.contact.email ? `<i>${escapeHtml(view.contact.email)}</i>` : ""}${view.contact.web ? ` &middot; <i>${escapeHtml(view.contact.web)}</i>` : ""} &middot; ${escapeHtml(formatLocationLine(view))} &middot; ${escapeHtml(formatLanguages(view))}</p>
      <div class="ref">Tero A. et al., Science 327 (2010). Jones J., Artificial Life 16 (2010).</div>
      <div class="sil">The organism is silent.</div>
    </div>
  </article>\n`;

  head = replaceRange(head, '<article class="nb">', "", nbHtml);

  // Geometric coordinates preserved from original d9 Petri dish; labels strictly from user's milestones
  const geo: [number, number, number, number, number, string, number, number, number?][] = [
    [-0.62, -0.48, 90, 10, 232, "start", 99, 243],
    [-0.28, -0.72, 450, 14, 108, "start", 150, 104],
    [0.3, 0.18, 800, 698, 405, "start", 696, 416],
    [-0.05, -0.22, 1150, 14, 168, "start", 156, 182],
    [0.55, 0.36, 1600, 782, 590, "end", 648, 598],
    [0.68, -0.08, 1950, 698, 322, "start", 696, 346],
    [0.2, 0.64, 2080, 14, 634, "start", 152, 636, 1],
    [0.62, 0.55, 2200, 782, 634, "end", 690, 636],
  ];
  const sitesData = milestones.map((m, i) => {
    const g = geo[i]!;
    const labelLines = [
      trunc(`${m.year} · ${m.shortName}`, 22),
      trunc(m.title, 22),
      ...(m.notes ? [trunc(m.notes, 22)] : []),
    ];
    const row: unknown[] = [siteLetters[i], m.year, g[0], g[1], g[2], labelLines, g[3], g[4], g[5], g[6], g[7]];
    if (g[8]) row.push(1);
    return row;
  });

  const yrSteps = [200, 450, 800, 1150, 1600, 1950];
  const yrData = yrSteps.map((st, idx) => {
    const y = Math.round(startYear + ((endYear - startYear) * idx) / (yrSteps.length - 1));
    return [st, y];
  });

  let script = origScript;
  script = replaceRange(script, "const SITES=[", "\n  const YR=[", `const SITES=${safeScriptJson(sitesData)};`);
  script = replaceRange(script, "const YR=[", "\n  const EDGES=[", `const YR=${safeScriptJson(yrData)};`);
  script = replaceExact(
    script,
    "l.replace(/&/g,'&amp;')",
    "l.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')",
  );

  return `${head}<script>${script}${tail}`;
}

function adaptD12(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years } = getDerivedSpan(view);
  const nameUpper = (view.name || "Candidate").toUpperCase();
  const milestones = collectMilestones(view, 8);

  // CSS fix: tighten .sh table slightly so clipY (+11px -> 0px) is completely gone
  let head = origHead
    .replace(
      "#d12 .sh{position:absolute;left:6px;top:24px;width:238px;height:536px;background:var(--pap);padding:4px 4px;box-sizing:border-box;font-size:10.5px;line-height:11.2px;letter-spacing:-.3px;overflow:hidden}",
      "#d12 .sh{position:absolute;left:6px;top:24px;width:238px;height:536px;background:var(--pap);padding:4px;box-sizing:border-box;font-size:9.4px;line-height:10.4px;letter-spacing:-.2px;overflow:hidden}",
    )
    .replace(
      "#d12 .hd b{display:block;font:500 25px/27px Oswald,sans-serif;letter-spacing:1.5px}",
      "#d12 .hd b{display:block;font:500 23px/25px Oswald,sans-serif;letter-spacing:1.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    )
    .replace(
      "#d12 .hd i{display:block;font:700 10.5px/13px 'Courier Prime';font-style:normal}",
      "#d12 .hd i{display:block;font:700 10px/12.5px 'Courier Prime';font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    );

  const hdHtml = `<div class="hd"><b>${escapeHtml(nameUpper)}</b><i>${escapeHtml(view.role || "Engineer")}</i><u>${escapeHtml([view.contact.email, view.contact.web].filter(Boolean).join(" · "))}</u></div>\n`;

  const tableRows: string[] = [];
  let frameNo = 1;
  for (const m of milestones.slice(0, 7)) {
    const fLabel = frameNo <= 3 ? `${frameNo}–${frameNo + 1}` : String(frameNo);
    frameNo += frameNo <= 3 ? 2 : 1;
    tableRows.push(
      `<tr class="r"><td class="y">${escapeHtml(trunc(m.when, 10))}</td><td>${fLabel}</td><td>${escapeHtml(trunc(m.title, 40))}</td></tr><tr><td colspan="3">${escapeHtml(trunc([m.org || m.shortName, m.notes].filter(Boolean).join(" · "), 76))}</td></tr>`,
    );
  }
  tableRows.push(
    `<tr class="r"><td class="y">now</td><td>12</td><td>${escapeHtml(trunc(view.base || "Remote", 30))}</td></tr><tr><td colspan="3">${escapeHtml(trunc([view.hybrid?.length ? "hybrid " + view.hybrid.join(", ") : "", formatLanguages(view)].filter(Boolean).join(" · "), 76))}</td></tr>`,
  );

  const cbHtml = `<div class="cb"><i class="cp"></i><div class="sh"><h4>EXPOSURE LOG${span ? ` &middot; ${escapeHtml(span)}` : ""}</h4>
<table><colgroup><col style="width:48px"><col style="width:32px"><col></colgroup>
<tr><th>YEAR</th><th>FRAME</th><th>ROLE</th></tr><tr><th colspan="3">NOTES</th></tr>
${tableRows.join("\n")}
</table></div></div>\n`;

  const hlLine = view.highlight
    ? `<b>${escapeHtml(view.highlight.name.toUpperCase())} ${escapeHtml(view.highlight.role.toUpperCase())}${view.highlight.since ? " SINCE " + escapeHtml(view.highlight.since.toUpperCase()) : ""}</b>${view.highlight.url ? " &middot; " + escapeHtml(view.highlight.url) : ""}${view.highlight.install ? " &middot; " + escapeHtml(view.highlight.install) : ""}`
    : `<b>${escapeHtml((view.role || "ENGINEER").toUpperCase())}</b> &middot; ${escapeHtml(view.contact.email || "")}`;

  const fcHtml = `<div class="fc"><p><b>${escapeHtml(trunc(view.summary || view.role || "", 155))}</b></p><p>${hlLine}</p><p>${escapeHtml([span, years ? `${years} years` : "", view.base || "Remote", formatLanguages(view)].filter(Boolean).join(" · "))}</p></div>\n`;

  const fc2Second = view.highlight
    ? `<b>${escapeHtml(view.highlight.name.toUpperCase())}</b> ${escapeHtml(trunc(view.highlight.features.join(" · ") || view.highlight.what, 165))}`
    : `<b>EXPERIENCE</b> ${escapeHtml(trunc(view.jobs.map((j) => [j.org || j.place, j.title].filter(Boolean).join(" — ")).join(" · "), 165))}`;
  const fc2Html = `<div class="fc2"><p><b>STACK</b> ${escapeHtml(trunc(formatStackFlat(view), 185))}</p><p>${fc2Second}</p></div>\n`;

  head = replaceRange(head, '<div class="hd">', '<div class="cb">', hdHtml);
  head = replaceRange(head, '<div class="cb">', '<div class="tl"', cbHtml);
  head = replaceRange(head, '<div class="fc">', '<div class="fc2">', fcHtml);
  head = replaceRange(head, '<div class="fc2">', '<div class="ph">', fc2Html);

  // Canvas frame 11 (proof or highlight card) + 12 contact-sheet captions strictly from user's CV
  const p0 = view.proof[0];
  const f10Head = trunc(p0 ? p0.doc : view.highlight?.name || view.role || "VERIFIED", 20).toUpperCase();
  const f10Big = trunc(p0?.section || (years ? `${years} YRS` : "CV"), 8);
  const f10Body = p0
    ? [trunc(p0.what, 26), trunc(p0.extra || (p0.count != null ? `${p0.count} PRs.` : ""), 26)].filter(Boolean)
    : [trunc(view.highlight?.what || view.summary || "", 26), trunc(view.stack.primary || "", 26)].filter(Boolean);

  const frame12Source = [
    ...milestones.map((m) => trunc(`${m.year.slice(-2)} · ${m.shortName} · ${m.title}`, 34).toUpperCase()),
    ...view.stack.groups.map((g) => trunc(`${g.label} · ${g.items.slice(0, 3).join(" / ")}`, 34).toUpperCase()),
    trunc(`${formatLocationLine(view)} · ${formatLanguages(view)}`, 34).toUpperCase(),
  ];
  while (frame12Source.length < 12) {
    frame12Source.push(trunc(`${nameUpper} · ${view.role || "ENGINEER"}`, 34));
  }
  const captions12 = frame12Source.slice(0, 12);

  let script = origScript;
  script = replaceExact(
    script,
    "__D12_F10__.forEach",
    `g.fillText(${safeScriptJson(f10Head)},-42,-39); g.font = 'bold 20px "Courier Prime"'; g.fillStyle = G(.08); g.fillText(${safeScriptJson(f10Big)},-42,-18); g.font = '5px "Courier Prime"'; g.fillStyle = G(.18); ${safeScriptJson(f10Body)}.forEach`,
  );
  script = replaceRange(
    script,
    "const T = [",
    "\n    for (let r = 0; r < 4; r++){",
    `const T = ${safeScriptJson(captions12)};`,
  );

  return `${head}<script>${script}${tail}`;
}

function adaptD14(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years, startYear } = getDerivedSpan(view);
  const nameUpper = (view.name || "Candidate").toUpperCase();
  const roleUpper = (view.role || "Engineer").toUpperCase();
  const baseCity = baseCityOf(view);
  const milestones = collectMilestones(view, 8);

  const cards: [string, string, string, string][] = milestones.map((m) => [
    trunc(m.shortName.split(/[\s,/]/)[0] || "ERA", 12).toUpperCase(),
    trunc(m.when, 14),
    trunc([m.org || m.shortName, m.title].filter(Boolean).join(" — "), 68),
    trunc(m.notes, 84),
  ]);

  const trHtml = cards
    .map(
      (c, i) =>
        `  <div><b>0${i + 1} &middot; ${escapeHtml(c[0])} &middot; ${escapeHtml(c[1])}</b><br>${escapeHtml(trunc(c[2], 62))}${c[3] ? ". " + escapeHtml(trunc(c[3], 56)) : ""}</div>`,
    )
    .join("\n");

  const mtParts = [
    view.highlight ? `${view.highlight.name} ${view.highlight.role.toLowerCase()}${view.highlight.since ? " since " + view.highlight.since : ""}` : "",
    span,
    years ? `${years} years` : "",
    view.base || "Remote",
  ].filter(Boolean);

  const spineTxt = trunc(`${nameUpper} — LIVE @ ${baseCity.toUpperCase()}${span ? " — " + span : ""}`, 44);

  const slHtml = `<div class="sl">
 <div class="nm">${escapeHtml(trunc(nameUpper, 28))}</div>
 <div class="rl">${escapeHtml(trunc(view.role || "Engineer", 60))}</div>
 <div class="mt">${escapeHtml(mtParts.join(" · "))}</div>
 <div class="spine">${escapeHtml(spineTxt)}</div>
 <svg class="tri" viewBox="0 0 96 84"><g fill="none" stroke="#fff" stroke-width="1.5"><path d="M48 3 93 81H3Z"/><path d="M48 24 76 72H20Z" stroke="#aaa"/><path d="M48 44 60 64H36Z" stroke="#777"/></g><path d="M48 52 54 62H42Z" fill="#fff"/></svg>
 <div class="sm">${escapeHtml(trunc(view.summary || "", 155))}</div>
 <div class="tr">
${trHtml}
 </div>
 <div class="ft">
  <div><b>STACK</b>${escapeHtml(trunc(formatStackFlat(view), 155))}</div>
  <div><b>LANGUAGES</b>${view.languages.map(([n, l]) => `${escapeHtml(n)} — ${escapeHtml(l)}`).join("<br>") || "English — fluent"}<br>${escapeHtml(formatLocationLine(view))}</div>
  <div><b>CONTACT</b>${escapeHtml(view.contact.email || "")}<br>${escapeHtml([view.contact.web, ...view.contact.links.map((l) => l.label)].filter(Boolean).join(" · "))}${view.highlight?.url ? `<br>${escapeHtml(view.highlight.url)}` : ""}${view.highlight?.install ? `<br>${escapeHtml(view.highlight.install)}` : ""}</div>
 </div>
</div>\n`;

  let head = origHead
    .replace(/data-name="Tape 0x0000"/, `data-name="Tape 0x${startYear}"`)
    .replace(/TAPE 0x0000/g, `TAPE 0x${startYear}`);
  head = replaceRange(head, '<div class="sl">', "", slHtml);

  const vhsMeta = trunc(mtParts.join(" · ").toUpperCase(), 54);
  const vhsContact = [view.contact.email, view.contact.web].filter(Boolean).join(" · ");
  const vhsBottom = [view.highlight?.url, view.highlight?.install].filter(Boolean).join(" · ") || formatLanguages(view);
  const foundLine = `FOUND IN A ${trunc(baseCity, 12).toUpperCase()}`;

  let script = origScript;
  script = replaceRange(script, "const CARDS=[", "\nconst clamp=", `const CARDS=${safeScriptJson(cards)};`);
  script = script.split("'__D14_NAME__'").join(safeScriptJson(trunc(nameUpper, 26)));
  script = script.split("'__D14_ROLE__'").join(safeScriptJson(trunc(roleUpper, 56)));
  script = script.split("'__D14_META__'").join(safeScriptJson(vhsMeta));
  script = script.split("'__D14_CONTACT__'").join(safeScriptJson(vhsContact));
  script = script.split("'__D14_BOTTOM__'").join(safeScriptJson(vhsBottom));
  script = replaceExact(script, "'__D14_FOUND__'", safeScriptJson(foundLine));

  return `${head}<script>${script}${tail}`;
}

function adaptD3(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years, startYear } = getDerivedSpan(view);
  const milestones = collectMilestones(view, 8);
  const baseCity = baseCityOf(view);
  const firstPlace =
    view.jobs[view.jobs.length - 1]?.place ||
    view.jobs[view.jobs.length - 1]?.org ||
    String(startYear);

  const itemThemes = [
    "PATCH CABLE",
    "HEADPHONES",
    "BOARDING PASS",
    "ROLL OF TAPE",
    "KEY ON A RING",
    "DESK MUG",
    "TABBED NOTEBOOK",
    "STAMPED PAGE",
  ];

  const stories = milestones.map((m, idx) => {
    const parts: string[] = [];
    const whenPart = m.when ? `${m.when}. ` : "";
    const orgPart = m.org ? ` at ${m.org}` : "";
    parts.push(`${whenPart}${m.title}${orgPart}.`);
    if (m.notes) parts.push(`${trunc(m.notes, 180)}.`);
    if (idx === 6 && view.highlight) {
      const h = view.highlight;
      const feats = h.features.length ? ` Features: ${h.features.slice(0, 6).join(", ")}.` : "";
      return trunc(`${h.since ? h.since + ". " : ""}${h.name} (${h.role}): ${h.what}${h.license ? `, ${h.license}` : ""}.${feats}`, 260);
    }
    if (idx === 7 && view.proof[0]) {
      const p = view.proof[0];
      return trunc(`${p.doc}${p.section ? " " + p.section : ""}: ${p.what}.${p.count != null ? ` ${p.count} items.` : ""}${p.extra ? " " + p.extra + "." : ""}`, 260);
    }
    return trunc(parts.join(" ") || `${m.shortName}: ${m.title}.`, 240);
  });

  const backLine = view.highlight
    ? trunc(
        [...view.highlight.duties.slice(0, 4), view.highlight.install, view.highlight.url].filter(Boolean).join(" · ") ||
          formatContactLine(view),
        140,
      )
    : trunc(formatContactLine(view) || formatStackFlat(view) || formatLanguages(view), 140);

  const metaPairs = milestones.map((m, i) => [
    trunc(`${itemThemes[i]} · ${m.shortName.toUpperCase()}`, 32),
    trunc(m.when || String(startYear), 16),
  ]);

  const sticker1 = trunc(firstPlace.toUpperCase(), 10) || String(startYear);
  const sticker2 = trunc(baseCity.toUpperCase(), 10) || "REMOTE";
  const stampText = trunc(view.proof[0]?.section || "VERIFIED", 8);

  const hlTagLine = view.highlight
    ? `${view.highlight.name} ${view.highlight.role.toLowerCase()}${view.highlight.since ? " since " + view.highlight.since : ""}`
    : view.jobs[0]
      ? `${view.jobs[0].title}${view.jobs[0].org ? " · " + view.jobs[0].org : ""}`
      : "";

  const stackCols = [
    { label: view.stack.primary ? `${view.stack.primary} (primary)` : "stack", items: view.stack.groups[0]?.items.slice(0, 4) ?? [] },
    { label: view.stack.groups[0]?.label || "", items: view.stack.groups[0]?.items.slice(4, 9) ?? [] },
    { label: view.stack.groups[1]?.label || "", items: view.stack.groups[1]?.items.slice(0, 6) ?? [] },
    { label: view.stack.groups[2]?.label || "", items: view.stack.groups[2]?.items.slice(0, 5) ?? [] },
    { label: view.stack.groups[3]?.label || "", items: [...(view.stack.groups[2]?.items.slice(5, 9) ?? []), ...(view.stack.groups[3]?.items.slice(0, 4) ?? [])] },
  ];

  let script = origScript;
  script = replaceRange(script, "const TX = {", "\n  const META = [", `const TX = ${safeScriptJson({ T: stories, back: backLine })};`);
  script = replaceRange(script, "const META = [", "\n  const T0 = ", `const META = ${safeScriptJson(metaPairs)};`);
  script = replaceExact(script, ">__D3_STAMP__</text>", `>${escapeHtml(stampText)}</text>`);

  const newInitTail = `const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
      const cv = H.CV, tg = root.querySelector('.tag');
      const hlLine = ${safeScriptJson(hlTagLine)};
      const spanLine = ${safeScriptJson([span, years ? `${years} years` : ""].filter(Boolean).join(" · "))};
      tg.innerHTML = '<h2>' + esc(cv.name) + '</h2>' + (cv.role ? '<p>' + esc(cv.role) + '</p>' : '') +
        ((cv.contact.email || cv.contact.web) ? '<p>' + [cv.contact.email, cv.contact.web].filter(Boolean).map(esc).join('<br>') + '</p>' : '') +
        (hlLine ? '<p class="r">' + esc(hlLine) + '</p>' : '') +
        (spanLine ? '<p>' + esc(spanLine) + '</p>' : '') +
        (cv.summary ? '<p>' + esc(cv.summary) + '</p>' : '');
      const lb = root.querySelector('.lbl');
      const lbParts = [];
      if (cv.languages && cv.languages.length) lbParts.push(cv.languages.map(l => esc(l[0]) + ' · ' + esc(l[1])).join('<br>'));
      if (cv.contact.email) lbParts.push(esc(cv.contact.email));
      const webProj = [cv.contact.web, cv.contact.project].filter(Boolean);
      if (webProj.length) lbParts.push(webProj.map(esc).join(' · '));
      if (cv.base) lbParts.push(esc(cv.base));
      lb.insertAdjacentHTML('beforeend', lbParts.join('<br>'));
      const lo = root.querySelector('.lo'), li = root.querySelector('.li');
      mk('div', 'stk', esc(${safeScriptJson(sticker1)}), lo).style.cssText = 'left:34px;top:30px;width:96px;padding:8px 0;background:#c9422f;color:#f6e9c9;border:2px solid #f6e9c9;border-radius:50%;transform:rotate(-9deg);letter-spacing:.1em;font-size:13px';
      mk('div', 'stk', esc(${safeScriptJson(sticker2)}), lo).style.cssText = 'left:200px;top:86px;width:110px;padding:7px 0;background:#2f6f8f;color:#f1ead4;border:2px dashed #f1ead4;border-radius:4px;transform:rotate(6deg);letter-spacing:.2em;font-size:14px';
      mk('div', 'stk', 'MADE IN<br>ONE PIECE', lo).style.cssText = 'left:150px;top:24px;width:72px;padding:4px 0;background:#e3c56b;color:#3b2713;font-size:9px;line-height:11px;transform:rotate(3deg)';
      ['top:4px;left:4px','top:4px;right:4px','bottom:4px;left:4px','bottom:4px;right:4px'].forEach(s => mk('i', 'cor', '', lo).style.cssText = s);
      ['top:5px;left:5px','top:5px;right:5px','bottom:5px;left:5px','bottom:5px;right:5px'].forEach(s => mk('i', 'cor', '', root.querySelector('.tray')).style.cssText = s + ';opacity:.9');
      const COLS = ${safeScriptJson(stackCols)}, K2 = a => a.map(x => '<i>' + esc(x) + '</i>').join('');
      const sh = mk('div', 'sheet', '', li);
      sh.innerHTML = '<div style="flex:1.5"><h4>PACKING LIST</h4>' + (COLS[0].label ? K2([COLS[0].label]) : '') + K2(COLS[0].items) + '</div>' +
        COLS.slice(1).map((col, idx) => '<div style="flex:' + (idx < 2 ? '1.45' : '1') + '">' + (col.label && col.items.length ? '<u>' + esc(col.label.toLowerCase()) + '</u> ' : '') + K2(col.items) + '</div>').join('');
      mk('i', 'tape', '', li).style.left = '30px'; mk('i', 'tape', '', li).style.right = '30px';
      const ol = root.querySelector('.ol');
      for (let i = 0; i < 8; i++){
        const sh2 = mk('div', 'ob', '<div class="sh"></div>', ol); sh2.style.pointerEvents = 'none'; sh2.style.zIndex = 0;
        const ob = mk('div', 'ob', '<svg width="120" height="90" viewBox="0 0 120 90">' + SVG[i] + '</svg>', ol); ob.setAttribute('role', 'button'); ob.setAttribute('aria-label', META[i][0] + ': replay'); ob.style.zIndex = 1;
        const cp = mk('div', 'cap', (i + 1) + ' · ' + esc(META[i][1]), root); cp.style.left = slot(i)[0] + 'px'; cp.style.top = (slot(i)[1] + 48) + 'px'; cp.style.opacity = 0;
        const cd = mk('div', 'card', '<h3>' + (i + 1) + ' · ' + esc(META[i][1]) + '<br>' + esc(META[i][0]) + '</h3><p>' + TX.T[i].split(' ').map(w => '<span class="w">' + esc(w) + ' </span>').join('') + '</p>' + (i == 6 ? '<span class="bk">' + esc(TX.back) + '</span>' : ''), root);
        cd.style.left = (26 + (i & 3) * 189) + 'px'; cd.style.top = (i < 4 ? 700 : 920) + 'px'; cd.style.opacity = 0;
        const hit = () => H.input({t: 'pd', k: 'p' + i, x: 0, y: 0}); ob.addEventListener('click', hit); cd.addEventListener('click', hit);
        R.objs.push({sh: sh2, ob}); R.cards.push(cd); R.cap.push(cp); R.nw.push(-1);
      }
      `;

  script = replaceRange(script, "const cv = H.CV, tg = root.querySelector('.tag');", "const sb = root.querySelector('.sb');", newInitTail);

  return `${origHead}<script>${script}${tail}`;
}

function adaptD10(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years, endYear } = getDerivedSpan(view);
  const nameUpper = (view.name || "Candidate").toUpperCase();
  const baseCity = baseCityOf(view);
  const milestones = collectMilestones(view, 7);
  // Top floor (attic = newest, idx 6) down to cellar (oldest, idx 0)
  const topDown = [...milestones].reverse();

  const hlLine = view.highlight
    ? `${view.highlight.name} ${view.highlight.role.toLowerCase()}${view.highlight.since ? " since " + view.highlight.since : ""}`
    : view.jobs[0]
      ? `${view.jobs[0].title}${view.jobs[0].org ? " · " + view.jobs[0].org : ""}`
      : "";
  const subParts = [nameUpper, hlLine.toUpperCase(), span, years ? `${years} YEARS` : ""].filter(Boolean);

  const floorLabels = [
    "ATTIC",
    "2ND FLOOR",
    "1ST FLOOR, GATEHOUSE",
    "1ST FLOOR, LIBRARY",
    "GROUND, HALL",
    "GROUND, STUDIO",
    "CELLAR",
  ];

  const timelineHtml = topDown
    .map((m, idx) => {
      const detail = [m.org, m.title, m.notes ? trunc(m.notes, 160) : ""].filter(Boolean).join(". ");
      return `<p><b>${floorLabels[idx]} · ${escapeHtml(trunc(m.when, 18))}</b> ${escapeHtml(trunc(detail, 260))}.</p>`;
    })
    .join("\n");

  const evidenceText = view.proof[0]
    ? `${view.proof[0].doc}${view.proof[0].section ? ", " + view.proof[0].section : ""}: ${view.proof[0].what}.${view.proof[0].count != null ? ` ${view.proof[0].count} items` : ""}${view.proof[0].extra ? `, ${view.proof[0].extra}` : ""}.`
    : view.highlight
      ? `${view.highlight.name}: ${view.highlight.what}${view.highlight.license ? ` (${view.highlight.license})` : ""}.`
      : view.jobs[0]
        ? `${view.jobs[0].title}${view.jobs[0].org ? " at " + view.jobs[0].org : ""} (${view.jobs[0].when}).`
        : "Verified deterministic career record.";

  const cfHtml = `<div class="cf">
<div class="hd">CASE FILE · ${escapeHtml(trunc(baseCity.toUpperCase(), 22))} MANOR · NIGHT SHIFT</div>
<div class="stamp">SOLVED — REPLAYED</div>
<div><h5>SUBJECT</h5>
<p><b>NAME</b> ${escapeHtml(view.name || "Candidate")} · <b>ROLE</b> ${escapeHtml(view.role || "Engineer")}</p>
<p>${hlLine ? `<b>NOW</b> ${escapeHtml(trunc(hlLine, 54))} · ` : ""}<b>SPAN</b> ${escapeHtml([span, years ? `${years} years` : ""].filter(Boolean).join(", ") || "Active")}</p>
${view.summary ? `<p><b>SUMMARY</b> ${escapeHtml(trunc(view.summary, 220))}</p>` : ""}
<p><b>BASE</b> ${escapeHtml(formatLocationLine(view))}</p>
${formatContactLine(view) ? `<p><b>CONTACT</b> ${escapeHtml(trunc(formatContactLine(view), 110))}</p>` : ""}</div>
<h5>TIMELINE OF THE HOUSE (TOP FLOOR DOWN)</h5>
${timelineHtml}
<h5>EVIDENCE</h5>
<p>${escapeHtml(trunc(evidenceText, 200))}</p>
<h5>STACK (THE 16 INVENTORY SLOTS)</h5>
<p>${escapeHtml(trunc(formatStackFlat(view) || "Core engineering stack", 240))}</p>
<h5>LANGUAGES · CONTACT</h5>
<p>${escapeHtml(formatLanguages(view))}</p>
${formatContactLine(view) ? `<p>${escapeHtml(trunc(formatContactLine(view), 120))}</p>` : ""}
</div>\n`;

  let head = origHead
    .replace(/<div class="sub">[\s\S]*?<\/div>/, `<div class="sub">${escapeHtml(trunc(subParts.join(" · "), 92))}</div>`);
  head = replaceRange(head, '<div class="cf">', "", cfHtml);

  // Build 16 stack inventory items + 2-char monograms from user's stack
  const rawStack = formatStackItems(view);
  const fallbacks = ["CORE", "SYS", "OPS", "CLI", "API", "DB", "NET", "CI", "CD", "LOG", "DOC", "QA", "SEC", "GIT", "SQL", "WEB"];
  const sl16: string[] = [];
  for (let i = 0; i < 16; i++) {
    sl16.push(trunc(rawStack[i] || fallbacks[i]!, 24));
  }
  const mo16 = sl16.map((s) => {
    const clean = s.replace(/[^A-Za-z0-9 ]/g, "").trim();
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length >= 2) return (words[0]![0]! + words[1]![0]!).toUpperCase();
    return (clean.slice(0, 2) || "CV").toUpperCase();
  });

  const clue = (m: Milestone, prefix: string) =>
    trunc(`${prefix} ${m.when ? m.when + ". " : ""}${m.title}${m.org ? " — " + m.org : ""}.${m.notes ? " " + m.notes : ""}`, 175);

  // topDown[0]=Attic (newest), [1]=2nd floor, [2]=Gatehouse, [3]=Library, [4]=Hall, [5]=Studio, [6]=Cellar (oldest)
  const lkObj = {
    crt: clue(topDown[6]!, "A glowing monitor."),
    onair: clue(topDown[5]!, "An indicator lamp."),
    suit: clue(topDown[4]!, "A packed suitcase."),
    scr: clue(topDown[3]!, "Rolled schematics."),
    stl: clue(topDown[1]!, "A single workshop stool."),
    door: "A door with seven locks.",
    drw: "A drawer. Something metal rattles inside.",
    bnc: "A workbench. Something flat and made of glass rests on it.",
    hat: "A hatch to the attic. It is sealed.",
    seal: "An audit seal. Attested.",
    gho: "A ghost. It looks like a replayable run.",
  };
  const oktClue = clue(topDown[2]!, "One key. Seven locks open at once.");

  const roomRects: [number, number, number, number][] = [
    [44, 16, 344, 52],
    [44, 52, 290, 88],
    [44, 88, 184, 124],
    [184, 88, 290, 124],
    [44, 124, 184, 160],
    [184, 124, 290, 160],
    [44, 160, 290, 196],
  ];
  const roomsArr = roomRects.map((rect, idx) => {
    const m = topDown[idx]!;
    const lbl = truncAscii(`${idx === 0 ? "ATTIC - " : ""}${m.shortName} ${m.year}`.toUpperCase(), idx === 0 ? 28 : 20);
    return [...rect, lbl];
  });

  const finBanner = truncAscii(`1798 PARIS FANTASMAGORIE - ${endYear} ${baseCity.toUpperCase()} REPLAY`, 54);

  let script = origScript;
  script = replaceRange(script, "const SL=[", "\nconst MO=[", `const SL=${safeScriptJson(sl16)};`);
  script = replaceRange(script, "const MO=[", "\nconst MC=[", `const MO=${safeScriptJson(mo16)};`);
  script = replaceRange(script, "const LK={", "\nconst OKT=", `const LK=${safeScriptJson(lkObj)};`);
  script = replaceRange(script, "const OKT=", "\nconst ROOMS=[", `const OKT=${safeScriptJson(oktClue)};`);
  script = replaceRange(script, "const ROOMS=[", "\nconst SCR=[", `const ROOMS=${safeScriptJson(roomsArr)};`);
  script = script
    .split("'__D10_FIN__'")
    .join(safeScriptJson(finBanner));

  return `${head}<script>${script}${tail}`;
}

function adaptD11(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years, endYear } = getDerivedSpan(view);
  const nameUpper = (view.name || "Candidate").toUpperCase();
  const shortAuthor = shortInitialName(view.name || "Candidate");
  const trackCode = String(endYear).slice(-4).padStart(4, "0");
  const milestones = collectMilestones(view, 7);

  const songHtml = (m: Milestone, hot: boolean) => {
    const yr = trunc(m.year || trackCode, 4);
    const desc = [m.title, m.when, m.notes ? trunc(m.notes, 115) : ""].filter(Boolean).join(". ");
    return `<div class="song${hot ? " hot" : ""}"><b class="no">${escapeHtml(yr)}</b><div><i class="ti">${escapeHtml(trunc(m.title, 34))}</i> <span class="ar">${escapeHtml(trunc(m.org || m.shortName, 26))}</span><p>${escapeHtml(trunc(desc, 130))}</p></div></div>`;
  };

  const col1 = milestones.slice(0, 4).map((m) => songHtml(m, false)).join("\n");
  const col2 = milestones.slice(4, 7).map((m, idx) => songHtml(m, idx === 2)).join("\n");

  const hlPill = view.highlight
    ? `${view.highlight.name} ${view.highlight.role.toLowerCase()}${view.highlight.since ? " since " + view.highlight.since : ""}`
    : view.jobs[0]
      ? `${view.jobs[0].title}${view.jobs[0].org ? " · " + view.jobs[0].org : ""}`
      : view.role || "Engineer";
  const spanPill = [span, years ? `${years} years` : ""].filter(Boolean).join(" · ") || "Active";
  const ctLine1 = [view.contact.email, view.contact.web].filter(Boolean).join(" · ");
  const ctLine2 = [...view.contact.links.map((l) => l.label), view.highlight?.url].filter(Boolean).join(" · ");

  const cardHtml = `<div class="card"><h1>${escapeHtml(trunc(view.name || "Candidate", 32))}</h1><div class="rl">${escapeHtml(trunc(view.role || "Engineer", 68))}</div>
<p class="sm">${escapeHtml(trunc(view.summary || "", 190))}</p>
<div class="ct">${escapeHtml(ctLine1)}${ctLine1 && ctLine2 ? "<br>" : ""}${escapeHtml(ctLine2)}</div>
<div class="pl"><i>${escapeHtml(trunc(hlPill, 42))}</i><i>${escapeHtml(trunc(spanPill, 28))}</i></div>
<div class="st"><b>Stack</b> ${escapeHtml(trunc(formatStackFlat(view) || "Core engineering", 170))}. <b>Languages</b> ${escapeHtml(formatLanguages(view))}. <b>Base</b> ${escapeHtml(formatLocationLine(view))}.</div></div>\n`;

  let head = origHead
    .replace(
      /<div class="hd">[\s\S]*?<\/div>/,
      `<div class="hd"><b>SONGBOOK <i>·</i> TRACK ${escapeHtml(trackCode)}</b><span>${escapeHtml(trunc([nameUpper, span, years ? `${years} YEARS` : ""].filter(Boolean).join(" · "), 58))}</span></div>`,
    )
    .replace(
      /<div class="osd">[\s\S]*?<\/div>/,
      `<div class="osd">♪ ${escapeHtml(trackCode)} · REPLAY (Main Is Green) · music &amp; lyrics: ${escapeHtml(shortAuthor)} · key: D</div>`,
    )
    .replace(
      /TYPE 2026 ▶ ON THE REMOTE/,
      `TYPE ${escapeHtml(trackCode)} ▶ ON THE REMOTE`,
    )
    .replace(
      /<div class="ttl">[\s\S]*?<\/div>/,
      `<div class="ttl">REPLAY<small>(Main Is Green)</small><em>music &amp; lyrics: ${escapeHtml(shortAuthor)} · key: D</em></div>`,
    )
    .replace(
      /<div class="cat">[\s\S]*?<\/div>/,
      `<div class="cat">SONG NO. · TITLE · ARTIST — THE SONGBOOK (${escapeHtml(years ? `${years} YEARS` : "CAREER")}, ${milestones.length} SONGS)</div>`,
    )
    .replace(
      /<div class="lcd"><small>SONG<\/small><span>2026<\/span><\/div>/,
      `<div class="lcd"><small>SONG</small><span>${escapeHtml(trackCode)}</span></div>`,
    );

  head = replaceRange(
    head,
    '<div class="col" style="left:13px">',
    '<div class="card">',
    `<div class="col" style="left:13px">\n${col1}\n</div>\n<div class="col" style="left:403px">\n${col2}\n</div>\n`,
  );
  head = replaceRange(head, '<div class="card">', '<div class="rem">', cardHtml);

  // Build factual karaoke lines strictly from VIEW (role, companies, bullets, highlight, proof, stack, contact) — zero invented facts!
  const jobLine = (m: Milestone) =>
    trunc(`${m.when ? m.when + " — " : ""}${m.title}${m.org ? " at " + m.org : ""}`, 60);
  const noteLine = (m: Milestone) =>
    trunc(m.notes || `${m.shortName}: ${m.title}`, 60);

  const v1Lines = [
    jobLine(milestones[0]!),
    noteLine(milestones[0]!),
    jobLine(milestones[1]!),
    noteLine(milestones[1]!),
  ];
  const preLines = [
    trunc(`${view.name || "Candidate"} — ${view.role || milestones[0]!.title}`, 60),
    trunc(`${formatLocationLine(view)}${span ? " · " + span : ""}`, 60),
  ];
  const chLines = view.highlight
    ? [
        trunc(`${view.highlight.name} — ${view.highlight.role}${view.highlight.since ? " since " + view.highlight.since : ""}`, 60),
        trunc(view.highlight.what || view.summary || view.role || "Verified work", 60),
        trunc(view.highlight.features.slice(0, 4).join(" · ") || formatStackFlat(view) || "Deterministic delivery", 60),
        trunc(view.highlight.duties.slice(0, 4).join(" · ") || view.highlight.url || formatContactLine(view) || "Main is green", 60),
      ]
    : [
        trunc(view.role || milestones[0]!.title, 60),
        trunc(view.summary || noteLine(milestones[0]!), 60),
        trunc(formatStackFlat(view) || jobLine(milestones[2]!), 60),
        trunc(`${spanPill} · ${formatLocationLine(view)}`, 60),
      ];
  const v2Lines = [
    jobLine(milestones[2]!),
    noteLine(milestones[2]!),
    jobLine(milestones[3]!),
    noteLine(milestones[3]!),
    jobLine(milestones[4]!),
    noteLine(milestones[4]!),
  ];
  const brLines = view.proof[0]
    ? [
        trunc(`${view.proof[0].doc}${view.proof[0].section ? " " + view.proof[0].section : ""}`, 60),
        trunc(view.proof[0].what || "Verified record", 60),
        trunc([view.proof[0].count != null ? `${view.proof[0].count} items` : "", view.proof[0].extra].filter(Boolean).join(" · ") || jobLine(milestones[5]!), 60),
        trunc(noteLine(milestones[5]!), 60),
      ]
    : [
        jobLine(milestones[5]!),
        noteLine(milestones[5]!),
        jobLine(milestones[6]!),
        noteLine(milestones[6]!),
      ];
  const outLines = [
    trunc(formatStackFlat(view) || view.role || "Core stack", 60),
    trunc(`${formatLanguages(view)} · ${formatLocationLine(view)}`, 60),
    trunc(view.contact.email || view.contact.web || view.name || "Contact on request", 60),
  ];

  const lyObj = { V1: v1Lines, PRE: preLines, CH: chLines, V2: v2Lines, BR: brLines, OUT: outLines };

  let script = origScript;
  script = replaceRange(script, "const LY = {", "\n  const KEYS = [", `const LY = ${safeScriptJson(lyObj)};`);
  script = replaceExact(
    script,
    "const W0 = g.measureText(txt).width, sz = Math.min(FS, FS * MAXW / W0)",
    "const W0 = Math.max(1, g.measureText(txt).width), sz = Math.min(FS, FS * MAXW / W0)",
  );
  script = replaceExact(script, "if (S.lcd === '2026')", `if (S.lcd === ${safeScriptJson(trackCode)})`);
  script = replaceExact(script, "(S.lcd || '2026')", `(S.lcd || ${safeScriptJson(trackCode)})`);
  // Fix DOM-XSS in d11 karaoke lyric line rendering!
  script = replaceExact(
    script,
    "r.innerHTML = e ? '<div class=\"ln\" style=\"font-size:' + e.o.sz + 'px\"><span>' + e.o.t + '</span><span>' + e.o.t + '</span></div>' : '';",
    "const escL = s => String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;').replace(/'/g,'&#39;'); r.innerHTML = e ? '<div class=\"ln\" style=\"font-size:' + e.o.sz + 'px\"><span>' + escL(e.o.t) + '</span><span>' + escL(e.o.t) + '</span></div>' : '';",
  );

  return `${head}<script>${script}${tail}`;
}

function adaptD13(rawHtml: string, view: CVView): string {
  const { head: origHead, script: origScript, tail } = splitFragment(rawHtml);
  const { span, years, endYear } = getDerivedSpan(view);
  const nameUpper = (view.name || "Candidate").toUpperCase();
  const milestones = collectMilestones(view, 7);
  const newestFirst = [...milestones].reverse();

  const hlLine = view.highlight
    ? `${view.highlight.name} ${view.highlight.role.toLowerCase()}${view.highlight.since ? " since " + view.highlight.since : ""}`
    : "";

  const subText = [view.name || "Candidate", view.role || "Engineer", view.contact.email, view.contact.web]
    .filter(Boolean)
    .join(" · ");

  const fighterPick = [milestones[0]!, milestones[1]!, milestones[6]!];
  const fighterNames = fighterPick.map((m, idx) => {
    const word = (m.shortName || ["BUILDER", "OPERATOR", "LEAD"][idx]!).replace(/[^A-Za-z0-9 ]/g, "").trim().split(/\s+/)[0] || ["BUILDER", "OPERATOR", "LEAD"][idx]!;
    return trunc(word.toUpperCase(), 10);
  });

  const weapons = [
    "Weapon: patch-cable whip. Magic: lightning between nodes.",
    "Weapon: signal cable. Magic: sound-wave rings.",
    "Weapon: branch staff. Magic: full-screen release wave.",
  ];

  const fightersHtml = fighterPick
    .map((m, idx) => {
      const desc = [m.org, m.when, m.title, m.notes ? trunc(m.notes, 110) : ""].filter(Boolean).join(" · ");
      return `<p><b>${escapeHtml(fighterNames[idx]!)}</b> · ${escapeHtml(trunc(desc, 195))}. <em>${weapons[idx]}</em></p>`;
    })
    .join("\n");

  const middleStagesHtml = milestones
    .slice(2, 6)
    .map((m, idx) => {
      const desc = [m.when, m.org, m.title, m.notes ? trunc(m.notes, 95) : ""].filter(Boolean).join(" · ");
      return `<p><b>${idx + 3} ${escapeHtml(trunc(m.shortName.toUpperCase(), 20))}</b> · ${escapeHtml(trunc(desc, 165))}.</p>`;
    })
    .join("\n");

  const cardHtml = `<div class="card">
<h3>HOW TO PLAY</h3>
<p><b>CLICK THE STAGE</b>, then <b>ARROWS</b> move · <b>SPACE</b> 3-hit combo · tap a direction twice: <b>DASH</b> · <b>E</b> jump (+SPACE air strike) · walk into a foe + SPACE = <b>GRAB</b>, again = <b>THROW</b>. Hit the courier drone, catch 8 vials, then <b>E+SPACE</b> = magic. Esc lets go.</p>
<div class="pl"><b>PLAYER 1 ▸ ${escapeHtml(trunc(nameUpper, 28))}</b>${hlLine ? ` · ${escapeHtml(trunc(hlLine, 42))}` : ""}${span || years ? ` · ${escapeHtml([span, years ? `${years} years` : ""].filter(Boolean).join(", "))}` : ""}${view.contact.email ? ` · ${escapeHtml(view.contact.email)}` : ""}. ${escapeHtml(trunc(view.summary || view.role || "", 170))}</div>
<h3>CHOOSE YOUR FIGHTER</h3>
${fightersHtml}
<h3>STAGES · CAREER PATH</h3>
${middleStagesHtml}
</div>\n`;

  const modeStr = view.hybrid && view.hybrid.length ? `hybrid ${view.hybrid.join(" / ")}` : view.base || "Remote";
  const dipHtml = `<div class="dip"><h4>OPERATOR DIP SWITCH</h4>
<div data-b="01010"><span>SW1 LOCATION</span>${escapeHtml(trunc(view.base || "Remote", 44))}</div>
<div data-b="10011"><span>SW2 MODE</span>${escapeHtml(trunc(modeStr, 44))}</div>
<div data-b="00101"><span>SW3 LANGUAGE</span>${escapeHtml(trunc(formatLanguages(view), 52))}</div>
<div data-b="11000"><span>SW4 STACK</span>${escapeHtml(trunc(formatStackFlat(view) || "Core engineering", 195))}</div>
<div data-b="01101"><span>SW5 SERVICE</span>${escapeHtml(trunc(formatContactLine(view) || view.name || "Contact on request", 110))}</div></div>\n`;

  const ordinals = ["1ST", "2ND", "3RD", "4TH", "5TH", "6TH", "7TH"];
  const hsRows = newestFirst.map((m, idx) => [
    ordinals[idx]!,
    truncAscii(m.year || String(endYear), 4),
    truncAscii(m.shortName.toUpperCase(), 18),
  ]);
  const hsHtml = `<div class="hs"><h4>HIGH SCORES</h4>\n${hsRows
    .map((r) => `<p>${escapeHtml(`${r[0]} ${r[1]} ${r[2]}`)}</p>`)
    .join("\n")}</div>\n`;

  let head = origHead.replace(
    /<div class="sub">[\s\S]*?<\/div>/,
    `<div class="sub">${escapeHtml(trunc(subText, 94))}</div>`,
  );
  head = replaceRange(head, '<div class="card">', '<div class="dip">', cardHtml);
  head = replaceRange(head, '<div class="dip">', '<div class="hs">', dipHtml);
  head = replaceRange(head, '<div class="hs">', "", hsHtml);

  const stageTemplates: [number, string[]][] = [
    [512, ["GG", "GGG", "GGGG"]],
    [512, ["DD", "DGD", "DDGD"]],
    [512, ["CC", "CCD", "CCCG"]],
    [640, ["MM", "MMG", "V"]],
    [512, ["FF", "FFC", "FFFM"]],
    [900, []],
    [256, ["B"]],
  ];
  const stgArr = milestones.map((m, idx) => [
    truncAscii(m.shortName.toUpperCase(), 18),
    truncAscii(m.when.toUpperCase() || String(endYear), 12),
    stageTemplates[idx]![0],
    stageTemplates[idx]![1],
  ]);

  const rawVials = [
    ...(view.highlight?.features ?? []),
    ...formatStackItems(view),
    "BUILD", "TESTS", "TOOLS", "LOGS", "DOCS", "OPS", "SHIP", "LIVE",
  ];
  const vialLabels = Array.from({ length: 8 }, (_, i) => {
    const clean = String(rawVials[i] || "SKILL").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    return (clean.slice(0, 6) || `SK0${i + 1}`);
  });

  const magicBanner = truncAscii((view.highlight?.name || surname(view.name || "MERGE")).toUpperCase(), 14);
  const bioArr = fighterPick.map((m) => [
    truncAscii(m.shortName.toUpperCase(), 12),
    truncAscii(m.when.toUpperCase() || String(endYear), 12),
    truncAscii(m.title.toUpperCase(), 12),
    truncAscii((m.org || formatLocationLine(view)).toUpperCase(), 12),
    truncAscii((m.notes || view.stack.primary || "READY").toUpperCase(), 12),
  ]);

  const copyrightLine = truncAscii(`(C) ${span || String(endYear)} ${nameUpper}`, 34);
  const insertCoinLine = truncAscii(`INSERT COIN: ${(view.contact.email || view.contact.web || nameUpper).toUpperCase()}`, 38);

  const credHl = view.highlight
    ? {
        head: [view.highlight.name, view.highlight.role, view.highlight.since ? `since ${view.highlight.since}` : ""].filter(Boolean).join(" "),
        what: [view.highlight.what, view.highlight.license].filter(Boolean).join(" · "),
        features: view.highlight.features.join(" · "),
        duties: view.highlight.duties.length ? `Duties: ${view.highlight.duties.join(", ")}` : "",
      }
    : null;
  const credPr = view.proof[0]
    ? `${[view.proof[0].doc, view.proof[0].section].filter(Boolean).join(" ")}: ${view.proof[0].what}${view.proof[0].count != null ? ` · ${view.proof[0].count} items` : ""}${view.proof[0].extra ? ` ${view.proof[0].extra}` : ""}`
    : "";

  const safeCreditsFn = `function credits(){const wr=(s,n)=>{const o=[];let l='';for(const w of String(s||'').split(' ')){if((l+' '+w).trim().length>n){o.push(l);l=w}else l=(l+' '+w).trim()}if(l)o.push(l);return o},C=H.CV,o=[],hd=s=>o.push(['',0],[s,0]),ln=(s,t)=>{if(s)wr(s,38).forEach(x=>o.push([x,t||1]))},jb=j=>{if(!j)return;ln([j.when,(j.org||j.place)+(j.org&&j.place?', '+j.place:'')].filter(Boolean).join(' · '),2);ln(j.title,1);(j.notes||[]).forEach(n=>ln('· '+n,1))};
o.push(['STAFF',3]);hd('PRODUCER');ln(C.name,1);ln(C.role,2);ln(C.summary,1);if(C.base)ln(C.base+(C.hybrid&&C.hybrid.length?' · hybrid '+C.hybrid.join(' / '):''),1);if(C.languages&&C.languages.length)ln(C.languages.map(a=>a[0]+' '+a[1]).join(' · '),1);if(C.span||C.years)ln([C.span,C.years?C.years+' years':''].filter(Boolean).join(' · '),2);
const HL=${safeScriptJson(credHl)},PR=${safeScriptJson(credPr)};
if(HL){hd('DIRECTOR');ln(HL.head,2);ln(HL.what,1);ln(HL.features,1);ln(HL.duties,1);}
if(PR){ln(PR,1);}
hd('STACK');if(C.stack.primary)ln('Primary '+C.stack.primary,2);if(C.stack.backend.length)ln(C.stack.backend.join(' · '),1);if(C.stack.ai.length)ln(C.stack.ai.join(' · '),1);if(C.stack.infra.length)ln(C.stack.infra.join(' · '),1);
if(C.jobs&&C.jobs.length){hd('EXPERIENCE');C.jobs.forEach(j=>jb(j));}
o.push(['',0],['VERIFIED RECORD.',3],['MAIN IS GREEN.',3],['',0],['',0],['THE END',0]);return o}\n`;

  let script = origScript;
  script = replaceExact(
    script,
    "FN=['SYSADMIN','DIRECTOR','GOVERNOR'],",
    `FN=${safeScriptJson(fighterNames)},`,
  );
  script = replaceRange(script, "STG=[", "\nTY={", `STG=${safeScriptJson(stgArr)},`);
  script = replaceRange(script, "function credits(){", "function step(input){", safeCreditsFn);
  script = replaceExact(
    script,
    "const LB=['SCHED','TREES','GATES','REPLAY','HMAC','MCP','A2A','SANDBX'];",
    `const LB=${safeScriptJson(vialLabels)};`,
  );
  script = replaceExact(script, "tx('__D13_MAGIC__',W/2,40,'#7dffb4',2,1)", `tx(${safeScriptJson(magicBanner)},W/2,40,'#7dffb4',2,1)`);
  script = replaceRange(script, "const BIO=[", "\nfor(let i=0;i<3;i++){", `const BIO=${safeScriptJson(bioArr)};`);
  script = replaceExact(script, "tx('__D13_COPY__',W/2,172,'#888',1,1)", `tx(${safeScriptJson(copyrightLine)},W/2,172,'#888',1,1)`);
  script = replaceRange(script, "const HS=[", "\nHS.forEach", `const HS=${safeScriptJson(hsRows)};`);
  script = script.split("'__D13_COIN__'").join(safeScriptJson(insertCoinLine));

  return `${head}<script>${script}${tail}`;
}

/**
 * Parameterize any vol.3 fragment with the user's CVView.
 * All 14 vol.3 templates use dedicated structural HTML+JS rewriters (zero raw replacement, zero leaks, zero XSS).
 */
export function adaptVol3Fragment(vol3Id: string, view: CVView): string {
  const raw = VOL3_FRAGMENTS[vol3Id];
  if (!raw) throw new Error(`Unknown vol.3 fragment id: ${vol3Id}`);

  let frag: string;
  switch (vol3Id) {
    case "d1":
      frag = adaptD1(raw.html, view);
      break;
    case "d2":
      frag = adaptD2(raw.html, view);
      break;
    case "d3":
      frag = adaptD3(raw.html, view);
      break;
    case "d4":
      frag = adaptD4(raw.html, view);
      break;
    case "d5":
      frag = adaptD5(raw.html, view);
      break;
    case "d6":
      frag = adaptD6(raw.html, view);
      break;
    case "d7":
      frag = adaptD7(raw.html, view);
      break;
    case "d8":
      frag = adaptD8(raw.html, view);
      break;
    case "d9":
      frag = adaptD9(raw.html, view);
      break;
    case "d10":
      frag = adaptD10(raw.html, view);
      break;
    case "d11":
      frag = adaptD11(raw.html, view);
      break;
    case "d12":
      frag = adaptD12(raw.html, view);
      break;
    case "d13":
      frag = adaptD13(raw.html, view);
      break;
    case "d14":
      frag = adaptD14(raw.html, view);
      break;
    default:
      throw new Error(`Unsupported vol.3 fragment id: ${vol3Id}`);
  }

  // Update section aria-label to candidate's escaped name using the updated data-name
  const dnMatch = /data-name="([^"]*)"/.exec(frag);
  const labelName = dnMatch ? dnMatch[1]! : escapeHtml(raw.name);
  frag = frag.replace(
    /aria-label="[^"]*"/,
    `aria-label="${labelName}: CV of ${escapeHtml(view.name || "Candidate")}"`,
  );
  return frag;
}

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

  if (template.kind === "animated") {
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
