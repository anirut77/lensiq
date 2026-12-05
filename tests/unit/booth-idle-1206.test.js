"use strict";
// tests/unit/booth-idle-1206.test.js — FIXED TEST SET booth-idle-1206 (owner inbox entry 78 line b, 2026-12-06), locked BEFORE the code
// (evals-locks/booth-idle-1206.sha256). The booth idle reset on the 7 fortune pages that have FortuneAI but no kiosk button: bazi, lek7,
// lifegraph, taksa (lifecal-ui.js), compat (compat-ui.js), petread (petread.js), report (report.js). docs/CONFIG-NOTES.md known limit 3.
//   1  each of the 4 page scripts loads lensiq-booth-idle.js?v=<one version> ONLY when the address has ?booth / ?kiosk (the exact pattern of
//      FortuneAI.sharedDevice()), by a script element it creates; no HTML page loads the helper statically (S1 page weight unchanged)
//   2  the helper: null without ?booth / ?kiosk; nothing runs until a TRUSTED touch / key / wheel / input (a fresh page is never reset;
//      synthetic events never start it); after idleMs the consent tick is dropped (FortuneAI.clearSharedTick), every form is reset and the page
//      is replaced by the same address without the #fragment (?booth kept); the notice shows only in the last 15 s; a touch restarts the wait
//   3  idle time: 60 s by default; window.LENSIQ_BOOTH_IDLE_MS when it is a number >= 2000, otherwise 60 s
//   4  the notice text is the kiosk pages' fk.idle text in TH / EN / ZH (one wording for the booth)
//   5  ?v=: each changed page script has one version on every page that loads it, above main's (lifecal-ui 8, compat-ui 3, petread 6,
//      report 18) and above the fortune-print branches' (lifecal-ui 13, report 22), so the two branches never share a number
//   6  CONFIG-NOTES: the 7 pages are covered, known limit 3 is closed, and the words booth-idle-1204.test.js test 10 reads are kept
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync, readdirSync, existsSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const read = f => readFileSync(join(ROOT, f), "utf8");
const RE_SRC = String.raw`/[?&](?:kiosk|booth)(?:[=&#]|$)/`;
const SCRIPTS = { "lifecal-ui.js": ["bazi.html", "lek7.html", "lifegraph.html", "taksa.html"], "compat-ui.js": ["compat.html"], "petread.js": ["petread.html"], "report.js": ["report.html"] };
const OLD = { "lifecal-ui.js": 13, "compat-ui.js": 3, "petread.js": 6, "report.js": 22 };

test("1 the 4 page scripts load the helper only under ?booth / ?kiosk; no page loads it statically", () => {
  const vs = new Set();
  for (const f of Object.keys(SCRIPTS)) {
    const src = read(f);
    const hits = src.split("lensiq-booth-idle.js?v=").length - 1;
    assert.equal(hits, 1, f + " names the helper once");
    const line = src.split("\n").find(l => l.includes("lensiq-booth-idle.js?v="));
    assert.ok(line.includes("if (" + RE_SRC + ".test(String(location.search || \"\")))"), f + " guards the load with the shared-device pattern: " + line.trim());
    assert.match(line, /document\.createElement\("script"\)/, f + " loads it with a script element");
    vs.add(/lensiq-booth-idle\.js\?v=(\d+)/.exec(line)[1]);
  }
  assert.equal(vs.size, 1, "one helper version: " + [...vs]);
  assert.ok(read("fortune-ai.js").includes("kiosk|booth)(?:[=&#]|$)"), "sharedDevice() pattern unchanged");
  for (const h of readdirSync(ROOT).filter(x => x.endsWith(".html"))) assert.ok(!read(h).includes("lensiq-booth-idle.js"), h + " must not load the helper statically");
  assert.ok(existsSync(join(ROOT, "lensiq-booth-idle.js")), "helper file");
});

/** a page world for the helper: fake clock, document listeners, forms, location */
function world(search, { idle } = {}) {
  let now = 1e6, seq = 0;
  const timers = new Map();
  const set = (fn, ms, every) => { const id = ++seq; timers.set(id, { at: now + ms, fn, every }); return id; };
  const advance = ms => {
    const end = now + ms;
    for (;;) {
      const next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > end) break;
      now = next[1].at; const [id, t] = next;
      if (t.every) t.at = now + t.every; else timers.delete(id);
      t.fn();
    }
    now = end;
  };
  const listeners = {}, log = [], body = { children: [], appendChild(n) { this.children.push(n); } };
  const forms = [{ reset() { log.push("form.reset"); } }, { reset() { log.push("form.reset"); } }];
  const document = {
    body, documentElement: { lang: "th" },
    addEventListener(ev, fn, o) { (listeners[ev] = listeners[ev] || []).push({ fn, o }); },
    querySelectorAll: s => (s === "form" ? forms : []),
    createElement: () => ({ hidden: false, textContent: "", style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } })
  };
  const location = { search, href: "https://x.test/bazi.html" + search + "#top", replace(u) { log.push("replace " + u); } };
  const win = {
    document, location, scrollTo() { log.push("scroll"); },
    setTimeout: (fn, ms) => set(fn, ms), clearTimeout: id => timers.delete(id), setInterval: (fn, ms) => set(fn, ms, ms), clearInterval: id => timers.delete(id),
    Date: { now: () => now }, FortuneAI: { clearSharedTick() { log.push("tick"); } }
  };
  if (idle !== undefined) win.LENSIQ_BOOTH_IDLE_MS = idle;
  win.window = win;
  vm.createContext(win);
  vm.runInContext(read("lensiq-booth-idle.js"), win);
  const fire = (ev, trusted = true) => (listeners[ev] || []).forEach(l => l.fn({ type: ev, isTrusted: trusted }));
  const note = () => body.children.find(n => /lq-booth-idle/.test(n.className || ""));
  return { win, log, advance, fire, note, listeners };
}

test("2 helper: nothing without ?booth; no reset untouched or on synthetic events; reset after idle; notice last 15 s; a touch restarts", () => {
  const off = world("?lang=th");
  assert.equal(off.win.__lqBoothIdle, undefined, "no helper state without ?booth");
  assert.deepEqual(Object.keys(off.listeners), [], "no listeners without ?booth");
  off.fire("pointerdown"); off.advance(120000); assert.deepEqual(off.log, []);

  const w = world("?booth");
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart", "input"]) assert.ok((w.listeners[ev] || []).length, ev + " listened");
  w.advance(300000); assert.deepEqual(w.log, [], "untouched: no reset");
  for (const ev of ["pointerdown", "keydown", "input"]) w.fire(ev, false);
  w.advance(300000); assert.deepEqual(w.log, [], "synthetic events never start the timer");

  w.fire("input"); w.advance(44000);
  assert.ok(!w.note() || w.note().hidden, "no notice before the last 15 s");
  w.advance(2000);
  assert.ok(w.note() && !w.note().hidden && /กลับหน้าเริ่มต้นใน 1[45] วินาที/.test(w.note().textContent), "notice in the last 15 s: " + (w.note() && w.note().textContent));
  assert.equal(w.note().attrs.role, "status");
  w.fire("pointerdown"); // tap to stay
  assert.ok(w.note().hidden, "a touch hides the notice");
  w.advance(59000); assert.deepEqual(w.log, [], "a touch restarts the full wait");
  w.advance(1500);
  assert.deepEqual(w.log, ["tick", "form.reset", "form.reset", "scroll", "replace https://x.test/bazi.html?booth"], "reset order and address: " + w.log);
  w.fire("pointerdown"); w.advance(120000);
  assert.equal(w.log.filter(x => x.startsWith("replace")).length, 1, "one reset only");
});

test("3 idle time: 60 s default; LENSIQ_BOOTH_IDLE_MS when a number >= 2000", () => {
  for (const [v, ms] of [[undefined, 60000], [4000, 4000], [2000, 2000], [1999, 60000], ["abc", 60000], [-5, 60000], [90000, 90000]]) {
    const w = world("?kiosk=1", { idle: v });
    assert.equal(w.win.__lqBoothIdle.ms, ms, String(v));
    w.fire("keydown"); w.advance(ms - 1); assert.ok(!w.log.some(x => x.startsWith("replace")), "not before " + ms);
    w.advance(2); assert.ok(w.log.some(x => x.startsWith("replace")), "at " + ms);
  }
});

test("4 notice text = the kiosk pages' fk.idle text in TH / EN / ZH", () => {
  const H = require(join(ROOT, "lensiq-booth-idle.js"));
  const th = /T\("fk\.idle", "([^"]+)"/.exec(read("fortune-kit.js"))[1];
  const en = /"fk\.idle": "([^"]+)"/.exec(read("i18n/en-fortune.js"))[1];
  const zh = /"fk\.idle": "([^"]+)"/.exec(read("i18n/zh-fortune.js"))[1];
  assert.equal(H.TEXT.th, th); assert.equal(H.TEXT.en, en); assert.equal(H.TEXT.zh, zh);
  assert.equal(H.text("en", 7), en.replace("{n}", "7")); assert.equal(H.text("zh-Hans", 7), zh.replace("{n}", "7")); assert.equal(H.text("th", 7), th.replace("{n}", "7"));
  assert.equal(String(H.RE), RE_SRC);
});

test("5 ?v=: one version per changed page script on every page that loads it, above main's and the fortune-print branches'", () => {
  for (const [f, pages] of Object.entries(SCRIPTS)) {
    const seen = new Set();
    for (const h of readdirSync(ROOT).filter(x => x.endsWith(".html"))) {
      const re = new RegExp("[\"'/ ]" + f.replace(/[.]/g, "\\.") + "\\?v=(\\d+)", "g");
      for (const m of read(h).matchAll(re)) seen.add(m[1]);
    }
    for (const h of pages) assert.ok(read(h).includes(f + "?v="), h + " loads " + f);
    assert.equal(seen.size, 1, f + " one version everywhere: " + [...seen]);
    assert.ok(Number([...seen][0]) > OLD[f], f + " above v" + OLD[f]);
  }
});

test("6 CONFIG-NOTES: the 7 pages covered, known limit 3 closed, older test words kept", () => {
  const d = read("docs/CONFIG-NOTES.md");
  assert.match(d, /lensiq-booth-idle\.js/);
  const i = d.indexOf("lensiq-booth-idle.js"), para = d.slice(d.lastIndexOf("\n\n", i), d.indexOf("\n\n", i));
  for (const p of ["bazi", "compat", "lek7", "lifegraph", "petread", "report", "taksa"]) assert.ok(para.includes(p), "covered page named: " + p);
  assert.match(para, /LENSIQ_BOOTH_IDLE_MS/);
  assert.doesNotMatch(d, /\(3\) pages with FortuneAI but no kiosk button \(bazi, compat, lek7, lifegraph, petread, report, taksa\) have no idle reset/, "limit 3 closed");
  assert.match(d, /palm and faceread[^.]*camera/i);
  for (const w of ["Known limits", "no reading on screen", "exit button", "bazi", "petread"]) assert.ok(d.includes(w), w);
});
