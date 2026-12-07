// tests/e2e/fengshui-lang-1207.e2e.mjs — Fortune acceptance sheet (docs/acceptance/fortune-pages.md) L3: an English or Chinese
// reading shows no Thai. Team T2 2026-12-07, from the T1 re-score of main 25a45bb9 (fengshui EN at 393 px: the "Overview of all
// zones" cards were half Thai: "โซนNorthwest", "ดาว 2 Black (二黑, ธาตุดิน): ...", every "ควรจัดให้สงบ: ..." line and the kua line;
// 121 Thai words). Written and locked (evals-locks/fortune-pet-1207.sha256) BEFORE the product change.
// Flow (393 x 852, mobile): fengshui.html?lang=<en|zh>, birth date 15 / 6 / 2533 BE -> Calculate (kua), house facing North, then
//   F1 the overview of all nine zones (nothing marked);
//   F2 a bathroom and a kitchen marked on every cell (the room notes, "keep quiet" / "can enhance" lines and the favourable-star
//      bathroom line), so every branch of the zone card is drawn.
// Each: #fsAdvice holds >= 9 zone cards, its text has 0 Thai characters (U+0E00-U+0E7F) and is not empty of the language's own
// script (EN: Latin letters; ZH: CJK). The Thai page (control) still shows Thai in the same cards. No uncaught exception.
import { assert } from "./cdp.mjs";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const THAI = /[฀-๿]/g, THAI1 = /[฀-๿]/;
const setVal = (sel, v) => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.value = ${JSON.stringify(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`;

async function open(browser, base, lang) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", ${JSON.stringify(lang)}); } catch (e) {}`] });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 393, height: 852, deviceScaleFactor: 2, mobile: true });
  await page.goto(`${base}/fengshui.html?lang=${lang}`);
  await page.waitFor(`!!window.LQI18N && LQI18N.lang === ${JSON.stringify(lang)} && document.documentElement.lang.indexOf(${JSON.stringify(lang)}) === 0`, 45000);
  await page.waitFor(`!!document.querySelector("#fsFacing option[value=N]")`, 45000);
  await page.evaluate(setVal("#fsDay", "15")); await page.evaluate(setVal("#fsMonth", "6")); await page.evaluate(setVal("#fsYear", "2533"));
  await page.evaluate(`(() => { document.getElementById("fsKuaForm").requestSubmit(); return true; })()`);
  await page.waitFor(`!document.getElementById("fsKuaOut").hidden`, 15000);
  await page.evaluate(setVal("#fsFacing", "N"));
  await page.waitFor(`document.querySelectorAll("#fsAdvice .fs-adv > li").length >= 9`, 15000);
  if (lang !== "th") await sleep(300); // a late language layer would show here
  return page;
}
const adviceText = `(() => { const a = document.getElementById("fsAdvice"); return { n: a.querySelectorAll(".fs-adv > li").length, t: a.innerText }; })()`;
const exceptions = page => page.consoleErrors.filter(e => e.kind === "exception").map(e => String(e.text).slice(0, 200));

async function markAll(page) {
  for (const room of ["bath", "kitchen"]) {
    await page.evaluate(`(() => { document.querySelector('#fsTools .fs-tool[data-room="${room}"]').click(); return true; })()`);
    for (let i = 0; i < 9; i++) await page.evaluate(`(() => { document.querySelector('.fs-cell[data-i="${i}"]').click(); return true; })()`);
  }
  await page.waitFor(`document.querySelectorAll("#fsAdvice .fs-adv > li").length >= 9`, 8000);
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const lang of ["en", "zh"]) {
      const own = lang === "en" ? /[A-Za-z]{3,}/ : /[一-鿿]/;
      await check(`fengshui-lang F1 ${lang}: overview of all zones has no Thai`, async () => {
        const page = await open(browser, base, lang);
        try {
          const r = await page.evaluate(adviceText);
          assert(r.n >= 9, `${lang}: ${r.n} zone cards`);
          const th = (r.t.match(THAI) || []).length;
          assert(th === 0, `${lang}: ${th} Thai characters in #fsAdvice: ${r.t.split("\n").filter(l => THAI1.test(l)).slice(0, 4).join(" | ")}`);
          assert(own.test(r.t), `${lang}: #fsAdvice has no ${lang} text`);
          const ex = exceptions(page);
          assert(!ex.length, `${lang}: uncaught exceptions: ${ex.join(" | ")}`);
        } finally { await page.close(); }
      });
      await check(`fengshui-lang F2 ${lang}: bathroom + kitchen marked on every zone: no Thai`, async () => {
        const page = await open(browser, base, lang);
        try {
          await markAll(page);
          const r = await page.evaluate(adviceText);
          const th = (r.t.match(THAI) || []).length;
          assert(th === 0, `${lang}: ${th} Thai characters in #fsAdvice (rooms marked): ${r.t.split("\n").filter(l => THAI1.test(l)).slice(0, 4).join(" | ")}`);
          assert(own.test(r.t), `${lang}: #fsAdvice has no ${lang} text`);
          const ex = exceptions(page);
          assert(!ex.length, `${lang}: uncaught exceptions: ${ex.join(" | ")}`);
        } finally { await page.close(); }
      });
    }
    await check("fengshui-lang F3 th (control): the same cards are in Thai", async () => {
      const page = await open(browser, base, "th");
      try {
        await markAll(page);
        const r = await page.evaluate(adviceText);
        assert(r.n >= 9 && (r.t.match(THAI) || []).length > 200, "Thai page: zone cards in Thai");
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
