// tests/e2e/crowd-honest-1224.e2e.mjs — Crowd S70 (owner entry 207), review gaps 5 and 7 of docs/CROWD-ACCURACY.md. Written and
// locked (evals-locks/crowd-honest-1224.sha256) BEFORE the product change. Scripted detector (?fakedet), no images of people.
//   1. the detector starts failing: the zone line and the zone label on the picture change to a dash, the old person boxes
//      are cleared, a raised capacity alert stays; when the detector works again the numbers come back.
//   2. the page's own frame handling throws on every frame: the "count failed" warning and the dash appear, and go away
//      after it works again.
import { openSeeded, startFake, noErrors, assert, sleep } from "./zones-lib.mjs";

const ZONE = { id: "z1", name: "Hall", role: "area", cap: 2, area: 4, poly: [{ x: 0, y: 0.2 }, { x: 0.5, y: 0.2 }, { x: 0.5, y: 0.95 }, { x: 0, y: 0.95 }] };
const SETTINGS = { siteName: "Hall", minVisitSec: 0, holdSec: 1, clearSec: 1, cooldownMin: 5, sound: false };
// two people in the zone; window.__BAD makes the detector throw. Canvas calls since the last full clear are kept in window.__DRAWN
const DET = () => {
  window.__LQ_FAKE_DET = key => {
    if (window.__BAD) throw new Error("scripted detector failure");
    return key === "crowd" ? [{ x: 0.1, y: 0.5, w: 0.06, h: 0.3, score: 0.9 }, { x: 0.3, y: 0.5, w: 0.06, h: 0.3, score: 0.9 }] : [];
  };
  const p = CanvasRenderingContext2D.prototype, cam = document.querySelector("#cam canvas");
  window.__DRAWN = { text: [], boxes: 0 };
  const wrap = (name, fn) => { const o = p[name]; p[name] = function (...a) { if (this.canvas === cam) fn(a); return o.apply(this, a); }; };
  wrap("clearRect", () => { window.__DRAWN = { text: [], boxes: 0 }; });
  wrap("fillText", a => { window.__DRAWN.text.push(String(a[0])); });
  wrap("strokeRect", () => { window.__DRAWN.boxes++; });
};
const FAILED = `(() => { const e = document.getElementById("crFail"); return !e.hidden && e.textContent.length > 20; })()`;
const snap = page => page.evaluate(() => ({ tile: document.querySelector("#tiles .tile .v").textContent.trim(), zone: document.querySelector("#zoneState li").textContent,
  drawn: window.__DRAWN, alerts: document.querySelectorAll("#alerts .zc-alert").length }));

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  try {
    await check("detector failing: zone line and label show a dash, old boxes cleared, alert kept; numbers return", async () => {
      const page = await openSeeded(browser, base, fakeCams, "crowd.html", "lqcr", { zones: [ZONE], settings: SETTINGS });
      await startFake(page, DET);
      await page.waitFor(`/: 2 /.test(document.querySelector("#zoneState li").textContent) && document.querySelectorAll("#alerts .zc-alert").length === 1`, 10000);
      await page.evaluate(() => { window.__BAD = true; });
      await page.waitFor(FAILED, 8000);
      await sleep(500);
      const r = await snap(page), label = r.drawn.text.find(t => t.startsWith("Hall"));
      assert(r.tile === "—", "tile: " + JSON.stringify(r));
      assert(/: — /.test(r.zone) && !/: 2 /.test(r.zone), "zone line must not keep the last number: " + r.zone);
      assert(label && label.includes("—") && !/\d/.test(label), "zone label on the picture: " + JSON.stringify(r.drawn));
      assert(r.drawn.boxes === 0, "old person boxes cleared: " + JSON.stringify(r.drawn));
      assert(r.alerts === 1, "a raised capacity alert is kept");
      await page.evaluate(() => { window.__BAD = false; });
      await page.waitFor(`document.getElementById("crFail").hidden && /: 2 /.test(document.querySelector("#zoneState li").textContent)`, 8000);
      const back = await snap(page);
      assert(back.drawn.text.some(t => /^Hall: 2 /.test(t)), "label back: " + JSON.stringify(back.drawn));
      await page.close();
    });

    await check("the page's frame handling throws: warning and dash appear, then clear when it works again", async () => {
      const page = await openSeeded(browser, base, fakeCams, "crowd.html", "lqcr", { zones: [ZONE], settings: SETTINGS });
      await startFake(page, DET);
      await page.waitFor(`document.querySelector("#tiles .tile .v").textContent.trim() === "2"`, 8000);
      noErrors(page);
      await page.evaluate(() => {
        const o = window.LQCrowd.addMinute;
        window.__FIX = () => { window.LQCrowd.addMinute = o; };
        window.LQCrowd.addMinute = () => { throw new Error("scripted frame failure"); };
      });
      await page.waitFor(FAILED, 8000);
      await page.waitFor(`document.querySelector("#tiles .tile .v").textContent.trim() === "—"`, 3000);
      await page.evaluate(() => window.__FIX());
      await page.waitFor(`document.getElementById("crFail").hidden && document.querySelector("#tiles .tile .v").textContent.trim() === "2"`, 8000);
      await page.close();
    });
  } finally { await browser.close(); }
}
