// tests/e2e/faceread-s2b-split.e2e.mjs — FIXED TEST "faceread-s2b-1207__split1" (slot S1b option 2, coordinator 2026-12-09: camera ready
// <= 4 s by a two-phase load). Locked BEFORE the change. Phase 1 = the detector and the reading tables (the page code runs, the camera can
// open); phase 2 = fortune-ai.js and the look modules; every reading action taken before phase 2 is in (the read button, the automatic
// capture, a photo) is HELD until it is in, and the reading is then main's, byte for byte. Phase-2 files are held with the DevTools
// Fetch domain (fortune-ai.js, lensiq-look*.js). TH / EN / ZH each:
//   X1 a photo 0.3 s after the first control is usable (nothing held): main's reading.
//   X2 the camera is pressed as soon as the control is usable, while phase 2 is held: the camera opens (a <video> frame) while
//      FortuneAI is still missing, getUserMedia is asked ONCE; the read button pressed then shows no reading for 1.5 s; after release
//      the reading is shown and is main's camera reading.
//   X3 the face-capture fixture camera and face model (tests/fixtures/face-capture/face-model.js, tests/e2e/face-capture-cam.js, as in
//      face-capture.e2e.mjs) at 35 cm: no press, the automatic capture (3-2-1) starts while phase 2 is held (the count line goes into its
//      "reading" style) and shows no reading meanwhile; after release main's automatic-capture reading is shown.
//   X4 phase 2 held 20 s ("fortune-ai.js 20 s late"), a photo chosen in the middle: no reading meanwhile; after release main's reading.
//   RE-LOCK 3 (owner entry 112, parked 62 A/B; locked before the code; X1-X4 unchanged): phase-2 files FAIL (DevTools Fetch.failRequest,
//   every try) or are held, then come back:
//   X5 (TH / EN / ZH) phase 2 fails, a photo: while it waits the status line is the plain "preparing your reading" line (never "photo
//      read"), then the plain failure line of main (faceread.eng.modelFail2: "tap Open camera again, or Upload photo"); no reading. The
//      network comes back (offline -> online): the held reading is drawn BY ITSELF, analyze() runs exactly once, main's photo reading,
//      and the line is then "photo read". EN / ZH: no Thai in any status line.
//   X6 (TH) phase 2 fails, two photos (both held); then the network is back and the advice is followed (a press on "Open camera"):
//      exactly one reading is drawn (analyze() once), main's photo reading.
//   X7 (TH / EN / ZH) camera route: phase 2 held, the read button pressed: the read button stays disabled and the status line is the
//      "preparing your reading" line; phase 2 then fails: the line is the plain read-again line (faceread.eng.readFailNet: the camera
//      is open, so it does not say "Open camera") and the read button is usable again; the network is back and read is pressed again:
//      exactly one reading (analyze() once), main's camera reading. EN / ZH: no Thai in any status line.
// "Main's reading" = the visible text of #frNarr, of the believers block (section.lq-merit) and of the look block (#frLook) hash to the
// values recorded on main 97cfec66 with the same picture / camera / box and nothing held (MAIN_*); the believers block is shown.
// Synthetic input only: the seeded picture of faceread-s2b.e2e.mjs, tests/e2e/fake-cams.js, the test detector (?fakedet). No person.
import { readFileSync } from "node:fs";
import { assert } from "./cdp.mjs";
import { DET, PHOTO, SHOWN } from "./faceread-s2b.e2e.mjs";

const S = JSON.stringify;
// owner-approved 1 Jan 2027 date-pin (test only): the reading follows today's date (faceread.js / zodiac.js), so the page clock starts at
// 2026-12-31 12:00 Bangkok (the day the pinned values were recorded) and keeps ticking; no product code is changed.
const PIN_DATE = `(() => { const R = Date, off = ${Date.parse("2026-12-31T12:00:00+07:00")} - R.now();
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
// sha256 / 16 of the folded visible text on main 97cfec66, nothing held: the photo route, the camera route (read button), the automatic capture
export const MAIN = {
  photo: { th: { n: "9a077d17a5592a92", m: "8b27f7b4c4b35950", l: "5e210528239e27cd" }, en: { n: "db7fbbe91661a914", m: "ca084a03f307fa78", l: "d3b7aadb4242deca" },
    zh: { n: "0f541198939491d7", m: "8e9cf47c79c0fc84", l: "4ae5d856a16b703a" } },
  camera: { th: { n: "18b0e76ccb4634f3", m: "6c8c212dfee2378c", l: "5e210528239e27cd" }, en: { n: "b6d79fd4d595b8d5", m: "50ddfd5af1eacf26", l: "d3b7aadb4242deca" },
    zh: { n: "88361a990ecbd3f8", m: "d01a9931c422305d", l: "4ae5d856a16b703a" } },
  auto: { th: { n: "06199a6ecceb1bf7", m: "a53d598b1ed5d6ee", l: "5e210528239e27cd" }, en: { n: "973c263e742df4ab", m: "8deda00079839ae7", l: "d3b7aadb4242deca" },
    zh: { n: "08576342e078843b", m: "dc008898b05d99db", l: "4ae5d856a16b703a" } }
};
export const PHASE2 = ["*fortune-ai.js*", "*lensiq-look*.js*"];
export const HASHES = `(async () => {
  const h = async t => { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 16); };
  const fold = e => (e && e.innerText || "").replace(/\\s+/g, " ").trim();
  const p = document.querySelector("section.lq-merit");
  const shown = !!p && !p.hidden && !p.closest("[hidden]") && p.getClientRects().length > 0;
  return { shown, n: await h(fold(document.querySelector("#frNarr"))), m: await h(fold(p)), l: await h(fold(document.querySelector("#frLook"))),
    lens: [fold(document.querySelector("#frNarr")).length, fold(p).length, fold(document.querySelector("#frLook")).length] };
})()`;
// getUserMedia calls, and the moment the capture starts (the count line takes its small "reading" style)
const SPY = `window.__gum = 0; (() => { const md = navigator.mediaDevices; if (md && md.getUserMedia) { const g = md.getUserMedia.bind(md);
  md.getUserMedia = function () { window.__gum++; return g.apply(md, arguments); }; } })();
  document.addEventListener("DOMContentLoaded", () => { const c = document.getElementById("frCount"); if (!c) return;
    new MutationObserver(() => { if (c.classList.contains("small")) window.__capStart = window.__capStart || performance.now(); }).observe(c, { attributes: true, attributeFilter: ["class"] }); });`;
const CAMS = readFileSync(new URL("./fake-cams.js", import.meta.url), "utf8");
const FC_MODEL = readFileSync(new URL("../fixtures/face-capture/face-model.js", import.meta.url), "utf8");
const FC_CAM = readFileSync(new URL("./face-capture-cam.js", import.meta.url), "utf8");
export const SCENE_OK = { profile: "iphone-front-16x9", d: 350 };
const usable = `!!window.LQI18N && !!window.FRCore && document.readyState !== "loading" && !!document.querySelector("#frStartCam") && !document.querySelector("#frStartCam").disabled`;
const langOk = l => l === "th" ? "true" : `!!window.LQI18N && LQI18N.lang === ${S(l)}`;
const LIVE = `[...document.querySelectorAll("video")].some(v => v.videoWidth > 0 && v.currentTime > 0)`;
const HIDDEN = `document.querySelector("#frResult").hidden`;

/** faceread.html?fakedet with the fake camera; requests matching `pats` are held until page.release() */
export async function open(browser, base, lang, pats, auto = false) {
  const cam = auto ? [FC_MODEL, FC_CAM] : [CAMS, `window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" };`, DET];
  const page = await browser.newPage(null, { isolated: true, initScripts: [PIN_DATE, `try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, ...cam, SPY] });
  const held = [];
  page.holding = !!pats.length;
  const off = browser.on(m => {
    if (m.sessionId !== page.sessionId || m.method !== "Fetch.requestPaused") return;
    if (page.holding) held.push(m.params.requestId); else page.send("Fetch.continueRequest", { requestId: m.params.requestId }).catch(() => {});
  });
  if (pats.length) await page.send("Fetch.enable", { patterns: pats.map(urlPattern => ({ urlPattern, requestStage: "Request" })) });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  page.send("Page.navigate", { url: `${base}/faceread.html?${auto ? "cpu&" : ""}fakedet` }).catch(() => {});
  page.release = async () => { page.holding = false; for (const id of held.splice(0)) await page.send("Fetch.continueRequest", { requestId: id }).catch(() => {}); };
  const close = page.close;
  page.close = async () => { off(); await page.release(); await close(); };
  return page;
}

function judge(lang, how, route, r) {
  const want = MAIN[route][lang];
  assert(r.shown, `${lang} ${how}: the believers block is not shown (${S(r)})`);
  assert(r.n === want.n, `${lang} ${how}: the reading text differs from main's ${route} reading (${r.n} != ${want.n}; ${S(r.lens)})`);
  assert(r.m === want.m, `${lang} ${how}: the believers block differs from main's (${r.m} != ${want.m}; ${S(r.lens)})`);
  assert(r.l === want.l, `${lang} ${how}: the look block differs from main's (${r.l} != ${want.l}; ${S(r.lens)})`);
}
const exceptions = page => page.consoleErrors.filter(e => e.kind === "exception").map(e => String(e.text).slice(0, 200));

// RE-LOCK 3: the expected status lines (TH fallback in faceread.js / faceread-deps.js; EN / ZH from i18n/*-fortune-faceread.js)
export const LINES = {
  prep: { th: "กำลังเตรียมคำทำนาย รอสักครู่...", en: "Preparing your reading, one moment...", zh: "正在准备解读，请稍候..." },
  failCam: { th: "เตรียมการอ่านใบหน้าไม่สำเร็จ — ตรวจอินเทอร์เน็ตแล้วกด เปิดกล้อง อีกครั้ง หรือใช้ปุ่ม อัปโหลดรูป แทน",
    en: "Could not get ready to read your face — check the connection and tap \"Start camera\" again, or use \"Upload photo\" instead",
    zh: "无法准备读取面相 — 请检查网络后再次点击“打开相机”，或改用“上传照片”" },
  failRead: { th: "เตรียมคำทำนายไม่สำเร็จ — ตรวจอินเทอร์เน็ตแล้วกดปุ่มอ่านอีกครั้ง หรือใช้ปุ่ม อัปโหลดรูป แทน",
    en: "Could not get your reading ready — check the connection and press the read button again, or use \"Upload photo\" instead",
    zh: "无法准备解读结果 — 请检查网络后再次点击读取按钮，或改用“上传照片”" },
  photoOk: { th: "อ่านรูปเรียบร้อย", en: "Photo read", zh: "照片读取完成" }
};
const THAI = /[\u0E00-\u0E7F]/;
// every text the status line (#frEngine) takes, with whether a reading is shown at that moment
const ENGLOG = `window.__eng = []; document.addEventListener("DOMContentLoaded", () => { const e = document.getElementById("frEngine"); if (!e) return;
  new MutationObserver(() => window.__eng.push([e.textContent.trim(), document.querySelector("#frResult").hidden])).observe(e, { childList: true, characterData: true, subtree: true }); });`;
const WRAP = `(() => { const F = window.FRCore; if (!F.__lqWrapped) { const o = F.analyze; F.analyze = function () { window.__lqCalls++; const r = o.apply(this, arguments); window.__lqR = r; return r; }; F.__lqWrapped = 1; } return true; })()`;
const ENG = `document.querySelector("#frEngine").textContent.trim()`;
/** like open(), but the phase-2 requests follow page.net: "fail" (Fetch.failRequest, every try), "hold" (paused) or "pass" */
async function openNet(browser, base, lang, net) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [PIN_DATE, `try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`,
    CAMS, `window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" };`, DET, SPY, ENGLOG] });
  const held = [];
  page.net = net;
  const go = id => page.net === "fail" ? page.send("Fetch.failRequest", { requestId: id, errorReason: "InternetDisconnected" }).catch(() => {})
    : page.send("Fetch.continueRequest", { requestId: id }).catch(() => {});
  const off = browser.on(m => {
    if (m.sessionId !== page.sessionId || m.method !== "Fetch.requestPaused") return;
    if (page.net === "hold") held.push(m.params.requestId); else go(m.params.requestId);
  });
  await page.send("Fetch.enable", { patterns: PHASE2.map(urlPattern => ({ urlPattern, requestStage: "Request" })) });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  page.send("Page.navigate", { url: `${base}/faceread.html?fakedet` }).catch(() => {});
  page.setNet = async n => { page.net = n; if (n !== "hold") for (const id of held.splice(0)) await go(id); };
  // the network comes back as a phone sees it: offline, then online (the page gets its "online" event)
  page.online = async () => {
    await page.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await sleep(300);
    await page.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  };
  const close = page.close;
  page.close = async () => { off(); await page.setNet("pass"); await close(); };
  return page;
}
const noThai = async (page, lang, how) => {
  if (lang === "th") return;
  const bad = (await page.evaluate("window.__eng")).map(e => e[0]).filter(t => THAI.test(t));
  assert(!bad.length, `${lang} ${how}: Thai in the status line: ${S(bad.slice(0, 3))}`);
};

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const lang of ["th", "en", "zh"]) {
      await check(`faceread s2b split X1 ${lang}: a photo 0.3 s after the control is usable -> main's reading`, async () => {
        const page = await open(browser, base, lang, []);
        try {
          await page.waitFor(`${usable} && ${langOk(lang)}`, 30000);
          await sleep(300);
          await page.evaluate(PHOTO);
          await page.waitFor(SHOWN, 30000);
          await sleep(1500);
          judge(lang, "X1", "photo", await page.evaluate(HASHES));
        } finally { await page.close(); }
      });
      await check(`faceread s2b split X2 ${lang}: camera opens while phase 2 is held (asked once); the read button waits; then main's camera reading`, async () => {
        const page = await open(browser, base, lang, PHASE2);
        try {
          await page.waitFor(`${usable} && ${langOk(lang)}`, 30000);
          await page.evaluate(`document.querySelector("#frStartCam").click(), true`);
          await page.waitFor(LIVE, 20000);
          assert(await page.evaluate("!window.FortuneAI"), "phase 2 was not held");
          await page.waitFor(`!document.getElementById("frRead").hidden && !document.getElementById("frRead").disabled`, 15000);
          await page.evaluate(`document.getElementById("frRead").click(), true`);
          await sleep(1500);
          assert(await page.evaluate(HIDDEN), "a reading was shown before phase 2");
          await page.release();
          await page.waitFor(SHOWN, 30000);
          await sleep(1500);
          assert(await page.evaluate("window.__gum") === 1, "getUserMedia calls: " + await page.evaluate("window.__gum"));
          judge(lang, "X2", "camera", await page.evaluate(HASHES));
          const ex = exceptions(page);
          assert(!ex.length, "uncaught exceptions: " + ex.join(" | "));
        } finally { await page.close(); }
      });
      await check(`faceread s2b split X3 ${lang}: the automatic capture starts while phase 2 is held; no reading meanwhile; then main's camera reading`, async () => {
        const page = await open(browser, base, lang, PHASE2, true);
        try {
          await page.waitFor(`${usable} && ${langOk(lang)}`, 30000);
          await page.evaluate(`window.__FC.set(${S(SCENE_OK)}, 1), true`);
          await page.evaluate(`document.querySelector("#frStartCam").click(), true`);
          await page.waitFor(LIVE, 20000);
          await page.waitFor("!!window.__capStart", 20000);
          await sleep(1500);
          assert(await page.evaluate("!window.FortuneAI"), "phase 2 was not held");
          assert(await page.evaluate(HIDDEN), "a reading was shown before phase 2");
          await page.release();
          await page.waitFor(SHOWN, 30000);
          await sleep(1500);
          judge(lang, "X3", "auto", await page.evaluate(HASHES));
        } finally { await page.close(); }
      });
      await check(`faceread s2b split X4 ${lang}: phase 2 20 s late, a photo in the middle -> no reading meanwhile, then main's reading`, async () => {
        const page = await open(browser, base, lang, PHASE2);
        try {
          const t = Date.now();
          await page.waitFor(`${usable} && ${langOk(lang)}`, 30000);
          await sleep(Math.max(0, 10000 - (Date.now() - t)));
          await page.evaluate(PHOTO);
          await sleep(Math.max(1500, 20000 - (Date.now() - t)));
          assert(await page.evaluate("!window.FortuneAI"), "phase 2 was not held");
          assert(await page.evaluate(HIDDEN), "a reading was shown before phase 2");
          await page.release();
          await page.waitFor(SHOWN, 30000);
          await sleep(1500);
          judge(lang, "X4", "photo", await page.evaluate(HASHES));
        } finally { await page.close(); }
      });
      await check(`faceread s2b split X5 ${lang}: phase 2 fails, a photo -> preparing line, then the failure line; network back -> the held reading by itself, once`, async () => {
        const page = await openNet(browser, base, lang, "fail");
        try {
          await page.waitFor(`${usable} && ${langOk(lang)}`, 30000);
          await page.evaluate(WRAP);
          await sleep(300);
          await page.evaluate(PHOTO);
          await page.waitFor(`${ENG} === ${S(LINES.failCam[lang])}`, 15000).catch(() => {});
          const log = await page.evaluate("window.__eng");
          assert(await page.evaluate(ENG) === LINES.failCam[lang], `${lang} X5: the line is not main's failure line: ${S(await page.evaluate(ENG))}`);
          assert(await page.evaluate(HIDDEN), `${lang} X5: a reading was shown without phase 2`);
          assert(log.some(e => e[0] === LINES.prep[lang]), `${lang} X5: no "preparing your reading" line while it waited: ${S(log.map(e => e[0]))}`);
          assert(!log.some(e => e[0] === LINES.photoOk[lang]), `${lang} X5: "photo read" was shown while the reading waited`);
          await page.setNet("pass");
          await page.online();
          await page.waitFor(SHOWN, 30000);
          await sleep(1500);
          assert(await page.evaluate("window.__lqCalls") === 1, `${lang} X5: analyze() calls: ${await page.evaluate("window.__lqCalls")}`);
          judge(lang, "X5", "photo", await page.evaluate(HASHES));
          assert(await page.evaluate(ENG) === LINES.photoOk[lang], `${lang} X5: the line after the reading: ${S(await page.evaluate(ENG))}`);
          await noThai(page, lang, "X5");
          const ex = exceptions(page);
          assert(!ex.length, "uncaught exceptions: " + ex.join(" | "));
        } finally { await page.close(); }
      });
      await check(`faceread s2b split X7 ${lang}: camera route, phase 2 held then failing -> read button disabled + preparing line, then read-again line; back -> one reading`, async () => {
        const page = await openNet(browser, base, lang, "hold");
        try {
          await page.waitFor(`${usable} && ${langOk(lang)}`, 30000);
          await page.evaluate(WRAP);
          await page.evaluate(`document.querySelector("#frStartCam").click(), true`);
          await page.waitFor(LIVE, 20000);
          const readOk = `!document.getElementById("frRead").hidden && !document.getElementById("frRead").disabled`;
          await page.waitFor(readOk, 15000);
          await page.evaluate(`document.getElementById("frRead").click(), true`);
          await sleep(1500);
          assert(await page.evaluate(HIDDEN), `${lang} X7: a reading was shown before phase 2`);
          assert(await page.evaluate(`document.getElementById("frRead").disabled`), `${lang} X7: the read button is usable while the reading waits`);
          assert(await page.evaluate(ENG) === LINES.prep[lang], `${lang} X7: the line while the reading waits: ${S(await page.evaluate(ENG))}`);
          await page.setNet("fail");
          await page.waitFor(`${ENG} === ${S(LINES.failRead[lang])}`, 15000).catch(() => {});
          assert(await page.evaluate(ENG) === LINES.failRead[lang], `${lang} X7: the line after phase 2 failed: ${S(await page.evaluate(ENG))}`);
          await page.waitFor(readOk, 10000).catch(() => {});
          assert(await page.evaluate(readOk), `${lang} X7: the read button is not usable after phase 2 failed`);
          assert(await page.evaluate(HIDDEN), `${lang} X7: a reading was shown without phase 2`);
          await page.setNet("pass");
          await page.evaluate(`document.getElementById("frRead").click(), true`);
          await page.waitFor(SHOWN, 30000);
          await sleep(1500);
          assert(await page.evaluate("window.__lqCalls") === 1, `${lang} X7: analyze() calls: ${await page.evaluate("window.__lqCalls")}`);
          judge(lang, "X7", "camera", await page.evaluate(HASHES));
          await page.waitFor(readOk, 10000).catch(() => {});
          assert(await page.evaluate(readOk), `${lang} X7: the read button is not usable after the reading`);
          await noThai(page, lang, "X7");
          const ex = exceptions(page);
          assert(!ex.length, "uncaught exceptions: " + ex.join(" | "));
        } finally { await page.close(); }
      });
    }
    await check("faceread s2b split X6 th: phase 2 fails, two photos held; network back + a press on Open camera -> exactly one reading", async () => {
      const page = await openNet(browser, base, "th", "fail");
      try {
        await page.waitFor(usable, 30000);
        await page.evaluate(WRAP);
        await page.evaluate(PHOTO);
        await page.waitFor(`${ENG} === ${S(LINES.failCam.th)}`, 15000);
        await page.evaluate(PHOTO);
        await sleep(500);
        await page.waitFor(`${ENG} === ${S(LINES.failCam.th)}`, 15000);
        assert(await page.evaluate(HIDDEN), "th X6: a reading was shown without phase 2");
        await page.setNet("pass");
        await page.evaluate(`document.querySelector("#frStartCam").click(), true`);
        await page.waitFor(SHOWN, 30000);
        await sleep(2000);
        assert(await page.evaluate("window.__lqCalls") === 1, `th X6: analyze() calls: ${await page.evaluate("window.__lqCalls")}`);
        judge("th", "X6", "photo", await page.evaluate(HASHES));
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
