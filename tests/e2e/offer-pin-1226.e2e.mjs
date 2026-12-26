// tests/e2e/offer-pin-1226.e2e.mjs — NEW locked test, phase offer-pin-1226 (owner approval 2026-12-26 (Tum, PARKED 217 item 3), lane Q).
// Locked (evals-locks/offer-pin-1226.sha256, ~/LENSIQ-field/evals/offer-pin-1226/) BEFORE any product code. Unit half: tests/unit/offer-pin-1226.test.js.
//   R1 the staff PIN lock survives a reload (probe from golive-b-1226 p4): 5 wrong tries, reload, the right PIN is still refused
//   R2 it also survives a plan change and closing / opening the staff step; once the stored lock time has passed (60 s) the right PIN unlocks
//   R3 sessionStorage that throws: the in-page lock still works (memory fallback), no error
//   R4 the right PIN clears the failure state (4 wrong, right PIN, reload, 4 more wrong tries are still only "wrong")
//   H1 horoscope, switch on, nothing bought: the paid offer panel is visible on the first tab (not in a hidden pane), TH / EN / ZH
// Switches (LENSIQ_PAY_ON, LENSIQ_FORTUNE_PAID) and the synthetic owner values are set by init scripts in this test only (shipped: off / none).
import { assert } from "./cdp.mjs";

const S = JSON.stringify, sleep = ms => new Promise(r => setTimeout(r, ms));
const SYNTH = `(function(){var b="12345"+"67890"+"12",s=0;for(var i=0;i<12;i++)s+=+b[i]*(13-i);return b+((11-(s%11))%10);})()`;
const PIN = ["pin", "lane", "q1226"].join("-");
const OWNER = `window.LENSIQ_OWNER_VALUES={promptpayId:${SYNTH},staffPin:${S(PIN)},prices:{"single-topic":10,"full-system":20}};`;
const PAGE = base => `${base}/pay/index.html?booth&lang=th&nosw`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  const open = async (extra = []) => browser.newPage(null, { isolated: true, initScripts: ["window.LENSIQ_PAY_ON=true;", OWNER, ...extra] });
  const go = async (p, v, plan = "full") => {
    await p.waitFor(`document.querySelectorAll("[data-pay-plan]").length>0`, 10000);
    await p.evaluate(`(()=>{
      if(!document.querySelector('[data-pay-plan][aria-pressed="true"]')) document.querySelector('[data-pay-plan=${S(plan)}]').click();
      if(!document.getElementById("payPin")) document.querySelector('[data-pay="staff-open"]').click();
      document.getElementById("payPin").value=${S(v)}; document.querySelector('[data-pay="staff-ok"]').click(); return 1; })()`);
    await sleep(150);
    return p.evaluate(`(document.querySelector('[data-pay="pin-msg"]')||{}).textContent||""`);
  };
  const reopen = async p => { await p.goto(PAGE(base)); await sleep(500); };
  try {
    await check("R1 5 wrong PINs, reload: the right PIN is still refused", async () => {
      const p = await open();
      await p.goto(PAGE(base));
      for (let i = 0; i < 5; i++) await go(p, "bad" + i);
      await reopen(p);
      await go(p, PIN);
      assert(!(await p.evaluate(`LQPay.isUnlocked("full")`)), "after a reload the right PIN unlocked: the 5-try lock is lost");
      await p.close();
    });
    await check("R2 the lock survives a plan change and the staff-step toggle; it ends when the stored lock time has passed", async () => {
      const p = await open();
      await p.goto(PAGE(base));
      for (let i = 0; i < 5; i++) await go(p, "bad" + i);
      await reopen(p);
      await p.waitFor(`document.querySelectorAll("[data-pay-plan]").length>0`, 10000);
      await p.evaluate(`document.querySelector('[data-pay-plan="single-topic"]').click(); 1`); await sleep(100);
      await p.evaluate(`document.querySelector('[data-pay-plan="full"]').click(); 1`); await sleep(100);
      await go(p, PIN);
      assert(!(await p.evaluate(`LQPay.isUnlocked("full")`)), "plan change dropped the lock");
      const rec = await p.evaluate(`(() => { const k = Object.keys(sessionStorage).filter(x => /pin/i.test(x));
        return k.length === 1 ? sessionStorage.getItem(k[0]) : "keys:" + k.length; })()`);
      assert(/^\{/.test(rec) && !rec.includes(PIN) && !rec.includes("bad"), "one small stored record with no PIN: " + rec);
      await p.evaluate(`(() => { const k = Object.keys(sessionStorage).find(x => /pin/i.test(x));
        sessionStorage.setItem(k, JSON.stringify({ f: 5, u: Date.now() - 1 })); return 1; })()`);
      await reopen(p);
      await go(p, PIN);
      assert(await p.evaluate(`LQPay.isUnlocked("full")`), "the right PIN did not unlock after the lock time passed");
      await p.close();
    });
    await check("R3 sessionStorage that throws: the lock still holds in the page (memory fallback)", async () => {
      const p = await open([`Object.defineProperty(window, "sessionStorage", { get() { throw new Error("denied"); }, configurable: true });`]);
      await p.goto(PAGE(base));
      for (let i = 0; i < 5; i++) await go(p, "bad" + i);
      await go(p, PIN);
      assert(!(await p.evaluate(`LQPay.isUnlocked("full")`)), "no lock without sessionStorage");
      await p.close();
    });
    await check("R4 the right PIN clears the failure state", async () => {
      const p = await open();
      await p.goto(PAGE(base));
      for (let i = 0; i < 4; i++) await go(p, "bad" + i);
      await go(p, PIN);
      assert(await p.evaluate(`LQPay.isUnlocked("full")`), "right PIN before the 5th wrong try must unlock");
      assert(!(await p.evaluate(`Object.keys(sessionStorage).some(x => /pin/i.test(x))`)), "the failure state is still stored after a right PIN");
      await p.close();
    });
    for (const lang of ["th", "en", "zh"]) await check(`H1 horoscope offer panel is visible on the first tab (${lang})`, async () => {
      const init = [`try{localStorage.setItem("lq-lang",${S(lang)});}catch(e){}`, "window.LENSIQ_FORTUNE_PAID=true;", OWNER];
      const p = await browser.newPage(null, { isolated: true, initScripts: init });
      await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      await p.goto(`${base}/horoscope.html?nosw`);
      await p.waitFor(`document.readyState === "complete" && !!window.LQPaid && !!window.FortuneAI`, 15000);
      const set = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
        e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;
      await p.evaluate(set("hsDay", "15")); await p.evaluate(set("hsMonth", "5")); await p.evaluate(set("hsYear", "2533"));
      await p.evaluate(`document.getElementById("hsForm").requestSubmit()`);
      await p.waitFor(`!!document.querySelector(".lq-paid-panel")`, 25000);
      await sleep(2500); // every reading of the page has been drawn (the daily one last)
      const r = await p.evaluate(`(() => { const pn = document.querySelector(".lq-paid-panel");
        const hid = e => { for (; e && e !== document.body; e = e.parentElement) if (e.hidden) return true; return false; };
        return { n: document.querySelectorAll(".lq-paid-panel").length, hidden: hid(pn), box: !!pn.getClientRects().length, offers: pn.querySelectorAll("[data-lq-offer]").length,
          pane: (pn.closest('[role="tabpanel"]') || {}).id || "", tab: (document.querySelector('[role="tab"][aria-selected="true"]') || {}).id || "" }; })()`);
      assert(r.n === 1, `${lang}: ${r.n} panels`);
      assert(!r.hidden && r.box, `${lang}: the offer panel is in a hidden pane (${r.pane}) while tab ${r.tab} is shown`);
      assert(r.offers >= 1, `${lang}: no offer in the panel`);
      assert(r.pane === "pn-ov", `${lang}: the panel sits in ${r.pane}, not the first pane`);
      await p.close();
    });
  } finally { await browser.close(); }
}
