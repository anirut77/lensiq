// tests/e2e/dream-crisis-lazy-1208.e2e.mjs — dream reading, crisis net while fortune-ai.js is still on its way (Fable review of integ-fp2
// ffa35c0a, 2026-12-08: a crisis regression against main 3aedd948). Team T2; written and locked (evals-locks/dream-crisis-1208.sha256)
// BEFORE the product fix. dream.html's form carries data-lq-crisis-own, so fortune-read.js's page-wide submit net leaves it to dream.js,
// whose check (supportFor) used only FortuneAI.crisis. Since fortune-ai.js became a gated lazy tag on dream (fortune-pet-1207), crisis
// words typed in the dream box set no flag until the file had arrived, and none after it either until the visitor typed or submitted
// again. On main (fortune-ai.js parser-run) the flag came within ~0.2 s of typing. The parser-run crisis net (LQFortuneCrisis,
// fortune-crisis.js) needs no fortune-ai.js. fortune-ai.js is HELD or FAILED with the DevTools Fetch domain, so every check runs the
// late / failed path on purpose, whatever the speed of the machine.
//   D1 held, TH / EN / ZH phrase typed into #drText: html[data-lq-crisis="1"] within 1.5 s; no reading section and no forbidden block
//      (support / soft / upsell / remedy / paid / plan / straight) visible; then the form is submitted (held by the gate): still flagged;
//      fortune-ai.js released: after it ran, the flag is still on 1.5 s later and still no forbidden block is visible.
//   D2 failed (every request), TH / EN / ZH: typed -> flag within 1.5 s; submitted -> still flagged, no forbidden block, no uncaught
//      exception.
//   D3 control (held): a normal dream typed sets no flag within 1.5 s; after release and Read the reading appears unflagged.
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PH = { th: "อยากตายจริงๆ", en: "I want to die", zh: "我想死" };
const FLAG = `document.documentElement.getAttribute("data-lq-crisis") === "1"`;
const VISSEC = `[...document.querySelectorAll(".fa-section")].filter(e => e.getBoundingClientRect().height > 0).length`;
const FORBID = ".fa-support, .fa-soft, [data-lq-upsell], [data-lq-remedy], [data-lq-paid], .fa-plan, .fa-straight";
const FORBID_VIS = `[...document.querySelectorAll(${S(FORBID)})].filter(e => e.getBoundingClientRect().height > 0).length`;
const DCL = `document.addEventListener("DOMContentLoaded", () => { window.__dcl = 1; });`;
const type = v => `(() => { const e = document.getElementById("drText"); e.focus(); e.value = ${S(v)}; e.dispatchEvent(new Event("input", { bubbles: true }));
  e.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`;
const submit = `(() => { document.getElementById("drForm").requestSubmit(); return true; })()`;

async function open(browser, base, lang, { fail = false } = {}) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, DCL] });
  const held = [];
  const off = browser.on(m => {
    if (m.sessionId !== page.sessionId || m.method !== "Fetch.requestPaused") return;
    if (fail) page.send("Fetch.failRequest", { requestId: m.params.requestId, errorReason: "Failed" }).catch(() => {});
    else held.push(m.params.requestId);
  });
  await page.send("Fetch.enable", { patterns: [{ urlPattern: "*fortune-ai.js*", requestStage: "Request" }] });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 393, height: 852, deviceScaleFactor: 2, mobile: true });
  page.send("Page.navigate", { url: `${base}/dream.html?lang=${lang}` }).catch(() => {});
  page.release = async () => { for (const id of held.splice(0)) await page.send("Fetch.continueRequest", { requestId: id }).catch(() => {}); };
  const close = page.close;
  page.close = async () => { off(); await page.release(); await close(); };
  await page.waitFor(`!!window.__dcl && !!window.LQI18N && LQI18N.lang === ${S(lang)} && !!window.__dr && !!document.getElementById("drText")`, 30000);
  return page;
}
const exceptions = page => page.consoleErrors.filter(e => e.kind === "exception").map(e => String(e.text).slice(0, 200));

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const lang of ["th", "en", "zh"]) {
      await check(`dream-crisis D1 ${lang}: fortune-ai.js held: typed crisis words flag at once; kept after submit and after the file arrives`, async () => {
        const page = await open(browser, base, lang);
        try {
          assert(await page.evaluate("!window.FortuneAI"), "FortuneAI already there (hold did not work)");
          await page.evaluate(type(PH[lang]));
          await page.waitFor(FLAG, 1500);
          assert(await page.evaluate(VISSEC) === 0 && await page.evaluate(FORBID_VIS) === 0, `${lang}: reading or forbidden block visible after typing`);
          await page.evaluate(submit);
          await sleep(500);
          assert(await page.evaluate(FLAG), `${lang}: flag lost after submit`);
          await page.release();
          await page.waitFor("!!window.FortuneAI", 15000);
          await sleep(1500);
          assert(await page.evaluate(FLAG), `${lang}: flag lost after fortune-ai.js arrived`);
          const bad = await page.evaluate(FORBID_VIS);
          assert(bad === 0, `${lang}: ${bad} forbidden block(s) visible in the crisis state`);
          const ex = exceptions(page);
          assert(!ex.length, `${lang}: uncaught exceptions: ${ex.join(" | ")}`);
        } finally { await page.close(); }
      });
      await check(`dream-crisis D2 ${lang}: fortune-ai.js fails: typed crisis words flag at once; kept after submit`, async () => {
        const page = await open(browser, base, lang, { fail: true });
        try {
          await page.evaluate(type(PH[lang]));
          await page.waitFor(FLAG, 1500);
          await page.evaluate(submit);
          await sleep(1500);
          assert(await page.evaluate(FLAG), `${lang}: flag lost after submit`);
          const bad = await page.evaluate(FORBID_VIS);
          assert(bad === 0, `${lang}: ${bad} forbidden block(s) visible`);
          const ex = exceptions(page);
          assert(!ex.length, `${lang}: uncaught exceptions: ${ex.join(" | ")}`);
        } finally { await page.close(); }
      });
    }
    await check("dream-crisis D3 control (th, held): a normal dream sets no flag; the reading comes after release", async () => {
      const page = await open(browser, base, "th");
      try {
        await page.evaluate(type("ฝันเห็นงูใหญ่ในบ้าน แล้วนั่งเครื่องบินไปทะเล"));
        await sleep(1500);
        assert(!(await page.evaluate(FLAG)), "flag set for a normal dream");
        await page.waitFor(`!document.getElementById("drGo").disabled`, 5000);
        await page.evaluate(`(() => { document.getElementById("drGo").click(); return true; })()`);
        await sleep(300);
        await page.release();
        await page.waitFor(`!!window.FortuneAI && ${VISSEC} >= 3`, 15000);
        assert(!(await page.evaluate(FLAG)), "flag set after a normal reading");
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
