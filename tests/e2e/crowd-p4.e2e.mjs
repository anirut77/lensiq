// tests/e2e/crowd-p4.e2e.mjs — Crowd sheet item P4 (gap paragraph 2026-12-06): the MAIN flow, not only the demo, at phone
// widths 360 px and 430 px in Chrome. Written and locked (evals-locks/crowd-p4-1207.sha256) before any fix.
// At each width, with the (fake) camera and the scripted detector: confirm the notice, start the camera, draw a zone by
// tapping 4 points + "finish", see people counted in view and in the zone, export the CSV, stop. Throughout: no horizontal
// overflow, every control >= 44 px and labelled (mobileCheck), the start / stop / finish buttons and the live tile inside
// the viewport width, the camera picture not wider than the screen.
import { openSeeded, startFake, exportCsv, noErrors, mobileCheck, assert, sleep } from "./zones-lib.mjs";

const DET = () => {
  window.__LQ_FAKE_DET = key => key === "crowd" ? [0.1, 0.22, 0.34].map(x => ({ x, y: 0.5, w: 0.06, h: 0.3, score: 0.9 })) : [];
};
const inView = ids => `(() => { const w = document.documentElement.clientWidth; return ${JSON.stringify(ids)}.every(id => {
  const e = document.getElementById(id); if (!e || e.hidden) return true; const b = e.getBoundingClientRect(); return b.width > 0 && b.left >= -0.5 && b.right <= w + 0.5; }); })()`;

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  try {
    for (const width of [360, 430]) {
      await check(`main flow at ${width} px: start, count, draw a zone, export, stop`, async () => {
        const page = await openSeeded(browser, base, fakeCams, "crowd.html", "lqcr", { settings: { siteName: "Hall", sound: false } });
        await page.send("Emulation.setDeviceMetricsOverride", { width, height: 800, deviceScaleFactor: 2, mobile: true });
        await sleep(300);
        await startFake(page, DET);
        await page.waitFor(`document.querySelector("#tiles .tile .v").textContent.trim() === "3"`, 8000);
        assert(await page.evaluate(inView(["startCam", "stopCam", "drawZone", "tiles"])), `controls inside the screen at ${width}px`);
        const cam = await page.evaluate(() => { const b = document.querySelector("#cam canvas").getBoundingClientRect(); return { w: b.width, cw: document.documentElement.clientWidth }; });
        assert(cam.w > 100 && cam.w <= cam.cw + 0.5, "camera picture fits the screen: " + JSON.stringify(cam));
        // draw a zone covering the left half by 4 taps + finish
        await page.evaluate(() => document.getElementById("drawZone").click());
        const pts = await page.evaluate(() => {
          const r = document.querySelector("#cam canvas").getBoundingClientRect();
          return [[0.02, 0.1], [0.5, 0.1], [0.5, 0.95], [0.02, 0.95]].map(([x, y]) => [r.left + x * r.width, r.top + y * r.height]);
        });
        for (const [x, y] of pts) {
          await page.evaluate((x, y) => document.querySelector("#cam canvas").dispatchEvent(new PointerEvent("pointerup", { clientX: x, clientY: y, bubbles: true })), x, y);
          await sleep(30);
        }
        assert(await page.evaluate(inView(["finishZone", "cancelZone"])), `finish / cancel inside the screen at ${width}px`);
        await page.evaluate(() => document.getElementById("finishZone").click());
        await page.waitFor(`__LQZ.zones.length === 1`, 5000);
        await page.waitFor(`(() => { const t = [...document.querySelectorAll("#tiles .tile")]; return t.length >= 2 && t.some((e, i) => i > 0 && e.querySelector(".v") && e.querySelector(".v").textContent.trim() === "3"); })()`, 8000);
        await mobileCheck(page, [width]);
        await page.send("Emulation.setDeviceMetricsOverride", { width, height: 800, deviceScaleFactor: 2, mobile: true });
        const csv = await exportCsv(page);
        assert(csv && csv.split(/\r?\n/).length >= 2, "CSV exported at " + width + "px");
        await page.evaluate(() => document.getElementById("stopCam").click());
        await page.waitFor(`!__LQZ.zc.running`, 5000);
        noErrors(page);
        await page.close();
      });
    }
  } finally { await browser.close(); }
}
