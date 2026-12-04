"use strict";
// tests/unit/fortune-print-gaps18.test.js — fortune-print relock18 (2026-12-05), coordinator after the Fable review of 2a72c751
// ("stop patching heuristics; redesign once, simply"). Written before the fix; must fail on 2a72c751. Pure / source half
// (tests/e2e/fortune-print-gaps18.e2e.mjs drives the pages):
//   S1  the snapshot is taken EXPLICITLY by the page when it builds a reading from the person's submitted data, after its checks
//       pass (LQSnap() -> LQShare.snapshotNow), never by a field, tab, chip, re-word, kiosk switch or K.dropTick; a failed submit
//       returns before the hook (G1-G4)
//   S2  it is dropped ONLY by the page's own next-person / idle reset (LQSnapReset -> resetSnapshot: empty, never re-taken); the
//       render observer only takes one when there is none, never replaces one; no submit / click arming, no automatic drop
//   S3  the loader (fortune-notice.js / fortune-read.js) has the two hooks before the module is there; its first-render copy
//       only when the page took none
//   G5  ON (include on): the card and the paper header hold the name the reading on screen holds (personal().shown), not a union
//       of every name typed; the birth is the reading's own
//   V   the pages load the changed scripts above their 2a72c751 versions
// Synthetic values only (no person).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const SP = require(path.join(ROOT, "fortune-share.js"));
const A = "ทองดีqx", B = "มานีzz";

test("G5 ON card: only the name the reading holds (personal().shown), the reading's own birth; OFF still drops every name", () => {
  const per = { birth: "3 ก.ย. 2540", names: [B, A], ages: [], typed: [], partner: [], free: [B, A],
    shown: { name: B, names: [B], birth: "15 พ.ค. 2533 07:30" } };
  const gist = "ดวงของคุณ" + B + "วันนี้เด่นเรื่องงาน";
  const on = SP.cardModel({ page: "faceread", lang: "th", gist, personal: per, include: { birth: true } });
  assert.deepEqual(on.names, [B], "ON card names: the reading's name only");
  assert.ok(!on.text.includes(A), "ON card text has no name the reading does not hold: " + on.text);
  assert.ok(on.birthLine && on.birthLine.includes("15 พ.ค. 2533 07:30"), "ON birth line is the reading's own: " + on.birthLine);
  const none = SP.cardModel({ page: "faceread", lang: "en", gist: "Your face today", personal: Object.assign({}, per, { shown: { name: "", names: [], birth: "" } }), include: { birth: true } });
  assert.deepEqual(none.names, [], "ON card with no name in the reading: no name");
  assert.equal(none.birthLine, null, "ON card with no birth in the reading: no birth line");
  const off = SP.cardModel({ page: "faceread", lang: "th", gist, personal: per, include: { birth: false } });
  assert.ok(!off.text.includes(A) && !off.text.includes(B) && !off.names.length, "OFF card: no name at all: " + off.text);
  const fp = SRC("fortune-print.js");
  assert.match(fp, /name: !o\.include \? "" : per\.shown \? per\.shown\.name/, "the ON paper header: the reading's name (per.shown)");
  assert.match(fp, /birth: !o\.include \? "" : per\.shown \? per\.shown\.birth/, "the ON paper header: the reading's birth (per.shown)");
});

test("S1 / S2 fortune-share.js: explicit snapshot, explicit reset, the render observer only when there is none", () => {
  const s = SRC("fortune-share.js");
  const sec = s.slice(s.indexOf("let SNAP = snapAdd(null, {}), taken = false;"), s.indexOf("function linkOf()"));
  assert.ok(sec.length > 200, "one snapshot (SNAP) and its taken flag");
  assert.match(sec, /api\.snapshotNow = \(\/\*\* @type \{any\} \*\/ o\) => takeNow\(null, !!\(o && o\.add\)\);/, "LQShare.snapshotNow: replace, or add (a partner form)");
  const r = sec.slice(sec.indexOf("function resetSnapshot()"), sec.indexOf("api.resetSnapshot"));
  assert.match(r, /SNAP = snapAdd\(null, \{\}\); taken = false;/, "resetSnapshot empties");
  assert.doesNotMatch(r, /takeNow|snapNow|liveOf/, "resetSnapshot never re-takes from the fields");
  const w = sec.slice(sec.indexOf("function watchResults()"));
  assert.match(w, /if \(!taken && anyResult\(\)\) takeNow\(null, false\);/, "a result already on screen when the module arrives: taken once, if none");
  assert.match(w, /new MutationObserver\(ms => \{\n\s*if \(taken\) return;/, "the render observer never replaces a snapshot");
  assert.doesNotMatch(sec, /armed|addEventListener\("(?:submit|click|pointerdown)"|visibilitychange/, "no arming, no event heuristics");
  assert.doesNotMatch(w, /resetSnapshot\(\)/, "nothing on screen drops the snapshot by itself");
  const po = s.slice(s.indexOf("const personalOf = () => {"), s.indexOf("function watchResults()"));
  assert.match(po, /u = personalUnion\(live, SNAP\), b0 = taken && SNAP\.births\.length \? SNAP\.births\[0\] : ""/, "personal(): the union (OFF scrub)");
  assert.match(po, /if \(b0 && u\.birth !== b0\) \{[^\n]*u\.birth = b0; \}/, "the birth is the reading's own once taken (a failed submit's half date is not)");
  assert.match(po, /u\.shown = shownOf\(live\); return u;/, "plus what the reading shows (ON)");
  const k = /K\.dropTick = function \(\) \{[^\n]*\};/.exec(SRC("fortune-kit.js"));
  assert.ok(k && !/Snap|snapshot/i.test(k[0]), "K.dropTick (also the kiosk switch) does not touch the snapshot (G4)");
  assert.match(SRC("fortune-kit.js"), /dropTick\(\); o\.reset\(\);/, "the idle reset runs the page's own reset (which drops it)");
});

test("S1 / S2 the pages: LQSnap() where a reading is built after the checks, LQSnapReset() in the next-person / idle reset", () => {
  const bad = [];
  const at = (f, re, what) => { const m = re.exec(SRC(f)); if (!m) bad.push(f + ": " + what); return m; };
  // build: the hook comes after the page's own check returned (a failed submit never reaches it) and before the result is drawn
  at("zodiac.js", /else \{ st\.msg = [^\n]*return; \}\n\s*if \(window\.LQSnap\) window\.LQSnap\(\);[^\n]*\n\s*showYear\(\);/, "LQSnap after the checks, before showYear()");
  at("zodiac.js", /st\.pair = ZD\.compat\([^\n]*\); if \(window\.LQSnap\) window\.LQSnap\(\{ add: true \}\);/, "the pair form adds");
  at("horoscope.js", /if \(dt\.err\) \{ err\.textContent = dt\.err; return; \}[\s\S]{0,400}try \{ var R0 = HS\.analyze\(inp\); if \(window\.LQSnap\) window\.LQSnap\(\); show\(R0\); \}/, "LQSnap after HS.analyze, before show()");
  at("horoscope.js", /if \(window\.LQSnap\) window\.LQSnap\(\{ add: true \}\);\n\s*lastPartner = /, "the partner form adds");
  at("lifecal-ui.js", /if \(b\.err\) \{[^\n]*return; \}\n\s*st\.b = b; compute\(\); if \(window\.LQSnap\) window\.LQSnap\(\); render\(true\);/, "LQSnap after the checks and compute()");
  at("faceread.js", /current = \{ cv: cv[^\n]*narr: null \}; if \(window\.LQSnap\) window\.LQSnap\(\);/, "LQSnap when the reading is made");
  at("palm.js", /S\.result = R;[^\n]*\n\s*if \(window\.LQSnap\) window\.LQSnap\(\);/, "LQSnap when the reading is made");
  at("numbers.js", /if \(r\.error\) \{[^\n]*return; \}\n\s*if \(window\.LQSnap\) window\.LQSnap\(\);[^\n]*\n\s*hideResults\(\); current = r;/, "LQSnap after the checks");
  at("fengshui.js", /state\.lastFacts = facts;\n\s*if \(!again\) if \(window\.LQSnap\) window\.LQSnap\(\);/, "LQSnap on a new reading, not a re-word");
  at("astro.js", /if \(inp\.err\) return;\n\s*var C0 = AS\.chart\(inp\); if \(window\.LQSnap\) window\.LQSnap\(\);[^\n]*\n\s*showChart\(C0\);/, "LQSnap after the checks");
  const rp = SRC("report.js").match(/if \(W\.LQSnap\) W\.LQSnap\(\);[^\n]*\n?\s*renderReport\(r\.rep\);/g) || [];
  if (rp.length !== 2) bad.push("report.js: LQSnap before both renderReport(r.rep) (free / sample and paid): " + rp.length);
  at("tarot.js", /current = \{ kind: "tarot"[^\n]*\n\s*if \(window\.LQSnap\) window\.LQSnap\(\);/, "LQSnap when the spread is read");
  at("iching.js", /st\.cast = c; if \(window\.LQSnap\) window\.LQSnap\(\);/, "LQSnap when the cast is read");
  at("dream.js", /if \(!quiet && window\.LQSnap\) window\.LQSnap\(\);/, "LQSnap on a new reading, not the language re-draw");
  // reset: the page's own next-person control and the kiosk idle reset
  for (const [f, re] of [["zodiac.js", /function resetYear\(\) \{ if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/], ["horoscope.js", /function reset\(\) \{\n[^\n]*\n\s*if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/],
    ["lifecal-ui.js", /\$\("#lcAgain"\)\.addEventListener\("click", function \(\) \{ if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/], ["faceread.js", /function reset\(\) \{ if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/],
    ["palm.js", /function reset\(\) \{\n\s*if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/], ["numbers.js", /function reset\(\) \{\n\s*if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/],
    ["fengshui.js", /function resetAll\(\) \{\n\s*if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/], ["astro.js", /function reset\(\) \{ if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/],
    ["iching.js", /function reset\(\) \{\n\s*if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/], ["dream.js", /function reset\(\) \{\n\s*if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/],
    ["tarot.js", /function resetAll\(\) \{\n\s*if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/]]) at(f, re, "LQSnapReset in the next-person / idle reset");
  assert.ok(!bad.length, bad.join("\n"));
});

test("S3 the loader: LQSnap / LQSnapReset before the module is there; its render copy only when the page took none", () => {
  for (const f of ["fortune-notice.js", "fortune-read.js"]) {
    const m = /\/\* BEGIN fortune-share loader \*\/[\s\S]*?\/\* END fortune-share loader \*\//.exec(SRC(f));
    assert.ok(m, f + " loader block");
    assert.match(m[0], /w\.LQSnap = \(\/\*\* @type \{any\} \*\/ o\) => \{ const S = w\.LQShare; if \(S && S\.snapshotNow\) S\.snapshotNow\(o\); else \{/, f + ": LQSnap -> snapshotNow, or the loader's copy");
    assert.match(m[0], /w\.LQSnapReset = \(\) => \{ const S = w\.LQShare; if \(S && S\.resetSnapshot\) S\.resetSnapshot\(\); w\.LQShareSnap0 = null; \};/, f + ": LQSnapReset drops both");
    assert.match(m[0], /if \(w\.LQShare\) \{ mo\.disconnect\(\); return; \} if \(!w\.LQShareSnap0\) keep\(\); go\(\); return; \}/, f + ": the render copy only when there is none");
    const v = /fortune-share\.js\?v=(\d+)/.exec(m[0]);
    assert.ok(v && +v[1] > 26, f + " loads fortune-share.js above v26");
  }
});

test("V the pages load the changed scripts above their 2a72c751 versions", () => {
  const bad = [];
  for (const [page, file, old] of [["zodiac", "zodiac", 16], ["horoscope", "horoscope", 31], ["bazi", "lifecal-ui", 12], ["lifegraph", "lifecal-ui", 12], ["faceread", "faceread", 32],
    ["palm", "palm", 39], ["numbers", "numbers", 14], ["fengshui", "fengshui", 19], ["astro", "astro", 17], ["report", "report", 20], ["iching", "iching", 21], ["dream", "dream", 14],
    ["tarot", "tarot", 23], ["zodiac", "fortune-kit", 21], ["astro", "fortune-kit", 21], ["zodiac", "fortune-read", 50], ["fortune", "fortune-notice", 27]]) {
    const m = new RegExp("[\"/]" + file.replace(/[.-]/g, "\\$&") + "\\.js\\?v=(\\d+)").exec(SRC(page + ".html"));
    if (!m || +m[1] <= old) bad.push(page + ".html loads " + file + ".js " + (m ? "v" + m[1] : "unversioned") + ", not above v" + old);
  }
  assert.ok(!bad.length, bad.join("\n"));
});
