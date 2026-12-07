# SEO check: setup

`scripts/seo/weekly.mjs` crawls the sitemap, reads Search Console, the app's
`GET /api/conversions` counters and PageSpeed, and writes a snapshot. The
`SEO weekly check` workflow runs it every Monday, stores snapshots on the
`seo-data` branch and opens an issue. `node scripts/seo/review-context.mjs`
turns the latest snapshot and `seo/LOG.md` into the review's starting point.

## Setup (once, ~30 minutes)

The workflow runs without any secrets: crawl, on-page checks, conversions and
keyless PageSpeed. Add Search Console to unlock page picking:

1. **Google Cloud**: create a project → *APIs & Services → Enable APIs* →
   enable **Google Search Console API** (and **PageSpeed Insights API** if you
   want a key).
2. *IAM & Admin → Service accounts → Create*. No roles needed. Open it →
   *Keys → Add key → JSON*, and download the file.
3. **Search Console** → your property → *Settings → Users and permissions →
   Add user*: paste the service account's email, permission **Restricted**
   (read-only).
4. **GitHub** → repo *Settings → Secrets and variables → Actions*:
   - `GSC_SERVICE_ACCOUNT_JSON`: the whole JSON file's contents
   - `GSC_PROPERTY`: `sc-domain:manymano.com` for a domain property, or
     `https://manymano.com/` for a URL-prefix property
   - `PSI_API_KEY` (optional): an API key restricted to the PageSpeed API
   - Variable (not secret) `SEO_SITE_URL` (optional): defaults to `https://manymano.com`
5. **Bing Webmaster Tools** (optional, free): import the site from Search
   Console. Once a month, glance at its *AI Performance* report to see which
   pages get cited in AI answers. It has no API worth wiring for a site this
   size.

Run it by hand any time: *Actions → SEO weekly check → Run workflow*, or
locally:

```bash
GSC_SERVICE_ACCOUNT_JSON="$(cat key.json)" GSC_PROPERTY=sc-domain:manymano.com \
  node scripts/seo/weekly.mjs --site https://manymano.com --out seo/data
```

(`seo/data/` is gitignored on `main`; the workflow keeps history on the
`seo-data` branch.)

## Troubleshooting

- **Every page reports HTTP 403/503 in the workflow.** Cloudflare Bot Fight
  Mode is probably challenging GitHub's runners (data-center IPs). Run the
  check locally, or point `SEO_SITE_URL` at the staging worker. The crawler
  identifies itself as `ManyManoSEOCheck/1.0`.
- **"Search Console request failed (… User does not have sufficient
  permission …)".** The service account email isn't added to the property,
  or `GSC_PROPERTY` doesn't match the property type (`sc-domain:` vs URL
  prefix with a trailing slash).
