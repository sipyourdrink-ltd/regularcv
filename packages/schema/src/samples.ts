import type { CVView } from "./types.js";

/**
 * Neutral synthetic sample CV for testing, quick preview exploration,
 * and proving that templates render strangers' CVs cleanly without personal leakage.
 */
export const SAMPLE_SYNTHETIC_CV: CVView = {
  name: "Priya Nair",
  role: "Distributed Systems & Reliability Engineer",
  summary:
    "I design fault-tolerant storage pipelines, deterministic build systems, and clear operational tooling for teams running critical workloads.",
  base: "Bristol, UK",
  hybrid: ["London", "Bath"],
  contact: {
    email: "priya@nair-systems.example",
    web: "nair-systems.example",
    links: [
      { label: "GitHub", url: "https://github.com/priyanair-example" },
      { label: "LinkedIn", url: "https://linkedin.com/in/priyanair-example" },
    ],
  },
  languages: [
    ["English", "native"],
    ["Malayalam", "conversational"],
    ["German", "working"],
  ],
  span: "2016–2026",
  years: 10,
  highlight: {
    name: "LedgerLock",
    role: "Creator & Maintainer",
    since: "Feb 2025",
    what: "open-source deterministic migration runner for PostgreSQL clusters",
    license: "MIT",
    features: [
      "dry-run diff planner",
      "advisory lock guards",
      "replayable audit journal",
      "zero-downtime backfill",
      "checksum verification",
      "CLI & HTTP status endpoint",
      "Airgap bundle mode",
      "Prometheus metrics",
    ],
    duties: [
      "release engineering",
      "issue triage",
      "integration test matrix",
      "security advisories",
    ],
    url: "ledgerlock.example",
    install: "cargo install ledgerlock",
  },
  proof: [
    {
      doc: "Postgres Migration Safety RFC",
      section: "§4.2",
      what: "lock-timeout recovery protocol and reproducible chaos test suite",
      count: 6,
      extra: "incl. Rust CLI verifier",
    },
  ],
  jobs: [
    {
      when: "2023–2026",
      org: "Northbridge Telemetry Ltd",
      place: "Bristol",
      title: "Staff Infrastructure Engineer",
      notes: [
        "ClickHouse & Kafka ingestion pipeline",
        "multi-region Terraform modules on AWS",
        "on-call runbooks and chaos drills",
      ],
    },
    {
      when: "2020–2023",
      org: "Kestrel Clearing Systems",
      place: "London",
      title: "Backend & Storage Engineer",
      notes: [
        "Go settlement services over PostgreSQL",
        "gRPC schema governance",
        "CI build caching and reproducible containers",
      ],
    },
    {
      when: "2018–2020",
      org: null,
      place: "Bristol",
      title: "Linux Systems Administrator",
      notes: ["bare-metal provisioning with Ansible", "backup verification and monitoring"],
    },
    {
      when: "2016–2018",
      org: "Avon Broadcast Engineering",
      place: "Bristol",
      title: "Junior Network & Broadcast Operations Engineer",
      notes: ["scheduled playout automation", "switching and monitoring"],
    },
  ],
  education: [
    {
      when: "2012–2016",
      school: "University of Bristol",
      what: "BEng · Computer Systems Engineering",
    },
  ],
  stack: {
    primary: "Rust",
    groups: [
      { label: "Backend", items: ["Rust", "Go", "PostgreSQL", "ClickHouse", "Kafka", "Redis"] },
      { label: "Systems", items: ["deterministic builds", "gRPC", "audit logs", "chaos testing", "SQL migrations"] },
      { label: "Infra", items: ["Linux", "Docker", "Kubernetes", "Terraform", "Ansible", "AWS", "Prometheus", "Grafana"] },
    ],
  },
  meta: {
    locale: "en",
    dir: "ltr",
    seed: 20261128,
  },
};
