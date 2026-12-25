// tests/e2e/golive-g1-1224.e2e.mjs — FIXED TEST SET, go-live team items T1 + T2 (owner entries 204 / 205, PARKED 185, golive/08 §2-3),
// on main 39b6854c. Written and locked (evals-locks/golive-g1-1224.sha256) BEFORE the product change. Pure half:
// tests/unit/golive-g1-1224.test.js. Headless Chrome, phone width 375. The shipped files keep every switch OFF; switches are set here only:
//   - LENSIQ_FORTUNE_PAID "in the config": an init script makes the global read true ONLY while lensiq-config.js runs (and after),
//     so nav.js, which runs first on the fortune pages, sees it unset, exactly like a real switch-on line in lensiq-config.js
//     (fortune-paid.e2e.mjs presets it before nav.js, which hid the T1 gap)
//   - LENSIQ_PAY_ON preset true before lensiq-pay-config.js (that file keeps a pre-set true); window.open is recorded, not followed
//   E1 shipped: after a reading, no fortune-paid.js / lensiq-pay*.js / pay/ request, no paid element, no link to pay/
//   E2 T1: switch set in the config only: nav.js saw it unset, fortune-paid.js loaded once (by lensiq-config.js), offers drawn;
//      the pay check loaded but OFF (LQPay.enabled false): a tap shows the not-on-sale note, opens nothing, no pay/ link, no navigation;
//      a valid stored unlock token does not open anything while the pay switch is off
//   E3 T2 with the pay switch on: the buy button opens pay/index.html (once, nothing sent); after a full unlock appears on this device
//      (another tab), coming back to the page gives the locked text back and removes every offer; a new reading is whole; a
//      group-only unlock keeps the reading locked (relock1, g1c: so does a Plus-only unlock; the reading pages load lensiq-pay-unlock.js,
//      the unlock check only, never lensiq-pay.js)
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const setSel = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const PAGES = {
  zodiac: async p => {
    await p.evaluate(() => { document.querySelector('input[name="zdAnimal"][value="6"]').click(); document.getElementById("zdForm").requestSubmit(); });
    await p.waitFor(sections(3), 15000);
  },
  astro: async p => {
    await p.evaluate(setSel("asDay", "15")); await p.evaluate(setSel("asMonth", "5")); await p.evaluate(setSel("asYear", "2533"));
    await p.evaluate(() => document.getElementById("asForm").requestSubmit()); await p.waitFor(sections(3), 15000);
  },
  iching: async p => { await p.evaluate(() => { document.getElementById("icStart").click(); document.getElementById("icAuto").click(); }); await p.waitFor(sections(3), 20000); },
};
const PAID_SEL = "[data-lq-paid], [data-lq-offer], [data-lq-buy], .lq-paid-price, svg[data-icon=lock]";

// the switch line "in lensiq-config.js": true only from the moment lensiq-config.js reads it; reads by nav.js are recorded
const CONFIG_SWITCH = `(() => { let v; window.__fpReads = [];
  Object.defineProperty(window, "LENSIQ_FORTUNE_PAID", { configurable: true, enumerable: true,
    get() { const cs = document.currentScript, src = cs && cs.src ? cs.src : "";
      if (/\\/nav\\.js(\\?|$)/.test(src)) window.__fpReads.push(String(v));
      if (v === undefined && /\\/lensiq-config\\.js(\\?|$)/.test(src)) return true;
      return v; },
    set(x) { v = x; } }); })();`;
const RECORD_OPEN = `window.__opened = []; window.open = function (u) { window.__opened.push(String(u)); return {}; };`;
const token = plans => `try { const t = Date.now(), m = {}; for (const k of ${S(plans)}) m[k] = { m: "staff", at: t, exp: t + 3600000 };
  localStorage.setItem("lq-pay-unlock", JSON.stringify(m)); } catch (e) {}`;

async function openPage(browser, base, p, lang, { paid = false, payOn = false, tok = null } = {}) {
  const init = [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, RECORD_OPEN];
  if (paid) init.push(CONFIG_SWITCH);
  // relock (owner entry 214): a package with no price is not offered, so the test sets test-only owner prices
  if (paid) init.push('window.LENSIQ_OWNER_VALUES = { prices: { "single-topic": 49, "full-system": 99 } };');
  if (payOn) init.push("window.LENSIQ_PAY_ON = true;");
  if (tok) init.push(token(tok));
  const page = await browser.newPage(null, { isolated: true, initScripts: init });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 1, mobile: true });
  await page.goto(`${base}/${p}.html?nosw`);
  await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 10000);
  if (paid) await page.waitFor("!!window.LQPaid && !!window.LQPay", 8000);
  await sleep(400);
  return page;
}
const STATE = `(() => ({ paid: document.querySelectorAll(${S(PAID_SEL)}).length, offers: document.querySelectorAll("[data-lq-offer]").length,
  payLinks: [...document.querySelectorAll("[href]")].filter(e => /(^|\\/)pay\\/|pay\\.html/.test(e.getAttribute("href"))).length,
  fpTags: document.querySelectorAll('script[src*="fortune-paid.js"]').length, payTags: document.querySelectorAll('script[src*="lensiq-pay-unlock.js"]').length,
  moreP: [...document.querySelectorAll(".lq-more-body")].reduce((a, b) => a + b.querySelectorAll("p").length, 0),
  opened: window.__opened.slice(), reads: (window.__fpReads || []).slice(), href: location.href,
  lqPaid: !!window.LQPaid, lqPay: !!window.LQPay, payOn: !!(window.LQPay && window.LQPay.enabled(window)) }))()`;
const offOrigin = (page, base) => page.requests.filter(q => q.method !== "GET" || !q.url.startsWith(base)).map(q => q.method + " " + q.url);

/** the first page (in this order) whose reading draws a full offer, with the given options */
async function withOffers(browser, base, lang, opt, bad, label) {
  for (const p of Object.keys(PAGES)) {
    const page = await openPage(browser, base, p, lang, opt);
    try { await PAGES[p](page); await sleep(800); } catch (e) { await page.close(); bad.push(`[${label}] ${p}: ${e.message}`); continue; }
    if (await page.evaluate(`!!document.querySelector('[data-lq-offer="full"] [data-lq-buy]')`)) return { page, p };
    await page.close();
  }
  bad.push(`[${label}] no reading with a full offer on ${Object.keys(PAGES).join(" / ")} (test not exercised)`);
  return { page: null, p: "" };
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("E1 shipped: no fortune-paid.js / lensiq-pay / pay/ request, nothing paid, no link to pay/", async () => {
      const bad = [];
      for (const lang of ["th", "en"]) {
        const page = await openPage(browser, base, "zodiac", lang);
        try {
          await PAGES.zodiac(page); await sleep(600);
          const st = await page.evaluate(STATE);
          if (st.paid || st.offers) bad.push(`${lang}: paid elements ${st.paid}`);
          if (st.payLinks) bad.push(`${lang}: ${st.payLinks} link(s) to the pay page`);
          if (st.lqPaid || st.lqPay) bad.push(`${lang}: LQPaid ${st.lqPaid} LQPay ${st.lqPay}`);
          for (const q of page.requests) if (/fortune-paid|fortune-negstate|lensiq-pay|\/pay\/|pay\.js|pay\.css/.test(q.url)) bad.push(`${lang}: request ${q.url}`);
          for (const q of offOrigin(page, base)) bad.push(`${lang}: ${q}`);
        } catch (e) { bad.push(`${lang}: ${e.message}`); } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("E2 T1: switch set in lensiq-config.js only -> fortune-paid.js loaded once by the config, offers drawn; pay check OFF: " +
      "not-on-sale note, nothing opened, no pay/ link; a stored unlock opens nothing while the pay switch is off", async () => {
      const bad = [];
      for (const lang of ["th", "zh"]) {
        const { page, p } = await withOffers(browser, base, lang, { paid: true }, bad, "E2 " + lang);
        if (!page) continue;
        try {
          const st = await page.evaluate(STATE);
          if (st.reads.some(r => r === "true")) bad.push(`${lang} ${p}: nav.js saw the switch on (${S(st.reads)}): the test does not reproduce the config-only switch`);
          if (st.fpTags !== 1) bad.push(`${lang} ${p}: ${st.fpTags} fortune-paid.js tags (want 1)`);
          if (st.payTags !== 1) bad.push(`${lang} ${p}: ${st.payTags} lensiq-pay-unlock.js tags (want 1)`);
          if (st.payOn) bad.push(`${lang} ${p}: the pay switch reads on`);
          if (!st.offers) bad.push(`${lang} ${p}: no offer drawn`);
          const n0 = page.requests.length;
          const note = await page.evaluate(`(() => { const b = document.querySelector('[data-lq-offer="full"] [data-lq-buy]'); b.click();
            const n = b.closest("[data-lq-offer]").querySelector("[data-lq-paid-note]"); return n && !n.hidden ? n.textContent.trim() : ""; })()`);
          await sleep(400);
          const after = await page.evaluate(STATE);
          if (!note) bad.push(`${lang} ${p}: no not-on-sale note after the tap`);
          if (after.opened.length) bad.push(`${lang} ${p}: opened ${S(after.opened)} with the pay switch off`);
          if (after.href !== st.href) bad.push(`${lang} ${p}: navigated to ${after.href}`);
          if (after.payLinks) bad.push(`${lang} ${p}: link to the pay page while off`);
          for (const q of page.requests.slice(n0)) if (/\/pay\//.test(q.url) || q.method !== "GET" || !q.url.startsWith(base)) bad.push(`${lang} ${p}: tap sent ${q.method} ${q.url}`);
        } catch (e) { bad.push(`${lang} ${p}: ${e.message}`); } finally { await page.close(); }
      }
      // a valid full token on this device, pay switch off: still locked
      const { page, p } = await withOffers(browser, base, "th", { paid: true, tok: ["full", "plus", "year", "group"] }, bad, "E2 token");
      if (page) {
        try {
          await page.evaluate(`window.dispatchEvent(new Event("focus"))`); await sleep(300);
          const st = await page.evaluate(STATE);
          if (!st.offers) bad.push(`token ${p}: offers gone although the pay switch is off`);
        } catch (e) { bad.push(`token ${p}: ${e.message}`); } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("E3 T2, pay switch on: buy opens pay/index.html; a full unlock seen on return gives the text back and removes every offer; " +
      "a new reading is whole; a group-only unlock stays locked", async () => {
      const bad = [];
      for (const lang of ["th", "en"]) {
        const { page, p } = await withOffers(browser, base, lang, { paid: true, payOn: true }, bad, "E3 " + lang);
        if (!page) continue;
        try {
          const st = await page.evaluate(STATE);
          if (!st.payOn) bad.push(`${lang} ${p}: the pay switch does not read on`);
          const n0 = page.requests.length;
          await page.evaluate(`document.querySelector('[data-lq-offer="full"] [data-lq-buy]').click()`); await sleep(400);
          const a = await page.evaluate(STATE);
          // relock3 (golive G3): the address carries the tapped plan and the reading page (chosen plan, way back), nothing else
          const want = `pay/index.html?plan=full&from=${p}`;
          if (a.opened.length !== 1 || a.opened[0] !== want) bad.push(`${lang} ${p}: opened ${S(a.opened)} (want ${want} once)`);
          if (a.href !== st.href) bad.push(`${lang} ${p}: this tab navigated to ${a.href}`);
          for (const q of page.requests.slice(n0)) if (q.method !== "GET" || !q.url.startsWith(base)) bad.push(`${lang} ${p}: tap sent ${q.method} ${q.url}`);
          // a group unlock in the other tab: still locked on return
          await page.evaluate(token(["group"])); await page.evaluate(`window.dispatchEvent(new Event("focus"))`); await sleep(300);
          const g = await page.evaluate(STATE);
          if (!g.offers) bad.push(`${lang} ${p}: a group-only unlock removed the offers`);
          // the full unlock: on return the locked text comes back, no offer, no lock icon
          await page.evaluate(token(["full"])); await page.evaluate(`window.dispatchEvent(new Event("focus"))`); await sleep(400);
          const b = await page.evaluate(STATE);
          if (b.paid) bad.push(`${lang} ${p}: ${b.paid} paid element(s) left after the full unlock`);
          if (!(b.moreP > st.moreP)) bad.push(`${lang} ${p}: the locked text did not come back (${st.moreP} -> ${b.moreP} paragraphs in read-more)`);
        } catch (e) { bad.push(`${lang} ${p}: ${e.message}`); } finally { await page.close(); }
      }
      // already bought before the reading: the reading is whole (no offer, nothing locked); group-only: locked
      // relock1 (g1c, owner-approved 2026-12-24 (entry 204) T2): Plus = the disabled monthly membership, never a device unlock: locked like group
      for (const [tok, want] of [[["full"], 0], [["plus"], 1], [["group"], 1]]) {
        let page = null;
        try {
          page = await openPage(browser, base, "zodiac", "th", { paid: true, payOn: true, tok });
          await PAGES.zodiac(page); await sleep(800);
          const st = await page.evaluate(STATE);
          if (want === 0 && st.paid) bad.push(`bought ${tok}: ${st.paid} paid element(s) on a new reading`);
          if (want === 1 && !st.offers) {
            const probe = await openPage(browser, base, "zodiac", "th", { paid: true, payOn: true });
            await PAGES.zodiac(probe); await sleep(800);
            const ref = await probe.evaluate(STATE); await probe.close();
            if (ref.offers) bad.push(`bought ${tok}: the reading was opened by a group-only unlock`);
          }
        } catch (e) { bad.push(`bought ${tok}: ${e.message}`); } finally { if (page) await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });
  } finally { await browser.close(); }
}
