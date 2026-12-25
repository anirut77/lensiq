"use strict";
// tests/unit/golive-g2-1224.test.js — FIXED TEST SET, slot golive G2 (owner entries 204 / 205 / 206): ONE price table read by both
// fortune-paid.js and the pay page, with a VAT field, every value null; owner values (PromptPay ID / staff PIN / prices) kept in a
// git-ignored file and injected into the BUILT site at deploy time, so real numbers never sit in git or reach pii-scan.
// Written and locked (evals-locks/golive-g2-1224.sha256) BEFORE lensiq-rates.js / lensiq-owner-values.js / tools/owner-values.mjs /
// owner-values.template.json exist. Synthetic values only (built at run time); no network, no provider, no real price / ID / PIN.
//   G1 the table: package keys (entry 206) + disabled membership + the two legacy-only keys; every committed price null; VAT null;
//      not-set label TH / EN / ZH; amounts validated; legacy key map; the pay projection never sells a disabled key
//   G2 fortune-paid.js reads the table: no price literal left; with no owner values every price is null and shows the not-set
//      label; owner values flow through to PRICES / offers' price text
//   G3 pay page wiring: pay/index.html loads lensiq-owner-values.js, then lensiq-rates.js (data-lq-prices="pay"), then the pay
//      config; applyToPay fills only what was not pre-set; lensiq-pay-config.js keeps the filled values; defaults unchanged
//   G4 committed owner-values placeholder sets nothing; the template holds placeholders only, with exactly the table keys
//   G5 validate / render: bad fields / prices / disabled-key prices / short PIN / bad ID refused; a synthetic valid set renders a
//      file that, run in a page, gives the same values
//   G6 the CLI: real-values file must be git-ignored and untracked; inject refuses the repo itself and a folder that is not a
//      built site; it writes the built file; no value is ever printed
//   G7 git hygiene: owner-values.local.json is git-ignored and not tracked; no committed file of this slot holds a pii-scan
//      finding or a long digit run; no network API in the new browser files
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const { execFileSync, spawnSync } = require("node:child_process");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const T = () => require("../../lensiq-rates.js");
const tool = () => import("../../tools/owner-values.mjs");
const KEYS = ["single-topic", "full-system", "bundle-3", "couple", "tourist", "membership", "full-year", "goal-plan"];
const LAUNCH = ["single-topic", "full-system", "bundle-3", "couple", "tourist"];
const NEW_FILES = ["lensiq-rates.js", "lensiq-owner-values.js", "owner-values.template.json", "tools/owner-values.mjs", "docs/OWNER-VALUES.md",
  "docs/MEMBERSHIP-DESIGN.md", "tests/unit/golive-g2-1224.test.js", "tests/e2e/golive-g2-booth-1224.e2e.mjs"];

// synthetic national-ID-shaped PromptPay target built at run time (never a literal), as in pay-s61-1223
function syntheticId() {
  const body = "12345" + "67890" + "12";
  let s = 0; for (let i = 0; i < 12; i++) s += +body[i] * (13 - i);
  return body + ((11 - (s % 11)) % 10);
}
const plain = o => JSON.parse(JSON.stringify(o)); // objects made inside a vm context have another realm's prototype
const synthPin = () => ["pin", "test", "g2"].join("-");
function inPage(files, pre) {
  const win = Object.assign({}, pre || {});
  const ctx = vm.createContext({ window: win, document: undefined });
  for (const f of files) vm.runInContext(typeof f === "string" && f.endsWith(".js") ? read(f) : f, ctx);
  return win;
}

test("G1 the table: entry-206 keys, membership disabled, every price null, VAT null, not-set labels, legacy map", () => {
  const P = T();
  assert.deepEqual(P.KEYS, KEYS);
  assert.deepEqual(Object.keys(P.PACKAGES), KEYS);
  for (const k of LAUNCH) assert.equal(P.PACKAGES[k].enabled, true, k + " is a launch package");
  for (const k of ["membership", "full-year", "goal-plan"]) assert.equal(P.PACKAGES[k].enabled, false, k + " is not on sale");
  assert.equal(P.PACKAGES.membership.period, "month");
  assert.deepEqual(P.PACKAGES.tourist.langs, ["en", "zh"]); assert.deepEqual(P.PACKAGES.tourist.where, ["booth"]);
  assert.equal(P.TABLE.currency, "THB");
  assert.equal(P.TABLE.vatIncluded, null, "VAT on / off not decided: null");
  assert.deepEqual(Object.keys(P.TABLE.prices), KEYS);
  for (const k of KEYS) assert.equal(P.TABLE.prices[k], null, k + " committed price is null");
  for (const k of KEYS) { assert.equal(P.price(k, {}), null); assert.equal(P.sellable(k, {}), false); }
  assert.equal(P.vatIncluded({}), null); assert.equal(P.vatNote("th", {}), "");
  assert.deepEqual(P.NOT_SET, { th: "ราคายังไม่กำหนด", en: "Price not set yet", zh: "价格尚未设定" });
  for (const k of KEYS) { assert.equal(P.label(k, "th", {}), "ราคายังไม่กำหนด"); assert.equal(P.label(k, "en", {}), "Price not set yet"); assert.equal(P.label(k, "zh", {}), "价格尚未设定"); }
  assert.equal(P.label("single-topic", "fr", {}), "ราคายังไม่กำหนด", "unknown language falls back to Thai");
  for (const l of ["th", "en", "zh"]) assert.deepEqual(Object.keys(P.NAMES[l]), KEYS, "a name for every key in " + l);
  for (const k of KEYS) assert.ok(!/[\u0E00-\u0E7F]/.test(P.NAMES.en[k] + P.NAMES.zh[k]), "no Thai in en / zh name " + k);
  assert.deepEqual(P.LEGACY, { full: "full-system", year: "full-year", plus: "membership", plan: "goal-plan" });
  // amounts: only a finite number above 0 up to the PromptPay ceiling, 2 decimals
  for (const v of [null, undefined, 0, -1, NaN, Infinity, "", "99", {}, [], true, 1e8]) assert.equal(P.amount(v), null, String(v));
  assert.equal(P.amount(10.005), 10.01); assert.equal(P.amount(7), 7);
  // owner values flow through; a bad value stays null; an unknown key is never a price
  const w = { LENSIQ_OWNER_VALUES: { vatIncluded: true, prices: { "single-topic": 11, "full-system": 22.5, "bundle-3": "33", membership: 44, nope: 5 } } };
  assert.equal(P.price("single-topic", w), 11); assert.equal(P.price("full-system", w), 22.5); assert.equal(P.price("bundle-3", w), null);
  assert.equal(P.price("nope", w), null);
  assert.equal(P.label("full-system", "th", w), "22.50 บาท"); assert.equal(P.label("single-topic", "en", w), "11 THB"); assert.equal(P.label("single-topic", "zh", w), "11 泰铢");
  assert.equal(P.vatIncluded(w), true); assert.ok(P.vatNote("th", w).length > 0);
  assert.equal(P.sellable("single-topic", w), true); assert.equal(P.sellable("membership", w), false, "membership is never sold");
  // the pay page's keys: a disabled table key is null there even with a value (plus = membership, year = full-year)
  assert.deepEqual(P.forPay(w), { full: 22.5, "single-topic": 11, "bundle-3": null, couple: null, tourist: null, year: null, plus: null });
  assert.deepEqual(P.forPay({}), { full: null, "single-topic": null, "bundle-3": null, couple: null, tourist: null, year: null, plus: null });
  assert.deepEqual(P.forFortune({}), { full: null, year: null, plus: null, plan: null, "single-topic": null });
  assert.deepEqual(P.forFortune(w), { full: 22.5, year: null, plus: 44, plan: null, "single-topic": 11 });
});

test("G2 fortune-paid.js reads the one table: no price literal, null shows the not-set label, owner values flow through", () => {
  const src = read("fortune-paid.js");
  assert.ok(!/PRICES\s*=\s*\{[^}]*\d/.test(src), "no price numbers in fortune-paid.js");
  assert.match(src, /lensiq-rates\.js/);
  // relock2 (owner-approved 2026-12-24, entry 204, T2): fortune-paid.js may name pay/index.html exactly once in code, nothing else of the
  // pay page (as strict as pay-s61-1223 T8 after its relock3: no pay.html, no lensiq-pay*, no pay.js / pay.css, every pay/ is pay/index.html)
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.ok(!/pay\.html|lensiq-pay|(?<![\w-])pay\.(?:js|css)/.test(src), "fortune-paid.js names no pay file but the page");
  assert.ok((src.match(/\bpay\/[^\s"'`)]*/g) || []).every(x => x === "pay/index.html"), "fortune-paid.js: pay/index.html only");
  assert.equal((code.match(/["']pay\/index\.html["']/g) || []).length, 1, "fortune-paid.js: pay/index.html once in code");
  assert.equal((code.match(/\bpay\//g) || []).length, 1, "fortune-paid.js: no other pay/ path in code");
  const P = require("../../fortune-paid.js");
  const had = Object.prototype.hasOwnProperty.call(globalThis, "LENSIQ_OWNER_VALUES");
  try {
    delete globalThis.LENSIQ_OWNER_VALUES;
    assert.deepEqual(Object.keys(P.PRICES), ["single-topic", "full", "year", "plus", "plan"]); // relock (owner entry 214): no group
    for (const k of Object.keys(P.PRICES)) assert.equal(P.PRICES[k], null, k);
    globalThis.LENSIQ_FORTUNE_PAID = true;
    for (const [l, want] of [["th", "ราคายังไม่กำหนด"], ["en", "Price not set yet"], ["zh", "价格尚未设定"]]) {
      // relock4 (owner entry 214): a package with no price has no row and no offer (it used to show the not-set text); the not-set text stays
      // in the table (P.label) and on a tapped plan of the pay page
      assert.deepEqual(P.ladder(l, { monthly: true }), [], l + ": no price, no row");
      assert.deepEqual(P.offers({ lang: l, groups: [{ id: "a", title: "A", free: [], paid: ["x"], offerSafe: true }] }, l), [], l + ": no price, no offer");
      assert.ok(require("../../lensiq-rates.js").label("full-system", l, {}).includes(want));
    }
    globalThis.LENSIQ_OWNER_VALUES = { prices: { "single-topic": 12, "full-system": 34 } };
    assert.equal(P.PRICES["single-topic"], 12); assert.equal(P.PRICES.full, 34); assert.equal(P.PRICES.year, null);
    const lad = P.ladder("th", {});
    assert.match(P.ladder("th", { single: true }).find(r => r.plan === "single-topic").priceText, /12/); assert.match(lad.find(r => r.plan === "full").priceText, /34/);
    assert.equal(lad.find(r => r.plan === "plus"), undefined, "relock3 (G3): no Plus row while the membership is disabled");
  } finally {
    delete globalThis.LENSIQ_FORTUNE_PAID;
    if (!had) delete globalThis.LENSIQ_OWNER_VALUES;
  }
});

test("G3 pay page wiring: owner values -> price table -> pay config, pre-set values win, defaults unchanged", () => {
  const html = read("pay/index.html");
  const at = s => html.indexOf(s);
  assert.ok(at('src="../lensiq-owner-values.js') > -1, "owner values loaded");
  assert.ok(at('src="../lensiq-owner-values.js') < at('src="../lensiq-rates.js'), "owner values before the table");
  assert.match(html, /<script src="\.\.\/lensiq-rates\.js\?v=\d+" data-lq-prices="pay"><\/script>/);
  assert.ok(at('src="../lensiq-rates.js') < at('src="../lensiq-pay-config.js'), "table before the pay config");
  const P = T();
  // nothing injected: the pay config's placeholders stay exactly as before
  let w = {}; P.applyToPay(w); w = inPage(["lensiq-pay-config.js"], w);
  assert.equal(w.LENSIQ_PROMPTPAY_ID, "PROMPTPAY_ID_PLACEHOLDER"); assert.equal(w.LENSIQ_STAFF_PIN, "STAFF_PIN_PLACEHOLDER");
  assert.deepEqual(plain(w.LENSIQ_PRICES), { full: null, "single-topic": null, "bundle-3": null, couple: null, tourist: null, year: null, plus: null });
  // injected owner values reach the pay config
  const id = syntheticId(), pin = synthPin();
  w = { LENSIQ_OWNER_VALUES: { promptpayId: id, staffPin: pin, prices: { "single-topic": 10, "full-system": 20, membership: 30 } } };
  P.applyToPay(w); w = inPage(["lensiq-pay-config.js"], w);
  assert.equal(w.LENSIQ_PROMPTPAY_ID, id); assert.equal(w.LENSIQ_STAFF_PIN, pin);
  assert.deepEqual(plain(w.LENSIQ_PRICES), { full: 20, "single-topic": 10, "bundle-3": null, couple: null, tourist: null, year: null, plus: null });
  // values set before (as the e2e tests do) are never overwritten
  w = { LENSIQ_PRICES: { full: 5 }, LENSIQ_PROMPTPAY_ID: "x-pre", LENSIQ_STAFF_PIN: "pre-pin", LENSIQ_OWNER_VALUES: { promptpayId: id, staffPin: pin, prices: { "full-system": 20 } } };
  P.applyToPay(w);
  assert.deepEqual(w.LENSIQ_PRICES, { full: 5 }); assert.equal(w.LENSIQ_PROMPTPAY_ID, "x-pre"); assert.equal(w.LENSIQ_STAFF_PIN, "pre-pin");
  // a short PIN or an empty ID in the owner values is not applied
  w = { LENSIQ_OWNER_VALUES: { promptpayId: "  ", staffPin: "12" } }; P.applyToPay(w);
  assert.equal(w.LENSIQ_PROMPTPAY_ID, undefined); assert.equal(w.LENSIQ_STAFF_PIN, undefined);
  // the switch is untouched by the table
  assert.equal(inPage(["lensiq-owner-values.js", "lensiq-pay-config.js"]).LENSIQ_PAY_ON, false);
});

test("G4 committed owner-values file sets nothing; the template holds placeholders only, with exactly the table keys", () => {
  const w = inPage(["lensiq-owner-values.js"]);
  assert.equal(w.LENSIQ_OWNER_VALUES, null);
  assert.deepEqual(inPage(["lensiq-owner-values.js"], { LENSIQ_OWNER_VALUES: { a: 1 } }).LENSIQ_OWNER_VALUES, { a: 1 }, "an injected object is kept");
  const tpl = JSON.parse(read("owner-values.template.json"));
  assert.deepEqual(Object.keys(tpl).filter(k => k !== "_comment").sort(), ["prices", "promptpayId", "staffPin", "vatIncluded"]);
  assert.equal(tpl.promptpayId, "PROMPTPAY_ID_PLACEHOLDER"); assert.equal(tpl.staffPin, "STAFF_PIN_PLACEHOLDER"); assert.equal(tpl.vatIncluded, null);
  assert.deepEqual(Object.keys(tpl.prices), KEYS);
  for (const k of KEYS) assert.equal(tpl.prices[k], null, "template price " + k);
});

test("G5 validate / render: bad input refused; a synthetic valid set renders a file that gives the same values in a page", async () => {
  const { validate, render } = await tool();
  const tpl = JSON.parse(read("owner-values.template.json"));
  assert.equal(validate(tpl).ok, true, "the template is valid (all placeholders)");
  for (const bad of [null, [], "x", { extra: 1 }, { prices: { nope: 5 } }, { prices: { "single-topic": 0 } }, { prices: { "single-topic": "50" } },
    { prices: { "single-topic": 1e8 } }, { prices: { membership: 99 } }, { prices: { "full-year": 99 } }, { prices: { "goal-plan": 99 } },
    { staffPin: "12" }, { staffPin: 1234 }, { promptpayId: "12345" }, { vatIncluded: "yes" }, { prices: [] }]) {
    assert.equal(validate(bad).ok, false, JSON.stringify(bad));
  }
  const id = syntheticId(), pin = synthPin();
  const good = { promptpayId: id, staffPin: pin, vatIncluded: false, prices: { "single-topic": 10, "full-system": 20, tourist: 15.5, couple: null } };
  const v = validate(good);
  assert.equal(v.ok, true, v.errors.join("; "));
  assert.ok(!v.summary.join("\n").includes(id) && !v.summary.join("\n").includes(pin), "the summary never holds a value");
  const js = render(good);
  const w = inPage([js]);
  assert.equal(w.LENSIQ_OWNER_VALUES.promptpayId, id); assert.equal(w.LENSIQ_OWNER_VALUES.staffPin, pin); assert.equal(w.LENSIQ_OWNER_VALUES.vatIncluded, false);
  assert.deepEqual(Object.keys(w.LENSIQ_OWNER_VALUES.prices), KEYS);
  assert.equal(w.LENSIQ_OWNER_VALUES.prices.tourist, 15.5); assert.equal(w.LENSIQ_OWNER_VALUES.prices.membership, null);
  assert.ok(Object.isFrozen(w.LENSIQ_OWNER_VALUES));
  const P = T();
  assert.equal(P.label("tourist", "en", w), "15.50 THB");
  assert.equal(P.vatIncluded(w), false);
  // placeholders render as "not set" (no ID / PIN key at all)
  const w2 = inPage([render(tpl)]);
  assert.ok(!("promptpayId" in w2.LENSIQ_OWNER_VALUES) && !("staffPin" in w2.LENSIQ_OWNER_VALUES));
});

test("G6 the CLI: values file must be ignored + untracked; inject only into a built site; never prints a value", async () => {
  const { main, OUT_NAME, repoStatus } = await tool();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lq-ov-"));
  try {
    const id = syntheticId(), pin = synthPin();
    const vals = path.join(tmp, "values.json");
    fs.writeFileSync(vals, JSON.stringify({ promptpayId: id, staffPin: pin, prices: { "full-system": 20 } }));
    const site = path.join(tmp, "site"); fs.mkdirSync(site);
    fs.copyFileSync(path.join(ROOT, "lensiq-owner-values.js"), path.join(site, OUT_NAME));
    fs.copyFileSync(path.join(ROOT, "lensiq-rates.js"), path.join(site, "lensiq-rates.js"));
    const run = argv => { const out = []; const code = main(argv, { log: s => out.push(s), env: {} }); return { code, out: out.join("\n") }; };
    let r = run(["check", "--file", vals]);
    assert.equal(r.code, 0, r.out); assert.ok(!r.out.includes(id) && !r.out.includes(pin), "check prints no value");
    r = run(["inject", "--file", vals, "--out", site]);
    assert.equal(r.code, 0, r.out); assert.ok(!r.out.includes(id) && !r.out.includes(pin), "inject prints no value");
    const w = inPage([fs.readFileSync(path.join(site, OUT_NAME), "utf8")]);
    assert.equal(w.LENSIQ_OWNER_VALUES.promptpayId, id); assert.equal(w.LENSIQ_OWNER_VALUES.prices["full-system"], 20);
    assert.equal(run(["inject", "--file", vals, "--out", ROOT]).code, 1, "never into the repo itself");
    const empty = path.join(tmp, "empty"); fs.mkdirSync(empty);
    assert.equal(run(["inject", "--file", vals, "--out", empty]).code, 1, "not a built site");
    assert.notEqual(run(["inject", "--file", vals]).code, 0, "inject needs --out");
    fs.writeFileSync(vals, JSON.stringify({ prices: { membership: 9 } }));
    assert.equal(run(["check", "--file", vals]).code, 1, "a disabled key with a price is refused");
    fs.writeFileSync(vals, "{not json");
    assert.equal(run(["check", "--file", vals]).code, 1);
    assert.equal(run(["check", "--file", path.join(tmp, "missing.json")]).code, 1);
    // --from-env (a deploy job secret): same validation, no value printed
    const out = []; const code = main(["check", "--from-env", "LQ_OV_TEST"], { log: s => out.push(s), env: { LQ_OV_TEST: JSON.stringify({ staffPin: pin }) } });
    assert.equal(code, 0); assert.ok(!out.join("\n").includes(pin));
    // a values file inside the repo that is NOT git-ignored is refused (the template is such a file)
    assert.equal(run(["check", "--file", path.join(ROOT, "owner-values.template.json")]).code, 1);
    const st = repoStatus(path.join(ROOT, "owner-values.local.json"));
    assert.equal(st.inside, true); assert.equal(st.ignored, true); assert.equal(st.tracked, false);
    assert.equal(repoStatus(vals).inside, false);
    // the committed lensiq-owner-values.js is untouched by all of the above
    assert.equal(inPage(["lensiq-owner-values.js"]).LENSIQ_OWNER_VALUES, null);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("G7 git hygiene: the real-values file is git-ignored and untracked; no pii-scan finding or long digit run in this slot's files", async () => {
  const ign = spawnSync("git", ["-C", ROOT, "check-ignore", "-q", "--no-index", "owner-values.local.json"]);
  assert.equal(ign.status, 0, ".gitignore must ignore owner-values.local.json");
  const sub = spawnSync("git", ["-C", ROOT, "check-ignore", "-q", "--no-index", "booth.owner-values.local.json"]);
  assert.equal(sub.status, 0, ".gitignore must ignore *.owner-values.local.json");
  const tracked = execFileSync("git", ["-C", ROOT, "ls-files"], { encoding: "utf8" }).split("\n");
  assert.ok(!tracked.some(f => /(^|\/)([^/]*\.)?owner-values\.local\.json$/.test(f)), "no owner-values.local.json is tracked");
  assert.ok(tracked.includes("owner-values.template.json"), "the template is committed");
  const { scanText } = await import("../../tools/pii-scan.mjs");
  for (const f of NEW_FILES.concat(["fortune-paid.js", "pay/index.html", ".gitignore"])) {
    if (!fs.existsSync(path.join(ROOT, f))) { assert.ok(/^docs\/|e2e/.test(f), "missing " + f); continue; }
    const s = read(f);
    const hits = scanText(s, f);
    assert.deepEqual(hits.map(h => h.type + " line " + h.line), [], f + ": pii-scan finding");
    assert.ok(!/\d{9,}/.test(s), f + ": no long digit run (phone / ID shaped)");
    assert.ok(!/\b0[689]\d{8}\b/.test(s), f + ": no phone-shaped number");
  }
  for (const f of ["lensiq-rates.js", "lensiq-owner-values.js"]) {
    const s = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    for (const re of [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/, /importScripts/, /https?:\/\//, /\bnew Image\b/, /\.src\s*=/, /document\.cookie/])
      assert.ok(!re.test(s), f + " must not match " + re);
  }
});
