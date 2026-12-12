// tests/e2e/exam-hall-blank-live.e2e.mjs — exam hall camera that stops sending pictures AFTER monitoring started (Fable's open
// question on integ-exam3, 2026-12-11) and the dashboard's warning when the accommodation profiles cannot be sent. Written and
// locked BEFORE the product change (~/LENSIQ-field/evals/gate-hall-h/relock-1211g/).
//   L1 the hall node is monitoring 4 seats; its camera freezes (no new frame): within 10 s the hall status line says the camera
//      sends no picture, the node raises NO seat signal from the frozen picture while it lasts, and the invigilator's dashboard
//      gets a setup row for that node whose reason says the camera sends no picture (page language, Thai here)
//   L2 when frames come back the hall status line says the camera is back and seat monitoring goes on
//   L3 a room with more accommodation profiles than one message can carry: the dashboard says plainly that the profiles were not
//      sent to the room's devices (no silent failure)
//   L4 (relock-1214a, exam hall F4 standing signal, 2026-12-13) with live frames, the person at seat 2 stands up (box clearly taller
//      than while seated) and stays up: the hall sends ONE "stand" Watch event for seat 2 (no extra / aisle / empty from it) and
//      the dashboard shows it with a reason in the page language (Thai here) that says the person stood up at the seat
// Fake camera (tests/e2e/fake-cams.js) and scripted detections (?fakedet); no photo of a person.
import { assert } from "./cdp.mjs";
import { exceptions, sleep } from "./exam-kit.mjs";

const ROOM = "BLANK1";
const INIT = `window.__LQ_FAKE_CAMS = {n: 1, mode: "ok"}; window.__dets = [];
  try { localStorage.setItem("lq-lang", "th"); localStorage.removeItem("lq-exam-seats"); localStorage.removeItem("lq-exam-hall"); } catch (e) {}
  window.__LQ_FAKE_DET = key => key === "exam-hall" ? window.__dets : null;`;
const P = (i, dx = 0) => ({ x: 0.04 + 0.23 * i + 0.06 + dx, y: 0.42, w: 0.1, h: 0.4, score: 0.9 });
const FOUR = [0, 1, 2, 3].map(i => P(i));

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  let hall = null, db = null;
  try {
    await check("L1 the camera freezes during monitoring: hall says so, no seat signal from the frozen picture, the dashboard gets a setup row", async () => {
      hall = await browser.newPage(null, { initScripts: [fakeCams, INIT] });
      await hall.goto(`${base}/exam-hall.html?cpu&fakedet`);
      await hall.waitFor("window.__LQ_EXAM_HALL && window.LQI18N", 8000);
      db = await browser.newPage(null, { initScripts: ["try { localStorage.setItem('lq-lang', 'th'); } catch (e) {}"] });
      await db.goto(`${base}/exam-dashboard.html?room=${ROOM}`);
      await db.waitFor("window.__LQ_EXAM_DB && __LQ_EXAM_DB.board", 8000);
      // RE-LOCK relock-1211h: the hall page is brought to the front, as on a real hall device. Opening the dashboard page made the
      // hall page "hidden" in this harness, and a hidden page's camera is paused on purpose (no blank-picture warning then).
      await hall.send("Page.bringToFront");
      await hall.evaluate(r => { document.querySelector("#room").value = r; document.querySelector("#nodeName").value = "front"; document.querySelector("#setupForm").requestSubmit(); }, ROOM);
      await hall.waitFor("document.querySelector('#engine').classList.contains('ok') && document.querySelector('video').videoWidth > 0", 10000);
      await hall.evaluate(() => { document.querySelector("#gRows").value = "1"; document.querySelector("#gCols").value = "4"; document.querySelector("#gFirst").value = "1"; document.querySelector("#makeGrid").click(); });
      await hall.evaluate(d => { window.__dets = d; }, FOUR);
      await hall.evaluate(() => document.querySelector("#runBtn").click());
      await hall.waitFor("__LQ_EXAM_HALL.monitoring && Object.values(__LQ_EXAM_HALL.mon.state().seats).filter(s => s.occupied).length === 4", 5000);
      const sentBefore = await hall.evaluate(() => __LQ_EXAM_HALL.sent.length);
      // freeze the camera; the scripted detector would now "see" seat 2 empty, which must not become a signal
      await hall.evaluate(() => { window.__LQ_FAKE.freeze("fake-cam-1", true); });
      await hall.evaluate(d => { window.__dets = d.filter((_, i) => i !== 1); }, FOUR);
      await hall.waitFor(`(e => e.classList.contains("warn") && /ภาพ/.test(e.textContent))(document.querySelector("#engine"))`, 10000);
      await db.waitFor("__LQ_EXAM_DB.board.log.some(e => e.sig === 'setup' && e.what === 'noframes')", 8000);
      const row = await db.evaluate(() => { __LQ_EXAM_DB.render(); const e = __LQ_EXAM_DB.board.log.find(x => x.sig === "setup" && x.what === "noframes"); return window.LQExamUI.reason(e); });
      assert(/ไม่ส่งภาพ|ไม่มีภาพ/.test(row), "dashboard reason says the camera sends no picture: " + row);
      await sleep(4000);
      const seatSigs = await hall.evaluate(n => __LQ_EXAM_HALL.sent.slice(n).filter(m => m.seat).map(m => m.sig + ":" + m.seat), sentBefore);
      assert(!seatSigs.length, "seat signals from a frozen picture: " + JSON.stringify(seatSigs));
      assert(!exceptions(hall).length && !exceptions(db).length, "exceptions");
    });

    await check("L2 frames come back: the hall says the camera is back and monitoring goes on", async () => {
      assert(hall, "no hall page (L1 failed)");
      await hall.evaluate(d => { window.__dets = d; }, FOUR);
      await hall.evaluate(() => { window.__LQ_FAKE.freeze("fake-cam-1", false); });
      await hall.waitFor(`(e => e.classList.contains("ok") && !/ไม่ส่งภาพ/.test(e.textContent))(document.querySelector("#engine"))`, 10000);
      assert(await hall.evaluate(() => __LQ_EXAM_HALL.monitoring), "still monitoring");
    });

    await check("L3 too many accommodation profiles for one message: the dashboard says they were not sent", async () => {
      assert(db, "no dashboard (L1 failed)");
      await db.evaluate(() => { for (let i = 1; i <= 250; i++) __LQ_EXAM_DB.board.setProfile("x" + i, { breaks: true }); });
      await db.evaluate(() => { document.querySelector("#accSeat").value = "7"; document.querySelector("#accBreaks").checked = true; document.querySelector("#accForm").requestSubmit(); });
      await sleep(400);
      const msg = await db.evaluate(() => [...document.querySelectorAll("#accMsg, #engine")].map(e => e.className + " " + e.textContent.trim()).join(" | "));
      assert(/warn|err/.test(msg) && /ส่ง/.test(msg) && /ไม่ได้|ไม่สำเร็จ/.test(msg), "a plain warning that the profiles were not sent: " + msg);
      assert(!exceptions(db).length, "exceptions");
    });

    await check("L4 a person stands up at seat 2: one stand Watch event, shown on the dashboard in the page language", async () => {
      assert(hall && db, "no pages (L1 failed)");
      await hall.send("Page.bringToFront");
      await hall.evaluate(d => { window.__dets = d; }, FOUR);
      await sleep(3000); // seated frames after the camera came back
      const n0 = await hall.evaluate(() => __LQ_EXAM_HALL.sent.length);
      const UP = (i => ({ x: 0.04 + 0.23 * i + 0.06, y: 0.12, w: 0.1, h: 0.72, score: 0.9 }))(1); // seat 2, 1.8 x the seated height
      await hall.evaluate(d => { window.__dets = d; }, [FOUR[0], UP, FOUR[2], FOUR[3]]);
      await hall.waitFor(`__LQ_EXAM_HALL.sent.slice(${n0}).some(m => m.sig === "stand")`, 20000);
      await sleep(1500);
      const sent = await hall.evaluate(n => __LQ_EXAM_HALL.sent.slice(n).filter(m => m.seat).map(m => m.sig + ":" + m.seat + ":" + m.lvl), n0);
      assert(sent.filter(x => x.startsWith("stand:")).length === 1 && sent.includes("stand:2:watch"), "one stand Watch at seat 2: " + JSON.stringify(sent));
      assert(!sent.some(x => /^(extra|aisle|empty|lean):/.test(x)), "no other seat signal from standing: " + JSON.stringify(sent));
      await db.waitFor("__LQ_EXAM_DB.board.log.some(e => e.sig === 'stand' && e.seat === '2')", 8000);
      const row = await db.evaluate(() => { __LQ_EXAM_DB.render(); const e = __LQ_EXAM_DB.board.log.find(x => x.sig === "stand"); return window.LQExamUI.reason(e); });
      assert(/ยืน/.test(row) && /ที่นั่ง/.test(row), "dashboard reason says the person stood up at the seat: " + row);
      assert(!exceptions(hall).length && !exceptions(db).length, "exceptions");
    });
  } finally {
    for (const p of [hall, db]) if (p) await p.close().catch(() => {});
    await browser.close();
  }
}
