// tests/e2e/faceread-s2b-merit.e2e.mjs — FIXED TEST "faceread-s2b-1207__merit1" (Fable review of integ-face2 c2fa84d2: NO). Locked BEFORE
// the fix. The "what believers do" block (lensiq-merit.js, section.lq-merit after #frNarr: block, places, offerings, lucky items) is part
// of main's face reading; with the page files in the background it was missing (a) when the page files arrive ~20 s late, and (b) in the
// first reading when a photo is chosen while the button still says it is preparing. In TH / EN / ZH, with the DevTools Fetch domain
// holding fortune-ai.js and faceread-kb.js (helpers of faceread-s2b-lang.e2e.mjs):
//   M1 late: the files are held 20 s with no action, then released; once the page code has run a photo is chosen.
//   M2 preparing: a photo is chosen while the files are held and the button says it is preparing; then the files are released.
// In both, the FIRST reading shown has the block shown (not hidden, on screen), with the four headings of main, and the visible text of
// #frNarr and of the block hash to MAIN_N / MAIN_M[lang], recorded on main 1ebc4062 with the same synthetic picture and box, nothing held.
// The test detector (?fakedet) and the seeded synthetic picture of faceread-s2b.e2e.mjs; no person, no photo of anyone.
import { assert } from "./cdp.mjs";
import { PHOTO, SHOWN } from "./faceread-s2b.e2e.mjs";
import { open, PAGE_FILES } from "./faceread-s2b-lang.e2e.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
// sha256 / 16 of the visible text (white space folded) on main 1ebc4062, nothing held: #frNarr, and the believers block
export const MAIN_N = { th: "9a077d17a5592a92", en: "db7fbbe91661a914", zh: "0f541198939491d7" };
export const MAIN_M = { th: "8b27f7b4c4b35950", en: "ca084a03f307fa78", zh: "8e9cf47c79c0fc84" };
export const MERIT = `(async () => {
  const h = async t => { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 16); };
  const fold = e => (e && e.innerText || "").replace(/\\s+/g, " ").trim();
  const p = document.querySelector("section.lq-merit"), n = document.querySelector("#frNarr");
  const shown = !!p && !p.hidden && !p.closest("[hidden]") && p.getClientRects().length > 0 && getComputedStyle(p).display !== "none";
  return { shown, heads: p ? p.querySelectorAll("h2, h3, h4").length : 0, len: fold(p).length, n: await h(fold(n)), m: await h(fold(p)),
    lang: window.LQI18N ? LQI18N.lang : "th" };
})()`;
const usable = `!!window.LQI18N && !!window.FRCore && document.readyState !== "loading"`;
const prepping = `document.querySelector("#frStartCam").hasAttribute("data-lq-prep")`;
const pageRan = `!!window.FRCore && !!window.FortuneAI && !!window.FR_KB && (!window.FRDeps || FRDeps.state === "page")`;
const langOk = l => l === "th" ? "true" : `!!window.LQI18N && LQI18N.lang === ${S(l)}`;

function judge(lang, how, r) {
  assert(r.shown, `${lang} ${how}: the believers block is not shown in the first reading (${S(r)})`);
  assert(r.heads >= 4, `${lang} ${how}: the believers block has ${r.heads} headings`);
  assert(r.n === MAIN_N[lang], `${lang} ${how}: the reading text differs from main's (${r.n} != ${MAIN_N[lang]})`);
  assert(r.m === MAIN_M[lang], `${lang} ${how}: the believers block differs from main's (${r.m} != ${MAIN_M[lang]}, ${r.len} chars)`);
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const lang of ["th", "en", "zh"]) {
      await check(`faceread s2b merit M1 ${lang}: page files 20 s late, no action -> the first reading has main's believers block`, async () => {
        const page = await open(browser, base, lang, PAGE_FILES);
        try {
          await page.waitFor(usable, 30000);
          await sleep(20000);
          assert(await page.evaluate("!window.FortuneAI"), "the page files were not held");
          await page.release();
          await page.waitFor(`${pageRan} && ${langOk(lang)}`, 30000);
          await sleep(300);
          await page.evaluate(PHOTO);
          await page.waitFor(SHOWN, 30000);
          await sleep(1500);
          judge(lang, "M1", await page.evaluate(MERIT));
        } finally { await page.close(); }
      });
      await check(`faceread s2b merit M2 ${lang}: a photo chosen while 'preparing' -> the first reading has main's believers block`, async () => {
        const page = await open(browser, base, lang, PAGE_FILES);
        try {
          await page.waitFor(`${usable} && ${prepping} && ${langOk(lang)}`, 30000);
          await page.evaluate(PHOTO);
          await sleep(1000);
          assert(await page.evaluate(`document.querySelector("#frResult").hidden`), "a reading was shown while the files were held");
          await page.release();
          await page.waitFor(SHOWN, 30000);
          await sleep(1500);
          judge(lang, "M2", await page.evaluate(MERIT));
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
