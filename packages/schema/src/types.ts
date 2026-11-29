/**
 * Shared CVView & Template data contract.
 * Do not change existing shapes; add optional fields only.
 */

export interface CVLink {
  label: string;
  url?: string;
}

export interface CVContact {
  email?: string;
  web?: string;
  phone?: string;
  links: CVLink[];
}

export interface CVHighlight {
  name: string;
  role: string;
  since: string;
  what: string;
  license?: string;
  features: string[];
  duties: string[];
  url?: string;
  install?: string;
}

export interface CVProof {
  doc: string;
  section?: string;
  what: string;
  count?: number;
  extra?: string;
}

export interface CVJob {
  /** Date range string, e.g. "Feb–Aug 2026", "2022–2024". */
  when: string;
  /** null when there is no employer to name (e.g. "Systems Administrator, Bristol"). */
  org: string | null;
  place?: string;
  title: string;
  notes?: string[];
}

export interface CVEducation {
  when: string;
  school: string;
  what: string;
}

export interface CVStackGroup {
  label: string;
  items: string[];
}

export interface CVStack {
  primary?: string;
  groups: CVStackGroup[];
}

export interface CVMeta {
  locale?: string;
  dir?: "ltr" | "rtl";
  seed?: number;
}

export interface CVView {
  name: string;
  role: string;
  summary: string;
  base?: string;
  hybrid?: string[];
  contact: CVContact;
  languages: [name: string, level: string][];
  span?: string;
  years?: number;
  highlight?: CVHighlight;
  proof: CVProof[];
  jobs: CVJob[];
  education?: CVEducation[];
  stack: CVStack;
  meta?: CVMeta;
}

/** JSON Resume v1 interchange format + x-cv extension block. */
export interface JsonResume {
  $schema?: string;
  basics?: {
    name?: string;
    label?: string;
    email?: string;
    phone?: string;
    url?: string;
    summary?: string;
    location?: {
      city?: string;
      region?: string;
      countryCode?: string;
      address?: string;
    };
    profiles?: {
      network?: string;
      username?: string;
      url?: string;
    }[];
  };
  work?: {
    name?: string;
    company?: string;
    position?: string;
    location?: string;
    startDate?: string;
    endDate?: string;
    summary?: string;
    highlights?: string[];
    url?: string;
  }[];
  education?: {
    institution?: string;
    area?: string;
    studyType?: string;
    startDate?: string;
    endDate?: string;
  }[];
  skills?: {
    name?: string;
    level?: string;
    keywords?: string[];
  }[];
  languages?: {
    language?: string;
    fluency?: string;
  }[];
  projects?: {
    name?: string;
    description?: string;
    roles?: string[];
    startDate?: string;
    endDate?: string;
    highlights?: string[];
    keywords?: string[];
    url?: string;
  }[];
  publications?: {
    name?: string;
    publisher?: string;
    releaseDate?: string;
    summary?: string;
    url?: string;
  }[];
  "x-cv"?: {
    base?: string;
    hybrid?: string[];
    span?: string;
    years?: number;
    highlight?: CVHighlight;
    proof?: CVProof[];
    stackPrimary?: string;
    jobsMeta?: { when: string; orgNull?: boolean; place?: string }[];
    meta?: CVMeta;
  };
}

export interface SlotSpec {
  id: string;
  /** JSONPath-ish path into CVView, e.g. "summary", "jobs[0].title", "jobs[*].notes". */
  source: string;
  maxChars: number;
  maxLines?: number;
  person?: "first" | "third" | "none";
  tone?: string;
}

export interface RenderOptions {
  seed?: number;
}

export type TemplateKind = "static" | "animated" | "still" | "game";

export interface Template {
  /** kebab-case, stable (used in URLs and recipes). */
  id: string;
  name: string;
  formula: string;
  kind: TemplateKind;
  /** Optional thematic area/category (e.g. vol.4 manifest `area`). */
  area?: string;
  /** Optional collection volume number (e.g. 3 or 4). */
  vol?: number;
  /** Optional list cardinality bounds `[min, max]` per CV field (from vol.4 manifest). */
  lists?: Record<string, [number, number]>;
  /** true = bespoke to one person's story; excluded from the public gallery. */
  personal?: boolean;
  /** Font families used (for loading / subsetting). */
  fonts: string[];
  slots: SlotSpec[];
  /**
   * Pure deterministic render: same (view, template version, seed) -> byte-identical HTML fragment:
   * `<style>` scoped to `#<id>`, `<section class="page" id="<id>" ...>`, `<script>` (if animated).
   */
  render(view: CVView, opts?: RenderOptions): string;
}

export type TemplateMeta = Omit<Template, "render">;

export interface FitOverflow {
  slot: string;
  used: number;
  max: number;
}

export interface FactIssue {
  rule: 1 | 2 | 3 | 4 | 5;
  severity: "error" | "warn";
  field: string;
  message: string;
  token?: string;
}

export interface CVRecipe {
  version: "1";
  template: string;
  seed: number;
  resume: JsonResume;
  sha256?: string;
}

/** Legacy vol.3 canonical CV object shape (spec §1.6), used when adapting vol.3 animated pages. */
export interface Vol3CV {
  name: string;
  role: string;
  summary: string;
  base: string;
  hybrid: string[];
  contact: {
    email: string;
    web: string;
    links: string[];
    project: string;
    install: string;
  };
  languages: [string, string][];
  span: string;
  years: number;
  highlight: {
    name?: string;
    role: string;
    since: string;
    what: string;
    license: string;
    features: string[];
    duties: string[];
  };
  proof: {
    doc: string;
    section: string;
    what: string;
    prs: number;
    extra: string;
  };
  jobs: {
    when: string;
    org: string | null;
    place?: string;
    title: string;
    notes?: string[];
  }[];
  stack: {
    primary: string;
    backend: string[];
    ai: string[];
    infra: string[];
  };
}
