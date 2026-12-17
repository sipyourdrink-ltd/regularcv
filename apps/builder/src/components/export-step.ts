import { translate, ui, message } from "../i18n.js";
import type { CVView, TemplateMeta } from "@regularcv/schema";
import { fetchSession, forgetSession, requestMagicLink } from "../api.js";
import { sydIconSvg } from "../icons.js";
import {
  getTurnstileSiteKey,
  mountTurnstileWidget,
  turnstileErrorMessage,
  type TurnstileWidgetHandle,
} from "../turnstile.js";

export interface ExportStepProps {
  view: CVView;
  templates: TemplateMeta[];
  selectedId: string;
  seed: number;
  onBackToGallery(): void;
  onForgotten(): void;
}

/** Appended to the email hint only when this build has a Turnstile site key. */
const turnstileHintHtml = () =>
  ui(' When you send it, Cloudflare Turnstile runs a bot check in your browser. It is usually invisible; if Cloudflare is unsure, it may ask you to tick a box (see <a href="/privacy" data-route="/privacy">Privacy</a>).');

/**
 * Step 4 (in-builder): Request a single-use download link to unlock clean downloads.
 * Returns a cleanup that removes the Turnstile widget (a no-op when Turnstile is off).
 */
export function renderRequestLinkStep(container: HTMLElement, props: ExportStepProps): () => void {
  container.innerHTML = "";
  const selected = props.templates.find((t) => t.id === props.selectedId) ?? props.templates[0];
  const siteKey = getTurnstileSiteKey();

  const card = document.createElement("div");
  card.className = "card";
  card.innerHTML = ui`
    <h1>Send your download link</h1>
    <p class="muted">
      Previewing is free without an account. To download clean, unwatermarked files
      (self-contained HTML, JSON Resume, and a reproducible export file), enter your email and we will send a single-use download link valid for 15 minutes.
    </p>
    <div class="banner" style="margin-bottom:14px">
      <strong>Selected layout:</strong> <span id="aj-sel-name"></span> &middot;
      <strong>Stored for:</strong> 24 hours (or deleted immediately via <em>Forget me</em>).
    </div>
    <form id="aj-link-form" novalidate style="max-width:460px">
      <div class="field">
        <label class="field-label" for="aj-email">Email address for your download link</label>
        <input
          type="email"
          id="aj-email"
          required
          placeholder="you@example.com"
          autocomplete="email"
          aria-describedby="aj-email-hint aj-email-err"
        />
        <div id="aj-email-err" class="field-err" role="alert" hidden></div>
        <p id="aj-email-hint" class="field-hint">
          <strong>Why an email?</strong> It lets us limit abuse per address without an account: one message with a one-time link (valid 15 minutes). Your draft is kept 24 hours so the link works, and <em>Forget me</em> deletes it at once.${siteKey ? turnstileHintHtml() : ""}
        </p>
      </div>
      <div id="aj-turnstile-host" aria-hidden="true"></div>
      <div class="row-actions">
        <button type="submit" class="btn primary" id="aj-send-link">Email my download link</button>
        <button type="button" class="btn" id="aj-back-gal">${sydIconSvg("arrow-left", 14)} Back to previews</button>
      </div>
    </form>
    <div id="aj-link-ack" style="margin-top:14px"></div>
    <p class="muted" style="margin-top:14px">
      Already clicked your link? <a href="/download" data-route="/download">Open the Download page</a> &middot;
      <a href="/privacy" data-route="/privacy">Privacy</a>.
    </p>
  `;
  card.querySelector("#aj-sel-name")!.textContent = selected ? selected.name : props.selectedId;
  container.appendChild(card);

  card.querySelector("#aj-back-gal")!.addEventListener("click", () => props.onBackToGallery());

  const form = card.querySelector("#aj-link-form") as HTMLFormElement;
  const emailInput = card.querySelector("#aj-email") as HTMLInputElement;
  const emailErr = card.querySelector("#aj-email-err") as HTMLElement;
  const ack = card.querySelector("#aj-link-ack")!;
  const btn = card.querySelector("#aj-send-link") as HTMLButtonElement;

  const turnstileHost = card.querySelector("#aj-turnstile-host") as HTMLElement;
  let turnstileWidget: TurnstileWidgetHandle | null = null;
  if (siteKey) {
    turnstileWidget = mountTurnstileWidget(turnstileHost, siteKey, {
      onInteractive(shown) {
        ack.innerHTML = shown
          ? ui`<div class="banner" role="status">One more check: tick the box above to send your link.</div>`
          : ui`<div class="banner">Sending single-use link…</div>`;
      },
    });
  }

  const setEmailError = (msg: string | null) => {
    if (msg) {
      emailErr.textContent = msg;
      emailErr.hidden = false;
      emailInput.setAttribute("aria-invalid", "true");
    } else {
      emailErr.textContent = "";
      emailErr.hidden = true;
      emailInput.removeAttribute("aria-invalid");
    }
  };

  emailInput.addEventListener("input", () => {
    if (emailInput.getAttribute("aria-invalid") === "true") {
      setEmailError(null);
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const chosenIds = selected ? [selected.id] : [];
    if (!email) {
      setEmailError(translate("Enter your email address to receive your download link."));
      emailInput.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError(translate("Enter a valid email address (for example, name@example.com)."));
      emailInput.focus();
      return;
    }
    setEmailError(null);
    btn.disabled = true;
    document.querySelectorAll('a[data-language]').forEach(link=>link.setAttribute('aria-disabled','true'));
    ack.innerHTML = ui`<div class="banner">Sending single-use link…</div>`;
    try {
      let turnstileToken: string | undefined;
      if (turnstileWidget) {
        try {
          turnstileToken = await turnstileWidget.execute();
        } catch (err) {
          ack.innerHTML = ui`<div class="banner err" role="alert"></div>`;
          ack.firstElementChild!.textContent = turnstileErrorMessage(err).includes("timed out")
            ? translate("The check timed out before the box was ticked. Try again.")
            : translate("The bot check could not run. Try again or allow challenges.cloudflare.com.");
          return;
        }
      }

      const res = await requestMagicLink(
        email,
        {
          view: props.view,
          templates: chosenIds,
          seed: props.seed,
        },
        turnstileToken,
      );
      ack.innerHTML = ui`<div class="banner ${res.ok ? "ok" : "err"}" role="${res.ok ? "status" : "alert"}"></div>`;
      ack.firstElementChild!.textContent = res.message;
    } catch {
      ack.innerHTML = ui`<div class="banner err" role="alert">Network error while requesting link. Please try again.</div>`;
    } finally {
      turnstileWidget?.reset();
      btn.disabled = false;
      document.querySelectorAll('a[data-language]').forEach(link=>link.removeAttribute('aria-disabled'));
    }
  });

  return () => {
    turnstileWidget?.destroy();
    turnstileWidget = null;
  };
}

/** `/download` route: requires active sign-in link session cookie; serves clean attachments via Worker. */
export async function renderDownloadPage(
  container: HTMLElement,
  templates: TemplateMeta[],
  onForgotten: () => void,
): Promise<void> {
  container.innerHTML = ui`<div class="card"><p class="muted" style="margin:0">Checking download session…</p></div>`;
  const sess = await fetchSession();

  if (!sess.authenticated || !sess.draft) {
    container.innerHTML = ui`
      <div class="card">
        <h1>Download session required</h1>
        <p class="muted">
          Clean exports are unlocked via a single-use sign-in link (valid for 15 minutes; starts a 30-minute download session).
          Your session is missing, expired, or has been forgotten.
        </p>
        <div class="row-actions">
          <a class="btn primary" href="/" data-route="/">Return to builder</a>
        </div>
      </div>
    `;
    return;
  }

  const draft = sess.draft;
  let activeTpl = draft.templates[0] || templates[0]?.id || "";

  const card = document.createElement("div");
  card.className = "card";
  card.innerHTML = ui`
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
      <div>
        <h1>Clean exports unlocked</h1>
        <p class="muted" style="margin-bottom:8px">
          Draft for <strong id="aj-dl-name"></strong> &middot;
          Seed <code class="mono">${draft.seed}</code> &middot;
          Session expires in ~${draft.expiresInMinutes} min &middot;
          ${sess.exportsRemaining ?? 60} exports remaining.
        </p>
      </div>
      <button type="button" class="btn danger" id="aj-forget-btn">Forget me (delete draft &amp; session)</button>
    </div>

    <label class="field" style="max-width:440px;margin-top:8px">
      <span>Choose any public layout for your clean export</span>
      <select id="aj-dl-tpl"></select>
    </label>

    <div class="dl-row">
      <div>
        <strong>Self-contained HTML (clean, no watermark)</strong>
        <div class="muted" style="margin:2px 0 0">Single standalone .html file. Works offline via file://, includes recipe SHA-256 meta tag and A4 print CSS.</div>
      </div>
      <a class="btn primary" id="aj-dl-html" href="#">${sydIconSvg("download-simple", 14)} Download HTML</a>
    </div>

    <div class="dl-row">
      <div>
        <strong>JSON Resume v1 (+ x-cv)</strong>
        <div class="muted" style="margin:2px 0 0">Portable structured resume file for re-importing later or sharing with tools.</div>
      </div>
      <a class="btn" id="aj-dl-json" href="#">${sydIconSvg("download-simple", 14)} Download JSON Resume</a>
    </div>

    <div class="dl-row">
      <div>
        <strong>Deterministic Recipe (.json)</strong>
        <div class="muted" style="margin:2px 0 0">Stores resume + template@version + seed + SHA-256 hash to reproduce the exact same file.</div>
      </div>
      <a class="btn" id="aj-dl-recipe" href="#">${sydIconSvg("download-simple", 14)} Download Recipe</a>
    </div>

    <div class="banner" style="margin-top:12px;margin-bottom:0">
      <strong>Need a PDF?</strong> Download the clean HTML file above, open it locally in Chrome / Safari / Firefox, and press <strong>Cmd+P / Ctrl+P ${sydIconSvg("arrow-right", 12)} Save as PDF</strong> (A4, margins: None, background graphics: On).
    </div>
  `;

  card.querySelector("#aj-dl-name")!.textContent = draft.name || "Your CV";
  const sel = card.querySelector("#aj-dl-tpl") as HTMLSelectElement;
  for (const t of templates) {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = message`${t.name} (${t.kind}${t.area ? ` · ${t.area}` : ""})`;
    if (t.id === activeTpl) opt.selected = true;
    sel.appendChild(opt);
  }

  const dlHtml = card.querySelector("#aj-dl-html") as HTMLAnchorElement;
  const dlJson = card.querySelector("#aj-dl-json") as HTMLAnchorElement;
  const dlRecipe = card.querySelector("#aj-dl-recipe") as HTMLAnchorElement;

  const updateLinks = () => {
    const q = encodeURIComponent(activeTpl);
    const d = encodeURIComponent(draft.draftId);
    dlHtml.href = `/api/export?template=${q}&format=html&draftId=${d}`;
    dlJson.href = `/api/export?template=${q}&format=json&draftId=${d}`;
    dlRecipe.href = `/api/export?template=${q}&format=recipe&draftId=${d}`;
  };
  updateLinks();

  sel.addEventListener("change", () => {
    activeTpl = sel.value;
    updateLinks();
  });

  card.querySelector("#aj-forget-btn")!.addEventListener("click", async () => {
    await forgetSession();
    onForgotten();
  });

  container.innerHTML = "";
  container.append(card);
}
