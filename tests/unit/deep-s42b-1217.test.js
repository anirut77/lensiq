"use strict";
// tests/unit/deep-s42b-1217.test.js — slot S42b, owner inbox entries 162 / 163 / 164 / 170 (item 3): the deep reading library
// (deep/<system>/<lang>/<area>.json + deep/index.json, imported by tools/deep-import.mjs in S42a) on the reading pages, through a
// NEW script fortune-deep.js behind a NEW OFF switch LENSIQ_FORTUNE_DEEP (default false; only the ?beta=1 block turns it on).
// FIXED TEST SET written and locked (~/LENSIQ-field/evals/deep-s42b-1217/, evals-locks/deep-s42b-1217.sha256) BEFORE the code.
// Synthetic facts built with the pages' own buildFacts; the real deep/ files; a stand-in DOM and fetch; no network.
// RE-LOCK relock1 (2026-12-18, slot S42b deep-s42b2-1217, Fable content review of 6edda960 note B, OWNER-APPROVED scope: entries 164 / 170;
//   ~/LENSIQ-field/evals/deep-s42b-1217/relock1/): S4 keys also carry the page's own item name (facts label); new S10f: a card name the
//   filters refuse as data text (Death) still heads its block, the library's own text still passes the filters. Stricter: nothing loosened.
// RE-LOCK relock3 (2026-12-19, slot S42i deep-s42i-1219, OWNER-APPROVED: owner inbox entries 176 / 181, "wire the systems with the S42b pattern";
//   ~/LENSIQ-field/evals/deep-s42b-1217/relock3/): S2 the beta loader names exactly the 12 reading pages (tarot / horoscope /
//   zodiac + palm / faceread / astro / iching / dream / numbers / taksa / lek7 / lifegraph) and fortune-deep.js?v=2; S4 palm life.long
//   now gives its exact key (compat stays null); S6 the systems read are the 12 (compat / pet / luckycolor / planner resolve to nothing),
//   palm / face give their exact keys, faceread none; S10d an English reading fetches nothing at all (was: the index only), and a
//   system outside the 12 (compat, fengshui) makes no request. Every replaced assertion is equally strict or stricter.
// RE-LOCK relock7 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s42b-1217/relock7/): S2 fortune-deep.js?v=6 (was ?v=5), same pages, same order;
//   S6 READS = all 17 indexed systems (compatn last, index order), compatn resolves to exactly its indexed file. Equal or stricter.
// RE-LOCK relock8 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, owner entry 195 (approved 2026-12-21): EN / ZH rows for astro / iching /
//   compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s42b-1217/relock8/): S2 fortune-deep.js?v=7 (was ?v=6), same pages, same
//   order; S10d the Thai-only system of the English case is taksa (astro holds EN rows now): same assertions (nothing drawn, nothing fetched). Equal.

//   S1 lensiq-config.js: LENSIQ_FORTUNE_DEEP has its own default-false line; a normal visitor gets false and no script; a kiosk /
//      booth load and a customer bundle never turn it on
//   S2 ?beta=1 turns it on and appends fortune-deep.js?v=1 once on tarot / horoscope / zodiac only; never twice; never on any other
//      page; no page, nav.js or sw.js names fortune-deep.js or the deep/ folder (nothing for normal visitors)
//   S3 fortune-deep.js source: no innerHTML / outerHTML / insertAdjacentHTML / document.write / eval / Function; no link element,
//      href or URL scheme; one fetch, GET, same-origin credentials; no storage, cookie, beacon, socket or XHR; no free-text input
//      (the crisis net inventory is untouched); the row status is never read
//   S4 keysOf: the reading's facts -> system + item keys (tarot cards with orientation, birth day thai.day.N, zodiac animal.N);
//      nothing for the period layer, a pair reading, other domains or no matching item; at most 5 tarot cards, in spread order
//   S5 areaOf / areaOrder: the 7 fixed areas; the chosen area first, then the fixed order
//   S6 fileOf: only a path the index names, for the same system / lang / area; no traversal, no other host; every file the real
//      index names exists (tarot / birthday / zodiac in th today); a language or system the index lacks gives nothing
//   S7 rows: only the file asked for; the row's status is display data (any status text is shown the same); unknown items,
//      inherited keys and other orientations give nothing; strings only, capped, control and zero-width characters out, the
//      page's filters drop what they refuse
//   S8 mode: beta = full; otherwise free = why + ONE non-caution deep point + every caution-like point + time + actions, no hooks
//   S9 words TH / EN / ZH: same keys, EN / ZH without Thai, no price anywhere
//   S10 on the page (stand-in DOM): switch off = no wrap, no hook, no request; on + beta = the block after the reading, the chosen
//      area open, the other 6 as closed <details> fetched only when opened; every string by textContent (innerHTML would throw);
//      a question hook that looks like a link stays plain text; only same-origin GET of deep/*.json; a language with no data,
//      the crisis / calm state or a missing file draws nothing and throws nothing; free mode draws one area only
//   S10f (relock1, Fable note B) the heading of each item is the page's own item name, so a card name the filters refuse as data
//      text still heads its block; the library's text itself must still pass the filters; Thai page labels only on a Thai reading
//   S11 tools/build-site.mjs (owner entry 170 item 3): the public site publishes deep/index.json and the area files (not the
//      manifest); a customer bundle publishes nothing under deep/
// RE-LOCK relock4 (2026-12-19, slot S42n deep-s42n-1219, OWNER-APPROVED: owner inbox entry 183 (parked 157 option ก: fortune-ai.js in beta on
//   luckycolor / planner, both wired; 3 items per card for palm / face / numbers / taksa); ~/LENSIQ-field/evals/deep-s42b-1217/relock4/): S2 the 14 reading pages (+ luckycolor / planner) and
//   fortune-deep.js?v=3; on luckycolor / planner the script before it is fortune-ai.js (exactly once, and on no other page) instead of the
//   paid layer; S4 / S6 palm / face keys {pick: 3} (were {one: true}); S6 READS + luckycolor / planner (exactly the indexed file), the
//   must-be-null list keeps compat / pet / faceread / bazi and adds the near-miss names lucky / plan. Equal or stricter.
// RE-LOCK relock5 (2026-12-19, slot S42o deep-s42o-1219, OWNER-APPROVED: owner inbox entry 183, phase 2: compat and pet wired through
//   their pages' adapters; ~/LENSIQ-field/evals/deep-s42b-1217/relock5/): S2 the 16 reading pages (+ compat / petread) and
//   fortune-deep.js?v=4; on compat / petread no paid layer and no fortune-ai.js from the config (the pages load it themselves), so
//   fortune-deep.js is the first script the beta block adds there; S4 compat life.long gives exactly its own key {one: true} (was
//   null), the null case keeps a near-miss domain (compat-v2); S6 READS = all 16 indexed systems (+ compat / pet, exactly the
//   indexed file), compat / pet exactly their files (were null), the null list adds the near-miss names petread / compat-v2. S10d
//   unchanged (a compat reading through FortuneAI still makes no request). Equal or stricter.
// RE-LOCK relock6 (2026-12-20, slot S44b deep-s44b-1220, OWNER APPROVED entry 189 (2026-12-20): EN / ZH rows for tarot / birthday /
//   zodiac / palm / face under ?beta=1; ~/LENSIQ-field/evals/deep-s42b-1217/relock6/): S2 fortune-deep.js?v=5 (was ?v=4), same pages,
//   same order; S10d an English zodiac reading with an index that names no EN file reads the index only and draws nothing (was: no
//   request at all; zodiac holds EN rows now), and new: an English reading of a Thai-only system (astro) draws and fetches nothing.
// RE-LOCK relock9 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s42b-1217/relock9/): S2 ?v only: fortune-deep.js?v=7 -> ?v=8 (same pages, same order). No other
//   assertion changed.
// RE-LOCK relock10 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/deep-s42b-1217/relock10/): S2 fortune-deep.js?v=8 -> ?v=9 and the reading pages 16 -> 17 (fengshui.html added last, after
//   its paid layer like the other paid pages); S6 READS = all 18 indexed systems (fengshui last, index order). No other assert changed.
// RE-LOCK relock11 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s42b-1217/relock11/): S2 ?v only: fortune-deep.js?v=9 -> ?v=10
//   (same 17 pages, same order); S10d the Thai-only system of the English case is lifegraph (taksa holds EN rows now): same assertions (nothing
//   drawn, nothing fetched). Equal.
// RE-LOCK relock12 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s42b-1217/relock12/): S2
//   fortune-deep.js?v=10 -> ?v=11 (pin only); S10d the Thai-only stand-in lifegraph -> fengshui (lifegraph holds EN / ZH rows now; fengshui is the
//   only Thai-only system with a reading). Nothing loosened.
// RE-LOCK relock13 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s42b-1217/relock13/): S2
//   fortune-deep.js?v=11 -> ?v=12 (pin only); S10d no system is Thai-only any more (feng shui holds EN / ZH rows now), so the 'nothing fetched, not
//   even the index' case uses a language no system holds (ja) on the same feng shui reading. Nothing loosened: the same zero-block and zero-request
//   assertions.
// RE-LOCK relock14 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s42b-1217/relock14/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text. S6 READS + bazi (fortune-deep.js SYSTEM_OF / FILE_RE name bazi, as for every
//   earlier system: every indexed system is read); bazi reads exactly its indexed file; the must-be-null near-miss name "bazi" becomes "bazi-th" (same
//   kind of assertion).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const DP = require(path.join(ROOT, "fortune-deep.js"));
const TR = require(path.join(ROOT, "tarot.js"));
const ZD = require(path.join(ROOT, "zodiac.js"));
const HS = require(path.join(ROOT, "horoscope.js"));
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const DEEP_PAGES = ["tarot", "horoscope", "zodiac", "palm", "faceread", "astro", "iching", "dream", "numbers", "taksa", "lek7", "lifegraph", "luckycolor", "planner",
  "compat", "petread", "fengshui"]; // relock4 (S42n), relock5 (S42o), relock10 (S54: fengshui)
const THAI = /[\u0E00-\u0E7F]/;
const PRICE = /\d+\s*(?:บาท|THB|元)|฿\s*\d|(?:บาท|THB|(?<!公)元)\s*\d|ราคา|price|价格/i;
const INDEX = JSON.parse(read("deep/index.json"));
const deepFile = rel => JSON.parse(read("deep/" + rel.replace(/\?.*$/, "")));
const yes = () => true;

/* ---------------- lensiq-config.js in a sandbox (same stand-ins as tests/unit/beta-s38-1216.test.js) ---------------- */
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

test("S1 the switch: its own default-false line; off for a normal visitor, a kiosk / booth load and a customer bundle", async () => {
  const src = read("lensiq-config.js");
  assert.match(src, /^window\.LENSIQ_FORTUNE_DEEP = window\.LENSIQ_FORTUNE_DEEP === true;$/m, "default-false line");
  for (const p of ALL_PAGES) {
    const doc = fakeDoc();
    const win = runConfig({ doc, page: p });
    assert.equal(win.LENSIQ_FORTUNE_DEEP, false, p + ": off");
    assert.deepEqual(scripts(doc).filter(s => /fortune-deep/.test(s)), [], p + ": no script");
  }
  for (const search of ["?kiosk&beta=1", "?booth=1&beta=1", "?beta=1&kiosk=1"]) {
    const doc = fakeDoc();
    assert.notEqual(runConfig({ doc, search }).LENSIQ_FORTUNE_DEEP, true, search);
    assert.deepEqual(scripts(doc).filter(s => /fortune-deep/.test(s)), [], search + ": no script");
    const stored = fakeDoc();
    assert.notEqual(runConfig({ doc: stored, search: "?kiosk", store: { "lq-beta": "1" } }).LENSIQ_FORTUNE_DEEP, true, "stored flag on a kiosk");
  }
  const { lockCustomerConfig } = await import(path.join(ROOT, "tools", "build-site.mjs"));
  const locked = lockCustomerConfig(src);
  for (const opt of [{ search: "?beta=1" }, { store: { "lq-beta": "1" } }]) {
    const doc = fakeDoc();
    assert.notEqual(runConfig({ ...opt, doc, src: locked }).LENSIQ_FORTUNE_DEEP, true, "customer bundle: " + JSON.stringify(opt));
    assert.deepEqual(scripts(doc).filter(s => /fortune-deep/.test(s)), [], "customer bundle: no script");
  }
});

test("S2 beta: on, and fortune-deep.js?v=12 once on the 17 reading pages only (relock5, relock9, relock10, relock12, relock13); no page, nav.js or sw.js names it", () => {
  for (const p of ALL_PAGES) {
    const name = p.replace(/\.html$/, "");
    const doc = fakeDoc();
    const win = runConfig({ doc, page: p, search: "?beta=1" });
    assert.equal(win.LENSIQ_FORTUNE_DEEP, true, p + ": on in beta");
    const s = scripts(doc).filter(x => /fortune-deep/.test(x));
    assert.deepEqual(s, DEEP_PAGES.includes(name) ? ["fortune-deep.js?v=12"] : [], p + ": " + s.join(","));
    if (DEEP_PAGES.includes(name)) {
      const again = fakeDoc(["fortune-deep.js?v=12"]);
      runConfig({ doc: again, page: p, search: "?beta=1" });
      assert.deepEqual(scripts(again).filter(x => /fortune-deep/.test(x)), [], p + ": not twice");
      const all = scripts(doc), i = all.indexOf("fortune-deep.js?v=12");
      // relock4: luckycolor / planner have no paid layer; there fortune-ai.js (its filters) comes first, exactly once
      // relock5: compat / petread have no paid layer and get no fortune-ai.js from the config: fortune-deep.js is the first script added
      const own2 = ["compat", "petread"].includes(name);
      if (own2) assert.equal(i, 0, p + ": the first script the beta block adds: " + all.join(","));
      const first = own2 ? null : ["luckycolor", "planner"].includes(name) ? all.find(x => /^fortune-ai\.js\?v=\d+$/.test(x)) : "fortune-paid.js?v=1";
      if (!own2) assert.ok(first && all.indexOf(first) >= 0 && all.indexOf(first) < i, p + ": after " + first);
      assert.equal(all.filter(x => /^fortune-ai\.js/.test(x)).length, ["luckycolor", "planner"].includes(name) ? 1 : 0, p + ": fortune-ai.js only on luckycolor / planner");
    }
  }
  for (const f of ALL_PAGES.concat(["nav.js", "sw.js"])) assert.doesNotMatch(read(f), /fortune-deep|["'`(/]deep\/|deep\/(index|manifest)\.json/, f);
});

/* ---------------- the source ---------------- */
const SRC = read("fortune-deep.js");
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'\\])\/\/.*$/gm, "$1");
test("S3 source: textContent only, no link, one same-origin GET, no storage or beacon, no input field, status never read", () => {
  for (const re of [/innerHTML/, /outerHTML/, /insertAdjacentHTML/, /document\.write/, /\beval\s*\(/, /\bnew Function\b/, /\bFunction\s*\(/,
    /\.href\s*=/, /["'](?:https?|javascript|mailto|tel):/i, /localStorage|sessionStorage|document\.cookie|indexedDB/,
    /sendBeacon|WebSocket|XMLHttpRequest|EventSource/, /(?:createElement|\bel)\(\s*["'](?:a|input|textarea|select|form|script|iframe|img|button)["']/, /contenteditable/i,
    /\.status\b/, /["']status["']/, /\[\s*["']status["']\s*\]/]) {
    assert.doesNotMatch(CODE, re, String(re));
  }
  const fetches = CODE.match(/\bfetch\s*\(/g) || [];
  assert.equal(fetches.length, 1, "one fetch call");
  assert.match(CODE, /W\.fetch\(u\.href, \{ method: "GET", credentials: "same-origin"/, "GET, same-origin credentials");
  assert.match(CODE, /u\.origin !== W\.location\.origin/, "same origin only");
  assert.match(CODE, /\+ "deep\/"/, "under deep/ only");
  assert.match(CODE, /textContent/);
  assert.match(SRC, /^\s*if \(!D \|\| W\.LENSIQ_FORTUNE_DEEP !== true\) return;$/m, "the page part runs only with the switch exactly true");
});

/* ---------------- pure part ---------------- */
const tarotFacts = (picks, topic = "love", spread = "three") => TR.buildFacts(picks, topic, spread, {});
test("S4 keysOf: the reading's own items; nothing for the period layer, a pair reading or other pages", () => {
  // relock1 (Fable note B): every key also carries the page's own item name (the facts item's label, from the page KB)
  const lab = (f, re) => f.items.find(it => re.test(it.id)).label;
  const tf = tarotFacts([{ id: "m00", rev: false }, { id: "cups03", rev: true }, { id: "swords10", rev: false }]);
  assert.deepEqual(DP.keysOf(tf), { system: "tarot", keys: [{ item: "m00", orient: "upright", name: lab(tf, /\.m00$/) },
    { item: "cups03", orient: "reversed", name: lab(tf, /\.cups03\.r$/) }, { item: "swords10", orient: "upright", name: lab(tf, /\.swords10$/) }] });
  assert.match(lab(tf, /\.cups03\.r$/), /กลับหัว/, "the page's label names a reversed card");
  const TKB = require(path.join(ROOT, "tarot-kb.js"));
  assert.equal(TKB.cards.length, 78);
  for (const c of TKB.cards) for (const rev of [false, true]) {
    const f1 = tarotFacts([{ id: c.id, rev }], "money", "one"), nm = lab(f1, /^card\./);
    assert.ok(nm && nm.length <= 80, c.id + ": the page names the card");
    assert.deepEqual(DP.keysOf(f1), { system: "tarot", keys: [{ item: c.id, orient: rev ? "reversed" : "upright", name: nm }] }, c.id);
  }
  const cel = TR.buildFacts(["m01", "m02", "m03", "m04", "m05", "m06", "m07", "m08", "m09", "m10"].map((id, i) => ({ id, rev: i % 2 === 1 })), "general", "celtic", {});
  const k = DP.keysOf(cel);
  assert.equal(k.system, "tarot");
  assert.ok(k.keys.length >= 1 && k.keys.length <= 5, "at most 5 cards: " + k.keys.length);
  const order = k.keys.map(x => cel.items.findIndex(it => it.id.includes("." + x.item)));
  assert.deepEqual(order, order.slice().sort((a, b) => a - b), "spread order");
  for (let a = 0; a < 12; a++) {
    const zf = ZD.buildFacts(ZD.annual(a, 2026, 1960 + a), "work", {});
    assert.deepEqual(DP.keysOf(zf), { system: "zodiac", keys: [{ item: "animal." + ZD.annual(a, 2026, 1960 + a).animal, orient: "na", name: lab(zf, /^animal\./) }] }, "animal " + a);
    assert.equal(DP.keysOf(ZD.periodFacts(a, { branch: (a + 3) % 12 }, {})), null, "period layer: nothing");
  }
  const days = new Set();
  for (let d = 1; d <= 14; d++) {
    const f = HS.buildFacts(HS.analyze({ y: 1990, m: 5, d, time: { h: 8 + (d % 12), mi: 30 } }), { topic: "money" });
    const id = f.items.find(it => /^thai\.day\.\d$/.test(it.id)).id;
    assert.deepEqual(DP.keysOf(f), { system: "birthday", keys: [{ item: id, orient: "na", name: lab(f, /^thai\.day\./) }] });
    days.add(id);
  }
  assert.ok(days.size >= 7, "every weekday seen: " + [...days]);
  // relock3 (S42i): palm is read now: life.long gives exactly its own key; a domain outside the 12 (compat) gives nothing
  assert.deepEqual(DP.keysOf({ domain: "palm", items: [{ id: "life.long" }] }), { system: "palm", pick: 3, keys: [{ item: "life.long", orient: "na", name: "" }] }); // relock4
  for (const bad of [null, {}, { domain: "tarot" }, { domain: "compat-v2", items: [{ id: "life.long" }] }, { domain: "faceread", items: [] },
    { domain: "zodiac", variant: "pair", items: [{ id: "animal.1" }] }, { domain: "horoscope", items: [{ id: "cn.year.1.wood" }, { id: "thai.day.9" }] },
    { domain: "tarot", items: [{ id: "card.past.m99" }, { id: "spread.pattern" }] }, { domain: "__proto__", items: [{ id: "animal.1" }] },
    { domain: "zodiac", periodKB: {}, items: [{ id: "animal.1" }] }]) assert.equal(DP.keysOf(bad), null, JSON.stringify(bad));
  // relock5 (S42o): compat is read now (through its page's adapter): exactly its own key, one item per area
  assert.deepEqual(DP.keysOf({ domain: "compat", items: [{ id: "life.long" }] }), { system: "compat", one: true, keys: [{ item: "life.long", orient: "na", name: "" }] });
});

test("S5 areas: 7 fixed; the chosen first, then the fixed order", () => {
  assert.deepEqual(DP.AREAS, AREAS);
  for (const [t, a] of [["overall", "overview"], ["general", "overview"], ["love", "love"], ["work", "work"], ["money", "money"], ["study", "study"],
    ["social", "overview"], ["", "overview"], [undefined, "overview"], ["__proto__", "overview"]]) assert.equal(DP.areaOf(t), a, String(t));
  assert.deepEqual(DP.areaOrder("money"), ["money", "overview", "love", "work", "wellbeing", "family", "study"]);
  assert.deepEqual(DP.areaOrder("overall"), AREAS);
});

test("S6 fileOf: only what the index names; every indexed file exists; a missing language or system gives nothing", () => {
  for (const s of ["tarot", "birthday", "zodiac"]) for (const a of AREAS) {
    const f = DP.fileOf(INDEX, s, "th", a);
    assert.match(f, new RegExp("^" + s + "/th/" + a + "\\.json\\?v=[0-9a-f]{6,}$"), s + " " + a);
  }
  // relock2 (S42h, owner entry 176, parked 151): the index also lists systems fortune-deep.js does not read yet (batch 4: astro /
  // compat / iching / pet / taksa / lek7): those resolve to nothing; every system it reads resolves to an existing file
  // relock3 (S42i, owner entries 176 / 181): the 12 systems of the reading pages
  const READS = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "iching", "taksa", "lek7", "dream", "luckycolor", "lifegraph", "planner", "numbers"]; // relock4 (index order)
  READS.splice(6, 0, "compat"); READS.splice(8, 0, "pet"); // relock5 (S42o): compat / pet read now, index order
  READS.push("compatn", "fengshui", "bazi"); // relock7 (S47, owner entry 191): compatn read now; relock10 (S54, owner entry 198): fengshui; relock14 (lane C): bazi last
  assert.deepEqual(READS, Object.keys(INDEX.files), "relock5: every indexed system is read");
  assert.deepEqual(Object.keys(INDEX.files).filter(s => READS.includes(s)), READS, "the systems fortune-deep.js reads are indexed");
  for (const s of Object.keys(INDEX.files)) for (const l of Object.keys(INDEX.files[s])) for (const a of Object.keys(INDEX.files[s][l])) {
    const f = DP.fileOf(INDEX, s, l, a);
    if (!READS.includes(s)) { assert.equal(f, null, "not read by fortune-deep.js: " + s + "/" + l + "/" + a); continue; }
    assert.ok(f && fs.existsSync(path.join(ROOT, "deep", f.replace(/\?.*$/, ""))), s + "/" + l + "/" + a);
    const without = JSON.parse(JSON.stringify(INDEX)); delete without.files[s][l];
    assert.equal(DP.fileOf(without, s, l, a), null, "no " + l + " for " + s);
  }
  for (const s of ["horoscope", "__proto__", "constructor", "faceread", "bazi-th", "lucky", "plan", "petread", "compat-v2"]) assert.equal(DP.fileOf(INDEX, s, "th", "love"), null, s); // relock5
  for (const s of ["compat", "pet", "compatn", "bazi"]) assert.equal(DP.fileOf(INDEX, s, "th", "love"), INDEX.files[s].th.love, s + " (relock5: read now, exactly the indexed file)");
  for (const s of ["luckycolor", "planner"]) assert.equal(DP.fileOf(INDEX, s, "th", "love"), INDEX.files[s].th.love, s + " (relock4: read now, exactly the indexed file)");
  // relock3 (S42i): palm / face are read now: each gives exactly its own keys (every candidate, one item drawn); faceread is no domain
  for (const domain of ["palm", "face"]) {
    assert.deepEqual(DP.keysOf({ domain, items: [{ id: "life.long" }, { id: "brow.sword" }] }),
      { system: domain, pick: 3, keys: [{ item: "life.long", orient: "na", name: "" }, { item: "brow.sword", orient: "na", name: "" }] }, domain); // relock4
  }
  assert.equal(DP.keysOf({ domain: "faceread", items: [{ id: "life.long" }, { id: "brow.sword" }] }), null, "faceread");
  const bad = p => ({ v: 1, files: { tarot: { th: { love: p } } } });
  for (const p of ["../secret.json", "tarot/th/../../x.json", "https://evil.example/tarot/th/love.json", "//evil.example/x.json", "tarot/th/work.json",
    "zodiac/th/love.json", "tarot/en/love.json", "tarot/th/love.json?v=zz", "tarot/th/love.js", "/tarot/th/love.json", 7, null]) {
    assert.equal(DP.fileOf(bad(p), "tarot", "th", "love"), null, String(p));
  }
  assert.equal(DP.fileOf(bad("tarot/th/love.json?v=abcdef12"), "tarot", "th", "love"), "tarot/th/love.json?v=abcdef12");
  assert.equal(DP.fileOf({ v: 2, files: INDEX.files }, "tarot", "th", "love"), null, "unknown index version");
  assert.equal(DP.fileOf(null, "tarot", "th", "love"), null);
});

test("S7 rows: the file asked for; status is display data only; unknown / inherited keys give nothing; strings cleaned and filtered", () => {
  const love = deepFile(DP.fileOf(INDEX, "tarot", "th", "love"));
  assert.ok(DP.validFile(love, "tarot", "th", "love"));
  for (const [s, l, a] of [["zodiac", "th", "love"], ["tarot", "en", "love"], ["tarot", "th", "work"]]) assert.equal(DP.validFile(love, s, l, a), false, s + l + a);
  assert.equal(DP.validFile({ ...love, v: 2 }, "tarot", "th", "love"), false);
  assert.equal(DP.validFile({ ...love, items: [] }, "tarot", "th", "love"), false);
  const id = Object.keys(love.items)[0], o = Object.keys(love.items[id])[0];
  const rows = DP.rowsFor(love, [{ item: id, orient: o }], yes);
  assert.equal(rows.length, 1);
  const r = rows[0].row, src = love.items[id][o];
  assert.equal(r.why, src.why.trim());
  assert.deepEqual(r.points, src.deep_points.slice(0, 5));
  assert.equal(r.time, src.time_hint);
  assert.deepEqual(r.actions, src.actions.slice(0, 3));
  assert.deepEqual(r.hooks, src.question_hooks.slice(0, 2));
  assert.equal(r.label, src.item_th || "");
  assert.ok(!("status" in r), "the status is not carried");
  for (const st of ["draft", "expert", "approved", "rejected", "", undefined, 7, "<b>x</b>"]) {
    const f2 = JSON.parse(JSON.stringify(love)); f2.items[id][o].status = st;
    assert.deepEqual(DP.rowsFor(f2, [{ item: id, orient: o }], yes), rows, "status " + JSON.stringify(st) + " changes nothing");
  }
  const other = o === "upright" ? "reversed" : "upright";
  const only = JSON.parse(JSON.stringify(love)); delete only.items[id][other];
  assert.deepEqual(DP.rowsFor(only, [{ item: id, orient: other }], yes), [], "missing orientation");
  assert.deepEqual(DP.rowsFor(love, [{ item: "m99", orient: "upright" }, { item: "__proto__", orient: "upright" }, { item: "constructor", orient: "na" },
    { item: "toString", orient: "upright" }, { item: "../x", orient: "upright" }], yes), [], "unknown and inherited keys");
  const dirty = { item_th: "ไพ่\u200bทดสอบ", why: "  เหตุผลทดสอบ\u0007ที่ยาวพอสำหรับการแสดง  ", deep_points: ["ข้อหนึ่ง", 5, null, "ข้อหนึ่ง", "ข้อ\u202eสอง", "x".repeat(2000), "a", "b", "c", "d"],
    time_hint: { t: 1 }, actions: "ทำเลย", question_hooks: ["https://evil.example/?q=1", "<script>alert(1)</script>", "สาม"], status: "draft", extra: "ignored" };
  const c = DP.cleanRow(dirty, yes);
  assert.equal(c.label, "ไพ่ ทดสอบ");
  assert.equal(c.why, "เหตุผลทดสอบ ที่ยาวพอสำหรับการแสดง");
  assert.deepEqual(c.points, ["ข้อหนึ่ง", "ข้อ สอง", "a", "b", "c"]);
  assert.equal(c.time, "");
  assert.deepEqual(c.actions, []);
  assert.deepEqual(c.hooks, ["https://evil.example/?q=1", "<script>alert(1)</script>"], "plain text, capped at 2");
  assert.deepEqual(Object.keys(c).sort(), ["actions", "hooks", "label", "points", "time", "why"]);
  const refuse = t => !/ทดสอบ|หนึ่ง/.test(t);
  const c2 = DP.cleanRow(dirty, refuse);
  assert.equal(c2.why, "");
  assert.ok(!c2.points.some(p => /หนึ่ง/.test(p)), "the page's filter drops what it refuses");
  assert.equal(DP.cleanRow({ why: "", deep_points: [] }, yes), null, "nothing left = no row");
  assert.equal(DP.cleanRow(dirty, () => false), null, "a filter that refuses all = no row");
  for (const bad of [null, "x", [], 5]) assert.equal(DP.cleanRow(bad, yes), null);
});

test("S8 mode: beta = full; otherwise one non-caution teaser + every caution-like point + time + actions, no hooks", () => {
  assert.equal(DP.modeOf({ LENSIQ_BETA: true }), "full");
  for (const w of [{}, { LENSIQ_BETA: "1" }, { LENSIQ_BETA: false }, null]) assert.equal(DP.modeOf(w), "free", JSON.stringify(w));
  const r = { label: "L", why: "W", points: ["ระวัง ก", "ข ดี", "ค ดี", "ระวัง ง", "จ ดี"], time: "T", actions: ["A1", "A2"], hooks: ["H1", "H2"] };
  const f = DP.freeView(r, t => /ระวัง/.test(t));
  assert.deepEqual(f, { label: "L", why: "W", points: ["ระวัง ก", "ข ดี", "ระวัง ง"], time: "T", actions: ["A1", "A2"], hooks: [] });
  assert.deepEqual(DP.freeView(r, () => false).points, ["ระวัง ก"], "one teaser only");
});

test("S9 words TH / EN / ZH: same keys, EN / ZH without Thai, every area named, no price", () => {
  const keys = Object.keys(DP.TEXT.th).sort();
  for (const l of ["en", "zh"]) {
    assert.deepEqual(Object.keys(DP.TEXT[l]).sort(), keys, l);
    for (const k of keys) assert.doesNotMatch(DP.TEXT[l][k], THAI, l + " " + k);
  }
  for (const l of ["th", "en", "zh"]) {
    for (const a of AREAS) assert.ok(DP.TEXT[l]["area." + a], l + " " + a);
    for (const k of keys) assert.doesNotMatch(DP.TEXT[l][k], PRICE, l + " " + k);
  }
});

/* ---------------- on the page: a stand-in DOM ---------------- */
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

test("S10a switch off: no wrap, no hook, no request, page untouched", async () => {
  for (const on of [false, undefined, "true", 1]) {
    const p = page({ on });
    assert.equal(p.win.FortuneAI.interpret, p.FA.interpret, "interpret not wrapped");
    assert.equal(p.hooks.length, 0, "no hook");
    await p.reading(tarotFacts([{ id: "m00", rev: false }]));
    assert.equal(p.requests.length, 0, "no request");
    assert.equal(deepBlock(p.container).length, 0);
    assert.equal(p.container.children.length, 1);
  }
});

test("S10b beta: block after the reading, chosen area open, other areas closed and fetched only when opened; textContent only", async () => {
  const p = page();
  assert.equal(p.hooks.length, 1, "one hook");
  const workT = deepFile(DP.fileOf(INDEX, "tarot", "th", "work"));
  const have = Object.keys(workT.items).flatMap(id => Object.keys(workT.items[id]).map(o => ({ id, rev: o === "reversed" })));
  const facts = tarotFacts([have[0], have[Math.floor(have.length / 2)], have[have.length - 1]].filter((x, i, a) => a.findIndex(y => y.id === x.id) === i), "work");
  await p.reading(facts);
  const blocks = deepBlock(p.container);
  assert.equal(blocks.length, 1, "one block");
  const sec = blocks[0];
  assert.equal(p.container.children[p.container.children.length - 1], sec, "after the page's reading");
  assert.equal(p.container.children[0].textContent, "the page's own reading", "the page's reading untouched");
  assert.equal(sec.getAttribute("data-mode"), "full");
  assert.equal(sec.getAttribute("data-system"), "tarot");
  const areas = sec.children.filter(c => c.getAttribute("data-area"));
  assert.deepEqual(areas.map(a => a.getAttribute("data-area")), ["work", "overview", "love", "money", "wellbeing", "family", "study"]);
  assert.equal(areas[0].tagName, "DIV", "chosen area open");
  for (const a of areas.slice(1)) { assert.equal(a.tagName, "DETAILS"); assert.equal(a.open, false); }
  const urls = () => p.requests.map(r => new URL(r.url).pathname.replace(/^\/lq\/deep\//, ""));
  assert.deepEqual(urls(), ["index.json", "tarot/th/work.json"], "the index and the chosen area only");
  for (const r of p.requests) {
    assert.equal(new URL(r.url).origin, "https://site.example");
    assert.equal(r.opts.method, "GET"); assert.equal(r.opts.credentials, "same-origin"); assert.equal(r.opts.body, undefined);
  }
  const work = deepFile(DP.fileOf(INDEX, "tarot", "th", "work"));
  const want = DP.keysOf(facts).keys.filter(k => work.items[k.item] && work.items[k.item][k.orient]);
  assert.ok(want.length >= 1, "test data: at least one card has a work row");
  const items = areas[0].querySelectorAll(".lq-deep-item");
  assert.equal(items.length, want.length, "one item block per card with a row");
  const txt = areas[0].textContent;
  for (const k of want) { const row = work.items[k.item][k.orient]; assert.ok(txt.includes(row.why.trim()), "why shown"); for (const d of row.deep_points) assert.ok(txt.includes(d), "point shown"); }
  const love = areas.find(a => a.getAttribute("data-area") === "love");
  love.open = true; love.fire("toggle"); await flush();
  assert.deepEqual(urls(), ["index.json", "tarot/th/work.json", "tarot/th/love.json"], "opened area fetched then");
  assert.ok(love.querySelectorAll(".lq-deep-item").length >= 1 || love.querySelectorAll(".lq-deep-empty").length === 1, "filled or the honest empty line");
  love.fire("toggle"); await flush();
  assert.equal(p.requests.length, 3, "not fetched twice");
  assert.ok(!p.made.some(e => ["A", "SCRIPT", "IFRAME", "IMG", "INPUT", "TEXTAREA", "FORM"].includes(e.tagName)), "no link, script, image or field");
  assert.ok(!Object.values(sec.attrs).concat(...sec.querySelectorAll("li").map(l => Object.values(l.attrs))).some(v => /^(https?|javascript):/i.test(v)), "no URL in attributes");
  await p.reading(facts);
  assert.equal(deepBlock(p.container).length, 1, "a new reading replaces the block");
});

test("S10c question hooks that look like links / markup stay plain text; status is not a gate", async () => {
  const f = deepFile(DP.fileOf(INDEX, "zodiac", "th", "love"));
  const id = Object.keys(f.items)[0];
  f.items[id].na.question_hooks = ["https://evil.example/a?b=1", "<a href=\"javascript:alert(1)\">x</a>"];
  f.items[id].na.status = "rejected";
  const rel = DP.fileOf(INDEX, "zodiac", "th", "love").replace(/\?.*$/, "");
  const p = page({ files: { [rel]: JSON.stringify(f) } });
  await p.reading({ domain: "zodiac", topic: "love", items: [{ id, strength: 0.84 }] });
  const sec = deepBlock(p.container)[0];
  assert.ok(sec, "drawn whatever the status text");
  const hooks = sec.querySelectorAll(".lq-deep-hooks")[0].children.map(li => li.textContent);
  assert.deepEqual(hooks, f.items[id].na.question_hooks, "plain text, as written");
  assert.ok(!p.made.some(e => e.tagName === "A"), "no link element");
});

test("S10d nothing drawn and nothing thrown: no data for the language, crisis / calm, missing file, unknown item, filter refuses", async () => {
  const zw = deepFile(DP.fileOf(INDEX, "zodiac", "th", "work"));
  const facts = { domain: "zodiac", topic: "work", items: [{ id: Object.keys(zw.items)[0], strength: 0.84 }] };
  const noEn = JSON.parse(JSON.stringify(INDEX)); delete noEn.files.zodiac.en;
  const en = page({ lang: "en", files: { "index.json": JSON.stringify(noEn) } });
  await en.reading(facts);
  assert.equal(deepBlock(en.container).length, 0, "en: nothing");
  // relock6 (S44b, owner entry 189): zodiac holds EN rows now, so an English reading reads the index; this index names no EN file
  assert.deepEqual(en.requests.map(r => new URL(r.url).pathname), ["/lq/deep/index.json"], "en: the index only, no area file (relock6)");
  const aw = deepFile(DP.fileOf(INDEX, "fengshui", "th", "work")); // relock8 (S49); relock11 (S56); relock12 (S57); relock13 (S59): no Thai-only system
  const enAstro = page({ lang: "ja" }); // relock13 (S59): a language no system holds
  await enAstro.reading({ domain: "fengshui", topic: "work", items: [{ id: Object.keys(aw.items)[0], strength: 0.84 }] });
  assert.equal(deepBlock(enAstro.container).length, 0, "astro en: nothing (relock6)");
  assert.equal(enAstro.requests.length, 0, "astro ja: nothing fetched, not even the index (relock6; relock13: a language no system holds)");
  const cr = page({ allow: () => false });
  await cr.reading(facts);
  assert.equal(deepBlock(cr.container).length, 0, "crisis: nothing");
  assert.equal(cr.requests.length, 0, "crisis: no request");
  const calm = page();
  calm.doc.documentElement.setAttribute("data-lq-calm", "1");
  await calm.reading(facts);
  assert.equal(deepBlock(calm.container).length, 0, "calm: nothing");
  const gone = page({ files: { "index.json": null } });
  await gone.reading(facts);
  assert.equal(deepBlock(gone.container).length, 0, "no index: nothing");
  const broken = page({ files: { "zodiac/th/work.json": "{\"v\":1,\"system\":\"tarot\"}" } });
  await broken.reading(facts);
  assert.equal(deepBlock(broken.container).length, 0, "wrong file: nothing");
  const work = zw;
  const miss = Array.from({ length: 12 }, (_, i) => "animal." + i).find(id => !Object.prototype.hasOwnProperty.call(work.items, id));
  const unknown = page({ files: miss ? null : { "zodiac/th/work.json": JSON.stringify({ ...work, items: {} }) } });
  await unknown.reading({ domain: "zodiac", topic: "work", items: [{ id: miss || "animal.0" }] });
  assert.equal(deepBlock(unknown.container).length, 0, "no row for the item: nothing");
  const refuse = page({ filter: () => false });
  await refuse.reading(facts);
  assert.equal(deepBlock(refuse.container).length, 0, "filters refuse all: nothing");
  const later = page();
  await later.reading(facts);
  assert.equal(deepBlock(later.container).length, 1, "zodiac drawn");
  for (const f of later.listeners["lq-crisis"] || []) f();
  assert.equal(deepBlock(later.container).length, 0, "lq-crisis removes the block");
  const other = page();
  await other.reading({ domain: "compat", topic: "love", items: [{ id: "life.long" }] }); // relock3: palm is read now; compat is not
  await other.reading({ domain: "fengshui", items: [] });
  assert.equal(other.requests.length, 0, "other systems: no request");
});

test("S10e free mode (switch on without beta): one area, the teaser view, no other area, no hooks, no price", async () => {
  const p = page({ beta: false });
  const f = HS.buildFacts(HS.analyze({ y: 1990, m: 5, d: 14, time: { h: 8, mi: 30 } }), { topic: "love" });
  await p.reading(f);
  const sec = deepBlock(p.container)[0];
  if (!sec) {
    const id = DP.keysOf(f).keys[0].item;
    assert.ok(!deepFile(DP.fileOf(INDEX, "birthday", "th", "love")).items[id], "no block only when the file has no row for " + id);
    return;
  }
  assert.equal(sec.getAttribute("data-mode"), "free");
  assert.equal(sec.querySelectorAll("details").length, 0, "no other area");
  assert.equal(sec.querySelectorAll(".lq-deep-hooks").length, 0, "no hooks");
  const pts = sec.querySelectorAll(".lq-deep-points")[0];
  assert.ok(pts && pts.children.length === 1, "one teaser (no paid layer loaded: no caution test)");
  assert.doesNotMatch(sec.textContent, PRICE);
});

test("S10f relock1 (Fable note B): a card name the filters refuse as data text (ความตาย) still heads its block, from the page's own label", async () => {
  const love = deepFile(DP.fileOf(INDEX, "tarot", "th", "love"));
  const two = ["m13", "m00", "m01", "m02", "m03"].filter(id => love.items[id] && love.items[id].upright).slice(0, 2);
  assert.ok(two.includes("m13") || !love.items.m13, "test data: Death first when it has a row");
  const p = page({ filter: t => !/ความตาย/.test(t) });
  const f = tarotFacts(two.map(id => ({ id, rev: false })), "love");
  await p.reading(f);
  const sec = deepBlock(p.container)[0];
  assert.ok(sec, "drawn");
  const names = sec.querySelectorAll(".lq-deep-name").map(h => h.textContent);
  const want = two.map(id => f.items.find(it => it.id.endsWith("." + id)).label);
  assert.deepEqual(names, want, "every heading is the page's own card name, none empty");
  for (const n of names) assert.ok(n.trim().length > 0);
  assert.ok(!sec.querySelectorAll(".lq-deep-why, .lq-deep-points li, .lq-deep-time, .lq-deep-actions li, .lq-deep-hooks li").some(e => /ความตาย/.test(e.textContent)),
    "the library's own text still passes the filters (refused text is not shown)");
  const en = page({ lang: "en", files: { "index.json": JSON.stringify({ v: 1, files: { tarot: { en: { love: INDEX.files.tarot.th.love.replace("/th/", "/en/") } } } }),
    ["tarot/en/love.json"]: JSON.stringify({ ...love, lang: "en" }) } });
  await en.reading(f);
  const enNames = (deepBlock(en.container)[0] || { querySelectorAll: () => [] }).querySelectorAll(".lq-deep-name").map(h => h.textContent);
  assert.ok(!enNames.some(n => want.includes(n)), "not Thai page labels on a non-Thai reading");
});

/* ---------------- build-site (owner entry 170 item 3) ---------------- */
test("S11 build-site: the public site publishes deep/index.json and the area files, not the manifest; a customer bundle nothing under deep/", async () => {
  const B = await import(path.join(ROOT, "tools", "build-site.mjs"));
  const files = B.publishedFiles(ROOT);
  const deep = files.filter(f => f.startsWith("deep/"));
  assert.ok(deep.includes("deep/index.json"), "index published");
  for (const s of Object.keys(INDEX.files)) for (const l of Object.keys(INDEX.files[s])) for (const a of Object.keys(INDEX.files[s][l])) {
    assert.ok(deep.includes("deep/" + INDEX.files[s][l][a].replace(/\?.*$/, "")), s + "/" + l + "/" + a);
  }
  assert.ok(!deep.includes("deep/manifest.json"), "the manifest (rejected row ids) is not published");
  // relock2: the system segment as the owner-approved build-site pattern (entry 176: [a-z][a-z0-9]* for lek7)
  for (const f of deep) assert.match(f, /^deep\/(index\.json|[a-z][a-z0-9]*\/(th|en|zh)\/(overview|love|work|money|wellbeing|family|study)\.json)$/, f);
  assert.deepEqual(B.customerFiles(files).filter(f => f.startsWith("deep/")), [], "customer bundle: nothing under deep/");
  for (const f of ["deep/index.json", "deep/tarot/th/love.json"]) assert.equal(B.isDevOnly(f), true, f + " is public-site only");
});
