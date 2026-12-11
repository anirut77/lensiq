// tests/e2e/exam-hall-webkit.e2e.mjs — exam hall acceptance sheet P3: the main flow in WebKit (the iOS Safari engine) at iPhone
// width (390 px, touch, mobile user agent), slot next-1211-b (2026-12-11). Written and locked BEFORE any product change
// (~/LENSIQ-field/evals/gate-hall-h/relock-1211e/). The name contains "webkit", so it runs on the macOS shard (tools/e2e-shards.mjs
// isMacFile) like phone-webkit-a/b and exam-pages-webkit. It was NOT run on the author's machine (no Playwright WebKit there):
// CI's macOS shard is its first run.
// Pass rule per flow (tests/e2e/phone-kit.mjs): loads, the main action works, no page error, no crash, no reload, no horizontal
// overflow at 390 px, the fake camera was opened. Buttons are real touch taps on visible controls; the seat outline is drawn
// with pointer events on the picture (as tests/e2e/exam-hall.e2e.mjs does).
//   exam-hall  setup (room, node name) -> tap "open camera" -> camera on -> one seat drawn + a 1 x 4 grid (tap) -> tap "start
//              monitoring" with four scripted people -> an extra person at seat 3 and a phone at seat 4 are sent -> tap walk mode
//              on and off -> tap stop
// Fake camera (tests/e2e/fake-cams.js) and scripted detections (?fakedet); no photo of a person.
import { assert } from "./cdp.mjs";
import { flow, launchWebKit, setVal, waitFor } from "./phone-kit.mjs";

const ONE_CAM = `window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" };`;
const HALL = `window.__dets = []; window.__LQ_FAKE_DET = key => key === "exam-hall" ? window.__dets : null;
  try { localStorage.removeItem("lq-exam-seats"); localStorage.removeItem("lq-exam-hall"); } catch (e) {}`;
// grid {x:.04, y:.3, w:.92, h:.66}, 1 row × 4 seats (same geometry as exam-hall.e2e.mjs)
const P = (i, dx = 0) => ({ x: 0.04 + 0.23 * i + 0.06 + dx, y: 0.42, w: 0.1, h: 0.4, score: 0.9 });
const FOUR = [0, 1, 2, 3].map(i => P(i));

export default async function ({ base, check, fakeCams }) {
  const browser = await launchWebKit();
  try {
    await flow(check, browser, "exam-hall: setup -> camera -> seats -> monitoring -> extra person + phone sent -> walk mode -> stop",
      `${base}/exam-hall.html?cpu&fakedet`, { cams: fakeCams, init: [ONE_CAM, HALL] }, async ({ page }) => {
        await waitFor(page, () => !!(window.__LQ_EXAM_HALL && window.LQI18N), null, 10000);
        await setVal(page, "#room", "HWK1"); await setVal(page, "#nodeName", "front");
        await page.locator("#startCam").tap();
        await waitFor(page, () => document.querySelector("#engine").classList.contains("ok") && document.querySelector("video").videoWidth > 0, null, 15000);
        // one seat outline: three points on the picture, then close it
        await setVal(page, "#seatId", "A1");
        await page.locator("#drawBtn").tap();
        await page.evaluate(() => {
          const c = document.querySelector("#overlay"), r = c.getBoundingClientRect();
          for (const [fx, fy] of [[0.1, 0.1], [0.3, 0.1], [0.2, 0.25]]) c.dispatchEvent(new PointerEvent("pointerdown", { clientX: r.left + fx * r.width, clientY: r.top + fy * r.height, bubbles: true, pointerType: "touch" }));
        });
        await page.locator("#closePoly").tap();
        const s1 = await page.evaluate(() => window.__LQ_EXAM_HALL.seats.map(s => s.id + ":" + s.poly.length));
        assert(s1.join() === "A1:3", "drawn seat " + JSON.stringify(s1));
        // then a grid of four instead
        await page.locator("#seatList [data-del='0']").tap();
        await setVal(page, "#gRows", "1"); await setVal(page, "#gCols", "4"); await setVal(page, "#gFirst", "1");
        await page.locator("#makeGrid").tap();
        await waitFor(page, () => window.__LQ_EXAM_HALL.seats.map(s => s.id).join() === "1,2,3,4", null, 4000);
        await page.evaluate(d => { window.__dets = d; }, FOUR);
        await page.locator("#runBtn").tap();
        await waitFor(page, () => window.__LQ_EXAM_HALL.monitoring && Object.values(window.__LQ_EXAM_HALL.mon.state().seats).filter(s => s.occupied).length === 4, null, 8000);
        await page.evaluate(([d, x]) => { window.__dets = d.concat([x]); }, [FOUR, P(2, 0.05)]);
        await waitFor(page, () => window.__LQ_EXAM_HALL.sent.some(m => m.sig === "extra" && m.seat === "3"), null, 12000);
        await page.evaluate(d => { window.__dets = d.concat([{ cls: "phone", x: 0.8, y: 0.6, w: 0.04, h: 0.06, score: 0.9 }]); }, FOUR);
        await waitFor(page, () => window.__LQ_EXAM_HALL.sent.some(m => m.sig === "phone" && m.seat === "4"), null, 6000);
        await page.evaluate(d => { window.__dets = d; }, FOUR);
        const sent = await page.evaluate(() => window.__LQ_EXAM_HALL.sent.map(m => JSON.stringify(m)).join("\n"));
        assert(!/data:|blob:|base64/.test(sent), "messages carry no image");
        await page.locator("#walkBtn").tap();
        await waitFor(page, () => window.__LQ_EXAM_HALL.walk && document.querySelector("#walkBtn").getAttribute("aria-pressed") === "true", null, 3000);
        await page.locator("#walkBtn").tap();
        await waitFor(page, () => !window.__LQ_EXAM_HALL.walk, null, 3000);
        await page.locator("#runBtn").tap();
        await waitFor(page, () => !window.__LQ_EXAM_HALL.monitoring, null, 3000);
      });
  } finally { await browser.close(); }
}
