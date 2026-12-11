// tests/e2e/exam-hall-states.e2e.mjs — exam hall acceptance sheet E (error and empty states, 7 points: camera refused, no frames,
// crash guard, bad placement), slot next-1211-b (2026-12-11). Bad placement is covered by tests/e2e/exam-hall-placement.e2e.mjs;
// this file adds the other three for exam-hall.html. Written and locked BEFORE any product change
// (~/LENSIQ-field/evals/gate-hall-h/relock-1211c/). Each state in Thai, English and Chinese on a fresh page (lq-lang): "plain
// message" = a non-empty text in that language (no Thai letter in English / Chinese), nothing left busy (no [aria-busy=true]).
//   E1 camera refused (getUserMedia -> NotAllowedError): the status line says so as an error and names the camera; "start
//      monitoring" does not start
//   E2 camera that opens but never sends a frame: within 12 s the status line says so (warning or error, not the loading line,
//      not an empty "ok"); "start monitoring" with seats does not start watching a camera that shows nothing (empty-seat
//      signals from a blank picture would be false) and the status line still says why
//   E3 crash guard loaded on exam-hall.html (window.LQCrashGuard); after a crash restart the restart note is in the page language
// Fake camera (tests/e2e/fake-cams.js) and scripted detections (?fakedet); no photo of a person.
import { assert } from "./cdp.mjs";
import { exceptions, sleep } from "./exam-kit.mjs";

const THAI = /[ก-ฺเ-๛]/;
const LANGS = ["th", "en", "zh"];
const lang = l => `try { localStorage.setItem("lq-lang", ${JSON.stringify(l)}); localStorage.removeItem("lq-exam-seats"); localStorage.removeItem("lq-exam-hall"); } catch (e) {}`;
const ONE_CAM = `window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" }; window.__dets = []; window.__LQ_FAKE_DET = k => k === "exam-hall" ? window.__dets : null;`;
const DENY = `(() => { const md = navigator.mediaDevices; if (!md) return;
  md.getUserMedia = async () => { throw new DOMException("Permission denied", "NotAllowedError"); }; })();`;
const FROZEN = `window.__LQ_FAKE.freeze("fake-cam-1", true);`;
const CRASHED = `if (window.name !== "lq-restarted") { window.name = "lq-restarted"; try { sessionStorage.setItem("lq-heavy", "1"); } catch (e) {} }`;

async function plain(page, sel, l, label, re) {
  const r = await page.evaluate(s => {
    const el = document.querySelector(s);
    return { text: el ? el.textContent.trim() : null, busy: document.querySelectorAll("[aria-busy=true]").length };
  }, sel);
  assert(r.text && r.text.length >= (l === "zh" ? 2 : 6), `${label} [${l}]: no message in ${sel}: ${JSON.stringify(r.text)}`);
  if (l !== "th") assert(!THAI.test(r.text), `${label} [${l}]: Thai letters in ${sel}: ${r.text.slice(0, 160)}`);
  if (re && re[l]) assert(re[l].test(r.text), `${label} [${l}]: ${sel} does not say it: ${r.text.slice(0, 160)}`);
  assert(r.busy === 0, `${label} [${l}]: ${r.busy} control(s) left busy`);
  return r.text;
}
async function setup(page) {
  await page.waitFor("window.__LQ_EXAM_HALL && window.LQI18N", 8000);
  await page.evaluate(() => { document.querySelector("#room").value = "HSTATE"; document.querySelector("#nodeName").value = "front"; document.querySelector("#setupForm").requestSubmit(); });
}
async function grid(page) {
  await page.evaluate(() => { document.querySelector("#gRows").value = "1"; document.querySelector("#gCols").value = "2"; document.querySelector("#gFirst").value = "1"; document.querySelector("#makeGrid").click(); });
}

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  const HALL = `${base}/exam-hall.html?cpu&fakedet`;
  const open = async (l, init) => { const p = await browser.newPage(null, { initScripts: [lang(l), ...init] }); await p.goto(HALL); return p; };
  try {
    for (const l of LANGS) {
      await check(`E1 exam-hall camera refused [${l}]: an error status names the camera; monitoring does not start`, async () => {
        const page = await open(l, [fakeCams, ONE_CAM, DENY]);
        try {
          await setup(page);
          await page.waitFor("document.querySelector('#engine').classList.contains('err')", 10000);
          await sleep(400);
          await plain(page, "#engine", l, "camera refused", { th: /กล้อง/, en: /camera/i, zh: /摄像头|相机|镜头/ });
          await grid(page);
          await page.evaluate(() => document.querySelector("#runBtn").click());
          await sleep(500);
          assert(await page.evaluate(() => !window.__LQ_EXAM_HALL.monitoring), "a refused camera never starts monitoring");
          await plain(page, "#engine", l, "camera refused, start pressed");
          assert(!exceptions(page).length, "exceptions: " + JSON.stringify(exceptions(page).slice(0, 2)));
        } finally { await page.close(); }
      });

      await check(`E2 exam-hall camera with no frames [${l}]: said within 12 s; monitoring a blank picture does not start`, async () => {
        const page = await open(l, [fakeCams, ONE_CAM, FROZEN]);
        try {
          await page.waitFor("window.__LQ_EXAM_HALL && window.LQI18N", 8000);
          const loading = await page.evaluate(() => window.LQI18N.tf("exam.hall.loading", "กำลังเปิดกล้องและโหลดโมเดล (ในเครื่องนี้)..."));
          await setup(page);
          await page.waitFor(`(() => { const e = document.querySelector("#engine"); return (e.classList.contains("warn") || e.classList.contains("err"))
            && e.textContent.trim().length > 5 && e.textContent.trim() !== ${JSON.stringify(loading)}; })()`, 12000);
          assert(await page.evaluate(() => document.querySelector("video").videoWidth === 0), "the camera really delivered no frame");
          await plain(page, "#engine", l, "no frames", { th: /ภาพ/, en: /picture|image|video|frame/i, zh: /画面|图像|影像|视频/ });
          await grid(page);
          await page.evaluate(() => document.querySelector("#runBtn").click());
          await sleep(1500);
          assert(await page.evaluate(() => !window.__LQ_EXAM_HALL.monitoring), "monitoring started on a camera that sends no picture");
          await plain(page, "#engine", l, "no frames, start pressed", { th: /ภาพ/, en: /picture|image|video|frame/i, zh: /画面|图像|影像|视频/ });
          assert(!exceptions(page).length, "exceptions: " + JSON.stringify(exceptions(page).slice(0, 2)));
        } finally { await page.close(); }
      });

      await check(`E3 crash guard on exam-hall.html [${l}]: loaded; restart note after a crash`, async () => {
        const page = await open(l, [CRASHED]);
        try {
          await page.waitFor("!!window.LQI18N && document.readyState === 'complete'", 10000);
          await sleep(600);
          const g = await page.evaluate(() => ({ g: !!window.LQCrashGuard, rec: !!(window.LQCrashGuard && window.LQCrashGuard.recovered), note: !!document.querySelector(".lq-crash-note") }));
          assert(g.g, "lensiq-crashguard.js is not loaded");
          assert(g.rec && g.note, "no restart note after a crash " + JSON.stringify(g));
          await plain(page, ".lq-crash-note p", l, "restart note", { en: /restart/i, zh: /重新/ });
          assert(!exceptions(page).length, "exceptions: " + JSON.stringify(exceptions(page).slice(0, 2)));
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
