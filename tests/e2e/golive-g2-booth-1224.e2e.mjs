// tests/e2e/golive-g2-booth-1224.e2e.mjs — FIXED TEST SET, slot golive G2 / T6 (owner entries 204 / 205 / 206): the booth pay flow
// on CI with the ONE price table. Written and locked (evals-locks/golive-g2-1224.sha256) BEFORE lensiq-rates.js /
// lensiq-owner-values.js exist. Headless Chrome, 390 x 844, booth address (?booth). Every switch is flipped ONLY inside this test's
// page context with an init script, in a throwaway (isolated) browser context; the shipped config keeps every switch OFF and every
// owner value a placeholder. Owner values are synthetic, built in the page at run time (PromptPay ID with a valid check digit, a
// letters PIN, small prices); the init script sets window.LENSIQ_OWNER_VALUES exactly as the deploy-time lensiq-owner-values.js does.
//   B1 booth, pay switch ON, no owner values (TH / EN / ZH): every reading shows the table's not-set text ("ราคายังไม่กำหนด"),
//      the placeholder note shows, choosing a reading says "not ready" and draws no QR; window.LQPrices is the table with every
//      price null; the owner-values file, then the table, load before the pay config; nothing stored; same-origin GET only
//   B2 booth, pay switch ON, synthetic owner values: the launch prices show from the table, the disabled keys (year = full-year,
//      plus = membership) stay "not set" and cannot be paid; choose -> QR with the amount; staff PIN unlocks; LQPay.isUnlocked
//      is true in that context and after a reload; a NEW throwaway context is still locked; a slip unlocks another reading
//   B3 a fortune page under ?booth with the paid switch ON (init script only): fortune-paid.js brings the owner values and the table;
//      with none injected every price is null and the ladder text is the not-set text; with synthetic values the ladder shows them
//   B4 shipped defaults (no init switch): pay page OFF note only, LQPrices still all null, no pay storage, placeholders kept
import { assert } from "./cdp.mjs";
import { sleep } from "./crisis-escape-guard-kit.mjs";

const S = JSON.stringify;
const SYNTH = `(function(){var b="12345"+"67890"+"12",s=0;for(var i=0;i<12;i++)s+=+b[i]*(13-i);return b+((11-(s%11))%10);})()`;
const PIN = ["pin", "booth", "g2"].join("-");
const NOT_SET = { th: "ราคายังไม่กำหนด", en: "Price not set yet", zh: "价格尚未设定" };
const OWNER = `window.LENSIQ_OWNER_VALUES={promptpayId:${SYNTH},staffPin:${S(PIN)},vatIncluded:true,` +
  `prices:{"single-topic":10,"full-system":20,"bundle-3":30,"couple":25,"tourist":15}};`;
const preset = (lang, o) => [
  `try{localStorage.setItem("lq-lang",${S(lang)});}catch(e){}`,
  ...(o.pay ? [`window.LENSIQ_PAY_ON=true;`] : []),
  ...(o.paid ? [`window.LENSIQ_FORTUNE_PAID=true;`] : []),
  ...(o.owner ? [OWNER] : [])
];
async function open(browser, base, url, lang, o, ready) {
  const p = await browser.newPage(null, { isolated: true, initScripts: preset(lang, o) });
  await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await p.goto(`${base}/${url}`);
  await p.waitFor(ready, 20000);
  await sleep(400);
  return p;
}
const PAY_READY = `document.readyState === "complete" && !!document.getElementById("payRoot") && document.getElementById("payRoot").children.length > 0`;
const payUrl = lang => `pay/index.html?booth&lang=${lang}&nosw`;
const click = sel => `(() => { const e = document.querySelector(${S(sel)}); if (!e) throw new Error("no " + ${S(sel)}); e.click(); return true; })()`;
const vis = sel => `(() => { const e = document.querySelector(${S(sel)}); if (!e) return false;
  const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility === "visible"; })()`;
const prices = `[...document.querySelectorAll("[data-pay-plan]")].map(b => ({ k: b.getAttribute("data-pay-plan"), u: b.getAttribute("data-unlocked"),
  t: (b.querySelector(".pay-price") || {}).textContent || "" }))`;
const storage = `(() => { const o = {}; for (const k of Object.keys(localStorage)) o[k] = localStorage.getItem(k); return o; })()`;
const attach = tag => `(async () => {
  const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="), c => c.charCodeAt(0));
  const f = new File([png, new TextEncoder().encode(${S(tag)})], "slip.png", { type: "image/png" }), dt = new DataTransfer(); dt.items.add(f);
  const i = document.getElementById("paySlip"); i.files = dt.files; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`;
function sameOrigin(p, base, bad, label) {
  for (const r of p.requests) {
    if (/^(data|blob|about):/.test(r.url)) continue;
    let u; try { u = new URL(r.url); } catch { continue; }
    if (u.origin !== new URL(base).origin) bad.push(`[${label}] off-origin request ${r.url}`);
    else if (r.method !== "GET" || r.postData) bad.push(`[${label}] non-GET / body request ${r.method} ${r.url}`);
    if (/\/(v1|api)\//.test(r.url)) bad.push(`[${label}] backend request ${r.url}`);
  }
}
const idx = (p, re) => p.requests.findIndex(r => re.test(r.url));
function order(p, bad, label) {
  const a = idx(p, /\/lensiq-owner-values\.js/), b = idx(p, /\/lensiq-rates\.js/), c = idx(p, /\/lensiq-pay-config\.js/);
  if (a < 0 || b < 0 || c < 0 || !(a < b && b < c)) bad.push(`[${label}] load order owner values ${a} < table ${b} < pay config ${c} not met`);
}
const errors = (p, bad, label) => { for (const e of p.consoleErrors.slice(0, 3)) bad.push(`[${label}] console ${e.kind}: ${String(e.text || "").slice(0, 140)}`); };

async function notSet(browser, base, lang, bad) {
  const label = `B1 ${lang}`; let p;
  try {
    p = await open(browser, base, payUrl(lang), lang, { pay: true }, `document.readyState === "complete" && !!document.querySelector("h1")`);
    // relock4 (owner entry 214): a package with no price is not listed; with no owner values nothing is listed and the page says so
    const rows = await p.evaluate(prices);
    if (rows.length) bad.push(`[${label}] ${rows.length} packages listed without a price: ${S(rows)}`);
    if (!(await p.evaluate(vis(`[data-pay="none-listed"]`)))) bad.push(`[${label}] no "nothing on sale" line`);
    if (!(await p.evaluate(vis(`[data-pay="placeholder-note"]`)))) bad.push(`[${label}] no placeholder note`);
    const t = await p.evaluate(`(() => { const P = window.LQPrices; if (!P) return null;
      return { keys: P.KEYS, nulls: P.KEYS.every(k => P.price(k) === null), label: P.label("single-topic", ${S(lang)}), vat: P.vatIncluded(),
        mem: P.PACKAGES.membership.enabled }; })()`);
    if (!t) bad.push(`[${label}] window.LQPrices missing`);
    else {
      if (!t.nulls) bad.push(`[${label}] a table price is not null`);
      if (t.label !== NOT_SET[lang]) bad.push(`[${label}] table label ${S(t.label)}`);
      if (t.vat !== null) bad.push(`[${label}] VAT decided: ${S(t.vat)}`);
      if (t.mem !== false) bad.push(`[${label}] membership enabled`);
      for (const k of ["single-topic", "full-system", "bundle-3", "couple", "tourist", "membership"]) if (!t.keys.includes(k)) bad.push(`[${label}] no table key ${k}`);
    }
    if (await p.evaluate(`!!document.querySelector("canvas#payQr") || !!document.querySelector("[data-pay-plan]")`)) bad.push(`[${label}] QR or plan card drawn without a price`);
    if ((await p.evaluate(`window.LENSIQ_PROMPTPAY_ID`)) !== "PROMPTPAY_ID_PLACEHOLDER") bad.push(`[${label}] PromptPay ID not the placeholder`);
    const st = await p.evaluate(storage);
    if (st["lq-pay-unlock"] != null || st["lq-pay-used"] != null) bad.push(`[${label}] storage written: ${S(st)}`);
    order(p, bad, label); sameOrigin(p, base, bad, label); errors(p, bad, label);
  } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
}

async function unlockFlow(browser, base, bad) {
  const label = "B2 th"; let p, q;
  try {
    p = await open(browser, base, payUrl("th"), "th", { pay: true, owner: true }, PAY_READY);
    const rows = await p.evaluate(prices), by = Object.fromEntries(rows.map(r => [r.k, r.t]));
    if (!/20/.test(by.full || "") || !/บาท/.test(by.full || "")) bad.push(`[${label}] full price text ${S(by.full)}`);
    if (!/10/.test(by["single-topic"] || "")) bad.push(`[${label}] single-topic price text ${S(by["single-topic"])}`);
    // relock (owner entry 214): the disabled year / plus (and the old group) are not listed at all; the launch set is (tourist: booth)
    for (const k of ["year", "plus", "group"]) if (by[k] !== undefined) bad.push(`[${label}] ${k} listed: ${S(by[k])}`);
    for (const k of ["full", "single-topic", "bundle-3", "couple", "tourist"]) if (by[k] === undefined || !/\d/.test(by[k])) bad.push(`[${label}] ${k} not listed with its price: ${S(by[k])}`);
    if ((await p.evaluate(`window.LENSIQ_STAFF_PIN`)) !== PIN) bad.push(`[${label}] staff PIN not taken from the owner values`);
    // relock (owner entry 214): membership has no card; an old plan=plus / plan=group link chooses nothing and draws no QR
    for (const old of ["plus", "group"]) {
      await p.goto(base + "/" + payUrl("th") + "&plan=" + old); await p.waitFor(PAY_READY, 10000);
      const drawn = `!!document.querySelector("canvas#payQr") || !!document.querySelector('[data-pay-plan="' + ${S(old)} + '"]')`;
      if (await p.evaluate(`${drawn} || !!document.querySelector('[data-pay-plan][aria-pressed="true"]')`)) bad.push(`[${label}] QR, card or choice for the old plan ${old}`);
    }
    await p.evaluate(click(`[data-pay-plan="full"]`));
    await p.waitFor(`document.querySelectorAll("canvas#payQr").length === 1`, 10000);
    const payload = await p.evaluate(`document.getElementById("payQr").getAttribute("data-payload")`);
    if (!/540520\.00/.test(payload || "")) bad.push(`[${label}] QR payload has no amount tag for 20.00`);
    await p.evaluate(click(`[data-pay="staff-open"]`));
    await p.waitFor(`!!document.getElementById("payPin")`, 5000);
    await p.evaluate(`(() => { const i = document.getElementById("payPin"); i.value = ${S(PIN)}; return true; })()`);
    await p.evaluate(click(`[data-pay="staff-ok"]`));
    await p.waitFor(`document.querySelector('[data-pay-plan="full"]').getAttribute("data-unlocked") === "1"`, 5000);
    if (!(await p.evaluate(`window.LQPay.isUnlocked("full") === true`))) bad.push(`[${label}] LQPay.isUnlocked("full") not true after the PIN`);
    if (await p.evaluate(`window.LQPay.isUnlocked("single-topic")`)) bad.push(`[${label}] single-topic unlocked by the full PIN`);
    // a slip unlocks another reading
    await p.evaluate(click(`[data-pay-plan="single-topic"]`));
    await p.waitFor(`!!document.getElementById("paySlip")`, 8000);
    await p.evaluate(attach("G2"));
    await p.waitFor(`document.querySelector('[data-pay-plan="single-topic"]').getAttribute("data-unlocked") === "1"`, 5000);
    await p.reload();
    await p.waitFor(PAY_READY, 15000); await sleep(400);
    if (!(await p.evaluate(`window.LQPay.isUnlocked("full") && window.LQPay.isUnlocked("single-topic")`))) bad.push(`[${label}] unlock lost after a reload`);
    order(p, bad, label); sameOrigin(p, base, bad, label); errors(p, bad, label);
    // a new throwaway context (another device): still locked
    q = await open(browser, base, payUrl("th"), "th", { pay: true, owner: true }, PAY_READY);
    if (await q.evaluate(`window.LQPay.isUnlocked("full") || window.LQPay.isUnlocked("single-topic")`)) bad.push(`[${label}] a new context is unlocked`);
    if ((await q.evaluate(`document.querySelector('[data-pay-plan="full"]').getAttribute("data-unlocked")`)) !== "0") bad.push(`[${label}] new context shows unlocked`);
  } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); if (q) await q.close(); }
}

async function fortuneSide(browser, base, lang, owner, bad) {
  const label = `B3 ${lang} owner ${owner}`; let p;
  try {
    p = await open(browser, base, `horoscope.html?booth&lang=${lang}&nosw`, lang, { paid: true, owner },
      `document.readyState === "complete" && !!window.LQPaid && !!window.LQPrices`);
    const r = await p.evaluate(`(() => { const P = window.LQPaid; return { prices: Object.assign({}, P.PRICES),
      ladder: P.ladder(${S(lang)}, { monthly: true }).map(x => ({ plan: x.plan, t: x.priceText })),
      ladder1: P.ladder(${S(lang)}, { monthly: true, single: true }).map(x => ({ plan: x.plan, t: x.priceText })) }; })()`);
    if (!owner) {
      for (const k of Object.keys(r.prices)) if (r.prices[k] !== null) bad.push(`[${label}] ${k} price ${r.prices[k]}`);
      for (const x of r.ladder) if (!x.t.includes(NOT_SET[lang]) || /\d/.test(x.t)) bad.push(`[${label}] ladder ${x.plan} ${S(x.t)}`);
    } else {
      if (r.prices["single-topic"] !== 10 || r.prices.full !== 20) bad.push(`[${label}] prices ${S(r.prices)}`);
      // relock (owner entry 214): no group row; one row for Full, or for single-topic on a one-paid-group reading
      const g = r.ladder1.find(x => x.plan === "single-topic"), f = r.ladder.find(x => x.plan === "full");
      const wrong = r.ladder.some(x => x.plan === "group" || x.plan === "single-topic") || r.ladder1.some(x => x.plan === "full");
      if (!g || !/10/.test(g.t) || !f || !/20/.test(f.t) || wrong) bad.push(`[${label}] ladder ${S(r.ladder)} ${S(r.ladder1)}`);
    }
    const a = idx(p, /\/lensiq-owner-values\.js/), b = idx(p, /\/lensiq-rates\.js/);
    if (a < 0 || b < 0 || a > b) bad.push(`[${label}] owner values ${a} / table ${b} not loaded in order`);
    sameOrigin(p, base, bad, label);
  } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
}

async function shipped(browser, base, lang, bad) {
  const label = `B4 ${lang}`; let p;
  try {
    p = await open(browser, base, payUrl(lang), lang, {}, PAY_READY);
    if (!(await p.evaluate(`!!document.querySelector('[data-pay="off"]')`))) bad.push(`[${label}] no off note`);
    if (await p.evaluate(`document.querySelectorAll("[data-pay-plan]").length > 0`)) bad.push(`[${label}] pay UI drawn while OFF`);
    if ((await p.evaluate(`window.LENSIQ_PAY_ON`)) !== false) bad.push(`[${label}] LENSIQ_PAY_ON not false`);
    if ((await p.evaluate(`window.LENSIQ_OWNER_VALUES`)) !== null) bad.push(`[${label}] committed owner values not null`);
    if (!(await p.evaluate(`!!window.LQPrices && window.LQPrices.KEYS.every(k => window.LQPrices.price(k) === null)`))) bad.push(`[${label}] table not all null`);
    if ((await p.evaluate(`window.LENSIQ_STAFF_PIN`)) !== "STAFF_PIN_PLACEHOLDER") bad.push(`[${label}] PIN not the placeholder`);
    const st = await p.evaluate(storage);
    if (st["lq-pay-unlock"] != null || st["lq-pay-used"] != null) bad.push(`[${label}] storage written while OFF`);
    if (idx(p, /qrcode|lensiq-promptpay/) > -1) bad.push(`[${label}] QR library requested while OFF`);
    sameOrigin(p, base, bad, label); errors(p, bad, label);
  } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("B1 booth, pay ON, no owner values: every reading 'ราคายังไม่กำหนด' (TH / EN / ZH), no QR, table all null, load order", async () => {
      const bad = []; for (const l of ["th", "en", "zh"]) await notSet(browser, base, l, bad);
      assert(!bad.length, bad.join("\n"));
    });
    await check("B2 booth, synthetic owner values: table prices, disabled keys unpaid, QR amount, PIN + slip unlock, reload, new context locked", async () => {
      const bad = []; await unlockFlow(browser, base, bad);
      assert(!bad.length, bad.join("\n"));
    });
    await check("B3 fortune page ?booth, paid ON: fortune-paid.js loads the owner values + table; null -> not-set text; values flow through", async () => {
      const bad = []; for (const l of ["th", "en", "zh"]) await fortuneSide(browser, base, l, false, bad);
      await fortuneSide(browser, base, "th", true, bad);
      assert(!bad.length, bad.join("\n"));
    });
    await check("B4 shipped defaults: OFF note only, table all null, committed owner values null, placeholders, nothing stored", async () => {
      const bad = []; for (const l of ["th", "en", "zh"]) await shipped(browser, base, l, bad);
      assert(!bad.length, bad.join("\n"));
    });
  } finally { await browser.close(); }
}
