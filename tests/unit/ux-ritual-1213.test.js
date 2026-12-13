// tests/unit/ux-ritual-1213.test.js — UX round (owner entry 113), spec section 2 "พิธีการดู", slot S2, branch ux-s2-1213.
// Written and locked BEFORE the product code (~/LENSIQ-field/evals/ux-ritual-1213/). SYNTHETIC checks of lensiq-ux-ritual.js.
//   R1 the step bar: 5 steps in the spec's order, TH labels ตั้งจิต → สับ/เขย่า → เลือก → เปิด → แชร์, Roman numerals; one button
//      text per veil step; kinds tarot / siamsee / lek7 / daily
//   R2 time: every kind's ritual is 8–15 s (veil steps + the page's own animation that belongs to it); reduced motion = the same
//      steps and times with no animation
//   R3 text: every key in TH / EN / ZH, EN and ZH hold no Thai, ZH holds CJK, no price or currency anywhere
//   R4 display only (source rules): no random source, no storage, no request, no script loading, no page reading function, no
//      stopping or re-sending of page events; the only preventDefault is the veil's own Esc (dialog "cancel")
//   R5 switch off = inert: with LQUX missing or LQUX.on() false the file touches no DOM and defines nothing; on = LQRitual
//   R6 loading: only S1's lensiq-ux.js loads it (its MODULES list, ?v=1), and lensiq-ux.js itself loads only when LQUX.on();
//      no page names the ritual file; tarot.html and lek7.html load lensiq-config.js (where LQUX.on() and the loader live)
//   R7 readings byte-identical: the same seed gives the same tarot deck, spread synthesis, siamsee stick, daily card and lek7
//      chart (JSON) before and after the ritual file is loaded and every plan of every kind is built; loading it adds no global
//      in Node
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const FILE = path.join(ROOT, "lensiq-ux-ritual.js");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const THAI = /[฀-๿]/;
const CJK = /[一-鿿]/;
const KINDS = ["tarot", "siamsee", "lek7", "daily"];
const load = () => { delete require.cache[require.resolve(FILE)]; return require(FILE); };
/** source without comments (block, line) and without string contents, for the R4 rules */
const code = () => {
  const s = fs.readFileSync(FILE, "utf8");
  return s.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").map(l => l.replace(/(^|[^:"'\\])\/\/.*$/, "$1")).join("\n");
};

test("R1 five steps in the spec's order with TH labels and Roman numerals; four kinds; one button text per veil step", () => {
  const R = load();
  assert.deepEqual(R.STEPS, ["intent", "shuffle", "pick", "open", "share"]);
  assert.deepEqual(R.ROMAN, ["I", "II", "III", "IV", "V"]);
  assert.deepEqual(R.STEPS.map(s => R.text("th", "ux.ritual.step." + s)), ["ตั้งจิต", "สับ/เขย่า", "เลือก", "เปิด", "แชร์"]);
  assert.deepEqual(Object.keys(R.KINDS).sort(), [...KINDS].sort());
  for (const k of KINDS) {
    const p = R.plan(k, { lang: "th" });
    assert.ok(p.length >= 2 && p.length <= 4, k + ": 2–4 steps in the veil (step V แชร์ is the page's result)");
    assert.equal(p[0].step, 0, k + " starts with ตั้งจิต");
    p.forEach((s, i) => {
      if (i) assert.equal(s.step, p[i - 1].step + 1, k + ": steps in order");
      for (const f of ["h", "p", "b"]) assert.ok(s[f] && !/^ux\.ritual\./.test(s[f]) && !/\n/.test(s[f]), k + " step " + i + " has one line of " + f + ": " + s[f]);
      assert.equal(s.roman, R.ROMAN[s.step]);
    });
    assert.ok(p.every(s => s.step < 4), k + ": แชร์ is never a veil step");
  }
  assert.throws(() => R.plan("nope"), /unknown ritual kind/);
});

test("R2 every kind 8–15 s in all; reduced motion keeps steps and times, drops animation", () => {
  const R = load();
  for (const k of KINDS) {
    const t = R.totalMs(k);
    assert.ok(t >= 8000 && t <= 15000, k + ": " + t + " ms not within 8–15 s");
    const a = R.plan(k, {}), b = R.plan(k, { reduced: true });
    assert.ok(a.every(s => s.anim === true), k + ": animated by default");
    assert.ok(b.every(s => s.anim === false), k + ": no animation with reduced motion");
    assert.deepEqual(a.map(s => [s.step, s.dwell]), b.map(s => [s.step, s.dwell]), k + ": same steps and times");
    assert.ok(a.every(s => s.dwell >= 1000 && s.dwell <= 4000), k + ": each step 1–4 s");
  }
  assert.ok(R.READY_MAX_MS > 0 && R.READY_MAX_MS <= 8000, "the wait for a page result is bounded");
});

test("R3 text in TH / EN / ZH: same keys, EN and ZH without Thai, ZH with CJK, no price or currency", () => {
  const R = load();
  const th = Object.keys(R.TEXT.th).sort();
  assert.ok(th.length >= 40, "keys: " + th.length);
  for (const l of ["en", "zh"]) assert.deepEqual(Object.keys(R.TEXT[l]).sort(), th, l + " has the same keys as th");
  for (const [l, d] of Object.entries(R.TEXT)) for (const [k, v] of Object.entries(d)) {
    assert.ok(typeof v === "string" && v.trim(), l + " " + k + " empty");
    if (l !== "th") assert.ok(!THAI.test(v), l + " " + k + " has Thai: " + v);
    if (l === "zh") assert.ok(CJK.test(v) || /^[\s\dA-Z{}…:,.]+$/.test(v), "zh " + k + " has no CJK: " + v);
    assert.ok(!/[฿$€¥]|บาท|baht|price|ราคา|价格|元/i.test(v), l + " " + k + " names a price: " + v);
  }
  assert.ok(th.every(k => k.startsWith("ux.ritual.")), "all keys under ux.ritual.");
  assert.equal(R.text("en", "ux.ritual.bar", { n: 2, label: "Shuffle" }), "Step 2 of 5: Shuffle");
});

test("R4 display only: no random source, storage, request, script loading, reading call or event interception", () => {
  const c = code();
  const banned = ["Math.random", "crypto", "getRandomValues", "randInt", "localStorage", "sessionStorage", "indexedDB", "document.cookie",
    "fetch(", "XMLHttpRequest", "sendBeacon", "WebSocket", "EventSource", "import(", "importScripts", ".src", "createElement(\"script\")",
    "stopPropagation", "stopImmediatePropagation", "dispatchEvent", "requestSubmit", ".submit(", ".click(", "__tr", "drawSiamsee",
    "startShuffle", "TAROT_KB", "window.TR", "root.TR", "LIFECAL", "FortuneAI", "LQSnap", "innerHTML", "eval(", "Function("];
  for (const b of banned) assert.ok(!c.includes(b), "lensiq-ux-ritual.js uses " + b);
  const pd = c.split("\n").filter(l => l.includes("preventDefault"));
  assert.equal(pd.length, 1, "exactly one preventDefault: " + pd.join(" | "));
  assert.match(pd[0], /addEventListener\("cancel"/, "the only preventDefault is on the veil's own cancel (Esc) event");
  const cap = c.split("\n").filter(l => /addEventListener\([^)]*,\s*true\)/.test(l));
  for (const l of cap) assert.ok(!/preventDefault|stop/.test(l), "a capture listener only reads: " + l.trim());
  assert.ok(/LQUX\.on\(\)/.test(c), "checks LQUX.on()");
});

/** a document stand-in that records every use */
function fakeEnv(on) {
  const used = [];
  const handler = { get(t, k) { if (k === Symbol.toPrimitive || k === "then") return undefined; used.push(String(k)); return t[k]; } };
  const document = new Proxy({ readyState: "loading", addEventListener() {}, querySelector() { return null; }, createElement() { return {}; },
    documentElement: { getAttribute() { return null; }, classList: { add() {}, remove() {} } }, head: { appendChild() {} }, body: { appendChild() {} } }, handler);
  const win = { document, matchMedia: () => ({ matches: false }), requestAnimationFrame: f => setTimeout(f, 0), setTimeout, clearTimeout };
  if (on !== undefined) win.LQUX = { on: () => on };
  win.window = win;
  return { win, used };
}
function runIn(win) {
  const ctx = vm.createContext(win);
  vm.runInContext(fs.readFileSync(FILE, "utf8"), ctx, { filename: "lensiq-ux-ritual.js" });
  return ctx;
}

test("R5 switch off (LQUX missing or on() false): no DOM touched, nothing defined; on: LQRitual with veil()", () => {
  for (const on of [undefined, false]) {
    const { win, used } = fakeEnv(on);
    const ctx = runIn(win);
    assert.equal(ctx.LQRitual, undefined, "LQRitual defined with LQUX " + (on === undefined ? "missing" : "off"));
    assert.deepEqual(used, [], "document touched with the switch off: " + used.join(", "));
  }
  const { win } = fakeEnv(true);
  const ctx = runIn(win);
  assert.equal(typeof ctx.LQRitual, "object", "LQRitual with the switch on");
  assert.equal(typeof ctx.LQRitual.veil, "function", "veil() hook for other pages (S4 daily card)");
});

test("R6 loading: lensiq-ux.js (S1) lists lensiq-ux-ritual.js?v=1 in its module list; no page names the ritual file (no request when off)", () => {
  const ux = SRC("lensiq-ux.js");
  const m = /MODULES\s*=\s*\[([^\]]*)\]/.exec(ux);
  assert.ok(m, "lensiq-ux.js has its MODULES list");
  const names = [...m[1].matchAll(/"([^"]+)"/g)].map(x => x[1]);
  assert.equal(names.filter(n => /^lensiq-ux-ritual\.js\?v=\d+$/.test(n)).length, 1, "one lensiq-ux-ritual.js entry: " + names.join(", "));
  assert.ok(names.includes("lensiq-ux-ritual.js?v=1"), "?v=1: " + names.join(", "));
  for (const f of fs.readdirSync(ROOT).filter(n => n.endsWith(".html"))) assert.ok(!/lensiq-ux-ritual\.js/.test(SRC(f)), f + " names lensiq-ux-ritual.js");
  for (const f of ["tarot.html", "lek7.html"]) assert.ok(/<script src="lensiq-config\.js\?v=\d+"><\/script>/.test(SRC(f)), f + " loads lensiq-config.js (LQUX.on() + the lazy loader)");
});

/** a seeded u32 source (xorshift32) */
const seeded = s => () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s; };
function readings() {
  delete require.cache[require.resolve(path.join(ROOT, "tarot.js"))];
  const TR = require(path.join(ROOT, "tarot.js")), KB = require(path.join(ROOT, "tarot-kb.js")), LC = require(path.join(ROOT, "lifecal.js"));
  const out = [];
  for (const seed of [1, 7, 2026, 0x9e3779b9]) {
    const u = seeded(seed);
    const deck = TR.makeDeck(true, u), picks = deck.slice(0, 3);
    out.push({ deck: deck.map(d => d.id + (d.rev ? "r" : "")).join(","), synth: TR.synthesize(picks, "love", Object.keys(KB.spreads)[1] || Object.keys(KB.spreads)[0]),
      stick: KB.siamsee[TR.randInt(KB.siamsee.length, u)].n, daily: TR.dailyCard(new Date(2026, 11, 13)).id });
  }
  out.push({ lek7: LC.lek7({ y: 1990, m: 5, d: 17, h: 8, mi: 0, noTime: false, tz: 7 }) });
  return JSON.stringify(out);
}

test("R7 same seed, same readings (tarot deck + synthesis, siamsee stick, daily card, lek7 chart) with the ritual file loaded and run", () => {
  const before = readings();
  const g0 = Object.keys(globalThis).sort().join(",");
  const R = load();
  for (const k of KINDS) for (const l of ["th", "en", "zh"]) for (const reduced of [false, true]) R.plan(k, { lang: l, reduced });
  KINDS.forEach(R.totalMs);
  assert.equal(Object.keys(globalThis).sort().join(","), g0, "loading the ritual adds or removes no global");
  const after = readings();
  assert.equal(after, before, "readings changed after the ritual ran");
  assert.ok(before.length > 200, "the readings were produced");
});
