// tests/e2e/exam-hall-visibility.e2e.mjs — the hall page hidden and shown again with a live camera raises no false "no picture"
// (Fable's code-reading risk on c5413616, slot exam-1212, 2026-12-12). Written and locked BEFORE any product change
// (~/LENSIQ-field/evals/gate-hall-h/relock-1212a/).
//   V1 monitoring with a live camera; the hall page is hidden for 6 s (another page brought to the front) and shown again: while
//      frames flow, the hall sends NO "setup / noframes" event and its status line never shows the no-picture warning
//   V2 after that, a real freeze is still caught (the no-picture warning comes within 10 s)
import { assert } from "./cdp.mjs";
import { exceptions, sleep } from "./exam-kit.mjs";

const INIT = `window.__LQ_FAKE_CAMS = {n: 1, mode: "ok"}; window.__dets = [];
  try { localStorage.setItem("lq-lang", "th"); localStorage.removeItem("lq-exam-seats"); localStorage.removeItem("lq-exam-hall"); } catch (e) {}
  window.__LQ_FAKE_DET = key => key === "exam-hall" ? window.__dets : null;
  document.addEventListener("DOMContentLoaded", () => { window.__eng = []; const e = document.querySelector("#engine");
    new MutationObserver(() => window.__eng.push(e.className + " | " + e.textContent.trim())).observe(e, { childList: true, characterData: true, subtree: true, attributes: true }); });`;
const P = i => ({ x: 0.04 + 0.23 * i + 0.06, y: 0.42, w: 0.1, h: 0.4, score: 0.9 });
const FOUR = [0, 1, 2, 3].map(P);
const NOPIC = /ไม่ส่งภาพ/;

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  let hall = null;
  try {
    await check("V1 hidden 6 s and shown again with a live camera: no noframes event, no no-picture warning", async () => {
      hall = await browser.newPage(null, { initScripts: [fakeCams, INIT] });
      await hall.goto(`${base}/exam-hall.html?cpu&fakedet`);
      await hall.waitFor("window.__LQ_EXAM_HALL && window.LQI18N", 8000);
      await hall.evaluate(() => { document.querySelector("#room").value = "VIS1"; document.querySelector("#nodeName").value = "front"; document.querySelector("#setupForm").requestSubmit(); });
      await hall.waitFor("document.querySelector('#engine').classList.contains('ok') && document.querySelector('video').videoWidth > 0", 10000);
      await hall.evaluate(() => { document.querySelector("#gRows").value = "1"; document.querySelector("#gCols").value = "4"; document.querySelector("#gFirst").value = "1"; document.querySelector("#makeGrid").click(); });
      await hall.evaluate(d => { window.__dets = d; }, FOUR);
      await hall.evaluate(() => document.querySelector("#runBtn").click());
      await hall.waitFor("__LQ_EXAM_HALL.monitoring", 5000);
      await sleep(1500);
      const other = await browser.newPage(`${base}/exam.html`); // brought to the front: the hall page is hidden
      await sleep(400);
      assert(await hall.evaluate(() => document.hidden), "the hall page is hidden");
      await sleep(6000);
      await hall.send("Page.bringToFront");
      await hall.waitFor("!document.hidden", 3000);
      await sleep(3500);
      const r = await hall.evaluate(() => ({ ev: __LQ_EXAM_HALL.sent.filter(m => m.sig === "setup" && m.what === "noframes").length, eng: (window.__eng || []).filter(x => /ไม่ส่งภาพ/.test(x)) }));
      assert(r.ev === 0, "a noframes event after the page was shown again: " + r.ev);
      assert(!r.eng.length, "the no-picture warning was shown: " + JSON.stringify(r.eng.slice(0, 2)));
      await other.close();
    });

    await check("V2 a real freeze afterwards is still caught", async () => {
      assert(hall, "no hall page (V1 failed)");
      await hall.send("Page.bringToFront");
      await hall.evaluate(() => window.__LQ_FAKE.freeze("fake-cam-1", true));
      await hall.waitFor(`(e => e.classList.contains("warn") && ${NOPIC}.test(e.textContent))(document.querySelector("#engine"))`, 10000);
      assert(!exceptions(hall).length, "exceptions");
    });
  } finally {
    if (hall) await hall.close().catch(() => {});
    await browser.close();
  }
}
