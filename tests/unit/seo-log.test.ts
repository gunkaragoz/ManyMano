// seo/LOG.md and the weekly review's verdict logic are checked here instead
// of being described in prose.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  dueEntries,
  logProblems,
  pageMetrics,
  parseLog,
  snapshotOnOrBefore,
  suggestVerdict,
} from "../../scripts/seo/lib.mjs";
import { appendOnlyProblems } from "../../scripts/check-log-append-only.mjs";

const LOG = readFileSync("seo/LOG.md", "utf8");

describe("seo/LOG.md", () => {
  it("follows the entry format, in append order, with Judge after ≥ 28 days", () => {
    expect(logProblems(LOG)).toEqual([]);
  });

  it("has entries", () => {
    expect(parseLog(LOG).length).toBeGreaterThan(0);
  });
});

const head = "# Log\n\n---\n\n";

describe("logProblems", () => {
  it("rejects a malformed heading, a missing Why, a short test and a bad verdict", () => {
    const md =
      head +
      "## 2026-12-01 - /x - bad dash\n- Why: y\n\n" +
      "## 2026-12-02 — /x — change\n- Judge after: 2026-12-20\n\n" +
      "## 2026-12-03 — /x — verdict\n- Why: y\n- Verdict: great\n";
    const p = logProblems(md);
    expect(p.join("\n")).toMatch(/heading must be/);
    expect(p.join("\n")).toMatch(/missing "- Why:"/);
    expect(p.join("\n")).toMatch(/under 28 days/);
    expect(p.join("\n")).toMatch(/Verdict must start/);
  });

  it("rejects entries out of date order", () => {
    const md = head + "## 2026-12-05 — /a — c\n- Why: y\n\n## 2026-12-01 — /b — c\n- Why: y\n";
    expect(logProblems(md).join("\n")).toMatch(/append new entries at the end/);
  });

  it("joins wrapped bullet lines", () => {
    const [e] = parseLog(head + "## 2026-11-01 — /p — c\n- Why: one\n  two\n- Judge after: 2026-12-01\n");
    expect(e.fields.why).toBe("one two");
    expect(e.fields.judgeAfter).toBe("2026-12-01");
  });
});

describe("dueEntries", () => {
  const md =
    head +
    "## 2026-10-01 — /a — change\n- Why: y\n- Judge after: 2026-11-01\n\n" +
    "## 2026-10-02 — /b — change\n- Why: y\n- Judge after: 2026-11-01\n\n" +
    "## 2026-10-03 — /c — change\n- Why: y\n- Judge after: 2027-01-01\n\n" +
    "## 2026-11-05 — /b — verdict\n- Why: y\n- Verdict: miss — flat / flat\n";
  it("lists passed, unjudged changes only", () => {
    expect(dueEntries(parseLog(md), "2026-12-07").map((e) => e.page)).toEqual(["/a"]);
  });
});

describe("suggestVerdict", () => {
  const snap = (impressions: number, clicks: number, position: number, conv: number | null) => ({
    date: "2026-11-01",
    search: { pages: [{ path: "/p", impressions, clicks, ctr: clicks / impressions, position }] },
    conversions: conv == null ? null : { rows: [{ landing: "/p", channel: "search", count: conv }] },
  });
  const v = (a: ReturnType<typeof snap>, b: ReturnType<typeof snap>) =>
    suggestVerdict(pageMetrics(a, "/p"), pageMetrics(b, "/p")).verdict;

  it("a search gain without more conversions is a miss", () => {
    expect(v(snap(400, 8, 12, 3), snap(900, 25, 6, 3))).toBe("miss");
  });
  it("more conversions is a win even with flat rankings", () => {
    expect(v(snap(400, 8, 12, 3), snap(400, 8, 12, 6))).toBe("win");
  });
  it("missing conversion data or thin traffic is inconclusive", () => {
    expect(v(snap(400, 8, 12, null), snap(900, 25, 6, 3))).toBe("inconclusive");
    expect(v(snap(20, 1, 12, 1), snap(30, 2, 9, 1))).toBe("inconclusive");
  });
});

describe("appendOnlyProblems", () => {
  it("allows additions and rejects edits or deletions of old lines", () => {
    expect(appendOnlyProblems("a\nb\n", "a\nb\nc\n")).toEqual([]);
    expect(appendOnlyProblems("a\nb\n", "a\nB\n").length).toBe(1);
    expect(appendOnlyProblems("a\nb\nc\n", "a\nc\n").length).toBe(1);
  });
});

describe("baseline snapshot", () => {
  const snaps = [{ date: "2026-11-02" }, { date: "2026-11-27" }];
  it("is the latest snapshot on or before the change", () => {
    expect(snapshotOnOrBefore(snaps, "2026-11-10")?.date).toBe("2026-11-02");
  });
  it("is null when the change predates every snapshot, so the verdict is inconclusive", () => {
    const base = snapshotOnOrBefore(snaps, "2026-10-01");
    expect(base).toBeNull();
    const now = { date: "2026-11-27", search: { pages: [{ path: "/p", impressions: 900, clicks: 25, ctr: 0.03, position: 6 }] }, conversions: { rows: [] } };
    expect(suggestVerdict(pageMetrics(base, "/p"), pageMetrics(now, "/p")).verdict).toBe("inconclusive");
  });
});
