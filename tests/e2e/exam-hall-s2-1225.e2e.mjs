// tests/e2e/exam-hall-s2-1225.e2e.mjs — exam hall S2 (S71, branch integ-exam-s71-1225): the page works while TF.js is still on
// its way. Locked BEFORE any product change (evals-locks/exam-hall-s2-1225.sha256). The real detector route (no ?fakedet), fake
// camera (tests/e2e/fake-cams.js), no photo of a person. The two TF.js files are held or failed with DevTools Fetch.
//   T1 TF.js held: the page's controls answer (an empty room code is refused in words)
//   T2 TF.js held: "open camera" shows the picture and says it is still loading; when TF.js arrives COCO-SSD runs, and each
//      TF.js file was asked for once
//   T3 TF.js fails: said as an error, never a silent "ok"; pressing "open camera" again loads it and the detector runs
import { assert } from "./cdp.mjs";
import { exceptions, sleep } from "./exam-kit.mjs";

const INIT = `try { localStorage.setItem("lq-lang", "th"); localStorage.removeItem("lq-exam-hall"); localStorage.removeItem("lq-exam-seats"); } catch (e) {}
window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" };`;
const OPEN = () => { /** @type {any} */ (document.querySelector("#room")).value = "HS2"; /** @type {any} */ (document.querySelector("#setupForm")).requestSubmit(); };
const RUNS = "window.__LQ_EXAM_HALL.detector.loaded === 'coco' && document.querySelector('#engine').classList.contains('ok')";

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  /** a hall page whose TF.js requests are held ("hold") or failed ("fail") until page.release() */
  async function open(mode) {
    const page = await browser.newPage(null, { initScripts: [fakeCams, INIT] });
    let state = mode;
    const held = [], asked = [];
    const off = browser.on(m => {
      if (m.sessionId !== page.sessionId || m.method !== "Fetch.requestPaused") return;
      const requestId = m.params.requestId;
      asked.push(m.params.request.url);
      if (state === "hold") held.push(requestId);
      else if (state === "fail") page.send("Fetch.failRequest", { requestId, errorReason: "Failed" }).catch(() => {});
      else page.send("Fetch.continueRequest", { requestId }).catch(() => {});
    });
    await page.send("Network.setBypassServiceWorker", { bypass: true }); // re-lock 1: its fetches are not seen by Fetch below
    await page.send("Fetch.enable", { patterns: [{ urlPattern: "*vendor/tfjs/*.js*", requestStage: "Request" }] });
    page.send("Page.navigate", { url: `${base}/exam-hall.html?cpu` }).catch(() => {}); // the load event waits for TF.js
    return {
      page, asked,
      release: async () => { state = "pass"; for (const requestId of held.splice(0)) await page.send("Fetch.continueRequest", { requestId }).catch(() => {}); },
      close: async () => { off(); await page.close(); }
    };
  }
  try {
    await check("T1 exam-hall: controls answer while TF.js is still loading", async () => {
      const h = await open("hold");
      try {
        await h.page.waitFor("!!window.__LQ_EXAM_HALL && !!window.LQI18N", 10000);
        assert(await h.page.evaluate(() => !(/** @type {any} */ (window).tf)), "TF.js is really held");
        await h.page.evaluate(() => { /** @type {any} */ (document.querySelector("#room")).value = ""; /** @type {any} */ (document.querySelector("#setupForm")).requestSubmit(); });
        await h.page.waitFor("document.querySelector('#engine').classList.contains('warn') && /รหัสห้องสอบ/.test(document.querySelector('#engine').textContent)", 3000);
      } finally { await h.close(); }
    });

    await check("T2 exam-hall: camera opened before TF.js -> picture, 'loading', then the detector runs; one request per file", async () => {
      const h = await open("hold");
      try {
        await h.page.waitFor("!!window.__LQ_EXAM_HALL && !!window.LQI18N", 10000);
        await h.page.evaluate(OPEN);
        await h.page.waitFor("document.querySelector('#video').videoWidth > 0", 10000);
        await sleep(1500);
        const st = await h.page.evaluate(() => { const e = document.querySelector("#engine"); return { cls: e.className, text: e.textContent }; });
        assert(/กำลัง/.test(st.text) && !/ok|err/.test(st.cls), "still loading is said: " + JSON.stringify(st));
        await h.release();
        await h.page.waitFor(RUNS, 60000);
        for (const f of ["tf.es2017.min.js", "tf-backend-wasm.es2017.min.js"]) assert(h.asked.filter(u => u.endsWith(f)).length === 1, f + " requested: " + h.asked.join(", "));
        assert(!exceptions(h.page).length, "exceptions: " + JSON.stringify(exceptions(h.page).slice(0, 2)));
      } finally { await h.close(); }
    });

    await check("T3 exam-hall: TF.js fails -> an error is said; 'open camera' again loads it", async () => {
      const h = await open("fail");
      try {
        await h.page.waitFor("!!window.__LQ_EXAM_HALL && !!window.LQI18N", 10000);
        await h.page.evaluate(OPEN);
        await h.page.waitFor("document.querySelector('#engine').classList.contains('err') && document.querySelector('#engine').textContent.trim().length > 5", 15000);
        assert(await h.page.evaluate(() => !(/** @type {any} */ (window).__LQ_EXAM_HALL.detector.loaded)), "no detector is claimed");
        await h.release();
        await h.page.evaluate(OPEN);
        await h.page.waitFor(RUNS, 60000);
      } finally { await h.close(); }
    });
  } finally { await browser.close(); }
}
