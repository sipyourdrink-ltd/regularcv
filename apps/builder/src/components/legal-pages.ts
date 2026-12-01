import { sydIconSvg } from "../icons.js";
import sharedLegal from "../shared-legal.json";

interface LegalSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

interface LegalLocaleDoc {
  title: string;
  updatedLabel: string;
  summary: string;
  sections: LegalSection[];
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatText(raw: string): string {
  return escapeHtml(raw).replace(
    /hey@sipyourdrink\.ltd/g,
    '<a href="mailto:hey@sipyourdrink.ltd">hey@sipyourdrink.ltd</a>',
  );
}

function renderLegalDoc(container: HTMLElement, loc: LegalLocaleDoc): void {
  const sectionsHtml = loc.sections
    .map((sec) => {
      const paras = (sec.paragraphs ?? [])
        .map((p) => `<p>${formatText(p)}</p>`)
        .join("\n      ");
      const bullets =
        sec.bullets && sec.bullets.length > 0
          ? `\n      <ul>\n        ${sec.bullets.map((b) => `<li>${formatText(b)}</li>`).join("\n        ")}\n      </ul>`
          : "";
      return `<section id="${escapeHtml(sec.id)}">
      <h2>${escapeHtml(sec.heading)}</h2>
      ${paras}${bullets}
    </section>`;
    })
    .join("\n      ");

  container.innerHTML = `
    <div class="card legal-card">
      <h1>${escapeHtml(loc.title)}</h1>
      <p class="muted" style="margin:0 0 12px;font-size:13px">${escapeHtml(loc.updatedLabel)}</p>
      ${sectionsHtml}
      <p style="margin-top:16px"><a class="btn" href="/" data-route="/">${sydIconSvg("arrow-left", 14)} Back to builder</a></p>
    </div>
  `;
}

export function renderPrivacyPage(container: HTMLElement): void {
  renderLegalDoc(container, sharedLegal.privacy.locales.en as LegalLocaleDoc);
}

export function renderTermsPage(container: HTMLElement): void {
  renderLegalDoc(container, sharedLegal.terms.locales.en as LegalLocaleDoc);
}
