import { expect, test } from "vitest";
import { cvViewToVol3CV, fromView } from "@regularcv/schema";
import { parsePlainTextCV, parseJsonResume, parseLinkedInZip, parsePdfCV } from "../index.js";
import { buildSamplePdf, buildTestZip } from "./test-builders.js";

const lines = ["Sam Example", "Experience", "2021–2024", "Projects", "Star Map"];
test("missing roles stay blank in text and export, including a dated project", () => {
  for (const project of ["Star Map", "Star Map | 2022–2024", "Star Map — 2022–2024"]) {
    const cv = parsePlainTextCV([...lines.slice(0, -1), project].join("\n"));
    expect(cv.jobs[0]?.title).toBe("");
    expect(cv.highlight?.role).toBe("");
    const exported = fromView(cv);
    expect(exported.work?.[0]?.position ?? "").toBe("");
    expect(exported.projects?.[0]?.roles ?? []).toEqual([]);
    expect(parseJsonResume(exported).highlight?.role).toBe("");
  }
});
test("a text PDF does not create a position", async () => {
  const cv = await parsePdfCV(buildSamplePdf(["Sam Example", "Experience", "2021 to 2024", "Projects", "Star Map"]));
  expect(cv.jobs[0]?.title).toBe("");
  expect(cv.highlight?.role).toBe("");
});
test("an explicit position must not leak into an unrelated project in the layout", () => {
  const cv = parsePlainTextCV("Sam Example\nExperience\n2021–2024 | Curator | Gallery\nProjects\nStar Map");
  expect(cv.jobs[0]?.title).toBe("Curator");
  expect(cvViewToVol3CV(cv).highlight.role).toBe("");
  expect(parsePlainTextCV("Sam Example\nProjects\nStar Map | Maintainer").highlight?.role).toBe("Maintainer");
});
test("JSON Resume and LinkedIn import only supplied positions", async () => {
  const json = parseJsonResume({ basics: { name: "Sam Example" }, projects: [{ name: "Star Map" }] });
  expect(json.highlight?.role).toBe("");
  const cv = await parseLinkedInZip(buildTestZip({
    "Profile.csv": "First Name,Last Name\nSam,Example",
    "Positions.csv": "Company Name,Title\nOne,\nTwo,Engineer",
  }));
  expect(cv.jobs.map(j => j.title)).toEqual(["", "Engineer"]);
});

test.each([
  ["2022–2024 | Star Map | Maintainer", "Maintainer", "2022–2024"],
  ["Star Map | 2022–2024 | Maintainer", "Maintainer", "2022–2024"],
  ["Star Map | (2022–2024)", "", "2022–2024"],
  ["Star Map | 2024", "", "2024"],
  ["Star Map | Feb 2025", "", "Feb 2025"],
  ["Star Map | 2023-01 – 2024-03", "", "2023-01 – 2024-03"],
  ["Star Map — Maintainer (2022–2024)", "Maintainer", "2022–2024"],
  ["Star Map | | Built a map", "", ""],
])("keeps project fields distinct in %s", (line, role, since) => {
  const cv = parsePlainTextCV("Sam Example\nProjects\n" + line);
  expect(cv.highlight).toMatchObject({ name: "Star Map", role, since });
  expect(parseJsonResume(fromView(cv)).highlight).toMatchObject({ name: "Star Map", role, since });
});
test("an empty job column keeps the employer in its own field and survives draft import", () => {
  const cv = parsePlainTextCV("Sam Example\nExperience\n2021–2024 | | Gallery\nProjects\nStar Map | Maintainer");
  expect(cv.jobs[0]).toMatchObject({ title: "", org: "Gallery" });
  expect(parseJsonResume(JSON.stringify(cv))).toEqual(cv);
});

test.each(["—", "–", "|", "·"])("preserves positional fields around a date separated by %s", (sep) => {
  const row = (...fields: string[]) => fields.join(" " + sep + " ");
  for (const date of ["2022–2024", "2023-01 – 2024-03", "(2024)", "2024 →", "Jan 2023 – Dec 2024"]) {
    const cv = parsePlainTextCV(["Sam Example", "Experience", row("2021–2024", "", "Gallery"), "Projects", row("Star Map", date, "Maintainer")].join("\n"));
    expect(cv.jobs[0]).toMatchObject({ title: "", org: "Gallery" });
    expect(cv.highlight).toMatchObject({ name: "Star Map", role: "Maintainer", since: date.replace(/[()]/g, "") });
    const noRole = parsePlainTextCV("Sam Example\nProjects\n" + row("Star Map", date));
    expect(noRole.highlight?.role).toBe("");
  }
});
