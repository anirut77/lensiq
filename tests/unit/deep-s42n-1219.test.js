"use strict";
// tests/unit/deep-s42n-1219.test.js — slot S42n, owner inbox entry 183 (2026-12-19, parked 157 option ก): the deep reading library on
// luckycolor.html and planner.html (pages with no FortuneAI reading) and a 3-item card for palm / face / numbers / taksa, through
// fortune-deep.js behind the OFF switch LENSIQ_FORTUNE_DEEP (default false; only the ?beta=1 block turns it on). In beta only, the
// config also loads fortune-ai.js on those two pages so fortune-deep's text filters (FortuneAI safety + hard limit) engage.
// FIXED TEST SET written and locked (~/LENSIQ-field/evals/deep-s42n-1219/, evals-locks/deep-s42n-1219.sha256) BEFORE the code.
//   N1 config: off by default on every page (no fortune-ai.js, no fortune-deep.js from the config); kiosk / booth and a customer
//      bundle never; ?beta=1 on luckycolor / planner: fortune-ai.js (the same ?v as the other reading pages) and then
//      fortune-deep.js?v=3, in that order, once; fortune-ai.js not added when FortuneAI is already there; no other page gets
//      fortune-ai.js from the config; fortune-deep.js?v=3 on exactly the 14 reading pages
//   N2 keysOf: luckycolor GOALS.<goal> (bare id as alt: support) + bare ids; planner pl.ev.<event> (bare event as alt) + bare reason
//      ids; palm / face / numbers / taksa {pick: 3} with every candidate strongest first; the other S42i systems still {one: true};
//      numbers AI-mode refusal unchanged; compat / pet and everything outside give nothing
//   N3 the pages' own data reach rows: every luckycolor goal x day (the facts luckycolor.js builds) has a row in its own area; every
//      planner event (21, with the occasion pack) and the reasons of lensiq-planner.js plan() reach rows
//   N4 page code: luckycolor.js / planner.js hand their facts to LQDeep.show only when LENSIQ_FORTUNE_DEEP === true (normal visitors:
//      nothing), set window.LQDeepPage, never innerHTML for it; the luckycolor host is the section around #recBox (not the live box)
//   N5 show(): exact rows (GOALS.support -> support, pl.ev.work exact, pl.ev.move -> move); a page set before the script ran is drawn
//      when it loads; only luckycolor / planner facts are taken by show(); without FortuneAI's filters nothing passes (no block)
//   N6 3-item card: up to 3 distinct items with a row, each with its own heading (the page's label), strongest first; never more
//      than 3; two keys that resolve to the same row count once; the other systems one item; numbers AI-mode no pair / sum
//   N7 languages: English / Chinese / other on luckycolor / planner: nothing drawn, nothing fetched
//   N8 crisis / calm / support (and the lq-crisis event) on luckycolor / planner and the 3-item systems: nothing drawn, nothing fetched
// RE-LOCK relock1 (2026-12-19, slot S42o deep-s42o-1219, OWNER-APPROVED: owner inbox entry 183, phase 2: compat and pet wired through
//   their pages' adapters; ~/LENSIQ-field/evals/deep-s42n-1219/relock1/): N1 fortune-deep.js?v=4 (was ?v=3) on the 16 reading pages
//   (+ compat / petread); fortune-ai.js from the config still exactly luckycolor / planner; N2 compat / pet: null -> exactly their own
//   keys {one: true}, the null list adds the near-miss compat-v2, compat / pet exactly their files (were null); N5 show() also takes
//   compat / pet facts (an id with no row draws no block), the null list swaps compat for the near-miss compat-v2. Equal or stricter.
// RE-LOCK relock2 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/deep-s42n-1219/relock2/): N1 fortune-deep.js?v=4 -> ?v=5 (same pages, same order).
// RE-LOCK relock3 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s42n-1219/relock3/): N1 fortune-deep.js?v=5 -> ?v=6 (same pages, same order).
//   Equal.
// RE-LOCK relock4 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, owner entry 195 (approved 2026-12-21): EN / ZH rows for astro / iching /
//   compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s42n-1219/relock4/): N1 fortune-deep.js?v=6 -> ?v=7 (same pages, same order).
//   Equal.
// RE-LOCK relock5 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s42n-1219/relock5/): N1 ?v only: fortune-deep.js?v=7 -> ?v=8 (same pages, same order). No other
//   assertion changed.
// RE-LOCK relock6 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s42n-1219/relock6/):
//   N1 fortune-deep.js?v=8 -> ?v=9 and the reading pages 16 -> 17 (fengshui.html); N2 fengshui leaves the unread-domain list (now exactly its own
//   keys, one item: asserted here); the other unread names unchanged.
// RE-LOCK relock7 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers (partial)
//   under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s42n-1219/relock7/): N1 ?v only: fortune-deep.js?v=9 -> ?v=10 (same 17
//   pages, same order). No other assert changed.
// RE-LOCK relock8 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s42n-1219/relock8/): N1
//   fortune-deep.js?v=10 -> ?v=11 (pin only); N7 luckycolor / planner hold team EN / ZH rows now: an EN / ZH page draws one block from the index and
//   its own language's files only (lang attribute checked); any other language still draws and fetches nothing. Nothing loosened.
// RE-LOCK relock9 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s42n-1219/relock9/): fortune-deep.js?v=11 ->
//   ?v=12 (pin only). Nothing loosened.
// RE-LOCK relock10 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s42n-1219/relock10/):
//   N2 the near-miss domain name "bazi" becomes "bazi-th" (same kind of assertion; bazi is read now through fortune-deep.js SYSTEM_OF / FILE_RE) and bazi
//   gives exactly its own key, one item (new assertion). Reason: the 154 Thai BaZi rows (system 19) are imported and read; nothing else changed, nothing
//   loosened. The change itself is locked in tests/unit/deep-bazi-th-1226.test.js.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const DP = require(path.join(ROOT, "fortune-deep.js"));
global.HSCore = require(path.join(ROOT, "horoscope.js"));
const PL = require(path.join(ROOT, "lensiq-planner.js"));
require(path.join(ROOT, "lensiq-planner-occ.js"));
const LL = require(path.join(ROOT, "lensiq-luckycolor.js"));
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const PAGES = ["tarot", "horoscope", "zodiac", "palm", "faceread", "astro", "iching", "dream", "numbers", "taksa", "lek7", "lifegraph", "luckycolor", "planner",
  "compat", "petread", "fengshui"]; // relock1 (S42o), relock6 (S54)
const INDEX = JSON.parse(read("deep/index.json"));
const deepFile = rel => JSON.parse(read("deep/" + rel.replace(/\?.*$/, "")));
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const yes = () => true;
const FA_V = (/fortune-ai\.js\?v=(\d+)/.exec(read("tarot.html")) || [])[1];

/* ---------------- lensiq-config.js in a sandbox (same stand-ins as tests/unit/deep-s42b-1217.test.js) ---------------- */
function storage(init = {}) {
  const m = { ...init };
  return { m, getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } };
}
function fakeDoc(existing = []) {
  const added = [];
  const el = tag => ({ tagName: String(tag).toUpperCase(), style: {}, setAttribute() {}, appendChild(c) { added.push(c); return c; } });
  return {
    readyState: "complete", added, currentScript: { src: "http://localhost/lensiq-config.js?v=99" },
    createElement: el, getElementById: () => null, addEventListener() {},
    querySelector: sel => {
      const hit = existing.find(s => ["lensiq-ux.js", "lensiq-beta.js", "fortune-paid.js", "fortune-deep.js"].some(f => sel.includes(f) && s.includes(f)));
      return hit ? { src: hit } : null;
    },
    querySelectorAll: () => [],
    documentElement: { classList: { contains: () => false, add() {}, remove() {} }, lang: "th", appendChild(c) { added.push(c); return c; } },
    head: { appendChild(c) { added.push(c); return c; } },
    body: { appendChild(c) { added.push(c); return c; }, insertBefore(c) { added.push(c); return c; } }
  };
}
function runConfig({ store = {}, search = "", page = "tarot.html", doc, src, fa } = {}) {
  const win = { addEventListener() {} }; if (fa) win.FortuneAI = {};
  const ctx = { window: win, localStorage: storage(store), document: doc, location: { pathname: "/lensiq/" + page, search, hostname: "anirut77.github.io" } };
  vm.runInNewContext(src || read("lensiq-config.js"), ctx);
  return win;
}
const scripts = doc => doc.added.filter(e => e.tagName === "SCRIPT").map(e => String(e.src).replace(/^.*\//, ""));
const ALL_PAGES = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));
const deepScripts = doc => scripts(doc).filter(s => /fortune-deep/.test(s));
const faScripts = doc => scripts(doc).filter(s => /fortune-ai/.test(s));

test("N1 config: off by default; never kiosk / booth / customer bundle; beta: fortune-ai.js then fortune-deep.js?v=12 on luckycolor / planner", async () => {
  assert.ok(FA_V, "tarot.html names fortune-ai.js?v=");
  for (const p of ALL_PAGES) {
    const doc = fakeDoc();
    runConfig({ doc, page: p });
    assert.deepEqual(faScripts(doc).concat(deepScripts(doc)), [], p + ": nothing for a normal visitor");
  }
  const { lockCustomerConfig } = await import(path.join(ROOT, "tools", "build-site.mjs"));
  const locked = lockCustomerConfig(read("lensiq-config.js"));
  for (const name of ["luckycolor", "planner"]) {
    for (const search of ["?kiosk&beta=1", "?booth=1&beta=1", "?beta=1&kiosk=1"]) {
      const doc = fakeDoc();
      runConfig({ doc, page: name + ".html", search });
      assert.deepEqual(faScripts(doc).concat(deepScripts(doc)), [], name + search);
    }
    for (const opt of [{ search: "?beta=1" }, { store: { "lq-beta": "1" } }]) {
      const doc = fakeDoc();
      runConfig({ ...opt, doc, page: name + ".html", src: locked });
      assert.deepEqual(faScripts(doc).concat(deepScripts(doc)), [], "customer bundle " + name);
    }
    const doc = fakeDoc(), all = (runConfig({ doc, page: name + ".html", search: "?beta=1" }), scripts(doc));
    const a = all.indexOf("fortune-ai.js?v=" + FA_V), b = all.indexOf("fortune-deep.js?v=12");
    assert.ok(a >= 0 && b > a, name + ": fortune-ai.js?v=" + FA_V + " then fortune-deep.js?v=12: " + all.join(","));
    assert.equal(all.filter(s => /fortune-(ai|deep)/.test(s)).length, 2, name + ": once each");
    const had = fakeDoc();
    runConfig({ doc: had, page: name + ".html", search: "?beta=1", fa: true });
    assert.deepEqual(faScripts(had), [], name + ": FortuneAI already there: not loaded again");
  }
  const deepOn = [];
  for (const p of ALL_PAGES) {
    const doc = fakeDoc();
    runConfig({ doc, page: p, search: "?beta=1" });
    const name = p.replace(/\.html$/, "");
    if (!["luckycolor", "planner"].includes(name)) assert.deepEqual(faScripts(doc), [], p + ": no fortune-ai.js from the config");
    const s = deepScripts(doc);
    if (s.length) { deepOn.push(name); assert.deepEqual(s, ["fortune-deep.js?v=12"], p); }
  }
  assert.deepEqual(deepOn.sort(), PAGES.slice().sort(), "fortune-deep.js?v=12 on exactly the 17 reading pages (relock1, relock6)");
  for (const f of ALL_PAGES.concat(["nav.js", "sw.js"])) assert.doesNotMatch(read(f), /fortune-deep|["'`(/]deep\/|deep\/(index|manifest)\.json/, f);
  for (const f of ["luckycolor.html", "planner.html"]) assert.doesNotMatch(read(f), /fortune-ai\.js/, f + ": the page itself never names fortune-ai.js");
});

/* ---------------- keysOf ---------------- */
const it = (id, strength, label) => ({ id, strength, label: label || "ชื่อ " + id });
const kk = (item, name, alt) => Object.assign({ item, orient: "na", name }, alt ? { alt } : {});
const keys = (domain, items, extra = {}) => DP.keysOf(Object.assign({ domain, topic: "work", items }, extra));
test("N2 keysOf: luckycolor / planner with the bare id as alt; palm / face / numbers / taksa pick 3; the others one", () => {
  assert.equal(DP.SYSTEM_OF.luckycolor, "luckycolor"); assert.equal(DP.SYSTEM_OF.planner, "planner");
  assert.deepEqual(keys("luckycolor", [it("GOALS.support", 1), it("montri", 0.9), it("sun", 0.8), it("red", 0.7)]),
    { system: "luckycolor", one: true, keys: [kk("GOALS.support", "ชื่อ GOALS.support", "support"), kk("montri", "ชื่อ montri"), kk("sun", "ชื่อ sun"), kk("red", "ชื่อ red")] });
  assert.deepEqual(keys("planner", [it("pl.ev.work", 1), it("pl.ev.move", 0.95), it("wd.move.1", 0.9), it("bh.sri", 0.8)]),
    { system: "planner", one: true, keys: [kk("pl.ev.work", "ชื่อ pl.ev.work", "work"), kk("pl.ev.move", "ชื่อ pl.ev.move", "move"), kk("wd.move.1", "ชื่อ wd.move.1"), kk("bh.sri", "ชื่อ bh.sri")] });
  for (const d of ["palm", "face", "taksa"]) {
    assert.deepEqual(keys(d, [it("a.b", 0.5), it("c.d", 0.9), it("e.f", 0.7), it("g.h", 0.6)]),
      { system: d, pick: 3, keys: [kk("c.d", "ชื่อ c.d"), kk("e.f", "ชื่อ e.f"), kk("g.h", "ชื่อ g.h"), kk("a.b", "ชื่อ a.b")] }, d);
  }
  assert.deepEqual(keys("numbers", [it("pair.24", 0.9), it("sum.42", 0.8), it("pattern.run", 0.5), it("pair.7", 0.95)]),
    { system: "numbers", pick: 3, keys: [kk("pair.24", "ชื่อ pair.24"), kk("sum.42", "ชื่อ sum.42"), kk("pattern.run", "ชื่อ pattern.run")] });
  assert.equal(keys("numbers", [it("pair.1", 0.9), it("sum", 0.7)]), null, "numbers AI-mode: nothing");
  assert.deepEqual(keys("numbers", [it("pair.1", 0.9), it("sum", 0.7), it("kala", 0.4)]), { system: "numbers", pick: 3, keys: [kk("kala", "ชื่อ kala")] });
  for (const d of ["astro", "iching", "dream", "lek7", "lifegraph"]) assert.equal(keys(d, [it("x.y", 0.9)]).one, true, d + ": one item");
  for (const d of ["astro", "iching", "dream", "lek7", "lifegraph", "luckycolor", "planner"]) assert.equal(keys(d, [it("x.y", 0.9)]).pick, undefined, d);
  assert.deepEqual(keys("zodiac", [it("animal.3", 0.8)]), { system: "zodiac", keys: [kk("animal.3", "ชื่อ animal.3")] }, "S42b shape unchanged");
  // relock10 (lane C): bazi is read now: exactly its own keys, one item
  assert.deepEqual(keys("bazi", [it("dm.0", 1)]), { system: "bazi", one: true, keys: [kk("dm.0", "ชื่อ dm.0")] });
  // relock6 (S54, owner entry 198): fengshui is read now: exactly its own keys, one item
  assert.deepEqual(keys("fengshui", [it("year.center.5", 1)]), { system: "fengshui", one: true, keys: [kk("year.center.5", "ชื่อ year.center.5")] });
  for (const d of ["compat-v2", "petread", "bazi-th", "siamsee", "faceread", "lucky", "plan", "__proto__"]) { // relock1, relock6
    assert.equal(keys(d, [it("GOALS.work", 1), it("pl.ev.work", 1), it("move", 1), it("red", 1)]), null, d);
  }
  // relock1 (S42o): compat / pet are read now: exactly their own keys
  for (const d of ["compat", "pet"]) assert.deepEqual(keys(d, [it("GOALS.work", 1), it("pl.ev.work", 0.9), it("move", 0.8), it("red", 0.7)]),
    { system: d, one: true, keys: ["GOALS.work", "pl.ev.work", "move", "red"].map(x => kk(x, "ชื่อ " + x)) }, d);
  for (const d of ["luckycolor", "planner"]) for (const extra of [{ variant: "pair" }, { periodKB: {} }, { periodLead: [] }]) assert.equal(keys(d, [it("move", 1)], extra), null, d);
  for (const a of AREAS) {
    for (const s of ["luckycolor", "planner"]) assert.equal(DP.fileOf(INDEX, s, "th", a), INDEX.files[s].th[a] || null, s + " " + a);
    for (const s of ["compat", "pet"]) assert.equal(DP.fileOf(INDEX, s, "th", a), INDEX.files[s].th[a], s + " " + a + ": read in phase 2 (relock1)");
  }
});

/* ---------------- the pages' own data reach rows ---------------- */
const cache = {}, file = (s, a) => { const f = DP.fileOf(INDEX, s, "th", a); return f ? (cache[f] = cache[f] || deepFile(f)) : null; };
// the facts luckycolor.js builds in deep() (labels left out: they do not change keys)
const luckyFacts = (goal, d) => {
  const r = LL.recommend(d, goal);
  const items = [{ id: "GOALS." + goal }, { id: r.primary.bhumi }, { id: r.secondary.bhumi }, { id: LL.PLANETS[d].key }].concat(r.primary.families.map(k => ({ id: k })))
    .map((x, i) => Object.assign(x, { strength: 1 - i * 0.05 }));
  return { domain: "luckycolor", topic: goal === "support" ? "overall" : goal, items };
};
test("N3 the pages' own data reach rows: luckycolor every goal x day in its own area; planner every event and plan() reasons", () => {
  assert.deepEqual(Object.keys(LL.GOALS), ["work", "money", "love", "support"]);
  for (const goal of Object.keys(LL.GOALS)) for (let d = 0; d < 7; d++) {
    const f = luckyFacts(goal, d), K = DP.keysOf(f), area = goal === "support" ? "overview" : goal;
    const rows = DP.rowsFor(file("luckycolor", area), K.keys, yes, true);
    assert.equal(rows.length, 1, goal + " day " + d);
    assert.equal(rows[0].item, goal === "support" ? "support" : "GOALS." + goal, goal + " day " + d + ": the goal's own row first");
  }
  assert.equal(PL.EVENTS.length, 21, "the occasion pack is in");
  for (const ev of PL.EVENTS) {
    const K = DP.keysOf({ domain: "planner", topic: "overall", items: [{ id: "pl.ev." + ev, strength: 1 }] });
    const hit = AREAS.filter(a => file("planner", a) && DP.rowsFor(file("planner", a), K.keys, yes, true).length);
    assert.ok(hit.length >= 1, ev + ": a row in some area");
    const r0 = DP.rowsFor(file("planner", hit[0]), K.keys, yes, true)[0];
    assert.equal(r0.item, ev === "work" ? "pl.ev.work" : ev, ev + ": the event's own row (pl.ev.work exact, the others bare)");
  }
  let reasons = 0;
  for (const ev of ["move", "shop", "work"]) {
    const res = PL.plan({ event: ev, from: { y: 2027, m: 1, d: 1 }, to: { y: 2027, m: 3, d: 31 }, owners: [{ planet: 1, animal: 3 }] });
    for (const x of res) for (const r of x.reasons) {
      reasons++;
      assert.ok(AREAS.some(a => file("planner", a) && own(file("planner", a).items, r.id)), ev + " reason " + r.id + ": a row in some area");
    }
  }
  assert.ok(reasons > 20, "plan() gave reasons: " + reasons);
});

test("N4 page code: luckycolor.js / planner.js hand over their facts only with the switch exactly true", () => {
  for (const f of ["luckycolor.js", "planner.js"]) {
    const src = read(f), i = src.indexOf("function deep(");
    assert.ok(i > 0, f + ": deep()");
    const body = src.slice(i, src.indexOf("\n  }\n", i));
    assert.match(body, /if \(window\.LENSIQ_FORTUNE_DEEP !== true \|\| !host\) return;/, f + ": switch guard first");
    assert.match(body, /window\.LQDeepPage = \{ host(: host)?, facts(: facts)? \};/, f);
    assert.match(body, /if \(window\.LQDeep && window\.LQDeep\.show\) window\.LQDeep\.show\(host, facts\);/, f);
    assert.doesNotMatch(body, /innerHTML|fetch|localStorage|sendBeacon/, f + ": no markup, network or storage");
    assert.match(body, f === "luckycolor.js" ? /domain: "luckycolor"/ : /domain: "planner"/, f);
  }
  assert.match(read("luckycolor.js"), /\n {4}deep\(box\.parentElement, d, r\);\n {2}\}/, "luckycolor: after renderRec, the section around the live #recBox");
  assert.match(read("planner.js"), /var host = \$\("#plResult"\);/, "planner: the result section");
  assert.match(read("planner.js"), /\n {4}renderPicked\(\);\n {4}deep\(\);\n {2}\}/, "planner: after renderResult");
});

/* ---------------- on the page (stand-in DOM, as in tests/unit/deep-s42b-1217.test.js) ---------------- */
const SRC = read("fortune-deep.js");
function makeDom() {
  const made = [];
  class El {
    constructor(tag) {
      this.tagName = String(tag).toUpperCase(); this.nodeType = 1; this.children = []; this.attrs = {}; this._t = ""; this.className = "";
      this.parentElement = null; this.on = {}; this.open = false; made.push(this);
    }
    set innerHTML(v) { throw new Error("innerHTML used"); }
    get innerHTML() { throw new Error("innerHTML read"); }
    set outerHTML(v) { throw new Error("outerHTML used"); }
    insertAdjacentHTML() { throw new Error("insertAdjacentHTML used"); }
    set textContent(v) { for (const c of this.children) c.parentElement = null; this.children = []; this._t = String(v); }
    get textContent() { return this._t + this.children.map(c => c.textContent).join(""); }
    appendChild(c) { if (c.parentElement) c.remove(); c.parentElement = this; this.children.push(c); return c; }
    insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentElement) c.remove(); c.parentElement = this; this.children.splice(this.children.indexOf(ref), 0, c); return c; }
    remove() { const p = this.parentElement; if (p) { p.children = p.children.filter(x => x !== this); this.parentElement = null; } }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    hasAttribute(k) { return k in this.attrs; }
    addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
    fire(t) { for (const f of this.on[t] || []) f({ type: t, target: this }); }
    get isConnected() { let e = this; while (e.parentElement) e = e.parentElement; return e === docEl; }
    matches(sel) { return sel.split(",").map(s => s.trim()).some(s => (s[0] === "." ? (" " + this.className + " ").includes(" " + s.slice(1) + " ") : this.tagName === s.toUpperCase())); }
    querySelectorAll(sel) { const out = []; const walk = e => { for (const c of e.children) { if (c.matches(sel)) out.push(c); walk(c); } }; walk(this); return out; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }
  const docEl = new El("html"), head = docEl.appendChild(new El("head")), body = docEl.appendChild(new El("body"));
  const doc = { documentElement: docEl, head, body, readyState: "complete", currentScript: { src: "https://site.example/lq/fortune-deep.js?v=1" },
    createElement: t => new El(t), getElementById: id => docEl.querySelectorAll("style").find(e => e.id === id) || null,
    querySelectorAll: s => docEl.querySelectorAll(s), addEventListener() {} };
  docEl.attrs.lang = "th";
  return { doc, made, El };
}
const flush = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };
function page(o = {}) {
  const on = "on" in o ? o.on : true; // an explicit undefined stays undefined (switch absent)
  const { beta = true, allow = () => true, files = null, lang = "th", filter = yes, noFilter = false, pre = null } = o;
  const { doc, made } = makeDom();
  doc.documentElement.lang = lang; // the page's language (luckycolor / planner hand over facts without a result language)
  const requests = [], hooks = [], listeners = {};
  const fetch = (url, opts) => {
    requests.push({ url: String(url), opts });
    const u = new URL(url);
    const rel = u.pathname.replace(/^\/lq\/deep\//, "");
    let body = null;
    if (u.origin === "https://site.example" && u.pathname.startsWith("/lq/deep/")) {
      if (files && Object.prototype.hasOwnProperty.call(files, rel)) body = files[rel];
      else if (fs.existsSync(path.join(ROOT, "deep", rel))) body = read("deep/" + rel);
    }
    return Promise.resolve(body === null ? { ok: false, status: 404, json: () => Promise.reject(new Error("404")) } : { ok: true, json: () => Promise.resolve(JSON.parse(body)) });
  };
  const FA = {
    interpret: facts => Promise.resolve({ lang, sections: [{ id: "overview", paragraphs: ["x"] }], domain: facts.domain }),
    registerHooks: h => { hooks.push(h); return () => {}; },
    safety: { isSafe: t => filter(t) }, straight: { hardLimit: t => !filter(t) }, crisis: { allow: () => allow() }
  };
  if (noFilter) { delete FA.safety; delete FA.straight; }
  const win = { document: doc, location: { href: "https://site.example/lq/tarot.html", origin: "https://site.example", pathname: "/lq/tarot.html" },
    fetch, FortuneAI: FA, LENSIQ_FORTUNE_DEEP: on, LENSIQ_BETA: beta, addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); } };
  const ctx = { window: win, URL, Promise, WeakMap, setInterval, clearInterval, setTimeout, clearTimeout, console };
  const early = pre ? pre(doc) : null;
  if (early) win.LQDeepPage = early;
  vm.runInNewContext(SRC, ctx);
  const container = doc.body.appendChild(doc.createElement("div"));
  container.appendChild(doc.createElement("p")).textContent = "the page's own reading";
  const reading = async facts => { const res = await win.FortuneAI.interpret(facts); for (const h of hooks) h.decorate(container, res, res, {}); await flush(); return res; };
  const show = async (facts, host = container) => { win.LQDeep.show(host, facts); await flush(); };
  return { win, doc, made, requests, hooks, container, reading, listeners, FA, show, early };
}
const deepBlock = c => c.querySelectorAll(".lq-deep");
const paths = p => p.requests.map(r => new URL(r.url).pathname.replace(/^\/lq\/deep\//, ""));
const whyOf = (s, a, id) => deepFile(DP.fileOf(INDEX, s, "th", a)).items[id].na.why.trim();

test("N5 show(): exact rows for luckycolor / planner; a page set before load is drawn; only their facts; no filters = nothing", async () => {
  const lucky = page();
  await lucky.show({ domain: "luckycolor", topic: "overall", items: [{ id: "GOALS.support", strength: 1 }, { id: "montri", strength: 0.9 }] });
  let sec = deepBlock(lucky.container);
  assert.equal(sec.length, 1); assert.equal(sec[0].getAttribute("data-system"), "luckycolor");
  let items = sec[0].querySelectorAll(".lq-deep-area")[0].querySelectorAll(".lq-deep-item");
  assert.equal(items.length, 1, "one item");
  assert.ok(items[0].textContent.includes(whyOf("luckycolor", "overview", "support")), "GOALS.support -> the bare support row");
  assert.deepEqual(paths(lucky), ["index.json", "luckycolor/th/overview.json"]);
  for (const [ev, id, area] of [["work", "pl.ev.work", null], ["move", "move", null]]) {
    const a = area || AREAS.find(x => file("planner", x) && own(file("planner", x).items, id));
    const p = page();
    await p.show({ domain: "planner", topic: a === "overview" ? "overall" : a, items: [{ id: "pl.ev." + ev, strength: 1 }, { id: "waxing", strength: 0.9 }] });
    sec = deepBlock(p.container);
    assert.equal(sec.length, 1, ev);
    items = sec[0].querySelectorAll(".lq-deep-area")[0].querySelectorAll(".lq-deep-item");
    assert.equal(items.length, 1, ev + ": one item");
    assert.ok(items[0].textContent.includes(whyOf("planner", a, id)), "pl.ev." + ev + " -> " + id);
  }
  const early = page({ pre: doc => { const h = doc.body.appendChild(doc.createElement("section")); return { host: h, facts: luckyFacts("work", 1) }; } });
  await flush();
  assert.equal(deepBlock(early.early.host).length, 1, "the facts set before fortune-deep.js ran are drawn when it loads");
  const other = page();
  for (const d of ["palm", "tarot", "zodiac", "compat-v2", "numbers"]) await other.show({ domain: d, topic: "work", items: [{ id: "life.long", strength: 1 }, { id: "animal.1", strength: 1 }] });
  assert.equal(deepBlock(other.container).length, 0, "show() takes only luckycolor / planner facts");
  assert.equal(other.requests.length, 0);
  const cp = page(); // relock1 (S42o): show() takes compat facts too; ids with no compat row draw no block
  await cp.show({ domain: "compat", topic: "work", items: [{ id: "life.long", strength: 1 }, { id: "animal.1", strength: 1 }] });
  assert.equal(deepBlock(cp.container).length, 0, "compat: no row for these ids, no block");
  const nof = page({ noFilter: true });
  await nof.show(luckyFacts("money", 2));
  assert.equal(deepBlock(nof.container).length, 0, "no FortuneAI filters: nothing passes, no block");
  const refuse = page({ filter: t => !t.includes(whyOf("luckycolor", "money", "GOALS.money").slice(0, 12)) });
  await refuse.show(luckyFacts("money", 2));
  const txt = deepBlock(refuse.container).map(e => e.textContent).join("");
  assert.ok(!txt.includes(whyOf("luckycolor", "money", "GOALS.money")), "a refused string is never shown");
  const off = page({ on: false });
  assert.equal(off.win.LQDeep.show, undefined, "switch off: no show()");
});

test("N6 3-item card: up to 3 distinct items with a row, each headed by the page's label, strongest first; the others one item", async () => {
  for (const s of ["palm", "face", "numbers", "taksa"]) {
    const F = file(s, "work"), ids = Object.keys(F.items).filter(id => s !== "numbers" || /^(pair\.\d\d|sum\.\d+|pattern\.[a-z]+|kala)$/.test(id)).slice(0, 5);
    assert.ok(ids.length >= 4, s + ": test data");
    const p = page();
    await p.reading({ domain: s, topic: "work", items: ["zz.none"].concat(ids).map((id, i) => ({ id, strength: 0.99 - i * 0.1, label: "ป้าย " + id })) });
    const area = deepBlock(p.container)[0].querySelectorAll(".lq-deep-area")[0], items = area.querySelectorAll(".lq-deep-item");
    assert.equal(items.length, 3, s + ": exactly 3");
    assert.deepEqual(items.map(x => x.querySelectorAll(".lq-deep-name")[0].textContent), ids.slice(0, 3).map(id => "ป้าย " + id), s + ": headings, strongest first");
    ids.slice(0, 3).forEach((id, i) => assert.ok(items[i].textContent.includes(F.items[id].na.why.trim()), s + " " + id));
    const two = page();
    await two.reading({ domain: s, topic: "work", items: [{ id: ids[0], strength: 0.9, label: "ป้าย" }] });
    assert.equal(deepBlock(two.container)[0].querySelectorAll(".lq-deep-area")[0].querySelectorAll(".lq-deep-item").length, 1, s + ": one candidate, one item");
  }
  const F = file("planner", "overview"), bare = Object.keys(F.items).find(id => /^[a-z]+$/.test(id));
  assert.deepEqual(DP.rowsFor(F, [kk("pl.ev." + bare, "", bare), kk(bare, "")], yes, 3).map(r => r.item), [bare], "two keys, one row: counted once");
  for (const s of ["astro", "iching", "lek7", "lifegraph"]) {
    const Fx = file(s, "work"), ids = Object.keys(Fx.items).slice(0, 3);
    const p = page();
    await p.reading({ domain: s, topic: "work", items: ids.map((id, i) => ({ id: s === "iching" && /^\d+$/.test(id) ? "hex." + id : id, strength: 0.9 - i * 0.1 })) });
    assert.equal(deepBlock(p.container)[0].querySelectorAll(".lq-deep-area")[0].querySelectorAll(".lq-deep-item").length, 1, s + ": one item");
  }
  const ai = page();
  await ai.reading({ domain: "numbers", topic: "money", items: [{ id: "pair.1", strength: 0.9 }, { id: "pair.2", strength: 0.8 }, { id: "sum", strength: 0.7 }] });
  assert.equal(deepBlock(ai.container).length, 0, "numbers AI-mode: nothing"); assert.equal(ai.requests.length, 0);
});

test("N7 languages on luckycolor / planner: English / Chinese draw their own language's rows (relock8, S57); any other language draws and fetches nothing", async () => {
  for (const lang of ["en", "zh", "ja"]) for (const f of [luckyFacts("work", 3), { domain: "planner", topic: "overall", items: [{ id: "pl.ev.move", strength: 1 }] }]) {
    const p = page({ lang });
    p.doc.documentElement.attrs.lang = lang;
    await p.show(f);
    if (lang === "ja") { assert.equal(deepBlock(p.container).length, 0, lang + " " + f.domain); assert.equal(p.requests.length, 0, lang + " " + f.domain + ": no request"); continue; }
    // relock8 (S57): the team EN / ZH rows: drawn, from the index and this language's own files only, marked with its language
    const got = p.requests.map(r => new URL(r.url).pathname.replace(/^\/lq\/deep\//, ""));
    assert.equal(deepBlock(p.container).length, 1, lang + " " + f.domain + ": drawn");
    assert.equal(got[0], "index.json", lang + " " + f.domain);
    assert.ok(got.length >= 2 && got.slice(1).every(x => x.startsWith(f.domain + "/" + lang + "/")), lang + " " + f.domain + ": own files only: " + got.join());
    assert.equal(deepBlock(p.container)[0].getAttribute("lang"), lang === "zh" ? "zh-Hans" : "en", lang + " " + f.domain);
  }
});

test("N8 crisis / calm / support: nothing drawn, nothing fetched; lq-crisis removes the block (luckycolor, planner, the 3-item systems)", async () => {
  const cases = [["show", luckyFacts("love", 5)], ["show", { domain: "planner", topic: "overall", items: [{ id: "pl.ev.shop", strength: 1 }] }]];
  for (const s of ["palm", "face", "numbers", "taksa"]) {
    const id = Object.keys(file(s, "work").items).find(x => s !== "numbers" || /^pair\.\d\d$/.test(x));
    cases.push(["reading", { domain: s, topic: "work", items: [{ id, strength: 0.9 }] }]);
  }
  for (const [how, f] of cases) {
    const run = (p, x = f) => (how === "show" ? p.show(x) : p.reading(x));
    const cr = page({ allow: () => false });
    await run(cr);
    assert.equal(deepBlock(cr.container).length, 0, f.domain + ": crisis"); assert.equal(cr.requests.length, 0, f.domain + ": crisis, no request");
    for (const attr of ["data-lq-calm", "data-lq-crisis"]) {
      const h = page();
      h.doc.documentElement.setAttribute(attr, "1");
      await run(h);
      assert.equal(deepBlock(h.container).length, 0, f.domain + " " + attr); assert.equal(h.requests.length, 0, f.domain + " " + attr + ": no request");
    }
    if (how === "reading") for (const shape of [{ crisis: true }, { source: "support" }]) {
      const sp = page(), res = await sp.win.FortuneAI.interpret(f);
      Object.assign(res, shape);
      for (const hk of sp.hooks) hk.decorate(sp.container, res, res, {});
      await flush();
      assert.equal(deepBlock(sp.container).length, 0, f.domain + " " + JSON.stringify(shape)); assert.equal(sp.requests.length, 0);
    }
    const later = page();
    await run(later);
    assert.equal(deepBlock(later.container).length, 1, f.domain + ": drawn");
    for (const g of later.listeners["lq-crisis"] || []) g();
    assert.equal(deepBlock(later.container).length, 0, f.domain + ": lq-crisis removes the block");
  }
});
