"use strict";
// tests/unit/fortune-print-gaps20.test.js — fortune-print relock20 (2026-12-05), owner inbox entry 76 item 1 (option (a)):
// relock19 supersedes relock18. This file is the successor of tests/unit/fortune-print-gaps18.test.js (73f64aa5, relock18), which
// is retired in evals-locks/fortune-print.sha256; its relock18 copy stays untouched in ~/LENSIQ-field/evals/fortune-print/relock18/.
// Every relock18 unit assert is carried here, byte-for-byte where it does not contradict relock17 N1 / relock19 X3; the ones that
// do are replaced by the relock17 / relock19 direction (each named below; the opposite direction is locked in gaps17 / gaps19):
//   G5  as relock18 (unchanged)
//   S1  the page takes the snapshot when it builds a reading, after its checks (unchanged for 12 pages; horoscope: after show(),
//       relock19 X5; fengshui: a re-word / language re-read takes it AGAIN (adds, never replaces), relock19 X2)
//   S2  resetSnapshot empties and never re-takes (unchanged); the render observer never replaces a taken snapshot (unchanged in
//       meaning: "if (taken) ... return" before the observer's own take); the personal() union / the reading's own birth / shown
//       (unchanged in meaning, ONS = the reading's names / birth, relock19 X3); the idle reset runs the page's reset (unchanged).
//       Replaced (contradict relock17 N1, owner option (a)): "K.dropTick does not touch the snapshot" -> gaps17 N1 (dropTick resets
//       it) + gaps19 W (the reading goes with it, the kiosk switch keeps it); "no submit arming" -> a submit arms a replace ONLY on
//       a page without build hooks (hooked pages say it themselves); "nothing on screen drops it" -> gaps17 N1 (no result drops it)
//       + here: it is parked for the same reading only (restored only for that reading)
//   S3  the loader's two hooks (now also mark the page as hooked) and its render copy only when the page took none
//   V   as relock18 (unchanged)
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

test("S1 / S2 fortune-share.js: explicit snapshot, explicit reset, the render observer never replaces one (relock17 N1 direction)", () => {
  const s = SRC("fortune-share.js");
  const sec = s.slice(s.indexOf("let SNAP = snapAdd(null, {}), ONS = null, parked = null;"), s.indexOf("function linkOf()"));
  assert.ok(sec.length > 200, "one snapshot (SNAP), the reading's own names / birth (ONS) and its taken flag");
  assert.match(sec, /let taken = false, armed = false,/, "the taken flag");
  assert.match(sec, /api\.snapshotNow = \(\/\*\* @type \{any\} \*\/ o\) => snapNow\(null, !\(o && \(o\.add \|\| o\.again\)\), !!\(o && o\.again\)\);/,
    "LQShare.snapshotNow: replace, or add (a partner form / a re-composition)");
  const r = sec.slice(sec.indexOf("function resetSnapshot()"), sec.indexOf("api.resetSnapshot"));
  assert.match(r, /SNAP = snapAdd\(null, \{\}\); ONS = null; parked = null; taken = false; armed = false;/, "resetSnapshot empties");
  assert.doesNotMatch(r, /takeNow|snapNow|liveOf/, "resetSnapshot never re-takes from the fields");
  const w = sec.slice(sec.indexOf("function watchResults()"));
  const ck = w.slice(w.indexOf("const check = () => {"), w.indexOf("};\n    check();"));
  assert.ok(ck.length > 100, "the render check");
  const iTaken = ck.indexOf("if (taken) {"), iTake = ck.lastIndexOf("snapNow(null, true); check();");
  assert.ok(iTaken > 0 && iTake > iTaken && /if \(taken\) \{[^\n]*return; \}/.test(ck), "a taken snapshot returns before the observer's own take: the render observer never replaces one");
  assert.match(ck, /if \(armed && !hooked\(\)\)/, "a submit arms a replace only on a page without build hooks (relock17 N1, limited)");
  assert.match(w, /doc\.addEventListener\("submit", \(\) => \{ if \(!hooked\(\)\) armed = true; \}, true\);/, "a page with build hooks is never armed by a submit");
  assert.doesNotMatch(sec, /addEventListener\("(?:click|pointerdown)"|visibilitychange/, "no click / visibility heuristics");
  assert.match(ck, /if \(!anyResult\(\)\) \{ if \(was && taken && !WITHDRAWN\) \{ const p = \{ snap: SNAP, ons: ONS, fp: fp\(\), roots: ROOTS \}; resetSnapshot\(\); parked = p; \}/,
    "no result on screen drops the snapshot (relock17 N1) and parks it");
  assert.match(ck, /if \(parked && \(hooked\(\) \|\| parked\.fp === fp\(\)\)\) \{ SNAP = parked\.snap; ONS = parked\.ons;/, "restored only for the same reading");
  const po = s.slice(s.indexOf("const personalOf = () => {"), s.indexOf("function watchResults()"));
  assert.match(po, /u = personalUnion\(live, SNAP\), b0 = taken && ONS \? ONS\.birth : ""/, "personal(): the union (OFF scrub)");
  assert.match(po, /if \(b0 && u\.birth !== b0\) \{[^\n]*u\.birth = b0; \}/, "the birth is the reading's own once taken (a failed submit's half date is not)");
  assert.match(po, /u\.shown = taken && ONS \? \{ name: ONS\.names\[0\] \|\| "", names: ONS\.names\.slice\(\), birth: ONS\.birth \}/, "plus what the reading shows (ON)");
  assert.match(po, /return u;/, "personal() returns it");
  assert.match(SRC("fortune-kit.js"), /dropTick\(\); o\.reset\(\);/, "the idle reset runs the page's own reset (which drops it)");
});

test("S1 / S2 the pages: LQSnap() where a reading is built after the checks, LQSnapReset() in the next-person / idle reset", () => {
  const bad = [];
  const at = (f, re, what) => { const m = re.exec(SRC(f)); if (!m) bad.push(f + ": " + what); return m; };
  // build: the hook comes after the page's own check returned (a failed submit never reaches it) and before the result is drawn
  at("zodiac.js", /else \{ st\.msg = [^\n]*return; \}\n\s*if \(window\.LQSnap\) window\.LQSnap\(\);[^\n]*\n\s*showYear\(\);/, "LQSnap after the checks, before showYear()");
  at("zodiac.js", /st\.pair = ZD\.compat\([^\n]*\); if \(window\.LQSnap\) window\.LQSnap\(\{ add: true \}\);/, "the pair form adds");
  // relock19 X5: after show() (the fields show() fills are then this reading's); still after the checks, inside the same try
  at("horoscope.js", /if \(dt\.err\) \{ err\.textContent = dt\.err; return; \}[\s\S]{0,600}try \{ show\(HS\.analyze\(inp\)\); if \(window\.LQSnap\) window\.LQSnap\(\); \}/, "LQSnap after the checks, after show()");
  at("horoscope.js", /if \(window\.LQSnap\) window\.LQSnap\(\{ add: true \}\);\n\s*lastPartner = /, "the partner form adds");
  at("lifecal-ui.js", /if \(b\.err\) \{[^\n]*return; \}\n\s*st\.b = b; compute\(\); if \(window\.LQSnap\) window\.LQSnap\(\); render\(true\);/, "LQSnap after the checks and compute()");
  at("faceread.js", /current = \{ cv: cv[^\n]*narr: null \}; if \(window\.LQSnap\) window\.LQSnap\(\);/, "LQSnap when the reading is made");
  at("palm.js", /S\.result = R;[^\n]*\n\s*if \(window\.LQSnap\) window\.LQSnap\(\);/, "LQSnap when the reading is made");
  at("numbers.js", /if \(r\.error\) \{[^\n]*return; \}\n\s*if \(window\.LQSnap\) window\.LQSnap\(\);[^\n]*\n\s*hideResults\(\); current = r;/, "LQSnap after the checks");
  // relock19 X2: a new reading replaces; a re-word / language re-read takes it again ({ again }: adds, never replaces)
  at("fengshui.js", /state\.lastFacts = facts;\n\s*if \(window\.LQSnap\) window\.LQSnap\(again \? \{ again: true \} : undefined\);/, "LQSnap on a new reading; a re-word adds");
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
    assert.match(m[0], /w\.LQSnap = \(\/\*\* @type \{any\} \*\/ o\) => \{ w\.LQSnapHooked = true; const S = w\.LQShare; if \(S && S\.snapshotNow\) S\.snapshotNow\(o\); else \{/, f + ": LQSnap -> snapshotNow, or the loader's copy");
    assert.match(m[0], /w\.LQSnapReset = \(\) => \{ w\.LQSnapHooked = true; const S = w\.LQShare; if \(S && S\.resetSnapshot\) S\.resetSnapshot\(\); w\.LQShareSnap0 = null; \};/, f + ": LQSnapReset drops both");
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
