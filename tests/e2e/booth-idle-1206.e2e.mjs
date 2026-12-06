// tests/e2e/booth-idle-1206.e2e.mjs — FIXED TEST SET booth-idle-1206 (owner inbox entry 78 line b, 2026-12-06), locked BEFORE the code
// (evals-locks/booth-idle-1206.sha256; field ~/LENSIQ-field/evals/booth-idle-1206/). The 7 fortune pages with FortuneAI but no kiosk button
// (bazi, compat, lek7, lifegraph, petread, report, taksa) had no idle reset: under ?booth the next person found the previous person's typed
// birth data and reading (docs/CONFIG-NOTES.md, known limit 3). Chrome, 393 px. Real (trusted) input only: CDP Input.insertText / mouse.
// Idle time shortened with the booth setting window.LENSIQ_BOOTH_IDLE_MS = 4000 (default 60 s); the setting has no effect without ?booth.
//  B1 ?booth, nothing touched: no reset (a fresh page has nothing to clear) for 1.5 x idle + 1 s.
//  B2 ?booth, the visitor types into the form (and on bazi / lek7 / lifegraph / taksa also gets a reading): the "returning to start in n s"
//     notice shows (TH text, role=status) before the reset; after idle the page starts again clean: the typed value is gone, the reading is
//     gone, a page-world marker is gone (new document), the address still has ?booth, FortuneAI.hasConsent() is false (the tick a visitor set
//     is dropped); no console error.
//  B3 ?booth, tap to stay: a touch at ~60 % of the idle time postpones the reset (the typed value is still there 1.5 s after the first
//     deadline), and the reset still comes afterwards (bazi, compat, report: one page per page script family with a form of its own).
//  P  personal device (no ?booth / ?kiosk), the same typing and the same idle setting: the idle helper is never requested, nothing resets,
//     the typed value stays (personal devices unchanged).
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const IDLE = 4000;
const PAGES = ["bazi", "compat", "lek7", "lifegraph", "petread", "report", "taksa"];
const LC = new Set(["bazi", "lek7", "lifegraph", "taksa"]);
const B3 = new Set(["bazi", "compat", "report"]);
const SETUP = `window.LENSIQ_BOOTH_IDLE_MS = ${IDLE}; try { localStorage.setItem("lq-lang", "th"); } catch (e) {}`;
const HELPER = /\/lensiq-booth-idle\.js/;
// the first visible text field of the page's form (lcYear, rpAYear, petName, the compat nickname)
const FIELD = `(() => { const f = [...document.querySelectorAll("form input[type=text], form input:not([type])")].find(e => { const r = e.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && !e.disabled && !e.readOnly && !e.closest("[hidden]"); });
  if (!f) return null; if (!f.id) f.id = "lqIdleField"; f.scrollIntoView({ block: "center" }); f.focus(); return f.id; })()`;
const VALUE = id => `(() => { const e = document.getElementById(${S(id)}); return e ? e.value : null; })()`;
const READY = `document.readyState === "complete" && !!window.FortuneAI`;
const NOTE = `(() => { const n = [...document.querySelectorAll("[role=status]")].find(e => !e.hidden && /กลับหน้าเริ่มต้นใน \\d+ วินาที/.test(e.textContent)); return n ? n.textContent : null; })()`;
const LC_READ = `(() => { document.getElementById("lcDay").value = "12"; document.getElementById("lcMonth").value = "5"; document.getElementById("lcYear").value = "2533";
  document.getElementById("lcForm").requestSubmit(); return 1; })()`;
const LC_SHOWN = `(() => { const r = document.getElementById("lcResult"); return !!r && !r.hidden && r.textContent.trim().length > 40; })()`;

async function open(browser, base, p, booth) {
  const pg = await browser.newPage(null, { initScripts: [SETUP], isolated: true });
  await pg.send("Emulation.setDeviceMetricsOverride", { width: 393, height: 800, deviceScaleFactor: 2, mobile: true });
  await pg.goto(`${base}/${p}.html${booth ? "?booth" : ""}`);
  await pg.waitFor(READY, 15000); await sleep(400);
  return pg;
}
/** type into the form like a visitor; returns the field id */
async function typeIn(pg, p) {
  const id = await pg.evaluate(FIELD);
  assert(id, p + ": no text field in the form");
  await pg.send("Input.insertText", { text: "2533" });
  assert((await pg.evaluate(VALUE(id))) === "2533", p + ": typing did not reach " + id);
  return id;
}
async function tap(pg) {
  for (const type of ["mousePressed", "mouseReleased"]) await pg.send("Input.dispatchMouseEvent", { type, x: 380, y: 790, button: "left", clickCount: 1 });
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const p of PAGES) {
      await check(`B1 ${p}?booth untouched: no reset for 1.5 x idle`, async () => {
        const pg = await open(browser, base, p, true);
        try {
          await pg.evaluate("window.__lqMark = 1");
          await sleep(1.5 * IDLE + 1000);
          assert(await pg.evaluate("window.__lqMark === 1"), p + ": an untouched booth page was reset");
        } finally { await pg.close(); }
      });
      await check(`B2 ${p}?booth: notice, then the page starts again clean (typed data, reading, consent tick gone; ?booth kept)`, async () => {
        const pg = await open(browser, base, p, true);
        try {
          const id = await typeIn(pg, p);
          if (LC.has(p)) { await pg.evaluate(LC_READ); await pg.waitFor(LC_SHOWN, 15000); await pg.evaluate(FIELD); await pg.send("Input.insertText", { text: "1" }); }
          await pg.evaluate("window.__lqMark = 1; window.FortuneAI.setConsent(true); 1");
          assert(await pg.evaluate("window.FortuneAI.sharedDevice() === true && window.FortuneAI.hasConsent() === true"), p + ": precondition: shared device with a tick");
          const note = await pg.waitFor(NOTE, IDLE + 1000).catch(() => null);
          assert(note, p + ": no 'returning to start' notice before the reset");
          assert(await pg.evaluate("window.__lqMark === 1"), p + ": reset before the notice was read");
          await pg.waitFor(`!window.__lqMark && ${READY}`, IDLE + 8000).catch(() => { throw new Error(p + ": no reset within idle + 8 s"); });
          await sleep(400);
          const after = await pg.evaluate(`({ v: ${VALUE(id)}, search: location.search, tick: window.FortuneAI.hasConsent(),
            lc: (() => { const r = document.getElementById("lcResult"); return r ? !r.hidden : null; })() })`);
          assert(!after.v, p + ": typed value still there after the reset: " + S(after.v));
          assert(/[?&]booth(?:[=&#]|$)/.test(after.search), p + ": ?booth lost: " + after.search);
          assert(after.tick === false, p + ": the consent tick survived the reset");
          if (LC.has(p)) assert(after.lc === false, p + ": the reading is still on screen");
          assert(!pg.consoleErrors.length, p + ": console errors " + S(pg.consoleErrors).slice(0, 300));
        } finally { await pg.close(); }
      });
      if (B3.has(p)) await check(`B3 ${p}?booth: a touch during the countdown keeps the page; the reset comes later`, async () => {
        const pg = await open(browser, base, p, true);
        try {
          const id = await typeIn(pg, p);
          await pg.evaluate("window.__lqMark = 1");
          await sleep(Math.round(IDLE * 0.6));
          await tap(pg);
          await sleep(Math.round(IDLE * 0.4) + 1500);
          assert(await pg.evaluate("window.__lqMark === 1") && (await pg.evaluate(VALUE(id))) === "2533", p + ": reset although the visitor touched the screen");
          await pg.waitFor(`!window.__lqMark && ${READY}`, IDLE + 8000).catch(() => { throw new Error(p + ": no reset after the touch + idle"); });
        } finally { await pg.close(); }
      });
      await check(`P ${p} personal device: no idle helper, no reset, typed data stays`, async () => {
        const pg = await open(browser, base, p, false);
        try {
          const id = await typeIn(pg, p);
          await pg.evaluate("window.__lqMark = 1");
          await sleep(IDLE + 2500);
          assert(await pg.evaluate("window.__lqMark === 1") && (await pg.evaluate(VALUE(id))) === "2533", p + ": a personal device was reset");
          assert(!pg.requests.some(q => HELPER.test(q.url)), p + ": the idle helper was requested without ?booth");
          assert(!(await pg.evaluate(NOTE)), p + ": idle notice on a personal device");
        } finally { await pg.close(); }
      });
    }
  } finally { await browser.close(); }
}
