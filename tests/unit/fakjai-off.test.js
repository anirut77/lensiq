"use strict";
// tests/unit/fakjai-off.test.js — FIXED TEST SET, ฝากใจ module OFF switch (owner entry 115, slot S8), locked BEFORE the code
// (evals-locks/fakjai-1213.sha256). The module has its OWN switch, separate from the fortune UX switch and not in nav.js.
//  O1  fakjai/fakjai-config.js: FAKJAI_ON = false; on() is true only with the switch or dev mode (?dev=1 / localStorage
//      lq-dev = "1", read only); ?dev=0, kiosk and booth links are off
//  O2  with the switch OFF no existing page can make a new request, DOM node or storage entry: no tracked file outside the
//      module (pages, scripts, styles, dictionaries, sw.js, nav.js, lensiq-config.js, sitemap) names "fakjai" or uses an
//      "fj-" storage key; nav.js is not touched (no mention); the module is not in the published site (tools/build-site.mjs
//      allowlist, customer bundle) and not in the visibility list / sitemap / navigation
//  O3  the module page itself, switch OFF (no dev): boot() writes no storage, loads no stylesheet and no script, and shows
//      only the site's off sentence (word for word nav.js OFF_SENTENCE) with a home link
//  O4  dev mode: boot() loads the stylesheet and the scripts in order (the site's thai-canon, crisis net and help-line
//      component first), still with no storage write; the page loads only fakjai-config.js itself
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const ROOT = join(__dirname, "..", "..");
const read = f => readFileSync(join(ROOT, f), "utf8");
const cfg = () => { const p = join(ROOT, "fakjai", "fakjai-config.js"); delete require.cache[require.resolve(p)]; return require(p); };
const spyStorage = init => {
  const m = new Map(Object.entries(init || {})), log = { get: [], set: [], remove: [] };
  return { log, getItem(k) { log.get.push(k); return m.has(k) ? m.get(k) : null; }, setItem(k) { log.set.push(k); }, removeItem(k) { log.remove.push(k); }, clear() { log.set.push("*clear*"); } };
};
/** a minimal document: records every element made and appended */
function fakeWin(search, store) {
  const made = [], head = [], body = [];
  const el = tag => {
    const e = { tagName: tag.toUpperCase(), attrs: {}, kids: [], textContent: "", setAttribute(k, v) { this.attrs[k] = String(v); }, appendChild(c) { this.kids.push(c); return c; } };
    made.push(e); return e;
  };
  const document = { createElement: el, head: { appendChild(c) { head.push(c); return c; } }, body: { appendChild(c) { body.push(c); return c; } } };
  return { win: { document, location: { search }, localStorage: store }, made, head, body };
}

test("O1 the module's own switch is off; dev mode (read only) shows it; kiosk / booth never", () => {
  const src = read("fakjai/fakjai-config.js");
  assert.match(src, /const FAKJAI_ON = false;/);
  const C = cfg();
  assert.equal(C.FAKJAI_ON, false);
  const st = v => spyStorage(v == null ? {} : { "lq-dev": v });
  assert.equal(C.on({ search: "", storage: st() }), false);
  assert.equal(C.on({ search: "?x=1", storage: st("0") }), false);
  assert.equal(C.on({ search: "?dev=1", storage: st() }), true);
  assert.equal(C.on({ search: "", storage: st("1") }), true);
  assert.equal(C.on({ search: "?dev=0", storage: st("1") }), false);
  assert.equal(C.on({ search: "?dev=1&kiosk", storage: st("1") }), false);
  assert.equal(C.on({ search: "?booth=1", storage: st("1") }), false);
  const s = st("1"); C.on({ search: "", storage: s });
  assert.deepEqual(s.log.set, [], "dev check wrote storage"); assert.deepEqual(s.log.remove, []);
  // separate from the fortune UX switch and from nav.js
  assert.ok(!/LENSIQ_UX_ON|LQUX/.test(src.replace(/\/\*[\s\S]*?\*\//g, "")), "must not reuse the fortune UX switch");
});

test("O2 switch OFF: no existing page can request, render or store anything of the module", async () => {
  const files = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
  const ALLOWED = f => f.startsWith("fakjai/") || f.startsWith("docs/") || f.startsWith("evals-locks/") || f.startsWith("lock-records/") ||
    /^tests\/(unit|e2e)\/fakjai-[\w-]+\.(test\.js|e2e\.mjs)$/.test(f) || f === "tests/e2e/shard-weights.json";
  const TEXT = /\.(html|js|mjs|cjs|css|json|xml|txt|md|ya?ml|py|sh)$/;
  const hits = [], keys = [];
  for (const f of files) {
    if (ALLOWED(f) || !TEXT.test(f) || f.startsWith("vendor/")) continue;
    let s; try { s = read(f); } catch { continue; }
    if (/fakjai|ฝากใจ/i.test(s)) hits.push(f);
    if (/\.(html|js|mjs)$/.test(f) && /["'`]fj-/.test(s)) keys.push(f);
  }
  assert.deepEqual(hits, [], "files outside the module that name it (an existing page could load it): " + hits.join(", "));
  assert.deepEqual(keys, [], "files outside the module that use an fj- storage key: " + keys.join(", "));
  // nav.js: untouched by the module (the visibility list and the menu cannot reach it)
  const nav = read("nav.js");
  assert.ok(!/fakjai/i.test(nav));
  const vis = nav.match(/var VISIBILITY = \{([\s\S]*?)\};/)[1];
  assert.ok(!/fakjai/.test(vis));
  assert.ok(!/fakjai/i.test(read("sitemap.xml")) && !/fakjai/i.test(read("sw.js")) && !/fakjai/i.test(read("lensiq-config.js")));
  // the published site and the customer bundle never contain the module
  const B = await import(pathToFileURL(join(ROOT, "tools", "build-site.mjs")).href);
  const mods = files.filter(f => f.startsWith("fakjai/"));
  assert.ok(mods.length >= 10, "module files are tracked");
  for (const f of mods) assert.ok(!B.ALLOW.some(re => re.test(f)), "published: " + f);
  assert.deepEqual(B.customerFiles(files.filter(f => B.ALLOW.some(re => re.test(f)))).filter(f => f.startsWith("fakjai/")), []);
});

test("O3 the module page with the switch OFF: only the off sentence; no storage, no stylesheet, no script", () => {
  const C = cfg();
  const navOff = read("nav.js").match(/var OFF_SENTENCE = "([^"]+)";/)[1];
  assert.equal(C.OFF_SENTENCE, navOff, "same words as the site's off pages");
  for (const search of ["", "?dev=0", "?kiosk&dev=1"]) {
    const store = spyStorage(search ? { "lq-dev": "1" } : {});
    const w = fakeWin(search, store);
    assert.equal(C.boot(w.win), false);
    assert.deepEqual(store.log.set, [], "storage written"); assert.deepEqual(store.log.remove, []);
    assert.deepEqual(w.head, [], "something added to <head>");
    assert.ok(!w.made.some(e => e.tagName === "SCRIPT" || e.tagName === "LINK"), "script / stylesheet made while off");
    assert.equal(w.body.length, 1);
    const box = w.body[0];
    assert.equal(box.id, "lqOff");
    assert.equal(box.kids[0].textContent, navOff);
    assert.equal(box.kids[1].attrs.href, "../index.html");
  }
  // the page loads only the switch file; nothing else is referenced by the HTML
  const html = read("fakjai/fakjai.html");
  const srcs = [...html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(srcs, ["fakjai-config.js?v=1"]);
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /<main id="fjApp" hidden>/);
});

test("O4 dev mode: stylesheet + scripts in order, the site's crisis helpers first, still no storage write", () => {
  const C = cfg();
  const store = spyStorage();
  const w = fakeWin("?dev=1", store);
  assert.equal(C.boot(w.win), true);
  assert.deepEqual(store.log.set, []);
  assert.equal(w.head.length, 1); assert.equal(w.head[0].href, "fakjai.css?v=1");
  const srcs = w.body.map(e => e.src);
  assert.deepEqual(srcs, C.SCRIPTS);
  assert.ok(w.body.every(e => e.async === false), "scripts keep their order");
  assert.deepEqual(srcs.slice(0, 3), ["../lensiq-thai-canon.js?v=3", "../fortune-crisis-net.js?v=1", "../lensiq-helpline.js?v=2"]);
  assert.equal(srcs[srcs.length - 1], "fakjai-ui.js?v=1");
  // one ?v per shared script: the same number the site's pages use
  const pages = execFileSync("git", ["ls-files", "*.html"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(f => f && !f.includes("/"));
  for (const s of srcs.slice(0, 3)) {
    const name = s.replace("../", "").split("?")[0], v = s.split("?")[1];
    for (const p of pages) for (const m of read(p).matchAll(new RegExp('src="' + name.replace(/\./g, "\\.") + '\\?(v=\\d+)"', "g"))) assert.equal(m[1], v, `${p}: ${name}`);
  }
});
