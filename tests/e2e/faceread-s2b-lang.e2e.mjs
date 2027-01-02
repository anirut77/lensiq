// tests/e2e/faceread-s2b-lang.e2e.mjs — FIXED TEST "faceread-s2b-1207__lang1" (CI run 47946593401 on integ-face2: fortune-en.e2e.mjs
// "33.1 % of the visible text is Thai" and fortune-zh.e2e.mjs "after reading: Thai 62.4 %" on faceread.html; both pass on main).
// Locked BEFORE the fix. The reading after a photo in EN and ZH when the files arrive in either order, with the DevTools Fetch domain:
//   A (en, zh) the page files (fortune-ai.js, faceread-kb.js) are HELD until the language switch has finished (LQI18N.lang = the
//     language), then a photo is chosen and the files are released: the reading is shown in that language.
//   B (en, zh) the page opens in Thai; once the page code has run (FortuneAI, FR_KB) a photo is chosen and the Thai reading is shown,
//     then the language is switched (LQI18N.setLang, as the TH / EN / 中文 buttons do; its files load then): the reading is re-made in
//     that language. (Holding the language files at start-up cannot test "late": the page files are ordered after them.)
// In both: the visible text of #frNarr hashes to MAIN_T[lang] (A) / MAIN_TB[lang] (B), recorded on main 3aedd948 with the same picture,
// box and flow, nothing held
// (the same words as main, byte for byte), #frNarr has no Thai letter, and the Thai letters of the whole visible page are at most 3 % of
// its letters (fortune-en.e2e.mjs rule). The test detector (?fakedet) and the seeded synthetic picture of faceread-s2b.e2e.mjs; no person.
import { assert } from "./cdp.mjs";
import { DET, PHOTO, SHOWN } from "./faceread-s2b.e2e.mjs";
// owner-approved 1 Jan 2027 date-pin (test only): page clock starts 2026-12-31 12:00 Bangkok (the day the values were recorded) and keeps ticking
const PIN_DATE = `(() => { const R = Date, off = ${Date.parse("2026-12-31T12:00:00+07:00")} - R.now();
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();`;

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
// sha256 / 16 of the visible text of #frNarr (white space folded), main 3aedd948, nothing held
export const MAIN_T = { en: "db7fbbe91661a914", zh: "0f541198939491d7" };
// the same after flow B on main (opened in Thai, switched after the reading): main's English text there differs by one character
export const MAIN_TB = { en: "311c404d76ed9d02", zh: "0f541198939491d7" };
const LANG = l => `try { localStorage.setItem("lq-lang", ${S(l)}); } catch (e) {}`;
export const TEXT = `(async () => {
  const t = (document.querySelector("#frNarr").innerText || "").replace(/\\s+/g, " ").trim();
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  const TH = /[\\u0E01-\\u0E3A\\u0E40-\\u0E5B]/g, LET = /[\\u0E01-\\u0E3A\\u0E40-\\u0E5BA-Za-z\\u3400-\\u9FFF]/g;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let th = 0, all = 0, n;
  while ((n = w.nextNode())) { const el = n.parentElement; if (!el || el.closest("[hidden]")) continue; const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || !el.getClientRects().length) continue;
    th += (n.textContent.match(TH) || []).length; all += (n.textContent.match(LET) || []).length; }
  return { h: [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 16), narrThai: (t.match(TH) || []).length,
    share: th / (all || 1), len: t.length, lang: window.LQI18N && LQI18N.lang };
})()`;
export const PAGE_FILES = ["*fortune-ai.js*", "*faceread-kb.js*"];

/** open faceread.html?fakedet; requests matching `pats` are held until page.release() */
export async function open(browser, base, lang, pats) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [PIN_DATE, LANG(lang), DET] });
  const held = [];
  page.holding = !!pats.length;
  const off = browser.on(m => {
    if (m.sessionId !== page.sessionId || m.method !== "Fetch.requestPaused") return;
    if (page.holding) held.push(m.params.requestId); else page.send("Fetch.continueRequest", { requestId: m.params.requestId }).catch(() => {});
  });
  if (pats.length) await page.send("Fetch.enable", { patterns: pats.map(urlPattern => ({ urlPattern, requestStage: "Request" })) });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  page.send("Page.navigate", { url: `${base}/faceread.html?fakedet` }).catch(() => {});
  page.release = async () => { page.holding = false; for (const id of held.splice(0)) await page.send("Fetch.continueRequest", { requestId: id }).catch(() => {}); };
  const close = page.close;
  page.close = async () => { off(); await page.release(); await close(); };
  return page;
}
const switched = l => `!!window.LQI18N && LQI18N.lang === ${S(l)} && document.documentElement.lang.startsWith(${S(l)})`;
// main has no FRDeps (its page code runs at parse time)
const pageRan = `!!window.FRCore && !!window.FortuneAI && !!window.FR_KB && (!window.FRDeps || FRDeps.state === "page")`;

function judge(lang, how, r) {
  const want = (how === "B" ? MAIN_TB : MAIN_T)[lang];
  assert(r.lang === lang, `${lang} ${how}: language ${r.lang}`);
  assert(r.narrThai === 0, `${lang} ${how}: the reading has ${r.narrThai} Thai letters`);
  assert(r.share <= 0.03, `${lang} ${how}: ${(r.share * 100).toFixed(1)} % of the visible letters are Thai`);
  assert(r.h === want, `${lang} ${how}: the reading text differs from main's (${r.h} != ${want}, ${r.len} chars)`);
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const lang of ["en", "zh"]) {
      await check(`faceread s2b lang A ${lang}: page files late (after the language switch) -> the reading after a photo is main's ${lang} reading`, async () => {
        const page = await open(browser, base, lang, PAGE_FILES);
        try {
          await page.waitFor(switched(lang), 30000);
          await sleep(500);
          assert(await page.evaluate("!window.FortuneAI"), "the page files were not held");
          await page.evaluate(PHOTO);
          await sleep(300);
          await page.release();
          await page.waitFor(SHOWN, 30000);
          await sleep(1500);
          judge(lang, "A", await page.evaluate(TEXT));
        } finally { await page.close(); }
      });
      await check(`faceread s2b lang B ${lang}: switched after the page code and a Thai reading -> the reading becomes main's ${lang} reading`, async () => {
        const page = await open(browser, base, "th", []);
        try {
          await page.waitFor(pageRan, 30000);
          await page.evaluate(PHOTO);
          await page.waitFor(SHOWN, 30000);
          await sleep(500);
          await page.evaluate(`LQI18N.setLang(${S(lang)}), true`);
          await page.waitFor(switched(lang), 30000);
          await sleep(1500);
          judge(lang, "B", await page.evaluate(TEXT));
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
