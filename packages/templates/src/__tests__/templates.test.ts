import { describe, expect, test } from "vitest";
import { fit, SAMPLE_SYNTHETIC_CV, verifyRenderedFacts, type CVView } from "@regularcv/schema";
import {
  ALL_TEMPLATES,
  ANIMATED_TEMPLATES,
  PUBLIC_TEMPLATES,
  STATIC_TEMPLATES,
  THIRTY_WORLDS_TEMPLATES,
  VOL4_TEMPLATES,
  getPublicCatalog,
  getPublicTemplate,
  renderDocumentHtml,
} from "../index.js";
import { MINIMAL_CV, STRANGER_CV as MAYA_CV } from "./fixtures.js";

/** Vol.4 minimal fixture from vol4/_view.html (empty role/summary/languages/proof/stack.groups, org: null). */
const VOL4_MINIMAL_CV: CVView = {
  name: "Sam Lee",
  role: "",
  summary: "",
  contact: { links: [] },
  languages: [],
  proof: [],
  jobs: [{ when: "2022–2025", org: null, title: "Engineer" }],
  stack: { groups: [] },
  span: "2022–2025",
  years: 3,
};

/** Completely empty CV edge case to verify no crashes on missing fields. */
const EMPTY_EDGE_CV: CVView = {
  name: "",
  role: "",
  summary: "",
  contact: { links: [] },
  languages: [],
  proof: [],
  jobs: [],
  stack: { groups: [] },
};

/** Long-name & long-field edge case. */
const LONG_NAME_CV: CVView = {
  ...SAMPLE_SYNTHETIC_CV,
  name: "Alexandria Bartholomew-Montgomery-Fitzwilliam-St.Claire-Van-Der-Veen-Kowalski-Chakraborty III",
  role: "Distinguished Principal Staff Distributed Infrastructure & Deterministic Reliability Systems Architect Lead",
  summary:
    "Builds resilient fault-tolerant multi-region storage pipelines, deterministic build tooling, audit verification infrastructure, and zero-downtime migration engines across heterogeneous production fleets. ".repeat(
      3,
    ),
};

const PLACEHOLDER_LEAK_RE = /__D\d+_[A-Z0-9_]+__|Sample Candidate|SampleApp|NorthCo|WestCo|EastCo|BankCo|Port City|North City|Hilltop|candidate@example\.com/i;

/** Minimal 1-job fixture ("Samira K.") for edge-case rendering verification. */
const SAMIRA_MINIMAL_CV: CVView = {
  name: "Samira K.",
  role: "Platform Engineer",
  summary: "",
  contact: { links: [] },
  languages: [],
  proof: [],
  jobs: [{ when: "2023–2025", org: "Cedar Labs", title: "Platform Engineer" }],
  stack: { groups: [{ label: "Core", items: ["Go", "Linux"] }] },
};

/** Neutral placeholder tokens that must never survive into any rendered CV. */
const PLACEHOLDER_LEAK_TOKENS = [
  "Sample Candidate",
  "S. Candidate",
  "candidate@example.com",
  "SampleApp",
  "sampleapp.example",
  "pipx install sampleapp",
  "NorthCo",
  "WestCo",
  "EastCo.Center",
  "BankCo",
  "Port City",
  "North City",
  "Hilltop",
];

describe("Templates registry & rendering", () => {
  test("all 14 animated vol.3 templates are public (personal: false / omitted) and registered alongside static + vol.4", () => {
    expect(ANIMATED_TEMPLATES.length).toBe(14);
    expect(ANIMATED_TEMPLATES.filter((t) => t.personal)).toEqual([]);
    expect(ANIMATED_TEMPLATES.filter((t) => !t.personal).length).toBe(14);
    expect(VOL4_TEMPLATES.length).toBe(30);
    expect(VOL4_TEMPLATES.every((t) => t.personal === false)).toBe(true);
    expect(PUBLIC_TEMPLATES.some((t) => t.personal)).toBe(false);
    expect(ALL_TEMPLATES.length).toBe(ANIMATED_TEMPLATES.length + STATIC_TEMPLATES.length + VOL4_TEMPLATES.length + THIRTY_WORLDS_TEMPLATES.length);
    expect(ALL_TEMPLATES.length).toBe(104);
    expect(PUBLIC_TEMPLATES.length).toBe(104);
    expect(getPublicCatalog().length).toBe(104);
    expect(PUBLIC_TEMPLATES[0]?.id).toBe("plain");
    expect(getPublicCatalog()[0]?.id).toBe("plain");
    expect(getPublicTemplate("plain")?.personal).toBe(false);
    expect(getPublicTemplate("opera-game")?.personal).toBe(false);
    expect(getPublicTemplate("bayeux-embroidery")?.personal).toBe(false);
  });

  test("render() is pure & byte-identical across repeated calls with same seed", () => {
    for (const t of PUBLIC_TEMPLATES) {
      const a = t.render(SAMPLE_SYNTHETIC_CV, { seed: 42 });
      const b = t.render(SAMPLE_SYNTHETIC_CV, { seed: 42 });
      expect(a).toBe(b);
      expect(a).toContain("<section");
    }
  });

  test("all 14 public vol.3 templates have ZERO placeholder or cross-CV leak tokens on Priya, Samira K., Maya, Minimal (Sam Park), Empty, and Long-name CVs", () => {
    const publicAnim = ANIMATED_TEMPLATES.filter((t) => !t.personal);
    expect(publicAnim.length).toBe(14);
    const fixtures: [string, CVView][] = [
      ["Priya", SAMPLE_SYNTHETIC_CV],
      ["Samira K.", SAMIRA_MINIMAL_CV],
      ["Maya", MAYA_CV],
      ["Minimal", MINIMAL_CV],
      ["Empty", EMPTY_EDGE_CV],
      ["Long", LONG_NAME_CV],
    ];
    for (const [label, cv] of fixtures) {
      for (const t of publicAnim) {
        const doc = renderDocumentHtml(t, cv, { seed: 20261128, mode: "export" });
        const briefMatch = PLACEHOLDER_LEAK_RE.exec(doc);
        expect(briefMatch, `${t.id} on ${label} matched leak regex: ${briefMatch?.[0]}`).toBeNull();
        const leaks = PLACEHOLDER_LEAK_TOKENS.filter((tok) => doc.toLowerCase().includes(tok.toLowerCase()));
        expect(leaks, `${t.id} on ${label} leaked: ${leaks.join(", ")}`).toEqual([]);
        if (cv.name) expect(doc).toContain(cv.name);
        expect(doc).not.toContain("fonts.googleapis.com");
      }
    }
  });

  test("SEC-2: XSS breakout payloads & apostrophes (O'Connor) never inject raw tags or break JS syntax across ALL 14 vol.3 templates", () => {
    const xssView: CVView = {
      ...SAMPLE_SYNTHETIC_CV,
      name: "Liam O'Connor <img src=x onerror=window.__XSS_IMG=1>",
      role: "Staff Engineer </script><script>window.__XSS_EXEC=1</script>",
      summary: "Test </script><script>window.__XSS_EXEC=1</script><img src=x onerror=window.__XSS_IMG=1>",
      base: "Dublin's Fair City, Ireland",
      contact: {
        email: "liam@o'connor.example",
        web: "oconnor.example/<script>alert(1)</script>",
        links: [{ label: "GitHub <b>x</b>" }],
      },
      jobs: [
        {
          when: "2023–2026",
          org: "O'Reilly & Sons <svg onload=window.__XSS_SVG=1>",
          title: "Principal </script><script>window.__XSS_JOB=1</script>",
          notes: ["built 'quoted' & <img src=x onerror=window.__XSS_NOTE=1> pipeline"],
        },
      ],
    };

    for (const t of ANIMATED_TEMPLATES) {
      for (const mode of ["preview", "export"] as const) {
        const doc = renderDocumentHtml(t, xssView, { seed: 99, mode });
        expect(doc, `${t.id} (${mode}) leaked raw script breakout`).not.toContain("<script>window.__XSS_");
        expect(doc, `${t.id} (${mode}) leaked raw img onerror`).not.toContain("<img src=x onerror=");
        expect(doc, `${t.id} (${mode}) leaked raw svg onload`).not.toContain("<svg onload=");

        // Verify every <script> block in the rendered document parses as syntactically valid JS
        const scripts = [...doc.matchAll(/<script>([\s\S]*?)<\/script>/g)];
        expect(scripts.length).toBeGreaterThanOrEqual(2);
        for (const m of scripts) {
          expect(() => new Function(m[1]!), `${t.id} (${mode}) JS syntax error`).not.toThrow();
        }
      }
    }
  });

  test("SEC-1 & SEC-7: preview deeply weaves watermark + masks contact + stamps canvas; export is clean; ZERO Google Fonts in either mode", () => {
    const tpl = getPublicTemplate("vol3-d02-acid-line")!;
    const preview = renderDocumentHtml(tpl, SAMPLE_SYNTHETIC_CV, { seed: 7, mode: "preview" });
    expect(preview).toContain("PREVIEW · regularcv.com");
    expect(preview).toContain("preview@regularcv.com");
    expect(preview).not.toContain(SAMPLE_SYNTHETIC_CV.contact.email!);
    expect(preview).toContain("data-aj-wm=\"1\"");
    expect(preview).toContain("stampPreview(P)");
    expect(preview).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(preview).toContain("@media print{html,body{display:none!important");
    expect(preview).not.toContain("fonts.googleapis.com");
    expect(preview).not.toContain("fonts.gstatic.com");

    const exported = renderDocumentHtml(tpl, SAMPLE_SYNTHETIC_CV, {
      seed: 7,
      mode: "export",
      recipeSha256: "deadbeef",
    });
    expect(exported).not.toContain("PREVIEW · regularcv.com");
    expect(exported).not.toContain("preview@regularcv.com");
    expect(exported).not.toContain("stampPreview");
    expect(exported).toContain(SAMPLE_SYNTHETIC_CV.contact.email!);
    expect(exported).not.toContain("noindex");
    expect(exported).toContain('<meta name="cv-recipe" content="sha256:deadbeef">');
    expect(exported).not.toContain("fonts.googleapis.com");
    expect(exported).not.toContain("fonts.gstatic.com");
  });

  test("static templates render cleanly with deep preview watermark and ZERO Google Fonts", () => {
    expect(STATIC_TEMPLATES.length).toBeGreaterThan(0);
    const st = STATIC_TEMPLATES[0]!;
    const prev = renderDocumentHtml(st, SAMPLE_SYNTHETIC_CV, { seed: 9, mode: "preview" });
    const exp = renderDocumentHtml(st, SAMPLE_SYNTHETIC_CV, { seed: 9, mode: "export", recipeSha256: "abc123" });
    expect(prev).toContain("PREVIEW · regularcv.com");
    expect(prev).toContain("preview@regularcv.com");
    expect(prev).toContain("data-aj-wm=\"1\"");
    expect(prev).not.toContain("fonts.googleapis.com");
    expect(exp).not.toContain("PREVIEW · regularcv.com");
    expect(exp).toContain("Priya Nair");
    expect(exp).toContain(SAMPLE_SYNTHETIC_CV.contact.email!);
    expect(exp).toContain("sha256:abc123");
    expect(exp).not.toContain("fonts.googleapis.com");
  });
});

describe("Vol. 4 templates (d15..d44)", () => {
  test("all 30 vol.4 templates carry manifest metadata (kind, area, lists, slots, fonts, personal: false) and unique kebab ids", () => {
    expect(VOL4_TEMPLATES.length).toBe(30);
    const ids = new Set<string>();
    const kinds = { animated: 0, still: 0, game: 0 };

    for (const t of VOL4_TEMPLATES) {
      expect(t.id).toMatch(/^vol4-d(1[5-9]|[23]\d|4[0-4])-[a-z0-9-]+$/);
      expect(ids.has(t.id)).toBe(false);
      ids.add(t.id);
      expect(t.personal).toBe(false);
      expect(t.vol).toBe(4);
      expect(["animated", "still", "game"]).toContain(t.kind);
      kinds[t.kind as keyof typeof kinds] += 1;
      expect(t.area && t.area.length > 0).toBe(true);
      expect(t.name.length).toBeGreaterThan(0);
      expect(t.formula.length).toBeGreaterThan(0);
      expect(t.fonts.length).toBeGreaterThan(0);
      expect(t.slots.length).toBeGreaterThanOrEqual(8);
      expect(t.lists && Object.keys(t.lists).length).toBeGreaterThan(0);
      // fit() runs cleanly without throwing on every vol.4 template
      expect(() => fit(SAMPLE_SYNTHETIC_CV, t)).not.toThrow();
      expect(() => fit(VOL4_MINIMAL_CV, t)).not.toThrow();
    }

    expect(kinds).toEqual({ animated: 11, still: 15, game: 4 });
  });

  test("all 30 vol.4 templates have ZERO placeholder or cross-CV leak tokens on Priya, Minimal (Sam Lee), Maya, and Sam Park", () => {
    const fixtures: [string, CVView][] = [
      ["Priya (SAMPLE_SYNTHETIC_CV)", SAMPLE_SYNTHETIC_CV],
      ["Minimal (Sam Lee)", VOL4_MINIMAL_CV],
      ["Maya", MAYA_CV],
      ["Sam Park", MINIMAL_CV],
    ];

    for (const [label, cv] of fixtures) {
      for (const t of VOL4_TEMPLATES) {
        const doc = renderDocumentHtml(t, cv, { seed: 20261128, mode: "export" });
        const briefMatch = PLACEHOLDER_LEAK_RE.exec(doc);
        expect(briefMatch, `${t.id} on ${label} matched placeholder leak regex: ${briefMatch?.[0]}`).toBeNull();

        const leaks = PLACEHOLDER_LEAK_TOKENS.filter((tok) => doc.toLowerCase().includes(tok.toLowerCase()));
        expect(leaks, `${t.id} on ${label} leaked: ${leaks.join(", ")}`).toEqual([]);

        // User's own name appears in title, aria-label, #cv-plain, and frozen VIEW
        expect(doc).toContain(`<title>${cv.name} — ${t.name}</title>`);
        expect(doc).toContain(`aria-label="${t.name}: CV of ${cv.name}"`);
        expect(doc).toContain(`<h1>${cv.name}</h1>`);
        expect(doc).toContain("const VIEW = ");
        expect(doc).toContain("get viewSeed()");
        expect(doc).not.toContain("Sample Candidate");
      }
    }
  });

  test("determinism: rendering all 30 vol.4 templates twice with same input & seed produces byte-identical output", () => {
    for (const t of VOL4_TEMPLATES) {
      const f1 = t.render(SAMPLE_SYNTHETIC_CV, { seed: 42 });
      const f2 = t.render(SAMPLE_SYNTHETIC_CV, { seed: 42 });
      expect(f1).toBe(f2);

      const exp1 = renderDocumentHtml(t, SAMPLE_SYNTHETIC_CV, { seed: 42, mode: "export", recipeSha256: "abc" });
      const exp2 = renderDocumentHtml(t, SAMPLE_SYNTHETIC_CV, { seed: 42, mode: "export", recipeSha256: "abc" });
      expect(exp1).toBe(exp2);

      const prev1 = renderDocumentHtml(t, VOL4_MINIMAL_CV, { seed: 7, mode: "preview" });
      const prev2 = renderDocumentHtml(t, VOL4_MINIMAL_CV, { seed: 7, mode: "preview" });
      expect(prev1).toBe(prev2);
    }
  });

  test("HARNESS-REQUEST p.3: zero Google Fonts or external stylesheet/network references across all 30 vol.4 exports & previews", () => {
    for (const t of VOL4_TEMPLATES) {
      for (const mode of ["export", "preview"] as const) {
        const doc = renderDocumentHtml(t, VOL4_MINIMAL_CV, { seed: 20261128, mode });
        expect(doc, `${t.id} (${mode}) contained fonts.googleapis.com`).not.toContain("fonts.googleapis.com");
        expect(doc, `${t.id} (${mode}) contained fonts.gstatic.com`).not.toContain("fonts.gstatic.com");
        expect(doc, `${t.id} (${mode}) contained external <link>`).not.toMatch(/<link\b[^>]*https?:\/\//i);
        // Strip benign inline SVG XML namespace (`http://www.w3.org/2000/svg` in preview data-URI watermark)
        const withoutXmlNs = doc.replace(/http:\/\/www\.w3\.org\/(?:2000\/svg|1999\/xhtml)/g, "");
        expect(withoutXmlNs, `${t.id} (${mode}) contained external http(s) URL`).not.toMatch(/https?:\/\//i);
      }
    }
  });

  test("edge inputs (empty fields, long names, XSS breakout payloads & apostrophes) never crash or break JS syntax across all 30 vol.4 templates", () => {
    const xssView: CVView = {
      ...SAMPLE_SYNTHETIC_CV,
      name: "Liam O'Connor <img src=x onerror=window.__XSS_IMG=1>",
      role: "Staff Engineer </script><script>window.__XSS_EXEC=1</script>",
      summary: "Test </script><script>window.__XSS_EXEC=1</script><img src=x onerror=window.__XSS_IMG=1>",
      jobs: [
        {
          when: "2023–2026",
          org: "O'Reilly & Sons <svg onload=window.__XSS_SVG=1>",
          title: "Principal </script><script>window.__XSS_JOB=1</script>",
          notes: ["built 'quoted' & <img src=x onerror=window.__XSS_NOTE=1> pipeline"],
        },
      ],
    };

    const edgeCases: [string, CVView][] = [
      ["empty", EMPTY_EDGE_CV],
      ["minimal", VOL4_MINIMAL_CV],
      ["long-name", LONG_NAME_CV],
      ["xss", xssView],
    ];

    for (const [label, cv] of edgeCases) {
      for (const t of VOL4_TEMPLATES) {
        for (const mode of ["preview", "export"] as const) {
          const doc = renderDocumentHtml(t, cv, { seed: 99, mode });
          if (label === "xss") {
            expect(doc, `${t.id} (${mode}) leaked raw script breakout`).not.toContain("<script>window.__XSS_");
            expect(doc, `${t.id} (${mode}) leaked raw img onerror`).not.toContain("<img src=x onerror=");
            expect(doc, `${t.id} (${mode}) leaked raw svg onload`).not.toContain("<svg onload=");
          }
          const scripts = [...doc.matchAll(/<script>([\s\S]*?)<\/script>/g)];
          expect(scripts.length).toBeGreaterThanOrEqual(3);
          for (const m of scripts) {
            expect(() => new Function(m[1]!), `${t.id} (${label}/${mode}) JS syntax error`).not.toThrow();
          }
        }
      }
    }
  });

  test("preview watermark parity & clean export across vol.4 kinds (animated, still, game)", () => {
    for (const id of ["vol4-d15-numbers-station", "vol4-d16-red-string", "vol4-d21-examine-candidate"]) {
      const tpl = getPublicTemplate(id)!;
      expect(tpl).toBeDefined();

      const preview = renderDocumentHtml(tpl, SAMPLE_SYNTHETIC_CV, { seed: 12, mode: "preview" });
      expect(preview).toContain("PREVIEW · regularcv.com");
      expect(preview).toContain("preview@regularcv.com");
      expect(preview).not.toContain(SAMPLE_SYNTHETIC_CV.contact.email!);
      expect(preview).toContain('data-aj-wm="1"');
      expect(preview).toContain("stampPreview(P)");
      expect(preview).toContain('<meta name="robots" content="noindex, nofollow">');
      expect(preview).toContain("@media print{html,body{display:none!important");

      const exported = renderDocumentHtml(tpl, SAMPLE_SYNTHETIC_CV, {
        seed: 12,
        mode: "export",
        recipeSha256: "cafebabe",
      });
      expect(exported).not.toContain("PREVIEW · regularcv.com");
      expect(exported).not.toContain("preview@regularcv.com");
      expect(exported).not.toContain("stampPreview");
      expect(exported).toContain(SAMPLE_SYNTHETIC_CV.contact.email!);
      expect(exported).toContain('<meta name="cv-recipe" content="sha256:cafebabe">');
    }
  });
});

describe("Plain CV + sanitized set2 (opera-game, bayeux-embroidery)", () => {
  const SAMIRA_MINIMAL_1JOB: CVView = {
    name: "Samira K.",
    role: "",
    summary: "",
    contact: { links: [] },
    languages: [],
    proof: [],
    jobs: [{ when: "2024–2026", org: null, title: "Engineer" }],
    stack: { groups: [] },
  };

  const SAMIRA_ZERO_JOBS: CVView = {
    name: "Samira K.",
    role: "Systems Engineer",
    summary: "",
    contact: { links: [] },
    languages: [],
    proof: [],
    jobs: [],
    stack: { groups: [] },
  };

  const XSS_EVERY_FIELD: CVView = {
    name: 'Samira K. <img src=x onerror="window.__XSS=1">',
    role: 'Architect </script><script>window.__XSS=2</script>',
    summary: 'Notes <svg onload="window.__XSS=3"> & quotes "test"',
    base: 'Lisbon <script>window.__XSS=4</script>, PT',
    hybrid: ['Porto <img src=x onerror=window.__XSS=5>'],
    contact: {
      email: 'samira@example.org"><script>window.__XSS=6</script>',
      web: 'javascript:window.__XSS=7',
      phone: '+351 <img src=x onerror=window.__XSS=8>',
      links: [{ label: 'GitHub <svg onload=window.__XSS=9>', url: 'javascript:window.__XSS=10' }],
    },
    languages: [['Portuguese <img src=x onerror=window.__XSS=11>', 'native <b>ok</b>']],
    span: '2020–2026 <script>window.__XSS=12</script>',
    highlight: {
      name: 'PulseKit <svg onload=window.__XSS=13>',
      role: 'Author <img src=x onerror=window.__XSS=14>',
      since: '2025 <b>now</b>',
      what: 'tooling </script><script>window.__XSS=15</script>',
      license: 'MIT <img src=x onerror=window.__XSS=16>',
      url: 'javascript:window.__XSS=17',
      install: 'pip install <script>window.__XSS=18</script>',
      features: ['feat <img src=x onerror=window.__XSS=19>'],
      duties: ['duty <svg onload=window.__XSS=20>'],
    },
    proof: [
      {
        doc: 'Spec <script>window.__XSS=21</script>',
        section: '§1 <img src=x onerror=window.__XSS=22>',
        what: 'proof <svg onload=window.__XSS=23>',
        count: 2,
        extra: 'extra </script><script>window.__XSS=24</script>',
      },
    ],
    jobs: [
      {
        when: '2024–2026 <img src=x onerror=window.__XSS=25>',
        org: 'Atlas Co <svg onload=window.__XSS=26>',
        place: 'Lisbon <script>window.__XSS=27</script>',
        title: 'Lead </script><script>window.__XSS=28</script>',
        notes: ['shipped <img src=x onerror=window.__XSS=29>'],
      },
    ],
    education: [
      {
        when: '2016–2020 <img src=x onerror=window.__XSS=30>',
        school: 'IST <svg onload=window.__XSS=31>',
        what: 'BSc </script><script>window.__XSS=32</script>',
      },
    ],
    stack: {
      primary: 'Go <img src=x onerror=window.__XSS=33>',
      groups: [{ label: 'Core <svg onload=window.__XSS=34>', items: ['SQL <script>window.__XSS=35</script>'] }],
    },
  };

  const TARGET_IDS = [
    "plain",
    "opera-game",
    "bayeux-embroidery",
    "holiday-poo",
    "bolero-march",
    "desktop-128k",
    "metamorphosis",
    "how-to-hire",
  ] as const;
  const STRICT_LEAK_RE = PLACEHOLDER_LEAK_RE;

  test("zero placeholder leak tokens on SAMPLE_SYNTHETIC_CV and minimal Samira K. (0 & 1 jobs) + long strings", () => {
    const fixtures: [string, CVView][] = [
      ["Priya (SAMPLE_SYNTHETIC_CV)", SAMPLE_SYNTHETIC_CV],
      ["Samira K. (1 job)", SAMIRA_MINIMAL_1JOB],
      ["Samira K. (0 jobs)", SAMIRA_ZERO_JOBS],
      ["Long name", LONG_NAME_CV],
    ];

    for (const id of TARGET_IDS) {
      const tpl = getPublicTemplate(id)!;
      expect(tpl, `${id} must be public`).toBeDefined();
      expect(tpl.personal).toBe(false);

      for (const [label, cv] of fixtures) {
        for (const mode of ["preview", "export"] as const) {
          const doc = renderDocumentHtml(tpl, cv, { seed: 20261128, mode });
          const leak = STRICT_LEAK_RE.exec(doc);
          expect(leak, `${id} (${label}/${mode}) matched placeholder leak: ${leak?.[0]}`).toBeNull();
          expect(doc).toContain(cv.name);
          expect(doc).not.toContain("fonts.googleapis.com");
          if (id === "plain") {
            expect(doc).toContain('id="cv-plain"');
            expect(doc).toContain(`aria-label="Plain CV: CV of ${cv.name}"`);
          }
          if (mode === "preview") {
            expect(doc).toContain("PREVIEW · regularcv.com");
            expect(doc).toContain('data-aj-wm="1"');
          } else {
            expect(doc).not.toContain("PREVIEW · regularcv.com");
          }
        }
      }
    }
  });

  test("XSS payloads in every CVView field are safely escaped and scripts parse cleanly across plain, set2, and illustrated parody templates", () => {
    for (const id of TARGET_IDS) {
      const tpl = getPublicTemplate(id)!;
      for (const mode of ["preview", "export"] as const) {
        const doc = renderDocumentHtml(tpl, XSS_EVERY_FIELD, { seed: 7, mode });
        expect(doc).not.toContain("<script>window.__XSS");
        expect(doc).not.toContain("<img src=x onerror=");
        expect(doc).not.toContain("<svg onload=");
        expect(doc).not.toMatch(/href="javascript:/i);
        const scripts = [...doc.matchAll(/<script>([\s\S]*?)<\/script>/g)];
        expect(scripts.length).toBeGreaterThanOrEqual(2);
        for (const m of scripts) {
          expect(() => new Function(m[1]!), `${id} (${mode}) JS syntax error`).not.toThrow();
        }
      }
    }
  });

  test("0-job CVs with education dates emit zero ungrounded fallback years across illustrated parody templates", () => {
    const eduOnlyCv: CVView = {
      name: "Nora Fischer",
      role: "Graduate Researcher",
      summary: "Studying consensus algorithms.",
      contact: { email: "nora@example.edu", links: [] },
      languages: [["English", "fluent"]],
      proof: [],
      jobs: [],
      education: [{ when: "2018–2022", school: "ETH Zurich", what: "BSc Computer Science" }],
      stack: { primary: "Rust", groups: [] },
    };
    const stripTags = (html: string) =>
      html
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<[^>]+>/g, " ");

    for (const id of ["holiday-poo", "bolero-march", "desktop-128k", "metamorphosis", "how-to-hire"] as const) {
      const tpl = getPublicTemplate(id)!;
      const frag = tpl.render(eduOnlyCv, { seed: 42 });
      expect(frag, `${id} leaked attachment ref`).not.toContain("uploaded_media");
      const vis = stripTags(frag);
      expect(verifyRenderedFacts(eduOnlyCv, vis), `${id} ungrounded facts`).toEqual([]);
      expect(vis).not.toContain("2020");
      expect(vis).not.toContain("2026");
    }
  });
});

test("exports do not assign a profession to a CV with no role", () => {
  const blank = { ...EMPTY_EDGE_CV, name: "Sam Example", jobs: [{ title: "", when: "2021–2024", org: null }] };
  for (const layout of PUBLIC_TEMPLATES) {
    const html = renderDocumentHtml(layout, blank, { mode: "export", seed: 4 });
    const visible = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/<[^>]+>/g, " ");
    expect.soft(visible.match(/\b(Engineer|Maintainer|Engineering Specialist)\b/i)?.[0], layout.id).toBeUndefined();
  }
});
