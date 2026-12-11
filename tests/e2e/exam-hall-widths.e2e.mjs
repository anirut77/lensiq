// tests/e2e/exam-hall-widths.e2e.mjs — exam hall acceptance sheet P4: the main flow (not only the landing) in Chrome at 360 px and
// at 430 px, slot next-1211-b (2026-12-11). Written and locked BEFORE any product change (~/LENSIQ-field/evals/gate-hall-h/relock-1211d/).
// tests/e2e/exam-widths.e2e.mjs does this for exam-lab, exam and the dashboard; exam-hall.html had none. The page is opened AT that
// width (mobile, touch) and the whole flow runs there; at every step the camera-mobile audit holds: no horizontal scroll, touch
// targets >= 44 px, text >= 12 px.
//   exam-hall  setup (room, node name) -> camera on -> one seat drawn with three taps on the picture + a 1 x 4 grid -> monitoring
//              with four scripted people -> an extra person at seat 3 and a phone at seat 4 are sent -> walk mode on and off ->
//              monitoring stopped
// Fake camera (tests/e2e/fake-cams.js) and scripted detections (?fakedet); no photo of a person.
import { assert } from "./cdp.mjs";
import { audit } from "./camera-mobile.e2e.mjs";
import { exceptions, sleep } from "./exam-kit.mjs";

const INIT = `window.__LQ_FAKE_CAMS = {n: 1, mode: "ok"}; window.__dets = [];
  try { localStorage.setItem("lq-lang", "th"); localStorage.removeItem("lq-exam-seats"); localStorage.removeItem("lq-exam-hall"); } catch (e) {}
  window.__LQ_FAKE_DET = key => key === "exam-hall" ? window.__dets : null;`;
// grid {x:.04, y:.3, w:.92, h:.66}, 1 row × 4 seats (same geometry as exam-hall.e2e.mjs)
const P = (i, dx = 0) => ({ x: 0.04 + 0.23 * i + 0.06 + dx, y: 0.42, w: 0.1, h: 0.4, score: 0.9 });
const FOUR = [0, 1, 2, 3].map(i => P(i));

async function at(page, w, label) {
  await sleep(350);
  const r = await page.evaluate(audit);
  assert(r.sw <= r.cw, `${label} @${w}: horizontal overflow ${r.sw} > ${r.cw}`);
  assert(!r.bad.length, `${label} @${w}: small touch targets (${r.bad.length}): ${r.bad.slice(0, 8).join(" | ")}`);
  assert(!r.tiny.length, `${label} @${w}: text < 12 px: ${r.tiny.slice(0, 8).join(" | ")}`);
}

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  try {
    for (const w of [360, 430]) {
      await check(`exam-hall main flow at ${w} px: setup -> camera -> seats -> monitoring -> extra person + phone sent -> walk mode -> stop`, async () => {
        const page = await browser.newPage(null, { initScripts: [fakeCams, INIT] });
        try {
          await page.send("Emulation.setDeviceMetricsOverride", { width: w, height: 800, deviceScaleFactor: 2, mobile: true });
          await page.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
          await page.goto(`${base}/exam-hall.html?cpu&fakedet`);
          await page.waitFor("window.__LQ_EXAM_HALL && window.LQI18N", 8000);
          await at(page, w, "setup");
          await page.evaluate(() => { document.querySelector("#room").value = "HWIDTH"; document.querySelector("#nodeName").value = "หน้าห้อง"; document.querySelector("#setupForm").requestSubmit(); });
          await page.waitFor("document.querySelector('#engine').classList.contains('ok') && document.querySelector('video').videoWidth > 0", 10000);
          await at(page, w, "camera on");
          // one seat with three taps on the picture
          await page.evaluate(() => {
            document.querySelector("#seatId").value = "A1"; document.querySelector("#drawBtn").click();
            const c = document.querySelector("#overlay"), r = c.getBoundingClientRect();
            for (const [fx, fy] of [[0.1, 0.1], [0.3, 0.1], [0.2, 0.25]]) c.dispatchEvent(new PointerEvent("pointerdown", { clientX: r.left + fx * r.width, clientY: r.top + fy * r.height, bubbles: true, pointerType: "touch" }));
            document.querySelector("#closePoly").click();
          });
          const s1 = await page.evaluate(() => __LQ_EXAM_HALL.seats);
          assert(s1.length === 1 && s1[0].id === "A1" && s1[0].poly.length === 3, `@${w} drawn seat ` + JSON.stringify(s1));
          await at(page, w, "seat drawn");
          await page.evaluate(() => { document.querySelector("#seatList [data-del='0']").click();
            document.querySelector("#gRows").value = "1"; document.querySelector("#gCols").value = "4"; document.querySelector("#gFirst").value = "1"; document.querySelector("#makeGrid").click(); });
          assert((await page.evaluate(() => __LQ_EXAM_HALL.seats.map(s => s.id).join())) === "1,2,3,4", `@${w} grid seats`);
          await at(page, w, "grid");
          await page.evaluate(d => { window.__dets = d; }, FOUR);
          await page.evaluate(() => document.querySelector("#runBtn").click());
          await page.waitFor("__LQ_EXAM_HALL.monitoring && Object.values(__LQ_EXAM_HALL.mon.state().seats).filter(s => s.occupied).length === 4", 5000);
          await at(page, w, "monitoring");
          await page.evaluate((d, x) => { window.__dets = d.concat([x]); }, FOUR, P(2, 0.05));
          await page.waitFor("__LQ_EXAM_HALL.sent.some(m => m.sig === 'extra' && m.seat === '3')", 9000);
          await page.evaluate(d => { window.__dets = d.concat([{ cls: "phone", x: 0.8, y: 0.6, w: 0.04, h: 0.06, score: 0.9 }]); }, FOUR);
          await page.waitFor("__LQ_EXAM_HALL.sent.some(m => m.sig === 'phone' && m.seat === '4')", 4000);
          await page.evaluate(d => { window.__dets = d; }, FOUR);
          assert(await page.evaluate(() => document.querySelectorAll("#recent li:not(.empty)").length >= 2), `@${w} the node's own recent-events list shows the signals`);
          await at(page, w, "signals sent");
          await page.evaluate(() => document.querySelector("#walkBtn").click());
          assert(await page.evaluate(() => __LQ_EXAM_HALL.walk && document.querySelector("#walkBtn").getAttribute("aria-pressed") === "true"), `@${w} walk mode on`);
          await at(page, w, "walk mode");
          await page.evaluate(() => document.querySelector("#walkBtn").click());
          await page.evaluate(() => document.querySelector("#runBtn").click());
          assert(await page.evaluate(() => !__LQ_EXAM_HALL.monitoring), `@${w} monitoring stopped`);
          await at(page, w, "stopped");
          assert(!exceptions(page).length, "exceptions: " + JSON.stringify(exceptions(page).slice(0, 2)));
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
