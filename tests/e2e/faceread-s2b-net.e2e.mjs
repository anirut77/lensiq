// tests/e2e/faceread-s2b-net.e2e.mjs — FIXED TEST "faceread-s2b-1207__net1" (re-lock "faceread-s2b-1207__net2": N3 waits for both files;
// re-lock "faceread-s2b-1207__net3": N1 split into N1a / N1b, see below) (owner inbox 101 / slot S1, 2026-12-09: "reading after the
// photo ... same model and byte-identical results"). Locked BEFORE the change. Network order of the face page (no file, model or setting
// changes; the reading equality stays with faceread-s2b*.e2e.mjs and the unit goldens). Under the S2 network profile (DevTools Fast 3G,
// tools/perf-measure.mjs PROFILE.net, no CPU throttle), cache disabled:
//   N1a with no user action face-api.js is requested only after the reading files have arrived (its request starts after faceread-kb.js
//      has finished), so a press on "Open camera" is not slowed by it (net3: net1's N1 made it overlap on every load, which moved the
//      locked harness's camera ready from 7.5 s to 12.6 s); it is requested once.
//   N1b a photo chosen as soon as the control is usable requests face-api.js at once, while the reading files are still downloading
//      (its request starts before faceread-kb.js has finished): the photo needs both; it is requested once.
//   N2 with the test detector (?fakedet) face-api.js is never requested (as before: the test detector needs no runtime).
//   N3 headless Chrome has no WebGL, so the detector uses the TF.js WebAssembly engine (vendor/tfjs-backend-wasm*.wasm): no .wasm file is
//      requested before any user action (3 s after the control is usable; S1 page weight unchanged); once a photo is chosen the engine
//      file is requested at once, while face-api.js is still downloading (not after it has arrived and run), and exactly one .wasm
//      request is made in all (no second download).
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
  const net = new Map();
  const off = browser.on(m => {
    if (m.sessionId !== page.sessionId) return;
    const p = m.params || {};
    if (m.method === "Network.requestWillBeSent") net.set(p.requestId, { url: p.request.url, t0: p.timestamp * 1000, t1: null });
    else if (m.method === "Network.loadingFinished" || m.method === "Network.loadingFailed") { const r = net.get(p.requestId); if (r) r.t1 = p.timestamp * 1000; }
  });
  await page.send("Network.enable");
  await page.send("Network.setCacheDisabled", { cacheDisabled: true });
  await page.send("Network.emulateNetworkConditions", PROFILE.net);
  await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  page.send("Page.navigate", { url: `${base}/faceread.html${query}` }).catch(() => {});
  page.net = () => [...net.values()];
  page.find = re => page.net().filter(r => re.test(new URL(r.url).pathname));
  const close = page.close;
  page.close = async () => { off(); await close(); };
  return page;
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("faceread s2b net N1a: no action -> face-api.js only after the reading files (camera first), once", async () => {
      const page = await open(browser, base, "");
      try {
        await page.waitFor(usable, 60000);
        const t = Date.now();
        while (Date.now() - t < 90000 && !(page.find(/\/vendor\/face-api\.js$/)[0] || {}).t1) await sleep(250);
        const fa = page.find(/\/vendor\/face-api\.js$/), kb = page.find(/\/faceread-kb\.js$/);
        assert(fa.length === 1, "face-api.js requests: " + fa.length);
        assert(kb.length === 1 && kb[0].t1, "faceread-kb.js loaded once: " + JSON.stringify(kb));
        assert(fa[0].t0 >= kb[0].t1, `face-api.js requested ${Math.round(kb[0].t1 - fa[0].t0)} ms before faceread-kb.js finished (no action was taken)`);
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
  } finally { await browser.close(); }
}
