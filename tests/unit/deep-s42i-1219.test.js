"use strict";
// tests/unit/deep-s42i-1219.test.js — slot S42i, owner inbox entries 176 / 181 ("wire the systems with the S42b pattern"): the deep
// reading library on nine more reading pages through fortune-deep.js behind the OFF switch LENSIQ_FORTUNE_DEEP (default false;
// only the ?beta=1 block turns it on and loads the script). Phase 1: palm, face, astro, iching, dream, numbers, taksa, lek7,
// lifegraph. Not here: compat, pet (phase 2), luckycolor, planner (no FortuneAI on those pages: parked for the owner).
// FIXED TEST SET written and locked (~/LENSIQ-field/evals/deep-s42i-1219/, evals-locks/deep-s42i-1219.sha256) BEFORE the code.
// The pages' own buildFacts (same corpus as tests/unit/fortune-en.test.js); the real deep/ files; a stand-in DOM and fetch; no network.
//   I1 off by default on every page (no script); kiosk / booth loads and a customer bundle never load it, even with ?beta=1
//   I2 ?beta=1: fortune-deep.js?v=2 once, after the paid layer, on exactly the 12 reading pages; on no other page; no page, nav.js
//      or sw.js names fortune-deep.js or deep/ (nothing precached, nothing for normal visitors)
//   I3 SYSTEM_OF / FILE_RE: exactly the 12 domains -> systems; fileOf finds the Thai files of the 12 systems and nothing for
//      compat / pet / luckycolor / planner (indexed, not read) or any other system
//   I4 keysOf per system: identity ids (palm, face, astro, taksa, lek7, lifegraph); iching hex.N -> N; dream exact id first, then
//      the bare symbol id, theme.<t> -> TOPICS.<t>; numbers only pair.<2 digits> / sum.<n> / pattern.* / kala, and with AI consent
//      (the facts carry a bare "sum" and positional pair ids) only pattern.* / kala: pair.1 ... and bare sum never draw; the nine
//      systems keep every candidate strongest first and draw the first one with a row (one item); period layer / pair / other
//      domains (compat, pet, luckycolor, planner, bazi, fengshui, siamsee, faceread) give nothing
//   I5 the 12 pages' own buildFacts reach rows: every sampled reading gives keys and at least one area with a row; the reading's own
//      topic area has a row for at least 75 % of the readings of each system
//   I6 on the page (stand-in DOM): one block with one item for a nine-system reading; dream sym.money uses its own row, sym.snake the
//      bare one; numbers with AI consent draws no pair or sum row
//   I7 languages: deep/ holds Thai rows only; an English, Chinese or unknown-language reading draws nothing and fetches nothing
//      (not even the index); langOf: th / en / zh, anything else null
//   I8 crisis / calm / support unchanged: nothing drawn and nothing fetched; the lq-crisis event removes a drawn block
// RE-LOCK relock1 (2026-12-19, slot S42n deep-s42n-1219, OWNER-APPROVED: owner inbox entry 183 (parked 157 option ก: fortune-ai.js in beta on
//   luckycolor / planner, both wired; 3 items per card for palm / face / numbers / taksa); ~/LENSIQ-field/evals/deep-s42i-1219/relock1/): I2 / I1 the 14 reading pages (+ luckycolor / planner),
//   fortune-deep.js?v=3, there after fortune-ai.js (no paid layer); I3 SYSTEM_OF + luckycolor / planner (exactly their files), compat / pet
//   still nothing; I4 palm / face / numbers / taksa {pick: 3} (were {one: true}), luckycolor / planner: null -> exact keys, the null list keeps
//   compat / pet + near-miss lucky / plan; I5 + up to 3 distinct rows for the pick systems (stricter); I6 the pick systems show both rows
//   in order (were one), the others one. Equal or stricter.
// RE-LOCK relock2 (2026-12-19, slot S42o deep-s42o-1219, OWNER-APPROVED: owner inbox entry 183, phase 2: compat and pet wired through
//   their pages' adapters; ~/LENSIQ-field/evals/deep-s42i-1219/relock2/): I2 the 16 reading pages (+ compat / petread) and
//   fortune-deep.js?v=4; on compat / petread it is the first script the beta block adds (no paid layer, no fortune-ai.js from the
//   config); I3 SYSTEM_OF + compat / pet (exactly their files, were null); I4 compat / pet: null -> exactly their own keys {one: true},
//   OUTSIDE drops compat / pet and adds the near-miss names petread / compat-v2; I5 the sampled set still the 12 (compat / pet have
//   no buildFacts: deep-s42o O3 samples them). Equal or stricter.
// RE-LOCK relock3 (2026-12-20, slot S44b deep-s44b-1220, OWNER APPROVED entry 189 (2026-12-20): EN / ZH rows for tarot / birthday /
//   zodiac / palm / face under ?beta=1; ~/LENSIQ-field/evals/deep-s42i-1219/relock3/): I2 fortune-deep.js?v=5 (was ?v=4), same pages
//   and order; I7 an English / Chinese reading of those five reads the index and only its own language's files, and any block it
//   draws carries that language (was: nothing, no request); every other system in EN / ZH and every other language still draw and
//   fetch nothing.
// RE-LOCK relock4 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s42i-1219/relock4/): I2 fortune-deep.js?v=6 (was ?v=5), same pages, same order;
//   I3 SYSTEM_OF + compatn -> compatn (exactly its indexed files; every indexed system read); I6 compatn, like compat, has no buildFacts corpus
//   (sampled in deep-s47-1221). Equal or stricter.
// RE-LOCK relock5 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, owner entry 195 (approved 2026-12-21): EN / ZH rows for astro / iching /
//   compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s42i-1219/relock5/): I2 fortune-deep.js?v=7 (was ?v=6), same pages, same
//   order; I7 EN / ZH readings of astro and iching now read their own language's files only (owner entry 195), the other systems unchanged (other
//   languages and Thai-only systems: nothing, no request; compat / compatn / pet never through a FortuneAI reading).
// RE-LOCK relock6 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s42i-1219/relock6/): I2 ?v only: fortune-deep.js?v=7 -> ?v=8 (same pages, same order); I7 dream
//   added to the systems whose EN / ZH readings draw their own language (owner entry 196; every other system still draws and fetches nothing in EN /
//   ZH, any other language nothing).
// RE-LOCK relock7 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s42i-1219/relock7/):
//   I2 fortune-deep.js?v=8 -> ?v=9 and the pages 16 -> 17 (fengshui.html, after its paid layer); I3 SYSTEM_OF + fengshui (eighteen indexed systems,
//   all read); I4 fengshui leaves OUTSIDE (its keys are now exactly its own items: asserted here); I5 sampled set unchanged (fengshui sampled in
//   deep-s54-1222 T4); the other OUTSIDE names unchanged.
// RE-LOCK relock8 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers (partial)
//   under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s42i-1219/relock8/): I2 ?v only: fortune-deep.js?v=9 -> ?v=10 (same 17
//   pages); I7 the EN / ZH map adds numbers / taksa / lek7 (their own language's files only, the index first); pet through a FortuneAI reading still
//   draws and fetches nothing; the other systems unchanged.
// RE-LOCK relock9 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s42i-1219/relock9/): I2
//   fortune-deep.js?v=10 -> ?v=11 (pin only); I7 the EN / ZH systems + lifegraph, luckycolor, planner (they hold EN / ZH rows now: an EN / ZH reading
//   reads the index and only its own language's files; every other domain and language still draws and fetches nothing). Nothing loosened.
// RE-LOCK relock10 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s42i-1219/relock10/): I2
//   fortune-deep.js?v=11 -> ?v=12 (pin only); I7 the EN / ZH domain set + fengshui (an EN / ZH feng shui reading reads the index and only its own
//   language's files; ja / fr and every other case still draw and fetch nothing). Nothing loosened.
// RE-LOCK relock11 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s42i-1219/relock11/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text. I3 SYSTEM_OF + bazi (read now, exactly its own items: new assertion); the near-
//   miss names "bazi" in OUTSIDE and in the fileOf null list become "bazi-th"; I5 samples the same systems as before (bazi has no buildFacts corpus here,
//   like fengshui).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
global.PALM_KB = require(path.join(ROOT, "palm-kb.js"));
global.FR_KB = require(path.join(ROOT, "faceread-kb.js"));
const DP = require(path.join(ROOT, "fortune-deep.js"));
const FR = require(path.join(ROOT, "faceread.js")), PC = require(path.join(ROOT, "palm.js")), HS = require(path.join(ROOT, "horoscope.js"));
const TR = require(path.join(ROOT, "tarot.js")), TKB = require(path.join(ROOT, "tarot-kb.js")), NM = require(path.join(ROOT, "numbers.js"));
const IC = require(path.join(ROOT, "iching.js")), ZD = require(path.join(ROOT, "zodiac.js")), AS = require(path.join(ROOT, "astro.js"));
const DR = require(path.join(ROOT, "dream.js")), DKB = require(path.join(ROOT, "dream-kb.js"));
const LC = require(path.join(ROOT, "lifecal.js")), K = require(path.join(ROOT, "lifecal-kb.js"));
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const NEW = { palm: "palm", face: "face", astro: "astro", iching: "iching", dream: "dream", numbers: "numbers", taksa: "taksa", lek7: "lek7", lifegraph: "lifegraph" };
const SYSTEM_OF = Object.assign({ tarot: "tarot", horoscope: "birthday", zodiac: "zodiac" }, NEW, { luckycolor: "luckycolor", planner: "planner" },
  { compat: "compat", pet: "pet" }, { compatn: "compatn" }, { fengshui: "fengshui" }, { bazi: "bazi" }); // relock1 (S42n), relock2 (S42o), relock4 (S47), relock7 (S54), relock11 (lane C)
const PICK3 = ["palm", "face", "numbers", "taksa"]; // relock1 (S42n, owner entry 183): up to 3 items per area
const PAGES = ["tarot", "horoscope", "zodiac", "palm", "faceread", "astro", "iching", "dream", "numbers", "taksa", "lek7", "lifegraph", "luckycolor", "planner",
  "compat", "petread", "fengshui"]; // relock1, relock2 (S42o), relock7 (S54)
const OUTSIDE = ["petread", "compat-v2", "lucky", "plan", "bazi-th", "siamsee", "faceread", "report", "__proto__", "constructor"];
const INDEX = JSON.parse(read("deep/index.json"));
const deepFile = rel => JSON.parse(read("deep/" + rel.replace(/\?.*$/, "")));
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const yes = () => true;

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
function runConfig({ store = {}, search = "", page = "tarot.html", doc, src } = {}) {
  const win = { addEventListener() {} };
  const ctx = { window: win, localStorage: storage(store), document: doc, location: { pathname: "/lensiq/" + page, search, hostname: "anirut77.github.io" } };
  vm.runInNewContext(src || read("lensiq-config.js"), ctx);
  return win;
}
const scripts = doc => doc.added.filter(e => e.tagName === "SCRIPT").map(e => String(e.src).replace(/^.*\//, ""));
const ALL_PAGES = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));
const deepScripts = doc => scripts(doc).filter(s => /fortune-deep/.test(s));

test("I1 off by default on every page; kiosk / booth and a customer bundle never load it", async () => {
  for (const p of ALL_PAGES) {
    const doc = fakeDoc(), win = runConfig({ doc, page: p });
    assert.equal(win.LENSIQ_FORTUNE_DEEP, false, p);
    assert.deepEqual(deepScripts(doc), [], p + ": no script");
  }
  for (const name of PAGES) for (const search of ["?kiosk&beta=1", "?booth=1&beta=1", "?beta=1&kiosk=1", "?kiosk"]) {
    const doc = fakeDoc(), win = runConfig({ doc, page: name + ".html", search, store: search === "?kiosk" ? { "lq-beta": "1" } : {} });
    assert.notEqual(win.LENSIQ_FORTUNE_DEEP, true, name + search);
    assert.deepEqual(deepScripts(doc), [], name + search + ": no script");
  }
  const { lockCustomerConfig } = await import(path.join(ROOT, "tools", "build-site.mjs"));
  const locked = lockCustomerConfig(read("lensiq-config.js"));
  for (const name of PAGES) for (const opt of [{ search: "?beta=1" }, { store: { "lq-beta": "1" } }]) {
    const doc = fakeDoc();
    assert.notEqual(runConfig({ ...opt, doc, page: name + ".html", src: locked }).LENSIQ_FORTUNE_DEEP, true, "customer bundle " + name);
    assert.deepEqual(deepScripts(doc), [], "customer bundle " + name + ": no script");
  }
});

test("I2 ?beta=1: fortune-deep.js?v=12 once, after the paid layer (luckycolor / planner: after fortune-ai.js; compat / petread: first), on the 17 pages", () => {
  const got = [];
  for (const p of ALL_PAGES) {
    const doc = fakeDoc(), win = runConfig({ doc, page: p, search: "?beta=1" });
    assert.equal(win.LENSIQ_FORTUNE_DEEP, true, p);
    const s = deepScripts(doc), name = p.replace(/\.html$/, "");
    if (!s.length) continue;
    got.push(name);
    assert.deepEqual(s, ["fortune-deep.js?v=12"], p);
    const all = scripts(doc), first = ["luckycolor", "planner"].includes(name) ? all.find(x => /^fortune-ai\.js\?v=\d+$/.test(x)) : "fortune-paid.js?v=1";
    // relock2: compat / petread: no paid layer, no fortune-ai.js from the config (the pages load it): the first script added
    if (["compat", "petread"].includes(name)) assert.equal(all.indexOf("fortune-deep.js?v=12"), 0, p + ": " + all.join(","));
    else assert.ok(first && all.indexOf(first) >= 0 && all.indexOf(first) < all.indexOf("fortune-deep.js?v=12"), p + ": after " + first);
    const again = fakeDoc(["fortune-deep.js?v=12"]);
    runConfig({ doc: again, page: p, search: "?beta=1" });
    assert.deepEqual(deepScripts(again), [], p + ": not twice");
  }
  assert.deepEqual(got.sort(), PAGES.slice().sort(), "exactly the 16 reading pages");
  for (const f of ALL_PAGES.concat(["nav.js", "sw.js"])) assert.doesNotMatch(read(f), /fortune-deep|["'`(/]deep\/|deep\/(index|manifest)\.json/, f);
});

test("I3 SYSTEM_OF / FILE_RE: the 12 systems exactly; fileOf finds their Thai files and nothing for any other system", () => {
  assert.deepEqual(Object.assign({}, DP.SYSTEM_OF), SYSTEM_OF);
  for (const s of Object.values(SYSTEM_OF)) for (const a of AREAS) {
    const f = DP.fileOf(INDEX, s, "th", a);
    if (!own(INDEX.files[s].th, a)) { assert.equal(f, null, s + " " + a + " (not in the library)"); continue; }
    assert.match(f, new RegExp("^" + s + "/th/" + a + "\\.json\\?v=[0-9a-f]{6,}$"), s + " " + a);
    assert.ok(fs.existsSync(path.join(ROOT, "deep", f.replace(/\?.*$/, ""))), f);
  }
  assert.equal(DP.fileOf(INDEX, "lek7", "th", "study"), null, "lek7 has no study file");
  for (const s of Object.keys(INDEX.files)) {
    if (Object.values(SYSTEM_OF).includes(s)) continue;
    for (const l of Object.keys(INDEX.files[s])) for (const a of Object.keys(INDEX.files[s][l])) assert.equal(DP.fileOf(INDEX, s, l, a), null, s + "/" + l + "/" + a);
  }
  for (const s of ["compat", "pet", "compatn"]) { // relock4: + compatn; relock1: luckycolor / planner are read now; relock2 (S42o): compat / pet too, exactly their files
    assert.ok(own(INDEX.files, s), s + " is indexed");
    for (const a of AREAS) assert.equal(DP.fileOf(INDEX, s, "th", a), INDEX.files[s].th[a], s + " " + a + ": read in phase 2");
  }
  assert.deepEqual(Object.values(SYSTEM_OF).slice().sort(), Object.keys(INDEX.files).slice().sort(), "relock2: every indexed system is read");
  for (const s of ["horoscope", "faceread", "bazi-th", "__proto__", "constructor"]) assert.equal(DP.fileOf(INDEX, s, "th", "love"), null, s);
});

/* ---------------- keysOf ---------------- */
const keys = (domain, items, extra = {}) => DP.keysOf(Object.assign({ domain, topic: "love", items }, extra));
test("I4 keysOf per system: the mapping, the numbers AI-mode refusal, one item (every candidate, strongest first), nothing outside", () => {
  const it = (id, strength, label) => ({ id, strength, label: label || "ชื่อ " + id });
  const k = (item, name, alt) => Object.assign({ item, orient: "na", name }, alt ? { alt } : {});
  // identity systems: every candidate, strongest first, one: true
  assert.deepEqual(keys("palm", [it("life.long", 0.5), it("heart.deep", 0.9), it("head.short", 0.7)]),
    { system: "palm", pick: 3, keys: [k("heart.deep", "ชื่อ heart.deep"), k("head.short", "ชื่อ head.short"), k("life.long", "ชื่อ life.long")] }); // relock1
  for (const [domain, id] of [["face", "brow.sword"], ["astro", "sun.3"], ["taksa", "tk.sri.4"], ["lek7", "l7.2.caution"], ["lifegraph", "lg.maha.5"]]) {
    const n = PICK3.includes(domain) ? { pick: 3 } : { one: true }; // relock1: face / taksa up to 3 items
    assert.deepEqual(keys(domain, [it(id, 0.8)]), Object.assign({ system: NEW[domain] }, n, { keys: [k(id, "ชื่อ " + id)] }), domain);
  }
  // iching: hex.N -> N; the other items stay as they are
  assert.deepEqual(keys("iching", [it("hex.12", 0.9), it("line.3", 0.8), it("tri.lower.kan", 0.7)]),
    { system: "iching", one: true, keys: [k("12", "ชื่อ hex.12"), k("line.3", "ชื่อ line.3"), k("tri.lower.kan", "ชื่อ tri.lower.kan")] });
  // dream: the exact id first, then the bare symbol id; theme.<t> -> TOPICS.<t>
  assert.deepEqual(keys("dream", [it("sym.money", 0.9), it("sym.snake", 0.8), it("theme.love", 0.6), it("mood.sad", 0.5)]),
    { system: "dream", one: true, keys: [k("sym.money", "ชื่อ sym.money", "money"), k("sym.snake", "ชื่อ sym.snake", "snake"), k("TOPICS.love", "ชื่อ theme.love"),
      k("mood.sad", "ชื่อ mood.sad")] });
  // numbers: the page's own ids only
  assert.deepEqual(keys("numbers", [it("pair.24", 0.9), it("sum.42", 0.8), it("pattern.run", 0.5), it("kala", 0.3), it("pair.7", 0.95), it("pairs", 1), it("sum.x", 1)]),
    { system: "numbers", pick: 3, keys: [k("pair.24", "ชื่อ pair.24"), k("sum.42", "ชื่อ sum.42"), k("pattern.run", "ชื่อ pattern.run"), k("kala", "ชื่อ kala")] });
  // numbers with AI consent (a bare "sum" in the facts): positional pair ids and the bare sum never draw; pattern / kala still do
  assert.equal(keys("numbers", [it("pair.1", 0.9), it("pair.2", 0.8), it("sum", 0.7)]), null, "AI-mode: nothing");
  assert.equal(keys("numbers", [it("pair.12", 0.9), it("sum", 0.7)]), null, "AI-mode: a two-digit position is still a position");
  assert.deepEqual(keys("numbers", [it("pair.1", 0.9), it("sum", 0.7), it("pattern.mirror", 0.5), it("kala", 0.4)]),
    { system: "numbers", pick: 3, keys: [k("pattern.mirror", "ชื่อ pattern.mirror"), k("kala", "ชื่อ kala")] });
  // the engine itself: AI-mode facts never give a pair or sum key; local facts give the page's own pair.<2 digits> / sum.<n>
  for (let i = 0; i < 40; i++) {
    const r = NM.analyzePhone("08" + String((i * 7919 + 1234567) % 1e8).padStart(8, "0"));
    const ai = DP.keysOf(NM.buildFacts(r, "money", { forAI: true }));
    assert.ok(!ai || ai.keys.every(x => /^(pattern\.[a-z]+|kala)$/.test(x.item)), "AI-mode keys: " + JSON.stringify(ai));
    const loc = DP.keysOf(NM.buildFacts(r, "money", {}));
    assert.ok(loc && loc.keys.some(x => /^pair\.\d\d$/.test(x.item)) && loc.keys.some(x => /^sum\.\d+$/.test(x.item)), "local keys");
    assert.ok(loc.keys.every(x => /^(pair\.\d\d|sum\.\d+|pattern\.[a-z]+|kala)$/.test(x.item)), "local keys only");
  }
  // the S42b systems keep their exact shape (no one / alt)
  assert.deepEqual(keys("zodiac", [it("animal.3", 0.8)]), { system: "zodiac", keys: [k("animal.3", "ชื่อ animal.3")] });
  // nothing for the period layer, a pair reading, an id outside the item pattern or another domain
  for (const d of Object.keys(NEW)) {
    for (const extra of [{ variant: "pair" }, { periodKB: {} }, { periodLead: [] }]) assert.equal(keys(d, [it("x.y", 0.9)], extra), null, d + " " + JSON.stringify(extra));
    assert.equal(keys(d, []), null, d + ": no items");
    assert.equal(keys(d, [it("a/b", 0.9), it("x".repeat(60), 0.9)]), null, d + ": ids outside the item pattern");
  }
  for (const d of OUTSIDE) assert.equal(keys(d, [it("sym.snake", 0.9), it("pair.24", 0.9), it("brown", 0.9), it("1", 0.9), it("bazi", 0.9)]), null, d);
  // relock11 (lane C): bazi is read now: exactly its own items, its own system
  assert.deepEqual(keys("bazi", [it("dm.0", 0.9)]), { system: "bazi", one: true, keys: [{ item: "dm.0", orient: "na", name: "ชื่อ dm.0" }] });
  // relock7 (S54, owner entry 198): fengshui is read now: exactly its own items, its own system
  assert.deepEqual(keys("fengshui", [it("year.center.5", 0.9)]), { system: "fengshui", one: true, keys: [{ item: "year.center.5", orient: "na", name: "ชื่อ year.center.5" }] });
  // relock1 (S42n): luckycolor / planner are read now: exactly their own keys (identity; no alt for ids without the page prefix)
  for (const d of ["luckycolor", "planner"]) assert.deepEqual(keys(d, [it("sym.snake", 0.9), it("pair.24", 0.9), it("brown", 0.9), it("1", 0.9), it("bazi", 0.9)]),
    { system: d, one: true, keys: ["sym.snake", "pair.24", "brown", "1", "bazi"].map(x => k(x, "ชื่อ " + x)) }, d);
  // relock2 (S42o): compat / pet are read now: exactly their own keys (no alt for ids without a group prefix)
  for (const d of ["compat", "pet"]) assert.deepEqual(keys(d, [it("sym.snake", 0.9), it("pair.24", 0.9), it("brown", 0.9), it("1", 0.9), it("bazi", 0.9)]),
    { system: d, one: true, keys: ["sym.snake", "pair.24", "brown", "1", "bazi"].map(x => k(x, "ชื่อ " + x)) }, d);
  assert.ok(DP.MAX.cand >= 12, "enough candidates for the one-item systems");
});

/* ---------------- the pages' own buildFacts reach rows (corpus as in tests/unit/fortune-en.test.js) ---------------- */
function corpus(n) {
  let s = 777; const rnd = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
  const lcg = k => { let z = k >>> 0; return () => ((z = (Math.imul(z, 1664525) + 1013904223) >>> 0) / 4294967296); };
  const T = ["overall", "love", "work", "money"], out = [];
  const syms = DKB.SYMBOLS.map(x => x.id), moods = Object.keys(DKB.MOODS), times = Object.keys(DKB.TIMES);
  const date = () => ({ y: 1950 + Math.floor(rnd() * 55), m: 1 + Math.floor(rnd() * 12), d: 1 + Math.floor(rnd() * 28), h: Math.floor(rnd() * 24), gender: rnd() < 0.5 ? "male" : "female" });
  const gens = {
    face: i => { const m = {}; for (const k in FR.NORMS) { const z = (rnd() * 2 - 1) * 2.6 * (rnd() < 0.5 ? 1 : 0.5); m[k] = FR.NORMS[k][0] + z * FR.NORMS[k][1]; } m.upperEstimated = rnd() < 0.3;
      return FR.buildFacts({ m, cls: FR.classify(m), el: FR.elementScores(m), palaces: FR.palaceScores(m, null), mountains: FR.mountains(m),
      rivers: FR.rivers(m) }, { topic: T[i % 4], age: 20 + (i % 50) }); },
    palm: i => { const w = 300 + rnd() * 200, h = w * (1 + rnd()), side = i % 2 ? "right" : "left"; const pts = PC.synthHand({ x: 100, y: 100, w, h }, side);
      const lines = Object.fromEntries(PC.LINE_IDS.map(id => [id, { cp: PC.TEMPLATES[id].pts.map(([x, y]) => [x + (rnd() - 0.5) * 0.25, y + (rnd() - 0.5) * 0.25]), present: rnd() > 0.1 }]));
      return PC.buildFacts(PC.analyze({ hand: PC.handFromLandmarks(pts), lines, side, isDominant: !!(i % 3) }), { topic: T[i % 4], side, isDominant: true }); },
    tarot: i => { const picks = [0, 1, 2].map(() => ({ id: TKB.cards[Math.floor(rnd() * 78)].id,
      rev: rnd() < 0.4 })); const t = T[i % 4]; return TR.buildFacts(picks, t === "overall" ? "general" : t, "three", { rng: lcg(i) }); },
    horoscope: i => { const d = date(); return HS.buildFacts(HS.analyze({ y: d.y, m: d.m, d: d.d, time: { h: 8, mi: 0 } }), { topic: T[i % 4], rng: lcg(i) }); },
    numbers: i => NM.buildFacts(NM.analyzePhone("08" + String(Math.floor(rnd() * 1e8)).padStart(8, "0")), T[i % 4], {}),
    iching: i => IC.buildFacts(IC.cast([0, 1, 2, 3, 4, 5].map(() => [6, 7, 8, 9][Math.floor(rnd() * 4)])), T[i % 4], { rng: lcg(i) }),
    zodiac: i => ZD.buildFacts(ZD.annual(Math.floor(rnd() * 12), 2026, 1950 + Math.floor(rnd() * 55)), T[i % 4], { rng: lcg(i) }),
    astro: i => { const d = date(); return AS.buildFacts(AS.chart({ y: d.y, m: d.m, d: d.d, time: { h: d.h, mi: 0 }, tz: 7, lat: 13.75, lon: 100.5 }), T[i % 4]); },
    dream: i => DR.buildFacts([syms[Math.floor(rnd() * syms.length)], syms[Math.floor(rnd() * syms.length)]],
      moods[Math.floor(rnd() * moods.length)], times[Math.floor(rnd() * times.length)], T[i % 4], { rng: lcg(i) }),
    taksa: i => { const d = date(); return K.taksaFacts(LC.taksa(d), T[i % 4], { age: 20 + (i % 50) }); },
    lek7: i => { const d = date(); return K.lek7Facts(LC.lek7(d), T[i % 4]); },
    lifegraph: i => { const d = date(), B = LC.bazi(d), TK = LC.taksa(d), WW = LC.progressedSunChanges(d); return K.lifeFacts(B, TK, WW, K.lifeCurves(B, TK, WW), 20 + (i % 50), T[i % 4]); },
  };
  for (const [d, g] of Object.entries(gens)) for (let i = 0; i < n; i++) out.push({ d, f: g(i) });
  return out;
}
test("I5 the 12 pages' own buildFacts reach rows: every reading has keys and a row in some area; its own topic area for >= 75 %", () => {
  const cache = {}, file = (s, a) => { const f = DP.fileOf(INDEX, s, "th", a); return f ? (cache[f] = cache[f] || deepFile(f)) : null; };
  const st = {};
  for (const { d, f } of corpus(60)) {
    const r = st[d] = st[d] || { n: 0, topic: 0 };
    r.n++;
    const Kx = DP.keysOf(f);
    assert.ok(Kx, d + ": keys for " + f.items.map(x => x.id).join(","));
    assert.equal(Kx.system, d === "horoscope" ? "birthday" : d, d);
    const want = f.topic === "overall" || f.topic === "general" ? "overview" : f.topic;
    let any = false;
    for (const a of AREAS) {
      const F = file(Kx.system, a);
      if (!F) continue;
      const rows = DP.rowsFor(F, Kx.keys, () => true, Kx.one === true || Kx.pick);
      if (Kx.one) assert.ok(rows.length <= 1, d + " " + a + ": one item");
      if (Kx.pick) { assert.equal(Kx.pick, 3, d); assert.ok(rows.length <= 3 && new Set(rows.map(x => x.item)).size === rows.length, d + " " + a + ": up to 3 distinct"); }
      if (rows.length) { any = true; if (a === want) r.topic++; }
    }
    assert.ok(any, d + ": a row in some area");
  }
  // relock1: luckycolor / planner have no buildFacts corpus; their data are sampled in tests/unit/deep-s42n-1219.test.js N3
  // relock2: compat / pet neither (their pages' adapters build the facts): sampled in tests/unit/deep-s42o-1219.test.js O3
  assert.deepEqual(Object.keys(st).sort(), Object.keys(SYSTEM_OF).filter(x => !["luckycolor", "planner", "compat", "pet", "compatn", "fengshui", "bazi"].includes(x)).sort(), "the 12 systems sampled");
  // relock7 (S54): fengshui (no corpus here) draws through fengshui.js buildFacts in tests/unit/deep-s54-1222.test.js T4
  for (const [d, r] of Object.entries(st)) assert.ok(r.topic / r.n >= 0.75, d + ": the topic area has a row for " + r.topic + "/" + r.n);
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
  const { beta = true, allow = () => true, files = null, lang = "th", filter = yes } = o;
  const { doc, made } = makeDom();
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
  const win = { document: doc, location: { href: "https://site.example/lq/tarot.html", origin: "https://site.example", pathname: "/lq/tarot.html" },
    fetch, FortuneAI: FA, LENSIQ_FORTUNE_DEEP: on, LENSIQ_BETA: beta, addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); } };
  const ctx = { window: win, URL, Promise, WeakMap, setInterval, clearInterval, setTimeout, clearTimeout, console };
  vm.runInNewContext(SRC, ctx);
  const container = doc.body.appendChild(doc.createElement("div"));
  container.appendChild(doc.createElement("p")).textContent = "the page's own reading";
  const reading = async facts => { const res = await win.FortuneAI.interpret(facts); for (const h of hooks) h.decorate(container, res, res, {}); await flush(); return res; };
  return { win, doc, made, requests, hooks, container, reading, listeners, FA };
}
const deepBlock = c => c.querySelectorAll(".lq-deep");
const facts1 = (domain, ids, topic = "work") => ({ domain, topic, items: ids.map((id, i) => ({ id, strength: 0.9 - i * 0.1, label: "ชื่อหน้า " + id })) });
const paths = p => p.requests.map(r => new URL(r.url).pathname.replace(/^\/lq\/deep\//, ""));

test("I6 on the page: one block with one item for a nine-system reading; dream exact then bare; numbers AI-mode draws no pair / sum", async () => {
  for (const [domain, file] of Object.entries(NEW)) {
    const F = deepFile(DP.fileOf(INDEX, file, "th", "work"));
    const ids = Object.keys(F.items).filter(id => domain !== "numbers" || /^(pair\.\d\d|sum\.\d+|pattern\.[a-z]+|kala)$/.test(id)).slice(0, 2);
    const raw = ids.map(id => (domain === "iching" && /^\d+$/.test(id) ? "hex." + id : id));
    const p = page();
    await p.reading(facts1(domain, ["zz.no.row"].concat(raw)));
    const sec = deepBlock(p.container);
    assert.equal(sec.length, 1, domain + ": one block");
    assert.equal(sec[0].getAttribute("data-system"), file);
    const items = sec[0].querySelectorAll(".lq-deep-area")[0].querySelectorAll(".lq-deep-item");
    // relock1 (S42n): palm / face / numbers / taksa show both candidates with a row (up to 3), in order; the others one item
    assert.equal(items.length, PICK3.includes(domain) ? 2 : 1, domain + ": items");
    items.forEach((x, i) => assert.ok(x.textContent.includes(F.items[ids[i]].na.why.trim()), domain + ": candidate " + i + " with a row"));
    assert.deepEqual(paths(p), ["index.json", file + "/th/work.json"], domain + ": the index and the chosen area only");
  }
  const DF = deepFile(DP.fileOf(INDEX, "dream", "th", "money"));
  const money = page();
  await money.reading(facts1("dream", ["sym.money"], "money"));
  assert.ok(deepBlock(money.container)[0].textContent.includes(DF.items["sym.money"].na.why.trim()), "sym.money: its own row");
  const bare = Object.keys(DF.items).find(id => /^[a-z]+$/.test(id) && !own(DF.items, "sym." + id));
  const snake = page();
  await snake.reading(facts1("dream", ["sym." + bare], "money"));
  assert.ok(deepBlock(snake.container)[0].textContent.includes(DF.items[bare].na.why.trim()), "sym." + bare + ": the bare row");
  const ai = page();
  await ai.reading(facts1("numbers", ["pair.1", "pair.2", "sum"], "money"));
  assert.equal(deepBlock(ai.container).length, 0, "numbers AI-mode: nothing");
  assert.equal(ai.requests.length, 0, "numbers AI-mode: no request");
});

test("I7 languages: EN / ZH rows for the five systems only (relock3); any other language, or EN / ZH elsewhere, draws and fetches nothing", async () => {
  assert.equal(DP.langOf("th"), "th"); assert.equal(DP.langOf("th-TH"), "th"); assert.equal(DP.langOf("en-GB"), "en"); assert.equal(DP.langOf("zh-Hans"), "zh");
  for (const l of ["ja", "ko", "vi", "lo", "my", "", null, undefined, "x-th"]) assert.equal(DP.langOf(l), null, String(l));
  const FIVE = { tarot: "tarot", horoscope: "birthday", zodiac: "zodiac", palm: "palm", face: "face", astro: "astro", iching: "iching", dream: "dream",
    numbers: "numbers", taksa: "taksa", lek7: "lek7", lifegraph: "lifegraph", luckycolor: "luckycolor",
    planner: "planner", fengshui: "fengshui", bazi: "bazi" }; // relock3, relock5, relock6 (S52), relock8 (S56), relock9 (S57), relock10 (S59), relock12 (lane O: + bazi)
  for (const lang of ["en", "zh", "ja", "fr"]) for (const domain of Object.keys(SYSTEM_OF)) {
    const p = page({ lang });
    p.doc.documentElement.attrs.lang = lang;
    await p.reading(facts1(domain, ["animal.1", "card.past.m00", "thai.day.1", "life.long", "hex.1", "sym.snake", "pair.24", "tk.sri.1", "l7.1.neutral", "lg.maha.1"]));
    if (["en", "zh"].includes(lang) && Object.prototype.hasOwnProperty.call(FIVE, domain)) {
      const got = paths(p);
      assert.equal(got[0], "index.json", lang + " " + domain + ": the index first");
      for (const f of got.slice(1)) assert.ok(f.startsWith(FIVE[domain] + "/" + lang + "/"), lang + " " + domain + ": only its own language's files: " + f);
      for (const b of deepBlock(p.container)) assert.equal(b.getAttribute("lang"), lang === "zh" ? "zh-Hans" : "en", lang + " " + domain);
      continue;
    }
    assert.equal(deepBlock(p.container).length, 0, lang + " " + domain + ": nothing");
    assert.equal(p.requests.length, 0, lang + " " + domain + ": no request, not even the index");
  }
});

test("I8 crisis / calm / support unchanged on the nine systems: nothing drawn, nothing fetched; lq-crisis removes the block", async () => {
  for (const [domain, file] of Object.entries(NEW)) {
    const F = deepFile(DP.fileOf(INDEX, file, "th", "work")), id0 = Object.keys(F.items)[0];
    const f = facts1(domain, [domain === "iching" && /^\d+$/.test(id0) ? "hex." + id0 : id0]);
    const cr = page({ allow: () => false });
    await cr.reading(f);
    assert.equal(deepBlock(cr.container).length, 0, domain + ": crisis"); assert.equal(cr.requests.length, 0, domain + ": crisis, no request");
    const calm = page();
    calm.doc.documentElement.setAttribute("data-lq-calm", "1");
    await calm.reading(f);
    assert.equal(deepBlock(calm.container).length, 0, domain + ": calm"); assert.equal(calm.requests.length, 0, domain + ": calm, no request");
    const flag = page();
    flag.doc.documentElement.setAttribute("data-lq-crisis", "1");
    await flag.reading(f);
    assert.equal(deepBlock(flag.container).length, 0, domain + ": crisis flag"); assert.equal(flag.requests.length, 0, domain + ": crisis flag, no request");
    for (const shape of [{ crisis: true }, { source: "support" }]) {
      const sp = page();
      const res = await sp.win.FortuneAI.interpret(f);
      Object.assign(res, shape);
      for (const h of sp.hooks) h.decorate(sp.container, res, res, {});
      await flush();
      assert.equal(deepBlock(sp.container).length, 0, domain + " " + JSON.stringify(shape)); assert.equal(sp.requests.length, 0, domain + " " + JSON.stringify(shape));
    }
    const later = page();
    await later.reading(f);
    assert.equal(deepBlock(later.container).length, 1, domain + ": drawn");
    for (const g of later.listeners["lq-crisis"] || []) g();
    assert.equal(deepBlock(later.container).length, 0, domain + ": lq-crisis removes the block");
  }
});
