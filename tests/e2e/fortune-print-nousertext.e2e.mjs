// tests/e2e/fortune-print-nousertext.e2e.mjs — owner inbox entry 63 item 2 (2026-12-04): "change the design, not the filter".
// Written before the change (unit half: tests/unit/fortune-print-nousertext.test.js). Horoscope, Chrome, TH / EN / ZH, birth
// 15 May 2533 (a May birth month), a name, a typed name-number text and a partner (name, 5 Sep 2535) entered; "include" OFF (its
// default) unless said:
//   N1  short A4 (the "print-short" control), N2 full A4 (the print button), N3 80 mm receipt (LQPrint.print({ size: "80mm" })):
//       none of the typed texts / names, no birth or partner year (BE / CE), no partner day-month in any form, no birth day-month
//       outside the sign's labelled range, no era word without its year; the full report prints the neutral line in place of what
//       was typed (LQPrint.NEUTRAL)
//   N4  EN: every sentence of the reading with no personal data (the modal "may" included) is on the full paper unchanged:
//       nothing is cleaned out of a generated sentence (the unit test U3 holds the May-birth-month "may" case)
//   N5  ON (LQPrint.print({ include: true })): the name is on paper, as before
//   N6  (gap 7b) the fallback print view (the browser's print menu before fortune-print.js has loaded; here the file is blocked):
//       OFF prints none of the typed texts, names, birth / partner dates; it prints the privacy notice FALLBACK instead
//   N7  the same fallback with include ON: the screen copy as before (the name is in it)
//   N8  (Fable review of aaa96d61, structural) numbers page TH, each mode (phone / plate / house / account / name), full A4 OFF: the
//       typed value is not on paper in any form (digits strip, pairs with their positions, name letters with their values); the
//       neutral line is; ON: the value prints as before
//   N9  horoscope numerology tab with a Thai name (letters spelled with their values) and EN with a 1-character name: OFF, the name
//       is not on paper, not even letter by letter
//   N10 (owner inbox entry 73, derived chart values) N1-N3 OFF: no exact degree ("142.13°", "28.4°"), no day / hour pillar cell, no
//       lagna value / note, no birth year's Lunar New Year / Lichun date; KEPT: the weekday of birth (Tuesday) and the Chinese animal
//       year (Horse); N5 ON: the exact degree prints, as before
//   (gap 7a) N1-N3 also: no birth day of month echoed ("วันที่ 15", "day 15", "15th", "15日"), no age from the birth year
// relock25/26 (owner inbox entry 155, parked 118, approved 2026-12-15): the paper's own print date (header / footer, written by
// LQShare.dateText(today, lang)) is cut out before the N1-N3 / N6 scan. Without it a print made on any 15th failed ZH ("…月15日"
// holds "15日"), on 15 May every language, and on 5 / 15 / 25 Sep the partner forms ("9月5日", "5September", "5กันยายน"). Only
// that exact string is cut, which the test writes itself (relock26: not by calling the product's dateText) in the page with the
// page's own clock just before and after each print; relock27: also today's date as the full report's horoscope "today" heading
// prints it (TH "25 กันยายน พ.ศ. 2569", EN "25 September 2569 BE"; "5กันยายน" / "5September" matched inside it on 25 Sep).
// Inputs and every other check are unchanged (a birth / partner date can never equal today's full date: birth / partner
// years are 1990 / 1992).
// Synthetic inputs only (no person).
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const NAME = "Somjaiqx", TYPED = "Manaqxtest", PNAME = "Tonkhaoqx";
const STUBS = `(() => { window.__sp = { printed: 0 }; window.print = () => { window.__sp.printed++; }; })()`;
const setSel = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const fold = s => String(s).normalize("NFKC").replace(/[\sัิ-ฺ็-๎]+/g, "");
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const PARTNER_DM = ["5ก.ย.", "5กันยายน", "5Sep", "Sep5", "5September", "September5", "9月5日", "9月5号", "5/9"];
const AGE = String(new Date().getFullYear() - 1990), AGE1 = String(new Date().getFullYear() - 1991);
const BIRTH_DM = ["15พ.ค.", "15พฤษภาคม", "15May", "May15", "5月15日", "15/5", "วันที่15", "day15", "15th", "15日", "15号",
  "อายุ" + AGE, "อายุ" + AGE1, AGE + "ปี", AGE + "岁", AGE1 + "岁", AGE + "yearsold", "age" + AGE];
// relock25/26/27: the print date strings for today, folded; cut before the OFF scan. relock26: written here with the page's clock
// and the same format as fortune-share.js dateText (not by calling it, so product code cannot widen what is cut)
const PRINT_DATES = new Set();
const notePrintDate = async page => {
  const d = await page.evaluate(() => {
    const n = new Date(), day = n.getDate(), be = n.getFullYear() + 543, mon = l => n.toLocaleDateString(l, { month: "long" });
    return ["th-TH", "en-GB", "zh-CN"].map(l => n.toLocaleDateString(l, { day: "numeric", month: "long", year: "numeric" })).concat(
      // relock27: the horoscope "today" heading (horoscope.js thDateLong / en-rt "{dd} {mm} {y} BE"), today in the full report
      [day + " " + mon("th-TH") + " พ.ศ. " + be, day + " " + mon("en-GB") + " " + be + " BE", n.getFullYear() + "年" + (n.getMonth() + 1) + "月" + day + "日"]);
  });
  for (const x of d) if (fold(x).length >= 6) PRINT_DATES.add(fold(x));
};
const cutPrintDate = f => { for (const d of PRINT_DATES) f = f.split(d).join(" "); return f; };
// entry 73: the derived values OFF leaves out and what it keeps (relock8: the pillar CELL labels "· ตัวเรา / · Day Master / · 日主",
// not the words "Day pillar" / "日柱", which the generic method notes and today's reading also use; the birth year's Lunar New Year
// DATE "(ตรุษจีน 27 …", not the row label "แบบจีน (ตรุษจีน)"; ZH glyphs read back from the PDF as their NFKC form, "马" or "馬")
const DERIVED = {
  th: ["วัน 日 · ตัวเรา", "ยาม 時 · ? · ?", "ใส่เวลาเกิดเพื่อคำนวณลัคนา", "ปีนี้ตรงกับ"],
  en: ["Day pillar · Day Master", "Hour pillar · ? · ?", "Add your birth time to calculate the ascendant", "this year's Lichun"],
  zh: ["日柱 · 日主", "时柱 · ? · ?", "填写出生时间后计算上升星座", "今年立春"],
};
const DERIVED_DATE = { th: "(ตรุษจีน", en: "(Lunar New Year", zh: "（春节" }; // followed by a date: the birth year's
// each entry: one of the forms must be on the full paper
const KEEP = { th: [["อังคาร"], ["มะเมีย"]], en: [["Tuesday"], ["Horse"]], zh: [["周二", "星期二"], ["马", "馬", "\u2EE2"]] }; // ⻢ U+2EE2: how the PDF text layer gives 马 back (no NFKC mapping)
const FALLBACK = {
  th: "เพื่อความเป็นส่วนตัว หน้านี้ยังไม่พิมพ์ผลลัพธ์ระหว่างเตรียมรายงาน กรุณากดปุ่มพิมพ์ในหน้าผลลัพธ์อีกครั้ง",
  en: "For your privacy, the result is not printed while the report is being prepared. Please press the print button on the result page again.",
  zh: "为保护隐私，报告准备期间不打印结果。请在结果页再次按打印按钮。",
};
// the sign's fixed range beside its label is not the birth date (verdict C): only a labelled range is set aside
const DM_F = "(?:\\d{1,2}[A-Za-z]{3,9}\\.?|[A-Za-z]{3,9}\\.?\\d{1,2}|\\d{1,2}月\\d{1,2}[日号]?|\\d{1,2}[ก-๛]{1,3}\\.[ก-๛]\\.)";
const SIGN_RANGE = new RegExp("(?:" + ["ช่วงโดยประมาณ", "approx.dates", "大约日期"].map(x => fold(x).replace(/[.]/g, "\\.")).join("|") +
  ")[:：]?" + DM_F + "[–—]" + DM_F, "gi"); // on folded text

async function pdfRead(reader, b64) {
  return reader.evaluate(async (data) => {
    const bin = atob(data), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const pdf = await window.pdfjsLib.getDocument({ data: u8 }).promise, out = [];
    for (let i = 1; i <= pdf.numPages; i++) { const pg = await pdf.getPage(i), tc = await pg.getTextContent(); out.push(tc.items.map(x => x.str).join(" ")); }
    return out;
  }, b64);
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  const reader = await browser.newPage(null);
  const open = async (lang, block) => {
    const page = await browser.newPage(null, { initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, STUBS] });
    if (block) await page.send("Network.setBlockedURLs", { urls: ["*fortune-print.js*"] });
    await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
    await page.goto(`${base}/horoscope.html?nosw`);
    await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 10000);
    await sleep(500);
    await page.evaluate(setSel("hsName", NAME));
    await page.evaluate(setSel("hsDay", "15")); await page.evaluate(setSel("hsMonth", "5")); await page.evaluate(setSel("hsYear", "2533"));
    await page.evaluate(() => document.getElementById("hsGo").click()); await page.waitFor(sections(3), 20000);
    await page.waitFor(`!!document.getElementById("hsNameNum")`, 8000);
    await page.evaluate(setSel("hsNameNum", TYPED));
    await page.evaluate(setSel("hsPName", PNAME));
    await page.evaluate(setSel("hsPDay", "5")); await page.evaluate(setSel("hsPMonth", "9")); await page.evaluate(setSel("hsPYear", "2535"));
    await page.evaluate(() => document.getElementById("hsPartner").requestSubmit());
    await page.waitFor(`document.getElementById("hsCompat").textContent.trim().length > 20`, 10000);
    await page.waitFor(`!!window.LQShare && [...document.querySelectorAll('[data-lq-sp="print-short"]')].some(b => b.offsetParent)`, 5000);
    if (block) {
      await page.evaluate(() => window.LQShare.printReady().catch(() => null));
      await sleep(500);
      assert(await page.evaluate(() => !window.LQPrint), "fortune-print.js was not blocked");
    } else {
      await page.evaluate(() => window.LQShare.printReady());
      await page.waitFor(`!!window.LQPrint`, 8000);
    }
    const inc = await page.evaluate(() => [...document.querySelectorAll("[data-lq-sp-opt] input")].map(i => i.checked));
    assert(!inc.some(Boolean), "include is not OFF: " + S(inc));
    return page;
  };
  // how: a control to click ("print-short" / "print") or a script calling LQPrint.print(...)
  const toPdf = async (page, how, w) => {
    await notePrintDate(page);
    const ok = await page.evaluate(`(() => { window.__sp.printed = 0;
      ${how.startsWith("LQPrint") ? `return window.${how};` : `const b = [...document.querySelectorAll('[data-lq-sp="${how}"]')].find(x => x.offsetParent); if (!b) return false; b.click(); return true;`} })()`);
    assert(ok, "could not print: " + how);
    await page.waitFor(`window.__sp.printed === 1 && !!document.querySelector("#lqPrint.lqp")`, 5000);
    await page.send("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(300);
    const pdf = await page.send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true, paperWidth: w || 8.27, paperHeight: 11.69 });
    await page.send("Emulation.setEmulatedMedia", { media: "" });
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await notePrintDate(page);
    await sleep(300);
    return (await pdfRead(reader, pdf.data)).join(" ");
  };
  const offProblems = (all, lang, neutral) => {
    const f = fold(all), bad = [];
    for (const v of [NAME, TYPED, PNAME]) if (f.toLowerCase().includes(v.toLowerCase())) bad.push("typed / name " + v);
    for (const y of ["2533", "1990", "2535", "1992"]) if (f.includes(y)) bad.push("year " + y);
    const fd = cutPrintDate(f); // relock25: the paper's print date out (names / typed texts / years above: the full text)
    for (const d of PARTNER_DM) if (fd.includes(fold(d))) bad.push("partner day-month " + d);
    const g = fd.replace(SIGN_RANGE, " ");
    for (const d of BIRTH_DM) if (g.includes(fold(d))) { const i = g.indexOf(fold(d)); bad.push("birth day-month " + d + " in …" + g.slice(Math.max(0, i - 60), i + 40) + "…"); }
    if (/(?:พ\.ศ\.|ค\.ศ\.)(?!\d)/.test(g)) bad.push("era word without its year");
    if (neutral && !f.includes(fold(neutral))) bad.push("no neutral line in place of the typed text");
    return bad;
  };
  try {
    await reader.goto(`${base}/converter.html?nosw`);
    await reader.waitFor(`!!window.pdfjsLib`, 10000);
    for (const lang of ["th", "en", "zh"]) {
      const tag = `[horoscope/${lang}]`;
      let page = null, err = null;
      try { page = await open(lang); } catch (e) { err = e; }
      const need = () => { if (err) throw new Error("no result / print module: " + err.message); };
      try {
        const neutral = page ? await page.evaluate(l => (window.LQPrint.NEUTRAL || {})[l] || "", lang) : "";
        const outs = {};
        await check(`N1 ${tag} short A4, include OFF: no typed text, no birth / partner date`, async () => {
          need();
          const all = outs.short = await toPdf(page, "print-short");
          const bad = offProblems(all, lang, "");
          assert(!bad.length, bad.join("; ") + " | " + all.slice(0, 300));
        });
        let full = "";
        await check(`N2 ${tag} full A4, include OFF: no typed text, no birth / partner date; the neutral line instead`, async () => {
          need();
          full = outs.full = await toPdf(page, "print");
          const bad = offProblems(full, lang, neutral);
          if (neutral.length < 8) bad.push("LQPrint.NEUTRAL." + lang + " missing");
          assert(!bad.length, bad.join("; ") + " | " + full.slice(0, 300));
        });
        await check(`N3 ${tag} 80 mm receipt, include OFF: no typed text, no birth / partner date`, async () => {
          need();
          const all = outs.r80 = await toPdf(page, `LQPrint.print({ size: "80mm" })`, 3.15);
          const bad = offProblems(all, lang, "");
          assert(!bad.length, bad.join("; ") + " | " + all.slice(0, 300));
        });
        if (lang === "en") {
          await check(`N4 ${tag} every reading sentence without personal data (the modal "may" included) is on the full paper unchanged`, async () => {
            need();
            if (!full) throw new Error("no full print");
            const sents = await page.evaluate(() => {
              const t = [...document.querySelectorAll(".fa-section p, .fa-section li")].map(e => e.textContent.replace(/\s+/g, " ").trim()).join(" ");
              return [...new Set(t.split(/(?<=[.!?])\s+(?=[A-Z])/).filter(s => s.length >= 20 && /[.!?]$/.test(s) && !/\d|Somjaiqx|Manaqxtest|Tonkhaoqx|born|birth|partner/i.test(s) && !/\b(?:May|Sep|Sept|September)\b/.test(s)))];
            });
            assert(sents.length >= 5, "too few reading sentences to check: " + sents.length);
            const f = fold(full), miss = sents.filter(s => !f.includes(fold(s)));
            const may = sents.filter(s => /\bmay\b/.test(s));
            assert(!miss.length, `${miss.length} of ${sents.length} (${may.length} with "may") missing or changed: ` + S(miss.slice(0, 3)));
          });
        }
        await check(`N5 ${tag} include ON: the name prints, as before`, async () => {
          need();
          const all = outs.on = await toPdf(page, `LQPrint.print({ include: true })`);
          assert(fold(all).includes(NAME), "name not on paper with include ON | " + all.slice(0, 200));
        });
        await check(`N10 ${tag} derived chart values (entry 73), OFF: no exact degree, day / hour pillar, lagna, birth-year dates; weekday and animal year kept`, async () => {
          need();
          if (!outs.full || !outs.short || !outs.r80 || !outs.on) throw new Error("an earlier print is missing");
          const bad = [];
          for (const k of ["short", "full", "r80"]) {
            const t = outs[k], f = fold(t);
            if (/\d[.,]\d+\s*°/.test(t)) bad.push(k + ": exact degree " + t.match(/\d+[.,]\d+\s*°/)[0]);
            for (const w of DERIVED[lang]) if (f.includes(fold(w))) bad.push(k + ": " + w);
            const dd = fold(DERIVED_DATE[lang]).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            if (new RegExp(dd + "[0-9A-Za-z]").test(f)) bad.push(k + ": the birth year's Lunar New Year date");
          }
          const f = fold(outs.full);
          for (const ws of KEEP[lang]) if (!ws.some(w => f.includes(fold(w)))) bad.push("full: kept value missing " + ws.join(" / "));
          if (!/\d[.,]\d+\s*°/.test(outs.on)) bad.push("ON: the exact degree is not on paper (include ON prints as before)");
          assert(!bad.length, bad.join("; ") + " | " + outs.full.slice(0, 200));
        });
      } finally { if (page) await page.close(); }
      // N6 / N7: the fallback print view (fortune-print.js not loaded)
      let fb = null, fbErr = null;
      try { fb = await open(lang, true); } catch (e) { fbErr = e; }
      try {
        const fallback = async () => {
          if (fbErr) throw new Error("no result: " + fbErr.message);
          await notePrintDate(fb);
          await fb.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
          await sleep(300);
          const t = await fb.evaluate(() => { const pv = document.getElementById("lqPrint"); return pv ? pv.textContent.replace(/\s+/g, " ") : ""; });
          await notePrintDate(fb);
          await fb.evaluate(() => window.dispatchEvent(new Event("afterprint")));
          await sleep(300);
          assert(t.length > 0, "no fallback print view");
          return t;
        };
        await check(`N6 ${tag} fallback print view (print code not loaded), include OFF: nothing typed, no birth / partner date; the notice`, async () => {
          const t = await fallback();
          const bad = offProblems(t, lang, "");
          if (!fold(t).includes(fold(FALLBACK[lang]))) bad.push("no privacy notice");
          assert(!bad.length, bad.join("; ") + " | " + t.slice(0, 300));
        });
        await check(`N7 ${tag} fallback print view, include ON: the screen copy as before (the name is in it)`, async () => {
          if (fbErr) throw new Error("no result: " + fbErr.message);
          await fb.evaluate(() => { const i = document.querySelector("[data-lq-sp-opt] input"); if (i && !i.checked) i.click(); });
          const t = await fallback();
          assert(fold(t).includes(NAME), "name not in the fallback view with include ON | " + t.slice(0, 200));
          assert(!fold(t).includes(fold(FALLBACK[lang])), "the OFF notice with include ON");
        });
      } finally { if (fb) await fb.close(); }
    }
    // N8: the numbers page, every typed mode (synthetic values)
    const NUM = [["phone", "nmPhone", "0891112233"], ["plate", "nmPlate", "1กข2345"], ["house", "nmHouse", "99/1"], ["account", "nmAcct", "4589"], ["name", "nmName", "สมใจ"]];
    for (const [tab, id, val] of NUM) {
      await check(`N8 [numbers/th/${tab}] full A4, include OFF: the typed value in no form on paper (strip, pairs, letters); ON prints it`, async () => {
        const page = await browser.newPage(null, { initScripts: [`try { localStorage.setItem("lq-lang", "th"); } catch (e) {}`, STUBS] });
        try {
          await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
          await page.goto(`${base}/numbers.html?nosw`);
          await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === "th"`, 10000);
          await sleep(400);
          await page.evaluate(t => document.querySelector('.nm-tab[data-tab="' + t + '"]').click(), tab);
          await page.evaluate(setSel(id, val));
          await page.evaluate(() => document.getElementById("nmGo").click());
          await page.waitFor(`!document.getElementById("nmResult").hidden && document.getElementById("nmStrip").textContent.trim().length > 0`, 15000);
          await page.waitFor(`!!window.LQShare`, 8000);
          await page.evaluate(() => window.LQShare.printReady());
          await page.waitFor(`!!window.LQPrint`, 8000);
          const neutral = await page.evaluate(() => window.LQPrint.NEUTRAL.th);
          const off = await toPdf(page, `LQPrint.print({})`), f = fold(off), bad = [];
          const digits = val.replace(/\D+/g, "");
          if (f.includes(fold(val))) bad.push("typed value " + val);
          if (digits.length >= 3 && f.replace(/\D+/g, " ").split(" ").some(x => x.includes(digits))) bad.push("its digits " + digits);
          if (f.includes(fold("ตำแหน่ง"))) bad.push("digit positions (strip / pairs) on paper");
          if (tab === "name" && /ส\d{1,2}ม\d{1,2}/.test(f)) bad.push("name letters with their values");
          if (!f.includes(fold(neutral))) bad.push("no neutral line");
          assert(!bad.length, bad.join("; ") + " | " + off.slice(0, 300));
          const on = await toPdf(page, `LQPrint.print({ include: true })`);
          assert(fold(on).includes(fold(val)) || fold(on).replace(/\D+/g, "").includes(digits || "-"), "ON: the typed value is not on paper | " + on.slice(0, 200));
        } finally { await page.close(); }
      });
    }
    // N9: the horoscope numerology tab, Thai name; EN 1-character name
    for (const [lang, name] of [["th", "สมใจ"], ["en", "J"]]) {
      await check(`N9 [horoscope/${lang}] name "${name}" (numerology letters / 1 character), full A4 OFF: not on paper`, async () => {
        const page = await browser.newPage(null, { initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, STUBS] });
        try {
          await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
          await page.goto(`${base}/horoscope.html?nosw`);
          await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 10000);
          await sleep(400);
          await page.evaluate(setSel("hsName", name));
          await page.evaluate(setSel("hsDay", "15")); await page.evaluate(setSel("hsMonth", "5")); await page.evaluate(setSel("hsYear", "2533"));
          await page.evaluate(() => document.getElementById("hsGo").click()); await page.waitFor(sections(3), 20000);
          await page.waitFor(`!!window.LQShare`, 8000);
          await page.evaluate(() => window.LQShare.printReady());
          await page.waitFor(`!!window.LQPrint`, 8000);
          const off = await toPdf(page, `LQPrint.print({})`), f = fold(off), bad = [];
          if (lang === "th") {
            if (f.includes(fold(name))) bad.push("name");
            if (/ส\d{1,2}ม\d{1,2}/.test(f) || /ส\s*\d{1,2}\s*ม\s*\d{1,2}/.test(off)) bad.push("name letters with their values");
          } else if (/(?<![A-Za-z])J(?![A-Za-z])/.test(off)) bad.push("1-character name J");
          assert(!bad.length, bad.join("; ") + " | " + off.slice(0, 300));
        } finally { await page.close(); }
      });
    }
  } finally { await reader.close(); await browser.close(); }
}
