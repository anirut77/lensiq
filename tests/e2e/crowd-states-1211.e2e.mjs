// tests/e2e/crowd-states-1211.e2e.mjs — Crowd sheet item E (~/LENSIQ-field/evals/acceptance/crowd.md): "camera refused" and
// "crash guard" on crowd.html itself. Until now only other pages tested them (camera refused: exam / gate / fortune / pet;
// crash guard: faceread), and crowd-noframes covers "no frames". Team T2 crowd-1211; locked (evals-locks/crowd-lowbound-1211.sha256)
// with the crowd lower-bound test. Coverage of behaviour already on main (shared lensiq-zonecam.js / lensiq-camera.js /
// lensiq-crashguard.js): it is expected to pass there; it guards crowd.html from now on. Fake camera and fake detector only.
//   R  camera refused (getUserMedia rejects NotAllowedError), TH / EN / ZH: a start-failed message within 8 s in the page's
//      language (no Thai in EN / ZH) that offers the sample data; the page is not counting; nothing is recorded; the start button
//      can be pressed again; no uncaught error. (The live tile then shows its idle "0", as before any start: not asserted here.)
//   G  crash guard: while the camera counts, sessionStorage holds "lq-heavy" = "1"; stopping clears it; a crash restart (the
//      dying page's sessionStorage, no pagehide) shows the short note (role=status, a >= 44 px close button) in TH / EN / ZH
//      (no Thai in EN / ZH); the marker is consumed: the next normal load has no note.
import { assert, noErrors, sleep } from "./zones-lib.mjs";

const S = JSON.stringify;
const ZONES = [{ id: "z1", name: "Hall", role: "area", cap: 0, area: 4, poly: [{ x: 0, y: 0.2 }, { x: 0.5, y: 0.2 }, { x: 0.5, y: 0.95 }, { x: 0, y: 0.95 }] }];
const SEED = lang => `try { if (!sessionStorage.getItem("lqt-seeded")) { localStorage.clear(); sessionStorage.setItem("lqt-seeded", "1"); }
  localStorage.setItem("lq-lang", ${S(lang)}); localStorage.setItem("lqcr-ack", JSON.stringify({ at: 1 }));
  localStorage.setItem("lqcr-zones", ${S(JSON.stringify(ZONES))}); localStorage.setItem("lqcr-settings", JSON.stringify({ siteName: "Hall", sound: false })); } catch (e) {}`;
const REFUSE = `(() => { const md = navigator.mediaDevices; if (!md) return;
  md.getUserMedia = () => Promise.reject(new DOMException("Permission denied", "NotAllowedError")); })();`;
const DET = `window.__LQ_FAKE_DET = key => key === "crowd" ? [{ x: 0.1, y: 0.5, w: 0.06, h: 0.3, score: 0.9 }, { x: 0.25, y: 0.5, w: 0.06, h: 0.3, score: 0.9 }] : [];`;
const THAI = /[฀-๿]/;
const NOTE = `(() => { const n = document.querySelector(".lq-crash-note"); if (!n || n.hidden) return null; const b = n.querySelector("button"), r = b && b.getBoundingClientRect();
  return { text: n.textContent, role: n.getAttribute("role"), bw: r ? r.width : 0, bh: r ? r.height : 0 }; })()`;

async function open(browser, base, fakeCams, lang, extra = []) {
  const init = [fakeCams, "window.__LQ_FAKE_CAMS={n:1,mode:'ok'}", SEED(lang), DET, ...extra];
  const page = await browser.newPage(null, { initScripts: init });
  page.__init = init;
  await page.goto(`${base}/crowd.html?cpu&fakedet&lang=${lang}`);
  await page.waitFor(`!!window.__LQZ && !!window.LQI18N && LQI18N.lang === ${S(lang)} && !!window.LQCrashGuard`, 15000);
  return page;
}

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  try {
    for (const lang of ["th", "en", "zh"]) {
      await check(`R ${lang}: camera refused -> start-failed message, not counting, nothing recorded, can try again`, async () => {
        const page = await open(browser, base, fakeCams, lang, [REFUSE]);
        try {
          await page.evaluate(() => document.getElementById("startCam").click());
          await page.waitFor(`document.getElementById("engine").textContent.trim().length > 10 && !/กำลังเปิดกล้อง|Opening the camera|正在打开/.test(document.getElementById("engine").textContent)`, 8000);
          await sleep(1500);
          const r = await page.evaluate(() => ({ eng: document.getElementById("engine").textContent.trim(), running: !!__LQZ.zc.running,
            occ: __LQZ.day.hourly.occMs.reduce((s, v) => s + v, 0), tile: document.querySelector("#tiles .tile .v").textContent.trim(),
            start: !document.getElementById("startCam").disabled }));
          assert(!r.running, `${lang}: the page must not be counting: ${S(r)}`);
          assert(r.occ === 0, `${lang}: nothing may be recorded without a camera: ${S(r)}`);
          assert(r.start, `${lang}: the start button must stay usable: ${S(r)}`);
          if (lang === "th") assert(/เริ่มไม่สำเร็จ/.test(r.eng) && /ตัวอย่าง/.test(r.eng), "TH start-failed message offering the sample: " + r.eng);
          else assert(!THAI.test(r.eng) && r.eng.length > 10, `${lang}: message in the page's language, no Thai: ${r.eng}`);
          const errs = page.consoleErrors.filter(e => e.kind === "exception");
          assert(!errs.length, `${lang}: uncaught exceptions: ${S(errs.slice(0, 2))}`);
        } finally { await page.close(); }
      });
    }
    for (const lang of ["th", "en", "zh"]) {
      await check(`G ${lang}: crash guard marker while counting; crash restart shows the note; the next load has none`, async () => {
        let page = await open(browser, base, fakeCams, lang);
        try {
          await page.evaluate(() => document.getElementById("startCam").click());
          await page.waitFor(`__LQZ.zc.running && /โหมดทดสอบ|test mode|测试模式/i.test(document.getElementById("engine").textContent)`, 10000);
          await page.waitFor(`sessionStorage.getItem("lq-heavy") === "1"`, 5000);
          await page.evaluate(() => document.getElementById("stopCam").click());
          await page.waitFor(`sessionStorage.getItem("lq-heavy") === null`, 5000);
          await page.evaluate(() => document.getElementById("startCam").click());
          await page.waitFor(`sessionStorage.getItem("lq-heavy") === "1"`, 10000);
          // the tab dies while the camera runs (no pagehide); iOS reloads it with the dying page's sessionStorage
          const snap = await page.evaluate(() => JSON.stringify(Object.entries(sessionStorage)));
          const restore = `if (window.name !== "lq-restarted") { window.name = "lq-restarted"; try { for (const [k, v] of ${snap}) sessionStorage.setItem(k, v); } catch (e) {} }`;
          const init = [restore, ...page.__init];
          await page.close();
          page = await browser.newPage(null, { initScripts: init });
          await page.goto(`${base}/crowd.html?cpu&fakedet&lang=${lang}`);
          await page.waitFor(`!!window.LQCrashGuard && !!window.LQI18N && LQI18N.lang === ${S(lang)}`, 15000);
          await page.waitFor(NOTE, 8000);
          const n = await page.evaluate(NOTE);
          assert(n.role === "status" && n.bw >= 44 && n.bh >= 44, `${lang}: note role=status with a >= 44 px close button: ${S(n)}`);
          if (lang !== "th") assert(!THAI.test(n.text), `${lang}: no Thai in the note: ${n.text}`);
          assert(await page.evaluate(`sessionStorage.getItem("lq-heavy") === null`), `${lang}: the marker is consumed at load`);
          await page.goto(`${base}/crowd.html?cpu&fakedet&lang=${lang}`);
          await page.waitFor(`!!window.LQCrashGuard && !!window.LQI18N`, 15000);
          await sleep(800);
          assert(!(await page.evaluate(NOTE)), `${lang}: a normal load after the restart shows no note`);
          noErrors(page);
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
