// tests/e2e/golive-214cf-b-1226.e2e.mjs — FIXED TEST SET, slot golive 214cf-b (2026-12-26), covers what the 214cf review found untested. Unit half:
// tests/unit/golive-214cf-b-1226.test.js. Headless Chrome, 390 x 844; switches and synthetic owner values only inside this test's throwaway browser.
//   Q1 the offers and the pick box sit in the page panel at the end of the reading: none inside a reading group, and the node right before the panel is no group
//   Q2 the lq-crisis event withdraws everything paid at once: no panel, offer, pick box or lock marker is left on the page, and the locked text is given back
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
// owner-approved 1 Jan 2027 date-pin (test only): the reading follows today's date (faceread.js / zodiac.js), so the page clock starts at
// 2026-12-31 12:00 Bangkok (the day the pinned values were recorded) and keeps ticking; no product code is changed.
const PIN_DATE = `(() => { const R = Date, off = ${Date.parse("2026-12-31T12:00:00+07:00")} - R.now();
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PRICES = { "single-topic": 10, "full-system": 20, "bundle-3": 40, couple: 50 };
const SYNTH = `(function(){var b="12345"+"67890"+"12",s=0;for(var i=0;i<12;i++)s+=+b[i]*(13-i);return b+((11-(s%11))%10);})()`;
const owner = prices => `window.LENSIQ_OWNER_VALUES={promptpayId:${SYNTH},staffPin:"pin-214-test",prices:${S(prices)}};`;
const init = (prices = PRICES) => ["window.LENSIQ_PAY_ON=true;window.LENSIQ_FORTUNE_PAID=true;", ...(prices ? [owner(prices)] : [])];
const token = plan => `(() => { const t = Date.now(), m = JSON.parse(localStorage.getItem("lq-pay-unlock") || "{}"); m[${S(plan)}] = { m: "staff", at: t, exp: t + 86400000 };
  localStorage.setItem("lq-pay-unlock", JSON.stringify(m)); return 1; })()`;
const SECTIONS = `document.querySelectorAll(".fa-section").length >= 3 && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const READ = {
  zodiac: p => p.evaluate(`document.querySelector('input[name="zdAnimal"][value="6"]').click(); document.getElementById("zdForm").requestSubmit(); 1`),
  iching: p => p.evaluate(`document.getElementById("icStart").click(); document.getElementById("icAuto").click(); 1`),
};

async function reading(b, base, page, scripts, pre) {
  const p = await b.newPage(null, { isolated: true, initScripts: [PIN_DATE, "try{localStorage.setItem('lq-lang','th');}catch(e){}", ...scripts] });
  await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await p.goto(`${base}/${page}.html?nosw`);
  await p.waitFor(`document.readyState === "complete" && !!window.LQPaid && !!window.LQPay`, 20000);
  if (pre) { await p.evaluate(pre); await p.reload(); await p.waitFor(`document.readyState === "complete" && !!window.LQPaid && !!window.LQPay`, 20000); }
  await READ[page](p); await p.waitFor(SECTIONS, 20000); await sleep(1000);
  return p;
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("Q1 offers and the pick box are in the panel at the end, never inside or right after a group", async () => {
      const p = await reading(browser, base, "zodiac", init(), token("bundle-3"));
      assert(await p.evaluate(`!!document.querySelector(".lq-paid-panel [data-lq-pick] [data-lq-use]")`), "the pick box is not in the panel");
      assert((await p.evaluate(`document.querySelectorAll(".lq-paid-panel [data-lq-offer]").length`)) >= 1, "no offer in the panel");
      assert((await p.evaluate(`document.querySelectorAll(".fa-section [data-lq-offer], .fa-section [data-lq-pick]").length`)) === 0, "an offer or pick box inside a group");
      assert(await p.evaluate(`(() => { const e = document.querySelector(".lq-paid-panel"), a = e && e.previousElementSibling;
        return !!a && !a.matches(".fa-section, [data-lq-grouped]"); })()`), "a group sits right before the panel");
      await p.close();
    });
    await check("Q2 lq-crisis removes the panel, the offers, the pick box and every lock marker; the text comes back", async () => {
      const p = await reading(browser, base, "zodiac", init(), token("bundle-3"));
      const before = await p.evaluate(`document.querySelectorAll("[data-lq-paid]").length`);
      assert(before > 0, "nothing paid on the page to withdraw");
      const paras = await p.evaluate(`document.querySelectorAll(".fa-section p").length`);
      await p.evaluate(`window.dispatchEvent(new Event("lq-crisis")); 1`); await sleep(500);
      assert((await p.evaluate(`document.querySelectorAll("[data-lq-paid], [data-lq-pick], [data-lq-offer], .lq-paid-panel").length`)) === 0, "paid nodes left after lq-crisis");
      assert((await p.evaluate(`document.querySelectorAll(".fa-section p").length`)) >= paras, "the locked text was not given back");
      await p.close();
    });
  } finally { await browser.close(); }
}
