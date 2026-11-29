/**
 * Server-side preview & clean export renderers.
 * Lives ONLY in the Worker bundle — NEVER shipped in apps/builder static assets!
 */
import { fromView, type CVRecipe, type CVView, type Template } from "@regularcv/schema";
import { renderDocumentHtml } from "@regularcv/templates";
import { sha256Hex } from "./tokens.js";

const TEMPLATE_VERSION = "0.1.0";

function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "cv"
  );
}

/** Deterministic recipe object + sha256 digest of (resume + template@version + seed). */
export async function buildRecipe(
  view: CVView,
  templateId: string,
  seed: number,
): Promise<{ recipe: CVRecipe; sha256: string }> {
  const resume = fromView(view);
  const templateRef = `${templateId}@${TEMPLATE_VERSION}`;
  const canonical = JSON.stringify({
    version: "1",
    template: templateRef,
    seed,
    resume,
  });
  const sha256 = await sha256Hex(canonical);
  return {
    recipe: {
      version: "1",
      template: templateRef,
      seed,
      resume,
      sha256,
    },
    sha256,
  };
}

/** Render watermarked, noindex, print-blocked preview HTML for sandboxed iframe. */
export function renderWatermarkedPreview(
  template: Template,
  view: CVView,
  seed: number,
): string {
  return renderDocumentHtml(template, view, {
    seed,
    mode: "preview",
  });
}

/** Render clean export attachment (html | json | recipe) for an authenticated Magic Link session. */
export async function renderCleanExport(
  template: Template,
  view: CVView,
  seed: number,
  format: "html" | "json" | "recipe",
): Promise<{ body: string; contentType: string; filename: string; sha256: string }> {
  const slug = slugify(view.name);
  const { recipe, sha256 } = await buildRecipe(view, template.id, seed);

  if (format === "json") {
    return {
      body: JSON.stringify(recipe.resume, null, 2) + "\n",
      contentType: "application/json; charset=utf-8",
      filename: `${slug}-resume.json`,
      sha256,
    };
  }
  if (format === "recipe") {
    return {
      body: JSON.stringify(recipe, null, 2) + "\n",
      contentType: "application/json; charset=utf-8",
      filename: `${slug}-${template.id}-recipe.json`,
      sha256,
    };
  }
  const html = renderDocumentHtml(template, view, {
    seed,
    mode: "export",
    recipeSha256: sha256,
  });
  return {
    body: html,
    contentType: "text/html; charset=utf-8",
    filename: `${slug}-${template.id}.html`,
    sha256,
  };
}
