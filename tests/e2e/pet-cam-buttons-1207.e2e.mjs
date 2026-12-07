// tests/e2e/pet-cam-buttons-1207.e2e.mjs — pet reading layout at phone width (docs/acceptance/petread.md P), from the T1 re-score of
// main 25a45bb9 (handoff item 10): at 393 px in English the photo step showed four camera buttons before the camera was on (two of
// them disabled: "Take photo" and "Close camera") and "Close camera" wrapped to two lines, about 300 px of buttons before the photo
// box. Team T2 2026-12-07; written and locked (evals-locks/fortune-pet-1207.sha256) BEFORE the product change.
//   B1 393 x 852, TH / EN / ZH, camera off (load): "Take photo" (#petSnap) and "Close camera" (#petCamOff) are not shown; "Choose
//      photo" and "Open camera" are; the button row is at most 130 px tall; every shown button's label is on one line.
//   B2 camera on (fake camera): "Take photo" and "Close camera" are shown and enabled, each label on one line, no horizontal overflow.
//   B3 "Close camera" tapped, and separately "Take photo" tapped: both hide again (and the camera tracks end).
import { assert } from "./cdp.mjs";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const LANG = l => `try { localStorage.setItem("lq-lang", ${JSON.stringify(l)}); } catch (e) {}`;

async function open(browser, base, lang) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [LANG(lang)] });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 393, height: 852, deviceScaleFactor: 2, mobile: true });
  await page.goto(`${base}/petread.html?nosw&lang=${lang}`);
  await page.waitFor("window.__LQPET && window.__LQPET.ready", 15000);
  await page.waitFor(`window.LQI18N && LQI18N.lang === "${lang}"`, 8000);
  await sleep(400);
  return page;
}
/** each button of the photo row: shown?, enabled?, label lines (client rects of its text) */
const ROW = `(() => {
  // label lines = height of the label's text box / font size (one line of Thai, Latin or CJK text is under 1.8 em tall, two are over)
  const linesOf = el => { const r = document.createRange(); r.selectNodeContents(el); const h = r.getBoundingClientRect().height, fs = parseFloat(getComputedStyle(el).fontSize) || 16;
    return h <= 0 ? 0 : h < 1.8 * fs ? 1 : Math.round(h / (1.3 * fs)); };
  const out = {}; for (const id of ["petCamOn", "petSnap", "petCamOff"]) { const b = document.getElementById(id);
    const shown = b.getClientRects().length > 0 && getComputedStyle(b).visibility !== "hidden"; let lines = 0;
    if (shown) lines = linesOf(b);
    out[id] = { shown, enabled: !b.disabled, lines, text: b.textContent.trim() }; }
  const f = document.querySelector("label.pet-file");
  out.file = { shown: f.getClientRects().length > 0, lines: linesOf(f.querySelector("span")) };
  out.rowH = Math.round(document.querySelector(".pet-photo .pet-actions").getBoundingClientRect().height);
  out.overflow = document.documentElement.scrollWidth > innerWidth;
  return out; })()`;
const camOn = async page => { await page.evaluate(() => document.getElementById("petCamOn").click()); await page.waitFor("!!document.getElementById('petVideo').videoWidth", 10000); await sleep(300); };
const tracksEnded = `(() => { const s = window.__LQPET.lastStream; return !!s && s.getTracks().every(t => t.readyState === "ended"); })()`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const lang of ["th", "en", "zh"]) {
      await check(`pet-cam-buttons B1-B3 ${lang} 393 px: Take photo / Close camera only while the camera is on, one-line labels`, async () => {
        const page = await open(browser, base, lang);
        try {
          let r = await page.evaluate(ROW);
          assert(!r.petSnap.shown && !r.petCamOff.shown, `${lang} camera off: Take / Close shown ${JSON.stringify(r)}`);
          assert(r.petCamOn.shown && r.file.shown, `${lang} camera off: Choose photo / Open camera missing ${JSON.stringify(r)}`);
          assert(r.rowH <= 130, `${lang} camera off: button row ${r.rowH} px tall (> 130)`);
          assert(r.petCamOn.lines === 1 && r.file.lines === 1, `${lang} camera off: a label wraps ${JSON.stringify(r)}`);
          assert(!r.overflow, `${lang}: horizontal overflow`);

          await camOn(page);
          r = await page.evaluate(ROW);
          for (const id of ["petSnap", "petCamOff"]) {
            assert(r[id].shown && r[id].enabled, `${lang} camera on: ${id} not shown / enabled ${JSON.stringify(r[id])}`);
            assert(r[id].lines === 1, `${lang} camera on: "${r[id].text}" wraps to ${r[id].lines} lines`);
          }
          assert(!r.overflow, `${lang} camera on: horizontal overflow`);

          await page.evaluate(() => document.getElementById("petCamOff").click()); await sleep(300);
          r = await page.evaluate(ROW);
          assert(!r.petSnap.shown && !r.petCamOff.shown, `${lang} after Close camera: Take / Close still shown`);
          assert(await page.evaluate(tracksEnded), `${lang} after Close camera: camera still running`);

          await camOn(page);
          await page.evaluate(() => document.getElementById("petSnap").click()); await sleep(500);
          r = await page.evaluate(ROW);
          assert(!r.petSnap.shown && !r.petCamOff.shown, `${lang} after Take photo: Take / Close still shown`);
          assert(await page.evaluate(tracksEnded), `${lang} after Take photo: camera still running`);
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
