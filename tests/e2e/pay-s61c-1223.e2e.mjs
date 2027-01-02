// RE-LOCK relock172 (2027-01-02, lane fix2 integ-golive-stack2-0102, owner approval 2 Jan 2027, PARKED 257 (1)):
//   S2 pin=false: wait for [data-pay="no-path"] and assert no QR (copyfix H1 checks unlock methods before the QR).
// tests/e2e/pay-s61c-1223.e2e.mjs — FIXED TEST SET, slot S61c (owner entry 202): a customer SLIP UPLOAD unlocks (honour-based; the
// owner accepts the risk). Written and locked (evals-locks/pay-s61c-1223.sha256) before the code change. Headless Chrome, 390 x 844.
// The pay switch is forced ON only inside this test with an init script (as in pay-s61-1223.e2e.mjs); the shipped config keeps
// LENSIQ_PAY_ON false and every owner value a placeholder. Synthetic PromptPay ID built in the page; synthetic slip images built in the page.
//   S1 slip unlocks (TH / EN / ZH, light + dark): choose a plan, attach a slip -> unlocked on this device with the honest "slip, money
//      not checked" note; storage keeps 16-hex flags only (lq-pay-unlock h + lq-pay-used), no image / slip key; the SAME slip on another
//      plan is refused with a visible message and nothing unlocks; a different slip unlocks it; AA, no overflow; same-origin GET only
//   S2 LENSIQ_PAY_SLIP_UNLOCK false: no slip input; staff PIN still offered; with no staff PIN either, a visible "no way to unlock
//      here" message; nothing stored
//   S3 shipped defaults (switch OFF): no lq-pay-used / lq-pay-unlock write, no slip input
import { assert } from "./cdp.mjs";
import { sleep } from "./crisis-escape-guard-kit.mjs";

const S = JSON.stringify;
const SYNTH = `(function(){var b="1234567890"+"12",s=0;for(var i=0;i<12;i++)s+=+b[i]*(13-i);return b+((11-(s%11))%10);})()`;
const preset = (lang, o) => [
  `try{localStorage.setItem("lq-lang",${S(lang)});}catch(e){}`,
  ...(o.on ? [`window.LENSIQ_PAY_ON=true;`] : []),
  ...(o.cfg ? [`window.LENSIQ_PROMPTPAY_ID=${SYNTH};window.LENSIQ_PRICES={full:20,"single-topic":10,"bundle-3":30,couple:40};`] : []),
  ...(o.pin ? [`window.LENSIQ_STAFF_PIN="4829";`] : []),
  ...(o.slipOff ? [`window.LENSIQ_PAY_SLIP_UNLOCK=false;`] : [])
];

const CHECKS = `(() => {
  const root = document.getElementById("payRoot"); const out = { overflow: 0, off: [], contrast: [], n: 0 };
  if (!root) { out.noRoot = true; return out; }
  out.overflow = Math.max(0, document.documentElement.scrollWidth - innerWidth);
  const parse = s => { const m = /rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:\\s*[,/]\\s*([\\d.]+%?))?\\s*\\)/.exec(s || "");
    if (!m) return null; const a = m[4] == null ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : +m[4]; return [+m[1], +m[2], +m[3], a]; };
  const over = (t, u) => [0, 1, 2].map(i => t[i] * t[3] + u[i] * (1 - t[3]));
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  const back = el => { const layers = []; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e);
      if (cs.backgroundImage !== "none") return null; const c = parse(cs.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 0.99) break; } }
    let u = dark ? [18, 18, 18] : [255, 255, 255]; for (let i = layers.length - 1; i >= 0; i--) u = over(layers[i], u); return u; };
  const shown = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x);
      if (cs.display === "none" || cs.visibility !== "visible" || +cs.opacity < 0.05) return false; }
    return true; };
  for (const e of root.querySelectorAll("*")) {
    if (!shown(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.right > innerWidth + 1 || r.left < -1)
      out.off.push(e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + " " + Math.round(r.left) + ".." + Math.round(r.right));
    const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    out.n++;
    const cs = getComputedStyle(e), fg = parse(cs.color), bg = back(e); if (!fg || !bg) continue;
    const c = over(fg, bg), px = parseFloat(cs.fontSize), big = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700), r2 = ratio(c, bg);
    if (r2 < (big ? 3 : 4.5)) out.contrast.push(e.tagName.toLowerCase() + "." + String(e.className).slice(0, 30) + " " + r2.toFixed(2) + " " + (e.textContent || "").trim().slice(0, 30));
  }
  return out;
})()`;

async function open(browser, base, lang, theme, o) {
  const p = await browser.newPage(null, { isolated: true, initScripts: preset(lang, o) });
  await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await p.goto(`${base}/pay/index.html?lang=${lang}&nosw`);
  await p.waitFor(`document.readyState === "complete" && !!document.getElementById("payRoot") && document.getElementById("payRoot").children.length > 0`, 15000);
  await sleep(500);
  return p;
}
const vis = sel => `(() => { const e = document.querySelector(${S(sel)}); if (!e) return false;
  const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility === "visible"; })()`;
const click = sel => `(() => { const e = document.querySelector(${S(sel)}); if (!e) throw new Error("no " + ${S(sel)}); e.click(); return true; })()`;
const unl = pl => `document.querySelector('[data-pay-plan="${pl}"]').getAttribute("data-unlocked")`;
const storage = `(() => { const o = {}; for (const k of Object.keys(localStorage)) o[k] = localStorage.getItem(k); return o; })()`;
// the same 1 x 1 PNG plus a trailing tag, so each tag is a different file (a different hash); built in the page, never a real slip
const attach = tag => `(async () => {
  const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="), c => c.charCodeAt(0));
  const f = new File([png, new TextEncoder().encode(${S(tag)})], "slip.png", { type: "image/png" }), dt = new DataTransfer(); dt.items.add(f);
  const i = document.getElementById("paySlip"); i.files = dt.files; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`;
const sameOriginGets = (p, base, bad, label) => {
  for (const r of p.requests) {
    if (/^(data|blob|about):/.test(r.url)) continue;
    let u; try { u = new URL(r.url); } catch { continue; }
    if (u.origin !== new URL(base).origin) bad.push(`[${label}] off-origin request ${r.url}`);
    else if (r.method !== "GET" || r.postData) bad.push(`[${label}] non-GET / body request ${r.method} ${r.url}`);
    if (/\/(v1|api)\//.test(r.url)) bad.push(`[${label}] backend request ${r.url}`);
  }
};
function layout(L, label, bad) {
  if (L.noRoot) { bad.push(`[${label}] no #payRoot`); return; }
  if (L.overflow > 1) bad.push(`[${label}] horizontal overflow ${L.overflow} px`);
  for (const e of L.off.slice(0, 4)) bad.push(`[${label}] off screen: ${e}`);
  for (const e of L.contrast.slice(0, 5)) bad.push(`[${label}] contrast: ${e}`);
  if (L.n < 3) bad.push(`[${label}] almost no text drawn (${L.n})`);
}
function flagsOnly(st, label, bad) {
  for (const k of Object.keys(st)) {
    if (/slip|image|photo/i.test(k)) bad.push(`[${label}] storage key ${k}`);
    if (/^lq-pay/.test(k) && /[0-9a-f]{17,}/i.test(st[k])) bad.push(`[${label}] ${k} holds a hex run longer than 16`);
    if (/^lq-pay/.test(k) && st[k].length > 2000) bad.push(`[${label}] ${k} is ${st[k].length} chars`);
  }
  let used = null; try { used = JSON.parse(st["lq-pay-used"] || "null"); } catch { /* bad */ }
  if (!Array.isArray(used) || !used.length || used.some(u => !/^[0-9a-f]{16}$/.test(u))) bad.push(`[${label}] lq-pay-used not a list of 16-hex flags: ${S(st["lq-pay-used"])}`);
}

async function slipUnlocks(browser, base, lang, theme, bad) {
  const label = `slip ${lang} ${theme}`; let p;
  try {
    p = await open(browser, base, lang, theme, { on: true, cfg: true, pin: true });
    await p.evaluate(click(`[data-pay-plan="full"]`));
    await p.waitFor(`!!document.getElementById("paySlip")`, 8000);
    await p.evaluate(attach("A"));
    await p.waitFor(`document.querySelector('[data-pay-plan="full"]').getAttribute("data-unlocked") === "1"`, 5000);
    if (!(await p.evaluate(vis(`[data-pay="unlocked"]`)))) bad.push(`[${label}] no unlocked message`);
    if (!(await p.evaluate(vis(`[data-pay="slip-done"]`)))) bad.push(`[${label}] no honest slip note after a slip unlock`);
    if ((await p.evaluate(unl("single-topic"))) !== "0") bad.push(`[${label}] single-topic unlocked by the full slip`);
    let st = await p.evaluate(storage);
    let tok = null; try { tok = JSON.parse(st["lq-pay-unlock"]); } catch { /* bad */ }
    if (!tok || !tok.full || tok.full.m !== "slip" || !/^[0-9a-f]{16}$/.test(tok.full.h || "") || !(tok.full.exp > Date.now())) bad.push(`[${label}] slip token ${S(tok)}`);
    flagsOnly(st, label, bad);
    layout(await p.evaluate(CHECKS), label + " (unlocked)", bad);
    // the same slip on another plan: refused, visible message, nothing unlocked
    await p.evaluate(click(`[data-pay-plan="single-topic"]`));
    await p.waitFor(`!!document.getElementById("paySlip")`, 5000);
    await p.evaluate(attach("A")); await sleep(600);
    if ((await p.evaluate(unl("single-topic"))) !== "0") bad.push(`[${label}] the same slip unlocked a second plan`);
    if (!(await p.evaluate(vis(`[data-pay="slip-msg"]`)))) bad.push(`[${label}] no message for a reused slip`);
    st = await p.evaluate(storage);
    try { tok = JSON.parse(st["lq-pay-unlock"]); } catch { tok = null; }
    if (tok && tok["single-topic"]) bad.push(`[${label}] a single-topic token was stored for a reused slip`);
    layout(await p.evaluate(CHECKS), label + " (reused)", bad);
    // a different slip unlocks it
    await p.evaluate(attach("B"));
    await p.waitFor(`document.querySelector('[data-pay-plan="single-topic"]').getAttribute("data-unlocked") === "1"`, 5000);
    st = await p.evaluate(storage);
    flagsOnly(st, label, bad);
    let used = []; try { used = JSON.parse(st["lq-pay-used"]); } catch { /* bad */ }
    if (used.length !== 2) bad.push(`[${label}] lq-pay-used holds ${used.length} flags, expected 2`);
    // after a reload the plans stay unlocked
    await p.goto(`${base}/pay/index.html?lang=${lang}&nosw`); await sleep(800);
    if ((await p.evaluate(unl("full"))) !== "1" || (await p.evaluate(unl("single-topic"))) !== "1") bad.push(`[${label}] not unlocked after reload`);
    sameOriginGets(p, base, bad, label);
    for (const e of p.consoleErrors.slice(0, 3)) bad.push(`[${label}] console ${e.kind}: ${String(e.text || "").slice(0, 140)}`);
  } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
}

async function slipOff(browser, base, lang, bad) {
  for (const pin of [true, false]) {
    const label = `slip off ${lang} pin ${pin}`; let p;
    try {
      p = await open(browser, base, lang, "light", { on: true, cfg: true, pin, slipOff: true });
      await p.evaluate(click(`[data-pay-plan="full"]`));
      await p.waitFor(pin ? `document.querySelectorAll("canvas#payQr").length === 1` : `!!document.querySelector('[data-pay="no-path"]')`, 8000);
      if (!pin && await p.evaluate(`!!document.querySelector("canvas#payQr")`)) bad.push(`[${label}] QR drawn with no unlock method`);
      if (await p.evaluate(`!!document.getElementById("paySlip")`)) bad.push(`[${label}] slip input drawn while the slip path is off`);
      const staff = await p.evaluate(vis(`[data-pay="staff-open"]`));
      if (pin && !staff) bad.push(`[${label}] staff PIN not offered`);
      if (!pin && staff) bad.push(`[${label}] staff button without a PIN`);
      const np = await p.evaluate(vis(`[data-pay="no-path"]`));
      if (!pin && !np) bad.push(`[${label}] no "no way to unlock here" message`);
      if (pin && np) bad.push(`[${label}] no-path message although staff can unlock`);
      const st = await p.evaluate(storage);
      if (st["lq-pay-unlock"] != null || st["lq-pay-used"] != null) bad.push(`[${label}] storage written: ${S(st)}`);
      layout(await p.evaluate(CHECKS), label, bad);
      sameOriginGets(p, base, bad, label);
      for (const e of p.consoleErrors.slice(0, 3)) bad.push(`[${label}] console ${e.kind}: ${String(e.text || "").slice(0, 140)}`);
    } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
  }
}

async function shippedOff(browser, base, lang, bad) {
  const label = `OFF ${lang}`; let p;
  try {
    p = await open(browser, base, lang, "light", {});
    const st = await p.evaluate(storage);
    if (st["lq-pay-unlock"] != null || st["lq-pay-used"] != null) bad.push(`[${label}] storage written while OFF`);
    if (await p.evaluate(`!!document.getElementById("paySlip") || document.querySelectorAll("[data-pay-plan]").length > 0`)) bad.push(`[${label}] pay UI drawn while OFF`);
    if (!(await p.evaluate(`!!document.querySelector('[data-pay="off"]')`))) bad.push(`[${label}] no off note`);
    if ((await p.evaluate(`window.LENSIQ_PAY_ON`)) !== false) bad.push(`[${label}] LENSIQ_PAY_ON not false`);
    if ((await p.evaluate(`window.LENSIQ_PROMPTPAY_ID`)) !== "PROMPTPAY_ID_PLACEHOLDER") bad.push(`[${label}] PromptPay ID is not the placeholder`);
    sameOriginGets(p, base, bad, label);
  } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("S1 slip upload unlocks (honour-based): honest note, 16-hex flags only, one slip = one unlock, " +
      "a different slip unlocks, survives reload, AA, no overflow, same-origin GET only; TH / EN / ZH, light + dark", async () => {
      const bad = []; for (const l of ["th", "en", "zh"]) for (const t of ["light", "dark"]) await slipUnlocks(browser, base, l, t, bad);
      assert(!bad.length, bad.join("\n"));
    });
    await check("S2 LENSIQ_PAY_SLIP_UNLOCK false: no slip input, staff PIN still offered, no-path message without a PIN, nothing stored", async () => {
      const bad = []; for (const l of ["th", "en", "zh"]) await slipOff(browser, base, l, bad);
      assert(!bad.length, bad.join("\n"));
    });
    await check("S3 shipped defaults (switch OFF): no pay storage written, no slip input, placeholders kept", async () => {
      const bad = []; for (const l of ["th", "en", "zh"]) await shippedOff(browser, base, l, bad);
      assert(!bad.length, bad.join("\n"));
    });
  } finally { await browser.close(); }
}
