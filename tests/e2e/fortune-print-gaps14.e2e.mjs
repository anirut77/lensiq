// tests/e2e/fortune-print-gaps14.e2e.mjs — fortune-print relock14 (2026-12-05), Fable review of f9cb2704 (NO). Chrome, 375 px.
// Written before the fix; must fail on f9cb2704. "include personal details" OFF unless said; papers from LQPrint.build (full A4,
// short A4, 80 mm), the card from LQShare.model with the dialog's include object { birth: false }:
//   C1  report TH / EN / ZH (1990 in EN / ZH) and bazi TH, born 15 May 2533 07:30: the share card holds no BaZi pillar (庚午 辛巳 庚辰 …)
//   P   horoscope / bazi / lek7 / lifegraph / taksa / report × TH / EN / ZH, born 15 May 2533 07:30 (day and hour pillar 庚辰): no
//       OFF paper and not the card holds 庚辰 (the month word of every language is read: "Month 5", "五月", "5月", "พฤษภาคม")
//   J1  a screen paragraph the "read more" fold cuts mid-sentence (gist "… a good chance of" + more "going smoothly today.", one
//       data-lq-para) prints as one paragraph on the full A4 paper, OFF and ON: "a good chance of going smoothly today."
//   J2  horoscope EN, the real reading: no paragraph of the full A4 paper starts with a small letter right after a paragraph that
//       ends without a sentence mark (a sentence cut in two)
// Synthetic inputs only (no person).
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const STUBS = `(() => { window.print = () => {}; })()`;
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const setSel = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const GZ = /[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/;

const COLLECT = `(async () => {
  window.dispatchEvent(new Event("scroll"));
  for (let i = 0; i < 80 && !window.LQShare; i++) await new Promise(r => setTimeout(r, 100));
  await window.LQShare.printReady();
  const txt = pv => { if (!pv) return ""; const c = pv.cloneNode(true); c.querySelectorAll("style").forEach(s => s.remove()); return c.textContent.replace(/\\s+/g, " "); };
  const out = {};
  for (const [k, o] of [["a4", { include: false }], ["short", { include: false, short: true }], ["r80", { include: false, size: "80mm" }]]) {
    let pv = null; try { pv = window.LQPrint.build(o); } catch (e) { out[k + "Err"] = String(e); }
    out[k] = txt(pv); window.LQPrint.unmount();
  }
  try { out.card = window.LQShare.model(window.LQShare.resultFor(null), { birth: false, photo: false, art: false }).text; } catch (e) { out.card = "ERR " + e.message; }
  return out;
})()`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  const open = async (p, lang) => {
    const page = await browser.newPage(null, { initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, STUBS], isolated: p === "report" });
    await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
    await page.goto(`${base}/${p}.html?nosw`);
    await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
    await sleep(500);
    return page;
  };
  const DRIVE = {
    horoscope: async page => {
      await page.evaluate(setSel("hsDay", "15")); await page.evaluate(setSel("hsMonth", "5")); await page.evaluate(setSel("hsYear", "2533"));
      await page.evaluate(setSel("hsTime", "07:30"));
      await page.evaluate(() => document.getElementById("hsGo").click()); await page.waitFor(sections(3), 25000);
    },
    lc: async page => {
      await page.evaluate(() => { document.getElementById("lcDay").value = "15"; document.getElementById("lcMonth").value = "5"; document.getElementById("lcYear").value = "2533"; document.getElementById("lcTime").value = "07:30"; document.querySelector("#lcForm button[type=submit]").click(); });
      await page.waitFor(sections(2), 20000);
    },
    report: async page => {
      await page.waitFor(() => window.__rp && document.getElementById("rpMode").textContent.length > 10, 10000);
      await page.evaluate(() => {
        document.querySelector('[data-rp-type="report_basic"]').click();
        const set = (id, v) => { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); } };
        // the report's year field takes the Buddhist year in Thai and the common year in English / Chinese
        set("rpADay", "15"); set("rpAMonth", "5"); set("rpAYear", document.documentElement.lang === "th" ? "2533" : "1990"); set("rpATime", "07:30");
        document.getElementById("rpGo").click();
      });
      await page.waitFor(() => document.querySelectorAll("#rpOut .rp-part").length >= 3, 20000);
    },
  };
  const driveOf = p => DRIVE[p] || DRIVE.lc;
  const run = async (p, lang) => {
    const page = await open(p, lang);
    try {
      await driveOf(p)(page);
      const o = await page.evaluate(COLLECT);
      for (const k of ["a4", "short", "r80"]) if (o[k + "Err"] || !o[k]) throw new Error(`no ${k} paper: ${o[k + "Err"] || "empty"}`);
      return o;
    } finally { try { await page.close(); } catch { /* closed */ } }
  };
  const ctx = (t, re) => { const m = re.exec(t); return m ? "…" + t.slice(Math.max(0, m.index - 50), m.index + 30) + "…" : ""; };

  try {
    for (const [p, lang] of [["report", "th"], ["report", "en"], ["report", "zh"], ["bazi", "th"]]) {
      await check(`C1 [${p}/${lang}] OFF share card holds no BaZi pillar`, async () => {
        const o = await run(p, lang);
        assert(!GZ.test(o.card), "card: " + ctx(o.card, GZ));
      });
    }
    for (const p of ["horoscope", "bazi", "lek7", "lifegraph", "taksa", "report"]) for (const lang of ["th", "en", "zh"]) {
      await check(`P [${p}/${lang}] born 15 May 2533 07:30: the day / hour pillar 庚辰 is on no OFF paper and not on the card`, async () => {
        const o = await run(p, lang);
        const bad = ["a4", "short", "r80", "card"].filter(k => o[k].includes("庚辰")).map(k => k + ": " + ctx(o[k], /庚辰/));
        assert(!bad.length, bad.join("; "));
      });
    }
    await check(`J1 [horoscope/en] a paragraph cut by the read-more fold mid-sentence prints as one paragraph (OFF and ON)`, async () => {
      const page = await open("horoscope", "en");
      try {
        await DRIVE.horoscope(page);
        const r = await page.evaluate(async () => {
          window.dispatchEvent(new Event("scroll"));
          for (let i = 0; i < 80 && !window.LQShare; i++) await new Promise(res => setTimeout(res, 100));
          await window.LQShare.printReady();
          const sec = document.querySelector("#hsResult .fa-section");
          const s = document.createElement("section"); s.className = "fa-section"; s.setAttribute("data-section", "jtest");
          s.innerHTML = '<h3>Join test</h3><p data-lq-para="97" class="lq-gist">Matters you need to settle have a good chance of</p>' +
            '<div class="lq-more-body"><p data-lq-para="97">going smoothly today. Keep notes as you go.</p></div>';
          sec.parentNode.insertBefore(s, sec.nextSibling);
          const out = {};
          for (const [k, o] of [["off", { include: false }], ["on", { include: true }]]) {
            const pv = window.LQPrint.build(o);
            out[k] = pv ? [...pv.querySelectorAll(".lqp-p")].map(p => p.textContent.replace(/\s+/g, " ").trim()) : [];
            window.LQPrint.unmount();
          }
          return out;
        });
        const bad = [];
        for (const k of ["off", "on"]) if (!r[k].some(t => t.includes("a good chance of going smoothly today."))) bad.push(k + ": " + S(r[k].filter(t => /chance of|going smoothly/.test(t))));
        assert(!bad.length, bad.join("; "));
      } finally { await page.close(); }
    });
    await check(`J2 [horoscope/en] the full A4 paper has no sentence cut across two paragraphs`, async () => {
      const page = await open("horoscope", "en");
      try {
        await DRIVE.horoscope(page);
        const ps = await page.evaluate(async () => {
          window.dispatchEvent(new Event("scroll"));
          for (let i = 0; i < 80 && !window.LQShare; i++) await new Promise(res => setTimeout(res, 100));
          await window.LQShare.printReady();
          const out = {};
          for (const [k, o] of [["off", { include: false }], ["on", { include: true }]]) {
            const pv = window.LQPrint.build(o);
            out[k] = pv ? [...pv.querySelectorAll(".lqp-p")].map(p => p.textContent.replace(/\s+/g, " ").trim()) : [];
            window.LQPrint.unmount();
          }
          return out;
        });
        const bad = [];
        for (const k of ["off", "on"]) {
          const a = ps[k];
          assert(a.length >= 5, k + ": too few paragraphs " + a.length);
          for (let i = 1; i < a.length; i++) if (/^[a-z]/.test(a[i]) && !/[.!?:;)"”’]$/.test(a[i - 1])) bad.push(`${k}: "…${a[i - 1].slice(-40)}" | "${a[i].slice(0, 40)}…"`);
        }
        assert(!bad.length, bad.join("; "));
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
