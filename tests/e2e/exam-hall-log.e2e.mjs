// tests/e2e/exam-hall-log.e2e.mjs — exam hall acceptance sheet X "Session log CSV and print, per item" (8 points), slot next-1211-a
// (2026-12-11). Written and locked BEFORE any product change (~/LENSIQ-field/evals/gate-hall-h/, evals-locks/gate-hall-h.sha256).
// The hall camera node (exam-hall.html, fake camera + ?fakedet scripted people) and the invigilator's dashboard
// (exam-dashboard.html) in one browser, as in tests/e2e/exam-hall.e2e.mjs:
//   X1  CSV: the session log of a hall room downloads as CSV (BOM, CRLF), header in the page language, one row per hall signal
//       with time, room, seat, reason, level, who checked and the outcome the invigilator chose; rows in time order; no image
//       data; in English the header and the reasons are English (no Thai), in Thai they are Thai
//   X2  print: the printed committee report lists the same hall signals (seat, reason, who, outcome) with the "not evidence of
//       cheating" note and a signature line, window.print() is called once, no image in the report; in English no Thai
//   X0  the session log (every hall signal and the invigilator's decisions) is still there after the dashboard is reloaded while
//       the hall node keeps sending (a log that is lost on a reload is no session log)
//   X3  the node's own event file (exam-hall "export events"): JSON {format: "lensiq-exam", v: 1, msgs}, no image data, imports
//       into an empty dashboard for the same room and the hall signals appear in that dashboard's CSV
import { assert, privacyScan } from "./cdp.mjs";
import { exceptions } from "./exam-kit.mjs";

const ROOM = "HALLLOG";
const INIT = `window.__LQ_FAKE_CAMS = {n: 1, mode: "ok"}; window.__dets = []; try { localStorage.setItem("lq-lang", "th"); } catch (e) {}
  window.__LQ_FAKE_DET = key => key === "exam-hall" ? window.__dets : key === "exam-hall-faces" ? window.__faces : null;`;
// grid {x:.04, y:.3, w:.92, h:.66}, 1 row × 4 seats -> seat i spans x .04+.23i .. .27+.23i (same geometry as exam-hall.e2e.mjs)
const P = (i, dx = 0) => ({ x: 0.04 + 0.23 * i + 0.06 + dx, y: 0.42, w: 0.1, h: 0.4, score: 0.9 });
const FOUR = [0, 1, 2, 3].map(i => P(i));
const THAI = /[฀-๿]/;
// downloads are captured in the page: the blob is read at click time (exportFile revokes its URL after 500 ms)
const CAPTURE = `window.__dl = []; window.__printed = 0; window.print = () => { window.__printed++; };
  HTMLAnchorElement.prototype.click = function () { const name = this.download, href = this.href;
    window.__dl.push({ name, pending: true }); const k = window.__dl.length - 1;
    fetch(href).then(r => r.arrayBuffer()).then(b => { const u = new Uint8Array(b);
      window.__dl[k] = { name, bom: u[0] === 0xef && u[1] === 0xbb && u[2] === 0xbf, text: new TextDecoder().decode(u) }; }); };`;
const csvRows = text => text.replace(/^﻿/, "").split("\r\n").filter(Boolean);

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  let hall = null, db = null;
  try {
    await check("X setup: hall node signals (extra person, phone) reach the dashboard and the invigilator decides them", async () => {
      hall = await browser.newPage(null, { initScripts: [fakeCams, INIT] });
      await hall.goto(`${base}/exam-hall.html?cpu&fakedet`);
      await hall.waitFor("window.__LQ_EXAM_HALL && window.LQI18N", 8000);
      await hall.evaluate(() => { localStorage.removeItem("lq-exam-seats"); localStorage.removeItem("lq-exam-hall"); });
      db = await browser.newPage(null, { initScripts: ["try { localStorage.setItem('lq-lang', 'th'); } catch (e) {}"] });
      await db.goto(`${base}/exam-dashboard.html?room=${ROOM}`);
      await db.waitFor("window.__LQ_EXAM_DB && __LQ_EXAM_DB.board", 8000);
      await hall.evaluate(r => { document.querySelector("#room").value = r; document.querySelector("#nodeName").value = "front"; document.querySelector("#setupForm").requestSubmit(); }, ROOM);
      await hall.waitFor("document.querySelector('#engine').classList.contains('ok')", 10000);
      await hall.evaluate(() => { document.querySelector("#gRows").value = "1"; document.querySelector("#gCols").value = "4"; document.querySelector("#gFirst").value = "1"; document.querySelector("#makeGrid").click(); });
      assert((await hall.evaluate(() => __LQ_EXAM_HALL.seats.map(s => s.id).join())) === "1,2,3,4", "grid of 4 seats");
      await hall.evaluate(d => { window.__dets = d; }, FOUR);
      await hall.evaluate(() => document.querySelector("#runBtn").click());
      await hall.waitFor("__LQ_EXAM_HALL.monitoring && Object.values(__LQ_EXAM_HALL.mon.state().seats).filter(s => s.occupied).length === 4", 5000);
      // an extra person at seat 3 (> 5 s) -> Watch; a phone over seat 4 -> Check
      await hall.evaluate((d, x) => { window.__dets = d.concat([x]); }, FOUR, P(2, 0.05));
      await hall.waitFor("__LQ_EXAM_HALL.sent.some(m => m.sig === 'extra' && m.seat === '3')", 9000);
      await hall.evaluate(d => { window.__dets = d.concat([{ cls: "phone", x: 0.8, y: 0.6, w: 0.04, h: 0.06, score: 0.9 }]); }, FOUR);
      await hall.waitFor("__LQ_EXAM_HALL.sent.some(m => m.sig === 'phone' && m.seat === '4')", 4000);
      await hall.evaluate(d => { window.__dets = d; }, FOUR);
      await db.waitFor("(q => q.some(a => a.sig === 'phone' && a.seat === '4') && q.some(a => a.sig === 'extra' && a.seat === '3'))(__LQ_EXAM_DB.board.queue(Date.now()))", 6000);
      // the invigilator (Latin name, so the English check below can ask for no Thai at all) decides both
      await db.evaluate(() => { document.querySelector("#who").value = "T. Somsri"; });
      for (const [sig, act] of [["phone", "going"], ["extra", "noissue"]]) {
        await db.evaluate((s, a) => { const id = __LQ_EXAM_DB.board.alerts.find(x => x.sig === s).id;
          document.querySelector(`#queue .alert[data-id='${id}'] [data-act=${a}]`).click(); }, sig, act);
      }
      const st = await db.evaluate(() => Object.fromEntries(__LQ_EXAM_DB.board.alerts.filter(a => a.sig === "phone" || a.sig === "extra").map(a => [a.sig, a.status])));
      assert(st.phone === "going" && st.extra === "closed", "decisions recorded: " + JSON.stringify(st));
    });

    await check("X0 the session log survives a reload of the dashboard while the hall node is live: every signal and every decision kept", async () => {
      assert(db, "no dashboard (setup failed)");
      const before = await db.evaluate(() => ({ n: __LQ_EXAM_DB.board.rows().length, st: __LQ_EXAM_DB.board.alerts.map(a => a.sig + ":" + a.seat + ":" + a.status).sort() }));
      await db.reload();
      await db.waitFor("window.__LQ_EXAM_DB && __LQ_EXAM_DB.board && __LQ_EXAM_DB.room === 'HALLLOG'", 8000);
      const after = await db.evaluate(() => ({ n: __LQ_EXAM_DB.board.rows().length, st: __LQ_EXAM_DB.board.alerts.map(a => a.sig + ":" + a.seat + ":" + a.status).sort() }));
      assert(after.n >= before.n && before.st.every(x => after.st.includes(x)), "after the reload " + JSON.stringify(after) + ", before " + JSON.stringify(before));
    });

    for (const lang of ["th", "en"]) {
      await check(`X1 CSV [${lang}]: hall session log, header in the page language, one row per hall signal with seat, reason, who and outcome, time order`, async () => {
        assert(db, "no dashboard (setup failed)");
        // the language switch in the page (the page's own control does the same); the dictionaries load on demand
        if (lang !== "th") { await db.evaluate(l => window.LQI18N.setLang(l), lang); await db.waitFor(`window.LQI18N.lang === "${lang}" && document.documentElement.lang === "${lang}" && window.LQExamUI.sig("phone") && !/[\u0e00-\u0e7f]/.test(window.LQExamUI.sig("phone"))`, 8000); }
        await db.evaluate(CAPTURE);
        await db.evaluate(() => document.querySelector("#csvBtn").click());
        await db.waitFor("window.__dl.length === 1 && !window.__dl[0].pending", 4000);
        const f = await db.evaluate(() => window.__dl[0]);
        assert(/\.csv$/.test(f.name) && f.name.includes("HALLLOG"), "file name " + f.name);
        assert(f.bom && f.text.includes("\r\n"), "UTF-8 BOM and CRLF (opens in Excel)");
        assert(!/data:|blob:|base64/.test(f.text), "no image data in the CSV");
        const rows = csvRows(f.text), head = rows[0];
        if (lang === "th") assert(/^เวลา,ห้อง,ที่นั่ง,เหตุผล/.test(head), "Thai header: " + head);
        else assert(!THAI.test(f.text) && /^Time,/i.test(head) && /Seat/i.test(head) && /Reason/i.test(head), "English header and no Thai: " + head + " | " + (f.text.match(/.{0,30}[฀-๿]+.{0,30}/) || [""])[0]);
        const labels = await db.evaluate(() => ({ phone: window.LQExamUI.sig("phone"), extra: window.LQExamUI.sig("extra") }));
        const row = (seat, sig) => rows.slice(1).find(r => r.split(",")[1] === "HALLLOG" && r.split(",")[2] === seat && r.includes(labels[sig]));
        const ph = row("4", "phone"), ex = row("3", "extra");
        assert(ph && ex, `a row for the phone at seat 4 and the extra person at seat 3 (labels ${JSON.stringify(labels)}): ` + rows.slice(1, 6).join(" / "));
        assert(ph.includes("T. Somsri") && ex.includes("T. Somsri"), "who checked is in both rows");
        const outs = await db.evaluate(() => { const b = __LQ_EXAM_DB.board; return b.alerts.filter(a => a.sig === "phone" || a.sig === "extra").map(a => a.status); });
        assert(outs.length === 2, "two decided alerts");
        assert(ph.split(",")[6] && ex.split(",")[6] && ph.split(",")[6] !== ex.split(",")[6], "outcome column differs for 'going' and 'no issue': " + ph.split(",")[6] + " / " + ex.split(",")[6]);
        const times = await db.evaluate(() => __LQ_EXAM_DB.board.rows().map(r => r.t));
        assert(times.length === rows.length - 1 && times.every((t, i) => !i || t >= times[i - 1]), "one CSV row per log row, in time order");
      });

      await check(`X2 print [${lang}]: the committee report lists the hall signals with who and outcome, the not-evidence note and a signature line`, async () => {
        assert(db, "no dashboard (setup failed)");
        await db.evaluate(CAPTURE);
        await db.evaluate(() => document.querySelector("#printBtn").click());
        const rep = await db.evaluate(() => { const r = document.querySelector("#report");
          return { printed: window.__printed, html: r.innerHTML, text: r.innerText, rows: [...r.querySelectorAll("tbody tr")].map(tr => [...tr.cells].map(c => c.textContent)) }; });
        assert(rep.printed === 1, "window.print() called once");
        assert(!/<img|data:|blob:/.test(rep.html), "no image in the report");
        const logRows = await db.evaluate(() => __LQ_EXAM_DB.board.rows().length);
        assert(rep.rows.length === logRows, `one report row per log row (${rep.rows.length} vs ${logRows})`);
        const r4 = rep.rows.find(c => c[1] === "4"), r3 = rep.rows.find(c => c[1] === "3" && c[4]);
        assert(r4 && r3 && r4[4].includes("T. Somsri") && r3[4].includes("T. Somsri") && r4[5] && r3[5], "seat 4 and seat 3 rows with who and outcome: " + JSON.stringify(rep.rows.slice(0, 4)));
        if (lang === "th") assert(/ไม่ใช่หลักฐานการทุจริต/.test(rep.text) && /ลงชื่อผู้คุมสอบ/.test(rep.text) && /HALLLOG/.test(rep.text), "Thai note, signature line and room");
        else assert(!THAI.test(rep.text) && /HALLLOG/.test(rep.text) && /evidence/i.test(rep.text) && /sign/i.test(rep.text), "English report, no Thai: " + (rep.text.match(/.{0,30}[฀-๿]+.{0,30}/) || [rep.text.slice(0, 120)])[0]);
      });
    }

    await check("X3 node event file: JSON without images, imports into an empty dashboard for the room, hall signals in its CSV", async () => {
      assert(hall && db, "no pages (setup failed)");
      await hall.evaluate(CAPTURE);
      await hall.evaluate(() => document.querySelector("#exportEv").click());
      await hall.waitFor("window.__dl.length === 1 && !window.__dl[0].pending", 4000);
      const f = await hall.evaluate(() => window.__dl[0]);
      const j = JSON.parse(f.text);
      assert(/\.json$/.test(f.name) && f.name.includes("HALLLOG"), "file name " + f.name);
      assert(j.format === "lensiq-exam" && j.v === 1 && Array.isArray(j.msgs), "format");
      assert(!/data:|blob:|base64/.test(f.text), "no image data in the event file");
      assert(j.msgs.some(m => m.sig === "phone" && m.seat === "4") && j.msgs.some(m => m.sig === "extra" && m.seat === "3"), "hall signals in the file");
      // an empty dashboard for the same room on another device: a separate browser context (own storage, no link to the live
      // node), the file imported there
      const db2 = await browser.newPage(null, { isolated: true, initScripts: ["try { localStorage.setItem('lq-lang', 'th'); } catch (e) {}"] });
      try {
        await db2.goto(`${base}/exam-dashboard.html?room=${ROOM}`);
        await db2.waitFor("window.__LQ_EXAM_DB && __LQ_EXAM_DB.board && __LQ_EXAM_DB.room === 'HALLLOG'", 8000);
        assert(await db2.evaluate(() => !__LQ_EXAM_DB.board.log.some(e => e.sig === "phone" || e.sig === "extra")), "board empty before the import");
        await db2.evaluate(text => {
          const dt = new DataTransfer(); dt.items.add(new File([text], "hall.json", { type: "application/json" }));
          const inp = document.querySelector("#importFile"); inp.files = dt.files; inp.dispatchEvent(new Event("change", { bubbles: true }));
        }, f.text);
        await db2.waitFor("__LQ_EXAM_DB.board.log.some(e => e.sig === 'phone' && e.seat === '4') && __LQ_EXAM_DB.board.log.some(e => e.sig === 'extra' && e.seat === '3')", 4000);
        await db2.evaluate(CAPTURE);
        await db2.evaluate(() => document.querySelector("#csvBtn").click());
        await db2.waitFor("window.__dl.length === 1 && !window.__dl[0].pending", 4000);
        const rows = csvRows(await db2.evaluate(() => window.__dl[0].text));
        assert(rows.slice(1).some(r => r.split(",")[2] === "4") && rows.slice(1).some(r => r.split(",")[2] === "3"), "imported hall signals in the CSV: " + rows.slice(0, 4).join(" / "));
        assert(!exceptions(db2).length, "exceptions: " + JSON.stringify(exceptions(db2).slice(0, 2)));
      } finally { await db2.close(); }
      await privacyScan(hall); await privacyScan(db);
      for (const p of [hall, db]) assert(!exceptions(p).length, "exceptions: " + JSON.stringify(exceptions(p).slice(0, 2)));
    });
  } finally {
    for (const p of [hall, db]) if (p) await p.close().catch(() => {});
    await browser.close();
  }
}
