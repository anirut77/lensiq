// tests/e2e/faceread-s2b-net.e2e.mjs — FIXED TEST "faceread-s2b-1207__net1" (re-lock "faceread-s2b-1207__net2": N3 waits for both files;
// re-lock "faceread-s2b-1207__net3": N1 split into N1a / N1b, see below; re-lock "faceread-s2b-1207__net4" on BRANCH face8-1211 only,
// owner entry 107 "option B", not for merge: N1a becomes the idle prefetch, N4 added) (owner inbox 101 / slot S1, 2026-12-09: "reading after the
// photo ... same model and byte-identical results"). Locked BEFORE the change. Network order of the face page (no file, model or setting
// changes; the reading equality stays with faceread-s2b*.e2e.mjs and the unit goldens). Under the S2 network profile (DevTools Fast 3G,
// tools/perf-measure.mjs PROFILE.net, no CPU throttle), cache disabled:
//   N1a (net4, option B) with no user action face-api.js is prefetched in the idle time after the first control: its request starts
//      after DOMContentLoaded (never before the first control) and before faceread-kb.js has finished (it overlaps the reading files),
//      at Low (or lower) priority; it is requested once. (net3's N1a asked the opposite, main's order, to keep camera ready at 7.5 s.)
//   N1b a photo chosen as soon as the control is usable requests face-api.js at once, while the reading files are still downloading
//      (its request starts before faceread-kb.js has finished): the photo needs both; it is requested once.
//   N2 with the test detector (?fakedet) face-api.js is never requested (as before: the test detector needs no runtime).
//   N3 headless Chrome has no WebGL, so the detector uses the TF.js WebAssembly engine (vendor/tfjs-backend-wasm*.wasm): no .wasm file is
//      requested before any user action (3 s after the control is usable; S1 page weight unchanged); once a photo is chosen the engine
//      file is requested at once, while face-api.js is still downloading (not after it has arrived and run), and exactly one .wasm
//      request is made in all (no second download).
//   N4 (net4) a failed prefetch: every face-api.js request fails until the page code has run (the prefetch and its two retries); a
//      photo chosen then still loads it (one more request that succeeds), the detector runtime is there (window.faceapi) and no
//      "could not get ready" line is shown.
// Synthetic input only (the seeded picture of faceread-s2b.e2e.mjs); no person.
import { assert } from "./cdp.mjs";
import { PROFILE } from "../../tools/perf-measure.mjs";
import { PHOTO } from "./faceread-s2b.e2e.mjs";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const usable = `!!window.LQI18N && !!window.FRCore && document.readyState !== "loading" && !!document.querySelector("#frStartCam")`;

/** faceread.html under the S2 network profile; every request with its start / end time (ms, browser clock) */
async function open(browser, base, query) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", "th"); } catch (e) {}`,
    `window.__LQ_FAKE_DET = function () { return [{ x: 0.3, y: 0.22, w: 0.4, h: 0.55, score: 0.97 }]; }; window.__lqCalls = 0; window.__lqR = null;`] });
  const net = new Map(); let dcl = null;
  const off = browser.on(m => {
    if (m.sessionId !== page.sessionId) return;
    const p = m.params || {};
    if (m.method === "Page.domContentEventFired") dcl = p.timestamp * 1000;
    if (m.method === "Network.requestWillBeSent") net.set(p.requestId, { url: p.request.url, t0: p.timestamp * 1000, t1: null, prio: p.request.initialPriority, failed: false });
    else if (m.method === "Network.loadingFinished" || m.method === "Network.loadingFailed") { const r = net.get(p.requestId); if (r) { r.t1 = p.timestamp * 1000; r.failed = m.method === "Network.loadingFailed"; } }
  });
  await page.send("Network.enable");
  await page.send("Network.setCacheDisabled", { cacheDisabled: true });
  await page.send("Network.emulateNetworkConditions", PROFILE.net);
  await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  page.send("Page.navigate", { url: `${base}/faceread.html${query}` }).catch(() => {});
  page.net = () => [...net.values()];
  page.dcl = () => dcl;
  page.find = re => page.net().filter(r => re.test(new URL(r.url).pathname));
  const close = page.close;
  page.close = async () => { off(); await close(); };
  return page;
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("faceread s2b net N1a (net4): no action -> face-api.js prefetched after DOMContentLoaded, low priority, overlapping the reading files, once", async () => {
      const page = await open(browser, base, "");
      try {
        await page.waitFor(usable, 60000);
        const t = Date.now();
        while (Date.now() - t < 90000 && !(page.find(/\/vendor\/face-api\.js$/)[0] || {}).t1) await sleep(250);
        const fa = page.find(/\/vendor\/face-api\.js$/), kb = page.find(/\/faceread-kb\.js$/), dcl = page.dcl();
        assert(fa.length === 1, "face-api.js requests: " + fa.length);
        assert(kb.length === 1 && kb[0].t1, "faceread-kb.js loaded once: " + JSON.stringify(kb));
        assert(dcl != null && fa[0].t0 >= dcl, `face-api.js requested ${Math.round(dcl - fa[0].t0)} ms before DOMContentLoaded`);
        assert(fa[0].t0 < kb[0].t1, `face-api.js requested ${Math.round(fa[0].t0 - kb[0].t1)} ms after faceread-kb.js finished (no idle prefetch)`);
        assert(/^(Low|VeryLow)$/.test(String(fa[0].prio)), "face-api.js priority: " + fa[0].prio);
      } finally { await page.close(); }
    });

    await check("faceread s2b net N1b: a photo at once -> face-api.js requested while the reading files are still downloading, once", async () => {
      const page = await open(browser, base, "");
      try {
        await page.waitFor(usable, 60000);
        await page.evaluate(PHOTO);
        const t = Date.now();
        while (Date.now() - t < 90000 && !(page.find(/\/vendor\/face-api\.js$/)[0] || {}).t1) await sleep(250);
        const fa = page.find(/\/vendor\/face-api\.js$/), kb = page.find(/\/faceread-kb\.js$/);
        assert(fa.length === 1, "face-api.js requests: " + fa.length);
        assert(kb.length === 1 && kb[0].t1, "faceread-kb.js loaded once: " + JSON.stringify(kb));
        assert(fa[0].t0 < kb[0].t1, `face-api.js requested ${Math.round(fa[0].t0 - kb[0].t1)} ms after faceread-kb.js finished (no overlap)`);
      } finally { await page.close(); }
    });

    await check("faceread s2b net N2: with the test detector (?fakedet) face-api.js is never requested", async () => {
      const page = await open(browser, base, "?fakedet");
      try {
        await page.waitFor(`${usable} && !!window.FRDeps && FRDeps.state === "page"`, 60000);
        await sleep(3000);
        assert(page.find(/\/vendor\/face-api\.js$/).length === 0, "face-api.js was requested with ?fakedet");
      } finally { await page.close(); }
    });

    await check("faceread s2b net N3: no .wasm before any action; a photo requests the engine file while face-api.js is still coming; once in all", async () => {
      const page = await open(browser, base, "");
      try {
        await page.waitFor(usable, 60000);
        await sleep(3000);
        assert(page.find(/\.wasm$/).length === 0, "a .wasm file was requested before any action: " + page.find(/\.wasm$/).map(r => r.url).join(", "));
        assert(!(page.find(/\/vendor\/face-api\.js$/)[0] || {}).t1, "face-api.js already arrived before the photo (the check cannot tell)");
        await page.evaluate(PHOTO);
        const t = Date.now();
        // until the engine file and face-api.js have both arrived (re-lock net2: net1 stopped at the engine file alone, so a preloaded
        // engine file that arrives before face-api.js failed the check below although the order was right)
        while (Date.now() - t < 120000 && !(page.find(/\.wasm$/).some(r => r.t1) && (page.find(/\/vendor\/face-api\.js$/)[0] || {}).t1)) await sleep(200);
        const w = page.find(/\.wasm$/);
        assert(w.length >= 1, "no .wasm request after the photo");
        const first = Math.min(...w.map(r => r.t0));
        const fa = page.find(/\/vendor\/face-api\.js$/)[0];
        assert(fa && fa.t1, "face-api.js loaded");
        assert(first < fa.t1, `the engine file was requested ${Math.round(first - fa.t1)} ms after face-api.js had arrived (not at the photo)`);
        await sleep(3000);
        assert(page.find(/\.wasm$/).length === 1, ".wasm requests in all: " + page.find(/\.wasm$/).map(r => new URL(r.url).pathname).join(", "));
      } finally { await page.close(); }
    });

    await check("faceread s2b net N4 (net4): a failed prefetch -> a photo still loads face-api.js, the detector runs, no failure line", async () => {
      const page = await open(browser, base, "");
      try {
        let failing = true;
        const off = browser.on(m => {
          if (m.sessionId !== page.sessionId || m.method !== "Fetch.requestPaused") return;
          if (failing) page.send("Fetch.failRequest", { requestId: m.params.requestId, errorReason: "Failed" }).catch(() => {});
          else page.send("Fetch.continueRequest", { requestId: m.params.requestId }).catch(() => {});
        });
        try {
          await page.send("Fetch.enable", { patterns: [{ urlPattern: "*vendor/face-api.js*", requestStage: "Request" }] });
          await page.waitFor(`${usable} && !!window.FRDeps && FRDeps.state === "page"`, 90000);
          await sleep(2500); // the prefetch and its retries (0.5 s, 1 s) have failed
          const before = page.find(/\/vendor\/face-api\.js$/).length;
          assert(before >= 1, "no prefetch request was made");
          failing = false;
          await page.evaluate(PHOTO);
          await page.waitFor("!!window.faceapi", 90000);
          await sleep(1500);
          const fa = page.find(/\/vendor\/face-api\.js$/);
          assert(fa.filter(r => r.t1 && !r.failed).length === 1, "face-api.js loaded once after the failures: " + JSON.stringify(fa.map(r => r.failed)));
          const err = await page.evaluate(`(() => { const e = document.querySelector("#frEngine"); return e && e.classList.contains("err") ? e.textContent : ""; })()`);
          assert(!/ไม่สำเร็จ — ตรวจอินเทอร์เน็ต/.test(err), "the failure line is shown: " + err);
        } finally { off(); }
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
