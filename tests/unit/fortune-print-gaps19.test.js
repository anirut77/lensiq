"use strict";
// tests/unit/fortune-print-gaps19.test.js — fortune-print relock19 (2026-12-05), coordinator after the Fable review of df19b9a6.
// Written before the fix; must fail on df19b9a6. Pure / source half (tests/e2e/fortune-print-gaps19.e2e.mjs drives the pages):
//   X3  ON: the names / birth the reading uses (its snapshot) print on the card and the paper header even when the reading text
//       does not hold the name; a name typed after it is not added (only a re-told reading takes the new one)
//   X1 / X2 / X5  every path that builds or re-composes a reading from the page's data takes the snapshot (report language,
//       fengshui kua / again / language, horoscope after show(), face / palm re-told, planner), every again / back path resets it
//   W   the shared-device consent withdrawal (relock17 N1, K.dropTick) drops the snapshot with the reading: a reading left on
//       screen is taken off and print / share stay off until the next reading; the kiosk switch keeps the reading (clears the
//       tick only); the pages load the changed scripts above their df19b9a6 versions
// Synthetic values only (no person).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const SP = require(path.join(ROOT, "fortune-share.js"));
const A = "ทองดีqx", B = "มานีzz";

test("X3 ON: the reading's own name prints although its text does not hold it; personal().shown is the reading's (its snapshot)", () => {
  const per = { birth: "", names: [A], ages: [], typed: [], partner: [], free: [A], shown: { name: A, names: [A], birth: "" } };
  for (const [lang, gist] of [["th", "ใบหน้าของคุณบ่งบอกความมุ่งมั่น"], ["en", "Your face shows a calm brow."], ["zh", "你的面相显示沉稳。"]]) {
    const on = SP.cardModel({ page: "faceread", lang, gist, personal: per, include: { birth: true } });
    assert.deepEqual(on.names, [A], lang + ": ON card names: the reading's nickname");
    assert.ok(on.text.includes(A), lang + ": ON card text holds it: " + on.text);
    const off = SP.cardModel({ page: "faceread", lang, gist: gist + " " + A, personal: per, include: { birth: false } });
    assert.ok(!off.text.includes(A) && !off.names.length, lang + ": OFF card: no name: " + off.text);
  }
  const s = SRC("fortune-share.js");
  const po = s.slice(s.indexOf("const personalOf = () => {"), s.indexOf("function watchResults()"));
  assert.match(po, /u\.shown = taken && ONS \? \{ name: ONS\.names\[0\] \|\| "", names: ONS\.names\.slice\(\), birth: ONS\.birth \}/, "ON: the snapshot's names / birth (ONS)");
  assert.doesNotMatch(po, /innerText|textContent/, "not filtered by the reading text (X3)");
  const sn = s.slice(s.indexOf("function snapNow("), s.indexOf("api.snapshotNow"));
  assert.match(sn, /ONS = fresh \|\| !ONS \? \{ names: nm, birth: b \} : again \? \{ names: nm, birth: b \|\| ONS\.birth \} : \{ names: uniqS\(ONS\.names\.concat\(nm\)\), birth: ONS\.birth \|\| b \};/,
    "a new reading: its values; re-told: the values it now uses (G5 " + B + "); a partner: added");
  assert.match(sn, /SNAP = snapAdd\(fresh \? null : SNAP, live\);/, "OFF keeps every value one reading has used");
});

test("X1 / X2 / X5 every build / re-composition takes the snapshot, every again / back resets it", () => {
  const bad = [];
  const at = (f, re, what) => { if (!re.test(SRC(f))) bad.push(f + ": " + what); };
  at("report.js", /var r = build\(\); if \(r\.rep\) \{ st\.last = r\.rep; if \(W\.LQSnap\) W\.LQSnap\(\{ again: true \}\); renderReport\(r\.rep\);/, "the language re-composes from the fields: again (X1)");
  at("fengshui.js", /msg\.classList\.add\("err"\); return; \}\n\s*if \(window\.LQSnap\) window\.LQSnap\(\{ again: true \}\);/, "the kua form, after its checks (X2)");
  at("fengshui.js", /state\.lastFacts = facts;\n\s*if \(window\.LQSnap\) window\.LQSnap\(again \? \{ again: true \} : undefined\);/, "a reading; again on a re-read / the language (X2)");
  at("horoscope.js", /try \{ show\(HS\.analyze\(inp\)\); if \(window\.LQSnap\) window\.LQSnap\(\); \} catch/, "after show(): the fields it fills are this reading's (X5)");
  at("faceread.js", /nickname: \$\("#frNick"\)\.value, age: current\.age \}\); if \(window\.LQSnap\) window\.LQSnap\(\{ again: true \}\);/, "re-told with the nickname as it is now: again");
  at("palm.js", /compare: S\.cmpFirst [^\n]*\n\s*if \(window\.LQSnap\) window\.LQSnap\(\{ again: true \}\);/, "re-told with the nickname as it is now: again");
  at("planner.js", /st\.res = P\.plan\(f\); if \(window\.LQSnap\) window\.LQSnap\(\);/, "the planner's reading (X5)");
  at("planner.js", /\$\("#plAgain"\)\.addEventListener\("click", function \(\) \{ if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/, "the planner's again (X5)");
  at("tarot.js", /function resetTarot\(\) \{\n\s*if \(window\.LQSnapReset\) window\.LQSnapReset\(\);/, "tarot again / back (X5)");
  for (const f of ["fortune-notice.js", "fortune-read.js"]) {
    at(f, /w\.LQSnap = \(\/\*\* @type \{any\} \*\/ o\) => \{ w\.LQSnapHooked = true;[^\n]*o && \(o\.add \|\| o\.again\) && Array\.isArray\(w\.LQShareSnap0\) \? w\.LQShareSnap0\.concat\(\[\[null, o\.add \? "add" : "again"\]\]\)/, "the loader keeps an again / add part before the module is there");
    at(f, /w\.LQSnapReset = \(\) => \{ w\.LQSnapHooked = true;/, "the page has hooks");
  }
  assert.ok(!bad.length, bad.join("\n"));
});

test("W the consent withdrawal drops the snapshot with the reading; the kiosk switch keeps it; versions", () => {
  const s = SRC("fortune-share.js"), kit = SRC("fortune-kit.js");
  assert.match(s, /function allowed\(doc\) \{\n\s*if \(WITHDRAWN\) return false;/, "no print / share while the reading on screen has no snapshot");
  const r0 = s.indexOf("function resetSnapshot()"), r = s.slice(r0, s.indexOf("api.resetSnapshot = resetSnapshot", r0));
  assert.match(r, /setTimeout\(\(\) => \{ if \(taken \|\| !P \|\| !was\.some\(x => vis\(q\(x\)\)\)\) return; WITHDRAWN = true;/, "the reading still on screen after the reset: withdrawn");
  assert.match(r, /if \(e && was\.includes\(r\.root\) && \/\^#\[\\w-\]\+\$\/\.test\(r\.root\) && vis\(e\)\) e\.hidden = true;/, "and taken off the screen (that reading only)");
  assert.match(s, /taken = true; armed = false; parked = null; WITHDRAWN = false;/, "until the next reading");
  const k = /K\.dropTick = function \(\) \{[^\n]*\};/.exec(kit);
  assert.ok(k && /resetSnapshot\(\)/.test(k[0]) && /LQShareSnap0 = null/.test(k[0]), "K.dropTick drops the snapshot (relock17 N1)");
  const set = kit.slice(kit.indexOf("function set(v) {"), kit.indexOf("tg.addEventListener"));
  assert.ok(set.length > 50 && !/dropTick\(\)/.test(set) && /tickOnly\(\)/.test(set), "the kiosk switch clears the tick only (G4)");
  const bad = [];
  for (const [page, file, old] of [["horoscope", "horoscope", 32], ["faceread", "faceread", 33], ["palm", "palm", 40], ["fengshui", "fengshui", 20], ["report", "report", 21],
    ["tarot", "tarot", 24], ["planner", "planner", 8], ["zodiac", "fortune-kit", 22], ["astro", "fortune-kit", 22], ["lifegraph", "fortune-kit", 22], ["zodiac", "fortune-read", 51],
    ["report", "fortune-read", 51], ["fortune", "fortune-notice", 28], ["planner", "fortune-notice", 28]]) {
    const m = new RegExp("[\"/]" + file.replace(/[.-]/g, "\\$&") + "\\.js\\?v=(\\d+)").exec(SRC(page + ".html"));
    if (!m || +m[1] <= old) bad.push(page + ".html loads " + file + ".js " + (m ? "v" + m[1] : "unversioned") + ", not above v" + old);
  }
  for (const f of ["fortune-notice.js", "fortune-read.js"]) { const v = /fortune-share\.js\?v=(\d+)/.exec(SRC(f)); if (!v || +v[1] <= 27) bad.push(f + " loads fortune-share.js not above v27"); }
  assert.ok(!bad.length, bad.join("\n"));
});
