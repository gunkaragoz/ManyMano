# ManyMano 🤝

> An easy, ad-free tool for sign-up sheets and meeting time polls. No accounts — create and share in seconds. Free to use, open source. Built to run 100% free on **Cloudflare Workers & D1** with zero subscription costs.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/gunkaragoz/ManyMano)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## ✨ Features

### 📋 1. Sign-Up Sheets
- **Slot Limits & Capacity Tracking**: Define slots with exact headcount limits (e.g. 2 spots) or unlimited capacity.
- **Overbooking Guard**: Transactional capacity re-check on sign-up.
- **Custom Attendee Notes**: Collect participant comments or equipment notes (kept to 500 chars, visible to link holders).
- **Instant Calendar Invites**: Direct RFC 5545 `.ics` file generation right at the edge—no email mandatory. Organizer email is omitted from public calendar files.
- **Zero Login Barrier**: Participants sign up in 5 seconds with name & optional email.
- **Private Edit Links**: Participants who share an email get a cancel link; organizers can remove anyone.
- **Organizer updates**: When an organizer email is set, sign-ups and cancellations send an email with the participant's name and optional email, task, shift, time, location, participant note, and event link. Poll votes do the same: a new vote, an edit, a proposed time, or a voter removing their vote sends the voter's Yes/Maybe answers and the leading option; the organizer's own admin actions don't. Updates respect the free-tier email budget (50 per event per day).
- **Organizer Admin Mode**: Attendance rosters, CSV and PDF export (organizer-only), and full event delete. Admin link upgrades to an HttpOnly cookie and secrets are stored hashed.
- **Organizer email in admin mode**: Add or change the organizer email from the admin page. Saving emails a backup of the organizer link (Turnstile-checked, 5 changes per event per hour) and makes "Lost your organizer link?" work for that event.
- **No accounts needed**: Participants sign up in seconds with name & optional email; organizers can delete anytime.

### 📅 2. Meeting Time Finder
- **Consensus Matrix Grid**: Multi-candidate date and time options displayed in a responsive grid.
- **Three-State Voting**: Available (`✔`), Maybe (`(✔)`), or Unavailable (`–`).
- **Real-Time Consensus Highlighting**: Automatically identifies and badges the top-voted meeting slot.
- **Time Zone Smart**: View slots in local or event time zones.
- **1-Click Finalization**: Lock the winning meeting slot and trigger calendar invitations.

---

## 🚀 One-Click Deploy to Cloudflare

ManyMano is architected to fit comfortably inside **Cloudflare's Free Tier**:
- **Cloudflare Workers**: 100,000 requests/day, tiny worker bundle.
- **Cloudflare D1 (SQLite)**: 5,000,000 reads/day, 100,000 writes/day, 5GB storage.
- **Resend Transactional Email**: 3,000 free emails/month (default provider).
- **SMTP / Amazon SES**: switch `EMAIL_PROVIDER` to `smtp` for higher volume via any SMTP server, including SES.

The homepage and template library are prerendered as HTML, navigation data and
Markdown during the build. They use the selected deployment's public vars;
local overrides and credentials are excluded from prerendering. Event pages,
creation forms and individual template pages keep their server loaders. The
timezone picker computes its full list only when opened in the browser.
Production initializes the React Router handler once per Worker isolate.
Closed date pickers skip calendar generation, UTC calculations avoid locale
formatters, and creation forms share a loader-provided day for hydration.

Workers Builds on branches other than main, without an explicit CLOUDFLARE_ENV,
prerender with the top-level preview vars. Explicit production and staging
builds keep their selected environment's vars.

Production deploys come from Workers Builds on pushes to main. If a merge
shows no "Workers Builds: manymano" check on GitHub, Cloudflare missed the
push and nothing was built; push another commit to main (or run
`pnpm run deploy`) to ship it.

Production stores a 10% sample of invocation logs and a 1% sample of traces.
Both the top-level and explicit production build configurations preserve this
policy; staging and branch previews do not persist logs.
Query strings are redacted to protect organizer and cancellation tokens.
Use Workers Observability to filter for outcome exceededCpu and compare CPU
time by route after deployment.

### Step 1: Deploy the Worker
```bash
pnpm install
pnpm run deploy   # typecheck + build + tests + wrangler deploy
```
This creates the `manymano` Worker (production). Point your domain at it
via `[[env.production.routes]]` in `wrangler.toml`, or add a custom domain
in the dashboard (Workers & Pages → manymano → Settings → Domains & Routes).

Want a staging copy first? See `deploy:staging` (isolated worker + D1,
no mail creds, no cron) and `tests/staging/`.

### Step 2: Create your free D1 Database
In your Cloudflare dashboard (or via terminal with `npx wrangler`):
```bash
# Create the D1 database
npx wrangler d1 create manymano-db
```
Paste the returned `database_id` into your `wrangler.toml`.

### Step 3: Run Migrations
```bash
npx wrangler d1 migrations apply manymano-db --remote
```

### Step 4 (Required): Configure branding, domain & email
Plaintext vars live in `wrangler.toml` (`[vars]` for production,
`[env.staging.vars]` for staging); secrets via `wrangler secret put`
(see `.env.sample` for which keys are which). These five are required — the
app throws at request time when any is missing (no hardcoded fallbacks, so a
fork can never silently serve the old defaults):
- `SITE_URL`, `SITE_NAME`, `SITE_TAGLINE`, `SITE_DESCRIPTION`
- `FROM_EMAIL` (e.g. `YourName <no-reply@mail.yourdomain.com>`)

Optional, derived from the values above when empty/unset (no throw):
- `SECURITY_CONTACT` (defaults to `GITHUB_REPO_URL` + `/issues`, else `mailto:` the `FROM_EMAIL` address)
- `ICS_UID_DOMAIN` (defaults to the `SITE_URL` hostname), `ICS_PRODID` (defaults to one built from `SITE_NAME`)

Optional branding (leave empty/unset to hide — no throw):
- `GITHUB_REPO_URL` (footer GitHub icon, Organization JSON-LD `sameAs`, llms.txt)
- `FOOTER_CREDIT_URL` + `FOOTER_CREDIT_LABEL` (footer credit link, shown only when both are set)

### Step 5 (Optional): Configure integrations
- `EMAIL_PROVIDER`: `resend` (default) or `smtp`.
- `RESEND_API_KEY`: Your API key from [resend.com](https://resend.com).
*(If omitted, ManyMano continues to work smoothly using direct in-browser `.ics` calendar downloads and direct tokenized links!)*
- SMTP (`EMAIL_PROVIDER="smtp"`): `SMTP_HOST` / `SMTP_PORT` / `SMTP_USERNAME` / `SMTP_PASSWORD` (+ optional `SMTP_SECURE`). Works with any SMTP server, including Amazon SES via its SMTP endpoint (e.g. `email-smtp.eu-central-1.amazonaws.com:587` with SES SMTP credentials) when traffic outgrows Resend free. Notes: Workers blocks port 25 (use 587/465); SMTP sends need the Workers runtime (`pnpm run dev` or deployed).
- `EMAIL_DAILY_LIMIT` / `EMAIL_MONTHLY_LIMIT`: override the quota-alert baselines for your SMTP/SES limits (defaults: Resend 100/day + 3,000/month; SMTP 50,000/day + 1,500,000/month).
- `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` / `TURNSTILE_HOSTNAMES`: Cloudflare Turnstile bot protection. If the secret is omitted, verification is skipped (handy for local dev).
- `ALERT_WEBHOOK_URL`: Discord or Slack incoming webhook for quota alerts. Every sent email is counted in D1 (UTC day/month); one webhook fires at 80/90/100% of the active provider quota (see above) and on Resend 429 exhaustion. `GET /api/usage` always shows the live counters. Cloudflare itself emails the account owner at ~90% of Workers/D1 daily limits — no setup needed.
- Reminder emails run on the Worker's Cron Trigger (hourly scan, `[env.production.triggers]` in `wrangler.toml` — production only). Sends fire 12 hours before the event starts in the event's timezone (earliest slot start; 9:00 AM assumed when slots carry no times): organizers + participants, plus a 48h understaffed alert for organizers of sheets with open spots. `GET /api/reminders` remains for manual dry-runs/backfills (`?dry-run=1`, `?date=YYYY-MM-DD`) authenticated by `REMINDER_SECRET`; re-runs are deduped per event+date so retries never double-email.

### Step 6: Apply migrations after pulling
```bash
npx wrangler d1 migrations apply manymano-db --remote   # production
pnpm run db:migrate:local                               # local dev
```

---

## 💻 Local Development

Use Node.js 26 (see `.node-version`) and pnpm.

```bash
# 1. Install dependencies
pnpm install

# 2. Copy the env template (required — the app fail-fasts on missing vars)
cp .env.sample .dev.vars
# Then set SITE_URL in .dev.vars to your local URL. The dev server port
# follows SITE_URL automatically — just run `pnpm run dev` and open it.

# 3. Run local D1 migrations
pnpm run db:migrate:local

# 4. Start local development server
pnpm run dev
```

Open the URL from your `.dev.vars` `SITE_URL` in your browser (the dev server port follows it automatically).

### Branch names

Branch off `main` with one of four prefixes — nothing else:

| Prefix | For |
| --- | --- |
| `feat/` | a new capability or a change to how something works |
| `fix/` | a bug fix |
| `doc/` | documentation only |
| `chore/` | dependencies, config, tooling, housekeeping |

Keep the rest short and readable: `feat/multi-day-repeating-sheets`, `fix/timezone-wiped-on-edit`, `chore/bump-wrangler`.

---

## 🤖 MCP for AI agents

`POST /mcp` is a stateless [MCP](https://modelcontextprotocol.io/) server
(Streamable HTTP, JSON responses, no sessions, no auth) on the same Worker.
It's **off unless `MCP_ENABLED="true"`** (production, staging and previews
ship `"true"`; local defaults to `"false"`). Turning it off again is the kill switch.

| Tool | What it does |
|---|---|
| `create_signup_sheet` | Title, optional date, timezone, organizer name, 1–31 tasks with capacities (optional same-day times). |
| `create_poll` | 1–31 day or day+time options; `allDay: true` or `durationMinutes` (15–1440). |
| `get_event` | Public summary: filled counts per task, or yes/maybe/no per option. No names or emails. |

- **No email.** MCP creation takes no organizer email and never sends mail.
  The result carries `publicUrl`, a secret `adminUrl` and `qrUrl`; the agent
  hands the admin link to the organizer, who can add an email later from
  admin mode for a backup. Without one, a lost admin link can't be recovered.
- **Not idempotent.** Each create call makes a new event; clients shouldn't
  retry a failed or timed-out call automatically.
- **Budgets** (per UTC day, per D1 database): `MCP_DAILY_LIMIT` tool calls
  (default 2000) and `MCP_WRITE_DAILY_LIMIT` creates (default 200). Discovery
  (`initialize`, `tools/list`) never touches D1. Over budget: `429` with
  `Retry-After`; creates fail as tool errors while reads keep working.
  Per-IP limits (per isolate): 60 requests and 10 creates per 10 minutes.
  `ALERT_WEBHOOK_URL` gets 80/90/100% alerts; `GET /api/usage` shows counts.
- **Protocol:** MCP `2025-11-25` (SDK also accepts `2025-06-18`,
  `2025-03-26`, `2024-11-05`). One message per POST; no batches.
  Requests with an `Origin` header must be same-origin (the serving host,
  e.g. a branch preview, or `SITE_URL`).
- **Edge rules (dashboard, free plan):** extend the existing WAF rate-limit
  rule's expression to include `/mcp`. Check Bot Fight Mode with a real
  Claude / ChatGPT connector before announcing it.
- **WebMCP:** Cloudflare's WebMCP "Site MCP Server" pack can expose this
  endpoint to in-browser agents. It isn't enabled; do that as a separate step
  after measuring its request pattern.

When enabled, the endpoint is listed in `/.well-known/ai-catalog.json` and
`/llms.txt`.

---

## 🔎 SEO

The [template library](https://manymano.com/templates) includes editable
classroom supply wish lists, classroom party plans with a winter example,
team snack schedules, trunk-or-treat planning, monthly food pantry shifts,
general volunteer shifts, school field trip chaperones and committee meeting
polls. The header create menu keeps a smaller selection. Browse the library
for the full catalog.

[Pulse](https://manymano.com/pulse) shows the six most popular templates in
its selected 7-, 30-, or 90-day window, ranked by views plus clones (clones
break ties). Views count template page loads excluding known bots and
prefetches; clones count successful event creations from a template.
Anonymous daily counts use the existing D1 counters, with no migration or
new service. Tracking starts when this feature is released; the links to
template pages are server-rendered.

A weekly, free-tools-only SEO habit lives in [`seo/`](seo/README.md): event
creations are attributed to their landing page (`GET /api/conversions`), a
GitHub Actions job checks every sitemap page plus Search Console and PageSpeed
each Monday and opens an issue, and `/seo-weekly` in Claude Code recommends one
change at a time.

---

## 🛠️ Tech Stack

- **Framework**: [React Router 8](https://reactrouter.com/) + [React 19](https://react.dev/) (SSR on the edge; homepage and template library prerendered at build time)
- **Build**: [Vite 8](https://vite.dev/) + [@cloudflare/vite-plugin 1.62.5+](https://developers.cloudflare.com/workers/vite-plugin/), with Wrangler 4.147+
- **Worker types**: generated by `wrangler types` into `worker-configuration.d.ts` (gitignored; `pnpm run typecheck` regenerates it). The generated runtime types leave `Buffer` and `process` to `@types/node`, unlike the `@cloudflare/workers-types` package, which declares them `any` ([workerd#7026](https://github.com/cloudflare/workerd/issues/7026)). `tests/unit/node-globals.typecheck.ts` guards this.
- **Edge Runtime**: [Cloudflare Workers](https://developers.cloudflare.com/workers/) (fetch handler + hourly [Cron Trigger](https://developers.cloudflare.com/workers/configuration/cron-triggers/) for reminder emails)
- **Database**: [Cloudflare D1](https://developers.cloudflare.com/d1/) (Serverless edge SQLite)
- **ORM & Migrations**: [Drizzle ORM](https://orm.drizzle.team/) + Drizzle Kit
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) + [Lucide](https://lucide.dev/) icons
- **Calendar**: Edge-native RFC 5545 `.ics` generator
- **Email**: [Resend](https://resend.com/) (default) or generic SMTP incl. Amazon SES via `worker-mailer`, with graceful offline fallback
- **Bot Protection**: [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/)
- **Agents**: [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) (stateless Streamable HTTP on the same Worker)
- **QR Codes**: Server-rendered event share codes via `qrcode`

---

## 📄 License

MIT License. Free for personal, non-profit, community, and commercial use.
