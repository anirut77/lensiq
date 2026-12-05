// tests/e2e/fortune-print-bazi-year.e2e.mjs — fortune-print relock20 (2026-12-05), owner inbox entry 76 item 2: the relock11 E4
// TH keep ("มะเมีย" on the BaZi paper, which the bazi page never prints) moved to what the page does print, under the Q5 standard
// (fails on the pre-fix code for the leak it guards, passes on the 15th of every month, TH / EN / ZH). Chrome, 375 px.
// relock11's tests/e2e/fortune-print-gaps10.e2e.mjs (b6b2834e) is not changed; this file adds to it.
// bazi.html, born 15 May 2533 (1990) 07:30: day pillar 庚辰, hour pillar 庚辰, year pillar 庚午 (午 = the Horse, the animal year as
// the page shows it), Day Master 庚. The browser clock is fixed on the 15th of each month of 2026, 09:00 +07:00 (no such day has
// the day pillar 庚辰, so "today's pillar", which may print, never equals the person's). For each month and language:
//   leak (as relock10 / 11 E4): the OFF papers (full A4, short A4, 80 mm) and the OFF share card hold no 庚辰, no run of three
//     pillars and no exact age
//   keep, on what the page prints: the ON paper holds the year pillar 庚午 and the day pillar 庚辰 (the page did compute the chart);
//     the full OFF paper holds 庚午 and the Day Master label; every animal-year word the ON paper holds ("มะเมีย", "ปีม้า", "Horse",
//     "午马", "马年", "马", ...) is on the full OFF paper too. relock11's unconditional ZH "马" is that same conditional here: the
//     bazi ZH page prints 马 only in text unrelated to the person ("马上", the current year's Horse lines) and on 6 of the 12 clocks
//     none at all, so the unconditional form fails on correct output (as TH "มะเมีย" did)
// Synthetic inputs only (no person).
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const STUBS = `(() => { window.__sp = { printed: 0 }; window.print = () => { window.__sp.printed++; }; })()`;
// the page's clock starts at `at` (ms) and runs on from there (the clock pattern of fortune-print-entry27 relock4)
const CLOCK = at => `(() => { const R = Date, off = ${at} - R.now();
  function D(...a) { if (!new.target) return new D().toString(); return a.length ? new R(...a) : new R(R.now() + off); }
  D.prototype = R.prototype; D.now = () => R.now() + off; D.parse = R.parse; D.UTC = R.UTC;
  Object.defineProperty(D.prototype, "constructor", { value: D, writable: true, configurable: true }); window.Date = D; })();`;
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const PILLARS3 = /(?:[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]\s*){3,}/;
const AGE = {
  th: /อายุ\s*\d|(?:ตอน|เมื่อ|ราว|ที่|ถึง)\s*\d{1,3}(?:[.,]\d)?\s*ปี/,
  en: /\bage[sd]?\s*\d|\d{1,3}(?:[.,]\d)?\s*(?:years?|yrs?)\s*old/i,
  zh: /\d\s*岁/,
};
const DM = { th: "เจ้าชะตา", en: "Day Master", zh: "日主" };
const ANIMAL_WORDS = ["มะเมีย", "ปีม้า", "Horse", "午马", "午馬", "马年", "馬年", "马", "馬"];
const MONTHS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];

const COLLECT = `(async () => {
  window.dispatchEvent(new Event("scroll"));
  for (let i = 0; i < 80 && !window.LQShare; i++) await new Promise(r => setTimeout(r, 100));
  await window.LQShare.printReady();
  const txt = pv => { if (!pv) return ""; const c = pv.cloneNode(true); c.querySelectorAll("style").forEach(s => s.remove()); return c.textContent.replace(/\\s+/g, " "); };
  const out = {};
  for (const [k, o] of [["a4", { include: false }], ["short", { include: false, short: true }], ["r80", { include: false, size: "80mm" }], ["on", { include: true }]]) {
    let pv = null; try { pv = window.LQPrint.build(o); } catch (e) { out[k + "Err"] = String(e); }
    out[k] = txt(pv); window.LQPrint.unmount();
  }
  const r = window.LQShare.resultFor(null);
  try { out.card = window.LQShare.model(r, {}).text; } catch (e) { out.card = "ERR " + e.message; }
  out.today = new Date().toISOString().slice(0, 10);
  return out;
})()`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  const open = async (lang, at) => {
    const page = await browser.newPage(null, { initScripts: [CLOCK(at), `try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, STUBS] });
    await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
    await page.goto(`${base}/bazi.html?nosw`);
    await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
    await sleep(400);
    return page;
  };
  const lc = async page => {
    await page.evaluate(() => { document.getElementById("lcDay").value = "15"; document.getElementById("lcMonth").value = "5"; document.getElementById("lcYear").value = "2533"; document.getElementById("lcTime").value = "07:30"; document.querySelector("#lcForm button[type=submit]").click(); });
    await page.waitFor(sections(2), 20000);
  };
  const found = (o, needles, keys) => {
    const bad = [];
    for (const k of keys) for (const n of needles) {
      const t = o[k] || "", hit = n instanceof RegExp ? n.exec(t) : t.includes(n) ? { index: t.indexOf(n), 0: n } : null;
      if (hit) bad.push(`${k}: ${n} in …${t.slice(Math.max(0, hit.index - 50), hit.index + String(hit[0]).length + 30)}…`);
    }
    return bad;
  };

  try {
    for (const mm of MONTHS) {
      for (const lang of ["th", "en", "zh"]) {
        await check(`B1 [bazi/${lang}] clock 2026-${mm}-15: OFF papers / card hold no 庚辰, no run of pillars, no exact age; the year pillar 庚午, the Day Master and every animal-year word ON prints stay on the full OFF paper`, async () => {
          const at = Date.parse(`2026-${mm}-15T09:00:00+07:00`);
          let page = null, o;
          try {
            page = await open(lang, at); await lc(page);
            o = await page.evaluate(COLLECT);
          } finally { if (page) try { await page.close(); } catch { /* closed */ } }
          for (const k of ["a4", "short", "r80", "on"]) if (o[k + "Err"] || !o[k]) throw new Error(`no ${k} paper: ${o[k + "Err"] || "empty"}`);
          const bad = [];
          if (o.today !== `2026-${mm}-15`) bad.push("the clock is not on 2026-" + mm + "-15: " + o.today);
          bad.push(...found(o, ["庚辰", PILLARS3, AGE[lang]], ["a4", "short", "r80", "card"]));
          if (!o.on.includes("庚午")) bad.push("ON: the year pillar 庚午 is not printed (the page's animal year)");
          if (!o.on.includes("庚辰")) bad.push("ON: the day pillar 庚辰 is not printed");
          if (!o.a4.includes("庚午")) bad.push("a4: year pillar 庚午 missing");
          if (!o.a4.includes(DM[lang])) bad.push("a4: Day Master (" + DM[lang] + ") missing");
          for (const w of ANIMAL_WORDS) if (o.on.includes(w) && !o.a4.includes(w)) bad.push("a4: animal year " + w + " missing (ON prints it)");
          assert(!bad.length, bad.join("; "));
        });
      }
    }
  } finally { try { await browser.close(); } catch { /* closed */ } }
}
