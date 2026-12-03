"use strict";
// tests/unit/booth-idle-1204.test.js — owner decision (inbox 63 item 5, approved under entry 37), 2026-12-04.
// Entering ANY fortune page with ?booth or ?kiosk turns on the page's kiosk mode, so the existing idle timer and reset run
// (kiosk mode clears the consent tick and the reading after idle). Personal devices (no ?booth / ?kiosk) are unchanged.
// LENSIQ_SHARED_DEVICE stays per booth config (never site-wide). No network, no real AI call.
//   1  every page script with a kiosk mode enters it from the address (palm, faceread, numbers, fengshui, tarot, horoscope, fortune-kit
//      for astro / dream / iching / zodiac); one address pattern, the same one FortuneAI.sharedDevice() uses
//   2  the pattern: ?booth, ?kiosk (also with a value / among other params) match; ?boothx, ?kioskx, nothing do not
//   3  fortune-kit K.kiosk(): ?booth and ?kiosk enter kiosk, the idle timeout runs reset() and drops the consent tick; no param = nothing
//   4  tarot / horoscope: reset paths and setKiosk drop the unused consent tick (one tick = one reading)
//   5  palm does not open the camera by itself from the address (no permission prompt on page load)
//   6  CONFIG-NOTES: open point closed, pages listed; ?v= one per script, above the old one
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync, readdirSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const read = f => readFileSync(join(ROOT, f), "utf8");
const URL_RE_SRC = String.raw`/[?&](?:kiosk|booth)(?:[=&#]|$)/`;
const PAGES = [["palm.js", "pl-kiosk"], ["faceread.js", "fr-kiosk"], ["numbers.js", "nm-kiosk"], ["fengshui.js", "fs-kiosk"],
  ["tarot.js", "tr-kiosk"], ["horoscope.js", "hs-kiosk"]];

test("1 every kiosk page enters kiosk mode from ?booth / ?kiosk, after setKiosk is defined", () => {
  for (const [file] of PAGES) {
    const src = read(file);
    const def = src.indexOf("function setKiosk(");
    assert.ok(def > 0, file + " has setKiosk");
    const m = src.match(/if \((\/\[\?&\]\(\?:kiosk\|booth\)\(\?:\[=&#\]\|\$\)\/)\.test\(String\(location\.search \|\| ""\)\)\) (?:\{ kioskFromUrl = true; )?setKiosk\(true\)/);
    assert.ok(m, file + " enters kiosk mode from the address with the shared pattern");
    assert.equal(m[1], URL_RE_SRC, file + " uses the same pattern as fortune-ai.js sharedDevice()");
    assert.ok(src.indexOf(m[0]) > def, file + " calls it after setKiosk is defined (and after the fullscreenchange listener)");
  }
  const fk = read("fortune-kit.js");
  assert.ok(fk.includes("if (" + URL_RE_SRC + ".test(location.search)) set(true);"), "fortune-kit K.kiosk enters kiosk from ?booth and ?kiosk");
  assert.doesNotMatch(fk, /\[\?&\]kiosk\\b/, "the old kiosk-only pattern is gone");
  assert.ok(read("fortune-ai.js").includes("kiosk|booth)(?:[=&#]|$)"), "sharedDevice() pattern unchanged");
});

test("2 the address pattern: ?booth and ?kiosk match, look-alikes and nothing do not", () => {
  const re = eval(URL_RE_SRC);
  for (const s of ["?booth", "?kiosk", "?kiosk=1", "?a=1&booth", "?booth=1&x=2", "?x=1&kiosk#top", "?booth#a"]) assert.ok(re.test(s), s);
  for (const s of ["", "?", "?boothx", "?kioskx", "?mybooth", "?a=booth", "?lang=th"]) assert.ok(!re.test(s), JSON.stringify(s));
});

function kitRun(search, { busy = true, idleMs = 20 } = {}) {
  const log = [];
  const el = (id) => ({ id, hidden: false, textContent: "", attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener() {} });
  const els = { tg: el("tg"), ex: el("ex"), idle: el("idle") };
  const cls = new Set();
  const body = { classList: { contains: c => cls.has(c), toggle: (c, v) => { v ? cls.add(c) : cls.delete(c); } } };
  const document = {
    body, documentElement: {}, fullscreenElement: null, addEventListener() {}, getElementById: id => els[id],
    querySelector: () => null, createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} })
  };
  const win = {
    document, console, setTimeout, clearTimeout, setInterval, clearInterval, scrollTo() {}, addEventListener() {},
    location: { search }, localStorage: { getItem: () => null, setItem() {} },
    FortuneAI: { clearSharedTick() { log.push("tick"); } }
  };
  win.window = win; win.root = win;
  const ctx = vm.createContext(win);
  vm.runInContext(read("fortune-kit.js"), ctx);
  const k = win.FortuneKit.kiosk({ toggle: "tg", exit: "ex", idle: "idle", busy: () => busy, reset: () => log.push("reset"), idleMs });
  return { k, log, cls, els, stop: () => { k.set(false); } };
}

for (const search of ["?booth", "?kiosk", "?kiosk=1", "?lang=th&booth"]) {
  test("3 fortune-kit " + search + ": enters kiosk; after idle the reset runs and the consent tick is dropped", async () => {
    const t = kitRun(search);
    assert.ok(t.cls.has("fk-kiosk"), "kiosk class on");
    assert.equal(t.els.ex.hidden, false, "exit button shown");
    await new Promise(r => setTimeout(r, 120));
    assert.ok(t.log.includes("reset"), "idle reset ran");
    assert.ok(t.log.includes("tick"), "unused consent tick dropped by the kiosk");
    t.k.set(false);
  });
}
test("3 fortune-kit personal device (no ?booth / ?kiosk): not in kiosk, no idle reset, nothing dropped", async () => {
  for (const search of ["", "?lang=th", "?boothx"]) {
    const t = kitRun(search);
    assert.ok(!t.cls.has("fk-kiosk"), "no kiosk class for " + JSON.stringify(search));
    await new Promise(r => setTimeout(r, 80));
    assert.deepEqual(t.log, [], "no reset, no tick drop");
  }
});

test("4 tarot and horoscope drop the unused consent tick on reset and around kiosk toggling (like palm / faceread / numbers)", () => {
  for (const [file, cls, resetFn] of [["tarot.js", "tr-kiosk", "function resetAll()"], ["horoscope.js", "hs-kiosk", "function reset()"]]) {
    const src = read(file);
    const r = src.indexOf(resetFn); assert.ok(r > 0, file + " " + resetFn);
    assert.match(src.slice(r, src.indexOf("\n  }", r)), /clearSharedTick/, file + " " + resetFn + " clears the shared-device tick");
    const k = src.indexOf("function setKiosk("); const sk = src.slice(k, src.indexOf("\n  }", k));
    const clr = sk.indexOf("clearSharedTick"), tog = sk.indexOf('classList.toggle("' + cls + '"');
    assert.ok(clr > -1 && tog > -1 && clr < tog, file + " setKiosk clears the tick before the class changes");
    assert.ok(sk.indexOf("clearSharedTick", tog) > tog, file + " setKiosk syncs the consent box after the class changed");
  }
});

test("5 palm entered from the address does not open the camera by itself (button press still does)", () => {
  const src = read("palm.js");
  const k = src.indexOf("function setKiosk("); const sk = src.slice(k, src.indexOf("\n  }", k));
  assert.match(sk, /if \(!camera\.active && !kioskFromUrl\) btnCam\.click\(\)/, "camera only on the button");
  assert.match(src, /kioskFromUrl = true; setKiosk\(true\); kioskFromUrl = false;/);
});

test("6 CONFIG-NOTES: open point closed, every covered page listed; one ?v= per changed script, above the old one", () => {
  const doc = read("docs/CONFIG-NOTES.md");
  assert.doesNotMatch(doc, /Open point \(owner decision, not changed\)/, "open point closed");
  for (const w of ["palm", "faceread", "numbers", "fengshui", "tarot", "horoscope", "astro", "dream", "iching", "zodiac", "?booth", "?kiosk",
    "booth-idle-1204"]) assert.ok(doc.includes(w), "CONFIG-NOTES mentions " + w);
  // floors: fortune-print holds palm 35, faceread 29, horoscope 28, fortune-kit 17, astro 13, zodiac 13, iching 17, dream 12: stay above them
  const old = { "palm.js": 34, "faceread.js": 29, "numbers.js": 12, "fengshui.js": 16, "tarot.js": 20, "horoscope.js": 27, "fortune-kit.js": 18,
    "astro.js": 13, "zodiac.js": 13, "iching.js": 17, "dream.js": 12 };
  const re = new RegExp("[\"'/ ](" + Object.keys(old).map(x => x.replace(/[./]/g, "\\$&")).join("|") + ")\\?v=(\\d+)", "g");
  const seen = {};
  for (const f of readdirSync(ROOT).filter(x => x.endsWith(".html") || x.endsWith(".js")))
    for (const m of read(f).matchAll(re)) ((seen[m[1]] = seen[m[1]] || {})[m[2]] = true);
  for (const [name, o] of Object.entries(old)) {
    const vs = Object.keys(seen[name] || {});
    assert.equal(vs.length, 1, name + " one version everywhere: " + vs);
    assert.ok(Number(vs[0]) > o, name + " above the old v" + o);
  }
});

test("7 faceread entered from the address does not open the camera by itself, same guard as palm", () => {
  const src = read("faceread.js");
  const k = src.indexOf("function setKiosk("); const sk = src.slice(k, src.indexOf("\n  }", k));
  assert.match(sk, /if \(!camera\.active && !kioskFromUrl\) btnCam\.click\(\)/, "camera only on the button");
  assert.match(src, /kioskFromUrl = true; setKiosk\(true\); kioskFromUrl = false;/);
  assert.ok(src.indexOf("var kioskFromUrl") > -1 && src.indexOf("var kioskFromUrl") < k, "flag declared before setKiosk");
});

test("8 no other page changed here starts a camera or other action by itself from the address", () => {
  for (const f of ["numbers.js", "fengshui.js", "tarot.js", "horoscope.js"]) {
    const s = read(f), k = s.indexOf("function setKiosk("); const sk = s.slice(k, s.indexOf("\n  }", k));
    assert.doesNotMatch(sk, /btnCam|camera\.|getUserMedia|\.click\(\)/, f + " setKiosk starts nothing");
  }
});

test("9 fortune-kit pages: the again / back buttons drop the unused consent tick (K.dropTick), not only the idle timeout", () => {
  assert.match(read("fortune-kit.js"), /K\.dropTick = dropTick|K\.dropTick = function/, "K.dropTick exported");
  for (const [f, ids] of [["astro.js", ["asAgain"]], ["zodiac.js", ["zdAgain"]], ["iching.js", ["icAgain", "icBack"]], ["dream.js", ["drAgain"]]]) {
    const s = read(f);
    for (const id of ids) {
      const i = s.indexOf('$("#' + id + '").addEventListener("click"'); assert.ok(i > 0, f + " " + id);
      assert.match(s.slice(i, s.indexOf("\n", i)), /FK\.dropTick\(\)/, f + " " + id + " drops the tick");
    }
  }
});

test("10 CONFIG-NOTES lists palm AND faceread camera rule and the three known limits", () => {
  const d = read("docs/CONFIG-NOTES.md");
  assert.match(d, /palm and faceread[^.]*camera/i);
  assert.match(d, /Known limits/);
  for (const w of ["no reading on screen", "exit button", "bazi", "petread"]) assert.ok(d.includes(w), w);
});
