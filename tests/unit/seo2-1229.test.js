// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha prefix a845a62e -> 2cc756db (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/seo2-1229/relock93/REASON.txt
// RE-LOCK relock1 (2026-12-31, lane B integ-train-seo-1231, OWNER ORDER Tum 31 Dec: merge train; PARKED 237): extend source list to blog batches 2-4 (5 -> 20 articles, owner order 31 Dec: 15 more articles), FAQ answer link markup read as its text; no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/seo2-1229/relock1/REASON.txt
"use strict";
// tests/unit/seo2-1229.test.js — entry 230 (SEO2 lane, branch integ-seo2-1229), written BEFORE tools/seo2-1229.mjs existed.
// Scope: static blog pages built from content/blog/blog-batch1-TH.md (Codex text), a blog index (blog.html), an article
// calendar skeleton (blog-calendar.html, noindex), the share image on the new pages, the sitemap entries and the speed notes.
// Static checks only: no network, no browser, no AI. Pinned tests of earlier lanes are not touched by this file.
// This file is locked: evals-locks/seo2-1229.sha256 (written BEFORE any code of this lane).
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { readFileSync, readdirSync, existsSync, statSync } = require("node:fs");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = join(__dirname, "..", "..");
const read = f => readFileSync(join(ROOT, f), "utf8");
const BASE = JSON.parse(read("deploy/site-url.json")).base;
const THAI = /[฀-๿]/;
const CREDIT = "โดย ผู้ช่วยศาสตราจารย์ ดร.อนิรุธ สืบสิงห์";
const decode = s => String(s).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const norm = s => String(s).replace(/\s+/g, " ").trim();
const head = h => h.split(/<\/head>/i)[0];
const body = h => h.split(/<\/head>/i)[1] || "";
const text = h => norm(decode(body(h).replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")));
const titleOf = h => norm(decode((/<title\b[^>]*>([^<]*)<\/title>/i.exec(head(h)) || [])[1] || ""));
const descOf = h => decode((/<meta\s+name="description"[^>]*?\scontent="([^"]*)"/i.exec(head(h)) || [])[1] || "");
const metaOf = (h, k) => {
  const m = [...head(h).matchAll(/<meta\b([^>]*)>/gi)].map(x => x[1]).find(a => new RegExp(`(?:property|name)="${k}"`).test(a));
  return m ? decode((/\bcontent="([^"]*)"/.exec(m) || [])[1] || "") : null;
};
const links = (h, rel) => [...head(h).matchAll(/<link\b[^>]*>/gi)].map(m => m[0]).filter(t => new RegExp(`rel="${rel}"`).test(t));
const attrOf = (tag, a) => (new RegExp(`\\b${a}="([^"]*)"`).exec(tag) || [])[1];
const ldOf = h => [...h.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map(m => JSON.parse(m[1]));

/** the source file, parsed by the test itself (so a generator bug cannot hide a source change) */
const BATCHES = ["blog-batch1-TH.md", "blog-batch2-TH.md", "blog-batch3-TH.md", "blog-batch4-TH.md"]; // relock92: batches 2-4 (15 more articles, owner order 31 Dec)
function sourceArticles() {
  const md = BATCHES.map(f => read("content/blog/" + f)).join("\n");
  const parts = md.split(/^SEO title:/m).slice(1);
  return parts.map(p => {
    const s = "SEO title:" + p;
    const g = k => (new RegExp(`^${k}:\\s*(.+)$`, "m").exec(s) || [])[1].trim();
    const faq = [];
    const sec = /^## คำถามที่พบบ่อย\s*$([\s\S]*?)(?=^โดย )/m.exec(s);
    if (sec) for (const m of sec[1].matchAll(/^### (.+)\n\n([^\n]+)/gm)) faq.push([norm(m[1]), norm(m[2]).replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")]); // relock92: link markup is shown as its text
    const lk = [...s.matchAll(/\]\(\.\.\/([a-z0-9-]+\.html)\)/g)].map(m => m[1]);
    return { links: lk, title: g("SEO title"), desc: g("Meta description"), slug: g("Slug"), h1: (/^# (.+)$/m.exec(s) || [])[1].trim(), faq };
  });
}
const ARTICLES = sourceArticles();
const FILE = a => `blog-${a.slug}.html`;
const url = f => (f === "index.html" ? BASE : BASE + f);

test("source: the Codex batch is in the repo with 20 articles, each with title, description, slug, h1, FAQ and the owner credit line", () => {
  assert.equal(ARTICLES.length, 20);
  const md = BATCHES.map(f => read("content/blog/" + f)).join("\n");
  assert.equal(md.split("\n").filter(l => l === CREDIT).length, 20, "credit line once per article");
  const slugs = new Set();
  for (const a of ARTICLES) {
    assert.match(a.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, a.slug);
    assert.ok(!slugs.has(a.slug)); slugs.add(a.slug);
    assert.ok(THAI.test(a.title) && THAI.test(a.desc) && THAI.test(a.h1), a.slug);
    assert.ok(a.faq.length >= 2, `${a.slug}: FAQ ${a.faq.length}`);
  }
});

test("tool: tools/seo2-1229.mjs exports build() and stale(); the generated files on disk are current", async () => {
  const mod = await import(pathToFileURL(join(ROOT, "tools", "seo2-1229.mjs")).href);
  assert.equal(typeof mod.build, "function"); assert.equal(typeof mod.stale, "function");
  const files = mod.build();
  for (const a of ARTICLES) assert.ok(files[FILE(a)], FILE(a));
  for (const f of ["blog.html", "blog-calendar.html"]) assert.ok(files[f], f);
  assert.deepEqual(mod.stale(files), [], "run: node tools/seo2-1229.mjs");
});

test("every article page: Thai, CSP meta, title + description from the source, canonical, hreflang, share preview with the 1200x630 image", () => {
  for (const a of ARTICLES) {
    const f = FILE(a), h = read(f);
    assert.match(h, /<html\b[^>]*\blang="th"/, f);
    assert.match(head(h), /http-equiv="Content-Security-Policy"/, f + ": CSP meta like every page");
    assert.ok(!/<script\b(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")/i.test(h), f + ": no inline script except JSON-LD");
    assert.ok(!/https?:\/\/(?!anirut77\.github\.io\/lensiq\/|schema\.org|www\.w3\.org)/.test(h.replace(/<link rel="icon"[^>]*>/, "")), f + ": no external resource");
    assert.ok(titleOf(h).startsWith(a.title.replace(/\s*\|\s*ฝากดวง$/, "")), `${f}: title ${titleOf(h)}`);
    assert.ok([...titleOf(h)].length >= 15 && [...titleOf(h)].length <= 70, `${f}: title length ${[...titleOf(h)].length}`);
    assert.equal(descOf(h), a.desc, f + ": description");
    const can = links(h, "canonical"); assert.equal(can.length, 1, f);
    assert.equal(attrOf(can[0], "href"), url(f), f + ": canonical");
    const alts = links(h, "alternate").filter(t => /hreflang=/.test(t));
    const m = Object.fromEntries(alts.map(t => [attrOf(t, "hreflang"), attrOf(t, "href")]));
    assert.deepEqual(Object.keys(m).sort(), ["en", "th", "x-default", "zh"], f);
    assert.equal(m.th, url(f)); assert.equal(m["x-default"], url(f));
    assert.equal(m.en, url(f) + "?lang=en"); assert.equal(m.zh, url(f) + "?lang=zh");
    assert.equal(metaOf(h, "og:type"), "article", f); assert.equal(metaOf(h, "og:url"), url(f), f);
    assert.equal(metaOf(h, "og:title"), titleOf(h), f); assert.equal(metaOf(h, "og:description"), a.desc, f);
    assert.equal(metaOf(h, "og:image"), BASE + "share/og-fortune.png", f + ": existing art reused");
    assert.equal(metaOf(h, "og:image:width"), "1200"); assert.equal(metaOf(h, "og:image:height"), "630");
    assert.ok((metaOf(h, "og:image:alt") || "").length >= 5, f);
    assert.equal(metaOf(h, "twitter:card"), "summary_large_image", f);
    assert.ok(!/name="robots"[^>]*noindex/i.test(head(h)), f + ": indexable");
  }
});

test("share image: og-fortune.png is a 1200x630 PNG under 300 KB (reused, nothing new added to share/)", () => {
  const f = join(ROOT, "share", "og-fortune.png"), b = readFileSync(f);
  assert.equal(b.subarray(1, 4).toString("ascii"), "PNG");
  assert.equal(b.readUInt32BE(16), 1200); assert.equal(b.readUInt32BE(20), 630);
  assert.ok(statSync(f).size < 300 * 1024);
  assert.deepEqual(readdirSync(join(ROOT, "share")).sort(), ["og-fortune.png", "og-home.png"]);
});

test("Article + FAQPage JSON-LD: parses, built from the visible text (h1, FAQ questions and answers), no rating / review / price markup", () => {
  for (const a of ARTICLES) {
    const h = read(FILE(a)), docs = ldOf(h);
    const art = docs.find(d => d["@type"] === "Article"), faq = docs.find(d => d["@type"] === "FAQPage");
    assert.ok(art && faq, `${a.slug}: both JSON-LD blocks`);
    assert.equal(art.headline, a.h1, "headline = the visible h1");
    assert.ok(new RegExp(`<h1[^>]*>\\s*${a.h1.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*</h1>`).test(norm(body(h))) || text(h).includes(a.h1), `${a.slug}: h1 visible`);
    assert.equal(art.inLanguage, "th"); assert.equal(art.description, a.desc);
    assert.equal(art.mainEntityOfPage, url(FILE(a))); assert.equal(art.image, BASE + "share/og-fortune.png");
    assert.equal(art.author && art.author["@type"], "Person");
    assert.ok(CREDIT.includes(art.author.name), "author name is the credit's name");
    assert.match(art.datePublished, /^2026-12-\d\d$/);
    assert.equal(faq.mainEntity.length, a.faq.length, `${a.slug}: FAQ count = source`);
    const vis = text(h);
    faq.mainEntity.forEach((q, i) => {
      assert.equal(norm(q.name), a.faq[i][0]); assert.equal(norm(q.acceptedAnswer.text), a.faq[i][1]);
      assert.ok(vis.includes(norm(q.name)) && vis.includes(norm(q.acceptedAnswer.text)), `${a.slug}: Q/A ${i} visible`);
    });
    assert.ok(!/aggregateRating|ratingValue|reviewCount|"@type"\s*:\s*"(Review|Rating|Product|Offer|Course)"|"price"|priceCurrency/i.test(h), a.slug);
  }
});

test("owner credit: the line from the source stands in the footer of every article page, exactly once, with the site footer links", () => {
  for (const a of ARTICLES) {
    const h = read(FILE(a));
    const foot = /<footer\b[^>]*class="[^"]*\bsite-foot\b[^"]*"[\s\S]*?<\/footer>/.exec(h);
    assert.ok(foot, `${a.slug}: site-foot`);
    assert.equal(norm(decode(foot[0].replace(/<[^>]+>/g, " "))).split(CREDIT).length - 1, 1, `${a.slug}: credit in the footer once`);
    assert.equal(text(h).split(CREDIT).length - 1, 1, `${a.slug}: credit not repeated in the body`);
    for (const l of ["terms.html", "privacy.html", "help.html"]) assert.ok(foot[0].includes(`href="${l}"`), l);
  }
});

test("internal links: every href resolves to a root page, each article links the blog index, the calendar, its tool pages and 3+ pages", () => {
  const pages = new Set(readdirSync(ROOT).filter(f => /^[^/]+\.html$/.test(f)));
  for (const f of [...ARTICLES.map(FILE), "blog.html", "blog-calendar.html"]) {
    const h = read(f), hrefs = [...body(h).matchAll(/<a\b[^>]*\bhref="([^"#?]+)(?:[#?][^"]*)?"/g)].map(m => m[1]);
    for (const x of hrefs) assert.ok(pages.has(x), `${f}: href ${x} is not a root page`);
    if (f === "blog.html" || f === "blog-calendar.html") continue;
    assert.ok(hrefs.includes("blog.html") && hrefs.includes("blog-calendar.html"), f + ": blog index + calendar");
    assert.ok(new Set(hrefs).size >= 5, `${f}: ${new Set(hrefs).size} distinct links`);
    assert.ok(hrefs.some(x => /^(horoscope|astro|fengshui|lifegraph|planner|report|fortune)\.html$/.test(x)), f + ": a tool page");
  }
  for (const a of ARTICLES) for (const x of a.links) assert.ok(read(FILE(a)).includes(`href="${x}"`), `${a.slug}: source link ${x} kept`);
});

test("blog.html: lists every article once with its title, links each page, indexable, share preview, ItemList / CollectionPage JSON-LD optional but valid", () => {
  const h = read("blog.html");
  assert.ok(!/name="robots"[^>]*noindex/i.test(head(h)));
  assert.equal(attrOf(links(h, "canonical")[0], "href"), url("blog.html"));
  assert.equal(metaOf(h, "og:image"), BASE + "share/og-fortune.png");
  for (const a of ARTICLES) {
    const re = new RegExp(`<a\\b[^>]*href="${FILE(a)}"`, "g");
    assert.equal((h.match(re) || []).length, 1, `${a.slug}: one link`);
    assert.ok(text(h).includes(a.h1), `${a.slug}: h1 text listed`);
  }
  ldOf(h); // parses
});

test("blog-calendar.html: noindex skeleton, a table by month with slots; published slots link an existing article, planned slots say so, no invented dates of publication", () => {
  const h = read("blog-calendar.html");
  assert.match(head(h), /name="robots"[^>]*content="noindex/i);
  assert.match(h, /<table\b/);
  const rows = [...h.matchAll(/<tr\b[\s\S]*?<\/tr>/g)].map(m => m[0]).filter(r => /<td\b/.test(r));
  assert.ok(rows.length >= 8, "rows " + rows.length);
  const published = rows.filter(r => /data-state="published"/.test(r)), planned = rows.filter(r => /data-state="planned"/.test(r));
  assert.equal(published.length, ARTICLES.length, "one published slot per article");
  assert.ok(planned.length >= 3, "planned slots");
  assert.equal(published.length + planned.length, rows.length, "every row has a state");
  for (const a of ARTICLES) assert.ok(published.some(r => r.includes(`href="${FILE(a)}"`)), a.slug);
  for (const r of planned) assert.ok(!/<a\b/.test(r), "a planned slot is not a link");
  assert.ok(/\d{4}/.test(text(h)) && /ม\.ค\.|มกราคม/.test(text(h)), "months shown");
});

test("sitemap.xml: blog.html and the 20 articles listed once, the noindex calendar not listed", () => {
  const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.equal(new Set(locs).size, locs.length);
  for (const f of ["blog.html", ...ARTICLES.map(FILE)]) assert.equal(locs.filter(l => l === url(f)).length, 1, f);
  assert.ok(!locs.includes(url("blog-calendar.html")));
});

test("wording: no banned claim words (Thai), no price, no fear / medical / lottery / investment promise in title, description, FAQ and body; entertainment framing present", () => {
  const TH_BAN = new RegExp([
    "แม่นยำ|แม่นที่สุด|แม่นสุด|ดีที่สุด|อันดับ ?(1|หนึ่ง)|การันตี|ชัวร์|รางวัล|รีวิว|ฟรี|ราคา|(?<!บท)บาท|฿|\\d\\s*%|เปอร์เซ็นต์|ทำนายถูก|เห็นผลจริง",
    "หวย|ลงทุน|วินิจฉัย|ทางการแพทย์|แชต|แชท|ฝากใจ|พี่ฮู้|เอไอ|ปัญญาประดิษฐ์"].join("|"));
  const NEG = /ไม่(?:ได้)?(?:รับประกัน|รับรอง)\S*|(?:รับประกัน|รับรอง)\S{0,16}\s?ไม่(?:ได้|ใช่)?/g;
  for (const a of ARTICLES) {
    const h = read(FILE(a)), t = text(h).replace(NEG, "");
    const hit = TH_BAN.exec(t);
    assert.ok(!hit, `${a.slug}: banned claim word "${hit && hit[0]}" near: ${hit && t.slice(Math.max(0, hit.index - 30), hit.index + 30)}`);
    assert.ok(/ความเพลิดเพลิน|ความเชื่อ|ไม่รับประกัน|รับประกัน\S* ?ไม่ได้/.test(text(h)), `${a.slug}: entertainment / belief framing`);
  }
});

test("speed: article pages stay light (no image, no extra script beyond the shared ones, under 40 KB each) and the notes doc exists", () => {
  for (const f of [...ARTICLES.map(FILE), "blog.html", "blog-calendar.html"]) {
    const h = read(f);
    assert.ok(Buffer.byteLength(h) < 40 * 1024, `${f}: ${Buffer.byteLength(h)} bytes`);
    assert.ok(!/<img\b|<video\b|<iframe\b/i.test(h), f);
    const scripts = [...h.matchAll(/<script\b[^>]*\bsrc="([^"?]+)/g)].map(m => m[1]);
    for (const s of scripts) assert.ok(["lensiq-busy.js", "nav.js", "lensiq-config.js", "i18n/zh-home.js"].includes(s), `${f}: script ${s}`);
    assert.ok(!/<link[^>]*rel="stylesheet"[^>]*href="(?!styles\.css)/.test(h), f);
  }
  const doc = read("docs/SEO2-SPEED-NOTES.md");
  assert.ok(doc.length > 800 && /Lighthouse|LCP|CLS/.test(doc) && /og-fortune/.test(doc) && /ไม่ได้แตะ|not changed|unchanged/i.test(doc));
});

test("untouched: nav.js hash prefix, shared scripts not grown, no new customer switch, other pages' share images unchanged", () => {
  assert.equal(crypto.createHash("sha256").update(readFileSync(join(ROOT, "nav.js"))).digest("hex").slice(0, 8), "2cc756db");
  for (const [f, max] of [["lensiq-config.js", 11546], ["lensiq-i18n.js", 17049], ["lensiq-busy.js", 6112], ["styles.css", 33775]]) {
    assert.ok(statSync(join(ROOT, f)).size <= max, `${f} grew`);
  }
  assert.ok(!existsSync(join(ROOT, "share", "og-blog.png")), "no new image: existing art reused");
});
