// tests/e2e/golive-b-1226.e2e.mjs — FIXED TEST SET, phase golive-b-1226 (owner inbox 216, lane B: the items the 2026-12-25 dry run listed as
// "not tested"). Unit half: tests/unit/golive-b-1226.test.js. Headless Chrome, 390 x 844. Every switch and owner value is set by an init script
// in a throwaway (isolated) browser context only; the shipped config keeps them OFF. Synthetic PromptPay ID built at run time, small prices,
// a letters PIN. The clock is moved by an init script (window.__skew), nothing waits a real minute.
//   P1 booth pay page, panel on, TH / EN / ZH: 4 wrong PINs -> "wrong" text, panel stays "pin"; the 5th -> the lock text; the right PIN is
//      refused (no unlock, panel not "done"); the PIN is nowhere in the page text, the panel, the storage or the address
//   P2 while locked, no way on the page resets it: choosing another plan and back, closing and re-opening the staff step, and waiting 30 s
//      all leave the right PIN refused
//   P3 after the lock time (61 s) the right PIN works (unlock, panel "done"); a wrong PIN then counts from 0 again (4 wrong, the 5th locks)
//   R1 fengshui / palm / faceread with FORTUNE_PAID + PAY_ON on, TH / EN / ZH: the reading finishes (3+ sections), no uncaught exception, no
//      console error; nothing bought: no placeholder / "NaN" / "undefined" in the visible text and every offer has a button; bought on this
//      device (full unlock): no offer, no locked text left; faceread, nothing bought, shows the full offer
import { assert } from "./cdp.mjs";
import { DET, PHOTO, SHOWN } from "./faceread-s2b.e2e.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LANGS = ["th", "en", "zh"];
const SYNTH = `(function(){var b="12345"+"67890"+"12",s=0;for(var i=0;i<12;i++)s+=+b[i]*(13-i);return b+((11-(s%11))%10);})()`;
const PIN = ["pin", "lane", "b1226"].join("-");
const OWNER = `window.LENSIQ_OWNER_VALUES={promptpayId:${SYNTH},staffPin:${S(PIN)},vatIncluded:true,prices:{"single-topic":10,"full-system":20}};`;
const SKEW = `window.__skew=0;(function(){var d=Date.now;Date.now=function(){return d.call(Date)+window.__skew;};})();`;
const click = sel => `(() => { const e = document.querySelector(${S(sel)}); if (!e) throw new Error("no " + ${S(sel)}); e.click(); return true; })()`;
const typePin = v => `(() => { document.getElementById("payPin").value = ${S(v)}; return true; })()`;
const state = s => `(document.getElementById("payBooth") || { getAttribute() { return ""; } }).getAttribute("data-state") === ${S(s)}`;
const msg = `(() => { const e = document.querySelector('[data-pay="pin-msg"]'); return e && !e.hidden ? e.textContent : ""; })()`;
const PAY_READY = `document.readyState === "complete" && !!window.LQPay && document.querySelectorAll("[data-pay-plan]").length > 0`;

async function payPage(browser, base, lang) {
  const init = [`try{localStorage.setItem("lq-lang",${S(lang)});}catch(e){}`, "window.LENSIQ_PAY_ON=true;window.LENSIQ_BOOTH_PANEL=true;", SKEW, OWNER];
  const p = await browser.newPage(null, { isolated: true, initScripts: init });
  await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await p.goto(`${base}/pay/index.html?booth&lang=${lang}&nosw`);
  await p.waitFor(PAY_READY, 15000); await sleep(300);
  await p.evaluate(click(`[data-pay-plan="full"]`));
  await p.waitFor(`!!document.querySelector('[data-pay="staff-open"]')`, 8000);
  return p;
}
/** open the staff step, enter v, press confirm; returns the message shown */
async function tryPin(p, v) {
  if (!(await p.evaluate(`!!document.getElementById("payPin")`))) { await p.evaluate(click(`[data-pay="staff-open"]`)); await p.waitFor(`!!document.getElementById("payPin")`, 5000); }
  await p.evaluate(typePin(v)); await p.evaluate(click(`[data-pay="staff-ok"]`)); await sleep(150);
  return p.evaluate(msg);
}
const leak = `(() => { const t = document.documentElement.outerHTML + " " + document.body.innerText + " " + JSON.stringify(localStorage) + " " + JSON.stringify(sessionStorage) + " " + location.href;
  return t.includes(${S(PIN)}); })()`;
const unlocked = `window.LQPay.isUnlocked("full")`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const lang of LANGS) {
      await check(`P1 ${lang}: 5 wrong PINs lock the staff step; the right PIN is then refused; the PIN is never shown`, async () => {
        const p = await payPage(browser, base, lang);
        try {
          const T = await p.evaluate(`LQPay.TEXT[${S(lang)}]`);
          for (let i = 1; i <= 4; i++) {
            const m = await tryPin(p, "wrong" + i);
            assert(m === T.pinWrong, `${lang} try ${i}: "${m}"`);
            assert(await p.evaluate(state("pin")), `${lang} try ${i}: panel left the pin state`);
          }
          const m5 = await tryPin(p, "wrong5"); assert(m5 === T.pinLocked, `${lang} 5th wrong: "${m5}"`);
          const m6 = await tryPin(p, PIN); assert(m6 === T.pinLocked, `${lang} right PIN while locked: "${m6}"`);
          assert(!(await p.evaluate(unlocked)), `${lang}: unlocked while locked`);
          assert(!(await p.evaluate(state("done"))), `${lang}: panel says done while locked`);
          assert(!(await p.evaluate(leak)), `${lang}: the PIN is in the page, storage or address`);
          const errs = p.consoleErrors.filter(e => e.kind === "exception"); assert(!errs.length, `${lang}: ${errs.length} exceptions`);
        } finally { await p.close(); }
      });
    }
    await check("P2 TH: while locked nothing on the page resets it (other plan and back, staff step closed and opened, 30 s)", async () => {
      const p = await payPage(browser, base, "th");
      try {
        const T = await p.evaluate(`LQPay.TEXT.th`);
        for (let i = 0; i < 5; i++) await tryPin(p, "bad" + i);
        await p.evaluate(click(`[data-pay-plan="single-topic"]`)); await sleep(200);
        await p.evaluate(click(`[data-pay-plan="full"]`)); await sleep(200);
        await p.waitFor(`!!document.querySelector('[data-pay="staff-open"]')`, 5000);
        let m = await tryPin(p, PIN); assert(m === T.pinLocked, `after plan change: "${m}"`);
        await p.evaluate(`window.__skew += 30000`);
        m = await tryPin(p, PIN); assert(m === T.pinLocked, `after 30 s: "${m}"`);
        assert(!(await p.evaluate(unlocked)), "unlocked while locked");
      } finally { await p.close(); }
    });
    await check("P3 TH: after the lock time the right PIN works; the count then starts again at 0", async () => {
      const p = await payPage(browser, base, "th");
      try {
        const T = await p.evaluate(`LQPay.TEXT.th`);
        for (let i = 0; i < 5; i++) await tryPin(p, "bad" + i);
        await p.evaluate(`window.__skew += 61000`);
        let m = await tryPin(p, "bad-again"); assert(m === T.pinWrong, `first wrong after the lock: "${m}"`);
        for (let i = 0; i < 3; i++) { m = await tryPin(p, "bad" + i); assert(m === T.pinWrong, `wrong ${i + 2} after the lock: "${m}"`); }
        m = await tryPin(p, "bad-last"); assert(m === T.pinLocked, `5th wrong after the lock: "${m}"`);
        await p.evaluate(`window.__skew += 61000`);
        await tryPin(p, PIN);
        await p.waitFor(state("done"), 5000);
        assert(await p.evaluate(unlocked), "not unlocked after the lock time with the right PIN");
        assert(!(await p.evaluate(leak)), "the PIN is in the page, storage or address");
      } finally { await p.close(); }
    });

    // ---- R1 reading completion ----
    const setVal = (sel, v) => `(() => { const e = document.querySelector(${S(sel)}); e.value = ${S(v)};
      e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`;
    const HAND = { x: 0.3, y: 0.15, w: 0.4, h: 0.7, score: 0.95, side: "left" };
    const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
    const FLOW = {
      fengshui: async p => {
        await p.evaluate(setVal("#fsDay", "15")); await p.evaluate(setVal("#fsMonth", "6")); await p.evaluate(setVal("#fsYear", "2533"));
        await p.evaluate(`document.getElementById("fsKuaForm").requestSubmit(); 1`);
        await p.waitFor(`!document.getElementById("fsKuaOut").hidden`, 15000);
        await p.evaluate(setVal("#fsFacing", "N"));
        await p.evaluate(`document.getElementById("fsReadBtn").click(); 1`);
        await p.waitFor(`document.querySelectorAll("#fsSections .fa-section").length >= 3`, 25000);
      },
      faceread: async p => { await p.evaluate(PHOTO); await p.waitFor(SHOWN, 30000); await p.waitFor(`document.querySelectorAll("#frNarr .fa-section").length >= 3`, 15000); },
      palm: async p => {
        await p.waitFor(`!!(window.__palm && window.PalmCore && document.getElementById("plEngine").classList.contains("ok"))`, 15000);
        await p.evaluate(`(async () => { const c = document.createElement("canvas"); c.width = 900; c.height = 1100; const x = c.getContext("2d"); x.fillStyle = "rgb(214,172,142)";
          x.fillRect(0, 0, 900, 1100);
          const blob = await new Promise(r => c.toBlob(r, "image/png")), dt = new DataTransfer(); dt.items.add(new File([blob], "synthetic-palm.png", { type: "image/png" }));
          const i = document.getElementById("plFile"); i.files = dt.files;
          i.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
        await p.waitFor(`!document.getElementById("plEdit").hidden && !!window.__palm.S.lines && !window.__palm.S.busy`, 25000);
        await p.evaluate(`document.getElementById("plRead").click(); 1`);
        await p.waitFor(`!document.getElementById("plResult").hidden && document.querySelectorAll("#plNarr .fa-section").length >= 3`, 25000);
      }
    };
    const UNLOCK = `(() => { const t = Date.now(); localStorage.setItem("lq-pay-unlock", JSON.stringify({ full: { m: "staff", at: t, exp: t + 86400000 } })); return 1; })()`;
    const SNAP = `(() => { const vis = e => { const r = e.getClientRects(); return r.length > 0 && getComputedStyle(e).visibility !== "hidden" && !e.closest("[hidden]"); };
      const txt = document.body.innerText;
      return { sections: document.querySelectorAll(".fa-section").length, len: txt.replace(/\\s+/g, "").length,
        offers: [...document.querySelectorAll("[data-lq-offer]")].map(e => ({ plan: e.getAttribute("data-lq-offer"), btn: !!e.querySelector("button, a[href]") })),
        locked: document.querySelectorAll("[data-lq-locked], .lq-locked, .lq-paid-lock").length,
        bad: /NaN|undefined|\\[object|PLACEHOLDER/.test(txt), lang: document.documentElement.lang }; })()`;
    const realErrors = p => p.consoleErrors.filter(e => !/\/api\/[a-z]+\/status/.test((e.url || "") + " " + (e.text || "")) &&
       !(e.kind !== "exception" && /404/.test(e.text || "") && /\/api\//.test(e.url || "")));
    async function reading(page, lang, bought) {
      const init = [`try{localStorage.setItem("lq-lang",${S(lang)});}catch(e){}`, "window.LENSIQ_PAY_ON=true;window.LENSIQ_FORTUNE_PAID=true;", OWNER, DET];
      const p = await browser.newPage(null, { isolated: true, initScripts: init });
      await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      await p.goto(`${base}/${page}.html?nosw${page === "faceread" ? "&fakedet" : page === "palm" ? "&cpu&fakedet" : ""}`);
      await p.waitFor(`document.readyState === "complete" && !!window.LQPaid && !!window.LQPay && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 30000);
      if (page === "palm") await p.evaluate(`window.__LQ_FAKE_DET = () => [${S(HAND)}]; 1`);
      if (bought) await p.evaluate(UNLOCK);
      await FLOW[page](p); await sleep(1500);
      return p;
    }
    for (const page of ["fengshui", "palm", "faceread"]) for (const lang of LANGS) {
      await check(`R1 ${page} ${lang}: the reading finishes with the paid switch on, nothing bought and bought; no console error`, async () => {
        const a = await reading(page, lang, false); let u, b, ea, eb;
        try { u = await a.evaluate(SNAP); ea = realErrors(a).map(e => String(e.text).slice(0, 120)); } finally { await a.close(); }
        const c = await reading(page, lang, true);
        try { b = await c.evaluate(SNAP); eb = realErrors(c).map(e => String(e.text).slice(0, 120)); } finally { await c.close(); }
        assert(!ea.length && !eb.length, `console errors: ${S(ea.concat(eb))}`);
        assert(u.sections >= 3 && b.sections >= 3, `sections ${u.sections} / ${b.sections}`);
        assert(!u.bad && !b.bad, "NaN / undefined / placeholder text on the page");
        for (const o of u.offers) assert(o.btn, `offer ${o.plan} without a button`);
        assert(b.offers.length === 0 && b.locked === 0, `bought: ${b.offers.length} offers, ${b.locked} locked blocks left`);
        if (page === "faceread") assert(u.offers.some(o => o.plan === "full"), "faceread, nothing bought: no full offer");
      });
    }
  } finally { await browser.close(); }
}
