#!/usr/bin/env node
// Branch names: feat/ fix/ doc/ chore/ + a short kebab-case name.
// Run in CI on pull requests:  node scripts/check-branch-name.mjs "$GITHUB_HEAD_REF"
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const BRANCH_PREFIXES = {
  "feat/": "a new capability or a change to how something works",
  "fix/": "a bug fix",
  "doc/": "documentation only",
  "chore/": "dependencies, config, tooling, housekeeping",
};
/** Branches made by tools, not people: exempt. */
export const EXEMPT_PREFIXES = ["dependabot/", "claude/"];

export function branchNameProblem(name) {
  if (name === "main" || EXEMPT_PREFIXES.some((p) => name.startsWith(p))) return null;
  const prefix = Object.keys(BRANCH_PREFIXES).find((p) => name.startsWith(p));
  if (!prefix) {
    return (
      `Branch "${name}" must start with one of:\n` +
      Object.entries(BRANCH_PREFIXES)
        .map(([p, d]) => `  ${p.padEnd(7)} ${d}`)
        .join("\n") +
      `\ne.g. feat/multi-day-repeating-sheets, fix/timezone-wiped-on-edit, chore/bump-wrangler`
    );
  }
  const rest = name.slice(prefix.length);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(rest) || rest.length > 50) {
    return `Branch "${name}": after "${prefix}" use a short kebab-case name (a-z, 0-9, dashes; ≤ 50 chars).`;
  }
  return null;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const name =
    process.argv[2] ||
    execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { encoding: "utf8" }).trim();
  const problem = branchNameProblem(name);
  if (problem) {
    console.error(problem);
    process.exit(1);
  }
  console.log(`Branch name OK: ${name}`);
}
