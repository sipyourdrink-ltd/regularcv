import type { CVJob, CVStackGroup, CVView, JsonResume, Vol3CV } from "./types.js";

const YEAR_RE = /\b(19\d{2}|20\d{2})\b/g;

/** Derive span ("2016–2026") and total years from job & highlight dates if absent. */
export function deriveSpanAndYears(
  jobs: CVJob[],
  highlightSince?: string,
): { span?: string; years?: number } {
  const years: number[] = [];
  for (const job of jobs) {
    const matches = job.when.match(YEAR_RE);
    if (matches) {
      for (const m of matches) years.push(Number(m));
    }
    if (/present|→|->|now|current/i.test(job.when)) {
      years.push(new Date().getUTCFullYear());
    }
  }
  if (highlightSince) {
    const hm = highlightSince.match(YEAR_RE);
    if (hm) {
      for (const m of hm) years.push(Number(m));
    }
  }
  if (years.length === 0) return {};
  const minY = Math.min(...years);
  const maxY = Math.max(...years);
  if (maxY < minY) return {};
  return {
    span: minY === maxY ? String(minY) : `${minY}–${maxY}`,
    years: Math.max(1, maxY - minY),
  };
}

/** Format start/end dates into compact display strings like "2022–2024" or "Feb–Aug 2026". */
function formatWorkDates(startDate?: string, endDate?: string): string {
  const s = (startDate ?? "").trim();
  const e = (endDate ?? "").trim();
  if (!s && !e) return "";
  if (s && !e) return `${s} →`;
  if (!s && e) return e;
  if (s === e) return s;
  // Compact ISO YYYY-MM pairs within the same year -> "Feb–Aug 2026"
  const sm = /^(\d{4})-(\d{2})/.exec(s);
  const em = /^(\d{4})-(\d{2})/.exec(e);
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (sm && em && sm[1] === em[1]) {
    const m1 = MONTHS[Number(sm[2]) - 1];
    const m2 = MONTHS[Number(em[2]) - 1];
    if (m1 && m2) return `${m1}–${m2} ${sm[1]}`;
  }
  if (/^\d{4}$/.test(s) && /^\d{4}$/.test(e)) return `${s}–${e}`;
  return `${s}–${e}`;
}

function splitWhenToDates(when: string): { startDate?: string; endDate?: string } {
  const cleaned = when.trim();
  if (!cleaned) return {};
  const arrow = cleaned.match(/^(.+?)\s*(?:→|->|present|current)$/i);
  if (arrow) return { startDate: arrow[1]!.trim() };
  // Match whole ISO dates before treating a hyphen as a range separator.
  const iso = cleaned.match(/^(\d{4}(?:-\d{2}){0,2})(?:\s*[–—-]\s*(\d{4}(?:-\d{2}){0,2}))?$/);
  if (iso) return { startDate: iso[1]!, ...(iso[2] ? { endDate: iso[2] } : {}) };
  const range = cleaned.match(/^(.+?)\s*[–—-]\s*(.+)$/);
  if (range) {
    const left = range[1]!.trim();
    const right = range[2]!.trim();
    const sameYearMonth = /^([A-Za-z]{3,9})$/.exec(left);
    const rightMonthYear = /^([A-Za-z]{3,9})\s+(\d{4})$/.exec(right);
    if (sameYearMonth && rightMonthYear) {
      return { startDate: `${sameYearMonth[1]} ${rightMonthYear[2]}`, endDate: right };
    }
    return { startDate: left, endDate: right };
  }
  return { startDate: cleaned };
}

/** Pure conversion: JSON Resume v1 (+ optional x-cv) -> normalized CVView. */
export function toView(resume: JsonResume): CVView {
  const basics = resume.basics ?? {};
  const xcv = resume["x-cv"] ?? {};

  const locationParts = [basics.location?.city, basics.location?.region, basics.location?.countryCode]
    .map((v) => (v ?? "").trim())
    .filter(Boolean);
  const base = xcv.base ?? (locationParts.length ? locationParts.join(", ") : undefined);

  const links = (basics.profiles ?? [])
    .filter((p) => Boolean(p.network || p.url))
    .map((p) => ({
      label: (p.network ?? p.url ?? "Link").trim(),
      ...(p.url ? { url: p.url.trim() } : {}),
    }));

  const jobs: CVJob[] = (resume.work ?? []).map((w, idx) => {
    const meta = xcv.jobsMeta?.[idx];
    const rawOrg = (w.name ?? w.company ?? "").trim();
    const org = meta?.orgNull ? null : rawOrg.length > 0 ? rawOrg : null;
    const place = meta?.place ?? (w.location?.trim() || undefined);
    const when = meta?.when ?? formatWorkDates(w.startDate, w.endDate);
    const notes: string[] = [];
    if (w.highlights && w.highlights.length > 0) {
      for (const h of w.highlights) {
        const t = h.trim();
        if (t) notes.push(t);
      }
    } else if (w.summary && w.summary.trim()) {
      notes.push(w.summary.trim());
    }
    const job: CVJob = {
      when,
      org,
      title: (w.position ?? "").trim(),
    };
    if (place) job.place = place;
    if (notes.length > 0) job.notes = notes;
    return job;
  });

  const education = (resume.education ?? [])
    .filter((e) => Boolean(e.institution || e.area || e.studyType))
    .map((e) => ({
      when: formatWorkDates(e.startDate, e.endDate),
      school: (e.institution ?? "").trim(),
      what: [e.studyType, e.area].map((v) => (v ?? "").trim()).filter(Boolean).join(" · "),
    }));

  const groups: CVStackGroup[] = (resume.skills ?? [])
    .map((s) => ({
      label: (s.name ?? "Skills").trim(),
      items: (s.keywords ?? []).map((k) => k.trim()).filter(Boolean),
    }))
    .filter((g) => g.items.length > 0);

  let primary = xcv.stackPrimary;
  if (!primary && groups.length > 0) {
    const primaryGroup = groups.find((g) => /primary|core|language/i.test(g.label));
    primary = primaryGroup?.items[0] ?? groups[0]?.items[0];
  }

  let highlight = xcv.highlight ? { ...xcv.highlight, features: [...xcv.highlight.features], duties: [...xcv.highlight.duties] } : undefined;
  if (!highlight && resume.projects && resume.projects.length > 0) {
    const p0 = resume.projects[0]!;
    if (p0.name) {
      highlight = {
        name: p0.name.trim(),
        role: (p0.roles?.[0] ?? "").trim(),
        since: (p0.startDate ?? "").trim(),
        what: (p0.description ?? "").trim(),
        features: (p0.keywords ?? []).map((k) => k.trim()).filter(Boolean),
        duties: (p0.highlights ?? []).map((h) => h.trim()).filter(Boolean),
        ...(p0.url ? { url: p0.url.trim() } : {}),
      };
    }
  }

  const proof = xcv.proof
    ? xcv.proof.map((p) => ({ ...p }))
    : (resume.publications ?? [])
        .filter((pub) => Boolean(pub.name))
        .map((pub) => ({
          doc: (pub.name ?? "").trim(),
          what: (pub.summary ?? "").trim(),
        }));

  const languages: [string, string][] = (resume.languages ?? [])
    .filter((l) => Boolean(l.language))
    .map((l) => [(l.language ?? "").trim(), (l.fluency ?? "working").trim()]);

  const derived = deriveSpanAndYears(jobs, highlight?.since);
  const span = xcv.span ?? derived.span;
  const years = xcv.years ?? derived.years;

  const view: CVView = {
    name: (basics.name ?? "").trim(),
    role: (basics.label ?? "").trim(),
    summary: (basics.summary ?? "").trim(),
    contact: {
      ...(basics.email ? { email: basics.email.trim() } : {}),
      ...(basics.url ? { web: basics.url.trim() } : {}),
      ...(basics.phone ? { phone: basics.phone.trim() } : {}),
      links,
    },
    languages,
    proof,
    jobs,
    stack: {
      ...(primary ? { primary } : {}),
      groups,
    },
  };

  if (base) view.base = base;
  if (xcv.hybrid && xcv.hybrid.length > 0) view.hybrid = [...xcv.hybrid];
  if (span) view.span = span;
  if (years != null) view.years = years;
  if (highlight) view.highlight = highlight;
  if (education.length > 0) view.education = education;
  if (xcv.meta) view.meta = { ...xcv.meta };

  return view;
}

/** Pure inverse conversion: CVView -> JSON Resume v1 (+ x-cv for lossless round-trip). */
export function fromView(view: CVView): JsonResume {
  const locationParts = (view.base ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const basics: NonNullable<JsonResume["basics"]> = {
    name: view.name,
    label: view.role,
    summary: view.summary,
  };
  if (view.contact.email) basics.email = view.contact.email;
  if (view.contact.phone) basics.phone = view.contact.phone;
  if (view.contact.web) basics.url = view.contact.web;
  if (locationParts.length > 0) {
    basics.location = {
      city: locationParts[0],
      ...(locationParts[1] ? { region: locationParts[1] } : {}),
    };
  }
  if (view.contact.links.length > 0) {
    basics.profiles = view.contact.links.map((l) => ({
      network: l.label,
      ...(l.url ? { url: l.url } : {}),
    }));
  }

  const work: NonNullable<JsonResume["work"]> = view.jobs.map((j) => {
    const dates = splitWhenToDates(j.when);
    return {
      ...(j.org !== null ? { name: j.org } : {}),
      position: j.title,
      ...(j.place ? { location: j.place } : {}),
      ...(dates.startDate ? { startDate: dates.startDate } : {}),
      ...(dates.endDate ? { endDate: dates.endDate } : {}),
      ...(j.notes && j.notes.length > 0 ? { highlights: [...j.notes] } : {}),
    };
  });

  const skills: NonNullable<JsonResume["skills"]> = view.stack.groups.map((g) => ({
    name: g.label,
    keywords: [...g.items],
  }));

  const languages: NonNullable<JsonResume["languages"]> = view.languages.map(([language, fluency]) => ({
    language,
    fluency,
  }));

  const education = view.education?.map((ed) => {
    const dates = splitWhenToDates(ed.when);
    const parts = ed.what.split("·").map((s) => s.trim());
    return {
      institution: ed.school,
      studyType: parts[0] ?? "",
      ...(parts[1] ? { area: parts.slice(1).join(" · ") } : {}),
      ...(dates.startDate ? { startDate: dates.startDate } : {}),
      ...(dates.endDate ? { endDate: dates.endDate } : {}),
    };
  });

  const projects = view.highlight
    ? [
        {
          name: view.highlight.name,
          description: view.highlight.what,
          ...(view.highlight.role ? { roles: [view.highlight.role] } : {}),
          startDate: view.highlight.since,
          keywords: [...view.highlight.features],
          highlights: [...view.highlight.duties],
          ...(view.highlight.url ? { url: view.highlight.url } : {}),
        },
      ]
    : undefined;

  const publications =
    view.proof.length > 0
      ? view.proof.map((p) => ({
          name: p.section ? `${p.doc} ${p.section}` : p.doc,
          summary: [p.what, p.count != null ? `${p.count} items` : "", p.extra ?? ""].filter(Boolean).join(" · "),
        }))
      : undefined;

  const xcv: NonNullable<JsonResume["x-cv"]> = {
    ...(view.base ? { base: view.base } : {}),
    ...(view.hybrid && view.hybrid.length > 0 ? { hybrid: [...view.hybrid] } : {}),
    ...(view.span ? { span: view.span } : {}),
    ...(view.years != null ? { years: view.years } : {}),
    ...(view.highlight
      ? {
          highlight: {
            ...view.highlight,
            features: [...view.highlight.features],
            duties: [...view.highlight.duties],
          },
        }
      : {}),
    ...(view.proof.length > 0 ? { proof: view.proof.map((p) => ({ ...p })) } : {}),
    ...(view.stack.primary ? { stackPrimary: view.stack.primary } : {}),
    jobsMeta: view.jobs.map((j) => ({
      when: j.when,
      ...(j.org === null ? { orgNull: true } : {}),
      ...(j.place ? { place: j.place } : {}),
    })),
    ...(view.meta ? { meta: { ...view.meta } } : {}),
  };

  const out: JsonResume = {
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics,
    work,
    skills,
    languages,
    "x-cv": xcv,
  };
  if (education && education.length > 0) out.education = education;
  if (projects) out.projects = projects;
  if (publications) out.publications = publications;
  return out;
}

/** Normalize a CVView ensuring all required arrays/objects exist safely. */
export function normalizeCVView(raw: Partial<CVView>): CVView {
  const jobs: CVJob[] = Array.isArray(raw.jobs)
    ? raw.jobs.map((j) => ({
        when: String(j.when ?? "").trim(),
        org: j.org === null || j.org === undefined || String(j.org).trim() === "" ? null : String(j.org).trim(),
        ...(j.place ? { place: String(j.place).trim() } : {}),
        title: String(j.title ?? "").trim(),
        ...(Array.isArray(j.notes) && j.notes.length > 0
          ? { notes: j.notes.map((n) => String(n).trim()).filter(Boolean) }
          : {}),
      }))
    : [];
  const highlight = raw.highlight?.name
    ? {
        name: String(raw.highlight.name).trim(),
        role: String(raw.highlight.role ?? "").trim(),
        since: String(raw.highlight.since ?? "").trim(),
        what: String(raw.highlight.what ?? "").trim(),
        ...(raw.highlight.license ? { license: String(raw.highlight.license).trim() } : {}),
        features: Array.isArray(raw.highlight.features)
          ? raw.highlight.features.map((s) => String(s).trim()).filter(Boolean)
          : [],
        duties: Array.isArray(raw.highlight.duties)
          ? raw.highlight.duties.map((s) => String(s).trim()).filter(Boolean)
          : [],
        ...(raw.highlight.url ? { url: String(raw.highlight.url).trim() } : {}),
        ...(raw.highlight.install ? { install: String(raw.highlight.install).trim() } : {}),
      }
    : undefined;
  const derived = deriveSpanAndYears(jobs, highlight?.since);
  const view: CVView = {
    name: String(raw.name ?? "").trim(),
    role: String(raw.role ?? "").trim(),
    summary: String(raw.summary ?? "").trim(),
    contact: {
      ...(raw.contact?.email ? { email: String(raw.contact.email).trim() } : {}),
      ...(raw.contact?.web ? { web: String(raw.contact.web).trim() } : {}),
      ...(raw.contact?.phone ? { phone: String(raw.contact.phone).trim() } : {}),
      links: Array.isArray(raw.contact?.links)
        ? raw.contact.links
            .filter((l) => l && l.label)
            .map((l) => ({ label: String(l.label).trim(), ...(l.url ? { url: String(l.url).trim() } : {}) }))
        : [],
    },
    languages: Array.isArray(raw.languages)
      ? raw.languages
          .filter((l) => Array.isArray(l) && l[0])
          .map((l) => [String(l[0]).trim(), String(l[1] ?? "fluent").trim()] as [string, string])
      : [],
    proof: Array.isArray(raw.proof)
      ? raw.proof
          .filter((p) => p && p.doc)
          .map((p) => ({
            doc: String(p.doc).trim(),
            ...(p.section ? { section: String(p.section).trim() } : {}),
            what: String(p.what ?? "").trim(),
            ...(typeof p.count === "number" && Number.isFinite(p.count) ? { count: p.count } : {}),
            ...(p.extra ? { extra: String(p.extra).trim() } : {}),
          }))
      : [],
    jobs,
    stack: {
      ...(raw.stack?.primary ? { primary: String(raw.stack.primary).trim() } : {}),
      groups: Array.isArray(raw.stack?.groups)
        ? raw.stack.groups
            .filter((g) => g && Array.isArray(g.items))
            .map((g) => ({
              label: String(g.label ?? "Skills").trim(),
              items: g.items.map((x) => String(x).trim()).filter(Boolean),
            }))
            .filter((g) => g.items.length > 0)
        : [],
    },
  };
  if (raw.base) view.base = String(raw.base).trim();
  if (Array.isArray(raw.hybrid) && raw.hybrid.length > 0) {
    view.hybrid = raw.hybrid.map((s) => String(s).trim()).filter(Boolean);
  }
  const span = raw.span?.trim() || derived.span;
  if (span) view.span = span;
  const years = typeof raw.years === "number" && Number.isFinite(raw.years) ? raw.years : derived.years;
  if (years != null) view.years = years;
  if (highlight) view.highlight = highlight;
  if (Array.isArray(raw.education) && raw.education.length > 0) {
    view.education = raw.education
      .filter((e) => e && (e.school || e.what))
      .map((e) => ({
        when: String(e.when ?? "").trim(),
        school: String(e.school ?? "").trim(),
        what: String(e.what ?? "").trim(),
      }));
  }
  if (raw.meta) view.meta = { ...raw.meta };
  return view;
}

/** Adapt any user's CVView into the legacy vol.3 `CV` shape (§1.6) without losing or inventing facts. */
export function cvViewToVol3CV(view: CVView): Vol3CV {
  const derived = deriveSpanAndYears(view.jobs, view.highlight?.since);
  const g0 = view.stack.groups[0]?.items ?? [];
  const g1 = view.stack.groups[1]?.items ?? [];
  const g2 = view.stack.groups[2]?.items ?? [];
  const allRest = view.stack.groups.slice(3).flatMap((g) => g.items);

  const hl = view.highlight;
  const pr0 = view.proof[0];
  const fallbackJob = view.jobs[0];

  return {
    name: view.name || "Candidate",
    role: view.role || fallbackJob?.title || "",
    summary: view.summary || "",
    base: view.base || "",
    hybrid: view.hybrid ? [...view.hybrid] : [],
    contact: {
      email: view.contact.email || "",
      web: view.contact.web || "",
      links: view.contact.links.map((l) => l.label),
      project: hl?.url || view.contact.web || "",
      install: hl?.install || "",
    },
    languages: view.languages.length > 0 ? view.languages.map(([a, b]) => [a, b]) : [],
    span: view.span || derived.span || "",
    years: view.years ?? derived.years ?? 0,
    highlight: {
      name: hl?.name || fallbackJob?.org || view.name || "Featured Project",
      role: hl ? hl.role : fallbackJob?.title || "",
      since: hl?.since || fallbackJob?.when || "",
      what: hl?.what || (fallbackJob?.notes?.join("; ") ?? ""),
      license: hl?.license || "",
      features: hl?.features?.length ? [...hl.features] : (fallbackJob?.notes ? [...fallbackJob.notes] : []),
      duties: hl?.duties?.length ? [...hl.duties] : [],
    },
    proof: {
      doc: pr0?.doc || "",
      section: pr0?.section || "",
      what: pr0?.what || "",
      prs: pr0?.count ?? 0,
      extra: pr0?.extra || "",
    },
    jobs: view.jobs.map((j) => ({
      when: j.when,
      org: j.org,
      ...(j.place ? { place: j.place } : {}),
      title: j.title,
      ...(j.notes ? { notes: [...j.notes] } : {}),
    })),
    stack: {
      primary: view.stack.primary || g0[0] || "",
      backend: g0,
      ai: g1,
      infra: [...g2, ...allRest],
    },
  };
}

export function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
