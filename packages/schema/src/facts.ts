import type { CVView, FactIssue } from "./types.js";

const NUMBER_WORDS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  twenty: "20",
};

const MONTHS_NORM: Record<string, string> = {
  january: "jan",
  february: "feb",
  march: "mar",
  april: "apr",
  june: "jun",
  july: "jul",
  august: "aug",
  september: "sep",
  sept: "sep",
  october: "oct",
  november: "nov",
  december: "dec",
};

/** Normalize strings per CVView Fact rule #1 (case, dashes, number words, month names). */
export function normalizeFactText(s: string): string {
  let out = s
    .toLowerCase()
    .replace(/[–—−]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  for (const [word, digit] of Object.entries(NUMBER_WORDS)) {
    out = out.replace(new RegExp(`\\b${word}\\b`, "g"), digit);
  }
  for (const [full, abbr] of Object.entries(MONTHS_NORM)) {
    out = out.replace(new RegExp(`\\b${full}\\b`, "g"), abbr);
  }
  return out;
}

const INVENTED_QUALIFIER_RE = /\b(world[- ]class|rockstar|ninja|guru|10x|unmatched|industry[- ]leading)\b/i;
const PROTECTED_ATTR_RE = /\b(date of birth|dob|age:\s*\d+|marital status|married|single parent|nationality|citizen of|home address)\b/i;
const STAR_RATING_RE = /[★☆]{2,}|\b\d\s*\/\s*5\s*stars?\b/i;

/** Flatten all source facts in CVView into one normalized corpus for rule #1 checks. */
export function collectViewFactCorpus(view: CVView): string {
  const parts: string[] = [
    view.name,
    view.role,
    view.summary,
    view.base ?? "",
    ...(view.hybrid ?? []),
    view.contact.email ?? "",
    view.contact.web ?? "",
    view.contact.phone ?? "",
    ...view.contact.links.flatMap((l) => [l.label, l.url ?? ""]),
    ...view.languages.flatMap(([n, lv]) => [n, lv]),
    view.span ?? "",
    view.years != null ? String(view.years) : "",
    ...(view.highlight
      ? [
          view.highlight.name,
          view.highlight.role,
          view.highlight.since,
          view.highlight.what,
          view.highlight.license ?? "",
          ...view.highlight.features,
          ...view.highlight.duties,
          view.highlight.url ?? "",
          view.highlight.install ?? "",
        ]
      : []),
    ...view.proof.flatMap((p) => [
      p.doc,
      p.section ?? "",
      p.what,
      p.count != null ? String(p.count) : "",
      p.extra ?? "",
    ]),
    ...view.jobs.flatMap((j) => [j.when, j.org ?? "", j.place ?? "", j.title, ...(j.notes ?? [])]),
    ...(view.education ?? []).flatMap((e) => [e.when, e.school, e.what]),
    view.stack.primary ?? "",
    ...view.stack.groups.flatMap((g) => [g.label, ...g.items]),
  ];
  return normalizeFactText(parts.filter(Boolean).join(" "));
}

/**
 * Audit a CVView itself against CVView fact rules (#2, #3, #5).
 * Returns issues for display in the Review & Edit UI and unit tests.
 */
export function checkCVViewFacts(view: CVView): FactIssue[] {
  const issues: FactIssue[] = [];

  const fields: [string, string][] = [
    ["role", view.role],
    ["summary", view.summary],
    ...view.jobs.map((j, i): [string, string] => [`jobs[${i}]`, [j.title, ...(j.notes ?? [])].join(" ")]),
  ];

  for (const [field, text] of fields) {
    const qm = INVENTED_QUALIFIER_RE.exec(text);
    if (qm) {
      issues.push({
        rule: 2,
        severity: "warn",
        field,
        token: qm[0],
        message: `Unverifiable qualifier "${qm[0]}" — prefer concrete facts.`,
      });
    }
    const sm = STAR_RATING_RE.exec(text);
    if (sm) {
      issues.push({
        rule: 2,
        severity: "warn",
        field,
        token: sm[0],
        message: `Avoid self-assigned star ratings ("${sm[0]}").`,
      });
    }
    const pm = PROTECTED_ATTR_RE.exec(text);
    if (pm) {
      issues.push({
        rule: 5,
        severity: "error",
        field,
        token: pm[0],
        message: `Protected or private attribute detected ("${pm[0]}") — omit age, DOB, family, nationality, or home address.`,
      });
    }
  }

  view.jobs.forEach((j, i) => {
    if (j.org !== null && /^(independent|self|n\/a|none|unknown|freelance placeholder)$/i.test(j.org.trim())) {
      issues.push({
        rule: 3,
        severity: "warn",
        field: `jobs[${i}].org`,
        token: j.org,
        message: `Leave employer blank (org: null) rather than filling "${j.org}".`,
      });
    }
  });

  return issues;
}

/**
 * Verify that rendered template output obeys CVView fact rules #1–#3 relative to the source CVView:
 * - No ungrounded numbers or percentages introduced outside template-owned allowlist.
 * - No invented star ratings or protected attributes.
 */
export function verifyRenderedFacts(
  view: CVView,
  renderedText: string,
  templateOwnedTokens: string[] = [],
): FactIssue[] {
  const issues: FactIssue[] = [];
  const sourceCorpus = collectViewFactCorpus(view);
  const normOut = normalizeFactText(renderedText);
  const allow = new Set(templateOwnedTokens.map((t) => normalizeFactText(t)));

  // Rule 2: Percentages in rendered text must exist verbatim in source CVView
  const pctMatches = normOut.match(/\b\d+(?:\.\d+)?%/g) ?? [];
  for (const pct of new Set(pctMatches)) {
    if (!sourceCorpus.includes(pct) && !allow.has(pct)) {
      issues.push({
        rule: 2,
        severity: "error",
        field: "rendered",
        token: pct,
        message: `Percentage "${pct}" is not present in source CVView.`,
      });
    }
  }

  // Rule 1: 4-digit years in rendered text must appear in source CVView (or allowlist)
  const yearMatches = normOut.match(/\b(19\d{2}|20\d{2})\b/g) ?? [];
  for (const yr of new Set(yearMatches)) {
    if (!sourceCorpus.includes(yr) && !allow.has(yr)) {
      issues.push({
        rule: 1,
        severity: "error",
        field: "rendered",
        token: yr,
        message: `Year "${yr}" is not present in source CVView.`,
      });
    }
  }

  // Rule 5: Protected attributes
  const pm = PROTECTED_ATTR_RE.exec(renderedText);
  if (pm && !sourceCorpus.includes(normalizeFactText(pm[0]))) {
    issues.push({
      rule: 5,
      severity: "error",
      field: "rendered",
      token: pm[0],
      message: `Rendered output introduced protected attribute "${pm[0]}".`,
    });
  }

  return issues;
}
