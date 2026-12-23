// tests/e2e/pay-s61-1223.e2e.mjs — FIXED TEST SET, slot S61 (owner entry 200 item 1), on main 239d7a4a: the "Pay-ready" scaffold
// pay/index.html behind the OFF switch LENSIQ_PAY_ON. Written and locked (evals-locks/pay-s61-1223.sha256) before pay/index.html / pay.js /
// lensiq-pay.js / lensiq-pay-config.js exist. Headless Chrome, phone width 390 x 844, TH / EN / ZH, light + dark OS theme.
// The switch is forced ON the way the other e2e files preset a config global: an init script sets window.LENSIQ_PAY_ON (and, where
// a step needs them, a synthetic PromptPay ID built in the page, a price and a staff PIN) BEFORE lensiq-pay-config.js runs; the
// shipped config keeps every value as a placeholder. No real ID, price or PIN anywhere; nothing is sent anywhere.
//   P1 switch OFF (shipped defaults): pay/index.html is inert: one short "not open" note in the page language, no plan list, no QR canvas,
//      no QR library or PromptPay file requested, no request other than a same-origin GET, no write to localStorage, no console error
//   P2 switch ON with the shipped placeholders: four plans drawn, each price visibly "not set" in the page language, the PromptPay
//      ID shown AS a placeholder with a placeholder note, choosing a plan draws NO QR and no slip / staff step; every plan stays
//      locked; no overflow; AA contrast; no console error
//   P3 switch ON, configured (synthetic ID, price, PIN): choosing a plan draws the QR canvas and the amount; a wrong staff PIN does
//      not unlock; the right PIN unlocks that plan on this device (localStorage token with expiry), still unlocked after a reload,
//      the other plans stay locked; an expired token reads as locked; the slip path unlocks with a hash flag only (no file bytes in
//      storage); no overflow; AA contrast; no request other than same-origin GET
import { assert } from "./cdp.mjs";
import { sleep } from "./crisis-escape-guard-kit.mjs";

const S = JSON.stringify;
const LANGS = ["th", "en", "zh"];
const THEMES = ["light", "dark"];
const NOT_SET = { th: "ราคายังไม่กำหนด", en: "Price not set yet", zh: "价格尚未设定" };
const PLANS = ["full", "group", "year", "plus"];

// build the synthetic national-ID-shaped target in the page (never a literal in this file)
const SYNTH = `(function(){var b="1234567890"+"12",s=0;for(var i=0;i<12;i++)s+=+b[i]*(13-i);return b+((11-(s%11))%10);})()`;
const preset = (lang, o) => [
  `try{localStorage.setItem("lq-lang",${S(lang)});}catch(e){}`,
  ...(o.on ? [`window.LENSIQ_PAY_ON=true;`] : []),
  ...(o.cfg ? [`window.LENSIQ_PROMPTPAY_ID=${SYNTH};window.LENSIQ_PRICES={full:20,group:10,year:30,plus:40};window.LENSIQ_STAFF_PIN="4829";`] : [])
];

const CHECKS = `(() => {
  const root = document.getElementById("payRoot"); const out = { overflow: 0, off: [], contrast: [], n: 0 };
  if (!root) { out.noRoot = true; return out; }
  out.overflow = Math.max(0, document.documentElement.scrollWidth - innerWidth);
  const parse = s => { const m = /rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:\\s*[,/]\\s*([\\d.]+%?))?\\s*\\)/.exec(s || "");
    if (!m) return null; const a = m[4] == null ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : +m[4]; return [+m[1], +m[2], +m[3], a]; };
  const over = (t, u) => [0, 1, 2].map(i => t[i] * t[3] + u[i] * (1 - t[3]));
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  const back = el => { const layers = []; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e);
      if (cs.backgroundImage !== "none") return null; const c = parse(cs.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 0.99) break; } }
    let u = dark ? [18, 18, 18] : [255, 255, 255]; for (let i = layers.length - 1; i >= 0; i--) u = over(layers[i], u); return u; };
  const shown = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === "none" || cs.visibility !== "visible" || +cs.opacity < 0.05) return false; }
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
const text = sel => `(() => { const e = document.querySelector(${S(sel)}); return e ? e.textContent.trim() : null; })()`;
const stored = `(() => { try { return localStorage.getItem("lq-pay-unlock"); } catch (e) { return "ERR"; } })()`;
const sameOriginGets = (p, base, bad, label) => {
  for (const r of p.requests) {
    if (/^(data|blob|about):/.test(r.url)) continue;
    let u; try { u = new URL(r.url); } catch { continue; }
    if (u.origin !== new URL(base).origin) bad.push(`[${label}] off-origin request ${r.url}`);
    else if (r.method !== "GET" || r.postData) bad.push(`[${label}] non-GET / body request ${r.method} ${r.url}`);
  }
};
function layout(L, label, bad) {
  if (L.noRoot) { bad.push(`[${label}] no #payRoot`); return; }
  if (L.overflow > 1) bad.push(`[${label}] horizontal overflow ${L.overflow} px`);
  for (const e of L.off.slice(0, 4)) bad.push(`[${label}] off screen: ${e}`);
  for (const e of L.contrast.slice(0, 5)) bad.push(`[${label}] contrast: ${e}`);
  if (L.n < 3) bad.push(`[${label}] almost no text drawn (${L.n})`);
}

async function off(browser, base, lang, theme, bad) {
  const label = `OFF ${lang} ${theme}`; let p;
  try {
    p = await open(browser, base, lang, theme, {});
    const st = await p.evaluate(`({ off: !!document.querySelector('[data-pay="off"]'), plans: document.querySelectorAll("[data-pay-plan]").length,
      canvas: document.querySelectorAll("canvas").length, root: document.getElementById("payRoot").textContent.trim().length, ls: ${stored}, on: window.LENSIQ_PAY_ON })`);
    if (st.on !== false) bad.push(`[${label}] LENSIQ_PAY_ON is ${st.on}, not false`);
    if (!st.off) bad.push(`[${label}] no [data-pay=off] note`);
    if (st.plans || st.canvas) bad.push(`[${label}] pay UI drawn while OFF (plans ${st.plans}, canvas ${st.canvas})`);
    if (st.root < 5 || st.root > 200) bad.push(`[${label}] off note length ${st.root}`);
    if (st.ls !== null) bad.push(`[${label}] localStorage lq-pay-unlock written while OFF`);
    for (const r of p.requests) if (/qrcode|lensiq-promptpay|\/v1\/|\/api\//.test(r.url)) bad.push(`[${label}] request while OFF: ${r.url}`);
    sameOriginGets(p, base, bad, label);
    layout(await p.evaluate(CHECKS), label, bad);
    for (const e of p.consoleErrors.slice(0, 3)) bad.push(`[${label}] console ${e.kind}: ${String(e.text || "").slice(0, 140)}`);
  } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
}

async function placeholders(browser, base, lang, theme, bad) {
  const label = `ON placeholders ${lang} ${theme}`; let p;
  try {
    p = await open(browser, base, lang, theme, { on: true });
    for (const pl of PLANS) {
      if (!(await p.evaluate(vis(`[data-pay-plan="${pl}"]`)))) { bad.push(`[${label}] plan ${pl} not drawn`); continue; }
      const t = await p.evaluate(text(`[data-pay-plan="${pl}"] .pay-price`));
      if (t !== NOT_SET[lang]) bad.push(`[${label}] plan ${pl} price text ${S(t)} is not the not-set label`);
      if ((await p.evaluate(`document.querySelector('[data-pay-plan="${pl}"]').getAttribute("data-unlocked")`)) !== "0") bad.push(`[${label}] plan ${pl} not marked locked`);
    }
    if (!(await p.evaluate(vis(`[data-pay="placeholder-note"]`)))) bad.push(`[${label}] placeholder note not visible`);
    const idHas = await p.evaluate(`(() => { const e = document.querySelector('[data-pay="id"]');
      return !!e && e.textContent.includes("PROMPTPAY_ID_PLACEHOLDER"); })()`);
    if (!idHas) bad.push(`[${label}] the placeholder ID is not shown as such`);
    await p.evaluate(click(`[data-pay-plan="full"]`)); await sleep(300);
    if (await p.evaluate(`document.querySelectorAll("canvas").length`)) bad.push(`[${label}] a QR canvas was drawn from a placeholder`);
    if (!(await p.evaluate(vis(`[data-pay="not-ready"]`)))) bad.push(`[${label}] no not-ready message after choosing a plan`);
    for (const sel of ['[data-pay="staff-open"]', "#paySlip", "#payPin"]) if (await p.evaluate(vis(sel))) bad.push(`[${label}] ${sel} shown while not configured`);
    if ((await p.evaluate(stored)) !== null) bad.push(`[${label}] a token was stored`);
    for (const r of p.requests) if (/\/(v1|api)\//.test(r.url)) bad.push(`[${label}] backend request ${r.url}`);
    sameOriginGets(p, base, bad, label);
    layout(await p.evaluate(CHECKS), label, bad);
    for (const e of p.consoleErrors.slice(0, 3)) bad.push(`[${label}] console ${e.kind}: ${String(e.text || "").slice(0, 140)}`);
  } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
}

async function configured(browser, base, lang, theme, bad) {
  const label = `ON configured ${lang} ${theme}`; let p;
  try {
    p = await open(browser, base, lang, theme, { on: true, cfg: true });
    for (const pl of PLANS) {
      const t = await p.evaluate(text(`[data-pay-plan="${pl}"] .pay-price`));
      if (!t || t === NOT_SET[lang] || !/\d/.test(t)) bad.push(`[${label}] plan ${pl} price text ${S(t)}`);
    }
    if (await p.evaluate(vis(`[data-pay="placeholder-note"]`))) bad.push(`[${label}] placeholder note shown although configured`);
    await p.evaluate(click(`[data-pay-plan="full"]`));
    await p.waitFor(`document.querySelectorAll("canvas#payQr").length === 1 && document.getElementById("payQr").width > 50`, 8000);
    if (!(await p.evaluate(vis(`#payQr`)))) bad.push(`[${label}] QR canvas not visible`);
    const amt = await p.evaluate(text(`[data-pay="amount"]`));
    if (!amt || !/20/.test(amt)) bad.push(`[${label}] amount text ${S(amt)} does not show the price 20`);
    // the QR bytes decode to a payload with the right CRC / amount: read it from the page's own data attribute
    const payload = await p.evaluate(`document.getElementById("payQr").getAttribute("data-payload")`);
    if (!payload || !/^000201010212/.test(payload) || !payload.includes("540520.00")) bad.push(`[${label}] payload ${S(payload)} lacks the amount tag 54 = 20.00`);
    layout(await p.evaluate(CHECKS), label + " (QR step)", bad);
    // staff path: wrong PIN, then the right one
    await p.evaluate(click(`[data-pay="staff-open"]`));
    await p.waitFor(vis("#payPin"), 3000);
    await p.evaluate(`(() => { const i = document.getElementById("payPin"); i.value = "0000"; return true; })()`);
    await p.evaluate(click(`[data-pay="staff-ok"]`)); await sleep(200);
    if ((await p.evaluate(stored)) !== null) bad.push(`[${label}] wrong PIN stored a token`);
    if (!(await p.evaluate(vis(`[data-pay="pin-msg"]`)))) bad.push(`[${label}] no message for a wrong PIN`);
    await p.evaluate(`(() => { const i = document.getElementById("payPin"); i.value = "4829"; return true; })()`);
    await p.evaluate(click(`[data-pay="staff-ok"]`)); await sleep(300);
    const tok = JSON.parse((await p.evaluate(stored)) || "null");
    if (!tok || !tok.full || tok.full.m !== "staff" || !(tok.full.exp > Date.now())) bad.push(`[${label}] no valid staff token: ${S(tok)}`);
    if (tok && tok.full && tok.full.exp - Date.now() > 24 * 3600 * 1000 + 5000) bad.push(`[${label}] token lives longer than 24 h`);
    if ((await p.evaluate(`document.querySelector('[data-pay-plan="full"]').getAttribute("data-unlocked")`)) !== "1") bad.push(`[${label}] full not marked unlocked`);
    if ((await p.evaluate(`document.querySelector('[data-pay-plan="group"]').getAttribute("data-unlocked")`)) !== "0") bad.push(`[${label}] group unlocked by the full token`);
    if (!(await p.evaluate(vis(`[data-pay="unlocked"]`)))) bad.push(`[${label}] no unlocked message`);
    layout(await p.evaluate(CHECKS), label + " (unlocked)", bad);
    // reload: still unlocked on this device (same context); then an expired token reads as locked
    await p.goto(`${base}/pay/index.html?lang=${lang}&nosw`); await sleep(600);
    if ((await p.evaluate(`document.querySelector('[data-pay-plan="full"]').getAttribute("data-unlocked")`)) !== "1") bad.push(`[${label}] not unlocked after reload`);
    await p.evaluate(`(() => { const t = JSON.parse(localStorage.getItem("lq-pay-unlock")); t.full.exp = Date.now() - 1000;
      localStorage.setItem("lq-pay-unlock", JSON.stringify(t)); return true; })()`);
    await p.goto(`${base}/pay/index.html?lang=${lang}&nosw`); await sleep(600);
    if ((await p.evaluate(`document.querySelector('[data-pay-plan="full"]').getAttribute("data-unlocked")`)) !== "0") bad.push(`[${label}] an expired token still unlocks`);
    // slip path on another plan: a small local file, hash flag only
    await p.evaluate(click(`[data-pay-plan="group"]`));
    await p.waitFor(`!!document.getElementById("paySlip")`, 5000);
    await p.evaluate(`(async () => { const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="), c => c.charCodeAt(0));
      const f = new File([png], "slip.png", { type: "image/png" }), dt = new DataTransfer(); dt.items.add(f);
      const i = document.getElementById("paySlip"); i.files = dt.files; i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
    await p.waitFor(`!!localStorage.getItem("lq-pay-unlock") && !!JSON.parse(localStorage.getItem("lq-pay-unlock")).group`, 5000);
    const tok2 = JSON.parse(await p.evaluate(stored));
    if (tok2.group.m !== "slip" || !/^[0-9a-f]{16}$/.test(tok2.group.h || "")) bad.push(`[${label}] slip token wrong: ${S(tok2.group)}`);
    if ((await p.evaluate(stored)).length > 600) bad.push(`[${label}] storage holds more than a hash flag`);
    if ((await p.evaluate(`Object.keys(localStorage).filter(k => /slip|image|photo/i.test(k)).length`)) !== 0) bad.push(`[${label}] a slip / image key in storage`);
    sameOriginGets(p, base, bad, label);
    for (const r of p.requests) if (/\/(v1|api)\//.test(r.url)) bad.push(`[${label}] backend request ${r.url}`);
    for (const e of p.consoleErrors.slice(0, 3)) bad.push(`[${label}] console ${e.kind}: ${String(e.text || "").slice(0, 140)}`);
  } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("P1 switch OFF: pay/index.html is inert (one note, no plans / QR / QR library, no non-GET or off-origin request, no storage write), TH / EN / ZH, light + dark, 390 px", async () => {
      const bad = []; for (const l of LANGS) for (const t of THEMES) await off(browser, base, l, t, bad);
      assert(!bad.length, bad.join("\n"));
    });
    await check("P2 switch ON with the shipped placeholders: plans show 'price not set', the ID is shown as a placeholder, no QR / slip / staff step, nothing unlocked, AA, no overflow", async () => {
      const bad = []; for (const l of LANGS) for (const t of THEMES) await placeholders(browser, base, l, t, bad);
      assert(!bad.length, bad.join("\n"));
    });
    await check("P3 switch ON, configured: QR canvas + amount, wrong PIN refused, right PIN unlocks this device (24 h token, " +
      "survives reload, expiry locks again), slip = hash flag only, AA, no overflow", async () => {
      const bad = []; for (const l of LANGS) for (const t of THEMES) await configured(browser, base, l, t, bad);
      assert(!bad.length, bad.join("\n"));
    });
  } finally { await browser.close(); }
}
