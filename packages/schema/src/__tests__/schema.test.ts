import { describe, expect, test } from "vitest";
import {
  SAMPLE_SYNTHETIC_CV,
  checkCVViewFacts,
  cvViewToVol3CV,
  deriveSpanAndYears,
  fit,
  fromView,
  normalizeCVView,
  toView,
  verifyRenderedFacts,
  type Template,
} from "../index.js";

describe("CVView round-trip (toView / fromView)", () => {
  test("losslessly round-trips SAMPLE_SYNTHETIC_CV through JSON Resume v1 + x-cv", () => {
    const jr = fromView(SAMPLE_SYNTHETIC_CV);
    expect(jr.basics?.name).toBe("Priya Nair");
    expect(jr["x-cv"]?.highlight?.name).toBe("LedgerLock");
    const back = toView(jr);
    expect(back).toEqual(SAMPLE_SYNTHETIC_CV);
  });

  test("preserves cross-year ISO dates in standard JSON Resume fields", () => {
    const job = { startDate: "2022-10", endDate: "2024-02" };
    const school = { institution: "Example School", startDate: "2019-10-10", endDate: "2022-06-17" };
    const exported = fromView(toView({ work: [job], education: [school] }));
    expect(exported.work?.[0]).toMatchObject(job);
    expect(exported.education?.[0]).toMatchObject(school);
  });

  test.each([
    ["2021-05", "2021-05", undefined],
    ["2021-05-31", "2021-05-31", undefined],
    ["2021-05 →", "2021-05", undefined],
    ["2021-05 - 2023-11", "2021-05", "2023-11"],
    ["2018-2020", "2018", "2020"],
    ["Feb–Aug 2026", "Feb 2026", "Aug 2026"],
  ])("exports the date boundaries of %s", (when, startDate, endDate) => {
    const view = normalizeCVView({ jobs: [{ when, org: null, title: "Engineer" }] });
    const work = fromView(view).work?.[0];
    expect(work?.startDate).toBe(startDate);
    expect(work?.endDate).toBe(endDate);
  });

  test("preserves org: null jobs without inventing an employer", () => {
    const jr = fromView(SAMPLE_SYNTHETIC_CV);
    const back = toView(jr);
    const sysadmin = back.jobs.find((j) => j.title === "Linux Systems Administrator");
    expect(sysadmin).toBeDefined();
    expect(sysadmin?.org).toBeNull();
    expect(sysadmin?.place).toBe("Bristol");
  });

  test("preserves overlapping jobs and derives span/years when omitted", () => {
    const jobs = [
      { when: "Feb–Aug 2026", org: "Acme", title: "Platform Tools" },
      { when: "2022–2024", org: "Beta", title: "DevEx" },
      { when: "2019–2022", org: null, place: "Bristol", title: "Sysadmin" },
    ];
    const derived = deriveSpanAndYears(jobs, "Apr 2026");
    expect(derived).toEqual({ span: "2019–2026", years: 7 });
  });

  test("cvViewToVol3CV maps stranger CV cleanly without leaking external names", () => {
    const v3 = cvViewToVol3CV(SAMPLE_SYNTHETIC_CV);
    expect(v3.name).toBe("Priya Nair");
    expect(v3.highlight.name).toBe("LedgerLock");
    expect(v3.proof.doc).toBe("Postgres Migration Safety RFC");
    expect(v3.stack.primary).toBe("Rust");
  });

  test("normalizeCVView handles minimal input safely", () => {
    const v = normalizeCVView({ name: "  Sam Lee ", jobs: [{ when: "2022–2025", org: "", title: "Engineer" }] });
    expect(v.name).toBe("Sam Lee");
    expect(v.jobs[0]?.org).toBeNull();
    expect(v.span).toBe("2022–2025");
    expect(v.years).toBe(3);
  });
});

describe("fit()", () => {
  test("returns overflows only", () => {
    const dummy: Pick<Template, "slots"> = {
      slots: [
        { id: "name", source: "name", maxChars: 40 },
        { id: "summary", source: "summary", maxChars: 30 },
        { id: "jobTitle", source: "jobs[*].title", maxChars: 24 },
      ],
    };
    const res = fit(SAMPLE_SYNTHETIC_CV, dummy);
    expect(res.find((o) => o.slot === "name")).toBeUndefined();
    expect(res.find((o) => o.slot === "summary")).toEqual({
      slot: "summary",
      used: SAMPLE_SYNTHETIC_CV.summary.length,
      max: 30,
    });
    expect(res.some((o) => o.slot.startsWith("jobTitle["))).toBe(true);
  });

  test("handles vol.4 chained subscripts (languages[*][0]) and pipe fallback sources", () => {
    const dummy: Pick<Template, "slots"> = {
      slots: [
        { id: "langName", source: "languages[*][0]", maxChars: 6 },
        { id: "badge", source: "proof[*].count|highlight.name|role|name", maxChars: 4 },
      ],
    };
    const res = fit(SAMPLE_SYNTHETIC_CV, dummy);
    // "English" (7) and "Malayalam" (9) overflow maxChars 6; "German" (6) fits
    expect(res.filter((o) => o.slot.startsWith("langName[")).length).toBe(2);
    // proof[0].count is 6 ("6", length 1 <= 4) so badge fits
    expect(res.find((o) => o.slot.startsWith("badge"))).toBeUndefined();

    // Without proof, fallback resolves to highlight.name ("LedgerLock", length 10 > 4)
    const noProof = { ...SAMPLE_SYNTHETIC_CV, proof: [] };
    const res2 = fit(noProof, dummy);
    expect(res2.find((o) => o.slot.startsWith("badge"))?.used).toBe("LedgerLock".length);
  });
});

describe("Fact rules", () => {
  test("clean synthetic CV passes checkCVViewFacts", () => {
    expect(checkCVViewFacts(SAMPLE_SYNTHETIC_CV)).toEqual([]);
  });

  test("flags unverifiable qualifiers, star ratings, and protected attributes", () => {
    const bad = {
      ...SAMPLE_SYNTHETIC_CV,
      role: "World-class 10x Engineer",
      summary: "Date of birth: 1990-01-01. Python 5/5 stars.",
    };
    const issues = checkCVViewFacts(bad);
    expect(issues.some((i) => i.rule === 2)).toBe(true);
    expect(issues.some((i) => i.rule === 5 && i.severity === "error")).toBe(true);
  });

  test("verifyRenderedFacts flags invented percentages and foreign years", () => {
    const issues = verifyRenderedFacts(
      SAMPLE_SYNTHETIC_CV,
      "Priya Nair (2016–2026) improved throughput by 42% in 1999.",
    );
    expect(issues.some((i) => i.rule === 2 && i.token === "42%")).toBe(true);
    expect(issues.some((i) => i.rule === 1 && i.token === "1999")).toBe(true);
  });

  test("verifyRenderedFacts passes when numbers/years exist in source or allowlist", () => {
    const issues = verifyRenderedFacts(
      SAMPLE_SYNTHETIC_CV,
      "Priya Nair · 2016–2026 · 10 years · LedgerLock · PAYMENT 1 INTERVIEW",
    );
    expect(issues).toEqual([]);
  });
});
