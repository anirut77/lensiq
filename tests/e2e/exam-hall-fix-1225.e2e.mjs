// tests/e2e/exam-hall-fix-1225.e2e.mjs — two exam hall faults to fix before any mock exam (S71 plan, items 3 and 4; branch
// integ-exam-fix-1225). Locked BEFORE any product change (evals-locks/exam-hall-fix-1225.sha256). Real pages: the hall camera
// node (fake camera, scripted detections with ?fakedet, no photo of a person) and the invigilator's dashboard.
//   M1 a candidate leaves; an accommodation is edited and the dashboard is reloaded while the seat is empty; the candidate
//      returns: the dashboard gets one "empty" and one "back" whose time away covers the whole absence
//   M2 a 60 s room mute keeps its end time over an accommodation edit and a dashboard reload; an extra person inside it is quiet
//   F1 five failing detection turns in a row (a hiccup) are not reported
//   F2 detection keeps failing: within 12 s an error line says that detection stopped and to check the camera, and the seat
//      line no longer gives a count of occupied seats or people; no seat signal is sent
//   F3 the same in EN and ZH, no Thai left
//   F4 "camera is back" after a frozen picture does not cover it while detection still fails
//   F5 detection works again: the error goes by itself, monitoring goes on, the seat count is back
import { assert } from "./cdp.mjs";
import { exceptions, sleep } from "./exam-kit.mjs";

const ROOM = "FIX1225";
const INIT = `window.__LQ_FAKE_CAMS = {n: 1, mode: "ok"}; window.__dets = []; window.__failN = 0; window.__calls = 0;
  try { localStorage.setItem("lq-lang", "th"); localStorage.removeItem("lq-exam-seats"); localStorage.removeItem("lq-exam-hall"); localStorage.removeItem("lq-exam-board-${ROOM}"); } catch (e) {}
  window.__LQ_FAKE_DET = key => { if (key !== "exam-hall") return null; window.__calls++;
    if (window.__failN > 0) { window.__failN--; return "fail"; } return window.__dets; };`;
const P = (i, dx = 0) => ({ x: 0.04 + 0.23 * i + 0.06 + dx, y: 0.42, w: 0.1, h: 0.4, score: 0.9 });
const FOUR = [0, 1, 2, 3].map(i => P(i));
const ENG = "document.querySelector('#engine')";
const OCC4 = "Object.values(__LQ_EXAM_HALL.mon.state().seats).filter(s => s.occupied).length === 4";

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  const openDash = async () => {
    const db = await browser.newPage(null, { initScripts: ["try { localStorage.setItem('lq-lang', 'th'); } catch (e) {}"] });
    await db.goto(`${base}/exam-dashboard.html?room=${ROOM}`);
    await db.waitFor("window.__LQ_EXAM_DB && __LQ_EXAM_DB.board", 8000);
    return db;
  };
  let hall = null, db = null;
  const dets = d => hall.evaluate(v => { window.__dets = v; }, d);
  const profs = () => hall.evaluate(() => /** @type {any} */ (window).__profs);
  /** the dashboard sets an accommodation for a seat with its own form; the hall has received it */
  async function accommodate(seat) {
    const n = await profs();
    await db.evaluate(s => { document.querySelector("#accSeat").value = s; document.querySelector("#accRead").checked = true; document.querySelector("#accForm").requestSubmit(); }, seat);
    await hall.waitFor(`window.__profs > ${n}`, 5000);
  }
  /** the dashboard is reloaded and has sent its profiles to the hall again (it does so when it first hears the node) */
  async function reloadDash() {
    const n = await profs();
    await db.goto(`${base}/exam-dashboard.html?room=${ROOM}`);
    await db.waitFor("window.__LQ_EXAM_DB && __LQ_EXAM_DB.board && __LQ_EXAM_DB.board.nodes && Object.keys(__LQ_EXAM_DB.board.profiles).length > 0", 8000);
    await hall.send("Page.bringToFront");
    await hall.waitFor(`window.__profs >= ${n + 2}`, 15000); // once on joining, once on the node's heartbeat
  }
  try {
    hall = await browser.newPage(null, { initScripts: [fakeCams, INIT] });
    await hall.goto(`${base}/exam-hall.html?cpu&fakedet`);
    await hall.waitFor("window.__LQ_EXAM_HALL && window.LQI18N", 8000);
    db = await openDash();
    await hall.send("Page.bringToFront"); // a hidden page pauses its camera
    await hall.evaluate(r => {
      const w = /** @type {any} */ (window); w.__profs = 0;
      w.__bc = new BroadcastChannel("lq-exam:" + r); w.__bc.onmessage = e => { if (e.data && e.data.type === "prof") w.__profs++; };
      document.querySelector("#room").value = r; document.querySelector("#setupForm").requestSubmit();
    }, ROOM);
    await hall.waitFor(`${ENG}.classList.contains('ok') && document.querySelector('video').videoWidth > 0`, 10000);
    await hall.evaluate(() => {
      for (const [id, v] of [["#gRows", "1"], ["#gCols", "4"], ["#gFirst", "1"]]) /** @type {any} */ (document.querySelector(id)).value = v;
      /** @type {any} */ (document.querySelector("#makeGrid")).click();
    });
    await dets(FOUR);
    await hall.evaluate(() => document.querySelector("#runBtn").click());
    await hall.waitFor(`__LQ_EXAM_HALL.monitoring && ${OCC4}`, 6000);

    await check("M1 away during an accommodation edit and a dashboard reload: one empty, one back with the whole time away", async () => {
      await sleep(1500);
      const t0 = Date.now();
      await dets([FOUR[0], FOUR[2], FOUR[3]]);
      await hall.waitFor("__LQ_EXAM_HALL.sent.some(m => m.sig === 'empty' && m.seat === '2')", 30000);
      await accommodate("4");
      await sleep(1200);
      await reloadDash();
      await sleep(1200);
      const gone = Date.now() - t0;
      await dets(FOUR);
      await hall.waitFor("__LQ_EXAM_HALL.sent.some(m => m.sig === 'back' && m.seat === '2')", 8000);
      const sent = await hall.evaluate(() => /** @type {any} */ (window).__LQ_EXAM_HALL.sent.filter(m => m.seat).map(m => ({ sig: m.sig, seat: m.seat, dur: m.dur })));
      assert(sent.length === 2 && sent[0].sig === "empty" && sent[1].sig === "back", "one empty, one back: " + JSON.stringify(sent));
      assert(Math.abs(sent[1].dur - gone) < 4000, `time away ${sent[1].dur} ms, really ${gone} ms`);
      await db.waitFor("__LQ_EXAM_DB.board.log.concat(__LQ_EXAM_DB.board.alerts).some(e => e.sig === 'back' && e.seat === '2')", 8000);
    });

    await check("M2 a 60 s mute survives an accommodation edit and a dashboard reload", async () => {
      await hall.evaluate(() => document.querySelector("#muteBtn").click());
      const until = await hall.evaluate(() => /** @type {any} */ (window).__LQ_EXAM_HALL.mon.suppressedUntil());
      assert(until > Date.now() + 50000, "muted for a minute");
      const n0 = await hall.evaluate(() => /** @type {any} */ (window).__LQ_EXAM_HALL.sent.length);
      await accommodate("3");
      await reloadDash();
      assert(await hall.evaluate(() => /** @type {any} */ (window).__LQ_EXAM_HALL.mon.suppressedUntil()) === until, "the same end time");
      await dets([...FOUR, P(0, 0.03)]);
      await sleep(8000); // an extra person is signalled after 5 s when nothing is muted
      assert(Date.now() < until, "still inside the muted minute");
      const sent = await hall.evaluate(n => /** @type {any} */ (window).__LQ_EXAM_HALL.sent.slice(n).filter(m => m.seat).map(m => m.sig + ":" + m.seat), n0);
      assert(!sent.length, "signals inside the muted minute: " + JSON.stringify(sent));
      await dets(FOUR);
    });

    await check("F1 five failing turns in a row are not reported", async () => {
      await sleep(1500);
      const before = await hall.evaluate(() => { const e = document.querySelector("#engine"); return e.className + "|" + e.textContent; });
      const c = await hall.evaluate(() => { const w = /** @type {any} */ (window); w.__failN = 5; return w.__calls; });
      for (let i = 0; i < 40; i++) {
        const st = await hall.evaluate(() => { const e = document.querySelector("#engine"); return { eng: e.className + "|" + e.textContent, calls: /** @type {any} */ (window).__calls }; });
        assert(st.eng === before, "status changed: " + st.eng);
        if (st.calls >= c + 9) return;
        await sleep(150);
      }
      assert(false, "the detection loop stopped");
    });

    await check("F2 detection keeps failing: said as an error, no seat or people count, no seat signal", async () => {
      const n0 = await hall.evaluate(() => { const w = /** @type {any} */ (window); w.__failN = 1e9; return w.__LQ_EXAM_HALL.sent.length; });
      await hall.waitFor(`${ENG}.classList.contains('err') && /หยุด/.test(${ENG}.textContent) && /กล้อง/.test(${ENG}.textContent)`, 12000);
      const kv = await hall.evaluate(() => document.querySelector("#kv").textContent);
      assert(!/มีคนนั่ง|เห็นคน/.test(kv) && /หยุด/.test(kv), "seat line: " + kv);
      await sleep(1500);
      const sent = await hall.evaluate(n => /** @type {any} */ (window).__LQ_EXAM_HALL.sent.slice(n).filter(m => m.seat), n0);
      assert(!sent.length, "seat signals while failing: " + JSON.stringify(sent));
      assert(await hall.evaluate(() => /** @type {any} */ (window).__LQ_EXAM_HALL.monitoring), "monitoring stays on");
    });

    await check("F3 the same in EN and ZH", async () => {
      for (const [l, re] of [["en", "/detection (has )?stopped/i"], ["zh", "/停止/"]]) {
        await hall.evaluate(x => /** @type {any} */ (window).LQI18N.setLang(x), l);
        await hall.waitFor(`LQI18N.lang === "${l}" && ${ENG}.classList.contains('err') && ${re}.test(${ENG}.textContent) && ${re}.test(document.querySelector('#kv').textContent)`, 6000);
        assert(await hall.evaluate(() => !/[ก-๎]/.test(document.querySelector("#engine").textContent + document.querySelector("#kv").textContent)), "Thai left in " + l);
      }
      await hall.evaluate(() => /** @type {any} */ (window).LQI18N.setLang("th"));
      await hall.waitFor(`LQI18N.lang === "th" && /หยุด/.test(${ENG}.textContent)`, 6000);
    });

    await check("F4 the camera freezes and comes back while detection still fails: the error is shown again", async () => {
      await hall.evaluate(() => /** @type {any} */ (window).__LQ_FAKE.freeze("fake-cam-1", true));
      await hall.waitFor(`${ENG}.classList.contains('warn') && /ไม่ส่งภาพ/.test(${ENG}.textContent)`, 10000);
      await hall.evaluate(() => /** @type {any} */ (window).__LQ_FAKE.freeze("fake-cam-1", false));
      await hall.waitFor(`!/ไม่ส่งภาพ/.test(${ENG}.textContent)`, 10000);
      const cls = await hall.evaluate(() => { const e = document.querySelector("#engine"); return e.className + "|" + e.textContent; });
      assert(/\berr\b/.test(cls) && /หยุด/.test(cls), "after the picture is back: " + cls);
    });

    await check("F5 detection works again: the error goes by itself and monitoring goes on", async () => {
      await hall.evaluate(() => { /** @type {any} */ (window).__failN = 0; });
      await hall.waitFor(`${ENG}.classList.contains('ok') && !/หยุด/.test(${ENG}.textContent)`, 5000);
      await hall.waitFor(`/มีคนนั่ง 4/.test(document.querySelector('#kv').textContent) && __LQ_EXAM_HALL.monitoring && ${OCC4}`, 5000);
      assert(!exceptions(hall).length && !exceptions(db).length, "exceptions: " + JSON.stringify([...exceptions(hall), ...exceptions(db)].slice(0, 2)));
    });
  } finally {
    for (const p of [hall, db]) if (p) await p.close().catch(() => {});
    await browser.close();
  }
}
