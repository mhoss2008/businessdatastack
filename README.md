# Business Data Stack website (businessdatastack.com)

Products, consulting, blog and the free half-day architecture review offer for Business Data Stack LLC. Built with [Astro](https://astro.build) and served by GitHub Pages from the root of `main`.

## Where things are

| What | Where |
|---|---|
| Site source | `site/` |
| Settings (email, lead endpoint, analytics ID, booking link) | `site/src/config.ts` |
| Products (one entry per product page) | `site/src/data/products.ts` |
| Product apps (run in the browser) | `site/src/apps/`, pages at `/products/<slug>/app/` |
| Product screenshots | `site/public/screens/` (regenerate with `python3 site/scripts/screenshots.py` after `npm run build`) |
| Systems map, problem→fix table, consulting services | `site/src/data/site-data.ts` |
| Blog posts (Markdown) | `site/src/content/blog/` |
| Pages | `site/src/pages/` |
| Lead capture (Google Apps Script) | `apps-script/` |
| Built site (generated, don't edit) | repo root: `index.html`, `_astro/`, `products/`, `blog/`, … listed in `.generated` |

## Common changes

- **New blog post:** add `site/src/content/blog/my-post.md` with `title`, `description`, `date`, `tags` (and optional `product`, `featured`).
- **New product:** add an entry to `site/src/data/products.ts`, its app in `site/src/apps/` with a page at `site/src/pages/products/<slug>/app.astro`, then regenerate screenshots. Every product needs a screenshot: it appears on product cards, in the Products menu and at the top of the product page.
- **Turn on lead storage:** follow `apps-script/README.md`, then set `leadEndpoint` in `site/src/config.ts`.
- **Turn on analytics:** set `gaId` in `site/src/config.ts`. A consent banner appears automatically.

## Build and publish

Pushing changes under `site/` runs the **Build site** GitHub Action, which builds and commits the output to the repo root. To build locally instead:

```bash
bash site/deploy.sh      # builds, then replaces the files listed in .generated
cd site && npm run dev   # local preview at http://localhost:4321
```

`.nojekyll` must stay at the root so GitHub Pages serves the `_astro/` folder. `CNAME` holds the custom domain.
