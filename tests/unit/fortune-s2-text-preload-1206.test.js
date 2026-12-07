"use strict";
// tests/unit/fortune-s2-text-preload-1206.test.js — Fortune acceptance sheet (docs/acceptance/fortune-pages.md row S; README S2: first
// contentful paint <= 3 s and first usable control <= 8 s on the docs/SPEED.md profile), load order of the 13 text pages.
// Owner inbox 86 item 1, branch fortune-s2-1206. Written BEFORE the product change. Same cause and same fix as the hub and luckycolor
// (tests/unit/fortune-s2-load.test.js, 2bdd1f4a): the CSP <meta> turns off Chrome's preload scanner, so each parser-run page script
// is fetched only when the parser reaches it (one 562 ms round trip each on Fast 3G); on main these pages fetch 14-20 scripts that way,
// one after the other, before the first control works (15.6-19.9 s at the last harness run, tools/fortune-s2.mjs).
// Guards (structure only; the timing is measured by the locked harness tools/fortune-s2.mjs):
//   1. every parser-run script tag of the page and the two files nav.js adds (lensiq-i18n.js and i18n/zh-common.js with nav.js's ?v=)
//      is listed once as <link rel="preload" as="script" href="SAME URL"> in <head>, before the first script tag; no preload without
//      its script; lazy tags (type="text/lq-lazy", fetched by the page code when needed) are NOT preloaded;
//   2. one ?v= per file: every tag (script and preload) naming the same file uses the same URL;
//   3. the parser-run script tags keep their order from main ade16a4f exactly (the crisis net, lensiq-helpline.js and
//      fortune-crisis.js, keeps its place before the page code; nothing becomes async or defer), and the lazy tags stay lazy, so
//      preloading changes only when a file is fetched, never when or whether it runs.
// RE-LOCK 1 (2026-12-07, before the product change; field copy relock1/): after the preloads 11 pages still missed 8 s (8.0-9.6 s;
// numbers 7.6 s and dream 7.8 s pass). On those 11 (GATED) fortune-ai.js leaves the parser-run order and becomes a lazy tag with
// data-lq-fa-gate (fetched after DOMContentLoaded; reading actions wait for it: tests/e2e/fortune-s2-fa-gate-1206.e2e.mjs), so it is
// not preloaded (check 1 already fails a preload without a parser-run script). Added check 4: the gated tag comes after
// fortune-read.js and fortune-crisis.js and before the page's own code (the old place); numbers and dream keep it parser-run.
// Checks 1-3 are otherwise unchanged; the crisis net's place and every other parser-run tag keep the order of ade16a4f.
// RE-LOCK 3 (2026-12-07, team T2, before the product change; field copy relock3/): dream missed 8 s on main 25a45bb9 (8,305 and
// 8,405 ms first usable control, tools/fortune-s2.mjs, T1 re-score). dream.html joins GATED: fortune-ai.js leaves dream's parser-run
// order (ORDER) and is the same gated lazy tag (check 4). numbers keeps it parser-run. No other page, check or order changed.
// RE-LOCK 4 (2026-12-07, team T2, before the product change; field copy relock4/): numbers passed by only 2 % on main 25a45bb9
// (7,800 / 7,857 ms). numbers.html joins GATED the same way; all 13 text pages now have the gated tag. No other change.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const base = s => s.split("?")[0];

const H = ["lensiq-busy.js", "nav.js"], CR = ["lensiq-helpline.js", "fortune-crisis.js"];
const LC = ["lensiq-config.js", "lensiq-thai-canon.js", "fortune-read.js", ...CR];
const LIFE = ["fortune-straight.js", "fortune-kit.js", "horoscope.js", "lifecal.js", "lifecal-kb.js", "lifecal-ui.js"];
/** parser-run script order on main ade16a4f (file names; the ?v= may change with a file, the order may not) */
const ORDER = {
  "horoscope.html": [...H, "i18n/zh-fortune.js", "i18n/zh-fortune-horoscope.js", "i18n/zh-kb-horoscope.js", "lensiq-config.js", "fortune-straight.js",
    "lensiq-thai-canon.js", "fortune-read.js", ...CR, "fortune-caution.js", "horoscope-kb.js", "fortune-period.js", "horoscope.js"],
  "bazi.html": [...H, "i18n/zh-fortune.js", "i18n/zh-fortune-lifecal.js", ...LC, "fortune-caution.js", ...LIFE],
  "taksa.html": [...H, "i18n/zh-fortune.js", "i18n/zh-fortune-lifecal.js", ...LC, ...LIFE],
  "lifegraph.html": [...H, "i18n/zh-fortune.js", "i18n/zh-fortune-lifecal.js", ...LC, ...LIFE],
  "lek7.html": [...H, "i18n/zh-fortune.js", "i18n/zh-fortune-lifecal.js", "lensiq-config.js", "fortune-period.js", "lensiq-thai-canon.js", "fortune-read.js",
    ...CR, ...LIFE],
  "dream.html": [...H, "i18n/zh-fortune.js", "i18n/zh-fortune-dream.js", "lensiq-config.js", "fortune-period.js", "lensiq-thai-canon.js", "fortune-read.js",
    ...CR, "fortune-straight.js", "fortune-kit.js", "dream-kb.js", "dream.js"],
  "report.html": [...H, "i18n/zh-report.js", ...LC, "fortune-straight.js", "fortune-kit.js", "horoscope.js", "lifecal.js", "lifecal-kb.js",
    "zodiac-kb.js", "zodiac.js", "report.js"],
  "iching.html": [...H, "i18n/zh-fortune.js", "i18n/zh-fortune-iching.js", "i18n/zh-kb-iching.js", "lensiq-config.js", "fortune-period.js",
    "lensiq-thai-canon.js", "fortune-read.js", ...CR, "fortune-straight.js", "fortune-kit.js", "iching-kb.js", "iching.js"],
  "fengshui.html": [...H, "i18n/zh-fortune.js", "i18n/zh-fortune-fengshui.js", "i18n/zh-kb-fengshui.js", "lensiq-config.js", "fortune-straight.js",
    "lensiq-thai-canon.js", "fortune-read.js", ...CR, "fengshui-kb.js", "lensiq-crashguard.js", "lensiq-camera.js", "fortune-period.js",
    "fengshui.js"],
  "zodiac.html": [...H, "i18n/zh-fortune.js", "i18n/zh-fortune-zodiac.js", "i18n/zh-kb-zodiac.js", ...LC, "fortune-straight.js",
    "fortune-kit.js", "horoscope.js", "zodiac-kb.js", "fortune-period.js", "zodiac.js"],
  "astro.html": [...H, "i18n/zh-fortune.js", "i18n/zh-fortune-astro.js", "i18n/zh-kb-astro.js", ...LC, "fortune-caution.js", "fortune-straight.js",
    "fortune-kit.js", "horoscope-kb.js", "horoscope.js", "astro-kb.js", "fortune-period.js", "astro.js"],
  "numbers.html": [...H, "i18n/zh-fortune.js", "i18n/zh-fortune-numbers.js", "i18n/zh-kb-numbers.js", "lensiq-config.js", "fortune-straight.js",
    "lensiq-thai-canon.js", "fortune-read.js", ...CR, "numbers-kb.js", "numbers.js"],
  "tarot.html": [...H, "i18n/zh-fortune.js", "i18n/zh-fortune-tarot.js", "lensiq-config.js", "fortune-period.js", "fortune-straight.js",
    "lensiq-thai-canon.js", "fortune-read.js", ...CR, "tarot-kb.js", "tarot.js"],
};
/** lazy tags on main ade16a4f (fetched by page code; they stay lazy and are not preloaded) */
const LAZY0 = {
  "bazi.html": ["i18n/zh-kb-lifecal.js", "lifecal-depth.js"], "taksa.html": ["i18n/zh-kb-lifecal.js", "lifecal-depth.js"],
  "lifegraph.html": ["i18n/zh-kb-lifecal.js", "lifecal-depth.js"], "lek7.html": ["i18n/zh-kb-lifecal.js", "lifecal-depth.js"],
  "dream.html": ["i18n/zh-kb-dream.js", "dream-depth.js"], "report.html": ["i18n/zh-kb-lifecal.js", "i18n/zh-kb-zodiac.js", "lifecal-depth.js"],
  "tarot.html": ["i18n/zh-kb-tarot.js", "i18n/zh-kb-siamsee.js", "tarot-depth.js"],
};
/** relock1: the 11 pages whose fortune-ai.js is a gated lazy tag */
/** relock3: + dream; relock4: + numbers */
const GATED = ["horoscope", "tarot", "iching", "fengshui", "zodiac", "astro", "bazi", "taksa", "lek7", "lifegraph", "report", "dream", "numbers"].map(p => p + ".html");
const LAZY = Object.fromEntries(Object.keys(ORDER).map(p => [p, [...(LAZY0[p] || []), ...(GATED.includes(p) ? ["fortune-ai.js"] : [])]]));

for (const page of Object.keys(ORDER)) {
  const html = read(page);
  const all = [...html.matchAll(/<script\b([^>]*)><\/script>/g)].map(m => ({ at: m.index, attrs: m[1], src: (/\ssrc="([^"]+)"/.exec(m[1]) || [])[1] || null }))
    .filter(t => t.src);
  const lazy = all.filter(t => /\stype="text\/lq-lazy"/.test(t.attrs)), tags = all.filter(t => !lazy.includes(t));
  const pre = [...html.matchAll(/<link rel="preload" as="script" href="([^"]+)">/g)].map(m => ({ href: m[1], at: m.index }));

  test(page + ": 1. every parser-run script and nav.js's two files are preloaded once in <head>, before the first script tag", () => {
    const scripts = tags.map(t => t.src);
    const nav = scripts.find(s => base(s) === "nav.js");
    assert.ok(nav && nav.includes("?"), "nav.js with ?v=");
    const q = nav.slice(nav.indexOf("?"));
    const injected = ["lensiq-i18n.js" + q, "i18n/zh-common.js" + q];
    const hrefs = pre.map(p => p.href);
    const first = all[0].at, head = html.indexOf("</head>");
    for (const s of scripts) assert.ok(hrefs.includes(s), "script not preloaded: " + s);
    for (const s of injected) assert.ok(hrefs.includes(s), "nav.js file not preloaded: " + s);
    for (const p of pre) {
      assert.ok(scripts.includes(p.href) || injected.includes(p.href), "preload without a parser-run script: " + p.href);
      assert.ok(p.at < first && p.at < head, "preload not in <head> before the first script tag: " + p.href);
    }
    assert.equal(new Set(hrefs).size, hrefs.length, "duplicate preload");
  });

  test(page + ": 2. one ?v= per file across script and preload tags", () => {
    const by = new Map();
    for (const u of [...all.map(t => t.src), ...pre.map(p => p.href)]) {
      const b = base(u);
      if (!by.has(b)) by.set(b, new Set());
      by.get(b).add(u);
    }
    for (const [b, set] of by) assert.equal(set.size, 1, b + " named with more than one URL: " + [...set].join(", "));
  });

  test(page + ": 3. parser-run tags keep their order from main ade16a4f (crisis net before the page code); lazy tags stay lazy", () => {
    assert.deepEqual(tags.map(t => base(t.src)), ORDER[page]);
    for (const t of tags) assert.ok(!/\s(async|defer|type)\b/.test(t.attrs), "parser-run tag expected: " + t.src);
    assert.deepEqual(lazy.map(t => base(t.src)).sort(), (LAZY[page] || []).slice().sort());
    const ci = ORDER[page].indexOf("fortune-crisis.js"), hi = ORDER[page].indexOf("lensiq-helpline.js");
    assert.ok(hi >= 0 && ci === hi + 1, "helpline then crisis net");
  });

  test(page + ": 4. fortune-ai.js: gated lazy tag (data-lq-fa-gate) after fortune-read.js and fortune-crisis.js, before the page code", () => {
    const fa = all.filter(t => base(t.src) === "fortune-ai.js");
    assert.equal(fa.length, 1, "one fortune-ai.js tag");
    const at = all.indexOf(fa[0]), idx = f => all.findIndex(t => base(t.src) === f);
    if (GATED.includes(page)) {
      assert.match(fa[0].attrs, /\stype="text\/lq-lazy"/); assert.match(fa[0].attrs, /\sdata-lq-fa-gate\b/);
      assert.ok(idx("fortune-read.js") < at && idx("fortune-crisis.js") < at, "after fortune-read.js and fortune-crisis.js");
      const pageCode = ORDER[page][ORDER[page].length - 1];
      assert.ok(at < idx(pageCode), "before the page code " + pageCode);
    } else {
      assert.ok(!/\stype=/.test(fa[0].attrs), "parser-run on " + page);
    }
  });
}
