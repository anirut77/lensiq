// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/ux-switch-1213/relock93/REASON.txt
// tests/unit/ux-switch-1213.test.js — owner entry 113 (UX round), slot S1, branch ux-s1-1213. Written and locked BEFORE the code
// (~/LENSIQ-field/evals/ux-switch-1213/). ONE new customer switch for the whole UX round:
//   U1 lensiq-config.js declares window.LENSIQ_UX_ON, default false (a deploy may pre-set true; anything else is false)
//   U2 window.LQUX.on() exists on every page that loads lensiq-config.js (no extra request): false for customers, true when the
//      switch is on OR dev mode is active (?dev=1, or localStorage "lq-dev" = "1" as nav.js devHook writes it; ?dev=0 wins);
//      blocked storage = off
//   U3 off: running lensiq-config.js creates no element and asks for nothing (no new request, no new DOM)
//   U4 on (switch or dev): lensiq-config.js loads lensiq-ux.js?v=1 exactly once (never twice, not when a tag is already there)
//   U5 lensiq-ux.js keeps the same contract (window.LQUX.on()) when it runs, alone or after the config, and adds no DOM when off
//   U6 nav.js bytes untouched (K3P pin: sha256 as on main); no page carries a static lensiq-ux.js tag (lazy only)
//   U7 lensiq-config.js changed, so its ?v moved: one ?v above 31 on every page and in the page generators
//   U8 docs/CONFIG-NOTES.md documents LENSIQ_UX_ON, LQUX.on() and dev mode
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const PAGES = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));

function storage(init = {}, blocked = false) {
  const m = { ...init };
  const boom = () => { throw new Error("SecurityError"); };
  return blocked ? { getItem: boom, setItem: boom, removeItem: boom } : {
    getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }
  };
}
/** a document that records every element created / appended */
function fakeDoc(existing = []) {
  const made = [], added = [];
  const el = tag => { const e = { tagName: String(tag).toUpperCase(), style: {}, setAttribute() {}, appendChild(c) { added.push(c); return c; } }; made.push(e); return e; };
  const doc = {
    readyState: "complete", made, added, currentScript: { src: "http://localhost/lensiq-config.js?v=99" },
    createElement: el, getElementById: () => null, addEventListener() {},
    querySelector: sel => (existing.some(s => sel.includes("lensiq-ux.js") && s.includes("lensiq-ux.js")) ? { src: existing[0] } : null),
    querySelectorAll: () => [],
    documentElement: { classList: { contains: () => false, add() {}, remove() {} }, lang: "th", appendChild(c) { added.push(c); return c; } },
    head: { appendChild(c) { added.push(c); return c; } },
    body: { appendChild(c) { added.push(c); return c; }, insertBefore(c) { added.push(c); return c; } }
  };
  return doc;
}
function runConfig({ pre = {}, store = {}, blocked = false, search = "", doc } = {}) {
  const win = { ...pre, addEventListener() {} };
  const ctx = { window: win, localStorage: storage(store, blocked), document: doc, location: { pathname: "/fortune.html", search, hostname: "localhost" } };
  vm.runInNewContext(read("lensiq-config.js"), ctx);
  return win;
}

test("U1 LENSIQ_UX_ON is declared in lensiq-config.js, default false; only a pre-set true turns it on", () => {
  const src = read("lensiq-config.js");
  assert.match(src, /window\.LENSIQ_UX_ON = window\.LENSIQ_UX_ON === true;/);
  assert.equal(runConfig().LENSIQ_UX_ON, false);
  assert.equal(runConfig({ pre: { LENSIQ_UX_ON: true } }).LENSIQ_UX_ON, true);
  for (const v of ["true", 1, "on", {}]) assert.equal(runConfig({ pre: { LENSIQ_UX_ON: v } }).LENSIQ_UX_ON, false, "non-boolean " + JSON.stringify(v));
});

test("U2 LQUX.on(): false for customers, true with the switch or dev mode; ?dev=0 wins; blocked storage = off", () => {
  const CASES = [
    // [name, options, expected]
    ["customer default (no switch, no dev)", {}, false],
    ["switch on", { pre: { LENSIQ_UX_ON: true } }, true],
    ["dev mode via ?dev=1", { search: "?dev=1" }, true],
    ["dev mode via ?x=2&dev=1", { search: "?x=2&dev=1" }, true],
    ["dev mode via localStorage lq-dev=1", { store: { "lq-dev": "1" } }, true],
    ["?dev=0 beats stored lq-dev=1", { search: "?dev=0", store: { "lq-dev": "1" } }, false],
    ["lq-dev other value", { store: { "lq-dev": "0" } }, false],
    ["?devx=1 is not dev mode", { search: "?devx=1" }, false],
    ["blocked storage", { blocked: true }, false],
    ["blocked storage, switch on", { blocked: true, pre: { LENSIQ_UX_ON: true } }, true]
  ];
  for (const [name, opt, want] of CASES) {
    for (const doc of [undefined, fakeDoc()]) {
      const w = runConfig({ ...opt, doc });
      assert.equal(typeof w.LQUX, "object", name + ": window.LQUX exists");
      assert.equal(typeof w.LQUX.on, "function", name + ": LQUX.on is a function");
      assert.equal(w.LQUX.on(), want, name + (doc ? " (with document)" : " (no document)"));
    }
  }
});

test("U3 off: lensiq-config.js creates no element and requests nothing", () => {
  for (const opt of [{}, { store: { "lq-dev": "0" } }, { search: "?dev=0", store: { "lq-dev": "1" } }]) {
    const doc = fakeDoc();
    runConfig({ ...opt, doc });
    assert.deepEqual(doc.made.map(e => e.tagName), [], "no element created: " + JSON.stringify(opt));
    assert.equal(doc.added.length, 0, "nothing appended: " + JSON.stringify(opt));
  }
});

test("U4 on: lensiq-config.js loads lensiq-ux.js?v=1 once; not again when a tag is already on the page", () => {
  for (const opt of [{ pre: { LENSIQ_UX_ON: true } }, { search: "?dev=1" }, { store: { "lq-dev": "1" } }]) {
    const doc = fakeDoc();
    runConfig({ ...opt, doc });
    const ux = doc.added.filter(e => e.tagName === "SCRIPT" && /(^|\/)lensiq-ux\.js\?v=1$/.test(String(e.src)));
    assert.equal(ux.length, 1, "one lensiq-ux.js?v=1 script: " + JSON.stringify(opt) + " " + JSON.stringify(doc.added.map(e => e.src)));
    assert.equal(doc.added.length, 1, "nothing else appended");
    const again = fakeDoc(["lensiq-ux.js?v=1"]);
    runConfig({ ...opt, doc: again });
    assert.equal(again.added.length, 0, "already on the page: not loaded twice");
  }
});

test("U5 lensiq-ux.js keeps the contract window.LQUX.on() and adds no DOM when off", () => {
  const src = read("lensiq-ux.js");
  const run = (opt, withConfig) => {
    const doc = fakeDoc();
    const win = { ...(opt.pre || {}), addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
    const ctx = { window: win, localStorage: storage(opt.store || {}), document: doc, location: { pathname: "/fortune.html", search: opt.search || "", hostname: "localhost" },
      navigator: { userAgent: "node" }, setTimeout, clearTimeout };
    vm.createContext(ctx);
    if (withConfig) vm.runInContext(read("lensiq-config.js"), ctx);
    const before = doc.added.length;
    vm.runInContext(src, ctx);
    return { win, doc, added: doc.added.length - before };
  };
  for (const withConfig of [false, true]) {
    const off = run({}, withConfig);
    assert.equal(typeof off.win.LQUX.on, "function", "LQUX.on exists (config " + withConfig + ")");
    assert.equal(off.win.LQUX.on(), false, "off for customers (config " + withConfig + ")");
    assert.equal(off.added, 0, "lensiq-ux.js adds nothing when off (config " + withConfig + ")");
    assert.equal(off.doc.made.length, 0, "lensiq-ux.js creates no element when off (config " + withConfig + ")");
    assert.equal(run({ search: "?dev=1" }, withConfig).win.LQUX.on(), true, "dev mode (config " + withConfig + ")");
    assert.equal(run({ store: { "lq-dev": "1" } }, withConfig).win.LQUX.on(), true, "stored dev mode (config " + withConfig + ")");
    assert.equal(run({ pre: { LENSIQ_UX_ON: true } }, withConfig).win.LQUX.on(), true, "switch on (config " + withConfig + ")");
    assert.equal(run({ search: "?dev=0", store: { "lq-dev": "1" } }, withConfig).win.LQUX.on(), false, "?dev=0 wins (config " + withConfig + ")");
  }
});

test("U6 nav.js bytes untouched (K3P pin); no page has a static lensiq-ux.js tag", () => {
  assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "nav.js"))).digest("hex"),
    "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e", "nav.js sha256 as on main");
  assert.doesNotMatch(read("nav.js"), /LQUX|LENSIQ_UX_ON|lensiq-ux/, "the switch is not in nav.js");
  for (const p of PAGES) assert.doesNotMatch(read(p), /<script[^>]+lensiq-ux\.js/, p + ": lensiq-ux.js is loaded lazily by lensiq-config.js only");
  assert.ok(fs.existsSync(path.join(ROOT, "lensiq-ux.js")), "lensiq-ux.js exists");
});

test("U7 lensiq-config.js ?v moved: one ?v above 31 on every page and in the page generators", () => {
  const vers = new Map();
  for (const p of PAGES) for (const m of read(p).matchAll(/lensiq-config\.js\?v=(\d+)/g)) vers.set(+m[1], (vers.get(+m[1]) || []).concat(p));
  assert.equal(vers.size, 1, "one lensiq-config.js ?v: " + [...vers].map(([v, ps]) => v + " on " + ps.slice(0, 3).join(",")).join(" | "));
  const V = [...vers.keys()][0];
  assert.ok(V > 31, "lensiq-config.js ?v above 31 (bytes changed): " + V);
  assert.ok(vers.get(V).length >= 90, "found on " + vers.get(V).length + " pages");
  for (const t of ["tools/cat-pages.mjs", "tools/promo-meta.mjs"]) {
    const v = [...read(t).matchAll(/lensiq-config\.js\?v=(\d+)/g)].map(m => +m[1]);
    assert.ok(v.length >= 1 && v.every(x => x === V), t + " writes lensiq-config.js ?v=" + V + ": " + v.join(","));
  }
});

test("U8 docs/CONFIG-NOTES.md documents LENSIQ_UX_ON, LQUX.on() and dev mode", () => {
  const d = read("docs/CONFIG-NOTES.md");
  for (const w of ["LENSIQ_UX_ON", "LQUX.on()", "lensiq-ux.js", "?dev=1", "lq-dev", "entry 113"]) assert.ok(d.includes(w), "CONFIG-NOTES mentions " + w);
});
