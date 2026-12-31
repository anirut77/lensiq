// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/golive-g1-1224/relock93/REASON.txt
"use strict";
// tests/unit/golive-g1-1224.test.js — FIXED TEST SET, go-live team items T1 + T2 + O9 (owner entries 204 / 205 / 206, PARKED 185,
// golive/07 + 08). Written and locked (evals-locks/golive-g1-1224.sha256) BEFORE the product change, on main 39b6854c.
// Every customer switch stays OFF in the shipped files (LENSIQ_UX_ON, LENSIQ_FORTUNE_PAID, LENSIQ_PAY_ON); the switches are set
// here in sandboxes only. No price, PromptPay ID or PIN is invented: the pay switch and the unlock store are stubbed.
//   G1 T1: lensiq-config.js loads fortune-negstate.js?v=1 + fortune-paid.js?v=1 itself when LENSIQ_FORTUNE_PAID is exactly true
//      (nav.js runs before the config on the fortune pages and never sees the switch), on nav.js's 14 merit-hook pages only, once,
//      never when off / beta handles it / already loaded; T2: the same loader adds lensiq-pay-config.js?v=2 + lensiq-pay-unlock.js?v=1
//      (relock1, g1c, owner-approved 2026-12-24 (entry 204) T2: the unlock check only, never lensiq-pay.js with the pay-page texts)
//      (the unlock check; its own switch LENSIQ_PAY_ON stays off); the customer bundle config behaves the same
//   G2 nav.js bytes untouched (K3P pin)
//   G3 T2: fortune-paid.js reads LQPay.isUnlocked() only when the unlock check is loaded AND LENSIQ_PAY_ON is true: a full / year
//      unlock on this device = apply() returns the reading whole, no offer, no preview, decorate() touches nothing; a group-only or
//      Plus-only unlock (relock1: Plus = the disabled monthly membership, never a device unlock), a throwing store, the pay switch off
//      or LQPay missing = unchanged (locked as before)
//   G4 T2: the buy button opens pay/index.html only with the pay switch on; fortune-paid.js names the pay page as pay/index.html only
//   G5 O9: tools/build-site.mjs publishes pay/index.html (public site + customer bundle) with one ALLOW entry and nothing else new
//      (relock2, g1e: --list is read through a file, not a pipe: its process.exit cuts a pipe at 64 KB when the reader is slow)
//   G6 the shipped switches stay off
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
const MERIT_PAGES = ["faceread", "palm", "horoscope", "tarot", "fengshui", "numbers", "iching", "zodiac", "astro", "dream", "bazi", "taksa", "lek7", "lifegraph"];
const OTHER_PAGES = ["compat", "planner", "luckycolor", "petread", "report", "fortune", "index", "pricing", "admin"];
const PAY_FILES = ["lensiq-pay-config.js?v=2", "lensiq-pay-unlock.js?v=1"]; // relock1 (g1c): the unlock check only
const PAID_FILES = ["fortune-negstate.js?v=1", "fortune-paid.js?v=1"];

/* ---------------- lensiq-config.js in a sandbox (same stand-ins as tests/unit/beta-s38-1216.test.js) ---------------- */
function storage(init = {}) {
  const m = { ...init };
  return { m, getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } };
}
function fakeDoc(existing = []) {
  const made = [], added = [];
  const el = tag => { const e = { tagName: String(tag).toUpperCase(), style: {}, setAttribute() {}, appendChild(c) { added.push(c); return c; } }; made.push(e); return e; };
  const KNOWN = ["lensiq-ux.js", "lensiq-beta.js", "fortune-paid.js", "fortune-deep.js", "lensiq-pay.js", "lensiq-pay-config.js", "lensiq-pay-unlock.js", "fortune-negstate.js"];
  return {
    readyState: "complete", made, added, currentScript: { src: "http://localhost/lq/lensiq-config.js?v=45" },
    createElement: el, getElementById: () => null, addEventListener() {},
    querySelector: sel => {
      const hit = existing.find(s => KNOWN.some(f => sel.includes('"' + f + '"') && s.split("?")[0] === f));
      return hit ? { src: hit } : null;
    },
    querySelectorAll: () => [],
    documentElement: { classList: { contains: () => false, add() {}, remove() {} }, lang: "th", appendChild(c) { added.push(c); return c; } },
    head: { appendChild(c) { added.push(c); return c; } },
    body: { appendChild(c) { added.push(c); return c; }, insertBefore(c) { added.push(c); return c; } }
  };
}
function runConfig({ pre = {}, store = {}, search = "", page = "zodiac.html", doc, src } = {}) {
  const win = { ...pre, addEventListener() {} };
  const ls = storage(store);
  const ctx = { window: win, localStorage: ls, document: doc, location: { pathname: "/lq/" + page, search, hostname: "anirut77.github.io" } };
  vm.runInNewContext(src || read("lensiq-config.js"), ctx);
  return { win, ls };
}
const scripts = doc => doc.added.filter(e => e.tagName === "SCRIPT").map(e => String(e.src).replace(/^.*\//, ""));
const fullSrc = doc => doc.added.filter(e => e.tagName === "SCRIPT").map(e => String(e.src));
const paidOrPay = s => s.filter(x => /^(?:fortune-(?:paid|negstate)|lensiq-pay(?:-config|-unlock)?)\.js/.test(x)); // relock1: -unlock too

test("G1 T1 + T2 loader: switch exactly true -> pay check + fortune-paid.js, once, merit-hook pages only; off / beta / loaded -> no extra", async () => {
  const nav = read("nav.js");
  for (const p of MERIT_PAGES) assert.match(nav, new RegExp("\\b" + p + "\\b"), p + " is a nav.js merit-hook page");
  for (const p of MERIT_PAGES) {
    // shipped: nothing
    const off = fakeDoc();
    runConfig({ doc: off, page: p + ".html" });
    assert.deepEqual(scripts(off), [], p + ": off loads nothing");
    assert.deepEqual(off.made, [], p + ": off creates nothing");
    // switch on in the config (nav.js did not see it): pay check first, then fortune-negstate + fortune-paid, each once, in order
    const on = fakeDoc();
    runConfig({ doc: on, page: p + ".html", pre: { LENSIQ_FORTUNE_PAID: true } });
    assert.deepEqual(paidOrPay(scripts(on)), [...PAY_FILES, ...PAID_FILES], p + ": " + scripts(on).join(","));
    assert.deepEqual(scripts(on).filter(x => !paidOrPay([x]).length), [], p + ": nothing else is loaded");
    for (const e of on.added) assert.equal(e.async, false, p + ": ordered (async false)");
    for (const s of fullSrc(on)) assert.ok(s.startsWith("http://localhost/lq/"), p + ": next to lensiq-config.js: " + s);
    // nav.js already inserted fortune-paid.js (switch preset before nav.js): only the pay check is added
    const navDid = fakeDoc(["fortune-paid.js?v=1"]);
    runConfig({ doc: navDid, page: p + ".html", pre: { LENSIQ_FORTUNE_PAID: true } });
    assert.deepEqual(paidOrPay(scripts(navDid)), PAY_FILES, p + ": fortune-paid.js not twice");
    const lqPaid = fakeDoc();
    runConfig({ doc: lqPaid, page: p + ".html", pre: { LENSIQ_FORTUNE_PAID: true, LQPaid: {} } });
    assert.deepEqual(paidOrPay(scripts(lqPaid)), PAY_FILES, p + ": not when LQPaid exists");
    // the pay check already there: only fortune-paid.js
    const payDid = fakeDoc(["lensiq-pay-unlock.js?v=1"]); // relock1 (g1c)
    runConfig({ doc: payDid, page: p + ".html", pre: { LENSIQ_FORTUNE_PAID: true } });
    assert.deepEqual(paidOrPay(scripts(payDid)), PAID_FILES, p + ": the unlock check not twice");
    const both = fakeDoc();
    runConfig({ doc: both, page: p + ".html", pre: { LENSIQ_FORTUNE_PAID: true, LQPaid: {}, LQPay: {} } });
    assert.deepEqual(scripts(both), [], p + ": both present: nothing");
    // only a literal true
    for (const v of ["true", 1, "1", {}, "on", false]) {
      const d = fakeDoc();
      runConfig({ doc: d, page: p + ".html", pre: { LENSIQ_FORTUNE_PAID: v } });
      assert.deepEqual(scripts(d), [], p + ": preset " + JSON.stringify(v) + " loads nothing");
    }
    // beta (?beta=1): the beta block loads fortune-paid.js as before; no pay check (beta never charges), nothing twice
    for (const pre of [{}, { LENSIQ_FORTUNE_PAID: true }]) {
      const b = fakeDoc();
      runConfig({ doc: b, page: p + ".html", search: "?beta=1", pre });
      assert.deepEqual(paidOrPay(scripts(b)), PAID_FILES, p + ": beta " + JSON.stringify(pre) + ": " + scripts(b).join(","));
    }
  }
  for (const p of OTHER_PAGES) {
    const d = fakeDoc();
    runConfig({ doc: d, page: p + ".html", pre: { LENSIQ_FORTUNE_PAID: true } });
    assert.deepEqual(paidOrPay(scripts(d)), [], p + ": not a merit-hook page");
  }
  const pay = fakeDoc();
  runConfig({ doc: pay, page: "pay/index.html", pre: { LENSIQ_FORTUNE_PAID: true } });
  assert.deepEqual(scripts(pay), [], "pay/index.html: nothing");
  // no document (Node sandboxes of other tests): no throw, nothing
  const win = { LENSIQ_FORTUNE_PAID: true, location: { pathname: "/zodiac.html", hostname: "localhost", search: "" } };
  win.window = win;
  assert.doesNotThrow(() => vm.runInNewContext(read("lensiq-config.js"), win));
  // the customer bundle's config (tools/build-site.mjs lockCustomerConfig) behaves the same
  const { lockCustomerConfig } = await import(path.join(ROOT, "tools", "build-site.mjs"));
  const locked = lockCustomerConfig(read("lensiq-config.js"));
  const c = fakeDoc();
  runConfig({ doc: c, page: "zodiac.html", pre: { LENSIQ_FORTUNE_PAID: true }, src: locked });
  assert.deepEqual(paidOrPay(scripts(c)), [...PAY_FILES, ...PAID_FILES], "customer bundle: same loader");
  const c0 = fakeDoc();
  runConfig({ doc: c0, page: "zodiac.html", src: locked });
  assert.deepEqual(scripts(c0), [], "customer bundle off: nothing");
});

test("G2 nav.js bytes untouched (K3P pin)", () => {
  assert.equal(sha("nav.js"), "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e");
});

/* ---------------- fortune-paid.js with a stand-in LQPay ---------------- */
for (const f of fs.readdirSync(path.join(ROOT, "i18n")).filter(f => /^(?:zh|en)-kb-.+\.js$/.test(f))) require(path.join(ROOT, "i18n", f));
const FA = require("../../fortune-ai.js");
const P = require("../../fortune-paid.js");
const exportTool = () => import("../../tools/fortune-review-export.mjs");
const LANGS = ["th", "en", "zh"];

function withGlobals(vals, fn) {
  const keys = Object.keys(vals), had = keys.map(k => [k, Object.prototype.hasOwnProperty.call(globalThis, k), globalThis[k]]);
  for (const k of keys) { if (vals[k] === undefined) delete globalThis[k]; else globalThis[k] = vals[k]; }
  try { return fn(); } finally { for (const [k, h, v] of had) { if (h) globalThis[k] = v; else delete globalThis[k]; } }
}
/** stand-in for lensiq-pay.js: enabled(win) and isUnlocked(id) as given; calls recorded */
function payStub(on, unlocked, opt = {}) {
  const calls = [];
  return {
    calls,
    enabled: w => { calls.push(["enabled", w === globalThis]); return on; },
    isUnlocked: id => { calls.push(["isUnlocked", id]); if (opt.throws) throw new Error("storage blocked"); return unlocked.includes(id); }
  };
}
let CORPUS = null;
async function corpus() {
  if (CORPUS) return CORPUS;
  const X = await exportTool();
  const out = [];
  for (const d of X.DOMAINS) for (const lang of LANGS) {
    const r = X.lcg(72401 + X.DOMAINS.indexOf(d) * 31 + LANGS.indexOf(lang) * 7);
    let got = 0;
    for (let i = 0; i < 80 && got < 2; i++) {
      let f; try { f = X.factsFor(d, i + 61000, r); } catch (e) { continue; }
      const res = FA.compose(f, { seed: 52000 + i * 13, lang, straight: false });
      if (!res || res.crisis || !(res.sections || []).length) continue;
      const sp = withGlobals({ LENSIQ_FORTUNE_PAID: true, LQPay: undefined }, () => P.split(res, { lang }));
      if (!sp || !sp.groups.some(g => g.paid.length)) continue;
      got++; out.push({ d, lang, res });
    }
  }
  CORPUS = out;
  return out;
}
// relock (owner entry 214): a package with no price is not offered, so "offers drawn" needs test-only owner prices
const PRICES_ON = { prices: { "single-topic": 49, "full-system": 99 } };
const lockedAsBefore = (x, label, pay) => withGlobals({ LENSIQ_FORTUNE_PAID: true, LQPay: pay, LENSIQ_OWNER_VALUES: PRICES_ON }, () => {
  const out = P.apply(x.res, { lang: x.lang });
  assert.notEqual(out, x.res, label + ": apply splits (locked as before)");
  const sp = P.split(x.res, { lang: x.lang });
  assert.ok(P.offers(sp, x.lang, {}).length > 0, label + ": offers drawn");
});

test("G3 T2: only a full / year unlock with the pay switch on opens the reading; everything else (group, Plus) locks as before", async () => {
  const C = await corpus();
  assert.ok(C.length >= 20, "readings with paid depth: " + C.length);
  for (const x of C) {
    const tag = x.d + " " + x.lang;
    lockedAsBefore(x, tag + " no LQPay", undefined);
    lockedAsBefore(x, tag + " pay switch off (store says unlocked)", payStub(false, ["full", "group", "year", "plus"]));
    lockedAsBefore(x, tag + " pay on, nothing bought", payStub(true, []));
    lockedAsBefore(x, tag + " pay on, group only", payStub(true, ["group"]));
    lockedAsBefore(x, tag + " pay on, Plus only (membership: never a device unlock)", payStub(true, ["plus"])); // relock1 (g1c)
    lockedAsBefore(x, tag + " pay on, group + Plus", payStub(true, ["group", "plus"])); // relock1 (g1c)
    lockedAsBefore(x, tag + " pay on, store throws", payStub(true, ["full"], { throws: true }));
    lockedAsBefore(x, tag + " LQPay without functions", {});
    for (const plan of ["full", "year"]) { // relock1 (g1c): Plus moved to the locked-as-before cases above
      const stub = payStub(true, [plan]);
      withGlobals({ LENSIQ_FORTUNE_PAID: true, LQPay: stub }, () => {
        assert.equal(P.apply(x.res, { lang: x.lang }), x.res, tag + " " + plan + ": the reading whole (same object)");
        const sp = withGlobals({ LQPay: undefined }, () => P.split(x.res, { lang: x.lang }));
        assert.deepEqual(P.offers(sp, x.lang, {}), [], tag + " " + plan + ": no offer");
        assert.equal(P.preview(sp, x.lang, null, {}), null, tag + " " + plan + ": no pre-payment preview");
      });
      assert.ok(stub.calls.some(c => c[0] === "enabled" && c[1] === true), "the pay switch is read on the page window");
    }
  }
  // switch off: unchanged whatever the store says; the real lensiq-pay.js in Node (no page globals) is OFF
  const x = C[0];
  withGlobals({ LENSIQ_FORTUNE_PAID: false, LQPay: payStub(true, ["full"]) }, () => assert.equal(P.apply(x.res, { lang: x.lang }), x.res));
  lockedAsBefore(x, "real lensiq-pay.js, LENSIQ_PAY_ON unset", require("../../lensiq-pay.js"));
  lockedAsBefore(x, "real lensiq-pay-unlock.js, LENSIQ_PAY_ON unset", require("../../lensiq-pay-unlock.js")); // relock1 (g1c)
  // crisis still wins
  withGlobals({ LENSIQ_FORTUNE_PAID: true, LQPay: payStub(true, []) }, () => assert.equal(P.apply(x.res, { lang: x.lang, crisis: true }), x.res));
  // decorate with a bought reading never touches the container (a container that throws on any access)
  const trap = new Proxy({}, { get(t, k) { if (k === "then" || typeof k === "symbol") return undefined; throw new Error("container touched: " + String(k)); } });
  withGlobals({ LENSIQ_FORTUNE_PAID: true, LQPay: payStub(true, ["full"]) }, () => assert.doesNotThrow(() => P.decorate(trap, x.res, x.res)));
  withGlobals({ LENSIQ_FORTUNE_PAID: false, LQPay: payStub(true, ["full"]) }, () => assert.doesNotThrow(() => P.decorate(trap, x.res, x.res)));
});

const code = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'\\])\/\/.*$/gm, "$1");

test("G4 T2: fortune-paid.js names the pay page as pay/index.html only, sends nothing, opens it from the buy button", () => {
  const src = read("fortune-paid.js"), c = code(src);
  assert.ok(!/pay\.html/.test(src), "no pay.html");
  assert.equal((c.match(/\bpay\//g) || []).length, 1, "the pay page is named once in code");
  assert.match(c, /["']pay\/index\.html["']/, "as pay/index.html (relative to the fortune page at the root)");
  for (const re of [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/, /importScripts/, /document\.cookie/])
    assert.ok(!re.test(c), "fortune-paid.js must not match " + re);
  assert.ok(/LQPay/.test(c) && /isUnlocked/.test(c), "reads LQPay.isUnlocked");
  assert.ok(/\.enabled\(/.test(c), "checks the pay switch through LQPay.enabled");
  assert.ok(!/\blocalStorage\b|lq-pay-unlock/.test(c), "never reads or writes the unlock store itself (lensiq-pay.js does)");
  // the off path is kept word for word: the not-on-sale note and the request event
  assert.match(c, /note\.textContent = T\.notOnSale; note\.hidden = false;/);
  assert.match(c, /"lq-paid-request"/);
});

test("G5 O9: build-site publishes pay/index.html (public + customer) with one ALLOW entry, nothing else new", async () => {
  const B = await import(path.join(ROOT, "tools", "build-site.mjs"));
  const hits = B.ALLOW.filter(re => re.test("pay/index.html"));
  assert.equal(hits.length, 1, "exactly one ALLOW entry matches pay/index.html");
  const pay = hits[0];
  assert.equal(pay.source, "^pay\\/index\\.html$", "the entry is pay/index.html exactly");
  for (const f of ["pay/x.html", "pay/index.js", "pay/index.html.bak", "pay/sub/index.html", "xpay/index.html", "pay/Index.html"])
    assert.equal(B.ALLOW.some(re => re.test(f)), false, f + " stays unpublished");
  assert.equal(B.isDevOnly("pay/index.html"), false, "not dev-only: in the customer bundle too");
  assert.equal(B.forbiddenReason("pay/index.html"), null);
  // minimal: against the tracked files, the new ALLOW publishes exactly one file more than the ALLOW without that entry
  const tracked = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
  const pub = list => tracked.filter(f => list.some(re => re.test(f)));
  const without = B.ALLOW.filter(re => re !== pay);
  assert.deepEqual(pub(B.ALLOW).filter(f => !pub(without).includes(f)), ["pay/index.html"]);
  assert.equal(B.ALLOW.length, 15, "14 entries + pay/index.html");
  // relock2 (g1e): the child writes to a file (synchronous, never cut); a pipe loses what is unread when --list calls process.exit
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lq-golive-g1-")), listFile = path.join(tmp, "list.txt");
  let listed;
  try {
    const fd = fs.openSync(listFile, "w");
    try {
      execFileSync(process.execPath, [path.join(ROOT, "tools", "build-site.mjs"), "--list"], { cwd: ROOT, stdio: ["ignore", fd, "inherit"] });
    } finally { fs.closeSync(fd); }
    listed = fs.readFileSync(listFile, "utf8").split("\n");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  assert.ok(listed.some(l => l.trim() === "pay/index.html" || l.trim().endsWith(" pay/index.html")), "--list names pay/index.html");
  assert.ok(B.customerFiles(pub(B.ALLOW)).includes("pay/index.html"), "customer bundle includes it");
  // the files pay/index.html loads are published already (root *.js / *.css)
  for (const f of ["lensiq-pay-config.js", "lensiq-pay-unlock.js", "lensiq-pay.js", "pay.js", "pay.css", "lensiq-promptpay.js"]) assert.ok(pub(B.ALLOW).includes(f), f + " published");
});

test("G6 the shipped switches stay off", () => {
  const { win } = runConfig({ doc: fakeDoc() });
  assert.equal(win.LENSIQ_FORTUNE_PAID, false);
  assert.equal(win.LENSIQ_UX_ON, false);
  const pw = {}; vm.runInNewContext(read("lensiq-pay-config.js"), { window: pw });
  assert.equal(pw.LENSIQ_PAY_ON, false);
  const src = read("lensiq-config.js");
  assert.match(src, /^window\.LENSIQ_FORTUNE_PAID = window\.LENSIQ_FORTUNE_PAID === true;$/m);
  assert.match(src, /^window\.LENSIQ_UX_ON = window\.LENSIQ_UX_ON === true;$/m);
  assert.match(read("lensiq-pay-config.js"), /^W\.LENSIQ_PAY_ON = W\.LENSIQ_PAY_ON === true;$/m);
  assert.ok(!/^\s*window\.LENSIQ_(?:FORTUNE_PAID|UX_ON)\s*=\s*true\s*;/m.test(src), "no switch-on line in lensiq-config.js");
  assert.ok(!/^\s*W\.LENSIQ_PAY_ON\s*=\s*true\s*;/m.test(read("lensiq-pay-config.js")), "no switch-on line in lensiq-pay-config.js");
});
