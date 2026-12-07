# SEO change log

Append-only. Never edit or delete an old entry; add a follow-up entry instead.
One entry per **decision** (a change shipped, a test judged, a candidate
dropped). The weekly numbers themselves live in the `seo-data` branch and the
weekly GitHub issue.

Entry format:

```
## YYYY-MM-DD — <page> — <what changed | verdict>
- Why: <evidence, with links / snapshot date>
- Baseline (28d before): impressions, clicks, CTR, position, conversions
- Shipped: <PR link + deploy date>        (for changes)
- Judge after: <date, ≥ 4 weeks later>     (for changes)
- Verdict: win | miss | inconclusive — <search side> / <conversion side>   (for reviews)
```

---

## 2026-09-27 — sitewide — measurement added

- Why: conversions weren't attributed to pages, so no page could be judged
  on business impact.
- Shipped: landing-page and channel attribution on event creation,
  `GET /api/conversions`, the weekly check (`scripts/seo/weekly.mjs`) and
  `.github/workflows/seo-weekly.yml`. `/api/` disallowed in robots.txt.
- First local crawl: 38 sitemap pages, 0 blocking errors; 4 template titles
  are 66–67 chars (display limit ~65). Left as is: too small to be worth a
  test.
- Next: add Search Console credentials (seo/README.md → Setup), then let
  4 weeks of conversion data build up before picking the first page.

## 2026-10-01 — template library — first expansion batch prepared

- Why: `seo/BRIEF.md` targets snack schedules and volunteer organizers in
  schools, nonprofits and churches. The catalog had no snack schedule,
  monthly recurrence example or generic volunteer template. Trunk-or-treat
  adds a distinct October use case; a committee poll serves volunteer groups.
- Pages: `/signup-sheet/snack-schedule`, `/signup-sheet/trunk-or-treat`,
  `/signup-sheet/food-pantry-shifts`, `/signup-sheet/volunteer`,
  `/meeting-poll/committee-meeting`.
- Scope: library and template landing pages; existing create-menu selection
  unchanged. Sitemap, llms.txt and conversion attribution use the catalog
  automatically. No paid services or new dependencies.
- Baseline (28d before): new pages have no prior baseline. Search Console
  impressions, clicks, CTR and position unavailable; conversions unavailable.
  Measurement began September 27, so there is no mature sitewide baseline yet.
- Shipped: pending review and deployment; this entry records preparation,
  not a production launch.
- Judge after: at least 28 days after actual deployment (November 1 if
  deployed October 1, allowing for Search Console's reporting delay).
- Next report: use the existing weekly SEO check to review indexing and
  conversions by these landing pages. Compare evergreen pages over equal
  windows; judge trunk-or-treat in its October season separately. Treat low
  traffic as inconclusive, not a miss. Prioritize next additions using actual
  query impressions and organizer creations; candidates include office hours,
  field day, church volunteering, study groups and distinct holiday templates.

## 2026-10-05 — field trip chaperones — template prepared

- Why: requested school field trip use case; editable chaperone capacities
  for three groups, all covering the full trip. No approval or permission-slip
  features implied. Existing create-menu selection unchanged.
- Page: `/signup-sheet/field-trip-chaperones`.
- Baseline (28d before): new page; prior search and conversion data unavailable.
- Shipped: pending review and deployment in the template library PR.
- Judge after: at least 28 days after confirmed deployment, plus Search Console
  reporting lag. Include this page in the existing weekly report; sparse data
  remains inconclusive.

## 2026-11-05 — /signupgenius-alternative — comparison page prepared

- Why: "signupgenius alternative" is a target query in `seo/BRIEF.md` and no
  page served it. The page compares the two tools honestly, says when
  SignUpGenius is the better fit, and links six school/sports templates.
- Page: `/signupgenius-alternative` (new). Added to the sitemap, llms.txt,
  the footer (so it isn't an orphan) and the fixed landing list, so
  conversions from it count under its own path instead of "other".
- SignUpGenius claims: checked November 5, 2026 in a browser against its
  pricing page and help-center articles (custom questions, waitlists,
  calendar subscriptions). Custom questions start on the Silver plan,
  waitlists on Gold, full calendar feeds on paid plans; reminder emails and
  payments are on the free plan. Its plan guide says the free plan has
  "limited" custom questions, which the pricing page contradicts. Re-check
  whenever `LAST_CHECKED` in `app/utils/signupgenius-comparison.ts` is
  bumped.
- Baseline (28d before): new page; no prior search or conversion data.
- Shipped: pending review and deployment.
- Judge after: at least 28 days after confirmed deployment, plus Search
  Console reporting lag. Judge on organizer creations landing on this path;
  sparse data is inconclusive.

## 2026-11-05 — /doodle-alternative — comparison page prepared

- Why: "doodle alternative" is a target query in `seo/BRIEF.md` and no page
  served it. Same layout as `/signupgenius-alternative`: an honest feature
  table, when Doodle is the better fit, six linked meeting-poll templates and
  a switching FAQ.
- Page: `/doodle-alternative` (new). Added to the sitemap, llms.txt, the
  footer and the fixed landing list, so conversions from it count under its
  own path instead of "other".
- Doodle claims: checked November 5, 2026 in a browser against its pricing
  page (doodle.com/en/premium) and help-center articles (free vs. paid
  comparison, account requirement, if-need-be). Free plan: one group poll,
  ads for organizers and participants, no
  deadlines/reminders, no hiding participants; organizers need an account,
  participants don't. Doodle's "if need be" answer is always on, so Yes /
  Maybe / No is not presented as a difference. Re-check whenever
  `LAST_CHECKED` in `app/utils/doodle-comparison.ts` is bumped.
- Baseline (28d before): new page; no prior search or conversion data.
- Shipped: pending review and deployment.
- Judge after: at least 28 days after confirmed deployment, plus Search
  Console reporting lag. Judge on organizer creations landing on this path;
  sparse data is inconclusive.

## 2026-12-01 — classroom supplies — template prepared

- Why: [SignUpGenius's template library](https://www.signupgenius.com/templates)
  and [SignUp.com's teacher donation guide](https://signup.com/best-teacher-donation-websites)
  both cover classroom wish lists. The new template gives families a list
  with quantities and drop-off instructions they can use for a midyear restock
  or a back-to-school supply drive.
- Page: `/signup-sheet/classroom-supplies`.
- Baseline (28d before): new page with no prior search or conversion data.
- Shipped: pending review and deployment.
- Judge after: at least 28 days after deployment, plus Search Console reporting
  lag. Review organizer creations from the new landing page.

## 2026-12-01 — classroom party — winter example prepared

- Why: [SignUp.com's winter party checklist](https://signup.com/Class-Party/Class-Party-Checklist-Holiday)
  covers supplies and classroom helpers. The existing ManyMano template now
  shows room parents sample quantities and roles for a winter class party.
- Page: `/signup-sheet/classroom-party`.
- Baseline: the November 30 snapshot (October 31–November 27) has no Search
  Console page row or attributed organizer creations for this path.
- Shipped: pending review and deployment.
- Judge after: review December search queries and organizer creations after
  at least 28 days and account for the short classroom party season.

## 2026-12-07 — sitewide — weekly review moved from prose to code

- Why: a blinded ablation (3 runs per condition, 2 tasks) found the
  seo-weekly skill and `seo/BRIEF.md` didn't beat a minimal `AGENTS.md` by
  the pre-registered 2-point margin. The rules they stated now live in code:
  `scripts/seo/review-context.mjs` (staleness, verdicts due, candidates,
  traps), `suggestVerdict` and the LOG lint in `tests/unit/seo-log.test.ts`.
- Changed: deleted `.claude/skills/seo-weekly/` and `seo/BRIEF.md`;
  `seo/README.md` keeps setup and troubleshooting only. No site pages changed.
- Shipped: pending review (this PR). No search or conversion test to judge.
