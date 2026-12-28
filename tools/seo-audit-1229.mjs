#!/usr/bin/env node
// tools/seo-audit-1229.mjs — static SEO checklist counts (no network, no browser): per page, is there a Thai title, a meta
// description, a canonical, hreflang th/en/zh, FAQPage JSON-LD, and is the page listed in sitemap.xml. Lighthouse is not
// installed here, so this is the before/after measure for entry 229 (seo-1229).  node tools/seo-audit-1229.mjs [--json]
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = f => readFileSync(join(repo, f), "utf8");
const D = createRequire(import.meta.url)(join(repo, "tools", "cat-data.cjs"));
const FORTUNE = D.CATEGORIES.find(c => c.n === 6).pages;
const PAGES = ["index", "cat-fortune", ...FORTUNE];
const sm = read("sitemap.xml");
export function audit() {
  const rows = {};
  for (const p of PAGES) {
    const head = read(p + ".html").split(/<\/head>/i)[0];
    const t = (/<title\b[^>]*>([^<]*)<\/title>/i.exec(head) || [])[1] || "";
    const d = (/<meta\s+name="description"[^>]*?\scontent="([^"]*)"/i.exec(head) || [])[1] || "";
    const hl = [...head.matchAll(/<link\b[^>]*hreflang="([^"]+)"/gi)].map(m => m[1]);
    rows[p] = { title: !!t, meta: !!d, canonical: /rel="canonical"/.test(head), hreflang: ["th", "en", "zh"].every(l => hl.includes(l)),
      faq: /"@type":\s*"FAQPage"/.test(read(p + ".html")), sitemap: sm.includes(`/${p === "index" ? "" : p + ".html"}</loc>`), titleLen: t.length, descLen: d.length };
  }
  return rows;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const rows = audit();
  if (process.argv.includes("--json")) console.log(JSON.stringify(rows, null, 1));
  else {
    const keys = ["title", "meta", "canonical", "hreflang", "faq", "sitemap"];
    console.log(`pages checked: ${PAGES.length}`);
    for (const k of keys) console.log(`${k.padEnd(10)} ${Object.values(rows).filter(r => r[k]).length}/${PAGES.length}`);
    for (const [p, r] of Object.entries(rows)) console.log(p.padEnd(12), keys.map(k => (r[k] ? "Y" : "-")).join(" "), `t${r.titleLen} d${r.descLen}`);
  }
}
