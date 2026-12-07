// tests/e2e/faceread-s2b.e2e.mjs — FIXED TEST "faceread-s2b-1207" (owner inbox entry 93, branch face-s2b-1207), locked BEFORE the product
// change (evals-locks/faceread-s2b-1207.sha256). Owner: make the face page's FIRST CONTROL usable at once while the reading files load
// in the background, with a "preparing" state on the button in TH / EN / ZH, and keep the reading exactly as main gives it.
// The browser half (static half: tests/unit/faceread-s2b-load.test.js; engine equality: tests/unit/faceread-s2b-equal.test.js).
// The test detector (?fakedet on localhost: a scripted face box, no model, no person) and a synthetic picture (a seeded gradient made
// in the page, PNG, lossless; no photo of anyone). The reading files are HELD or FAILED with the DevTools Fetch domain, so every check
// runs the late-arrival path on purpose, whatever the speed of the machine.
//   P1 (TH / EN / ZH) while fortune-ai.js and faceread-kb.js are held: DOMContentLoaded has fired, LQI18N is up, #frStartCam is shown
//      (>= 44 x 44), enabled, and says it is preparing (TH กำลังเตรียม / EN preparing / ZH 准备); FRCore is there, FortuneAI is not.
//      After release the preparing state ends (the normal label of the language) within 20 s; no uncaught exception.
//   P2 a press on #frStartCam while the files are held opens no camera and shows no reading meanwhile (1.5 s); after release the camera
//      opens (fake camera streams) within 20 s.
//   P3 a photo chosen while the files are held shows no reading meanwhile (1.5 s, FRCore.analyze not called); after release the reading
//      is shown (#frResult visible, #frNarr text) and its FRCore.analyze output hashes to MAIN_R, recorded with the same flow on main
//      25a45bb9 (where nothing is held): the same reading as main on the same input.
//   P4 faceread-kb.js fails on every request: within 15 s the plain line faceread.eng.modelFail2 (main's Thai text) is shown with the
//      err class and the button is usable without the preparing state; a photo chosen then shows NO reading (3 s, analyze not called);
//      once the file loads again, choosing the photo again gives the reading (the retry), hashing to MAIN_R.
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
// FRCore.analyze output for PHOTO + the scripted box below, on main 25a45bb9 (canonical JSON, numbers to 10 significant digits, sha256 / 16)
export const MAIN_R = "5c1049d613d31713";
export const DET = `window.__LQ_FAKE_DET = function () { return [{ x: 0.3, y: 0.22, w: 0.4, h: 0.55, score: 0.97 }]; };
  window.__lqCalls = 0; window.__lqR = null;`;
const DCL = `document.addEventListener("DOMContentLoaded", () => { window.__dcl = 1; });`;
const LANG = l => `try { localStorage.setItem("lq-lang", ${S(l)}); } catch (e) {}`;
// a seeded gradient picture 480 x 600 as PNG, given to the page's own #frFile; analyze() is wrapped to count calls and keep R
export const PHOTO = `(async () => {
  const F = window.FRCore; if (!F.__lqWrapped) { const o = F.analyze; F.analyze = function () { window.__lqCalls++; const r = o.apply(this, arguments); window.__lqR = r; return r; }; F.__lqWrapped = 1; }
  const W = 480, H = 600, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), im = g.createImageData(W, H); let s = 12345;
  const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, n = Math.floor(r() * 24);
    im.data[i] = 120 + Math.floor(80 * x / W) + n; im.data[i + 1] = 90 + Math.floor(60 * y / H) + n; im.data[i + 2] = 70 + n; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  const blob = await new Promise(res => cv.toBlob(res, "image/png"));
  const inp = document.querySelector("#frFile"), dt = new DataTransfer();
  dt.items.add(new File([blob], "synthetic.png", { type: "image/png" })); inp.files = dt.files;
  inp.dispatchEvent(new Event("change", { bubbles: true })); return true;
})()`;
// sha256 (16 hex) of the canonical JSON of the last analyze() result (same canon as tests/unit/faceread-s2b-lib.cjs)
export const RHASH = `(async () => {
  const canon = v => { if (typeof v === "number") return isFinite(v) ? JSON.stringify(Number(v.toPrecision(10))) : JSON.stringify(String(v));
    if (v == null || typeof v !== "object") return JSON.stringify(v === undefined ? null : v);
    if (ArrayBuffer.isView(v)) v = Array.from(v);
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    return "{" + Object.keys(v).sort().filter(k => v[k] !== undefined && typeof v[k] !== "function").map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}"; };
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canon(window.__lqR)));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
})()`;
export const SHOWN = `(() => { const f = document.querySelector("#frForce"); if (f && !f.hidden) f.click(); const n = document.querySelector("#frNarr");
  return !document.querySelector("#frResult").hidden && !!n && n.textContent.trim().length > 20 && n.getAttribute("aria-busy") !== "true"; })()`;
const RESULT_HIDDEN = `document.querySelector("#frResult").hidden`;
const PREP = { th: /กำลังเตรียม/, en: /preparing/i, zh: /准备/ };
const NORMAL = { th: "เปิดกล้อง", en: "Start camera", zh: "打开相机" };
const BTN = `(() => { const b = document.querySelector("#frStartCam"), r = b.getBoundingClientRect();
  return { w: r.width, h: r.height, disabled: b.disabled, vis: getComputedStyle(b).visibility !== "hidden" && !b.hidden, text: b.textContent.trim(), prep: b.hasAttribute("data-lq-prep") }; })()`;
const FAIL_TH = "เตรียมการอ่านใบหน้าไม่สำเร็จ — ตรวจอินเทอร์เน็ตแล้วกด เปิดกล้อง อีกครั้ง หรือใช้ปุ่ม อัปโหลดรูป แทน";

/** open faceread.html?fakedet without waiting for load; files matching `pat` are held (or failed while page.failing) */
async function open(browser, base, lang, { fail = false, cams = "" } = {}) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [LANG(lang), DCL].concat(cams ? [cams, `window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" };`] : [], [DET]) });
  const held = [];
  page.failing = fail;
  const off = browser.on(m => {
    if (m.sessionId !== page.sessionId || m.method !== "Fetch.requestPaused") return;
    const u = m.params.request.url;
    if (page.failing && /\/faceread-kb\.js(\?|$)/.test(u)) page.send("Fetch.failRequest", { requestId: m.params.requestId, errorReason: "Failed" }).catch(() => {});
    else if (!page.failing && page.holding) held.push(m.params.requestId);
    else page.send("Fetch.continueRequest", { requestId: m.params.requestId }).catch(() => {});
  });
  page.holding = !fail;
  await page.send("Fetch.enable", { patterns: [{ urlPattern: "*fortune-ai.js*", requestStage: "Request" }, { urlPattern: "*faceread-kb.js*", requestStage: "Request" }] });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  page.send("Page.navigate", { url: `${base}/faceread.html?lang=${lang}&fakedet` }).catch(() => {});
  page.release = async () => { page.holding = false; for (const id of held.splice(0)) await page.send("Fetch.continueRequest", { requestId: id }).catch(() => {}); };
  const close = page.close;
  page.close = async () => { off(); page.failing = false; await page.release(); await close(); };
  return page;
}
const exceptions = page => page.consoleErrors.filter(e => e.kind === "exception").map(e => String(e.text).slice(0, 200));
const usable = `!!window.__dcl && !!window.LQI18N && !!window.FRCore`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  const { readFileSync } = await import("node:fs");
  const cams = readFileSync(new URL("./fake-cams.js", import.meta.url), "utf8");
  try {
    for (const lang of ["th", "en", "zh"]) {
      await check(`faceread s2b P1 ${lang}: the first control is usable while the reading files are held, says it is preparing, then is ready`, async () => {
        const page = await open(browser, base, lang);
        try {
          await page.waitFor(usable, 30000);
          await page.waitFor(`document.documentElement.lang === ${S(lang)} || document.documentElement.lang.startsWith(${S(lang)})`, 8000);
          await sleep(300);
          const b = await page.evaluate(BTN);
          assert(b.w >= 44 && b.h >= 44 && !b.disabled && b.vis, lang + ": the first control is shown, big enough and enabled: " + S(b));
          assert(b.prep && PREP[lang].test(b.text), lang + ": the button says it is preparing: " + S(b));
          assert(await page.evaluate("!window.FortuneAI"), lang + ": FortuneAI already there (hold did not work)");
          await page.release();
          const r = await page.waitFor(`(() => { const b = document.querySelector("#frStartCam"); return !b.hasAttribute("data-lq-prep") && b.textContent.trim() === ${S(NORMAL[lang])} && !!window.FortuneAI && !!window.FR_KB; })()`, 20000);
          assert(r, lang + ": ready");
          const ex = exceptions(page);
          assert(!ex.length, `${lang}: uncaught exceptions: ${ex.join(" | ")}`);
        } finally { await page.close(); }
      });
    }

    await check("faceread s2b P2: a camera press while the files are held waits (no camera, no reading), then the camera opens", async () => {
      const page = await open(browser, base, "th", { cams });
      try {
        await page.waitFor(usable, 30000);
        await page.evaluate(`document.querySelector("#frStartCam").click(), true`);
        await sleep(1500);
        const early = await page.evaluate(`({ live: [...document.querySelectorAll("video")].some(v => v.videoWidth > 0), hidden: ${RESULT_HIDDEN} })`);
        assert(!early.live && early.hidden, "nothing opened or shown while held: " + S(early));
        await page.release();
        await page.waitFor(`[...document.querySelectorAll("video")].some(v => v.videoWidth > 0 && v.currentTime > 0)`, 20000);
        const ex = exceptions(page);
        assert(!ex.length, "uncaught exceptions: " + ex.join(" | "));
      } finally { await page.close(); }
    });

    await check("faceread s2b P3: a photo chosen while the files are held shows no reading meanwhile; then main's reading (same analyze output)", async () => {
      const page = await open(browser, base, "th");
      try {
        await page.waitFor(usable, 30000);
        await page.evaluate(PHOTO);
        await sleep(1500);
        const early = await page.evaluate(`({ calls: window.__lqCalls, hidden: ${RESULT_HIDDEN} })`);
        assert(early.calls === 0 && early.hidden, "no reading while held: " + S(early));
        await page.release();
        await page.waitFor(SHOWN, 30000);
        const h = await page.evaluate(RHASH);
        assert(h === MAIN_R, `the reading differs from main's on the same input: ${h} != ${MAIN_R}`);
        const ex = exceptions(page);
        assert(!ex.length, "uncaught exceptions: " + ex.join(" | "));
      } finally { await page.close(); }
    });

    await check("faceread s2b P4: a reading file that fails gives the plain line with a retry, never a reading; the retry gives main's reading", async () => {
      const page = await open(browser, base, "th", { fail: true });
      try {
        await page.waitFor(usable, 30000);
        await page.waitFor(`(() => { const e = document.querySelector("#frEngine"); return e.classList.contains("err") && e.textContent.trim() === ${S(FAIL_TH)}; })()`, 15000);
        const b = await page.evaluate(BTN);
        assert(!b.disabled && !b.prep && b.w >= 44, "the button is usable for a retry: " + S(b));
        await page.evaluate(PHOTO);
        await sleep(3000);
        const mid = await page.evaluate(`({ calls: window.__lqCalls, hidden: ${RESULT_HIDDEN} })`);
        assert(mid.calls === 0 && mid.hidden, "no reading without the reading files: " + S(mid));
        page.failing = false;
        await page.evaluate(PHOTO);
        await page.waitFor(SHOWN, 30000);
        const h = await page.evaluate(RHASH);
        assert(h === MAIN_R, `the retried reading differs from main's: ${h} != ${MAIN_R}`);
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
