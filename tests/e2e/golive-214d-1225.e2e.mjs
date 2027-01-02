// RE-LOCK relock174 (2027-01-02, lane fix2 integ-golive-stack2-0102, owner approval 2 Jan 2027, PARKED 257 (3)):
//   set-up only: ON gains TEST-ONLY fake owner prices so the H10 buy button is drawn; no assertion changed.
// RE-LOCK relock2 (2026-12-25, test defect, product unchanged): open() now gives every page its own browser context (isolated: true); before,
// C2's unlock and C5's lq-beta flag stayed in the shared profile and reached the next checks; C5 counted the cpResult section fortune-deep adds under ?beta=1 as a category, it now
// compares the seven category ids. No assertion weakened.
// tests/e2e/golive-214d-1225.e2e.mjs — compat.html and report.html: basic free, full paid (owner inbox entry 214 (d), 2026-12-25).
// Written and locked (evals-locks/golive-214d-1225.sha256) BEFORE lensiq-gate-pack.js exists. No network, no price, no provider:
// the pay switch and the unlock are set on the page the way the pay page would leave them (LENSIQ_PAY_ON + the "lq-pay-unlock" entry).
//   C0  compat, switch off: the free two categories, no offer, the gate inert (tierFor not wrapped, no pay file requested)
//   C1  compat, LENSIQ_FORTUNE_PAID on, nothing bought: exactly communication + values, ONE couple offer after them, none of the other five
//       categories in the page text, the buy tap says "not on sale" when the pay switch is off and opens nothing
//   C2  compat, on, pay switch on and couple unlocked: all 7 categories, the 5 beyond the free two marked data-lq-paid, no offer
//   C3  compat, on, bundle-3 unlocked only: still the free two (bundle-3 does not open couple)
//   C4  compat, on, crisis state set before computing: the free two and NO offer (no sales in a crisis)
//   C5  compat, ?beta=1 (tester link): nothing locked, no offer
//   C6  compat EN / ZH: the offer is in the page language
//   R0  report, switch off: the full sample as today (three parts, the sample tag), no offer, the gate not loaded
//   R1  report, on, nothing bought: the basic summary and ONE bundle-3 offer; no part, no section, no sample tag, no sample-mode text
//   R2  report, on, bundle-3 unlocked: the three parts, no offer, no sample tag;  R3 couple unlocked only: still closed
//   R4  report, on, the couple report type needs couple (a bundle-3 unlock leaves it closed); the year report names no sale
//   R5  report, ?beta=1: the full report, no offer
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const A = { d: 14, m: 2, y: 1988, t: "07:30", nick: "Ann" }, B = { d: 3, m: 9, y: 2535, t: "", nick: "Ben" };
const ON = "window.LENSIQ_FORTUNE_PAID = true; window.LENSIQ_OWNER_VALUES = { prices: { \"single-topic\": 1, \"full-system\": 2, \"bundle-3\": 3, couple: 4, tourist: 5 } };";
const PAY = "window.LENSIQ_PAY_ON = true;";
const unlockWith = (...plans) => `try { var __t = Date.now(), __m = {};
  ${S(plans)}.forEach(function (p) { __m[p] = { m: "staff", at: __t, exp: __t + 3600000 }; });
  localStorage.setItem("lq-pay-unlock", JSON.stringify(__m)); } catch (e) {}`;

// own browser context per page: an unlock or the tester flag kept in localStorage must not reach the next check
const open = (browser, lang, extra = []) => browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, ...extra] });
async function phone(page) {
  await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
  await page.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
}
async function loadCompat(page, base, lang, q = "") {
  await page.goto(`${base}/compat.html?nosw${q}`);
  await page.waitFor(`document.documentElement.lang === ${S(HTML_LANG[lang])} && !!window.LQCompat && !!document.getElementById("cpGo")`, 15000);
  await sleep(500);
}
const fill = (page, i, p) => page.evaluate((i2, p2) => {
  const fs = document.querySelector(`[data-cp-person="${i2}"]`);
  const set = (sel, v) => { const e = fs.querySelector(sel); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
  set("select[name=d]", String(p2.d)); set("select[name=m]", String(p2.m)); set("input[name=y]", String(p2.y)); set("input[name=t]", p2.t || ""); set("input[name=nick]", p2.nick || "");
  return true;
}, i, p);
async function compute(page) {
  await page.evaluate(() => { const c = document.getElementById("cpConsent"); if (!c.checked) c.click(); return true; });
  await fill(page, 0, A); await fill(page, 1, B);
  await page.evaluate(() => { document.getElementById("cpGo").click(); return true; });
  await page.waitFor(`(() => { const r = document.getElementById("cpResult"); return !!r && !r.hidden && !!r.querySelector("[data-compat-overview]"); })()`, 25000);
  await sleep(700);
}
const CP = () => {
  const r = document.getElementById("cpResult");
  const gates = [...r.querySelectorAll("[data-lq-gate]")];
  return {
    cats: [...r.querySelectorAll("section[data-section]")].map(e => e.getAttribute("data-section")).sort(),
    paid: [...r.querySelectorAll("[data-lq-paid]")].map(e => e.getAttribute("data-section")).sort(),
    gates: gates.map(e => e.getAttribute("data-lq-gate")),
    gateText: gates.map(e => e.textContent).join(" | "),
    gateLink: gates.length ? (gates[0].querySelector("[data-lq-buy]") || {}).tagName || "" : "",
    wrapped: !!(window.LQCompat && window.LQCompat.tierFor && window.LQCompat.tierFor.__lqGate),
    payFiles: [...document.scripts].map(s => s.getAttribute("src") || "").filter(s => /lensiq-(rates|pay-config|pay-unlock|owner-values)\.js/.test(s)).length
  };
};
const FREE2 = JSON.stringify(["communication", "values"]);
const ALL7 = JSON.stringify(["communication", "daily", "decisions", "longterm", "money", "values", "work"]);

async function loadReport(page, base, lang, q = "") {
  await page.goto(`${base}/report.html?nosw${q}`);
  await page.waitFor(`document.documentElement.lang === ${S(HTML_LANG[lang])} && !!document.getElementById("rpGo") && !!document.getElementById("rpAYear")`, 20000);
  await sleep(600);
}
async function makeReport(page, type) {
  await page.evaluate(t => {
    const b = document.querySelector(`[data-rp-type="${t}"]`); if (b) b.click();
    const set = (id, v) => {
      const e = document.getElementById(id);
      if (e) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); }
    };
    set("rpAYear", "2533"); set("rpADay", "14"); set("rpAMonth", "2");
    set("rpBYear", "2535"); set("rpBDay", "3"); set("rpBMonth", "9");
    document.getElementById("rpGo").click();
    return true;
  }, type);
  await page.waitFor(`(() => { const o = document.getElementById("rpOut"); return !!o && !o.hidden && !!o.querySelector("h2"); })()`, 40000);
  await sleep(700);
}
const RP = () => {
  const o = document.getElementById("rpOut"), mode = document.getElementById("rpMode");
  const gates = [...o.querySelectorAll("[data-lq-gate]")];
  return {
    parts: o.querySelectorAll(".rp-part").length, secs: o.querySelectorAll(".rp-sec").length, summary: o.querySelectorAll(".rp-summary li").length,
    sample: !!o.querySelector(".rp-sample"), modeText: mode ? mode.textContent : "",
    gates: gates.map(e => e.getAttribute("data-lq-gate")), gateText: gates.map(e => e.textContent).join(" | "),
    gateBtn: gates.length ? !!gates[0].querySelector("[data-lq-buy]") : false,
    gateLoaded: !!window.LQPayGate, plan30: !!o.querySelector(".rp-plan30"), disc: !!o.querySelector(".lq-disc-line")
  };
};

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("C0 compat, switch off: the free two categories, no offer, the gate inert", async () => {
      const page = await open(browser, "th");
      try {
        await phone(page); await loadCompat(page, base, "th"); await compute(page);
        const f = await page.evaluate(CP);
        assert(S(f.cats) === FREE2, "free two: " + S(f.cats));
        assert(f.gates.length === 0 && f.paid.length === 0, "no offer, nothing marked: " + S(f));
        assert(!f.wrapped && f.payFiles === 0, "gate inert, no pay file: " + S(f));
      } finally { await page.close(); }
    });

    await check("C1 compat, on, nothing bought: free two + one couple offer; the other five are not in the page; the buy tap is a note", async () => {
      const page = await open(browser, "th", [ON]);
      try {
        await phone(page); await loadCompat(page, base, "th"); await compute(page);
        const f = await page.evaluate(CP);
        assert(S(f.cats) === FREE2, "free two: " + S(f.cats));
        assert(S(f.gates) === S(["couple"]), "one couple offer: " + S(f.gates));
        assert(f.gateLink === "BUTTON", "a buy button: " + f.gateLink);
        const leak = await page.evaluate(() => ["daily", "decisions", "longterm", "money", "work"]
          .filter(id => !!document.getElementById("cp-cat-" + id)));
        assert(leak.length === 0, "no locked category element: " + S(leak));
        const tap = await page.evaluate(() => {
          const b = document.querySelector("[data-lq-gate] [data-lq-buy]"); let opened = 0; const o = window.open;
          window.open = function () { opened++; return null; }; b.click(); window.open = o;
          const n = document.querySelector("[data-lq-gate] [data-lq-gate-note]"); return { opened, note: !!n && !n.hidden && n.textContent.trim().length > 5 }; });
        assert(tap.opened === 0 && tap.note, "pay switch off: a note, nothing opened: " + S(tap));
      } finally { await page.close(); }
    });

    await check("C1b compat, on, pay switch on, nothing bought: the buy tap opens the pay page with plan=couple&from=compat", async () => {
      const page = await open(browser, "th", [ON, PAY]);
      try {
        await phone(page); await loadCompat(page, base, "th"); await compute(page);
        const url = await page.evaluate(() => { let u = null; window.open = function (x) { u = x; return null; }; try { window.location.assign = function () {}; } catch (e) { /* locked */ }
          document.querySelector("[data-lq-gate] [data-lq-buy]").click(); return u; });
        assert(url === "pay/index.html?plan=couple&from=compat", "pay address: " + url);
      } finally { await page.close(); }
    });

    await check("C2 compat, on, couple unlocked: all 7 categories, the 5 beyond the free two marked paid, no offer", async () => {
      const page = await open(browser, "th", [ON, PAY, unlockWith("couple")]);
      try {
        await phone(page); await loadCompat(page, base, "th"); await compute(page);
        const f = await page.evaluate(CP);
        assert(S(f.cats) === ALL7, "7 categories: " + S(f.cats));
        assert(S(f.paid) === S(["daily", "decisions", "longterm", "money", "work"]), "paid marked: " + S(f.paid));
        assert(f.gates.length === 0, "no offer");
      } finally { await page.close(); }
    });

    await check("C2b compat, on: paying in another tab opens the full reading without a reload (tap again or the page refreshes itself)", async () => {
      const page = await open(browser, "th", [ON, PAY]);
      try {
        await phone(page); await loadCompat(page, base, "th"); await compute(page);
        assert(S((await page.evaluate(CP)).cats) === FREE2, "closed first");
        await page.evaluate(() => {
          const t = Date.now();
          localStorage.setItem("lq-pay-unlock", JSON.stringify({ couple: { m: "staff", at: t, exp: t + 3600000 } }));
          window.dispatchEvent(new Event("focus")); return true;
        });
        await page.waitFor(`document.querySelectorAll("#cpResult section[data-section]").length === 7`, 25000);
        const f = await page.evaluate(CP);
        assert(S(f.cats) === ALL7 && f.gates.length === 0, "now whole: " + S(f));
      } finally { await page.close(); }
    });

    await check("C3 compat, on, bundle-3 unlocked only: still the free two with the couple offer", async () => {
      const page = await open(browser, "th", [ON, PAY, unlockWith("bundle-3")]);
      try {
        await phone(page); await loadCompat(page, base, "th"); await compute(page);
        const f = await page.evaluate(CP);
        assert(S(f.cats) === FREE2 && S(f.gates) === S(["couple"]), S(f));
      } finally { await page.close(); }
    });

    await check("C4 compat, on, crisis state set first: the free two and no offer, no price", async () => {
      const page = await open(browser, "th", [ON, PAY]);
      try {
        await phone(page); await loadCompat(page, base, "th");
        await page.evaluate(() => { window.LQFortuneCrisis.setActive(document); return true; });
        await compute(page);
        const f = await page.evaluate(CP);
        assert(S(f.cats) === FREE2 && f.gates.length === 0, "no offer in a crisis: " + S(f));
      } finally { await page.close(); }
    });

    await check("C5 compat, tester link ?beta=1: nothing locked, no offer", async () => {
      const page = await open(browser, "th");
      try {
        await phone(page); await loadCompat(page, base, "th", "&beta=1"); await compute(page);
        const f = await page.evaluate(CP);
        assert(S(f.cats.filter(c => c !== "cpResult")) === ALL7 && f.gates.length === 0, S(f)); // fortune-deep adds its own section[data-section=cpResult] under ?beta=1
      } finally { await page.close(); }
    });

    for (const lang of ["en", "zh"]) {
      await check(`C6 compat ${lang}, on: the offer is in the page language`, async () => {
        const page = await open(browser, lang, [ON]);
        try {
          await phone(page); await loadCompat(page, base, lang); await compute(page);
          const f = await page.evaluate(CP);
          assert(S(f.gates) === S(["couple"]), S(f));
          assert(lang === "en" ? /[A-Za-z]{4,}/.test(f.gateText) && !/[฀-๿]/.test(f.gateText) : /[一-鿿]/.test(f.gateText) && !/[฀-๿]/.test(f.gateText), "language: " + f.gateText);
        } finally { await page.close(); }
      });
    }

    await check("R0 report, switch off: the full sample as today, no offer, the gate not loaded", async () => {
      const page = await open(browser, "th");
      try {
        await phone(page); await loadReport(page, base, "th"); await makeReport(page, "report_basic");
        const f = await page.evaluate(RP);
        assert(f.parts >= 3 && f.sample && f.gates.length === 0 && !f.gateLoaded, S(f));
      } finally { await page.close(); }
    });

    await check("R1 report, on, nothing bought: the basic summary and one bundle-3 offer, no part, no sample mode", async () => {
      const page = await open(browser, "th", [ON]);
      try {
        await phone(page); await loadReport(page, base, "th"); await makeReport(page, "report_basic");
        const f = await page.evaluate(RP);
        assert(f.parts === 0 && f.secs === 0 && !f.plan30, "no part: " + S(f));
        assert(f.summary >= 1, "the basic summary stays free: " + f.summary);
        assert(S(f.gates) === S(["bundle-3"]) && f.gateBtn, "one bundle-3 offer: " + S(f.gates));
        assert(!f.sample && !/โหมดตัวอย่าง|ตัวอย่างฟรี/.test(f.modeText), "no free sample mode: " + f.modeText);
        assert(f.disc, "the notice line stays");
      } finally { await page.close(); }
    });

    await check("R2 report, on, bundle-3 unlocked: the three parts, no offer; R3 couple only: still closed", async () => {
      let page = await open(browser, "th", [ON, PAY, unlockWith("bundle-3")]);
      try {
        await phone(page); await loadReport(page, base, "th"); await makeReport(page, "report_basic");
        const f = await page.evaluate(RP);
        assert(f.parts >= 3 && f.gates.length === 0 && !f.sample, "whole: " + S(f));
      } finally { await page.close(); }
      page = await open(browser, "th", [ON, PAY, unlockWith("couple")]);
      try {
        await phone(page); await loadReport(page, base, "th"); await makeReport(page, "report_basic");
        const f = await page.evaluate(RP);
        assert(f.parts === 0 && S(f.gates) === S(["bundle-3"]), "couple does not open bundle-3: " + S(f));
      } finally { await page.close(); }
    });

    await check("R4 report, on: the couple report needs couple; the year report names no sale", async () => {
      let page = await open(browser, "th", [ON, PAY, unlockWith("bundle-3")]);
      try {
        await phone(page); await loadReport(page, base, "th"); await makeReport(page, "report_compat");
        const f = await page.evaluate(RP);
        assert(f.parts === 0 && S(f.gates) === S(["couple"]), "bundle-3 does not open the couple report: " + S(f));
      } finally { await page.close(); }
      page = await open(browser, "th", [ON, PAY, unlockWith("couple")]);
      try {
        await phone(page); await loadReport(page, base, "th"); await makeReport(page, "report_compat");
        const f = await page.evaluate(RP);
        assert(f.parts >= 1 && f.gates.length === 0, "couple opens the couple report: " + S(f));
      } finally { await page.close(); }
      page = await open(browser, "th", [ON, PAY, unlockWith("bundle-3", "couple")]);
      try {
        await phone(page); await loadReport(page, base, "th"); await makeReport(page, "report_annual");
        const f = await page.evaluate(RP);
        assert(S(f.gates) === S(["full-year"]) && !f.gateBtn && !f.sample, "the year report is not on sale: " + S(f));
      } finally { await page.close(); }
    });

    await check("R5 report, tester link ?beta=1: the full report, no offer", async () => {
      const page = await open(browser, "th");
      try {
        await phone(page); await loadReport(page, base, "th", "&beta=1"); await makeReport(page, "report_basic");
        const f = await page.evaluate(RP);
        assert(f.parts >= 3 && f.gates.length === 0, S(f));
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
