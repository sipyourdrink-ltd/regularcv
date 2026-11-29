import type { CVView } from '@regularcv/schema';

/** Synthetic full-featured CV fixture used to verify template rendering and isolation. */
export const STRANGER_CV: CVView = {
  name: 'Maya Levi',
  role: 'Distributed Storage & Telemetry Engineer',
  summary:
    'I design low-latency storage engines, Raft consensus layers, and deterministic simulation harnesses for cloud databases.',
  base: 'Berlin, Germany',
  hybrid: ['Munich', 'Hamburg'],
  contact: {
    email: 'maya@mayalevi.dev',
    web: 'mayalevi.dev',
    links: [{ label: 'GitHub' }, { label: 'Mastodon' }],
  },
  languages: [
    ['German', 'native'],
    ['English', 'fluent'],
  ],
  span: '2015–2026',
  years: 11,
  highlight: {
    name: 'KestrelDB',
    role: 'Creator',
    since: 'Feb 2025',
    what: 'embedded LSM-tree storage engine in Rust',
    license: 'MIT',
    url: 'kestreldb.org',
    install: 'cargo install kestreldb',
    features: [
      'deterministic fault injection',
      'write-ahead log',
      'snapshot isolation',
      'zero-copy compaction',
      'bloom filters',
      'gRPC stream API',
    ],
    duties: ['maintainer triage', 'fuzz testing', 'release engineering'],
  },
  proof: [
    {
      doc: 'Jepsen Note 2025',
      section: '§4.2',
      what: 'linearizability check under clock skew',
      count: 6,
      extra: 'incl. a Rust model checker',
    },
  ],
  jobs: [
    {
      when: '2022–2026',
      org: 'Nordwind Cloud GmbH',
      title: 'Staff Storage Engineer',
      notes: ['sharded WAL replication', 'eBPF disk latency tracing'],
    },
    {
      when: '2019–2022',
      org: 'Spree Analytics',
      title: 'Backend Systems Engineer',
      notes: ['columnar ingestion pipeline', 'gRPC service mesh'],
    },
    {
      when: '2017–2019',
      org: null,
      place: 'Munich',
      title: 'Independent Linux Kernel Consultant',
    },
    {
      when: '2015–2017',
      org: 'Elbe Instruments',
      place: 'Hamburg',
      title: 'Embedded Firmware Engineer',
      notes: ['C99 sensor telemetry', 'CAN bus diagnostics'],
    },
  ],
  stack: {
    primary: 'Rust',
    groups: [
      { label: 'Core', items: ['C++', 'Go', 'SQLite', 'RocksDB'] },
      { label: 'Systems', items: ['Raft', 'io_uring', 'eBPF', 'gRPC'] },
      { label: 'Ops', items: ['Linux', 'Nix', 'Grafana', 'WireGuard'] },
    ],
  },
};

/** Minimal edge-case CV: 2 jobs, no highlight, no proof, no hybrid. */
export const MINIMAL_CV: CVView = {
  name: 'Sam Park',
  role: 'Web Platform Engineer',
  summary: 'I build accessible web interfaces and design systems.',
  contact: {
    email: 'sam@sampark.example',
    links: [{ label: 'GitHub' }],
  },
  languages: [['English', 'native']],
  proof: [],
  jobs: [
    {
      when: '2023–2026',
      org: 'Harbor Studio',
      title: 'Frontend Engineer',
      notes: ['component library', 'WCAG AA audits'],
    },
    {
      when: '2021–2023',
      org: null,
      place: 'Seoul',
      title: 'Web Developer',
    },
  ],
  stack: {
    primary: 'TypeScript',
    groups: [{ label: 'Web', items: ['HTML', 'CSS', 'Preact'] }],
  },
};
