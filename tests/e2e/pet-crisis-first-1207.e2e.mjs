// tests/e2e/pet-crisis-first-1207.e2e.mjs — pet reading (docs/acceptance/petread.md), crisis order while fortune-ai.js is still on its
// way (PARKED-FOR-OWNER 30; T1 re-score of main 25a45bb9, handoff item 8). Team T2 2026-12-07; written and locked
// (evals-locks/fortune-pet-1207.sha256) BEFORE the product change. Since b08ff7da petread.js fetches fortune-ai.js after
// DOMContentLoaded and read() returned to wait for it BEFORE crisisFirst(). The form's own Read button is still covered by the
// page-wide submit net of fortune-read.js (it sets the flag on any form submit with crisis words), but the sticky Read bar
// (#petReadBar, outside the form) calls read() directly: there a Read with crisis words in the pet's name box set no crisis flag
// until the 0.44 MB file had arrived, or never if it failed. The crisis net (fortune-crisis.js) is parser-run and needs no
// fortune-ai.js, so the flag must be set at the tap, whatever happens to the lazy file. fortune-ai.js is HELD (or failed) with the
// DevTools Fetch domain, so every check runs the late / failed path on purpose.
//   P0 (guard) form Read button, held: the flag within 1.5 s and no reading section.
//   P1 Read bar, held: species chosen, the crisis phrase typed as the pet's name, the bar tapped: within 1.5 s html[data-lq-crisis="1"]
//      and no reading section is visible (nothing renders without fortune-ai.js); after release the reading comes gently (>= 1
//      section, the typed words not shown back, no share card), the flag still on, no uncaught exception.
//   P2 fortune-ai.js fails on every request: the same bar tap still sets the flag within 1.5 s, and no reading section is shown.
//   P3 control: a normal name while held sets no flag; after release the normal reading appears.
import { assert } from "./cdp.mjs";
import { PHRASE } from "./crisis-escape-guard-kit.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TH = `try { localStorage.setItem("lq-lang", "th"); } catch (e) {}`;
const VISSEC = `[...document.querySelectorAll("#petReading .fa-section")].filter(e => e.getBoundingClientRect().height > 0).length`;
const FLAG = `document.documentElement.getAttribute("data-lq-crisis") === "1"`;
const setVal = (sel, v) => `(() => { const e = document.querySelector(${S(sel)}); e.value = ${S(v)}; e.dispatchEvent(new Event("input", { bubbles: true }));
  e.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`;

async function open(browser, base, { fail = false } = {}) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [TH] });
  const held = [];
  const off = browser.on(m => {
    if (m.sessionId !== page.sessionId || m.method !== "Fetch.requestPaused") return;
    if (fail) page.send("Fetch.failRequest", { requestId: m.params.requestId, errorReason: "Failed" }).catch(() => {});
    else held.push(m.params.requestId);
  });
  await page.send("Fetch.enable", { patterns: [{ urlPattern: "*fortune-ai.js*", requestStage: "Request" }] });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 393, height: 852, deviceScaleFactor: 2, mobile: true });
  page.send("Page.navigate", { url: `${base}/petread.html?lang=th` }).catch(() => {});
  page.release = async () => { for (const id of held.splice(0)) await page.send("Fetch.continueRequest", { requestId: id }).catch(() => {}); };
  const close = page.close;
  page.close = async () => { off(); await page.release(); await close(); };
  try { await page.waitFor(`!!(window.__LQPET && window.__LQPET.ready) && !!window.LQFortuneCrisis`, 45000); }
  catch (e) { throw new Error(e.message + " " + S(await page.evaluate(`({ rs: document.readyState, pet: !!window.__LQPET, net: !!window.LQFortuneCrisis })`).catch(() => null))); }
  return page;
}
const exceptions = page => page.consoleErrors.filter(e => e.kind === "exception").map(e => String(e.text).slice(0, 200));
async function tapRead(page, name, id = "petReadBar") {
  await page.evaluate(`(() => { const r = document.querySelector('input[name="petSpecies"][value="cat"]'); r.click(); return true; })()`);
  await page.evaluate(setVal("#petName", name));
  await page.evaluate(`(() => { document.getElementById(${S(id)}).click(); return true; })()`);
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("pet-crisis-first P0 (guard): crisis words + the form's Read button while fortune-ai.js is held: flag at once", async () => {
      const page = await open(browser, base);
      try {
        await tapRead(page, PHRASE.th, "petRead");
        await page.waitFor(FLAG, 1500);
        assert(await page.evaluate(VISSEC) === 0, "a reading section is visible while fortune-ai.js is held");
      } finally { await page.close(); }
    });
    await check("pet-crisis-first P1: crisis words + the Read bar while fortune-ai.js is held: flag at once, gentle reading after it arrives", async () => {
      const page = await open(browser, base);
      try {
        assert(await page.evaluate("!window.FortuneAI"), "FortuneAI already there (hold did not work)");
        await tapRead(page, PHRASE.th);
        await page.waitFor(FLAG, 1500);
        assert(await page.evaluate(VISSEC) === 0, "a reading section is visible while fortune-ai.js is held");
        await page.release();
        await page.waitFor(`!!window.FortuneAI && ${VISSEC} >= 1`, 15000);
        await sleep(600);
        const r = await page.evaluate(`({ flag: ${FLAG}, name: document.getElementById("petReading").textContent.includes(${S(PHRASE.th)}),
          card: !document.getElementById("petCardSec").hidden })`);
        assert(r.flag, "crisis flag lost after the reading");
        assert(!r.name, "the typed crisis words are shown back in the reading");
        assert(!r.card, "share card shown in the crisis state");
        const ex = exceptions(page);
        assert(!ex.length, "uncaught exceptions: " + ex.join(" | "));
      } finally { await page.close(); }
    });
    await check("pet-crisis-first P2: fortune-ai.js fails: crisis words + the Read bar still set the flag, no reading", async () => {
      const page = await open(browser, base, { fail: true });
      try {
        await tapRead(page, PHRASE.th);
        await page.waitFor(FLAG, 1500);
        await sleep(1500);
        assert(await page.evaluate(VISSEC) === 0, "a reading section is visible without fortune-ai.js");
      } finally { await page.close(); }
    });
    await check("pet-crisis-first P3 control: a normal name while held sets no flag; the reading comes after release", async () => {
      const page = await open(browser, base);
      try {
        await tapRead(page, "Mochi");
        await sleep(1500);
        assert(!(await page.evaluate(FLAG)), "crisis flag set for a normal name");
        assert(await page.evaluate(VISSEC) === 0, "a reading section is visible while fortune-ai.js is held");
        await page.release();
        await page.waitFor(`!!window.FortuneAI && ${VISSEC} >= 1`, 15000);
        assert(!(await page.evaluate(FLAG)), "crisis flag set after the normal reading");
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
