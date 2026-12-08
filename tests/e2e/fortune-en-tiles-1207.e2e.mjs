// tests/e2e/fortune-en-tiles-1207.e2e.mjs — Fortune acceptance sheet (docs/acceptance/fortune-pages.md) L: English / Chinese text,
// from the T1 re-score of main 25a45bb9 (handoff items 6 and 7). Team T2 2026-12-07; written and locked
// (evals-locks/fortune-pet-1207.sha256) BEFORE the product change.
// Re-lock 1 (2026-12-08, relock1/ in the field folder), before the code change: the first version asked the EN tiles for the
// branch character (子 丑 寅 ...); that put Chinese text on the English page, which the locked consistency gate (consistency-5,
// tools/consistency-probe.mjs "ZH-in-en") rejects (CI run 47959079232 on integ-fp3). The EN small line is now the branch's pinyin.
//   Z1 zodiac.html?lang=en: each of the 12 animal tiles shows the animal's name once: the small line under the name is not the same
//      word again ("Rat / Rat" on main), has no Thai and no Chinese characters; it is the earthly branch in pinyin (Zǐ, Chǒu, Yín ...).
//   Z2 zodiac.html?lang=zh: unchanged (name + branch character, no Thai). Z3 Thai page: unchanged (Thai name + Thai animal word).
//   N1 numbers.html, EN and ZH (guard; the code already translates these on main, handoff item 6 asked to check): the name tab with
//      a Thai name and a birth weekday (the "kala letters" block, numbers.js renderResult) and the daily tab (numbers.js renderDaily
//      head line) show no Thai characters.
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const THAI = /[฀-๿]/;
const BRANCH = "子丑寅卯辰巳午未申酉戌亥";
const PINYIN = ["Zǐ", "Chǒu", "Yín", "Mǎo", "Chén", "Sì", "Wǔ", "Wèi", "Shēn", "Yǒu", "Xū", "Hài"];
const HAN = /[\u3400-\u9FFF\uF900-\uFAFF]/;

async function open(browser, base, url, lang) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`] });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 393, height: 852, deviceScaleFactor: 2, mobile: true });
  await page.goto(`${base}/${url}?lang=${lang}`);
  await page.waitFor(`!!window.LQI18N && LQI18N.lang === ${S(lang)} && document.documentElement.lang.indexOf(${S(lang)}) === 0`, 45000);
  if (url.startsWith("zodiac")) await page.waitFor(`document.querySelectorAll("#zdAnimals .zd-an").length === 12`, 30000);
  await sleep(600);
  return page;
}
const TILES = `[...document.querySelectorAll("#zdAnimals .zd-an")].map(l => ({ b: l.querySelector("b").textContent.trim(), s: l.querySelector("small").textContent.trim() }))`;
const pick = (sel, i) => `(() => { const s = document.querySelector(${S(sel)}); s.selectedIndex = ${i}; s.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`;
const setVal = (sel, v) => `(() => { const e = document.querySelector(${S(sel)}); e.value = ${S(v)}; e.dispatchEvent(new Event("input", { bubbles: true }));
  e.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`;
const shownText = sel => `(() => { const e = document.querySelector(${S(sel)}); return e && !e.hidden && e.getClientRects().length ? e.innerText : ""; })()`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("en-tiles Z1 zodiac EN: each animal tile names the animal once; the small line is the branch in pinyin (no Chinese characters)", async () => {
      const page = await open(browser, base, "zodiac.html", "en");
      try {
        const t = await page.evaluate(TILES);
        assert(t.length === 12, "12 tiles, got " + t.length);
        t.forEach((x, i) => {
          assert(!THAI.test(x.b + x.s), `tile ${i}: Thai text ${S(x)}`);
          assert(x.s.toLowerCase() !== x.b.toLowerCase(), `tile ${i}: name twice ${S(x)}`);
          assert(!HAN.test(x.b + x.s), `tile ${i}: Chinese characters on the English page ${S(x)}`);
          assert(x.s === PINYIN[i], `tile ${i}: small line ${S(x.s)}, expected the branch in pinyin ${PINYIN[i]}`);
        });
      } finally { await page.close(); }
    });
    await check("en-tiles Z2 zodiac ZH: name + branch character, no Thai (unchanged)", async () => {
      const page = await open(browser, base, "zodiac.html", "zh");
      try {
        const t = await page.evaluate(TILES);
        assert(t.length === 12 && t.every((x, i) => x.s === BRANCH[i] && !THAI.test(x.b)), "ZH tiles " + S(t.slice(0, 3)));
      } finally { await page.close(); }
    });
    await check("en-tiles Z3 zodiac TH: Thai name + Thai animal word (unchanged)", async () => {
      const page = await open(browser, base, "zodiac.html", "th");
      try {
        const t = await page.evaluate(TILES);
        assert(t.length === 12 && t.every(x => THAI.test(x.b) && THAI.test(x.s) && x.s !== x.b), "TH tiles " + S(t.slice(0, 3)));
      } finally { await page.close(); }
    });
    for (const lang of ["en", "zh"]) {
      await check(`en-tiles N1 numbers ${lang}: kala letters block and daily head line have no Thai`, async () => {
        const page = await open(browser, base, "numbers.html", lang);
        try {
          await page.evaluate(`document.querySelector('.nm-tab[data-tab="name"]').click()`); await sleep(300);
          await page.evaluate(setVal("#nmName", "สมชาย"));
          await page.evaluate(pick("#nmWd", 1));
          await page.evaluate(`document.getElementById("nmForm").requestSubmit()`);
          await page.waitFor(`!!document.getElementById("nmKala") && !document.getElementById("nmKala").hidden && document.getElementById("nmKala").innerText.trim().length > 10`, 30000);
          const kala = await page.evaluate(shownText("#nmKala"));
          // the typed Thai name's own letters may be quoted back in the kala line; nothing else may be Thai
          const rest = kala.replace(/[กขคฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮ](?=\s|$|[,，、)）])/g, "").replace(/สมชาย/g, "");
          assert(!THAI.test(rest), `${lang}: Thai in the kala block: ${kala.slice(0, 200)}`);
          await page.evaluate(`document.querySelector('.nm-tab[data-tab="daily"]').click()`); await sleep(300);
          await page.evaluate(pick("#nmWd", 2));
          await page.evaluate(`document.getElementById("nmForm").requestSubmit()`);
          await page.waitFor(`!document.getElementById("nmDaily").hidden && document.getElementById("nmDailyBody").innerText.trim().length > 10`, 30000);
          const daily = await page.evaluate(shownText("#nmDaily"));
          assert(!THAI.test(daily), `${lang}: Thai in the daily card: ${daily.slice(0, 200)}`);
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
