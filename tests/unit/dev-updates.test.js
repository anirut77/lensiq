"use strict";
// tests/unit/dev-updates.test.js — owner inbox entries 91 + 92 (2026-12-07): dev-only "updated" dots for the owner's testing.
// LOCKED (evals-locks/dev-updates-1207.sha256, field copy ~/LENSIQ-field/evals/dev-updates-1207/) BEFORE any product code.
// RE-LOCK 1 (2026-12-07, before any counted run): paths only, dev/ -> dev-updates/ and dev/updates.html -> dev-updates/index.html.
// A repo folder named dev/ makes tools/eval-guard.mjs repo read the older "dev/..." FIELD paths of other phases' locks
// (thai-sara-am, pc-f) as repo files and fail. No assertion loosened; C3 also asserts dev/x.js is not dev-only (stricter).
// Rules under test:
//   C1  customer mode adds ZERO bytes to the pages: no root page names anything under dev-updates/; only nav.js names dev-updates/badge.js
//   C2  nav.js devHook (the only customer-side code): tiny (<= 600 bytes), loads dev-updates/badge.js only when this device turned dev
//       mode on (?dev=1 once, stored as localStorage lq-dev = "1"), never with ?kiosk / ?booth, never in a customer bundle
//       (LENSIQ_RESEARCH_DEMO === false), never before the page is parsed, ?dev=0 turns it off; blocked storage = nothing
//   C3  build: dev-updates/ files are published on the public (owner test) site, never in a customer bundle; the manifest
//       dev-updates/updates.json is generated at build time (not committed: .gitignore), next to the site
//   M1  manifest tool (tools/dev-updates.mjs) on a fixture without git: one entry per page; own files = page HTML + the JS / CSS /
//       i18n it names that at most sharedMin-1 pages share + its stem files + the en sibling of each zh dictionary; a content
//       version (12 hex) that changes only when the page's own files change; hub cards -> children; deterministic
//   M2  with git history: the last non-merge commit that changed the page's own files, its date, its subject and a one-line
//       Thai "what changed" (the commit's "Updates-TH:" trailer, else a Thai lead + the subject); a shallow clone gives
//       history "shallow", no commit data and the SAME versions (works in a shallow CI checkout, no git at runtime)
//   M3  real repo: every root page has an entry; palm.html's own files; shared files excluded; hubs; JSON under 80 KB
//   B1  dev-updates/badge.js pure logic (status new / updated / seen, hub "hot" from its children), print hidden, kiosk regex,
//       one network call (the manifest), storage keys lq-dev / lq-dev-seen only, small
//   P1  dev-updates/index.html: noindex, CSP meta, standalone (no site scripts), TH / EN / ZH strings complete (EN / ZH no Thai),
//       the owner's words "ล้างทั้งหมด" and "ยังไม่ได้ทดสอบ", the per-device note; rows sorted new first
//   P2  the Pages build checks out full history (dates and subjects in the deployed manifest)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const THAI = /[\u0E00-\u0E7F]/;
const rootPages = () => fs.readdirSync(ROOT).filter(f => f.endsWith(".html")).sort();
const tool = () => import(path.join(ROOT, "tools", "dev-updates.mjs"));
const site = () => import(path.join(ROOT, "tools", "build-site.mjs"));

// ---------------------------------------------------------------- C1
test("C1 no root page names anything under dev-updates/ (customer pages load zero extra bytes: HTML and script lists unchanged)", () => {
  const bad = [];
  for (const p of rootPages()) {
    const html = read(p);
    for (const m of html.matchAll(/\s(?:src|href)\s*=\s*["']([^"']+)["']/gi)) if (/(^|\/)dev-updates\//.test(m[1])) bad.push(p + ": " + m[1]);
    if (/badge\.js|updates\.json|lq-dev/.test(html)) bad.push(p + ": names the dev loader / manifest / flag");
  }
  assert.deepEqual(bad, []);
});

test("C1 only nav.js names dev-updates/badge.js among the root scripts", () => {
  const hits = fs.readdirSync(ROOT).filter(f => f.endsWith(".js") && read(f).includes("dev-updates/badge.js"));
  assert.deepEqual(hits, ["nav.js"]);
});

// ---------------------------------------------------------------- C2
function hookSource() {
  const nav = read("nav.js");
  const m = /\n {2}function devHook\(\) \{\n[\s\S]*?\n {2}\}\n/.exec(nav);
  assert.ok(m, "nav.js has a top-level `function devHook() {` block (2-space indent)");
  return { src: m[0], nav };
}
/** runs nav.js devHook with fakes; returns what it did */
function runHook({ search = "", store = {}, blocked = false, ready = "complete", demo, fire = true } = {}) {
  const { src } = hookSource();
  const data = new Map(Object.entries(store)), writes = [], appended = [], listeners = {};
  const ls = {
    getItem(k) { if (blocked) throw new Error("SecurityError"); return data.has(k) ? data.get(k) : null; },
    setItem(k, v) { if (blocked) throw new Error("SecurityError"); writes.push(["set", k, String(v)]); data.set(k, String(v)); },
    removeItem(k) { if (blocked) throw new Error("SecurityError"); writes.push(["remove", k]); data.delete(k); }
  };
  const mk = tag => ({ tagName: tag.toUpperCase(), src: "", async: false, setAttribute(k, v) { this[k] = v; } });
  const head = { appendChild(e) { appended.push(e); return e; } };
  const doc = {
    readyState: ready, head, documentElement: head, createElement: mk,
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); }
  };
  const win = { LENSIQ_RESEARCH_DEMO: demo, addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); } };
  const loc = { search, pathname: "/lensiq/index.html", href: "https://x.example/lensiq/index.html" + search };
  // eslint-disable-next-line no-new-func
  new Function("window", "document", "location", "localStorage", src + "\ndevHook();")(win, doc, loc, ls);
  const before = appended.length;
  if (fire) for (const ev of ["DOMContentLoaded", "load"]) for (const fn of listeners[ev] || []) fn();
  return { appended, before, writes, data };
}

test("C2 devHook is tiny and called from nav.js", () => {
  const { src, nav } = hookSource();
  assert.ok(Buffer.byteLength(src, "utf8") <= 600, "devHook is " + Buffer.byteLength(src, "utf8") + " bytes (cap 600)");
  assert.ok((nav.match(/\bdevHook\(\);/g) || []).length >= 1, "devHook() is called");
  assert.equal((nav.match(/dev-updates\/badge\.js/g) || []).length, 1, "one place names dev-updates/badge.js");
});

test("C2 dev mode off (no flag): nothing is loaded and nothing is written", () => {
  for (const search of ["", "?lang=en", "?devx=1", "?dev=2", "?cpu&dev"]) {
    const r = runHook({ search });
    assert.equal(r.appended.length, 0, search);
    assert.deepEqual(r.writes, [], search);
  }
});

test("C2 ?dev=1 turns dev mode on for this device and loads dev-updates/badge.js once, async, after parsing", () => {
  for (const search of ["?dev=1", "?lang=zh&dev=1", "?dev=1#x"]) {
    const r = runHook({ search });
    assert.equal(r.data.get("lq-dev"), "1", search);
    assert.equal(r.appended.length, 1, search);
    assert.match(r.appended[0].src, /^dev-updates\/badge\.js(\?|$)/, search);
    assert.equal(r.appended[0].async, true, search);
  }
  const later = runHook({ store: { "lq-dev": "1" } });
  assert.equal(later.appended.length, 1, "the stored flag alone loads it on the next page");
  assert.deepEqual(later.writes, [], "no write when the flag is already on");
  const loading = runHook({ store: { "lq-dev": "1" }, ready: "loading" });
  assert.equal(loading.before, 0, "nothing before DOMContentLoaded while the page is parsing");
  assert.equal(loading.appended.length, 1, "loaded after DOMContentLoaded");
});

test("C2 never in kiosk / booth mode, never in a customer bundle, ?dev=0 turns it off, blocked storage is harmless", () => {
  for (const search of ["?kiosk", "?booth", "?booth=1", "?a=1&kiosk=1", "?dev=1&kiosk", "?booth&dev=1"]) {
    const r = runHook({ search, store: { "lq-dev": "1" } });
    assert.equal(r.appended.length, 0, search);
  }
  const cust = runHook({ store: { "lq-dev": "1" }, demo: false });
  assert.equal(cust.appended.length, 0, "customer bundle (LENSIQ_RESEARCH_DEMO === false)");
  const off = runHook({ search: "?dev=0", store: { "lq-dev": "1" } });
  assert.equal(off.appended.length, 0);
  assert.equal(off.data.has("lq-dev"), false, "?dev=0 removes the flag");
  assert.doesNotThrow(() => runHook({ blocked: true, search: "?dev=1" }));
  assert.equal(runHook({ blocked: true, search: "?dev=1" }).appended.length, 0);
});

// ---------------------------------------------------------------- C3
test("C3 dev-updates/ files are published on the public site, never in a customer bundle; the manifest is generated, not committed", async () => {
  const s = await site();
  for (const f of ["dev-updates/index.html", "dev-updates/updates.js", "dev-updates/updates.css", "dev-updates/badge.js", "dev-updates/updates.json"]) {
    assert.ok(s.ALLOW.some(re => re.test(f)), f + " is allowed");
    assert.equal(s.isDevOnly(f), true, f);
    assert.equal(s.forbiddenReason(f), null, f);
  }
  for (const f of ["nav.js", "index.html", "i18n/zh-common.js", "vendor/dev-updates/x.js", "dev/x.js"]) assert.equal(s.isDevOnly(f), false, f);
  assert.deepEqual(s.customerFiles(["a.html", "dev-updates/index.html", "dev-updates/badge.js", "nav.js", "dev-updates/updates.json"]), ["a.html", "nav.js"]);
  assert.equal(s.DEV_MANIFEST, "dev-updates/updates.json");
  assert.match(read(".gitignore"), /^\/dev-updates\/updates\.json$/m);
  for (const f of ["dev-updates/index.html", "dev-updates/updates.js", "dev-updates/updates.css", "dev-updates/badge.js"]) assert.ok(fs.existsSync(path.join(ROOT, f)), f);
});

// ---------------------------------------------------------------- M1 / M2 fixture
function fixture() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "lq-devupd-"));
  const w = (f, s) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), s); };
  w("a.html", '<link rel="stylesheet" href="a.css?v=2"><script src="nav.js?v=1"></script><script src="i18n/zh-a.js?v=1"></script>' +
    '<script src="a.js?v=3"></script><script src="vendor/lib.js"></script><script src="https://cdn.example/x.js"></script><h1>A</h1>');
  w("b.html", '<script src="nav.js?v=1"></script><script src="b.js"></script><h1>B</h1>');
  w("hub.html", '<script src="nav.js?v=1"></script><a class="pd-card" href="a.html">A</a><a class="cat-card" href="b.html?mode=x">B</a>' +
    '<a class="btn" href="b.html">not a card</a><a class="pd-card" href="missing.html">gone</a><a class="pd-card" href="hub.html">self</a>');
  w("a.css", "a{}"); w("a.js", "1"); w("a-extra.js", "2"); w("b.js", "3"); w("nav.js", "nav"); w("vendor/lib.js", "v");
  w("i18n/zh-a.js", "zh"); w("i18n/en-a.js", "en");
  return d;
}
const rm = d => fs.rmSync(d, { recursive: true, force: true });

test("M1 manifest on a fixture without git: own files, versions, hub children, deterministic", async () => {
  const T = await tool();
  const d = fixture();
  try {
    const m = T.buildManifest({ root: d, sharedMin: 3 });
    assert.equal(m.schema, 1);
    assert.equal(m.history, "none");
    assert.deepEqual(Object.keys(m.pages).sort(), ["a.html", "b.html", "hub.html"]);
    assert.deepEqual(m.pages["a.html"].files, ["a-extra.js", "a.css", "a.html", "a.js", "i18n/en-a.js", "i18n/zh-a.js"]);
    assert.deepEqual(m.pages["b.html"].files, ["b.html", "b.js"]);
    assert.deepEqual(m.pages["hub.html"].children, ["a.html", "b.html"]);
    assert.ok(!m.pages["a.html"].children || !m.pages["a.html"].children.length);
    for (const e of Object.values(m.pages)) {
      assert.match(e.v, /^[0-9a-f]{12}$/);
      for (const k of ["commit", "date", "subject", "th"]) assert.equal(e[k], null, k);
    }
    assert.deepEqual(T.buildManifest({ root: d, sharedMin: 3 }), m, "deterministic");
    const v0 = Object.fromEntries(Object.entries(m.pages).map(([p, e]) => [p, e.v]));
    fs.writeFileSync(path.join(d, "nav.js"), "nav changed");
    const m1 = T.buildManifest({ root: d, sharedMin: 3 });
    assert.deepEqual(Object.fromEntries(Object.entries(m1.pages).map(([p, e]) => [p, e.v])), v0, "a shared file changes no version");
    fs.writeFileSync(path.join(d, "a.js"), "changed");
    const m2 = T.buildManifest({ root: d, sharedMin: 3 });
    assert.notEqual(m2.pages["a.html"].v, v0["a.html"]);
    assert.equal(m2.pages["b.html"].v, v0["b.html"]);
    fs.writeFileSync(path.join(d, "i18n/en-a.js"), "en changed");
    assert.notEqual(T.buildManifest({ root: d, sharedMin: 3 }).pages["a.html"].v, m2.pages["a.html"].v, "the en dictionary counts");
  } finally { rm(d); }
});

const git = (cwd, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...a],
  { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

test("M2 with git history: last commit of the page's own files, date, subject, Thai line; a shallow clone has the same versions", async () => {
  const T = await tool();
  const d = fixture();
  const sh = fs.mkdtempSync(path.join(os.tmpdir(), "lq-devupd-sh-"));
  try {
    git(d, "init", "-q", "-b", "main");
    git(d, "add", "-A"); git(d, "commit", "-q", "-m", "first commit of the site");
    fs.writeFileSync(path.join(d, "a.js"), "fixed");
    git(d, "commit", "-q", "-am", "Palm: fix line colour\n\nUpdates-TH: แก้สีเส้นลายมือ");
    const sha2 = git(d, "rev-parse", "HEAD");
    fs.writeFileSync(path.join(d, "nav.js"), "nav 2");
    git(d, "commit", "-q", "-am", "nav: shared change");
    const m = T.buildManifest({ root: d, sharedMin: 3 });
    assert.equal(m.history, "full");
    const a = m.pages["a.html"], b = m.pages["b.html"];
    assert.ok(sha2.startsWith(a.commit) && a.commit.length >= 7, a.commit);
    assert.match(a.date, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/);
    assert.equal(a.subject, "Palm: fix line colour");
    assert.equal(a.th, "แก้สีเส้นลายมือ");
    assert.equal(b.subject, "first commit of the site", "the shared nav.js commit is not b's change");
    assert.match(b.th, THAI);
    assert.ok(b.th.includes("first commit of the site"), b.th);
    assert.ok(!/\n/.test(b.th));
    fs.rmSync(sh, { recursive: true, force: true });
    execFileSync("git", ["clone", "-q", "--depth", "1", "file://" + d, sh], { stdio: "ignore" });
    const s = T.buildManifest({ root: sh, sharedMin: 3 });
    assert.equal(s.history, "shallow");
    for (const [p, e] of Object.entries(s.pages)) {
      assert.equal(e.v, m.pages[p].v, p + " same version in a shallow checkout");
      assert.equal(e.commit, null);
      assert.equal(e.th, null);
    }
  } finally { rm(d); rm(sh); }
});

test("M2 thaiLine: trailer wins; otherwise a Thai lead + the subject, one line, at most 140 characters", async () => {
  const T = await tool();
  assert.equal(T.thaiLine("anything", "แก้ไขปุ่มกล้อง"), "แก้ไขปุ่มกล้อง");
  const l = T.thaiLine("Fix palm crash on iPhone", "");
  assert.match(l, THAI);
  assert.ok(l.includes("Fix palm crash on iPhone"));
  const long = T.thaiLine("x".repeat(400), "");
  assert.ok(long.length <= 140, String(long.length));
  assert.ok(!/[\r\n]/.test(T.thaiLine("a\nb", "")));
});

// ---------------------------------------------------------------- M3 real repo
test("M3 real repo: every page has an entry; palm.html own files; shared files excluded; hubs; small JSON", async () => {
  const T = await tool();
  const m = T.buildManifest({ root: ROOT, history: false });
  assert.deepEqual(Object.keys(m.pages).sort(), rootPages());
  const palm = m.pages["palm.html"].files;
  for (const f of ["palm.html", "palm.js", "palm.css", "palm-v2.js", "i18n/zh-fortune-palm.js", "i18n/en-fortune-palm.js", "i18n/zh-kb-palm.js", "i18n/en-kb-palm.js"]) {
    assert.ok(palm.includes(f), "palm.html owns " + f);
  }
  for (const f of ["nav.js", "styles.css", "lensiq-config.js", "lensiq-busy.js", "fortune-theme.css", "vendor/face-api.js"]) {
    assert.ok(!palm.includes(f), "palm.html does not own the shared " + f);
  }
  assert.ok(m.pages["exam-hall.html"].files.includes("exam-hall.js"));
  assert.ok(!m.pages["exam.html"].files.includes("exam-hall.js"), "the longest page stem wins");
  assert.ok(m.pages["index.html"].children.includes("cat-fortune.html"));
  assert.ok(m.pages["cat-fortune.html"].children.includes("palm.html"));
  assert.ok(Buffer.byteLength(JSON.stringify(m)) < 80 * 1024, "manifest " + Buffer.byteLength(JSON.stringify(m)) + " bytes");
});

// ---------------------------------------------------------------- B1 badge
test("B1 dev-updates/badge.js: status, hub hot, print hidden, kiosk, one network call, two storage keys, small", () => {
  const B = require(path.join(ROOT, "dev-updates", "badge.js"));
  const M = { schema: 1, pages: { "p.html": { v: "a" }, "q.html": { v: "b" }, "hub.html": { v: "h", children: ["p.html", "q.html"] } } };
  assert.equal(B.status(M.pages["p.html"], {}, "p.html"), "new");
  assert.equal(B.status(M.pages["p.html"], { "p.html": "old" }, "p.html"), "updated");
  assert.equal(B.status(M.pages["p.html"], { "p.html": "a" }, "p.html"), "seen");
  assert.equal(B.hot(M, { "hub.html": "h", "p.html": "a", "q.html": "b" }, "hub.html"), false);
  assert.equal(B.hot(M, { "hub.html": "h", "p.html": "a" }, "hub.html"), true, "a child not yet opened lights the hub card");
  assert.equal(B.hot(M, {}, "nope.html"), false);
  assert.ok(B.KIOSK.test("?kiosk") && B.KIOSK.test("?x=1&booth=1") && !B.KIOSK.test("?boothy"));
  assert.equal(B.FLAG, "lq-dev");
  assert.equal(B.SEEN, "lq-dev-seen");
  const src = read("dev-updates/badge.js");
  assert.match(src, /@media print/);
  assert.doesNotMatch(src, /sendBeacon|XMLHttpRequest|WebSocket|\beval\(|import\(/);
  assert.equal((src.match(/\bfetch\(/g) || []).length, 1);
  const keys = new Set([...src.matchAll(/(?:getItem|setItem|removeItem)\(\s*([^,)]+)/g)].map(x => x[1].trim()));
  for (const k of keys) assert.ok(["FLAG", "SEEN", '"lq-dev"', '"lq-dev-seen"', '"lq-lang"'].includes(k), "storage key " + k);
  assert.ok(Buffer.byteLength(src) <= 9 * 1024, "badge.js " + Buffer.byteLength(src) + " bytes");
});

// ---------------------------------------------------------------- P1 dev index
test("P1 dev-updates/index.html: noindex, CSP, standalone, TH/EN/ZH complete, owner's words, per-device note, new first", () => {
  const html = read("dev-updates/index.html");
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /http-equiv="Content-Security-Policy"/);
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(x => x[1].split("?")[0]).sort();
  assert.deepEqual(scripts, ["badge.js", "updates.js"]);
  assert.doesNotMatch(html, /nav\.js|lensiq-|data-i18n/);
  const I = require(path.join(ROOT, "dev-updates", "updates.js"));
  const keys = Object.keys(I.STR.th).sort();
  for (const l of ["en", "zh"]) {
    assert.deepEqual(Object.keys(I.STR[l]).sort(), keys, l + " has every key");
    for (const k of keys) assert.doesNotMatch(String(I.STR[l][k]), THAI, l + "." + k + " has Thai");
  }
  for (const l of ["th", "en", "zh"]) for (const k of keys) assert.ok(String(I.STR[l][k]).trim(), l + "." + k);
  const th = Object.values(I.STR.th).join("|");
  for (const w of ["ล้างทั้งหมด", "ยังไม่ได้ทดสอบ", "ใหม่", "อัปเดต", "เปิดแล้ว"]) assert.ok(th.includes(w), w);
  for (const l of ["th", "en", "zh"]) assert.ok(I.STR[l].perDevice, l + " per-device note");
  const M = { pages: {
    "a.html": { v: "1", date: "2026-12-01T00:00:00Z" }, "b.html": { v: "2", date: "2026-12-05T00:00:00Z" },
    "c.html": { v: "3", date: "2026-12-06T00:00:00Z" }, "d.html": { v: "4", date: null } } };
  const rows = I.rows(M, { "c.html": "3", "a.html": "0" });
  assert.deepEqual(rows.map(r => r.page), ["b.html", "a.html", "d.html", "c.html"], "not-yet-seen first (newest first), seen last");
  assert.deepEqual(rows.map(r => r.status), ["new", "updated", "new", "seen"]);
});

// ---------------------------------------------------------------- P2 deploy history
test("P2 the Pages build checks out full history so the deployed manifest has dates and subjects", () => {
  const y = read(".github/workflows/pages-lfs.yml");
  const co = y.slice(y.indexOf("uses: actions/checkout"), y.indexOf("uses: actions/checkout") + 600);
  assert.match(co, /fetch-depth: 0/);
});
