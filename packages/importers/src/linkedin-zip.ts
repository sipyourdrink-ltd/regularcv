import { deriveSpanAndYears, normalizeCVView, type CVJob, type CVView } from "@regularcv/schema";

/** RFC 4180 CSV parser (handles quoted commas, escaped quotes, embedded newlines). */
export function parseCsv(text: string): Record<string, string>[] {
  const clean = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const nonEmpty = rows.filter((r) => r.some((c) => c.trim().length > 0));
  if (nonEmpty.length < 2) return [];
  const header = nonEmpty[0]!.map((h) => h.trim());
  const out: Record<string, string>[] = [];
  for (let i = 1; i < nonEmpty.length; i++) {
    const r = nonEmpty[i]!;
    const rec: Record<string, string> = {};
    for (let j = 0; j < header.length; j++) {
      rec[header[j]!] = (r[j] ?? "").trim();
    }
    out.push(rec);
  }
  return out;
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("DecompressionStream unavailable for deflated ZIP entry");
  }
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  void writer.write(copy);
  void writer.close();
  const chunks: Uint8Array[] = [];
  const reader = ds.readable.getReader();
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.byteLength;
  }
  return out;
}

/** Zero-dependency ZIP reader supporting method 0 (Store) and method 8 (Deflate). */
export async function readZipEntries(bytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Locate End of Central Directory record (signature 0x06054b50)
  let eocd = -1;
  const minPos = Math.max(0, bytes.byteLength - 65557);
  for (let i = bytes.byteLength - 22; i >= minPos; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Not a valid ZIP archive (missing EOCD)");

  const totalEntries = dv.getUint16(eocd + 10, true);
  const cdOffset = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const files = new Map<string, Uint8Array>();

  let pos = cdOffset;
  for (let idx = 0; idx < totalEntries && pos + 46 <= bytes.byteLength; idx++) {
    if (dv.getUint32(pos, true) !== 0x02014b50) break;
    const method = dv.getUint16(pos + 10, true);
    const compSize = dv.getUint32(pos + 20, true);
    const nameLen = dv.getUint16(pos + 28, true);
    const extraLen = dv.getUint16(pos + 30, true);
    const commentLen = dv.getUint16(pos + 32, true);
    const localOffset = dv.getUint32(pos + 42, true);
    const name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    pos += 46 + nameLen + extraLen + commentLen;

    if (name.endsWith("/") || localOffset + 30 > bytes.byteLength) continue;
    if (dv.getUint32(localOffset, true) !== 0x04034b50) continue;
    const lNameLen = dv.getUint16(localOffset + 26, true);
    const lExtraLen = dv.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const rawSlice = bytes.subarray(dataStart, dataStart + compSize);

    if (method === 0) {
      files.set(name, rawSlice);
    } else if (method === 8) {
      files.set(name, await inflateRaw(rawSlice));
    }
  }
  return files;
}

function findEntryText(entries: Map<string, Uint8Array>, basename: string): string | null {
  const target = basename.toLowerCase();
  const dec = new TextDecoder();
  for (const [k, v] of entries.entries()) {
    const base = k.split("/").pop()?.toLowerCase() ?? "";
    if (base === target) return dec.decode(v);
  }
  return null;
}

function normalizeProficiency(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes("native") || s.includes("bilingual")) return "native";
  if (s.includes("full") || s.includes("fluent")) return "fluent";
  if (s.includes("professional")) return "working";
  if (s.includes("limited") || s.includes("elementary")) return "conversational";
  return raw.trim().toLowerCase() || "working";
}

/** Parse official LinkedIn data export ZIP (Profile.csv, Positions.csv, Skills.csv, Languages.csv, Education.csv). */
export async function parseLinkedInZip(bytes: Uint8Array): Promise<CVView> {
  const entries = await readZipEntries(bytes);
  const profileCsv = findEntryText(entries, "Profile.csv");
  const positionsCsv = findEntryText(entries, "Positions.csv");
  const skillsCsv = findEntryText(entries, "Skills.csv");
  const languagesCsv = findEntryText(entries, "Languages.csv");
  const educationCsv = findEntryText(entries, "Education.csv");
  const emailCsv = findEntryText(entries, "Email Addresses.csv");

  if (!profileCsv && !positionsCsv && !skillsCsv) {
    throw new Error("LinkedIn ZIP missing expected CSV files (Profile.csv / Positions.csv / Skills.csv)");
  }

  const prof = profileCsv ? parseCsv(profileCsv)[0] ?? {} : {};
  const firstName = prof["First Name"] ?? "";
  const lastName = prof["Last Name"] ?? "";
  const name = `${firstName} ${lastName}`.trim() || "LinkedIn Candidate";
  const role = prof["Headline"] ?? "";
  const summary = prof["Summary"] ?? "";
  const base = prof["Geo Location"] || undefined;

  let web: string | undefined;
  const links: { label: string; url?: string }[] = [];
  if (prof["Websites"]) {
    const rawSites = prof["Websites"].replace(/^\[|\]$/g, "").split(",");
    for (const s of rawSites) {
      const urlM = /(https?:\/\/[^\s,\]]+)/i.exec(s);
      if (urlM) {
        const u = urlM[1]!;
        if (/github\.com/i.test(u)) links.push({ label: "GitHub", url: u });
        else if (!web) web = u.replace(/^https?:\/\//i, "");
      }
    }
  }

  let email: string | undefined;
  if (emailCsv) {
    const emails = parseCsv(emailCsv);
    const primaryRow = emails.find((r) => /yes|true/i.test(r["Primary"] ?? "")) ?? emails[0];
    if (primaryRow?.["Email Address"]) email = primaryRow["Email Address"].trim();
  }

  const jobs: CVJob[] = positionsCsv
    ? parseCsv(positionsCsv)
        .filter((r) => Boolean(r["Title"] || r["Company Name"]))
        .map((r) => {
          const start = r["Started On"] ?? "";
          const end = r["Finished On"] ?? "";
          const when = start && end ? `${start}–${end}` : start ? `${start} →` : end;
          const org = r["Company Name"]?.trim() || null;
          const place = r["Location"]?.trim() || undefined;
          const desc = (r["Description"] ?? "")
            .split(/\n|•|▪/)
            .map((s) => s.replace(/^[-*]\s*/, "").trim())
            .filter(Boolean);
          return {
            when,
            org,
            ...(place ? { place } : {}),
            title: r["Title"] || "Role",
            ...(desc.length > 0 ? { notes: desc } : {}),
          };
        })
    : [];

  const skillItems = skillsCsv
    ? parseCsv(skillsCsv)
        .map((r) => r["Name"] ?? "")
        .filter(Boolean)
    : [];

  const languages: [string, string][] = languagesCsv
    ? parseCsv(languagesCsv)
        .filter((r) => Boolean(r["Name"]))
        .map((r) => [r["Name"]!, normalizeProficiency(r["Proficiency"] ?? "")])
    : [];

  const education = educationCsv
    ? parseCsv(educationCsv)
        .filter((r) => Boolean(r["School Name"]))
        .map((r) => {
          const s = r["Start Date"] ?? "";
          const e = r["End Date"] ?? "";
          return {
            when: s && e ? `${s}–${e}` : s || e,
            school: r["School Name"]!,
            what: [r["Degree Name"], r["Notes"]].filter(Boolean).join(" · "),
          };
        })
    : [];

  const derived = deriveSpanAndYears(jobs);
  return normalizeCVView({
    name,
    role,
    summary,
    ...(base ? { base } : {}),
    contact: {
      ...(email ? { email } : {}),
      ...(web ? { web } : {}),
      links,
    },
    languages,
    ...(derived.span ? { span: derived.span } : {}),
    ...(derived.years != null ? { years: derived.years } : {}),
    proof: [],
    jobs,
    ...(education.length > 0 ? { education } : {}),
    stack: {
      ...(skillItems[0] ? { primary: skillItems[0] } : {}),
      groups: skillItems.length > 0 ? [{ label: "Skills", items: skillItems }] : [],
    },
  });
}
