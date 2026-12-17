"use strict";
// tests/unit/fakjai-off.test.js — FIXED TEST SET, ฝากใจ module OFF switch (owner entry 115, slot S8), locked BEFORE the code
// (evals-locks/fakjai-1213.sha256). The module has its OWN switch, separate from the fortune UX switch and not in nav.js.
//  O1  fakjai/fakjai-config.js: FAKJAI_ON = false; on() is true only with the switch or dev mode (?dev=1 / localStorage
//      lq-dev = "1", read only); ?dev=0, kiosk and booth links are off
//  O2  with the switch OFF no existing page can make a new request, DOM node or storage entry: no tracked file outside the
//      module (pages, scripts, styles, dictionaries, sw.js, nav.js, lensiq-config.js, sitemap, build tools, backend)
//      REFERENCES THE MODULE'S PATH (fakjai/ as a URL or path: script src, link, import, fetch, sitemap / sw / build entry)
//      or uses an "fj-" storage key; nav.js is not touched (no mention); the module is not in the published site
//      (tools/build-site.mjs allowlist, customer bundle) and not in the visibility list / sitemap / navigation
// RE-LOCK 2 (2026-12-13, coordinator, merged-stack check integ-ux-b): O2 matched the bare WORD "fakjai" / "ฝากใจ", so other
//      slots' files that only NAME the room (S9 AI route and prompts, S7 brand NAMES, tools/ux-images.py, S9 tests) failed it
//      although none can load fakjai/ into a page. O2 now matches PATH references (the real property), with negative
//      controls proving a page that adds <script src="fakjai/fakjai-config.js"> (and other path forms) still fails, and an
//      explicit check that those name-only files hold no path reference. Every other assertion is unchanged.
// RE-LOCK 4 (2026-12-14, slot S15, owner inbox entry 132 item 4 "publish ฝากใจ to the TEST site only, customer bundle unchanged;
//      update build-site + relock the prod-tooling locks needed"): tools/build-site.mjs may now name the module's path, but ONLY
//      in its allowlist entry and its dev-only rule — every other line of that file is still scanned (the two lines are cut out
//      first, one each, and must be there); every fakjai/ file that is published is dev-only (isDevOnly), so the customer bundle
//      never holds one (that assertion is unchanged). Every other file and every other assertion is unchanged.
// RE-LOCK 5 (2026-12-14, slot S16, owner decision 132-8 "chat history is user-chosen" in fakjai/): the shell's store / i18n /
//      ui files change, so their cache versions go up: O3 expects fakjai.html to load "fakjai-config.js?v=2" (was ?v=1) and O4
//      expects the last script "fakjai-ui.js?v=2" (was ?v=1). Only those two literals changed; every assertion is as strict.
// RE-LOCK 6 (2026-12-14, slot S24, Fable review S16-A "no device copy without the crisis net"): fakjai-store.js changes, so its
//      version and the version of fakjai-config.js (which lists it) go up: O3 expects fakjai.html to load "fakjai-config.js?v=3"
//      (was ?v=2). Only that literal changed; every assertion is as strict.
//  O3  the module page itself, switch OFF (no dev): boot() writes no storage, loads no stylesheet and no script, and shows
//      only the site's off sentence (word for word nav.js OFF_SENTENCE) with a home link
//  O4  dev mode: boot() loads the stylesheet and the scripts in order (the site's thai-canon, crisis net and help-line
//      component first), still with no storage write; the page loads only fakjai-config.js itself
// RE-LOCK relock7 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entry 170 item 3
//   ("S42b fortune-deep.js": deep/ shipped on the public site only) and 162-164, 132 item 5; ~/LENSIQ-field/evals/fakjai-1213/relock7/):
// O2: tools/build-site.mjs's one dev-only line gains "deep" (the deep reading library is published on the public test site only,
//   never in a customer bundle, owner entry 170 item 3), so DEV_LINE matches that exact new line. Equal: the fakjai/ allowlist line and
//   the dev-only line must both still exist (one each) and the rest of build-site.mjs must still not name the fakjai/ path. Nothing else.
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

/** true when a text references the module's PATH (not merely its name): "fakjai/" as a relative / root path or URL,
 *  any module file (fakjai/fakjai*), a URL ending in /fakjai/..., or the folder in a regex source (fakjai\/) */
function refsModule(src) {
  const s = String(src);
  return /(?:^|[^\w.\-/~])(?:\.\.?\/|\/)?fakjai\/(?=["'`)\s?#,;]|$|[\w-]+\.(?:html?|m?js|cjs|css|json|png|webp|svg)\b)/im.test(s) ||
    /fakjai\/fakjai[\w.-]*/i.test(s) || /https?:\/\/[^\s"'<>]*\/fakjai\/(?!CONCEPT)/i.test(s) || /fakjai\\\//i.test(s);
}

/** the text without comments that cannot load anything: block comments, whole-line // and # comments, HTML comments.
 *  A trailing "code; // note" is kept (stricter), and so is every string (a URL inside a string is still matched). */
function codeOnly(src, file) {
  let s = String(src);
  if (/\.(m?js|cjs|css|ts)$/.test(file)) s = s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^[ \t]*\/\/.*$/gm, "");
  if (/\.(html?|xml|md)$/.test(file)) s = s.replace(/<!--[\s\S]*?-->/g, " ");
  if (/\.(py|sh|ya?ml)$/.test(file)) s = s.replace(/^[ \t]*#.*$/gm, "");
  return s;
}

test("O2 negative controls: path references are caught, names alone are not", () => {
  // comments are not loads, but code around them still is
  assert.equal(refsModule(codeOnly("// the panel (fakjai/fakjai-ui.js)\n/* see fakjai/fakjai-ui.js */\nconst a = 1;", "x.js")), false);
  assert.equal(refsModule(codeOnly('/* a */ s.src = "fakjai/fakjai-config.js"; // load it', "x.js")), true);
  assert.equal(refsModule(codeOnly('<!-- fakjai/ --><script src="fakjai/fakjai-config.js"></script>', "x.html")), true);
  assert.equal(refsModule(codeOnly('const u = "https://example.org/fakjai/fakjai.html"; // x', "x.js")), true);
  const MUST = ['<script src="fakjai/fakjai-config.js?v=1"></script>', '<script src="./fakjai/fakjai-config.js"></script>',
    '<link rel="stylesheet" href="/fakjai/fakjai.css">', '<a href="fakjai/">x</a>', 'import("../fakjai/fakjai-chat.js")', "fetch('fakjai/x.json')",
    "<loc>https://example.org/lensiq/fakjai/fakjai.html</loc>", 'const PRECACHE = ["fakjai/"];', "const ALLOW = [/^fakjai\\/[^/]+$/];",
    "s.src = 'fakjai/' + name;"];
  for (const t of MUST) assert.equal(refsModule(t), true, "missed: " + t);
  const OK = ["ฝากใจ AI route", "const ROOM = 'fakjai';", "fakjai chat prompts", "see ~/Desktop/LENSIQ-review/fakjai/CONCEPT-TH.md", "fakjai-concept",
    "route /api/ai/fakjai", "names.fakjai = 'ฝากใจ'"];
  for (const t of OK) assert.equal(refsModule(t), false, "name only, not a path: " + t);
});

/** RE-LOCK 4: tools/build-site.mjs without its one allowlist line for fakjai/ and its one dev-only line (both must exist) */
const BUILD = "tools/build-site.mjs";
const ALLOW_LINE = /^ {2}\/\^fakjai\\\/\[\\w-\]\+\\\.\(html\|js\|css\)\$\/, \/\^art\\\/\(ux\|brand\)\\\/\[\\w-\]\+\\\.\(avif\|webp\|png\|jpg\)\$\/\n/m;
// relock7 (owner entry 170 item 3): the dev-only line now also names deep/ (the deep reading library, public test site only)
const DEV_LINE = /^export const isDevOnly = rel => \/\^\(dev-updates\|fakjai\|art\\\/ux\|art\\\/brand\|deep\)\\\/\/\.test\(rel\);\n/m;
function buildSiteRest(src) {
  assert.ok(ALLOW_LINE.test(src), BUILD + ": the fakjai/ allowlist line");
  assert.ok(DEV_LINE.test(src), BUILD + ": the dev-only line");
  return src.replace(ALLOW_LINE, "").replace(DEV_LINE, "");
}

test("O2 switch OFF: no existing page can request, render or store anything of the module", async () => {
  const files = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
  const ALLOWED = f => f.startsWith("fakjai/") || f.startsWith("docs/") || f.startsWith("evals-locks/") || f.startsWith("lock-records/") ||
    /^tests\/(unit|e2e)\/fakjai-[\w-]+\.(test\.js|e2e\.mjs)$/.test(f) || f === "tests/e2e/shard-weights.json";
  const TEXT = /\.(html|js|mjs|cjs|css|json|xml|txt|md|ya?ml|py|sh)$/;
  const hits = [], keys = [];
  for (const f of files) {
    if (ALLOWED(f) || !TEXT.test(f) || f.startsWith("vendor/")) continue;
    let s; try { s = read(f); } catch { continue; }
    if (f === BUILD) s = buildSiteRest(s);
    if (!f.startsWith("tests/") && refsModule(codeOnly(s, f))) hits.push(f);
    if (/\.(html|js|mjs)$/.test(f) && /["'`]fj-/.test(s)) keys.push(f);
  }
  assert.deepEqual(hits, [], "files outside the module that reference its path (an existing page could load it): " + hits.join(", "));
  // files that only NAME the room (other slots: AI route / prompts, brand names, image tool, their tests): no path reference
  const NAME_ONLY = ["backend/src/ai/chat-prompts.js", "backend/src/ai/chat-route.js", "backend/src/ai/chat.js", "backend/src/ai/features.js",
    "backend/src/index.js", "lensiq-ai-chat.js", "lensiq-ux-brand.js", "tools/ux-images.py"];
  for (const f of NAME_ONLY.filter(x => files.includes(x))) assert.equal(refsModule(codeOnly(read(f), f)), false, f + " references the fakjai/ path");
  // negative control on a real page (a temp string, not a file): index.html as it is passes, with the module's script it fails
  const idx = read("index.html");
  assert.equal(refsModule(codeOnly(idx, "index.html")), false);
  assert.equal(refsModule(codeOnly(idx.replace("</body>", '<script src="fakjai/fakjai-config.js?v=1"></script></body>'), "index.html")), true);
  // tests/ is skipped above (test fixtures may carry a fake page URL): it is never published, so it cannot reach a page
  const B0 = await import(pathToFileURL(join(ROOT, "tools", "build-site.mjs")).href);
  assert.ok(B0.forbiddenReason("tests/unit/x.test.js") && !B0.ALLOW.some(re => re.test("tests/unit/x.test.js")), "tests/ must stay unpublished");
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
  // RE-LOCK 4: published on the public test site only — every published module file is dev-only (never a customer bundle)
  for (const f of mods) if (B.ALLOW.some(re => re.test(f))) assert.equal(B.isDevOnly(f), true, "published but not dev-only: " + f);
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
  assert.deepEqual(srcs, ["fakjai-config.js?v=3"]);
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
  assert.equal(srcs[srcs.length - 1], "fakjai-ui.js?v=2");
  // one ?v per shared script: the same number the site's pages use
  const pages = execFileSync("git", ["ls-files", "*.html"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(f => f && !f.includes("/"));
  for (const s of srcs.slice(0, 3)) {
    const name = s.replace("../", "").split("?")[0], v = s.split("?")[1];
    for (const p of pages) for (const m of read(p).matchAll(new RegExp('src="' + name.replace(/\./g, "\\.") + '\\?(v=\\d+)"', "g"))) assert.equal(m[1], v, `${p}: ${name}`);
  }
});
