# Business Data Stack site (businessdatastack.com)

Static site for Business Data Stack LLC, the parent company of MiKai Bio. It
reuses the MiKai Bio / 626 Therapeutics Research Foundation shell (`app.js`,
`styles.css`, section `kind`s) with its own blue palette, stack mark, and
copy. No build step.

- **Copy:** `content/site.js` (name, nav, footer, email) and
  `content/pages.js` (one entry per route: `#/` and `#/contact`).
- **After any change:** bump `BUILD_VERSION` in `version.js` (keys the
  service-worker cache) and `lastmod` in `sitemap.xml`.
- **Local preview:** `python3 -m http.server 8633`, then open
  `http://localhost:8633/index.html#/`.
- **Hosting:** Cloudflare Pages project `businessdatastack` (account
  mhoss2020@gmail.com), production branch `main`, no build command, output
  directory `/` (repo root), custom domain businessdatastack.com.
  businessdatastack.com runs Google Workspace email: never remove or change
  its MX, SPF, DKIM (`google._domainkey`), DMARC or
  google-site-verification records.

Set up the same way as `mhoss2008/mikaibio` (one repo per Cloudflare Pages
project).
