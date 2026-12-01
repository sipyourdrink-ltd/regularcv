import { checkCVViewFacts, type CVView } from "@regularcv/schema";
import { sydIconSvg } from "../icons.js";

export interface EditCallbacks {
  onChange(view: CVView): void;
  onSaveLocal(): void;
  onForgetAll(): void;
  onNext(): void;
}

export function renderEditStep(container: HTMLElement, view: CVView, cb: EditCallbacks): void {
  container.innerHTML = "";

  // Fact rules banner
  const rulesCard = document.createElement("div");
  rulesCard.className = "card";
  rulesCard.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
      <div>
        <h1>Review &amp; edit your CV</h1>
        <p class="muted" style="margin-bottom:6px">
          Fact rules: no invented percentages, star ratings, or multipliers unless you wrote them; overlapping dates stay overlapping; leave employer blank when none applies; omit photo, age, DOB, family, or home address.
        </p>
      </div>
      <div class="row-actions">
        <button type="button" class="btn sm" id="aj-save-local">Save draft in browser</button>
        <button type="button" class="btn sm danger" id="aj-forget-all">Forget everything</button>
        <button type="button" class="btn primary" id="aj-to-gallery">Choose layout ${sydIconSvg("arrow-right", 14)}</button>
      </div>
    </div>
    <div id="aj-fact-issues"></div>
  `;
  container.appendChild(rulesCard);

  const renderIssues = () => {
    const host = rulesCard.querySelector("#aj-fact-issues")!;
    const cur = checkCVViewFacts(view);
    const missing: string[] = [];
    if (!view.role || !view.role.trim()) {
      missing.push("Headline / Role is empty — add a 1-line headline below.");
    }
    if (!Array.isArray(view.jobs) || view.jobs.length === 0) {
      missing.push("No experience / roles detected yet — add at least one role below.");
    }
    if (cur.length === 0 && missing.length === 0) {
      host.innerHTML = `<div class="banner ok" style="margin:8px 0 0">Fact check: 0 issues detected.</div>`;
    } else {
      const total = missing.length + cur.length;
      const heading =
        cur.length === 0
          ? "Incomplete CV — review before choosing a layout:"
          : `Fact check warnings (${total}):`;
      host.innerHTML = `<div class="banner warn" role="status" style="margin:8px 0 0"><strong></strong><ul style="margin:4px 0 0 18px;padding:0"></ul></div>`;
      host.querySelector("strong")!.textContent = heading;
      const ul = host.querySelector("ul")!;
      for (const msg of missing) {
        const li = document.createElement("li");
        li.textContent = msg;
        ul.appendChild(li);
      }
      for (const is of cur) {
        const li = document.createElement("li");
        li.textContent = `[Rule ${is.rule} · ${is.field}] ${is.message}`;
        ul.appendChild(li);
      }
    }
  };
  renderIssues();

  const notify = () => {
    cb.onChange(view);
    renderIssues();
  };

  rulesCard.querySelector("#aj-save-local")!.addEventListener("click", () => cb.onSaveLocal());
  rulesCard.querySelector("#aj-forget-all")!.addEventListener("click", () => cb.onForgetAll());
  rulesCard.querySelector("#aj-to-gallery")!.addEventListener("click", () => cb.onNext());

  // Basics & Contact
  const grid = document.createElement("div");
  grid.className = "grid-2";

  const basicsCard = document.createElement("div");
  basicsCard.className = "card";
  basicsCard.innerHTML = `<h3>Identity &amp; Summary</h3>`;
  const mkInput = (label: string, val: string, onSet: (v: string) => void, multiline = false) => {
    const lbl = document.createElement("label");
    lbl.className = "field";
    const sp = document.createElement("span");
    sp.textContent = label;
    const inp = multiline ? document.createElement("textarea") : document.createElement("input");
    if (!multiline) (inp as HTMLInputElement).type = "text";
    else (inp as HTMLTextAreaElement).rows = 3;
    inp.value = val;
    inp.addEventListener("input", () => {
      onSet(inp.value);
      notify();
    });
    lbl.append(sp, inp);
    return lbl;
  };

  basicsCard.append(
    mkInput("Full name", view.name, (v) => { view.name = v; }),
    mkInput("Headline / Role (1 line)", view.role, (v) => { view.role = v; }),
    mkInput("Summary (1–2 sentences)", view.summary, (v) => { view.summary = v; }, true),
    mkInput("Base location (city, country — no street address)", view.base ?? "", (v) => { view.base = v.trim() || undefined; }),
    mkInput("Hybrid cities (comma separated)", (view.hybrid ?? []).join(", "), (v) => {
      const arr = v.split(",").map((s) => s.trim()).filter(Boolean);
      view.hybrid = arr.length ? arr : undefined;
    }),
  );

  const contactCard = document.createElement("div");
  contactCard.className = "card";
  contactCard.innerHTML = `<h3>Contact, Span &amp; Languages</h3>`;
  contactCard.append(
    mkInput("Email", view.contact.email ?? "", (v) => { view.contact.email = v.trim() || undefined; }),
    mkInput("Website", view.contact.web ?? "", (v) => { view.contact.web = v.trim() || undefined; }),
    mkInput("Links (comma separated labels, e.g. GitHub, LinkedIn)", view.contact.links.map((l) => l.label).join(", "), (v) => {
      view.contact.links = v.split(",").map((s) => s.trim()).filter(Boolean).map((label) => ({ label }));
    }),
    mkInput("Career span (e.g. 2016–2026)", view.span ?? "", (v) => { view.span = v.trim() || undefined; }),
    mkInput(
      "Languages (Name: level, comma separated)",
      view.languages.map(([n, l]) => `${n}: ${l}`).join(", "),
      (v) => {
        view.languages = v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((chunk) => {
            const [n, l] = chunk.split(":").map((x) => x.trim());
            return [n || chunk, l || "fluent"] as [string, string];
          });
      },
    ),
  );

  grid.append(basicsCard, contactCard);
  container.appendChild(grid);

  // Featured Project / Highlight
  const hlCard = document.createElement("div");
  hlCard.className = "card";
  hlCard.innerHTML = `<h3>Featured Project / Highlight (optional)</h3>`;
  const ensureHl = () => {
    if (!view.highlight) {
      view.highlight = { name: "", role: "Maintainer", since: "", what: "", features: [], duties: [] };
    }
    return view.highlight;
  };
  const hlGrid = document.createElement("div");
  hlGrid.className = "grid-2";
  hlGrid.append(
    mkInput("Project name", view.highlight?.name ?? "", (v) => {
      if (!v.trim()) { view.highlight = undefined; } else { ensureHl().name = v; }
    }),
    mkInput("Role & since (e.g. Maintainer · Feb 2025)", view.highlight ? `${view.highlight.role}${view.highlight.since ? " · " + view.highlight.since : ""}` : "", (v) => {
      const [r, s] = v.split("·").map((x) => x.trim());
      const h = ensureHl();
      h.role = r || "Maintainer";
      h.since = s || "";
    }),
    mkInput("One-line description", view.highlight?.what ?? "", (v) => { ensureHl().what = v; }),
    mkInput("Features (comma separated)", (view.highlight?.features ?? []).join(", "), (v) => {
      ensureHl().features = v.split(",").map((s) => s.trim()).filter(Boolean);
    }),
  );
  hlCard.appendChild(hlGrid);
  container.appendChild(hlCard);

  // Experience / Jobs
  const jobsCard = document.createElement("div");
  jobsCard.className = "card";
  jobsCard.innerHTML = `<div class="item-head"><h3 style="margin:0">Experience (newest first — overlaps preserved)</h3><button type="button" class="btn sm" id="aj-add-job">+ Add role</button></div><div id="aj-jobs-list"></div>`;
  container.appendChild(jobsCard);

  const renderJobs = () => {
    const list = jobsCard.querySelector("#aj-jobs-list")!;
    list.innerHTML = "";
    view.jobs.forEach((job, idx) => {
      const box = document.createElement("div");
      box.className = "item-box";
      box.innerHTML = `<div class="item-head"><strong class="mono">ROLE #${idx + 1}</strong><button type="button" class="btn sm danger">Remove</button></div>`;
      box.querySelector("button")!.addEventListener("click", () => {
        view.jobs.splice(idx, 1);
        notify();
        renderJobs();
      });
      const row = document.createElement("div");
      row.className = "grid-2";
      row.append(
        mkInput("Dates (e.g. 2023–2026)", job.when, (v) => { job.when = v; }),
        mkInput("Title", job.title, (v) => { job.title = v; }),
        mkInput("Employer (leave blank for org: null)", job.org ?? "", (v) => { job.org = v.trim() ? v.trim() : null; }),
        mkInput("Place (optional)", job.place ?? "", (v) => { job.place = v.trim() || undefined; }),
      );
      box.append(
        row,
        mkInput("Notes / highlights (one per line)", (job.notes ?? []).join("\n"), (v) => {
          const lines = v.split("\n").map((s) => s.trim()).filter(Boolean);
          job.notes = lines.length ? lines : undefined;
        }, true),
      );
      list.appendChild(box);
    });
  };
  renderJobs();

  jobsCard.querySelector("#aj-add-job")!.addEventListener("click", () => {
    view.jobs.unshift({ when: "2026", org: null, title: "Engineer", notes: [] });
    notify();
    renderJobs();
  });

  // Stack
  const stackCard = document.createElement("div");
  stackCard.className = "card";
  stackCard.innerHTML = `<h3>Stack &amp; Skills</h3>`;
  stackCard.append(
    mkInput("Primary technology", view.stack.primary ?? "", (v) => { view.stack.primary = v.trim() || undefined; }),
    mkInput(
      "Skill groups (one per line: Label: item1, item2, item3)",
      view.stack.groups.map((g) => `${g.label}: ${g.items.join(", ")}`).join("\n"),
      (v) => {
        view.stack.groups = v
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => {
            const idx = line.indexOf(":");
            if (idx < 0) {
              return { label: "Skills", items: line.split(",").map((s) => s.trim()).filter(Boolean) };
            }
            return {
              label: line.slice(0, idx).trim() || "Skills",
              items: line.slice(idx + 1).split(",").map((s) => s.trim()).filter(Boolean),
            };
          })
          .filter((g) => g.items.length > 0);
      },
      true,
    ),
  );
  container.appendChild(stackCard);
}
