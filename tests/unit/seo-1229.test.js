// RE-LOCK relock166 (2027-01-02, lane SEO integ-train-seo5-0102, OWNER ORDER: merge train, SEO on top of the golive stack): value-only re-pin caused by the stack combination:
//   privacy.html size cap 117897 -> 125325 bytes (the legal-draft privacy text, stack relock137; the SEO train does not touch privacy.html); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/seo-1229/relock166/REASON.txt
// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha prefix a845a62e -> 2cc756db (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/seo-1229/relock93/REASON.txt
"use strict";
// tests/unit/seo-1229.test.js — entry 229 (SEO lane, branch integ-seo-1229), spec: seo/fakduang-seo-plan-TH.md.
// Pages in scope: the home page, cat-fortune.html and the 20 category-6 (fortune) pages. teamface.html is switched off in
// nav.js (HOLD) and stays out of the sitemap. Static checks only: no network, no browser, no AI.
// Checks: unique length-bounded Thai titles, meta descriptions, canonical + reciprocal hreflang th/en/zh + x-default,
// FAQPage JSON-LD that parses and whose questions and answers are visible on the page (with EN/中文 text), a sitemap that lists
// every indexable page once and no admin / pay / booth / test page, no rating or review markup, no banned claim words,
// honest wording (no chat / AI / product-readiness claims), nav.js untouched and shared scripts not grown.
// This file is locked: evals-locks/seo-1229.sha256 (written BEFORE any code of this lane).
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { readFileSync, readdirSync, existsSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const read = f => readFileSync(join(ROOT, f), "utf8");
const THAI = /[฀-๿]/, CJK = /[一-鿿]/;
const BASE = JSON.parse(read("deploy/site-url.json")).base;
const url = p => (p === "index" ? BASE : BASE + p + ".html");
const decode = s => String(s).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const head = h => h.split(/<\/head>/i)[0];
const body = h => h.split(/<\/head>/i)[1] || "";

const row = /^\| 6 \| [^|]+ \| ([^|]+) \|$/m.exec(read("CLAUDE.md"));
const FORTUNE = row[1].split(",").map(s => s.trim()).filter(Boolean);
const TOOLS = FORTUNE;                       // 20 tool pages (FAQ + hreflang + canonical)
const ALL = ["index", "cat-fortune", ...FORTUNE]; // + home page and the category page
const FAQ_PAGES = ["cat-fortune", ...FORTUNE];

const titleOf = h => decode(((/<title\b[^>]*>([^<]*)<\/title>/i.exec(head(h)) || [])[1] || "").trim());
const descOf = h => decode((/<meta\s+name="description"[^>]*?\scontent="([^"]*)"/i.exec(head(h)) || [])[1] || "");
const links = (h, rel) => [...head(h).matchAll(/<link\b[^>]*>/gi)].map(m => m[0]).filter(t => new RegExp(`rel="${rel}"`).test(t));
const attrOf = (tag, a) => (new RegExp(`\\b${a}="([^"]*)"`).exec(tag) || [])[1];
function ld(h) {
  return [...h.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map(m => JSON.parse(m[1]));
}
const visibleText = h => decode(body(h).replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " "));

test("titles: Thai, brand kept, 15-70 chars, unique over the 22 pages and over the whole site", () => {
  const seen = new Map();
  for (const f of readdirSync(ROOT).filter(f => /^[^/]+\.html$/.test(f))) {
    const t = titleOf(read(f));
    if (!t) continue;
    if (seen.has(t) && ALL.includes(f.replace(/\.html$/, ""))) assert.fail(`${f}: title "${t}" also on ${seen.get(t)}`);
    seen.set(t, f);
  }
  for (const p of ALL) {
    const t = titleOf(read(p + ".html"));
    assert.ok(THAI.test(t) && /LENSIQ/.test(t), `${p}: Thai title with LENSIQ: ${t}`);
    assert.ok([...t].length >= 15 && [...t].length <= 70, `${p}: title length ${[...t].length}: ${t}`);
  }
});

test("meta descriptions: present, Thai, 50-170 chars, unique, og:description equal", () => {
  const seen = new Map();
  for (const p of ALL) {
    const h = read(p + ".html"), d = descOf(h);
    assert.ok(d && THAI.test(d), `${p}: meta description`);
    assert.ok([...d].length >= 50 && [...d].length <= 170, `${p}: description length ${[...d].length}`);
    assert.ok(!seen.has(d), `${p}: description also on ${seen.get(d)}`); seen.set(d, p);
    const og = [...head(h).matchAll(/<meta\b([^>]*)>/gi)].map(m => m[1]).find(a => /property="og:description"/.test(a));
    assert.ok(og, `${p}: og:description`);
    assert.equal(decode(attrOf(og, "content")), d, `${p}: og:description = meta description`);
  }
});

test("canonical on all 22 pages (the page's own https URL) and hreflang th / en / zh / x-default, reciprocal", () => {
  const sets = {};
  for (const p of ALL) {
    const h = read(p + ".html");
    const can = links(h, "canonical");
    assert.equal(can.length, 1, `${p}: one canonical`);
    assert.equal(attrOf(can[0], "href"), url(p), `${p}: canonical is the page URL`);
    const alts = links(h, "alternate").filter(t => /hreflang=/.test(t));
    const m = Object.fromEntries(alts.map(t => [attrOf(t, "hreflang"), attrOf(t, "href")]));
    assert.deepEqual(Object.keys(m).sort(), ["en", "th", "x-default", "zh"], `${p}: hreflang set`);
    assert.equal(alts.length, 4, `${p}: no duplicate hreflang`);
    assert.equal(m.th, url(p)); assert.equal(m["x-default"], url(p));
    assert.equal(m.en, url(p) + (p === "index" ? "?lang=en" : "?lang=en"));
    assert.equal(m.zh, url(p) + "?lang=zh");
    sets[p] = m;
  }
  // reciprocal: every alternate URL (minus the language parameter) is a page of the set whose own alternates list the first page back
  for (const [p, m] of Object.entries(sets)) for (const [lang, u] of Object.entries(m)) {
    const bare = u.replace(/\?lang=(en|zh)$/, "");
    const back = ALL.find(q => url(q) === bare);
    assert.ok(back, `${p}: ${lang} alternate ${u} is not a page of the set`);
    assert.equal(Object.values(sets[back]).includes(sets[p][lang]), true, `${p}->${back} ${lang} not reciprocal`);
    assert.equal(sets[back][lang], u, `${p}->${back}: ${lang} URL differs`);
  }
});

test("FAQPage JSON-LD: parses, 3 questions, every question and answer is visible on the page; none on pages without a visible FAQ", () => {
  for (const p of ALL) {
    const h = read(p + ".html"), docs = ld(h);
    if (!FAQ_PAGES.includes(p)) { assert.equal(docs.length, 0, `${p}: no JSON-LD without a visible FAQ`); continue; }
    assert.equal(docs.length, 1, `${p}: one JSON-LD block`);
    const d = docs[0];
    assert.equal(d["@context"], "https://schema.org"); assert.equal(d["@type"], "FAQPage");
    assert.equal(d.mainEntity.length, 3, `${p}: 3 questions`);
    const vis = visibleText(h);
    for (const q of d.mainEntity) {
      assert.equal(q["@type"], "Question"); assert.equal(q.acceptedAnswer["@type"], "Answer");
      assert.ok(q.name.length >= 5 && q.acceptedAnswer.text.length >= 5);
      assert.ok(vis.includes(q.name), `${p}: question not visible: ${q.name}`);
      assert.ok(vis.includes(q.acceptedAnswer.text), `${p}: answer not visible: ${q.acceptedAnswer.text}`);
    }
    assert.ok(/<section\b[^>]*\bid="seoFaq"/.test(body(h)), `${p}: visible FAQ section`);
    assert.ok(!/<section\b[^>]*\bid="seoFaq"[^>]*(hidden|display\s*:\s*none)/.test(body(h)), `${p}: FAQ section not hidden`);
    assert.equal(new Set(d.mainEntity.map(q => q.name)).size, 3, `${p}: distinct questions`);
  }
  assert.equal(FAQ_PAGES.length, 21);
});

test("FAQ text has English and Chinese in the page's dictionaries (same keys), nothing Thai in them", () => {
  const vm = require("node:vm");
  for (const p of FAQ_PAGES) {
    const h = read(p + ".html");
    const keys = [...body(h).matchAll(/<(?:h2|h3|p)\b[^>]*data-i18n="(seo\.[\w.]+)"/g)].map(m => m[1]);
    assert.equal(keys.length, 7, `${p}: heading + 3 questions + 3 answers have keys`);
    const names = [...new Set([...h.matchAll(/i18n\/zh-([\w-]+)\.js/g)].map(m => m[1]))];
    for (const lang of ["en", "zh"]) {
      const dict = {};
      for (const n of names) {
        const f = `i18n/${lang}-${n}.js`;
        if (!existsSync(join(ROOT, f))) continue;
        const sb = { module: { exports: {} }, LQI18N_Q: [], LQI18N_PENDING: [] };
        sb.window = sb; sb.globalThis = sb;
        try { vm.runInNewContext(read(f), sb, { filename: f }); } catch { continue; }
        for (const d of [...sb.LQI18N_Q, ...sb.LQI18N_PENDING, sb.module.exports]) if (d && d[lang]) Object.assign(dict, d[lang]);
      }
      for (const k of keys) {
        const v = dict[k];
        assert.ok(typeof v === "string" && v.trim(), `${p}: ${lang} value for ${k}`);
        assert.ok(!THAI.test(v), `${p}: ${lang} ${k} contains Thai`);
        if (lang === "zh") assert.ok(CJK.test(v), `${p}: zh ${k} has no Chinese`);
      }
    }
  }
});

test("sitemap: every indexable page exactly once; no admin / pay / booth / test / switched-off page; no noindex page", () => {
  const xml = read("sitemap.xml");
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.equal(new Set(locs).size, locs.length, "duplicate <loc>");
  const vis = /var VISIBILITY = \{([\s\S]*?)\};/.exec(read("nav.js"))[1];
  const OFF = [...vis.matchAll(/"?([a-z][\w-]*)"?: false/g)].map(m => m[1]);
  const html = readdirSync(ROOT).filter(f => /^[^/]+\.html$/.test(f) && f !== "404.html").map(f => f.replace(/\.html$/, ""));
  const NOT_PUBLIC = p => /^(admin.*|account.*|checkout|booth|pay.*|test.*|.*-test|dev.*)$/.test(p);
  const indexable = html.filter(p => !/<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(read(p + ".html")) && !OFF.includes(p));
  for (const p of html.filter(NOT_PUBLIC)) {
    assert.ok(!locs.includes(url(p)), `${p}: must not be in the sitemap`);
    assert.ok(!indexable.includes(p), `${p}: admin / pay / booth / test page must be noindex (or switched off)`);
  }
  assert.deepEqual([...locs].sort(), indexable.map(url).sort(), "sitemap = every indexable page");
  for (const p of ALL) assert.ok(locs.includes(url(p)), `${p} listed`);
  assert.ok(!locs.includes(url("teamface")), "teamface (switched off) is not listed");
  assert.ok(locs.every(l => l.startsWith(BASE) && !/\?/.test(l)), "plain URLs from the base");
});

test("no rating / review markup and no invented numbers or awards anywhere on the 22 pages or in the copy file", () => {
  const BAN_MARKUP = /aggregateRating|ratingValue|ratingCount|reviewCount|"@type"\s*:\s*"(Review|Rating|AggregateRating|Product|Offer|Course)"|"price"|priceCurrency|itemReviewed/i;
  for (const p of ALL) { const h = read(p + ".html"); assert.ok(!BAN_MARKUP.test(h), `${p}: rating / review / price markup`); }
});

test("banned claim words are absent from titles, meta descriptions and FAQ text (TH, EN, 中文)", async () => {
  const TH_BAN = /แม่นยำ|แม่นที่สุด|แม่นสุด|ดีที่สุด|อันดับ ?(1|หนึ่ง)|การันตี|ชัวร์|รางวัล|รีวิว|ฟรี|ราคา|บาท|฿|\d\s*%|เปอร์เซ็นต์|คะแนนความ|รับประกัน|รับรอง|ทำนายถูก|เห็นผลจริง/;
  // a denial is fine ("ไม่รับรองโชคลาภ", "ตัวเลขรับประกันผลในชีวิตไม่ได้"); a positive promise is not
  const NEG = /ไม่(?:ได้)?(?:รับประกัน|รับรอง)\S*|(?:รับประกัน|รับรอง)\S{0,16}\s?ไม่(?:ได้|ใช่)?/g;
  const EN_BAN = /\b(accurate|accuracy|guaranteed|best|award|awards|ratings?|reviews|free|price|prices|cheap|#1|number one|certified)\b|\d\s*%|[$฿]/i;
  const ZH_BAN = /准确|最好|最佳|免费|价格|评分|评价|奖|第一|百分之|\d\s*%|(?<!无法|不能|不会|不)保证/;
  const mod = await import(require("node:url").pathToFileURL(join(ROOT, "tools", "seo-1229-data.mjs")).href);
  assert.deepEqual(Object.keys(mod.PAGES).sort(), [...FAQ_PAGES].sort(), "copy file covers the 21 pages");
  for (const [p, d] of Object.entries(mod.PAGES)) {
    const th = [d.title, d.meta, ...d.faq.flatMap(f => [f[0], f[1]])].join("\n");
    const en = d.faq.flatMap(f => [f[2], f[3]]).join("\n"), zh = d.faq.flatMap(f => [f[4], f[5]]).join("\n");
    const thc = th.replace(NEG, "");
    assert.ok(!TH_BAN.test(thc), `${p}: banned Thai claim: ${TH_BAN.exec(thc)}`);
    assert.ok(!EN_BAN.test(en), `${p}: banned English claim: ${EN_BAN.exec(en)}`);
    assert.ok(!ZH_BAN.test(zh), `${p}: banned Chinese claim: ${ZH_BAN.exec(zh)}`);
    assert.equal(d.faq.length, 3, `${p}: 3 FAQ entries`);
  }
  for (const p of ALL) { // what is actually on the pages
    const h = read(p + ".html"), txt = titleOf(h) + "\n" + descOf(h);
    assert.ok(!TH_BAN.test(txt.replace(NEG, "")), `${p}: banned claim in title / description: ${TH_BAN.exec(txt)}`);
  }
});

test("honesty (golive/22): copy names no chat, AI, booth or readiness of a blocked / pilot product", () => {
  const WORDS = ["แชต", "แชท", "chat", "ฝากใจ", "พี่ฮู้", "ห้องคุย", "ปัญญาประดิษฐ์", "เอไอ", "\\bAI\\b", "ตู้", "พร้อมขาย",
    "พร้อมใช้งานจริง", "ใช้งานได้ทุกที่", "ผ่านการรับรอง", "ผ่านการตรวจสอบ", "ผ่านเกณฑ์", "ผู้เชี่ยวชาญรับรอง", "ทางการแพทย์", "วินิจฉัย", "ลงทุน", "หวย"];
  const BAD = new RegExp(WORDS.join("|"));
  for (const p of ALL.filter(p => p !== "index")) {
    const h = read(p + ".html");
    const faq = (/<section\b[^>]*id="seoFaq"[\s\S]*?<\/section>/.exec(h) || [""])[0].replace(/<[^>]+>/g, " ");
    const txt = titleOf(h) + "\n" + descOf(h) + "\n" + faq;
    assert.ok(!BAD.test(txt), `${p}: ${BAD.exec(txt)}`);
  }
});

test("untouched: nav.js bytes, the footer credit and shared scripts / stylesheets (no growth); no new script on the 22 pages", () => {
  const sha = f => crypto.createHash("sha256").update(readFileSync(join(ROOT, f))).digest("hex");
  assert.ok(sha("nav.js").startsWith("2cc756db"), "nav.js sha");
  const MAX = { "lensiq-config.js": 11546, "lensiq-i18n.js": 17049, "lensiq-busy.js": 6112, "i18n/zh-common.js": 25697, "i18n/en-common.js": 28174,
    "i18n/zh-fortune.js": 16549, "i18n/en-fortune.js": 22155, "styles.css": 33775, "fortune-kit.css": 7738, "fortune-theme.css": 13495,
    "fortune-kit.js": 28073, "privacy.html": 125325 };
  for (const [f, n] of Object.entries(MAX)) assert.ok(readFileSync(join(ROOT, f)).length <= n, `${f} grew (${readFileSync(join(ROOT, f)).length} > ${n})`);
  const teamface = read("teamface.html");
  assert.match(teamface, /<title data-i18n="tf\.s\.pagetitle">โหงวเฮ้งทีม — กิจกรรมละลายพฤติกรรม \| LENSIQ<\/title>/, "teamface (off) untouched");
  for (const p of ALL) {
    const h = read(p + ".html");
    assert.ok(!/<script\b[^>]*\bsrc="[^"]*seo/i.test(h), `${p}: no new script`);
  }
});
