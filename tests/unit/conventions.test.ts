// Repo conventions that used to live only in prose (README, seo/BRIEF.md,
// the seo-weekly skill). Each failure message says what to do.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { branchNameProblem } from "../../scripts/check-branch-name.mjs";
import { LIMITS } from "../../scripts/seo/lib.mjs";
import { TEMPLATES } from "~/utils/templates";
import * as quota from "~/utils/quota";
import * as mcpQuota from "~/utils/mcp-quota";
import * as validation from "~/utils/validation";
import { ORGANIZER_EMAIL_CHANGES_PER_HOUR } from "~/utils/organizer-email";
import { REMINDER_LEAD_HOURS } from "~/utils/reminders";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(tsx?|mjs|js)$/.test(f) ? [p] : [];
  });
}

describe("brand strings come from site config", () => {
  // A fork sets SITE_NAME; a literal brand name would leak the original.
  // Allowed: the brand-mark component and the home FAQ that is shown only
  // when SITE_NAME is literally the original brand.
  const ALLOWED = new Set(["app/components/BrandName.tsx", "app/routes/_index.tsx"]);
  it("no hardcoded 'ManyMano' in app/ or workers/ (use site.siteName)", () => {
    const hits = [...files("app"), ...files("workers")]
      .filter((f) => !ALLOWED.has(f))
      .flatMap((f) =>
        readFileSync(f, "utf8")
          .split("\n")
          .map((line, i) => ({ f, line, i }))
          .filter(({ line }) => /ManyMano/.test(line) && !/^\s*(\/\/|\*)/.test(line))
          .map(({ f, i, line }) => `${f}:${i + 1}: ${line.trim()}`)
      );
    expect(hits, "Read the name from getSiteConfig(env) / rootSiteFromMatches(matches)").toEqual([]);
  });
});

describe("template pages pass the weekly SEO check", () => {
  const siteName = /^SITE_NAME\s*=\s*"([^"]*)"/m.exec(readFileSync("wrangler.toml", "utf8"))![1];
  it.each(TEMPLATES.map((t) => [t.slug, t] as const))("%s: title fits without truncation", (_slug, t) => {
    // TemplatePage truncates `${title} | ${siteName}` at 70 characters.
    expect(`${t.seo.title} | ${siteName}`.length).toBeLessThanOrEqual(70);
  });
  it.each(TEMPLATES.map((t) => [t.slug, t] as const))("%s: description length", (_slug, t) => {
    expect(t.seo.description.length).toBeGreaterThanOrEqual(LIMITS.descMin);
    expect(t.seo.description.length).toBeLessThanOrEqual(LIMITS.descMax);
  });
  it.each(TEMPLATES.map((t) => [t.slug, t] as const))("%s: slug is kebab-case", (slug) => {
    expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});

describe("README numbers match the code", () => {
  // Operator docs keep these numbers; this test keeps them true.
  const readme = readFileSync("README.md", "utf8");
  const fmt = (n: number) => n.toLocaleString("en-US");
  const claims: Array<[string, RegExp]> = [
    ["organizer updates per event per day", new RegExp(`${quota.ORGANIZER_UPDATES_PER_EVENT_PER_DAY} per event per day`)],
    ["organizer email changes per hour", new RegExp(`${ORGANIZER_EMAIL_CHANGES_PER_HOUR} changes per event per hour`)],
    ["attendee note length", new RegExp(`${validation.COMMENT_MAX} chars`)],
    ["Resend daily/monthly", new RegExp(`Resend ${quota.RESEND_DAILY_LIMIT}/day \\+ ${fmt(quota.RESEND_MONTHLY_LIMIT)}/month`)],
    ["SMTP daily/monthly", new RegExp(`SMTP ${fmt(quota.SMTP_DEFAULT_DAILY_LIMIT)}/day \\+ ${fmt(quota.SMTP_DEFAULT_MONTHLY_LIMIT)}/month`)],
    ["MCP daily calls", new RegExp(`\\(default ${mcpQuota.MCP_DAILY_LIMIT_DEFAULT}\\)`)],
    ["MCP daily creates", new RegExp(`\\(default ${mcpQuota.MCP_WRITE_DAILY_LIMIT_DEFAULT}\\)`)],
    ["MCP tasks", new RegExp(`1–${validation.MAX_TASKS_PER_DATE} tasks`)],
    ["MCP poll options", new RegExp(`1–${validation.MAX_SLOTS_PER_EVENT} day`)],
    ["reminder lead time", new RegExp(`${REMINDER_LEAD_HOURS} hours before the event`)],
  ];
  it.each(claims)("%s", (_what, re) => {
    expect(readme, `README.md no longer matches the code for this number — update README.md`).toMatch(re);
  });
});

describe("branch names", () => {
  it("accepts the four prefixes and tool branches", () => {
    for (const b of ["feat/multi-day-repeating-sheets", "fix/timezone-wiped-on-edit", "doc/x", "chore/bump-wrangler", "claude/abc-123", "dependabot/npm/x"]) {
      expect(branchNameProblem(b)).toBeNull();
    }
  });
  it("rejects anything else", () => {
    for (const b of ["feature/x", "fix/Has_Caps", "my-branch", "feat/"]) {
      expect(branchNameProblem(b)).not.toBeNull();
    }
  });
});
