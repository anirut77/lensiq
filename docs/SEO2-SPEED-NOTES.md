# SEO2 speed notes (entry 230, branch integ-seo2-1229)

Notes only. No existing page, script, style or speed budget was changed by this lane: the speed budgets in
`docs/SPEED.md` and `tests/e2e/speed-budget.e2e.mjs` are unchanged, and `nav.js`, `lensiq-config.js`, `lensiq-i18n.js`,
`lensiq-busy.js` and `styles.css` are not grown (checked by `tests/unit/seo2-1229.test.js`).
Nothing here is a measured Lighthouse number. Lighthouse and real-phone checks (LCP, CLS, INP) are still to be run by the
coordinator or the owner after the pages are published; the numbers below are file sizes read from the repo.

## What the new pages cost

| Page | Bytes (HTML) | Extra requests beyond the shared header scripts |
|---|---|---|
| each `blog-<slug>.html` article (5) | about 23 to 24 KB | none (no image, no page script, no web font beyond `styles.css`) |
| `blog.html` (index) | about 9.5 KB | none |
| `blog-calendar.html` (noindex skeleton) | about 6.5 KB | none |

- Text only: LCP is the first heading or paragraph, so it depends on the CSS and the Prompt font from `styles.css`
  (`font-display: swap`, so text shows at once). CLS risk is low: no image, no ad, no late-injected block except the shared
  header filled by `nav.js`.
- Share image: every new indexable page points at the existing `share/og-fortune.png` (1200 x 630, about 64 KB). It is
  fetched by LINE, Facebook and search crawlers, never by the visitor's page, so it adds nothing to page load.
  No new image was drawn (`og-blog.png` would only duplicate bytes).
- Scripts on each new page: `lensiq-busy.js`, `nav.js`, `lensiq-config.js` (the same three as `about.html`; a test requires
  the config script on every page that loads `nav.js`).
  JSON-LD is data (`type="application/ld+json"`), not a script that runs; CSP `script-src 'self'` stays as on every page.
- Long Thai paragraphs are wrapped in the HTML source (no line over 200 characters) so the format check passes.

## Notes for later (not done, would touch pinned or shared files)

1. og:image on the other 50 indexable pages (about, cat-security and the other five categories, studio, exam, gate, help,
   terms, privacy and so on): today only the home page, `cat-fortune` and the 20 category-6 pages carry Open Graph. Adding a
   share block to the others changes pinned bytes of those pages; park it for an owner-approved re-pin and generate it
   from `tools/promo-meta.mjs` (one image per category, same 1200 x 630 size).
2. `<link rel="preload">` of the Thai Prompt 400 font on article pages would help LCP slightly on slow 3G; it needs a check
   against the font tests, so it is not done here.
3. Home page: link to `blog.html` from the footer or the fortune category page once the owner decides placement
   (`nav.js` is not touched by this lane, and `index.html` and `cat-fortune.html` are pinned).
4. Run `tools/perf-measure.mjs` (docs/SPEED.md profile: CPU 4x, Fast 3G, 390 px) on `blog.html` and one article for a
   first measured baseline.
