#!/usr/bin/env node
// seo/LOG.md is append-only: every line on the base branch must still be
// there, unchanged and in order. Run in CI on pull requests:
//   node scripts/check-log-append-only.mjs origin/main
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** Old lines that are missing or changed in `after` (empty when only appended to). */
export function appendOnlyProblems(before, after) {
  const a = before.replace(/\n+$/, "").split("\n");
  const b = after.split("\n");
  const problems = [];
  let j = 0;
  for (let i = 0; i < a.length; i++) {
    while (j < b.length && b[j] !== a[i]) j++;
    if (j === b.length) {
      problems.push(`line ${i + 1} was edited or deleted: ${JSON.stringify(a[i])}`);
      j = 0;
      // Keep scanning the remaining old lines against the whole new file.
      continue;
    }
    j++;
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const base = process.argv[2] ?? "origin/main";
  const path = "seo/LOG.md";
  let before = "";
  try {
    before = execFileSync("git", ["show", `${base}:${path}`], { encoding: "utf8" });
  } catch {
    console.log(`${path} not on ${base}; nothing to compare.`);
    process.exit(0);
  }
  const problems = appendOnlyProblems(before, readFileSync(path, "utf8"));
  if (problems.length) {
    console.error(`${path} is append-only — add a follow-up entry instead of editing old ones:`);
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log(`${path}: only appended to since ${base}.`);
}
