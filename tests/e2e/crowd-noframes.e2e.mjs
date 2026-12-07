// tests/e2e/crowd-noframes.e2e.mjs — Crowd sheet item E "camera with no frames" (gap paragraph 2026-12-06, review gap 3 of
// crowd-warning-1204). Written and locked (evals-locks/crowd-noframes-1207.sha256) BEFORE the fix. While counting, the
// camera stops delivering pictures in two ways; in both the page must show the "no picture from the camera" warning
// (role=alert) and a dash on the live tile — never keep the last number frozen, never a silent 0 — and record nothing
// for that time; when pictures come back the warning goes away by itself.
//   1. frozen: the device stops painting (tests/e2e/fake-cams.js freeze()): the track stays "live" but no new frame arrives
//   2. unplugged: the track ends (fake-cams unplug()), then the device is plugged back in (replug())
import { openSeeded, startFake, noErrors, assert, sleep } from "./zones-lib.mjs";

const ZONE = { id: "z1", name: "หน้าเวที", role: "area", cap: 9, area: 4, poly: [{ x: 0.0, y: 0.2 }, { x: 0.5, y: 0.2 }, { x: 0.5, y: 0.95 }, { x: 0.0, y: 0.95 }] };
const DET = () => { window.__LQ_FAKE_DET = key => key === "crowd" ? [{ x: 0.1, y: 0.5, w: 0.06, h: 0.3, score: 0.9 }, { x: 0.25, y: 0.5, w: 0.06, h: 0.3, score: 0.9 }] : []; };
const shown = `(() => { const e = document.getElementById("crFail"); return e && !e.hidden && e.getAttribute("role") === "alert" && e.textContent.length > 20; })()`;
const snap = page => page.evaluate(() => ({ now: document.querySelector("#tiles .tile .v").textContent.trim(), text: document.getElementById("crFail").textContent,
  hourly: __LQZ.day.hourly.occMs.reduce((s, v) => s + v, 0) }));

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  try {
    await check("frozen camera while counting: warning + dash within 8 s, nothing recorded, recovers when frames return", async () => {
      const page = await openSeeded(browser, base, fakeCams, "crowd.html", "lqcr", { zones: [ZONE], settings: { siteName: "Hall", sound: false } });
      await startFake(page, DET);
      await page.waitFor(`document.querySelector("#tiles .tile .v").textContent.trim() === "2"`, 8000);
      await page.evaluate(() => window.__LQ_FAKE.freeze("fake-cam-1", true));
      await page.waitFor(shown, 8000);
      const r1 = await snap(page); await sleep(1500); const r2 = await snap(page);
      assert(r1.now === "—", "live tile must show a dash, not the last number: " + JSON.stringify(r1));
      assert(r2.hourly === r1.hourly, "frames without a picture must not be recorded: " + JSON.stringify([r1, r2]));
      await page.evaluate(() => window.__LQ_FAKE.freeze("fake-cam-1", false));
      await page.waitFor(`document.getElementById("crFail").hidden`, 8000);
      noErrors(page);
      await page.close();
    });

    await check("camera unplugged while counting: warning + dash within 8 s; replugged: count resumes", async () => {
      const page = await openSeeded(browser, base, fakeCams, "crowd.html", "lqcr", { zones: [ZONE], settings: { siteName: "Hall", sound: false } });
      await startFake(page, DET);
      await page.waitFor(`document.querySelector("#tiles .tile .v").textContent.trim() === "2"`, 8000);
      await page.evaluate(() => window.__LQ_FAKE.unplug("fake-cam-1"));
      await page.waitFor(shown, 8000);
      const r1 = await snap(page);
      assert(r1.now === "—", "live tile must show a dash after the camera is gone: " + JSON.stringify(r1));
      await page.evaluate(() => window.__LQ_FAKE.replug("fake-cam-1"));
      await page.waitFor(`document.getElementById("crFail").hidden && document.querySelector("#tiles .tile .v").textContent.trim() === "2"`, 15000);
      await page.close();
    });
  } finally { await browser.close(); }
}
