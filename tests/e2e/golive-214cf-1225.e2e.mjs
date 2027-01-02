// tests/e2e/golive-214cf-1225.e2e.mjs — FIXED TEST SET, slot golive 214cf (owner entries 214 (c)+(f) and 215). Pure half:
// tests/unit/golive-214cf-1225.test.js. Headless Chrome, 390 x 844. Switches and synthetic owner values are set by init scripts inside this
// test's throwaway browser only. The unlock is written the way the pay page writes it.
//   P1 bundle-3 bought: a reading page offers "use the package here"; one tap opens that page whole; another page still offers it (2 left)
//      and stays locked until it is used; the pages used are stored on the device only
//   P2 single-topic bought: one tap opens the page; the next reading is locked and offers single-topic again (nothing left to use)
//   P3 no price set for a package: nothing is offered on a reading (a plain not-on-sale line) and the pay page lists nothing
//   P4 an old ?plan=group link: the pay page chooses nothing and draws no QR
import { assert } from "./cdp.mjs";
// owner-approved 1 Jan 2027 date-pin (test only): page clock starts 2026-12-31 12:00 Bangkok (the day the values were recorded) and keeps ticking
const PIN_DATE = `(() => { const R = Date, off = ${Date.parse("2026-12-31T12:00:00+07:00")} - R.now();
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();`;

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PRICES = { "single-topic": 10, "full-system": 20, "bundle-3": 40, couple: 50 };
const SYNTH = `(function(){var b="12345"+"67890"+"12",s=0;for(var i=0;i<12;i++)s+=+b[i]*(13-i);return b+((11-(s%11))%10);})()`;
const owner = prices => `window.LENSIQ_OWNER_VALUES={promptpayId:${SYNTH},staffPin:"pin-214-test",prices:${S(prices)}};`;
const init = (prices = PRICES) => [PIN_DATE, "window.LENSIQ_PAY_ON=true;window.LENSIQ_FORTUNE_PAID=true;", ...(prices ? [owner(prices)] : [])];
const token = plan => `(() => { const t = Date.now(), m = JSON.parse(localStorage.getItem("lq-pay-unlock") || "{}"); m[${S(plan)}] = { m: "staff", at: t, exp: t + 86400000 };
  localStorage.setItem("lq-pay-unlock", JSON.stringify(m)); return 1; })()`;
const SECTIONS = `document.querySelectorAll(".fa-section").length >= 3 && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const READ = {
  zodiac: p => p.evaluate(`document.querySelector('input[name="zdAnimal"][value="6"]').click(); document.getElementById("zdForm").requestSubmit(); 1`),
  iching: p => p.evaluate(`document.getElementById("icStart").click(); document.getElementById("icAuto").click(); 1`),
};
const OFFERS = `[...document.querySelectorAll("[data-lq-offer]")].map(e => e.getAttribute("data-lq-offer"))`;
const LOCKED = `document.querySelectorAll("[data-lq-paid]").length`;

async function reading(b, base, page, scripts, pre) {
  const p = await b.newPage(null, { isolated: true, initScripts: ["try{localStorage.setItem('lq-lang','th');}catch(e){}", ...scripts] });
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
    await check("P1 bundle-3: use it on this page (opens whole), another page still offers it; picks kept on the device", async () => {
      const p = await reading(browser, base, "zodiac", init(), token("bundle-3"));
      assert(await p.evaluate(`!!document.querySelector('[data-lq-pick="bundle-3"] [data-lq-use]')`), "no use-the-package button on a locked page");
      assert((await p.evaluate(OFFERS)).length >= 1, "the offers are still there");
      await p.evaluate(`document.querySelector('[data-lq-use="bundle-3"]').click(); 1`); await sleep(600);
      assert((await p.evaluate(LOCKED)) === 0, "the page is not whole after using the package");
      const st = await p.evaluate(`localStorage.getItem("lq-pay-picks")`);
      assert(st && JSON.parse(st)["bundle-3"].ids.join() === "zodiac", "picks not stored: " + st);
      await p.close();
    });
    await check("P1b the second reading: still locked until used, 2 left", async () => {
      const p = await reading(browser, base, "zodiac", init(), token("bundle-3"));
      await p.evaluate(`document.querySelector('[data-lq-use="bundle-3"]').click(); 1`); await sleep(500);
      await p.goto(`${base}/iching.html?nosw`); await p.waitFor(`document.readyState === "complete" && !!window.LQPaid`, 20000);
      await READ.iching(p); await p.waitFor(SECTIONS, 20000); await sleep(1000);
      assert((await p.evaluate(LOCKED)) > 0, "the other page is open without being used");
      const lead = await p.evaluate(`(document.querySelector("[data-lq-pick] .lq-paid-lead") || {}).textContent || ""`);
      assert(/2/.test(lead), "not 2 left: " + lead);
      await p.close();
    });
    await check("P2 single-topic: one page only; the next reading is locked and offers single-topic", async () => {
      const p = await reading(browser, base, "zodiac", init(), token("single-topic"));
      await p.evaluate(`document.querySelector('[data-lq-use="single-topic"]').click(); 1`); await sleep(600);
      assert((await p.evaluate(LOCKED)) === 0, "the bought reading is not whole");
      await p.goto(`${base}/iching.html?nosw`); await p.waitFor(`document.readyState === "complete" && !!window.LQPaid`, 20000);
      await READ.iching(p); await p.waitFor(SECTIONS, 20000); await sleep(1000);
      assert((await p.evaluate(LOCKED)) > 0, "another reading opened with a single-topic purchase");
      assert(!(await p.evaluate(`!!document.querySelector("[data-lq-pick]")`)), "a second use is offered");
      const o = await p.evaluate(OFFERS);
      assert(o.every(x => x === "single-topic" || x === "full"), "offers " + S(o));
      await p.close();
    });
    await check("P3 no price set: no offer on a reading (plain line), nothing listed on the pay page", async () => {
      const p = await reading(browser, base, "zodiac", init(null));
      assert((await p.evaluate(OFFERS)).length === 0, "an offer without a price: " + S(await p.evaluate(OFFERS)));
      assert(await p.evaluate(`!!document.querySelector("[data-lq-none]")`), "no not-on-sale line");
      assert(!(await p.evaluate(`/\\d\\s*(?:บาท|THB)/.test(document.querySelector(".lq-paid-panel") ? document.querySelector(".lq-paid-panel").textContent : "")`)), "a price shown");
      await p.close();
      const q = await browser.newPage(null, { isolated: true, initScripts: init(null) });
      await q.goto(`${base}/pay/index.html?nosw`); await q.waitFor(`document.readyState === "complete" && document.getElementById("payRoot").children.length > 1`, 15000);
      assert((await q.evaluate(`document.querySelectorAll("[data-pay-plan]").length`)) === 0, "a package listed without a price");
      await q.close();
    });
    await check("P4 an old ?plan=group link chooses nothing and draws no QR", async () => {
      const q = await browser.newPage(null, { isolated: true, initScripts: init() });
      await q.goto(`${base}/pay/index.html?nosw&plan=group&from=zodiac`);
      await q.waitFor(`document.readyState === "complete" && document.querySelectorAll("[data-pay-plan]").length > 0`, 15000);
      const honoured = `!!document.querySelector('[data-pay-plan="group"]') || !!document.querySelector('[data-pay-plan][aria-pressed="true"]')`;
      assert(!(await q.evaluate(`${honoured} || !!document.querySelector("canvas#payQr")`)), "the old plan was honoured");
      const listed = `[...document.querySelectorAll("[data-pay-plan]")].map(b => b.getAttribute("data-pay-plan")).join()`;
      assert((await q.evaluate(listed)) === "full,single-topic,bundle-3,couple", "the launch set is not listed");
      await q.close();
    });
  } finally { await browser.close(); }
}
