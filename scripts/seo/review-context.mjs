#!/usr/bin/env node
// Everything the weekly SEO review needs before any judgment call, computed:
// newest snapshot and its age, blocking errors and new findings, LOG entries
// due for a verdict (baseline vs now, with the playbook's suggested verdict),
// and the candidate / trap rows with their main queries.
//
//   node scripts/seo/review-context.mjs              # snapshots from origin/seo-data
//   node scripts/seo/review-context.mjs --dir seo/data/snapshots
//   node scripts/seo/review-context.mjs --today 2026-12-07 --json
//
// Read-only: it fetches the seo-data branch but never writes to it.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  STALE_SNAPSHOT_DAYS,
  dayDiff,
  dueEntries,
  pageMetrics,
  parseLog,
  snapshotOnOrBefore,
  suggestVerdict,
} from "./lib.mjs";

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const today = opt("--today") ?? new Date().toISOString().slice(0, 10);
const dir = opt("--dir");
const asJson = args.includes("--json");

const git = (...a) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });

function loadSnapshots() {
  if (dir) {
    return readdirSync(dir)
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .sort()
      .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
  }
  let ref = null;
  try {
    git("fetch", "--quiet", "origin", "seo-data");
    ref = "origin/seo-data";
  } catch {
    for (const r of ["origin/seo-data", "seo-data"]) {
      try {
        git("rev-parse", "--verify", "--quiet", r);
        ref = r;
        break;
      } catch {}
    }
  }
  if (!ref) return null;
  return git("ls-tree", "--name-only", `${ref}:snapshots`)
    .split("\n")
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort()
    .map((f) => JSON.parse(git("show", `${ref}:snapshots/${f}`)));
}

const snapshots = loadSnapshots();
if (!snapshots?.length) {
  console.error(
    "No snapshots: the seo-data branch is missing. Run `node scripts/seo/weekly.mjs --site <SITE_URL> --out seo/data --no-fail` " +
      "and pass --dir seo/data/snapshots, or report that data is missing."
  );
  process.exit(2);
}

const latest = snapshots.at(-1);
const ageDays = dayDiff(latest.date, today);
const findings = [
  ...(latest.audit?.site ?? []).map((f) => ({ ...f, path: "site" })),
  ...(latest.audit?.pages ?? []).flatMap((p) => p.findings.map((f) => ({ ...f, path: p.path }))),
];
const logPath = "seo/LOG.md";
const entries = existsSync(logPath) ? parseLog(readFileSync(logPath, "utf8")) : [];
const due = dueEntries(entries, today).map((e) => {
  const path = e.page.startsWith("/") ? e.page : null;
  if (!path) return { entry: e.raw, line: e.line, note: "page is not a path — judge it by hand" };
  const baseSnap = snapshotOnOrBefore(snapshots, e.date);
  const base = pageMetrics(baseSnap, path);
  const now = pageMetrics(latest, path);
  return { entry: e.raw, line: e.line, path, base, now, suggested: suggestVerdict(base, now) };
});
const rows = latest.scored?.rows ?? [];
const withQueries = (r) => ({
  ...r,
  queries: (latest.search?.queries ?? []).filter((q) => q.path === r.path).slice(0, 5),
});

const ctx = {
  today,
  snapshot: { date: latest.date, ageDays, stale: ageDays > STALE_SNAPSHOT_DAYS, missing: latest.missing ?? null },
  errors: findings.filter((f) => f.level === "error"),
  newFindings: latest.diff?.newFindings ?? [],
  due,
  candidates: rows.filter((r) => r.call === "candidate").slice(0, 3).map(withQueries),
  traps: rows.filter((r) => r.call === "trap").map(({ path, impressions, reason }) => ({ path, impressions, reason })),
  topConverting: rows.filter((r) => r.position && r.position < 4 && r.conversions > 0).map((r) => r.path),
};

if (asJson) {
  console.log(JSON.stringify(ctx, null, 2));
  process.exit(0);
}

const out = [];
out.push(`# SEO review context — ${today}`);
out.push(
  `Snapshot ${latest.date} (${ageDays} days old)` +
    (ctx.snapshot.stale ? ` — STALE: older than ${STALE_SNAPSHOT_DAYS} days, say so up front.` : ".")
);
for (const [k, v] of Object.entries(ctx.snapshot.missing ?? {})) if (v) out.push(`data missing: ${k} — ${v}`);
out.push(`\n## Blocking errors (${ctx.errors.length})${ctx.errors.length ? " — fix these first; they are the recommendation" : ""}`);
for (const f of ctx.errors) out.push(`- ${f.path}: ${f.code} — ${f.message}`);
out.push(`\n## New findings since last snapshot (${ctx.newFindings.length})`);
for (const f of ctx.newFindings) out.push(`- [${f.level}] ${f.path}: ${f.code} — ${f.message}`);
out.push(`\n## Verdicts due (${ctx.due.length})`);
for (const d of ctx.due) {
  if (!d.path) {
    out.push(`- ${d.entry} (LOG line ${d.line}): ${d.note}`);
    continue;
  }
  const fmt = (m) =>
    `impr ${m.impressions ?? "?"}, clicks ${m.clicks ?? "?"}, pos ${m.position ?? "?"}, conv ${m.conversions ?? "?"} (snapshot ${m.date})`;
  out.push(`- ${d.entry} (LOG line ${d.line})`);
  out.push(`  baseline: ${fmt(d.base)}`);
  out.push(`  now:      ${fmt(d.now)}`);
  out.push(`  verdict (playbook rule, conversions decide): ${d.suggested.verdict.toUpperCase()} — ${d.suggested.reason}`);
}
out.push(`\n## Candidates (${ctx.candidates.length}) — the only pages eligible for a change`);
for (const r of ctx.candidates) {
  out.push(`- ${r.path}: impr ${r.impressions}, pos ${r.position}, conv ${r.conversions}, upside ≈${r.upsideConversions ?? "?"} conv — ${r.reason}`);
  for (const q of r.queries) out.push(`    query "${q.query}": impr ${q.impressions}, pos ${q.position}`);
}
out.push(`\n## Traps (${ctx.traps.length}) — questions, not targets`);
for (const r of ctx.traps) out.push(`- ${r.path}: impr ${r.impressions} — ${r.reason}`);
out.push(`\nLeave alone (top 3 and converting): ${ctx.topConverting.join(", ") || "none"}`);
console.log(out.join("\n"));
