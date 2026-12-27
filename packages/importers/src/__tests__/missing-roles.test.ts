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
