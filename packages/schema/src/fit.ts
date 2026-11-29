import type { CVView, FitOverflow, Template } from "./types.js";

function resolveSingleSource(obj: unknown, source: string): string[] {
  const segments = source
    .replace(/^\$\.?/, "")
    .split(".")
    .filter(Boolean);

  let current: unknown[] = [obj];

  for (const seg of segments) {
    const m = /^([^[]+)((?:\[(?:\*|\d+)\])*)$/.exec(seg);
    if (!m) continue;
    const prop = m[1]!;
    const bracketChain = m[2] || "";

    let step: unknown[] = [];
    for (const item of current) {
      if (item == null || typeof item !== "object") continue;
      const val = (item as Record<string, unknown>)[prop];
      if (val != null) step.push(val);
    }

    const indices = [...bracketChain.matchAll(/\[(\*|\d+)\]/g)].map((x) => x[1]!);
    for (const idx of indices) {
      const next: unknown[] = [];
      for (const val of step) {
        if (!Array.isArray(val)) continue;
        if (idx === "*") {
          next.push(...val);
        } else {
          const el = val[Number(idx)];
          if (el !== undefined) next.push(el);
        }
      }
      step = next;
    }

    current = step;
  }

  const out: string[] = [];
  for (const v of current) {
    if (typeof v === "string") {
      out.push(v);
    } else if (typeof v === "number") {
      out.push(String(v));
    } else if (Array.isArray(v)) {
      const flat = v
        .map((x) => (Array.isArray(x) ? x.join(" ") : typeof x === "string" ? x : ""))
        .filter(Boolean)
        .join(" · ");
      if (flat) out.push(flat);
    }
  }
  return out;
}

/**
 * Resolve a JSONPath-ish slot source path into one or more rendered text strings.
 * Supports dot properties, numeric indices (`jobs[0].title`), chained subscripts (`languages[*][0]`),
 * wildcards (`jobs[*].notes`), and `|` fallback alternatives (`proof[*].count|highlight.name|role|name`).
 */
export function resolveSourceStrings(obj: unknown, source: string): string[] {
  if (!source.includes("|")) {
    return resolveSingleSource(obj, source);
  }
  for (const alt of source.split("|")) {
    const trimmed = alt.trim();
    if (!trimmed) continue;
    const resolved = resolveSingleSource(obj, trimmed);
    if (resolved.length > 0) return resolved;
  }
  return [];
}

/**
 * Compute slot overflows for a CVView against a Template's SlotSpec[].
 * Returns overflows ONLY (empty array = everything fits cleanly).
 */
export function fit(view: CVView, t: Pick<Template, "slots">): FitOverflow[] {
  const overflows: FitOverflow[] = [];
  for (const slot of t.slots) {
    const strings = resolveSourceStrings(view, slot.source);
    if (strings.length === 0) continue;
    const isWildcard = slot.source.includes("[*]");
    if (isWildcard) {
      strings.forEach((str, i) => {
        if (str.length > slot.maxChars) {
          overflows.push({
            slot: `${slot.id}[${i}]`,
            used: str.length,
            max: slot.maxChars,
          });
        }
      });
    } else {
      const joined = strings.join(" · ");
      if (joined.length > slot.maxChars) {
        overflows.push({
          slot: slot.id,
          used: joined.length,
          max: slot.maxChars,
        });
      }
    }
  }
  return overflows;
}
