import { describe, expect, test } from "vitest";
import { SAMPLE_SYNTHETIC_CV, fromView } from "@regularcv/schema";
import {
  parseJsonResume,
  parseLinkedInZip,
  parsePdfCV,
  parsePlainTextCV,
} from "../index.js";
import { buildSamplePdf, buildTestZip } from "./test-builders.js";

describe("Importers", () => {
  test("parsePlainTextCV extracts name, role, contact, jobs (including org: null), stack, languages", () => {
    const raw = `
Priya Nair
Distributed Systems & Reliability Engineer
priya@nair-systems.example · nair-systems.example · https://github.com/priyanair-example
Base: Bristol, UK (hybrid: London, Bath)

Summary
I build reliable storage engines and reproducible tooling.

Experience
2023–2026 | Staff Infrastructure Engineer | Northbridge Telemetry Ltd | Bristol
- ClickHouse & Kafka pipelines
- Multi-region Terraform on AWS
2018–2020 · Linux Systems Administrator, Bristol
- Bare-metal Ansible automation

Stack
Primary: Rust
Backend: Rust, Go, PostgreSQL, ClickHouse
Infra: Linux, Docker, Kubernetes, Terraform

Languages
English (native) · German (working)
`;
    const view = parsePlainTextCV(raw);
    expect(view.name).toBe("Priya Nair");
    expect(view.role).toContain("Distributed Systems");
    expect(view.contact.email).toBe("priya@nair-systems.example");
    expect(view.base).toBe("Bristol, UK");
    expect(view.hybrid).toEqual(["London", "Bath"]);
    expect(view.jobs.length).toBe(2);
    expect(view.jobs[0]?.org).toBe("Northbridge Telemetry Ltd");
    expect(view.jobs[1]?.org).toBeNull();
    expect(view.jobs[1]?.place).toBe("Bristol");
    expect(view.stack.primary).toBe("Rust");
    expect(view.languages).toEqual([
      ["English", "native"],
      ["German", "working"],
    ]);
  });

  test("parseJsonResume round-trips JSON Resume string", () => {
    const json = JSON.stringify(fromView(SAMPLE_SYNTHETIC_CV));
    const view = parseJsonResume(json);
    expect(view.name).toBe("Priya Nair");
    expect(view.jobs.length).toBe(4);
    expect(view.highlight?.name).toBe("LedgerLock");
  });

  test("parseLinkedInZip parses synthetic official LinkedIn export ZIP", async () => {
    const zip = buildTestZip({
      "Profile.csv":
        "First Name,Last Name,Headline,Summary,Geo Location,Websites\n" +
        'Jordan,Park,Platform Security Engineer,"Security automation and reproducible builds.","Toronto, Canada","[PERSONAL:https://jordanpark.example,OTHER:https://github.com/jpark]"\n',
      "Email Addresses.csv": "Email Address,Primary\njordan@jordanpark.example,Yes\n",
      "Positions.csv":
        "Company Name,Title,Description,Location,Started On,Finished On\n" +
        'Maple Cloud Inc,Senior Security Engineer,"Built OIDC federation\nAutomated audit trails",Toronto,Jan 2022,Nov 2026\n' +
        ',Systems Administrator,"Managed Linux fleet",Ottawa,2019,2021\n',
      "Skills.csv": "Name\nGo\nKubernetes\nTerraform\n",
      "Languages.csv": "Name,Proficiency\nEnglish,Native or bilingual proficiency\nFrench,Professional working proficiency\n",
      "Education.csv": "School Name,Degree Name,Start Date,End Date,Notes\nUniversity of Waterloo,BSc CS,2015,2019,\n",
    });

    const view = await parseLinkedInZip(zip);
    expect(view.name).toBe("Jordan Park");
    expect(view.contact.email).toBe("jordan@jordanpark.example");
    expect(view.base).toBe("Toronto, Canada");
    expect(view.jobs.length).toBe(2);
    expect(view.jobs[0]?.org).toBe("Maple Cloud Inc");
    expect(view.jobs[1]?.org).toBeNull();
    expect(view.stack.primary).toBe("Go");
    expect(view.languages).toEqual([
      ["English", "native"],
      ["French", "working"],
    ]);
    expect(view.education?.[0]?.school).toBe("University of Waterloo");
  });

  test("parsePdfCV extracts text from a generated sample PDF", async () => {
    const pdfBytes = buildSamplePdf([
      "Dana Cohen",
      "Data Infrastructure Engineer",
      "dana@example.org",
      "Experience",
      "2021-2026 | Data Engineer | Northwind Analytics",
      "- Built ClickHouse ingestion jobs",
      "Skills",
      "Backend: Python, SQL, ClickHouse",
    ]);
    const view = await parsePdfCV(pdfBytes);
    expect(view.name).toBe("Dana Cohen");
    expect(view.contact.email).toBe("dana@example.org");
    expect(view.jobs.length).toBe(1);
    expect(view.jobs[0]?.org).toBe("Northwind Analytics");
    expect(view.stack.primary).toBe("Python");
  });
});
