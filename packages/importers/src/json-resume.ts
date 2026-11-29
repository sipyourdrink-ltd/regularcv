import { toView, type CVView, type JsonResume } from "@regularcv/schema";

/** Parse JSON Resume v1 string or object into normalized CVView. */
export function parseJsonResume(input: string | JsonResume): CVView {
  let obj: unknown;
  if (typeof input === "string") {
    try {
      obj = JSON.parse(input);
    } catch (err) {
      throw new Error(`Invalid JSON Resume: ${err instanceof Error ? err.message : "parse error"}`);
    }
  } else {
    obj = input;
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    throw new Error("JSON Resume must be a JSON object");
  }
  const rec = obj as Record<string, unknown>;
  // Also accept direct CVView JSON if someone re-imports a saved draft
  if (typeof rec.name === "string" && Array.isArray(rec.jobs) && !rec.basics) {
    return toView({
      basics: { name: rec.name as string, label: String(rec.role ?? ""), summary: String(rec.summary ?? "") },
      "x-cv": {},
    });
  }
  return toView(obj as JsonResume);
}
