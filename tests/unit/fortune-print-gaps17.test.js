"use strict";
// tests/unit/fortune-print-gaps17.test.js — fortune-print relock17 (2026-12-05), coordinator after the Fable review of baa19510.
// Written before the fix; must fail on baa19510. Pure / source half (tests/e2e/fortune-print-gaps17.e2e.mjs drives the pages):
//   N4  a Thai name with SARA AM (ำ) or an NFD name, typed with two spaces or a tab, is off the card however the reading writes it
//       (ำ or ํ + า, one space or none, NFC or NFD); the OFF paper prints the neutral line; fortune-share.js exports the one
//       normaliser (normName) and fortune-print.js matches with the same folding
//   N1  one central reset: fortune-share.js has resetSnapshot() (exported), a render after the person's own submit / button
//       REPLACES the snapshot and no result on screen drops it; fortune-kit.js K.dropTick (next person, idle, kiosk) calls it and
//       drops the loader's copy; the loader keeps watching until the share module is there; the pages load the new versions
//   N1b the loader's copy of the fields is taken on every reading until the module is there (no disconnect after the first)
// Synthetic values only (no person).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const SP = require(path.join(ROOT, "fortune-share.js"));
const FP = require(path.join(ROOT, "fortune-print.js"));
const EMPTY = { birth: "", names: [], ages: [], typed: [], partner: [], free: [] };
const DEC = "ํา"; // ำ split (NFKC)

test("N4 SARA AM / NFD names with two spaces or a tab: off the card however written; the OFF paper prints the neutral line", () => {
  const bad = [];
  for (const [name, gists] of [
    ["น้ำฝน  ทดสอบqx", ["ฝ่ามือของคุณน้ำฝน ทดสอบqxมีเส้นหลัก", "ฝ่ามือของคุณน้ำฝนทดสอบqxมีเส้น", "ฝ่ามือของคุณน้" + DEC + "ฝน ทดสอบqxมีเส้น"]],
    ["น้ำฝน\tทดสอบqx", ["ใบหน้าของคุณน้ำฝน ทดสอบqx วันนี้", "ใบหน้าของคุณน้ำฝนทดสอบqx วันนี้"]],
    ["คำ  แก้วqx", ["ของคุณคำ แก้วqxวันนี้", "ของคุณค" + DEC + " แก้วqxวันนี้"]],
    ["น้" + DEC + "ฝน  ทดสอบqx", ["คุณน้ำฝน ทดสอบqx เด่นเรื่องงาน"]],
    ["José  Garcíaqx", ["Your face, José Garcíaqx, shows a calm brow.", "Your face, José Garcíaqx, shows a calm brow."]],
    ["José\tGarcíaqx", ["Your face, José Garcíaqx, shows a calm brow.", "Your face, josé garcíaqx, shows a calm brow."]],
  ]) {
    const per = Object.assign({}, EMPTY, { names: [name], free: [name] });
    for (const g of gists) {
      const lang = /^Your/.test(g) ? "en" : "th";
      const m = SP.cardModel({ page: "faceread", lang, gist: g, personal: per, include: { birth: false } });
      if (/ทดสอบqx|แก้วqx|garc[ií]|garcí/i.test(m.lines.join(" ").normalize("NFC"))) bad.push(`card ${JSON.stringify(name)}: ${m.lines.join(" | ")}`);
      if (FP.paperText(g, per, { lang }) !== FP.NEUTRAL[lang]) bad.push(`paper ${JSON.stringify(name)}: ${FP.paperText(g, per, { lang })}`);
    }
  }
  assert.ok(!bad.length, bad.join("\n"));
  assert.equal(typeof SP.normName, "function", "fortune-share.js exports normName");
  assert.equal(SP.normName("น้" + DEC + "ฝน\t ทดสอบQX​"), SP.normName("น้ำฝน ทดสอบqx"));
  assert.equal(SP.normName("José  GARCÍA"), SP.normName("josé garcía"));
  assert.match(SRC("fortune-print.js"), /const normT = [^\n]*\\u0E4D\\u0E32/, "fortune-print.js normT folds SARA AM like normName");
});

// relock18 (Fable NO on 2a72c751): the relock17 heuristics (a submit / click arming a replace, no result on screen dropping, the kiosk
// switch's K.dropTick resetting) are replaced by an explicit snapshot (the page's LQSnap() when it builds a reading) and an explicit
// reset (the page's next-person / idle LQSnapReset()); same number of checks, each as strict
test("N1 one central reset: resetSnapshot empties and never re-takes; a new reading replaces explicitly; nothing else drops; versions", () => {
  const s = SRC("fortune-share.js");
  assert.match(s, /api\.resetSnapshot = resetSnapshot/, "fortune-share.js exports resetSnapshot()");
  const i = s.indexOf("function resetSnapshot()");
  assert.ok(i > 0);
  const body = s.slice(i, s.indexOf("\n  }\n", i));
  assert.match(body, /SNAP = snapAdd\(null, \{\}\); taken = false;/, "resetSnapshot empties the snapshot, nothing re-taken");
  assert.match(body, /LQShareSnap0 = null/, "and the loader's copy");
  const w = s.slice(s.indexOf("function watchResults()"), s.indexOf("function linkOf()"));
  assert.match(s, /api\.snapshotNow = [^\n]*takeNow\(null, !!\(o && o\.add\)\)/, "a new reading is taken by the page explicitly (replace, or add)");
  assert.match(w, /new MutationObserver\(ms => \{\n\s*if \(taken\) return;/, "the render fallback never replaces a snapshot");
  assert.doesNotMatch(w, /resetSnapshot\(\)|addEventListener\("(?:submit|click)"/, "no automatic drop, no submit / click arming");
  const k = SRC("fortune-kit.js");
  const d = /K\.dropTick = function \(\) \{[^\n]*\};/.exec(k);
  assert.ok(d, "K.dropTick");
  assert.doesNotMatch(d[0], /resetSnapshot|LQSnapReset/, "K.dropTick (the kiosk switch) keeps the reading's snapshot (G4)");
  assert.doesNotMatch(d[0], /LQShareSnap0/, "K.dropTick keeps the loader's copy");
  for (const p of ["zodiac", "astro", "dream", "iching"]) {
    const m = /fortune-kit\.js\?v=(\d+)/.exec(SRC(p + ".html"));
    assert.ok(m && +m[1] > 21, p + ".html loads fortune-kit.js above v21: " + (m && m[0]));
  }
});

test("N1b the loader takes its copy of the fields on every reading until the share module is there; it loads fortune-share.js above v25", () => {
  for (const f of ["fortune-notice.js", "fortune-read.js"]) {
    const s = SRC(f);
    const m = /\/\* BEGIN fortune-share loader \*\/[\s\S]*?\/\* END fortune-share loader \*\//.exec(s);
    assert.ok(m, f + " loader block");
    assert.doesNotMatch(m[0], /\{ mo\.disconnect\(\); (?:if \(!w\.LQShareSnap0\) )?keep\(\); go\(\); return; \}/, f + ": no disconnect after the first reading");
    assert.match(m[0], /if \(w\.LQShare\) \{ mo\.disconnect\(\); return; \}/, f + ": disconnects once the module is there");
    const v = /fortune-share\.js\?v=(\d+)/.exec(m[0]);
    assert.ok(v && +v[1] > 26, f + " loads fortune-share.js above v26");
  }
  for (const [p, f, old] of [["zodiac", "fortune-read.js", 50], ["fortune", "fortune-notice.js", 27]]) {
    const m = new RegExp(f.replace(".", "\\.") + "\\?v=(\\d+)").exec(SRC(p + ".html"));
    assert.ok(m && +m[1] > old, p + ".html loads " + f + " above v" + old + ": " + (m && m[0]));
  }
});
