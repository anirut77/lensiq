#!/usr/bin/env node
// tools/promo-meta.mjs — promotion basics (owner order 2026-11-18 C), generated from ONE value: deploy/site-url.json "base".
// A hosting move is planned: change "base" there, run `node tools/promo-meta.mjs`, commit. Nothing else holds the address.
//
//   node tools/promo-meta.mjs          write: the share block in the <head> of the home page and every category 6 page,
//                                      sitemap.xml, robots.txt and 404.html
//   node tools/promo-meta.mjs --check  exit 1 when any of them is out of date (tests/unit/promo-basics.test.js does the same)
//
// Share block (between <!--promo--> and <!--/promo-->, right after the meta description): canonical, Open Graph and
// twitter:card. og:title / og:description are copied from the page's own <title> and meta description (Thai, the page
// default; LINE and Facebook do not run the page's JavaScript, so the preview is Thai). One share image per category:
// share/og-home.png (home page), share/og-fortune.png (category 6). Sources and render steps: tools/share-src/README.txt.
// sitemap.xml: every root *.html except 404.html, pages marked <meta name="robots" content="noindex…"> and pages switched
// off in the nav.js visibility list (decision 226).
// Entry 229 (seo-1229): the block also holds hreflang alternates (th = the page URL, en / zh = the same page with ?lang=en|zh, which
// lensiq-i18n.js reads; x-default = the page URL) and, for a page with a visible FAQ section (<section id="seoFaq">, written by
// tools/seo-1229-apply.mjs and tools/cat-pages.mjs), a FAQPage JSON-LD built FROM that visible text, so the two cannot differ.
// No rating, review, price or offer markup is ever written. cat-fortune.html is a promo page too (canonical, share preview).
// robots.txt only takes effect at the root of a host (a custom domain); on a project sub-path the sitemap is submitted in
// the search consoles instead (docs/PROMO.md).
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { apply as applyCsp, configuredPolicy } from "./csp-meta.mjs";
import { visibility } from "./cat-pages.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SITE_URL_FILE = "deploy/site-url.json";
const read = f => readFileSync(join(repo, f), "utf8");

/** the one base URL (https, ends with "/") */
export function readBase() {
  const base = String(JSON.parse(read(SITE_URL_FILE)).base || "");
  if (!/^https:\/\/[a-z0-9.-]+(?:\/[\w.-]+)*\/$/.test(base)) throw new Error(`${SITE_URL_FILE}: "base" must be https and end with "/": ${base}`);
  return base;
}

/** page -> share-image category: the home page and every category 6 page (tools/cat-data.cjs, same list as CLAUDE.md) */
export function promoPages() {
  const D = createRequire(import.meta.url)(join(repo, "tools", "cat-data.cjs"));
  const out = { index: "home" };
  out["cat-fortune"] = "fortune";
  for (const p of D.CATEGORIES.find(c => c.n === 6).pages) out[p] = "fortune";
  return out;
}

const IMAGE_ALT = { home: "LENSIQ · Computer Vision ภาษาไทย ประมวลผลบนเครื่อง", fortune: "LENSIQ · ศาสตร์ดูดวงและฤกษ์มงคล" };
const attr = s => String(s).replace(/&(?!(?:amp|lt|gt|quot|#\d+);)/g, "&amp;").replace(/"/g, "&quot;");
const pageUrl = (base, p) => (p === "index" ? base : base + p + ".html");
const isNoindex = html => /<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(html);
const BLOCK_RE = /<!--promo-->[\s\S]*?<!--\/promo-->\n?/;
const decode = s => String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

const CAT_FORTUNE_JSON_LD = false;
/** FAQPage JSON-LD <script> from the page's visible FAQ section, or "" when the page has none */
export function faqJsonLd(html, page = "") {
  // PARKED 235: tests/unit/cat-pages.test.js (pinned) flags every <script> without src= on a category page as an "inline script", so
  // the JSON-LD of cat-fortune.html waits for that regex to allow type="application/ld+json" (data, not code). Set to true then.
  if (page === "cat-fortune" && !CAT_FORTUNE_JSON_LD) return "";
  const sec = /<section\b[^>]*\bid="seoFaq"[^>]*>([\s\S]*?)<\/section>/.exec(html);
  if (!sec) return "";
  const qs = [...sec[1].matchAll(/<h3\b[^>]*>([^<]*)<\/h3>\s*<p\b[^>]*>([^<]*)<\/p>/g)];
  if (!qs.length) return "";
  const doc = { "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: qs.map(m => ({ "@type": "Question", name: decode(m[1]).trim(), acceptedAnswer: { "@type": "Answer", text: decode(m[2]).trim() } })) };
  return '<script type="application/ld+json">\n' + JSON.stringify(doc, null, 2).replace(/</g, "\\u003c") + "\n</script>";
}

/** the share block for one page */
export function shareBlock(html, page, cat, base) {
  const head = html.split(/<\/head>/i)[0].replace(BLOCK_RE, "");
  const title = (/<title\b[^>]*>([^<]*)<\/title>/i.exec(head) || [])[1];
  const desc = (/<meta\s+name="description"[^>]*?\scontent="([^"]*)"/i.exec(head) || [])[1];
  if (!title || !desc) throw new Error(`${page}.html: <title> and <meta name="description"> are required`);
  const url = pageUrl(base, page), img = `${base}share/og-${cat}.png`;
  const ld = faqJsonLd(html, page);
  return ["<!--promo-->", `<link rel="canonical" href="${url}">`,
    `<link rel="alternate" hreflang="th" href="${url}">`, `<link rel="alternate" hreflang="en" href="${url}?lang=en">`,
    `<link rel="alternate" hreflang="zh" href="${url}?lang=zh">`, `<link rel="alternate" hreflang="x-default" href="${url}">`,
    '<meta property="og:type" content="website">', '<meta property="og:site_name" content="LENSIQ">', '<meta property="og:locale" content="th_TH">',
    `<meta property="og:title" content="${attr(title.trim())}">`, `<meta property="og:description"\n  content="${attr(desc)}">`,
    `<meta property="og:url" content="${url}">`, `<meta property="og:image" content="${img}">`,
    '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${attr(IMAGE_ALT[cat])}">`, '<meta name="twitter:card" content="summary_large_image">',
    ...(ld ? [ld] : []), "<!--/promo-->"].join("\n") + "\n";
}

/** html with the share block replaced, or inserted after the meta description */
export function withShareBlock(html, page, cat, base) {
  const block = shareBlock(html, page, cat, base);
  if (BLOCK_RE.test(html)) return html.replace(BLOCK_RE, () => block);
  const m = /<meta\s+name="description"[^>]*>[ \t]*\n/i.exec(html);
  if (!m) throw new Error(`${page}.html: no <meta name="description"> line`);
  return html.slice(0, m.index + m[0].length) + block + html.slice(m.index + m[0].length);
}

export function sitemap(base, pages) {
  const urls = pages.map(p => `  <url><loc>${pageUrl(base, p)}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function robots(base) {
  return `# Generated by tools/promo-meta.mjs from deploy/site-url.json\nUser-agent: *\nAllow: /\n\nSitemap: ${base}sitemap.xml\n`;
}

/** 404.html: a normal site page (shared header, styles, TH in the markup, EN / 中文 from i18n/*-notfound.js). GitHub Pages
 *  serves it at any missing address; its own files load relative to that address like every page's, so at a nested missing
 *  path (/a/b) the styles do not load, while the three buttons are absolute and still lead home (docs/PROMO.md). */
export function notFound(base) {
  // the favicon data URI of every page, split over lines like counselling.html (no line over 200 characters)
  const icon = ((/<link rel="icon" href="[^"]*">/.exec(read("index.html")) || [""])[0]).replace(" rx='9'", "\n rx='9'").replace(" stroke-linecap='round'", "\n stroke-linecap='round'");
  const html = `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0e1430">
${icon}
<title data-i18n="nf.doc.title">ไม่พบหน้านี้ | LENSIQ</title>
<link rel="stylesheet" href="styles.css?v=24">
<script src="lensiq-busy.js?v=5"></script>
<!-- 404.html — generated by tools/promo-meta.mjs from deploy/site-url.json (owner order 2026-11-18 C); do not edit by hand -->
<style>
.nf{max-width:640px;margin:0 auto;padding:40px 16px 56px;text-align:center}
.nf-code{margin:0;color:var(--muted);letter-spacing:.2em;font-size:.85rem}
.nf h1{margin:.2em 0 .3em;font-size:1.7rem;line-height:1.3}
.nf p{margin:0 0 18px}
.nf-go{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
</style>
</head>
<body>
<header class="nav" id="siteNav"></header>
<script src="nav.js?v=47"></script>
<script src="i18n/zh-notfound.js?v=1"></script>
<main id="main" class="nf">
  <p class="nf-code">404</p>
  <h1 data-i18n="nf.h1">ไม่พบหน้านี้</h1>
  <p data-i18n="nf.lead">ลิงก์อาจพิมพ์ผิด หรือหน้านี้ถูกย้ายแล้ว</p>
  <div class="nf-go">
    <a class="btn primary" href="${base}" data-i18n="nf.home">กลับหน้าแรก</a>
    <a class="btn ghost" href="${base}fortune.html" data-i18n="nf.fortune">ศาสตร์ดูดวง</a>
    <a class="btn ghost" href="${base}help.html" data-i18n="nf.help">ช่วยเหลือ</a>
  </div>
</main>
<script src="lensiq-config.js?v=45"></script>
</body>
</html>
`;
  let cfg = "";
  try { cfg = read("lensiq-config.js"); } catch { /* no config file */ }
  return applyCsp(html, configuredPolicy(cfg));
}

/** every generated file: { relPath: content } */
export function build({ base = readBase() } = {}) {
  const out = {};
  for (const [page, cat] of Object.entries(promoPages())) out[page + ".html"] = withShareBlock(read(page + ".html"), page, cat, base);
  const html = readdirSync(repo).filter(f => /^[^/]+\.html$/.test(f) && f !== "404.html").sort();
  // decision 226: a page switched off in the nav.js visibility list is not listed in the sitemap either
  const VIS = visibility(read("nav.js"));
  const pub = html.filter(f => !isNoindex(out[f] || read(f))).map(f => f.replace(/\.html$/, "")).filter(p => VIS[p] !== false);
  pub.sort((a, b) => (a === "index" ? -1 : b === "index" ? 1 : a.localeCompare(b)));
  out["sitemap.xml"] = sitemap(base, pub);
  out["robots.txt"] = robots(base);
  out["404.html"] = notFound(base);
  return out;
}

/** paths whose file on disk differs from the generated content */
export function stale(files = build()) {
  return Object.entries(files).filter(([f, text]) => { try { return read(f) !== text; } catch { return true; } }).map(([f]) => f);
}

function main(argv) {
  const files = build();
  const old = stale(files);
  if (argv.includes("--check")) {
    for (const f of old) console.log(`OUTDATED ${f}`);
    console.log(`${Object.keys(files).length} file(s), ${old.length} out of date${old.length ? " (run: node tools/promo-meta.mjs)" : ""}`);
    if (old.length) process.exit(1);
    return;
  }
  for (const f of old) { writeFileSync(join(repo, f), files[f]); console.log(`updated ${f}`); }
  console.log(`${Object.keys(files).length} file(s), ${old.length} updated`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) main(process.argv);
