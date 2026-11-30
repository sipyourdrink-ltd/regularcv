import type { CVView, Template } from '../types.js';
import {
  allStackItems,
  contactLine,
  deriveSpan,
  esc,
   extractYears,
  hybridLine,
  initials,
  jobHeader,
  langCode,
  proofSummary,
  standardSlots,
  wrapFragment,
} from '../helpers.js';

const ID = 'desktop-128k';

function stripProto(raw?: string): string {
  if (!raw) return '';
  return raw.trim().replace(/^https?:\/\//i, '');
}

function safeContactLine(view: CVView): string {
  const parts: string[] = [];
  if (view.contact.email) parts.push(view.contact.email);
  if (view.contact.web) parts.push(stripProto(view.contact.web));
  if (view.contact.phone) parts.push(view.contact.phone);
  for (const link of view.contact.links || []) {
    if (link.label) parts.push(link.label);
  }
  return parts.join(' · ');
}

function hasSourceYears(view: CVView): boolean {
  if (view.span && extractYears(view.span).length > 0) return true;
  if (view.highlight?.since && extractYears(view.highlight.since).length > 0) return true;
  for (const j of view.jobs) {
    if (extractYears(j.when).length > 0) return true;
  }
  for (const ed of view.education || []) {
    if (extractYears(ed.when).length > 0) return true;
  }
  return false;
}

/** Crisp 1-bit smiling compact CRT workstation portrait icon (52x58 viewBox, no xmlns). */
function happyWorkstationSvg(monogram: string): string {
  return `<svg class="portrait-svg" viewBox="0 0 52 58" width="52" height="58" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="3" y="2" width="46" height="54" fill="#000"/>
    <rect x="4" y="3" width="44" height="52" fill="#f4f5f0"/>
    <rect x="5" y="4" width="42" height="1" fill="#000"/>
    <rect x="8" y="7" width="36" height="28" fill="#000"/>
    <rect x="9" y="8" width="34" height="26" fill="#f4f5f0"/>
    <!-- 1-bit smiling pixel face on inner screen -->
    <rect x="18" y="14" width="3" height="5" fill="#000"/>
    <rect x="31" y="14" width="3" height="5" fill="#000"/>
    <rect x="25" y="17" width="2" height="5" fill="#000"/>
    <rect x="23" y="21" width="3" height="2" fill="#000"/>
    <rect x="17" y="24" width="2" height="2" fill="#000"/>
    <rect x="33" y="24" width="2" height="2" fill="#000"/>
    <rect x="19" y="26" width="14" height="2" fill="#000"/>
    <!-- Floppy slot & badge on miniature housing -->
    <rect x="9" y="39" width="6" height="6" fill="#000"/>
    <rect x="10" y="40" width="4" height="4" fill="#f4f5f0"/>
    <rect x="11" y="41" width="2" height="2" fill="#000"/>
    <rect x="26" y="41" width="17" height="3" fill="#000"/>
    <rect x="41" y="45" width="2" height="1" fill="#000"/>
    <rect x="8" y="49" width="36" height="1" fill="#000"/>
    <text x="26" y="54" text-anchor="middle" font-family="Monaco, 'Courier New', monospace" font-size="6.5" font-weight="700" fill="#000">${esc(monogram)}</text>
  </svg>`;
}

/** Desktop icon: 3.5-inch 400K microfloppy diskette (32x32 1-bit pixel art). */
function diskIconSvg(): string {
  return `<svg viewBox="0 0 32 32" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M4 2h20l4 4v24H4V2z" fill="#000"/>
    <path d="M5 3h18.5L27 6.5V29H5V3z" fill="#f4f5f0"/>
    <!-- Metal shutter -->
    <rect x="10" y="3" width="12" height="10" fill="#000"/>
    <rect x="11" y="4" width="10" height="8" fill="#f4f5f0"/>
    <rect x="16" y="5" width="3" height="6" fill="#000"/>
    <!-- Label area -->
    <rect x="8" y="16" width="16" height="12" fill="#000"/>
    <rect x="9" y="17" width="14" height="10" fill="#f4f5f0"/>
    <rect x="11" y="19" width="10" height="1" fill="#000"/>
    <rect x="11" y="22" width="8" height="1" fill="#000"/>
    <rect x="11" y="25" width="10" height="1" fill="#000"/>
    <!-- Write-protect notch -->
    <rect x="6" y="25" width="2" height="2" fill="#000"/>
  </svg>`;
}

/** Desktop icon: System suitcase / IC chip module (32x32 1-bit pixel art). */
function stackIconSvg(): string {
  return `<svg viewBox="0 0 32 32" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true">
    <!-- Suitcase handle -->
    <rect x="11" y="3" width="10" height="4" fill="#000"/>
    <rect x="13" y="4" width="6" height="3" fill="#f4f5f0"/>
    <!-- Suitcase body -->
    <rect x="3" y="7" width="26" height="22" fill="#000"/>
    <rect x="4" y="8" width="24" height="20" fill="#f4f5f0"/>
    <rect x="4" y="13" width="24" height="2" fill="#000"/>
    <!-- Center IC chip emblem -->
    <rect x="11" y="17" width="10" height="8" fill="#000"/>
    <rect x="12" y="18" width="8" height="6" fill="#f4f5f0"/>
    <rect x="14" y="20" width="4" height="2" fill="#000"/>
    <rect x="9" y="18" width="2" height="1" fill="#000"/>
    <rect x="9" y="22" width="2" height="1" fill="#000"/>
    <rect x="21" y="18" width="2" height="1" fill="#000"/>
    <rect x="21" y="22" width="2" height="1" fill="#000"/>
  </svg>`;
}

/** Desktop icon: Ridged 1-bit pixel trash can (32x32 1-bit pixel art). */
function trashIconSvg(): string {
  return `<svg viewBox="0 0 32 32" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true">
    <!-- Lid handle & brim -->
    <rect x="12" y="2" width="8" height="3" fill="#000"/>
    <rect x="13" y="3" width="6" height="2" fill="#f4f5f0"/>
    <rect x="6" y="5" width="20" height="3" fill="#000"/>
    <rect x="7" y="6" width="18" height="1" fill="#f4f5f0"/>
    <!-- Can body with vertical ridges -->
    <rect x="8" y="8" width="16" height="22" fill="#000"/>
    <rect x="9" y="9" width="14" height="20" fill="#f4f5f0"/>
    <rect x="11" y="11" width="1" height="16" fill="#000"/>
    <rect x="14" y="11" width="1" height="16" fill="#000"/>
    <rect x="17" y="11" width="1" height="16" fill="#000"/>
    <rect x="20" y="11" width="1" height="16" fill="#000"/>
  </svg>`;
}

/** Mini 1-bit IC chip icon for Get Info header (20x20). */
function miniChipSvg(): string {
  return `<svg viewBox="0 0 20 20" width="20" height="20" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="4" y="4" width="12" height="12" fill="#000"/>
    <rect x="5" y="5" width="10" height="10" fill="#f4f5f0"/>
    <rect x="7" y="7" width="6" height="6" fill="#000"/>
    <rect x="8" y="8" width="4" height="4" fill="#f4f5f0"/>
    <rect x="1" y="6" width="3" height="2" fill="#000"/>
    <rect x="1" y="12" width="3" height="2" fill="#000"/>
    <rect x="16" y="6" width="3" height="2" fill="#000"/>
    <rect x="16" y="12" width="3" height="2" fill="#000"/>
    <rect x="6" y="1" width="2" height="3" fill="#000"/>
    <rect x="12" y="1" width="2" height="3" fill="#000"/>
    <rect x="6" y="16" width="2" height="3" fill="#000"/>
    <rect x="12" y="16" width="2" height="3" fill="#000"/>
  </svg>`;
}

function renderTitleBar(title: string): string {
  return `<div class="tbar">
    <span class="tbox close-box" aria-hidden="true"><i></i></span>
    <span class="tpad">${esc(title)}</span>
    <span class="tbox zoom-box" aria-hidden="true"><i><b></b></i></span>
  </div>`;
}

function renderVScroll(thumbTopPx: number): string {
  return `<div class="vscroll" aria-hidden="true">
    <span class="sbtn up">▲</span>
    <div class="strack"><span class="sthumb" style="top:${thumbTopPx}px"></span></div>
    <span class="sbtn dn">▼</span>
  </div>`;
}

function renderHScroll(statusLabel: string, thumbLeftPx: number): string {
  return `<div class="hscroll" aria-hidden="true">
    <span class="hstat">${esc(statusLabel)}</span>
    <span class="sbtn lf">◄</span>
    <div class="htrack"><span class="hthumb" style="left:${thumbLeftPx}px"></span></div>
    <span class="sbtn rt">►</span>
    <span class="grow-box"><i></i></span>
  </div>`;
}

export const desktop128kTemplate: Template = {
  id: ID,
  name: 'Desktop 128K',
  formula: '1-bit dithered CRT desktop × pinstriped window chrome × beige 400K floppy workstation',
  kind: 'static',
  area: 'retro computing',
  personal: false,
  fonts: ['Geneva', 'Monaco', 'Chicago', 'Courier New', 'monospace'],
  slots: standardSlots(),
  render(view: CVView): string {
    const h = view.highlight;
    const jobs = view.jobs || [];
    const proofs = view.proof || [];
    const edu = view.education || [];
    const groups = view.stack.groups || [];
    const stackAll = allStackItems(view);
    const contact = safeContactLine(view) || contactLine(view);
    const hyb = hybridLine(view, ' / ');
    const spanLabel = hasSourceYears(view) ? deriveSpan(view) : 'READY';
    const monogram = initials(view.name || 'CV');

    const locParts: string[] = [];
    if (view.base) locParts.push(view.base);
    if (hyb) locParts.push(`Hybrid: ${hyb}`);
    const locSummary = locParts.join(' · ');

    // Auto-sizing density mode for Experience.doc (handles 0, 1, 4, or 6+ jobs cleanly)
    const totalEntries = (h ? 1 : 0) + jobs.length;
    const densityClass =
      totalEntries <= 2 ? 'exp-spacious' : totalEntries <= 5 ? 'exp-balanced' : 'exp-compact';
    const visibleJobs = jobs.slice(0, 7);

    const highlightHtml = h
      ? `<div class="hl-card">
          <div class="hl-top">
            <div class="hl-left">
              <span class="inv-tag">◆ FEATURED</span>
              <b class="hl-name">${esc(h.name)}</b>
              ${h.role ? `<span class="hl-role">— ${esc(h.role)}</span>` : ''}
            </div>
            <div class="hl-meta">
              ${h.license ? `<span class="meta-chip">${esc(h.license)}</span>` : ''}
              ${h.url ? `<span class="meta-chip">${esc(stripProto(h.url))}</span>` : ''}
              ${h.since ? `<span class="when-pill">[${esc(h.since)}]</span>` : ''}
            </div>
          </div>
          <div class="hl-what">${esc(h.what)}${h.install ? ` <code class="cmd-pill">$ ${esc(h.install)}</code>` : ''}</div>
          ${h.features.length ? `<div class="hl-list"><b>Capabilities:</b> ${esc(h.features.join(' · '))}</div>` : ''}
          ${h.duties.length ? `<div class="hl-list"><b>Ops:</b> ${esc(h.duties.join(' · '))}</div>` : ''}
        </div>`
      : '';

    const jobsHtml = visibleJobs.length
      ? visibleJobs
          .map((j) => {
            const hdr = jobHeader(j);
            const showDistinctTitle = hdr !== j.title;
            const notesLine = j.notes && j.notes.length ? j.notes.map((n) => esc(n)).join(' · ') : '';
            return `<div class="job-row">
              <div class="job-head">
                <div class="job-org-wrap">
                  <b class="job-org">${esc(hdr)}</b>${showDistinctTitle ? ` <span class="job-sep">—</span> <span class="job-title">${esc(j.title)}</span>` : ''}
                </div>
                <span class="when-pill">[${esc(j.when)}]</span>
              </div>
              ${notesLine ? `<div class="job-notes">▪ ${notesLine}</div>` : ''}
            </div>`;
          })
          .join('')
      : !h
        ? `<div class="empty-doc">[ Blank document — 0 experience records loaded ] <span class="cursor-bar">▏</span></div>`
        : '';

    const stackGroupsHtml = groups.length
      ? groups
          .map(
            (g) => `<div class="st-group">
              <div class="st-label">${esc(g.label)}</div>
              <div class="st-chips">${(g.items || []).map((it) => `<span class="chip">${esc(it)}</span>`).join('')}</div>
            </div>`,
          )
          .join('')
      : view.stack.primary
        ? `<div class="st-group"><div class="st-label">Core</div><div class="st-chips"><span class="chip">${esc(view.stack.primary)}</span></div></div>`
        : `<div class="empty-note">No stack extensions mounted.</div>`;

    const proofsHtml = proofs.length
      ? proofs
          .map((p) => `<div class="sc-item">▪ ${esc(proofSummary(p))}</div>`)
          .join('')
      : `<div class="sc-item sc-muted">▪ Log status: ${esc(spanLabel)} (${jobs.length} role${jobs.length === 1 ? '' : 's'} indexed)</div>`;

    const eduHtml = edu.length
      ? `<div class="sc-sec">
          <div class="sc-hdr">EDUCATION</div>
          ${edu
            .map(
              (e) =>
                `<div class="sc-item"><b>${esc(e.school)}</b> <span class="mono-dim">[${esc(e.when)}]</span> — ${esc(e.what)}</div>`,
            )
            .join('')}
        </div>`
      : '';

    const langsBadgesHtml = (view.languages || []).length
      ? `<div class="lang-badges">${view.languages
          .map(
            ([ln, lv]) =>
              `<span class="lang-pill"><b>${esc(langCode(ln))}</b> ${esc(ln)} <i>(${esc(lv)})</i></span>`,
          )
          .join('')}</div>`
      : `<div class="sc-item sc-muted">▪ Default workstation locale</div>`;

    const rulerTicks: string[] = [];
    for (let i = 0; i <= 58; i++) {
      const x = 14 + i * 10;
      const isMajor = i % 10 === 0;
      const isMid = i % 5 === 0 && !isMajor;
      const hTick = isMajor ? 8 : isMid ? 5 : 3;
      rulerTicks.push(`<rect x="${x}" y="${19 - hTick}" width="1" height="${hTick}" fill="#000"/>`);
      if (isMajor && i / 10 <= 5) {
        rulerTicks.push(
          `<text x="${x + 3}" y="10" font-family="Monaco, 'Courier New', monospace" font-size="8" font-weight="700" fill="#000">${i / 10}</text>`,
        );
      }
    }

    const stickerLine1 = [view.name || 'CANDIDATE', view.base || '', hyb ? `(${hyb})` : '']
      .filter(Boolean)
      .join(' · ');
    const stickerLine2 = contact || spanLabel;

    const css = `
#${ID}{
  background:linear-gradient(180deg,#e4ddc9 0%,#d8d0ba 10%,#d2c9b1 86%,#c5bba0 100%);
  color:#000;
  font-family:Geneva,'Courier New',monospace;
  user-select:none;
}
#${ID} .chassis-svg{
  position:absolute;
  inset:0;
  width:794px;
  height:1123px;
  pointer-events:none;
}
/* Recessed 1-bit monochrome CRT aperture (722 x 996) */
#${ID} .crt-bezel-well{
  position:absolute;
  left:36px;
  top:38px;
  width:722px;
  height:996px;
  border-radius:18px;
  background:#000;
  padding:3px;
  box-shadow:inset 0 0 0 2px #000, 0 1px 0 #ebe5d5;
  overflow:hidden;
}
#${ID} .crt-screen{
  position:relative;
  width:100%;
  height:100%;
  border-radius:15px;
  overflow:hidden;
  background:#f4f5f0;
  color:#000;
}
#${ID}.phosphor-invert .crt-screen{
  filter:invert(1);
}
#${ID} .desktop-dither{
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  pointer-events:none;
}

/* Classic 22px 1-Bit Menu Bar */
#${ID} .menubar{
  position:absolute;
  left:0;
  right:0;
  top:0;
  height:22px;
  background:#f4f5f0;
  border-bottom:2px solid #000;
  display:flex;
  justify-content:space-between;
  align-items:center;
  padding:0 12px;
  z-index:50;
  font-family:Chicago,Geneva,'Courier New',monospace;
  font-size:11.5px;
  font-weight:700;
  letter-spacing:0.01em;
}
#${ID} .menu-left{
  display:flex;
  align-items:center;
  gap:2px;
}
#${ID} .menu-glyph{
  font-size:12px;
  padding:1px 6px 1px 2px;
  line-height:1;
}
#${ID} .menu-item{
  padding:2px 7px;
  line-height:1.1;
}
#${ID} .menu-btn{
  all:unset;
  cursor:pointer;
  padding:2px 7px;
  line-height:1.1;
  font-family:inherit;
  font-size:inherit;
  font-weight:700;
}
#${ID} .menu-btn:hover,
#${ID}.phosphor-invert .menu-btn{
  background:#000;
  color:#f4f5f0;
}
#${ID} .menu-right{
  font-family:Monaco,'Courier New',monospace;
  font-size:10px;
  font-weight:700;
  display:flex;
  align-items:center;
  gap:6px;
}
#${ID} .ram-pill{
  border:1px solid #000;
  padding:0 5px;
  line-height:14px;
  background:#f4f5f0;
}

/* Right-hand Desktop Icons */
#${ID} .desk-icon{
  position:absolute;
  right:6px;
  width:64px;
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:3px;
  z-index:5;
  cursor:pointer;
}
#${ID} .desk-icon .icon-plate{
  background:#f4f5f0;
  border:1px solid #000;
  padding:2px;
  box-shadow:1px 1px 0 #000;
  line-height:0;
}
#${ID} .desk-icon .icon-lbl{
  background:#f4f5f0;
  border:1px solid #000;
  padding:1px 4px;
  font-family:Geneva,'Courier New',monospace;
  font-size:9px;
  font-weight:700;
  line-height:1.15;
  white-space:nowrap;
}
#${ID} .desk-icon:active .icon-lbl,
#${ID} .desk-icon.sel .icon-lbl{
  background:#000;
  color:#f4f5f0;
}

/* 1-Bit System 1.x Windows */
#${ID} .win{
  position:absolute;
  background:#f4f5f0;
  border:1.5px solid #000;
  box-shadow:2px 2px 0 #000;
  display:flex;
  flex-direction:column;
  overflow:hidden;
  cursor:default;
}
#${ID} .win.is-active{
  box-shadow:3px 3px 0 #000;
}
#${ID} .tbar{
  position:relative;
  height:20px;
  flex:0 0 20px;
  border-bottom:1.5px solid #000;
  background-color:#f4f5f0;
  /* 6 crisp horizontal 1px pinstripes at y=3,5,8,10,13,15 */
  background-image:repeating-linear-gradient(
    90deg,
    #000 0px,
    #000 1px,
    #f4f5f0 1px,
    #f4f5f0 2px
  );
  display:flex;
  align-items:center;
  justify-content:center;
  cursor:pointer;
}
/* Mask top/bottom & stripe gaps so exactly 6 horizontal 1px pinstripes show */
#${ID} .tbar::before{
  content:"";
  position:absolute;
  inset:0;
  background:linear-gradient(
    180deg,
    #f4f5f0 0px, #f4f5f0 3px,
    transparent 3px, transparent 4px,
    #f4f5f0 4px, #f4f5f0 5px,
    transparent 5px, transparent 6px,
    #f4f5f0 6px, #f4f5f0 8px,
    transparent 8px, transparent 9px,
    #f4f5f0 9px, #f4f5f0 10px,
    transparent 10px, transparent 11px,
    #f4f5f0 11px, #f4f5f0 13px,
    transparent 13px, transparent 14px,
    #f4f5f0 14px, #f4f5f0 15px,
    transparent 15px, transparent 16px,
    #f4f5f0 16px, #f4f5f0 20px
  );
  pointer-events:none;
}
/* Active window gets solid 1-bit black 6-pinstripes */
#${ID} .win.is-active .tbar{
  background-image:none;
  background-color:#000;
}
#${ID} .tpad{
  position:relative;
  z-index:2;
  background:#f4f5f0;
  padding:0 8px;
  font-family:Chicago,Geneva,'Courier New',monospace;
  font-size:10.5px;
  font-weight:700;
  line-height:16px;
  letter-spacing:0.01em;
  white-space:nowrap;
  max-width:calc(100% - 56px);
  overflow:hidden;
  text-overflow:ellipsis;
}
#${ID} .tbox{
  position:absolute;
  top:3px;
  z-index:2;
  width:15px;
  height:13px;
  background:#f4f5f0;
  display:flex;
  align-items:center;
  justify-content:center;
}
#${ID} .tbox > i{
  display:block;
  width:11px;
  height:11px;
  border:1px solid #000;
  background:#f4f5f0;
  position:relative;
}
#${ID} .close-box{left:6px}
#${ID} .zoom-box{right:6px}
#${ID} .zoom-box > i > b{
  position:absolute;
  left:0;
  top:0;
  width:6px;
  height:6px;
  border-right:1px solid #000;
  border-bottom:1px solid #000;
}

/* Window body + 15px 1-bit scrollbars */
#${ID} .wframe{
  position:relative;
  flex:1 1 auto;
  display:grid;
  grid-template-columns:1fr 15px;
  grid-template-rows:1fr 15px;
  min-height:0;
  overflow:hidden;
}
#${ID} .wframe.no-hscroll{
  grid-template-rows:1fr;
}
#${ID} .wbody{
  grid-column:1;
  grid-row:1;
  overflow:hidden;
  background:#f4f5f0;
  user-select:text;
}
#${ID} .vscroll{
  grid-column:2;
  grid-row:1;
  border-left:1px solid #000;
  display:flex;
  flex-direction:column;
  background:#f4f5f0;
}
#${ID} .sbtn{
  width:14px;
  height:14px;
  flex:0 0 14px;
  display:flex;
  align-items:center;
  justify-content:center;
  font-size:8px;
  line-height:1;
  background:#f4f5f0;
  color:#000;
}
#${ID} .sbtn.up{border-bottom:1px solid #000}
#${ID} .sbtn.dn{border-top:1px solid #000}
#${ID} .sbtn.lf{border-right:1px solid #000;border-left:1px solid #000}
#${ID} .sbtn.rt{border-left:1px solid #000;border-right:1px solid #000}
#${ID} .strack,
#${ID} .htrack{
  position:relative;
  flex:1 1 auto;
  background-image:radial-gradient(#000 0.75px, #f4f5f0 0.75px);
  background-size:3px 3px;
}
#${ID} .sthumb{
  position:absolute;
  left:1px;
  width:12px;
  height:18px;
  background:#f4f5f0;
  border:1px solid #000;
}
#${ID} .hscroll{
  grid-column:1 / span 2;
  grid-row:2;
  border-top:1px solid #000;
  display:flex;
  align-items:center;
  background:#f4f5f0;
  height:15px;
}
#${ID} .hstat{
  padding:0 6px;
  font-family:Monaco,'Courier New',monospace;
  font-size:8.5px;
  font-weight:700;
  white-space:nowrap;
  background:#f4f5f0;
}
#${ID} .hthumb{
  position:absolute;
  top:1px;
  width:22px;
  height:11px;
  background:#f4f5f0;
  border:1px solid #000;
}
#${ID} .grow-box{
  width:15px;
  height:14px;
  flex:0 0 15px;
  display:flex;
  align-items:center;
  justify-content:center;
  background:#f4f5f0;
}
#${ID} .grow-box > i{
  width:9px;
  height:9px;
  border:1px solid #000;
  box-shadow:-2px -2px 0 #f4f5f0, -2px -2px 0 1px #000;
  transform:translate(1px,1px);
}

/* Window 1: ReadMe — Candidate Profile */
#${ID} .subbar{
  height:18px;
  border-bottom:1px solid #000;
  padding:0 9px;
  display:flex;
  justify-content:space-between;
  align-items:center;
  font-family:Monaco,'Courier New',monospace;
  font-size:8.8px;
  background:#f4f5f0;
}
#${ID} .profile-grid{
  display:grid;
  grid-template-columns:58px minmax(0,1fr);
  gap:10px;
  padding:7px 10px 5px;
  align-items:start;
}
#${ID} .profile-main{
  min-width:0;
}
#${ID} .portrait-wrap{
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:3px;
}
#${ID} .cand-name{
  font-family:Chicago,Geneva,'Courier New',monospace;
  font-size:18.5px;
  font-weight:700;
  line-height:1.08;
  letter-spacing:-0.01em;
  display:-webkit-box;
  -webkit-line-clamp:2;
  -webkit-box-orient:vertical;
  overflow:hidden;
  word-break:break-word;
}
#${ID} .role-line{
  margin-top:3px;
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:5px;
}
#${ID} .role-badge{
  background:#000;
  color:#f4f5f0;
  padding:1.5px 6px;
  font-size:9.8px;
  font-weight:700;
  line-height:1.22;
  display:-webkit-box;
  -webkit-line-clamp:2;
  -webkit-box-orient:vertical;
  overflow:hidden;
}
#${ID} .contact-row{
  margin-top:3.5px;
  font-family:Monaco,'Courier New',monospace;
  font-size:9px;
  line-height:1.26;
  border-top:1px dotted #000;
  border-bottom:1px dotted #000;
  padding:2px 0;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}
#${ID} .summary-p{
  margin-top:3.5px;
  font-size:10px;
  line-height:1.3;
  display:-webkit-box;
  -webkit-line-clamp:3;
  -webkit-box-orient:vertical;
  overflow:hidden;
}

/* Window 2: Experience.doc */
#${ID} .doc-ruler{
  height:20px;
  border-bottom:1px solid #000;
  background:#f4f5f0;
  position:relative;
  overflow:hidden;
}
#${ID} .doc-page{
  padding:7px 11px 6px;
  display:flex;
  flex-direction:column;
}
#${ID} .exp-spacious .doc-page{gap:10px}
#${ID} .exp-balanced .doc-page{gap:6px}
#${ID} .exp-compact .doc-page{gap:3.5px}

#${ID} .hl-card{
  border:1.5px solid #000;
  box-shadow:1px 1px 0 #000;
  padding:5px 7px;
  background:#f4f5f0;
}
#${ID} .hl-top{
  display:flex;
  justify-content:space-between;
  align-items:baseline;
  gap:6px;
  flex-wrap:wrap;
}
#${ID} .hl-left{
  display:flex;
  align-items:baseline;
  gap:5px;
  flex-wrap:wrap;
}
#${ID} .inv-tag{
  background:#000;
  color:#f4f5f0;
  font-family:Monaco,'Courier New',monospace;
  font-size:8.2px;
  font-weight:700;
  padding:1px 4px;
  letter-spacing:0.04em;
}
#${ID} .hl-name{
  font-size:11.2px;
  font-weight:700;
}
#${ID} .hl-role{
  font-size:9.8px;
}
#${ID} .hl-meta{
  display:flex;
  align-items:center;
  gap:4px;
  font-family:Monaco,'Courier New',monospace;
  font-size:8.6px;
}
#${ID} .meta-chip{
  border:1px solid #000;
  padding:0 3px;
  line-height:1.25;
}
#${ID} .when-pill{
  font-family:Monaco,'Courier New',monospace;
  font-size:9px;
  font-weight:700;
  white-space:nowrap;
}
#${ID} .hl-what{
  margin-top:2px;
  font-size:9.8px;
  line-height:1.28;
}
#${ID} .cmd-pill{
  font-family:Monaco,'Courier New',monospace;
  font-size:8.6px;
  border:1px solid #000;
  padding:0 4px;
  background:#f4f5f0;
}
#${ID} .hl-list{
  margin-top:2px;
  font-size:9px;
  line-height:1.25;
  display:-webkit-box;
  -webkit-line-clamp:2;
  -webkit-box-orient:vertical;
  overflow:hidden;
}

#${ID} .job-row{
  border-bottom:1px dotted #000;
  padding-bottom:4px;
}
#${ID} .exp-compact .job-row{
  padding-bottom:2.5px;
}
#${ID} .job-row:last-of-type{
  border-bottom:none;
}
#${ID} .job-head{
  display:flex;
  justify-content:space-between;
  align-items:baseline;
  gap:8px;
}
#${ID} .job-org-wrap{
  font-size:10.3px;
  line-height:1.24;
  min-width:0;
}
#${ID} .exp-compact .job-org-wrap{
  font-size:9.4px;
  line-height:1.18;
}
#${ID} .job-org{
  font-weight:700;
}
#${ID} .job-notes{
  margin-top:1.5px;
  font-size:9.4px;
  line-height:1.25;
  padding-left:6px;
  display:-webkit-box;
  -webkit-line-clamp:2;
  -webkit-box-orient:vertical;
  overflow:hidden;
}
#${ID} .exp-compact .job-notes{
  font-size:8.7px;
  -webkit-line-clamp:1;
}
#${ID} .eof-mark{
  margin-top:2px;
  font-family:Monaco,'Courier New',monospace;
  font-size:8.5px;
  letter-spacing:0.04em;
}
#${ID} .empty-doc{
  padding:18px 6px;
  font-family:Monaco,'Courier New',monospace;
  font-size:10px;
}
#${ID} .cursor-bar{
  font-weight:700;
}

/* Window 3: Get Info: System & Stack */
#${ID} .info-pad{
  padding:6px 8px;
}
#${ID} .info-top{
  display:flex;
  align-items:center;
  gap:7px;
  border-bottom:1px solid #000;
  padding-bottom:5px;
  margin-bottom:5px;
}
#${ID} .info-meta{
  font-size:9.2px;
  line-height:1.28;
}
#${ID} .prim-badge{
  background:#000;
  color:#f4f5f0;
  padding:0 5px;
  font-family:Monaco,'Courier New',monospace;
  font-size:9px;
  font-weight:700;
}
#${ID} .st-group{
  margin-bottom:5px;
}
#${ID} .st-label{
  font-family:Monaco,'Courier New',monospace;
  font-size:8.5px;
  font-weight:700;
  text-transform:uppercase;
  letter-spacing:0.05em;
  margin-bottom:2px;
}
#${ID} .st-chips{
  display:flex;
  flex-wrap:wrap;
  gap:3px;
}
#${ID} .chip{
  border:1px solid #000;
  background:#f4f5f0;
  box-shadow:1px 1px 0 #000;
  padding:0.5px 4px;
  font-size:8.8px;
  line-height:1.22;
}

/* Window 4: Scrapbook / Proof & Languages */
#${ID} .scrap-pad{
  padding:6px 8px;
  display:flex;
  flex-direction:column;
  gap:5px;
}
#${ID} .sc-sec{
  display:flex;
  flex-direction:column;
  gap:2.5px;
}
#${ID} .sc-hdr{
  background:#000;
  color:#f4f5f0;
  padding:1px 5px;
  font-family:Monaco,'Courier New',monospace;
  font-size:8.3px;
  font-weight:700;
  letter-spacing:0.05em;
}
#${ID} .sc-item{
  font-size:9.2px;
  line-height:1.26;
}
#${ID} .mono-dim{
  font-family:Monaco,'Courier New',monospace;
  font-size:8.5px;
}
#${ID} .lang-badges{
  display:flex;
  flex-wrap:wrap;
  gap:4px;
  margin-top:1px;
}
#${ID} .lang-pill{
  border:1px solid #000;
  padding:1px 5px;
  font-size:8.9px;
  line-height:1.22;
  background:#f4f5f0;
  box-shadow:1px 1px 0 #000;
}
#${ID} .lang-pill i{
  font-style:normal;
}
#${ID} .lang-plain{
  font-family:Monaco,'Courier New',monospace;
  font-size:8.3px;
  margin-top:1px;
}

/* Bottom Bezel Adhesive Paper Floppy Label */
#${ID} .floppy-sticker{
  position:absolute;
  left:184px;
  top:1053px;
  width:288px;
  height:56px;
  background:#f7f3e6;
  border:1px solid #7d745e;
  border-radius:3px;
  box-shadow:0 1px 2px rgba(40,34,22,0.28), inset 0 0 0 1px #fffdf5;
  overflow:hidden;
  padding:0;
  transform:rotate(-0.35deg);
}
#${ID} .sticker-stripe{
  height:12px;
  background:linear-gradient(90deg,#b83a28 0%,#b83a28 24%,#1d1b18 24%,#1d1b18 100%);
  color:#f7f3e6;
  font-family:Monaco,'Courier New',monospace;
  font-size:7.6px;
  font-weight:700;
  letter-spacing:0.07em;
  padding:0 6px;
  display:flex;
  justify-content:space-between;
  align-items:center;
}
#${ID} .sticker-body{
  padding:3px 7px 2px;
  font-family:Monaco,'Courier New',monospace;
  font-size:8.4px;
  line-height:1.32;
  color:#1a1814;
  background-image:repeating-linear-gradient(
    180deg,
    transparent 0px,
    transparent 13px,
    rgba(130,120,98,0.28) 13px,
    rgba(130,120,98,0.28) 14px
  );
}
#${ID} .sticker-row{
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}

@media print{
  #${ID}.phosphor-invert .crt-screen{filter:none!important}
}
`;

    const body = `
  <!-- Molded Putty-Beige ABS Workstation Chassis, Chamfered CRT Aperture & 400K Floppy Bay -->
  <svg class="chassis-svg" viewBox="0 0 794 1123" width="794" height="1123" shape-rendering="crispEdges" aria-hidden="true">
    <!-- Outer molded case bevel & seam groove -->
    <rect x="1" y="1" width="792" height="1121" fill="none" stroke="#eee8d8" stroke-width="2"/>
    <rect x="8" y="8" width="778" height="1107" rx="10" fill="none" stroke="#9e947b" stroke-width="1"/>
    <rect x="9" y="9" width="776" height="1105" rx="9" fill="none" stroke="#e6dfd0" stroke-width="1"/>

    <!-- Top housing subtle cooling vents -->
    <g fill="#8c826a">
      <rect x="634" y="15" width="3" height="8"/>
      <rect x="642" y="15" width="3" height="8"/>
      <rect x="650" y="15" width="3" height="8"/>
      <rect x="658" y="15" width="3" height="8"/>
      <rect x="666" y="15" width="3" height="8"/>
      <rect x="674" y="15" width="3" height="8"/>
      <rect x="682" y="15" width="3" height="8"/>
      <rect x="690" y="15" width="3" height="8"/>
      <rect x="698" y="15" width="3" height="8"/>
      <rect x="706" y="15" width="3" height="8"/>
      <rect x="714" y="15" width="3" height="8"/>
      <rect x="722" y="15" width="3" height="8"/>
      <rect x="730" y="15" width="3" height="8"/>
      <rect x="738" y="15" width="3" height="8"/>
    </g>

    <!-- 4-sided 3D chamfered CRT bezel recess (outer 22,24..772,1047 -> inner 36,38..758,1034) -->
    <!-- Top chamfer (darkest overhead shadow) -->
    <polygon points="22,24 772,24 758,38 36,38" fill="#9c9278"/>
    <!-- Left chamfer -->
    <polygon points="22,24 36,38 36,1034 22,1047" fill="#b7ad93"/>
    <!-- Right chamfer -->
    <polygon points="772,24 772,1047 758,1034 758,38" fill="#c2b89e"/>
    <!-- Bottom chamfer (upward-facing ABS catchlight) -->
    <polygon points="36,1034 758,1034 772,1047 22,1047" fill="#e6dfd0"/>
    <!-- Crisp miter corner lines -->
    <line x1="22" y1="24" x2="36" y2="38" stroke="#7d745d" stroke-width="1"/>
    <line x1="772" y1="24" x2="758" y2="38" stroke="#7d745d" stroke-width="1"/>
    <line x1="22" y1="1047" x2="36" y2="1034" stroke="#aba187" stroke-width="1"/>
    <line x1="772" y1="1047" x2="758" y2="1034" stroke="#aba187" stroke-width="1"/>
    <rect x="22" y="24" width="750" height="1023" rx="6" fill="none" stroke="#857b63" stroke-width="1"/>

    <!-- Chin divider groove -->
    <line x1="22" y1="1048" x2="772" y2="1048" stroke="#998f76" stroke-width="1"/>

    <!-- Left Debossed Square Badge Recess (6-stripe geometric pixel square — NO fruit trademark) -->
    <rect x="38" y="1062" width="36" height="36" rx="3" fill="#c3b99e" stroke="#8b8168" stroke-width="1"/>
    <line x1="39" y1="1097" x2="73" y2="1097" stroke="#eae3d3" stroke-width="1"/>
    <line x1="73" y1="1063" x2="73" y2="1097" stroke="#eae3d3" stroke-width="1"/>
    <!-- 6-stripe geometric pixel square -->
    <rect x="47" y="1071" width="18" height="3" fill="#5da344"/>
    <rect x="47" y="1074" width="18" height="3" fill="#e2b524"/>
    <rect x="47" y="1077" width="18" height="3" fill="#dc7826"/>
    <rect x="47" y="1080" width="18" height="3" fill="#c73c2c"/>
    <rect x="47" y="1083" width="18" height="3" fill="#7c4989"/>
    <rect x="47" y="1086" width="18" height="3" fill="#2f76b3"/>
    <rect x="47" y="1071" width="18" height="18" fill="none" stroke="#4a4437" stroke-width="1"/>

    <!-- Debossed model legend & vertical cooling louvers on chin -->
    <text x="84" y="1077" font-family="Geneva, 'Courier New', monospace" font-size="8.5" font-weight="700" letter-spacing="0.6" fill="#6b624e">DESKTOP 128K</text>
    <text x="84" y="1089" font-family="Monaco, 'Courier New', monospace" font-size="7.2" fill="#7c725c">400K WORKSTATION</text>
    <g fill="#877d65">
      <rect x="84" y="1095" width="3" height="11"/>
      <rect x="91" y="1095" width="3" height="11"/>
      <rect x="98" y="1095" width="3" height="11"/>
      <rect x="105" y="1095" width="3" height="11"/>
      <rect x="112" y="1095" width="3" height="11"/>
      <rect x="119" y="1095" width="3" height="11"/>
      <rect x="126" y="1095" width="3" height="11"/>
      <rect x="133" y="1095" width="3" height="11"/>
      <rect x="140" y="1095" width="3" height="11"/>
      <rect x="147" y="1095" width="3" height="11"/>
      <rect x="154" y="1095" width="3" height="11"/>
      <rect x="161" y="1095" width="3" height="11"/>
    </g>

    <!-- Right Recessed Horizontal 3.5" / 400K Floppy Drive Slot + Manual Eject Pinhole -->
    <rect x="492" y="1058" width="264" height="44" rx="4" fill="#c1b79c" stroke="#857b63" stroke-width="1"/>
    <line x1="493" y1="1101" x2="755" y2="1101" stroke="#ebe4d4" stroke-width="1"/>
    <!-- Stepped inner bezel recess -->
    <rect x="504" y="1069" width="218" height="20" rx="2" fill="#afa58b" stroke="#786f58" stroke-width="1"/>
    <!-- Sculpted center finger notch -->
    <rect x="576" y="1064" width="74" height="30" rx="4" fill="#9c9278" stroke="#786f58" stroke-width="1"/>
    <line x1="578" y1="1093" x2="648" y2="1093" stroke="#dfd8c6" stroke-width="1"/>
    <!-- Deep dark 3.5" floppy insertion aperture -->
    <rect x="512" y="1076" width="202" height="7" fill="#1b1916"/>
    <rect x="514" y="1077" width="198" height="1" fill="#464139"/>
    <rect x="512" y="1083" width="202" height="1" fill="#e7e0cf"/>
    <!-- Drive activity LED lens -->
    <rect x="516" y="1062" width="8" height="3" fill="#6b5335" stroke="#4b3a24" stroke-width="1"/>
    <!-- Manual Eject Pinhole on right -->
    <circle cx="739" cy="1080" r="5" fill="#aba187" stroke="#7c735c" stroke-width="1"/>
    <circle cx="739" cy="1080" r="2.2" fill="#181613"/>
  </svg>

  <!-- Inner 1-Bit Monochrome CRT Glass (722 x 996) -->
  <div class="crt-bezel-well">
    <div class="crt-screen">
      <!-- Crisp 2x2 pixel checkerboard 1-bit dithered desktop pattern -->
      <svg class="desktop-dither" viewBox="0 0 716 990" width="716" height="990" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">
        <defs>
          <pattern id="${ID}-checker" width="2" height="2" patternUnits="userSpaceOnUse">
            <rect width="2" height="2" fill="#f4f5f0"/>
            <rect x="0" y="0" width="1" height="1" fill="#000"/>
            <rect x="1" y="1" width="1" height="1" fill="#000"/>
          </pattern>
        </defs>
        <rect width="716" height="990" fill="url(#${ID}-checker)"/>
      </svg>

      <!-- Top 22px Classic 1-Bit Menu Bar -->
      <header class="menubar">
        <div class="menu-left">
          <span class="menu-glyph" aria-hidden="true">❖</span>
          <span class="menu-item">File</span>
          <span class="menu-item">Edit</span>
          <span class="menu-item">View</span>
          <button type="button" class="menu-btn" data-action="invert-crt" title="Toggle Invert 1-Bit Phosphor">Special</button>
        </div>
        <div class="menu-right">
          <span class="ram-pill">128K RAM · 400K</span>
          <span>${esc(spanLabel)}</span>
        </div>
      </header>

      <!-- Right-Edge 1-Bit Desktop Icons -->
      <div class="desk-icon sel" style="top:34px" data-focus-win="w1">
        <div class="icon-plate">${diskIconSvg()}</div>
        <span class="icon-lbl">CV_Disk</span>
      </div>
      <div class="desk-icon" style="top:110px" data-focus-win="w3">
        <div class="icon-plate">${stackIconSvg()}</div>
        <span class="icon-lbl">Stack</span>
      </div>
      <div class="desk-icon" style="bottom:14px" data-focus-win="w4">
        <div class="icon-plate">${trashIconSvg()}</div>
        <span class="icon-lbl">Trash</span>
      </div>

      <!-- Window 1: ReadMe — Candidate Profile -->
      <article class="win is-active" data-win="w1" style="left:10px;top:30px;width:624px;height:202px;z-index:24">
        ${renderTitleBar('ReadMe — Candidate Profile')}
        <div class="wframe">
          <div class="wbody">
            <div class="subbar">
              <span>System 1.1 · Read-Only Profile</span>
              <span>${locSummary ? esc(locSummary) : 'Local Workstation'}</span>
            </div>
            <div class="profile-grid">
              <div class="portrait-wrap">
                ${happyWorkstationSvg(monogram)}
              </div>
              <div class="profile-main">
                <h1 class="cand-name">${esc(view.name || '—')}</h1>
                ${view.role ? `<div class="role-line"><span class="role-badge">${esc(view.role)}</span></div>` : ''}
                ${contact ? `<div class="contact-row">${esc(contact)}</div>` : ''}
                ${view.summary ? `<p class="summary-p">${esc(view.summary)}</p>` : ''}
              </div>
            </div>
          </div>
          ${renderVScroll(6)}
          ${renderHScroll('128K OK', 12)}
        </div>
      </article>

      <!-- Window 2: Experience.doc -->
      <article class="win ${densityClass}" data-win="w2" style="left:16px;top:241px;width:624px;height:449px;z-index:23">
        ${renderTitleBar('Experience.doc')}
        <div class="wframe">
          <div class="wbody">
            <!-- Word-processor 1-bit pixel tab & margin ruler (0..5) -->
            <div class="doc-ruler" aria-hidden="true">
              <svg viewBox="0 0 606 20" width="606" height="20" shape-rendering="crispEdges">
                <polygon points="10,2 15,5 10,8" fill="#000"/>
                <polygon points="94,7 98,2 102,7" fill="#000"/>
                <polygon points="254,7 258,2 262,7" fill="#000"/>
                <polygon points="588,2 583,5 588,8" fill="#000"/>
                ${rulerTicks.join('')}
              </svg>
            </div>
            <div class="doc-page">
              ${highlightHtml}
              ${jobsHtml}
              ${visibleJobs.length || h ? `<div class="eof-mark">§ End of Experience.doc (${jobs.length} role${jobs.length === 1 ? '' : 's'}${h ? ' + 1 featured system' : ''}) <span class="cursor-bar">▏</span></div>` : ''}
            </div>
          </div>
          ${renderVScroll(18)}
          ${renderHScroll(`Ln ${Math.max(1, totalEntries)} · Write.doc`, 28)}
        </div>
      </article>

      <!-- Window 3: Get Info: System & Stack -->
      <article class="win" data-win="w3" style="left:10px;top:700px;width:310px;height:278px;z-index:22">
        ${renderTitleBar('Get Info: System & Stack')}
        <div class="wframe no-hscroll">
          <div class="wbody info-pad">
            <div class="info-top">
              ${miniChipSvg()}
              <div class="info-meta">
                <div><b>Primary:</b> ${view.stack.primary ? `<span class="prim-badge">${esc(view.stack.primary)}</span>` : '<span>Standard</span>'}</div>
                <div><b>Modules:</b> ${stackAll.length} indexed on CV_Disk</div>
              </div>
            </div>
            ${stackGroupsHtml}
          </div>
          ${renderVScroll(8)}
        </div>
      </article>

      <!-- Window 4: Scrapbook / Proof & Languages -->
      <article class="win" data-win="w4" style="left:328px;top:700px;width:312px;height:278px;z-index:21">
        ${renderTitleBar('Scrapbook / Proof & Languages')}
        <div class="wframe">
          <div class="wbody scrap-pad">
            <div class="sc-sec">
              <div class="sc-hdr">VERIFIED PROOF</div>
              ${proofsHtml}
            </div>
            ${eduHtml}
            <div class="sc-sec">
              <div class="sc-hdr">LANGUAGES &amp; LOCALE</div>
              ${langsBadgesHtml}
            </div>
          </div>
          ${renderVScroll(10)}
          ${renderHScroll(`Card 1 / ${Math.max(1, proofs.length + edu.length + 1)}`, 8)}
        </div>
      </article>
    </div>
  </div>

  <!-- Pasted Adhesive Paper Floppy Label on Bottom Putty-Beige Bezel -->
  <div class="floppy-sticker">
    <div class="sticker-stripe">
      <span>400K MICRODISK</span>
      <span>SYSTEM 1.1 · I/O LABEL</span>
    </div>
    <div class="sticker-body">
      <div class="sticker-row"><b>${esc(stickerLine1)}</b></div>
      <div class="sticker-row">${esc(stickerLine2)}</div>
    </div>
  </div>
`;

    const script = `(function(){
  var root = document.getElementById('${ID}');
  if (!root) return;
  var wins = [].slice.call(root.querySelectorAll('.win'));
  var icons = [].slice.call(root.querySelectorAll('.desk-icon'));
  var topZ = 30;
  function focusWin(target) {
    if (!target) return;
    topZ += 1;
    target.style.zIndex = String(topZ);
    wins.forEach(function(w) {
      w.classList.toggle('is-active', w === target);
    });
  }
  wins.forEach(function(w) {
    w.addEventListener('click', function() {
      focusWin(w);
    });
  });
  icons.forEach(function(ic) {
    ic.addEventListener('click', function() {
      icons.forEach(function(o) { o.classList.toggle('sel', o === ic); });
      var key = ic.getAttribute('data-focus-win');
      if (!key) return;
      var match = root.querySelector('.win[data-win="' + key + '"]');
      focusWin(match);
    });
  });
  var specialBtn = root.querySelector('[data-action="invert-crt"]');
  if (specialBtn) {
    specialBtn.addEventListener('click', function(ev) {
      ev.stopPropagation();
      var inv = root.classList.toggle('phosphor-invert');
      specialBtn.textContent = inv ? 'Special ●' : 'Special';
    });
  }
})();`;

    return wrapFragment({
      id: ID,
      name: this.name,
      formula: this.formula,
      view,
      css,
      body,
      script,
    });
  },
};
