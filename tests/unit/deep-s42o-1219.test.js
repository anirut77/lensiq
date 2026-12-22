"use strict";
// tests/unit/deep-s42o-1219.test.js — slot S42o, owner inbox entry 183 (2026-12-19, phase 2 of parked 157 / 156): the deep reading
// library on compat.html (pair readings) and petread.html, through fortune-deep.js behind the OFF switch LENSIQ_FORTUNE_DEEP
// (default false; only the ?beta=1 block turns it on). Both pages already load fortune-ai.js themselves (compat: a parser script;
// petread: the lazy tag its Read waits for), so fortune-deep's text filters (FortuneAI safety + hard limit) engage; the config only
// adds the two pages to the fortune-deep loader. Each page hands its own facts to LQDeep.show through a small adapter with its own
// crisis / calm gate. FIXED TEST SET written and locked (~/LENSIQ-field/evals/deep-s42o-1219/, evals-locks/deep-s42o-1219.sha256)
// BEFORE the code.
//   O1 config: off by default on every page; kiosk / booth and a customer bundle never; ?beta=1: fortune-deep.js?v=4 once on exactly
//      the 16 reading pages (14 + compat + petread); fortune-ai.js from the config still only on luckycolor / planner; compat.html
//      loads fortune-ai.js as a parser script and petread.html as its lazy tag; no page, nav.js or sw.js names fortune-deep / deep/
//   O2 SYSTEM_OF / FILE_RE / fileOf / keysOf: compat -> compat, pet -> pet, exactly their indexed Thai files; compat ids exact,
//      CAT.<category> with the bare category as alt; pet <group>.<value> with the bare value as alt; one item per area ({one: true})
//   O3 every compat statement id, CAT.<category>, couple / team and every pet trait value the page can send reaches a row; the
//      qualified rows (CAT.money / CAT.work; species.dog / coat.brown / eyes.brown / ears.round / face.round) are hit exactly;
//      facts built from real compat.js pair() readings reach rows
//   O4 compat-ui.js deep(): switch exactly true; pair readings only (a group never: its rows speak to two people); never in its own
//      crisis state, calm or distress; facts = the signals strongest first, CAT.<category>, then couple / team; topic by relation;
//      called after drawEnd on both the v1 and the v2 path; no markup, network or storage
//   O5 petread.js deep(): switch exactly true; never in crisis / calm / distress, never without a real reading (.fa-section) or next
//      to a support / soft step; facts = the species and the traits the owner confirmed, in the page's order; never a zodiac card
//      id (NAMES.* / the twelve animals / secret); called right after afterRender() in read()
//   O6 show(): exact rows for compat and pet, one item per area (the strongest with a row), headed by the library's own label;
//      without FortuneAI's filters nothing passes; compat / pet facts through a FortuneAI reading (the render hook) draw nothing
//   O7 languages: English / Chinese / other on compat / pet: nothing drawn, nothing fetched
//   O8 crisis / calm / support (and the lq-crisis event) on compat / pet: nothing drawn, nothing fetched
// RE-LOCK relock1 (2026-12-20, slot S42o fix deep-s42o4-1220 on integ-deep-s42o3-1219, OWNER-APPROVED: owner inbox entry 183 + the Fable
//   content review of 4ce2c9a2 (blocking: the compat rows are written for romantic couples, "คนรัก" / "แฟน" / "ชีวิตคู่", and were drawn
//   for family / friends / business); ~/LENSIQ-field/evals/deep-s42o-1219/relock1/): O4 only the couple relation draws (facts exactly
//   as before: topic love, "couple" last); business / partners / team / family / household / friends now draw nothing and clear
//   LQDeepPage (were: topic by relation), a group still nothing; O3 the real compat.js readings: couple reaches rows in >= 5 areas,
//   business / family / team give no facts at all (stricter); O5 the pet facts come from the input of the reading just drawn (read()
//   passes inp; deep() never reads the form again), same exact items; O8 the second compat case is a couple reading with no signals
//   (team gives no facts now); new O9 every relation through the page: couple -> rows, every other relation and a group -> no block,
//   no request. Equal or stricter in what it forbids; nothing deleted.
// RE-LOCK relock2 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/deep-s42o-1219/relock2/): O1 fortune-deep.js?v=4 -> ?v=5 (same pages, same order).
// RE-LOCK relock3 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s42o-1219/relock3/): O1 fortune-deep.js?v=5 -> ?v=6 (same pages, same order); O3
//   the real compat.js readings: couple unchanged (compat rows in >= 5 areas), business / family now give compatn facts (no couple item) that reach
//   compatn rows in >= 3 areas, team still no facts; O4 family / friends / business now draw compatn (topic family / overview / work, the same signal
//   and category items, no couple item; LQDeepPage set), the couple facts exactly as before, business-like near misses (partners / team / household /
//   empty / undefined / Couple) still nothing and cleared, the gate pattern now checks the relation map (!topic) instead of rel !== couple; O9 family
//   / friends / business draw compatn rows (only compatn files), couple unchanged, partners / team / household and a group still no block and no
//   request. Couple, group and unknown relations: unchanged.
// RE-LOCK relock4 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, owner entry 195 (approved 2026-12-21): EN / ZH rows for astro / iching /
//   compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s42o-1219/relock4/): O1 fortune-deep.js?v=6 -> ?v=7; O7 compat in English /
//   Chinese now draws its own language's rows (index + compat/<lang>/<area>.json only; owner entry 195); pet in English / Chinese and compat / pet in
//   any other language still draw and fetch nothing.
// RE-LOCK relock5 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s42o-1219/relock5/): O1 ?v only: fortune-deep.js?v=7 -> ?v=8 (same pages, same order). No other
//   assertion changed.
// RE-LOCK relock6 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s42o-1219/relock6/):
//   O1 fortune-deep.js?v=8 -> ?v=9 and the reading pages 16 -> 17 (fengshui.html). No other assert changed.
// RE-LOCK relock7 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers (partial)
//   under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s42o-1219/relock7/): O1 ?v only: fortune-deep.js?v=9 -> ?v=10 (same 17
//   pages); O7 pet holds EN / ZH rows now (owner entry 199): an English / Chinese pet page draws its own language's rows (the index, then
//   pet/<lang>/overview.json only), like compat; any other language still draws and fetches nothing.
// RE-LOCK relock8 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s42o-1219/relock8/): O1
//   fortune-deep.js?v=10 -> ?v=11 (pin only). Nothing loosened.
// RE-LOCK relock9 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s42o-1219/relock9/): fortune-deep.js?v=11 ->
//   ?v=12 (pin only). Nothing loosened.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const DP = require(path.join(ROOT, "fortune-deep.js"));
const CK = require(path.join(ROOT, "compat-kb.js"));
const PK = require(path.join(ROOT, "lensiq-pet-kb.js"));
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const PAGES = ["tarot", "horoscope", "zodiac", "palm", "faceread", "astro", "iching", "dream", "numbers", "taksa", "lek7", "lifegraph", "luckycolor", "planner",
  "compat", "petread", "fengshui"]; // relock6 (S54)
const INDEX = JSON.parse(read("deep/index.json"));
const deepFile = rel => JSON.parse(read("deep/" + rel.replace(/\?.*$/, "")));
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const yes = () => true;
const ZOO = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig", "secret"];
const PET_GROUPS = ["coat", "marks", "eyes", "ears", "face", "size", "energy"];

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

test("O1 config: off by default; never kiosk / booth / customer bundle; beta: fortune-deep.js?v=12 on the 17 reading pages", async () => {
  for (const p of ALL_PAGES) {
    const doc = fakeDoc();
    runConfig({ doc, page: p });
    assert.deepEqual(faScripts(doc).concat(deepScripts(doc)), [], p + ": nothing for a normal visitor");
  }
  const { lockCustomerConfig } = await import(path.join(ROOT, "tools", "build-site.mjs"));
  const locked = lockCustomerConfig(read("lensiq-config.js"));
  for (const name of ["compat", "petread"]) {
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
    const doc = fakeDoc();
    runConfig({ doc, page: name + ".html", search: "?beta=1" });
    assert.deepEqual(deepScripts(doc), ["fortune-deep.js?v=12"], name + ": once");
    assert.deepEqual(faScripts(doc), [], name + ": the page loads fortune-ai.js itself");
  }
  const deepOn = [], faOn = [];
  for (const p of ALL_PAGES) {
    const doc = fakeDoc();
    runConfig({ doc, page: p, search: "?beta=1" });
    const name = p.replace(/\.html$/, ""), s = deepScripts(doc);
    if (faScripts(doc).length) faOn.push(name);
    if (s.length) { deepOn.push(name); assert.deepEqual(s, ["fortune-deep.js?v=12"], p); }
  }
  assert.deepEqual(deepOn.sort(), PAGES.slice().sort(), "fortune-deep.js?v=12 on exactly the 17 reading pages");
  assert.deepEqual(faOn.sort(), ["luckycolor", "planner"], "fortune-ai.js from the config: luckycolor / planner only");
  assert.match(read("compat.html"), /\n<script src="fortune-ai\.js\?v=\d+"><\/script>\n/, "compat.html: fortune-ai.js as a parser script");
  assert.match(read("petread.html"), /\n<script type="text\/lq-lazy" src="fortune-ai\.js\?v=\d+"><\/script>\n/, "petread.html: the lazy tag");
  assert.match(read("petread.js"), /if \(!W\.FortuneAI\) \{ deps\(\)\.then\(\(\) => read\(quiet\), loadErr\); return; \}/, "petread: Read waits for FortuneAI");
  for (const f of ALL_PAGES.concat(["nav.js", "sw.js"])) assert.doesNotMatch(read(f), /fortune-deep|["'`(/]deep\/|deep\/(index|manifest)\.json/, f);
});

/* ---------------- SYSTEM_OF / fileOf / keysOf ---------------- */
const kk = (item, alt) => Object.assign({ item, orient: "na", name: "" }, alt ? { alt } : {});
const keys = (domain, ids) => DP.keysOf({ domain, topic: "overall", items: ids.map((id, i) => ({ id, label: "", strength: 1 - i * 0.01 })) });
const cache = {}, file = (s, a) => { const f = DP.fileOf(INDEX, s, "th", a); return f ? (cache[f] = cache[f] || deepFile(f)) : null; };
test("O2 SYSTEM_OF / FILE_RE / fileOf / keysOf: compat and pet, exact ids with the bare id as alt, one item per area", () => {
  assert.equal(DP.SYSTEM_OF.compat, "compat"); assert.equal(DP.SYSTEM_OF.pet, "pet");
  assert.equal(own(DP.SYSTEM_OF, "petread"), false, "the page name is not a domain");
  for (const s of ["compat", "pet"]) for (const a of AREAS) {
    assert.equal(DP.fileOf(INDEX, s, "th", a), INDEX.files[s].th[a], s + " " + a);
    assert.ok(DP.FILE_RE.test(INDEX.files[s].th[a]), s + " " + a);
    for (const l of ["en", "zh"]) assert.equal(DP.fileOf(INDEX, s, l, a), (INDEX.files[s][l] || {})[a] || null, s + " " + l);
  }
  assert.deepEqual(keys("compat", ["thai.day.mitr", "CAT.money", "CAT.communication", "couple"]), { system: "compat", one: true,
    keys: [kk("thai.day.mitr"), kk("CAT.money", "money"), kk("CAT.communication", "communication"), kk("couple")] });
  assert.deepEqual(keys("pet", ["species.dog", "coat.black", "marks.spots", "eyes.brown", "ears.round", "face.long", "size.small", "energy.calm"]), {
    system: "pet", one: true, keys: [kk("species.dog", "dog"), kk("coat.black", "black"), kk("marks.spots", "spots"), kk("eyes.brown", "brown"),
      kk("ears.round", "round"), kk("face.long", "long"), kk("size.small", "small"), kk("energy.calm", "calm")] });
  for (const d of ["petread", "compat-v2", "owner-pet", "lucky", "__proto__"]) assert.equal(keys(d, ["species.dog", "thai.day.mitr"]), null, d);
  assert.equal(DP.keysOf({ domain: "compat", items: [{ id: "x y" }, { id: "" }] }), null, "malformed ids give nothing");
});

/* ---------------- the pages' own data reach rows ---------------- */
const anyArea = (s, k) => AREAS.filter(a => DP.rowsFor(file(s, a), [k], yes, true).length);
test("O3 every id the pages can send reaches a row; the qualified rows are hit exactly; real compat.js readings reach rows", () => {
  const compatIds = Object.keys(CK.S).concat(CK.CATS.map(c => "CAT." + c), ["couple", "team"]);
  assert.equal(compatIds.length, 45);
  for (const id of compatIds) assert.ok(anyArea("compat", keys("compat", [id]).keys[0]).length >= 1, "compat " + id);
  for (const c of ["money", "work"]) {
    const a = anyArea("compat", kk("CAT." + c, c))[0];
    assert.equal(DP.rowsFor(file("compat", a), [kk("CAT." + c, c)], yes, true)[0].item, "CAT." + c, "compat CAT." + c + " exact");
  }
  const petIds = Object.keys(PK.species).map(k => "species." + k).concat(...PET_GROUPS.map(g => Object.keys(PK.labels[g]).map(k => g + "." + k)));
  assert.equal(petIds.length, 38);
  for (const id of petIds) assert.ok(anyArea("pet", keys("pet", [id]).keys[0]).length >= 1, "pet " + id);
  for (const id of ["species.dog", "coat.brown", "eyes.brown", "ears.round", "face.round"]) {
    const k = keys("pet", [id]).keys[0], a = anyArea("pet", k)[0];
    assert.equal(DP.rowsFor(file("pet", a), [k], yes, true)[0].item, id, "pet " + id + " exact");
  }
  const cat = keys("pet", ["species.cat"]).keys[0];
  assert.equal(DP.rowsFor(file("pet", "overview"), [cat], yes, true)[0].item, "cat", "species.cat -> the bare cat row");
  // real compat.js pair readings (four relations), the facts compat-ui.js deep() builds: every one reaches rows in several areas
  const L = require(path.join(ROOT, "compat.js")), A = astronomy();
  for (const [i, rel] of ["couple", "business", "family", "team"].entries()) { // relock1: only couple draws
    const pa = L.person({ y: 1980 + i, m: 3 + i, d: 5 + i, time: { h: 8, mi: 30 }, tz: 7 }, { astronomy: A });
    const pb = L.person({ y: 1990 - i, m: 11 - i, d: 20 - i, time: null, tz: 7 }, { astronomy: A });
    const f = compatDeep().run(L.pair(pa, pb, { rel })); // relock1: a fresh page per relation
    if (rel === "team") { assert.equal(f, null, rel + ": a group relation: no facts"); continue; }
    // relock3 (S47, owner entry 191): business / family draw the relation-neutral compatn rows, never the couple item
    const sys = rel === "couple" ? "compat" : "compatn";
    assert.ok(f && f.domain === sys, rel);
    assert.equal(f.items.some(x => x.id === "couple"), rel === "couple", rel);
    const K = DP.keysOf(f), hit = AREAS.filter(a => DP.rowsFor(file(sys, a), K.keys, yes, true).length);
    assert.ok(hit.length >= (rel === "couple" ? 5 : 3), rel + ": rows in " + hit.join(","));
  }
});

/* ---------------- page code (the adapters, run with stand-ins) ---------------- */
let AE = null;
function astronomy() {
  if (AE) return AE;
  const ctx = {}; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(read("vendor/astronomy-engine/astronomy.browser.min.js"), ctx);
  return (AE = ctx.Astronomy);
}
const bodyOf = (src, start) => { const i = src.indexOf(start); assert.ok(i >= 0, start); return src.slice(i, src.indexOf("\n  }\n", src.indexOf("function deep(", i)) + 4); };
const COMPAT_SRC = bodyOf(read("compat-ui.js"), "  function deep(r, res) {"); // relock1: DEEP_TOPIC removed
const PET_SRC = bodyOf(read("petread.js"), "  function deep(box, inp) {"); // relock1
function compatDeep({ on = true, crisis = false, calm = false, distress = false, show = true } = {}) {
  const shown = [], W = { LENSIQ_FORTUNE_DEEP: on, LQDeepPage: "old" }, D = {};
  if (show) W.LQDeep = { show: (h, f) => shown.push([h, f]) };
  const CR = () => ({ calmOn: () => calm, distress: () => distress });
  const deep = new Function("W", "D", "CR", "crisisOn", COMPAT_SRC + "\nreturn deep;")(W, D, CR, () => crisis);
  const host = { nodeType: 1 };
  return { W, shown, host, run: res => { deep(host, res); return shown.length ? shown[shown.length - 1][1] : null; } };
}
function petDeep({ on = true, calm = false, section = true, support = false, species = "dog", traits } = {}) {
  const shown = [], W = { LENSIQ_FORTUNE_DEEP: on, LQDeepPage: "old", LQDeep: { show: (h, f) => shown.push([h, f]) } };
  const tr = traits || { marks: ["spots", "whitepaws"], coat: "brown", eyes: "brown", ears: null, face: "round", size: "small", energy: "calm" };
  const box = { querySelector: s => (s === ".fa-section" ? (section ? {} : null) : support ? {} : null) };
  // relock1: the input of the reading just drawn (inp); the form (values) answers something else to prove it is never read again
  const deep = new Function("W", "calm", "values", PET_SRC + "\nreturn deep;")(W, () => calm, () => ({ species: "cat", traits: { marks: ["spots"] } }));
  return { W, shown, box, run: () => { deep(box, { species, name: "", traits: tr }); return shown.length ? shown[shown.length - 1][1] : null; } };
}
const sig = (id, w) => ({ m: "thai", id, cats: ["communication"], pol: "fit", w });
const pairRes = rel => ({ kind: "pair", rel, methods: { thai: { signals: [sig("thai.day.mitr", 2), sig("thai.year.six", 1)] },
  bazi: { signals: [sig("bazi.combo", 2.5)] }, vedic: { signals: [] }, western: { off: true, signals: [] } },
  categories: Object.fromEntries(CK.CATS.map(c => [c, { lean: "fit" }])) });
test("O4 compat-ui.js deep(): switch, pair only, its own crisis / calm / distress gate; exact facts; after drawEnd on both paths", () => {
  const ok = compatDeep(), f = ok.run(pairRes("couple"));
  assert.deepEqual(f, { domain: "compat", topic: "love", items: [
    { id: "bazi.combo", label: "", strength: 1 }, { id: "thai.day.mitr", label: "", strength: 0.99 }, { id: "thai.year.six", label: "", strength: 0.98 },
    ...CK.CATS.map((c, i) => ({ id: "CAT." + c, label: "", strength: 0.5 - i * 0.01 })), { id: "couple", label: "", strength: 0.1 }] });
  assert.deepEqual(ok.W.LQDeepPage, { host: ok.host, facts: f }); assert.equal(ok.shown[0][0], ok.host);
  // relock1 (Fable review): the rows are written for romantic couples: every other relation draws nothing and clears LQDeepPage
  // relock3 (S47, owner entry 191): family / friends / business draw compatn, the relation-neutral rows; the same items, no couple item
  for (const [rel, topic] of [["family", "family"], ["friends", "overview"], ["business", "work"]]) {
    const g = compatDeep(), h = g.run(pairRes(rel));
    assert.deepEqual(h, { domain: "compatn", topic, items: f.items.filter(x => x.id !== "couple") }, rel);
    assert.deepEqual(g.W.LQDeepPage, { host: g.host, facts: h }, rel);
  }
  for (const rel of ["partners", "team", "household", "", undefined, "Couple"]) { // relock3: family / friends / business above
    const g = compatDeep();
    assert.equal(g.run(pairRes(rel)), null, String(rel)); assert.equal(g.W.LQDeepPage, null, rel + ": cleared"); assert.equal(g.shown.length, 0, String(rel));
  }
  for (const [o, res, why] of [[{ on: false }, pairRes("couple"), "switch off"], [{ on: "true" }, pairRes("couple"), "switch not exactly true"],
    [{ crisis: true }, pairRes("couple"), "its own crisis state"], [{ calm: true }, pairRes("couple"), "calm"], [{ distress: true }, pairRes("couple"), "distress"],
    [{}, { kind: "group", rel: "team", categories: {}, pairs: [] }, "a group"], [{}, null, "no reading"]]) {
    const x = compatDeep(o);
    assert.equal(x.run(res), null, why); assert.equal(x.W.LQDeepPage, null, why + ": the old facts are cleared");
  }
  const late = compatDeep({ show: false });
  late.run(pairRes("couple"));
  assert.equal(late.W.LQDeepPage.facts.domain, "compat", "fortune-deep not loaded yet: the facts wait in LQDeepPage");
  const src = read("compat-ui.js");
  assert.match(src, /if \(ok\) \{ drawEnd\(r\); deep\(r, res\); return; \}/, "v2 path");
  assert.match(src, /\n {4}fitMap\(\);\n {4}drawEnd\(r\);\n {4}deep\(r, res\);\n {2}\}/, "v1 path");
  assert.doesNotMatch(COMPAT_SRC, /innerHTML|fetch|localStorage|sendBeacon|textContent/, "no markup, network or storage");
  assert.match(COMPAT_SRC, /if \(W\.LENSIQ_FORTUNE_DEEP !== true \|\| !r \|\| !res \|\| res\.kind !== "pair" \|\| !topic/); // relock1, relock3 (the map)
  assert.match(COMPAT_SRC, /const NEUTRAL = \{ family: "family", friends: "overview", business: "work" \};/, "relock3: exactly three relations map to compatn");
  assert.doesNotMatch(COMPAT_SRC, /"team"|DEEP_TOPIC/, "relock1: no other relation is mapped");
});
test("O5 petread.js deep(): switch; crisis / calm / no reading / support or soft step draw nothing; the confirmed traits only", () => {
  const ok = petDeep(), f = ok.run();
  assert.deepEqual(f, { domain: "pet", topic: "overall", items: ["species.dog", "coat.brown", "marks.spots", "marks.whitepaws", "eyes.brown", "face.round",
    "size.small", "energy.calm"].map((id, i) => ({ id, label: "", strength: 1 - i * 0.05 })) }, "ears not confirmed: left out");
  assert.deepEqual(ok.W.LQDeepPage, { host: ok.box, facts: f });
  const bare = petDeep({ species: "cat", traits: { marks: [], coat: null, eyes: null, ears: null, face: null, size: null, energy: null } }).run();
  assert.deepEqual(bare.items, [{ id: "species.cat", label: "", strength: 1 }], "only the species");
  for (const [o, why] of [[{ on: false }, "switch off"], [{ on: 1 }, "switch not exactly true"], [{ calm: true }, "crisis / calm / distress (calm())"],
    [{ section: false }, "no reading"], [{ support: true }, "support / soft step"]]) {
    const x = petDeep(o);
    assert.equal(x.run(), null, why); assert.equal(x.W.LQDeepPage, null, why + ": the old facts are cleared");
  }
  for (const z of ZOO) assert.doesNotMatch(PET_SRC, new RegExp('"(NAMES\\.)?' + z + '"'), "never a zodiac card id: " + z);
  assert.doesNotMatch(PET_SRC, /NAMES|innerHTML|fetch|localStorage|sendBeacon|textContent/, "no zodiac card, markup, network or storage");
  assert.match(read("petread.js"), /\n {4}afterRender\(\);\n {4}deep\(box, inp\);\n/, "right after afterRender() in read(), with its input (relock1)");
  assert.doesNotMatch(PET_SRC, /values\(|checked\(|querySelectorAll\(/, "relock1: never reads the form again");
  assert.equal(petDeep().run().items[0].id, "species.dog", "relock1: the reading's species, not the form's");
  assert.ok(read("petread.js").includes("const calm = () => { const c = CR(); return crisisOn() || " +
    "!!(c && ((c.calmOn && c.calmOn(document)) || (c.distress && c.distress(document)))); };"),
    "calm() covers crisis, calm and distress");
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

const compatFacts = rel => compatDeep().run(pairRes(rel));
const petFacts = () => petDeep().run();
test("O6 show(): exact rows for compat and pet, one item per area, the library's own heading; no filters = nothing", async () => {
  for (const [f, s] of [[compatFacts("couple"), "compat"], [petFacts(), "pet"]]) {
    const p = page();
    await p.show(f);
    const sec = deepBlock(p.container);
    assert.equal(sec.length, 1, s); assert.equal(sec[0].getAttribute("data-system"), s);
    const first = AREAS[f.topic === "love" ? 1 : 0], K = DP.keysOf(f), want = DP.rowsFor(file(s, first), K.keys, yes, true);
    assert.equal(want.length, 1, s + ": the test data has a row");
    const items = sec[0].querySelectorAll(".lq-deep-area")[0].querySelectorAll(".lq-deep-item");
    assert.equal(items.length, 1, s + ": one item");
    assert.ok(items[0].textContent.includes(file(s, first).items[want[0].item].na.why.trim()), s + ": the strongest item with a row");
    assert.equal(items[0].querySelectorAll(".lq-deep-name")[0].textContent, file(s, first).items[want[0].item].na.item_th.trim(), s + ": library heading");
    assert.deepEqual(paths(p), ["index.json", s + "/th/" + first + ".json"], s);
  }
  const q = page();
  await q.show({ domain: "pet", topic: "overall", items: [{ id: "species.dog", label: "", strength: 1 }] });
  assert.ok(deepBlock(q.container)[0].textContent.includes(file("pet", "overview").items["species.dog"].na.why.trim()), "species.dog exact");
  const viaAI = page(); // compat / pet facts come only from the pages' adapters, never through a FortuneAI reading
  await viaAI.reading(compatFacts("couple")); await viaAI.reading(petFacts());
  assert.equal(deepBlock(viaAI.container).length, 0, "through FortuneAI.interpret: nothing"); assert.equal(viaAI.requests.length, 0, "no request");
  const nof = page({ noFilter: true });
  await nof.show(compatFacts("couple"));
  assert.equal(deepBlock(nof.container).length, 0, "no FortuneAI filters: nothing passes, no block");
  const off = page({ on: false });
  assert.equal(off.win.LQDeep.show, undefined, "switch off: no show()");
});

test("O7 languages: compat / pet in English / Chinese draw their own rows (relock4, relock7); any other language draws and fetches nothing", async () => {
  for (const lang of ["en", "zh", "ja"]) for (const f of [compatFacts("couple"), petFacts()]) {
    const p = page({ lang });
    p.doc.documentElement.attrs.lang = lang;
    await p.show(f);
    if (lang !== "ja") { // relock4 (S49, owner entry 195): compat holds EN / ZH rows now; relock7 (S56, owner entry 199): pet too
      assert.equal(deepBlock(p.container).length, 1, lang + " " + f.domain + ": drawn");
      assert.deepEqual(paths(p), ["index.json", f.domain === "compat" ? "compat/" + lang + "/love.json" : "pet/" + lang + "/overview.json"], lang + " " + f.domain + ": its own language only");
      continue;
    }
    assert.equal(deepBlock(p.container).length, 0, lang + " " + f.domain); assert.equal(p.requests.length, 0, lang + " " + f.domain + ": no request");
  }
});

test("O8 crisis / calm / support: nothing drawn, nothing fetched; lq-crisis removes the block (compat, pet)", async () => {
  const bareCouple = compatDeep().run(Object.assign(pairRes("couple"), { methods: { thai: { signals: [] } } })); // relock1: was team
  assert.equal(bareCouple.items.length, CK.CATS.length + 1, "a couple with no signals: the categories and couple");
  for (const f of [compatFacts("couple"), bareCouple, petFacts()]) {
    const cr = page({ allow: () => false });
    await cr.show(f);
    assert.equal(deepBlock(cr.container).length, 0, f.domain + ": crisis"); assert.equal(cr.requests.length, 0, f.domain + ": crisis, no request");
    for (const attr of ["data-lq-calm", "data-lq-crisis"]) {
      const h = page();
      h.doc.documentElement.setAttribute(attr, "1");
      await h.show(f);
      assert.equal(deepBlock(h.container).length, 0, f.domain + " " + attr); assert.equal(h.requests.length, 0, f.domain + " " + attr + ": no request");
    }
    const sp = page(), res = { lang: "th", sections: [], domain: f.domain, source: "support" };
    for (const hk of sp.hooks) hk.decorate(sp.container, res, res, {});
    await flush();
    assert.equal(deepBlock(sp.container).length, 0, f.domain + ": a support result through the render hook"); assert.equal(sp.requests.length, 0);
    const later = page();
    await later.show(f);
    assert.equal(deepBlock(later.container).length, 1, f.domain + ": drawn");
    for (const g of later.listeners["lq-crisis"] || []) g();
    assert.equal(deepBlock(later.container).length, 0, f.domain + ": lq-crisis removes the block");
  }
});

test("O9 compat relations through the page: couple draws compat rows, family / friends / business compatn rows (relock3); the rest nothing", async () => {
  const L = require(path.join(ROOT, "compat.js")), A = astronomy();
  const pa = L.person({ y: 1984, m: 6, d: 9, time: { h: 9, mi: 15 }, tz: 7 }, { astronomy: A });
  const pb = L.person({ y: 1987, m: 2, d: 23, time: null, tz: 7 }, { astronomy: A });
  const pc = L.person({ y: 1958, m: 10, d: 2, time: null, tz: 7 }, { astronomy: A });
  for (const rel of ["couple", "business", "partners", "team", "family", "household", "friends"]) {
    const d = compatDeep(), p = page();
    d.run(L.pair(pa, rel === "family" ? pc : pb, { rel }));
    const f = d.W.LQDeepPage ? d.W.LQDeepPage.facts : null;
    if (f) await p.show(f);
    if (["family", "friends", "business"].includes(rel)) { // relock3 (S47, owner entry 191): the relation-neutral compatn rows
      assert.equal(deepBlock(p.container).length, 1, rel + ": drawn"); assert.equal(deepBlock(p.container)[0].getAttribute("data-system"), "compatn", rel);
      assert.ok(paths(p).slice(1).length >= 1 && paths(p).slice(1).every(x => x.startsWith("compatn/th/")), rel + ": only compatn files");
    } else if (rel === "couple") {
      assert.equal(deepBlock(p.container).length, 1, "couple: drawn");
      assert.ok(p.requests.length >= 2 && deepBlock(p.container)[0].querySelectorAll(".lq-deep-item").length === 1, "couple: one row in the open area");
    } else {
      assert.equal(f, null, rel + ": no facts"); assert.equal(deepBlock(p.container).length, 0, rel); assert.equal(p.requests.length, 0, rel + ": no request");
    }
  }
  const g = compatDeep();
  assert.equal(g.run(L.group([pa, pb, pc], { rel: "team" })), null, "group: nothing"); assert.equal(g.W.LQDeepPage, null);
});
