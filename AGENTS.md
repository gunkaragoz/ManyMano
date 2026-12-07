# Notes for agents

Run `pnpm run typecheck && pnpm run test:unit` before you finish. CI runs
them plus the branch-name check (`scripts/check-branch-name.mjs`) and the
append-only check on `seo/LOG.md`. When a convention test fails, fix the
code, not the test: its message says what the rule is.

- Never deploy, push to `main`, submit URLs to search engines, or post
  outside this repo. A human reviews, merges and deploys.
- Product copy: plain, warm, short. Never claim a feature the app doesn't have.
- Admin and cancel links are bearer secrets. Keep tokens out of `.ics`
  files, exports, emails to other people, logs and public JSON (MCP
  `get_event` included).
- The whole app must stay inside Cloudflare's free tier. Keep per-request
  work small, because Worker CPU time is tight. Any new email path checks the
  per-event budget and records the send (`app/utils/quota.ts`).
- `wrangler.toml` vars are not inherited between environments. Add a new
  var to every `[vars]` section, and to `.env.sample` if it is required.
- Schema changes: edit `app/db/schema.ts`, then run `pnpm run db:generate`.
  Never edit a migration that has already been applied.
- Don't bump `@cloudflare/workers-types` (pinned for Node globals, see README).
- Server-rendered dates (creation forms, rosters) take "today" from the
  loader, so server and browser render the same markup.
- A slot capacity of 0 or less means unlimited, everywhere (sheet, PDF, CSV,
  emails).
- SEO and template-library work: record each decision in `seo/LOG.md`.
