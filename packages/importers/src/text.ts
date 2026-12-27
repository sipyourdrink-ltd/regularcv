import { deriveSpanAndYears, normalizeCVView, type CVJob, type CVStackGroup, type CVView } from "@regularcv/schema";

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const URL_RE = /\b(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s,;|)]*)?)/gi;
const DATE_RANGE_RE =
  /\b((?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+)?(?:19|20)\d{2}\s*(?:[-–—]|to)\s*(?:(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+)?(?:19|20)\d{2}|present|current|now|→)|(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s*[-–—]\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+(?:19|20)\d{2})|(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+(?:19|20)\d{2}\s*(?:→|->|\+?)))\b/i;

const SECTION_HEADERS: Record<string, RegExp> = {
  summary: /^(?:summary|profile|about(?:\s+me)?|overview)\s*:?$/i,
  jobs: /^(?:experience|work(?:\s+experience)?|employment|career|history)\s*:?$/i,
  highlight: /^(?:featured\s+project|project|open\s+source|highlight|projects)\s*:?$/i,
  proof: /^(?:selected\s+proof|proof|publications|standards|rfcs?|specs?)\s*:?$/i,
  stack: /^(?:skills?|stack|tech(?:nologies)?|technical\s+skills?|tools)\s*:?$/i,
  languages: /^(?:languages?|spoken\s+languages?)\s*:?$/i,
  education: /^(?:education|academic|degrees?)\s*:?$/i,
};

function detectSection(line: string): string | null {
  const clean = line.replace(/^#+\s*/, "").trim();
  for (const [sec, re] of Object.entries(SECTION_HEADERS)) {
    if (re.test(clean)) return sec;
  }
  return null;
}

const MONTH = String.raw`(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?`;
const DATE = String.raw`(?:${MONTH}\s+)?(?:19|20)\d{2}(?:-\d{2}(?:-\d{2})?)?`;
const PERIOD = new RegExp(
  String.raw`\b(?:${DATE}\s*(?:[-–—]|to)\s*(?:${DATE}|present|current|now)|${MONTH}\s*[-–—]\s*${MONTH}\s+(?:19|20)\d{2}|${DATE}\s*(?:→|->|\+))(?=$|[\s|·—–),;:])`,
  "i",
);
const SINGLE_DATE = new RegExp(String.raw`^\(?(${DATE})\)?$`, "i");

// Split around a complete date, then remove only its own column. Keeping the
// other empty fields prevents a company or project description becoming a role.
function datedFields(line: string, project = false): { when: string; parts: string[] } {
  const split = (s: string) => s.split(project ? /[|·—–]/ : /[|·—–]|\s+(?:@|at)\s+/).map(p => p.trim());
  const date = PERIOD.exec(line);
  if (!date) {
    const parts = split(line);
    const index = parts.findIndex(p => SINGLE_DATE.test(p));
    const when = index < 0 ? "" : SINGLE_DATE.exec(parts.splice(index, 1)[0]!)![1]!;
    return { when, parts };
  }
  let before = line.slice(0, date.index).trimEnd();
  let after = line.slice(date.index + date[0].length).trimStart();
  if (before.endsWith("(") && after.startsWith(")")) {
    before = before.slice(0, -1).trimEnd();
    after = after.slice(1).trimStart();
  }
  const left = split(before.replace(/[-:,•]$/, ""));
  const right = split(after.replace(/^[-:,•]/, ""));
  if (!left.at(-1)) left.pop();
  if (!right[0]) right.shift();
  return { when: date[0].replace(/\s+/g, " "), parts: [...left, ...right] };
}

function parseJobLine(line: string): CVJob | null {
  const { when, parts } = datedFields(line);
  if (!when) return null;

  let title = "";
  let org: string | null = null;
  let place: string | undefined;

  if (parts.length === 1) {
    // Check "Title, Place" with no employer (e.g. "Systems Administrator, Bristol")
    const comma = parts[0]!.split(",").map((s) => s.trim()).filter(Boolean);
    if (comma.length === 2 && comma[1]!.length <= 28) {
      title = comma[0]!;
      place = comma[1]!;
      org = null;
    } else {
      title = parts[0]!;
      org = null;
    }
  } else if (parts.length === 2) {
    title = parts[0]!;
    const second = parts[1]!;
    if (/^(?:canada|uk|usa|germany|remote|london|bristol|paris|tokyo|toronto|berlin|new york|san francisco)$/i.test(second)) {
      org = null;
      place = second;
    } else {
      org = second;
    }
  } else if (parts.length >= 3) {
    title = parts[0]!;
    org = parts[1]!;
    place = parts.slice(2).join(", ");
  }

  return {
    when,
    org: org && org.length > 0 ? org : null,
    ...(place ? { place } : {}),
    title,
  };
}

/** Heuristic plain-text CV parser -> CVView (browser-pure, zero AI, zero network). */
export function parsePlainTextCV(raw: string): CVView {
  const lines = raw
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let email: string | undefined;
  let web: string | undefined;
  const links: { label: string; url?: string }[] = [];
  let base: string | undefined;
  let hybrid: string[] | undefined;

  // Scan top header lines for contact info
  const nonContactHeader: string[] = [];
  let firstSectionIdx = lines.length;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (detectSection(line)) {
      firstSectionIdx = i;
      break;
    }
    const em = EMAIL_RE.exec(line);
    if (em && !email) email = em[0].toLowerCase();

    const urlMatches = [...line.matchAll(URL_RE)];
    for (const um of urlMatches) {
      const full = um[0];
      const host = um[1]!;
      if (email && full.includes("@")) continue;
      if (/github\.com/i.test(host)) {
        if (!links.some((l) => l.label === "GitHub")) links.push({ label: "GitHub", url: full.startsWith("http") ? full : `https://${full}` });
      } else if (/linkedin\.com/i.test(host)) {
        if (!links.some((l) => l.label === "LinkedIn")) links.push({ label: "LinkedIn", url: full.startsWith("http") ? full : `https://${full}` });
      } else if (!web && !EMAIL_RE.test(full)) {
        web = host;
      }
    }

    const locMatch = /^(?:location|base|based in)\s*:\s*(.+)$/i.exec(line);
    if (locMatch) {
      const rawLoc = locMatch[1]!.trim();
      const hybM = /\(hybrid:\s*([^)]+)\)/i.exec(rawLoc);
      if (hybM) {
        hybrid = hybM[1]!.split(/[,/·]/).map((s) => s.trim()).filter(Boolean);
        base = rawLoc.replace(hybM[0], "").trim().replace(/[·,-]+$/, "").trim();
      } else {
        base = rawLoc;
      }
      continue;
    }

    const stripped = line
      .replace(EMAIL_RE, "")
      .replace(URL_RE, "")
      .replace(/\b(?:github|linkedin)\b/gi, "")
      .replace(/[·|,;•]+/g, " ")
      .trim();
    if (stripped.length > 1) nonContactHeader.push(line);
  }

  const name = (nonContactHeader[0] ?? "Unnamed Candidate").replace(/^#+\s*/, "").trim();
  const role = (nonContactHeader[1] ?? "").replace(/^#+\s*/, "").trim();
  const summaryLines: string[] = nonContactHeader.slice(2).filter((l) => !EMAIL_RE.test(l) && !DATE_RANGE_RE.test(l));

  // Partition remaining lines by section
  const buckets: Record<string, string[]> = {
    summary: [],
    jobs: [],
    highlight: [],
    proof: [],
    stack: [],
    languages: [],
    education: [],
  };

  let curSec = "jobs";
  for (let i = firstSectionIdx; i < lines.length; i++) {
    const line = lines[i]!;
    const sec = detectSection(line);
    if (sec) {
      curSec = sec;
      continue;
    }
    buckets[curSec]?.push(line);
  }

  if (buckets.summary!.length > 0) {
    summaryLines.push(...buckets.summary!);
  }

  // Parse jobs
  const jobs: CVJob[] = [];
  for (const line of buckets.jobs!) {
    const isBullet = /^[-•*▸▪]\s+/.test(line);
    const cleaned = line.replace(/^[-•*▸▪]\s+/, "").trim();
    if (!isBullet) {
      const parsed = parseJobLine(cleaned);
      if (parsed) {
        jobs.push(parsed);
        continue;
      }
    }
    if (jobs.length > 0 && cleaned) {
      const last = jobs[jobs.length - 1]!;
      last.notes = last.notes ?? [];
      last.notes.push(cleaned);
    }
  }

  // Parse highlight (if section present)
  let highlight: CVView["highlight"];
  if (buckets.highlight!.length > 0) {
    const h0 = buckets.highlight![0]!.replace(/^[-•*]\s+/, "");
    const { when: since, parts } = datedFields(h0, true);
    highlight = {
      name: (parts[0] ?? "Featured Project").trim(),
      role: (parts[1] ?? "").trim(),
      since,
      what: (buckets.highlight![1] ?? parts.slice(2).join(" · ")).replace(/^[-•*]\s+/, "").trim(),
      features: buckets.highlight!
        .slice(2)
        .flatMap((l) => l.replace(/^[-•*]\s+/, "").split(/[·,;]/))
        .map((s) => s.trim())
        .filter(Boolean),
      duties: [],
    };
  }

  // Parse proof
  const proof: CVView["proof"] = [];
  for (const line of buckets.proof!) {
    const clean = line.replace(/^[-•*]\s+/, "").trim();
    const parts = clean.split(/\s*[:—–]\s*/);
    const countM = /\b(\d+)\s*(?:prs?|pull requests?|papers?|commits?|patents?)\b/i.exec(clean);
    proof.push({
      doc: parts[0]!.trim(),
      what: (parts.slice(1).join(" — ") || clean).trim(),
      ...(countM ? { count: Number(countM[1]) } : {}),
    });
  }

  // Parse stack
  const groups: CVStackGroup[] = [];
  let primary: string | undefined;
  for (const line of buckets.stack!) {
    const clean = line.replace(/^[-•*]\s+/, "").trim();
    const colon = /^([^:]{2,28}):\s*(.+)$/.exec(clean);
    if (colon) {
      const label = colon[1]!.trim();
      const items = colon[2]!.split(/[,·;|]/).map((s) => s.trim()).filter(Boolean);
      if (/^primary$/i.test(label) && items[0]) {
        primary = items[0];
      } else if (items.length > 0) {
        groups.push({ label, items });
      }
    } else {
      const items = clean.split(/[,·;|]/).map((s) => s.trim()).filter(Boolean);
      if (items.length > 0) {
        if (groups.length === 0) groups.push({ label: "Skills", items });
        else groups[groups.length - 1]!.items.push(...items);
      }
    }
  }
  if (!primary && groups[0]?.items[0]) primary = groups[0].items[0];

  // Parse languages
  const languages: [string, string][] = [];
  for (const line of buckets.languages!) {
    const chunks = line.replace(/^[-•*]\s+/, "").split(/[·,;]/).map((s) => s.trim()).filter(Boolean);
    for (const chunk of chunks) {
      const paren = /^([A-Za-z][A-Za-z\s]{1,22})\s*\(([^)]+)\)$/.exec(chunk);
      if (paren) {
        languages.push([paren[1]!.trim(), paren[2]!.trim().toLowerCase()]);
        continue;
      }
      const dash = /^([A-Za-z][A-Za-z\s]{1,22})\s*[-–—:]\s*(.+)$/.exec(chunk);
      if (dash) {
        languages.push([dash[1]!.trim(), dash[2]!.trim().toLowerCase()]);
        continue;
      }
      const ws = /^([A-Za-z]{2,20})\s+(native|fluent|conversational|working|intermediate|basic|bilingual)$/i.exec(chunk);
      if (ws) {
        languages.push([ws[1]!.trim(), ws[2]!.trim().toLowerCase()]);
      }
    }
  }

  // Parse education
  const education: NonNullable<CVView["education"]> = [];
  for (const line of buckets.education!) {
    const clean = line.replace(/^[-•*]\s+/, "").trim();
    const dm = DATE_RANGE_RE.exec(clean);
    const when = dm ? dm[1]!.trim() : "";
    const rest = (dm ? clean.replace(dm[0], "") : clean).replace(/^[\s·|—–\-:,]+|[\s·|—–\-:,]+$/g, "");
    const parts = rest.split(/\s*[—–|·]\s*/).map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) {
      education.push({
        when,
        school: parts[0]!,
        what: parts.slice(1).join(" · "),
      });
    }
  }

  const derived = deriveSpanAndYears(jobs, highlight?.since);

  return normalizeCVView({
    name,
    role,
    summary: summaryLines.join(" ").trim(),
    ...(base ? { base } : {}),
    ...(hybrid ? { hybrid } : {}),
    contact: {
      ...(email ? { email } : {}),
      ...(web ? { web } : {}),
      links,
    },
    languages,
    ...(derived.span ? { span: derived.span } : {}),
    ...(derived.years != null ? { years: derived.years } : {}),
    ...(highlight ? { highlight } : {}),
    proof,
    jobs,
    ...(education.length > 0 ? { education } : {}),
    stack: {
      ...(primary ? { primary } : {}),
      groups,
    },
  });
}
