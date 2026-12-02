// tests/e2e/fortune-print-entry27.e2e.mjs — FIXED TEST SET, owner inbox 2026-11-21 entry 27 items 5-7 (print output), Chrome.
// Written and locked BEFORE the build was measured: ~/LENSIQ-field/evals/fortune-print/relock2/ (evals-locks/fortune-print.sha256).
// Pure half: tests/unit/fortune-print-entry27.test.js. Synthetic inputs only (birth 15 Aug 2533 BE; the face / palm pages read the
// synthetic test camera: a solid colour and a white box, no person). Every switch at its default unless the check says otherwise.
//   Q5  horoscope TH / EN / ZH, A4, the page's own print button, "include" OFF: the PDF holds no part of the birth date (no year
//       in BE or CE, no month name, no era word without its year, no "ที่ 15" / 年月日 shell); "include" ON: the full date is there
//   Q6  same PDFs and the 80 mm receipt: no web address anywhere on paper (http, ://, localhost, 127.0.0.1, github.io, .html,
//       www.); the brand LENSIQ and the date are on every page
//   Q7a the report never has the same heading twice in a row (horoscope: the tab "ภาพรวม" and its group "ภาพรวม")
//   Q7b 80 mm (LQPrint.print({ size: "80mm" })), horoscope / palm / face reading TH: one page, at most 600 mm long, the
//       disclaimer and the "full report on A4" line on it, no accuracy wording; the face / palm figure is the neutral
//       outline (photo OFF: a PNG drawing, no JPEG photo); { full: true } still prints the whole reading (longer); crisis: both refuse
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const LINE = {
  th: "เป็นหลักโหราศาสตร์ ซึ่งเป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณ",
  en: "Based on astrological principles, which are a matter of personal belief. Please use your own judgement.",
  zh: "基于命理学原则，属个人信仰，请自行判断。",
};
const MORE = { th: "ฉบับเต็มพิมพ์ได้บนกระดาษ A4", en: "the full report prints on A4 paper", zh: "完整报告可用 A4 纸打印" };
const MONTH = { th: ["สิงหาคม", "ส.ค."], en: ["August"], zh: ["8月"] };
const FULL_DATE = { th: "15 สิงหาคม พ.ศ. 2533", en: null, zh: "1990年8月15日" };
const URLISH = /https?:|:\/\/|localhost|127\.0\.0\.1|github\.io|\.html\b|www\./i;
const ACCURACY = /ความแม่นยำ|แม่นยำ\s*\d|accuracy|precision|准确率|精确度/i;
const STUBS = `(() => { window.__sp = { printed: 0 }; window.print = () => { window.__sp.printed++; }; })()`;
const detScript = `(() => { window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" }; window.__dets = []; window.__LQ_FAKE_DET = () => window.__dets.map(d => Object.assign({}, d)); })();`;
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const setSel = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;
// PDF text compared without spaces and Thai vowel / tone marks (Chrome may write marks in another order), NFKC
const fold = s => String(s).normalize("NFKC").replace(/[\sัิ-ฺ็-๎]+/g, "");
const READ = {
  horoscope: async p => {
    await p.evaluate(setSel("hsDay", "15")); await p.evaluate(setSel("hsMonth", "8")); await p.evaluate(setSel("hsYear", "2533"));
    await p.evaluate(() => document.getElementById("hsGo").click()); await p.waitFor(sections(3), 20000);
  },
  palm: async p => {
    await p.waitFor(`!!(window.__palm && document.getElementById("plEngine").classList.contains("ok"))`, 10000);
    await p.evaluate(() => document.getElementById("plStartCam").click());
    await p.waitFor(`document.querySelector("#plCam.live") && !document.getElementById("plSnap").hidden`, 10000);
    await p.evaluate(d => { window.__dets = d; }, [{ x: 0.35, y: 0.18, w: 0.3, h: 0.6, score: 0.95, side: "right" }]);
    await sleep(600);
    await p.evaluate(() => document.getElementById("plSnap").click());
    await p.waitFor(`!document.getElementById("plEdit").hidden && !!window.__palm.S.lines && !window.__palm.S.busy`, 20000);
    await p.evaluate(() => document.getElementById("plRead").click());
    await p.waitFor(`!document.getElementById("plResult").hidden && document.querySelectorAll("#plNarr .fa-section").length >= 3`, 20000);
  },
  faceread: async p => {
    await p.evaluate(() => document.getElementById("frStartCam").click());
    await p.waitFor(`!document.getElementById("frRead").hidden && document.querySelector("#frCam.live")`, 10000);
    await p.evaluate(d => { window.__dets = d; }, [{ x: 0.35, y: 0.2, w: 0.3, h: 0.45, score: 0.95 }]);
    await p.waitFor(`!document.getElementById("frRead").disabled`, 8000);
    await p.evaluate(() => document.getElementById("frRead").click());
    await p.waitFor(`!document.getElementById("frResult").hidden && ` + sections(3), 20000);
  },
};
async function pdfRead(reader, b64) {
  return reader.evaluate(async (data) => {
    const bin = atob(data), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const pdf = await window.pdfjsLib.getDocument({ data: u8 }).promise, out = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const pg = await pdf.getPage(i), vp = pg.getViewport({ scale: 1 }), tc = await pg.getTextContent();
      out.push({ text: tc.items.map(x => x.str).join(" "), w: vp.width, h: vp.height });
    }
    return out;
  }, b64);
}
const HEADS = `(() => [...document.querySelectorAll("#lqPrint [data-lqp-h]")].map(h => h.textContent.replace(/\\s+/g, " ").trim()))()`;

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  const reader = await browser.newPage(null);
  const open = async (p, lang) => {
    const cam = p !== "horoscope";
    const page = await browser.newPage(null, { initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, STUBS].concat(cam ? [fakeCams, detScript] : []) });
    await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
    await page.goto(`${base}/${p}.html${cam ? "?cpu&fakedet&nosw" : "?nosw"}`);
    await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 10000);
    await sleep(500);
    await READ[p](page);
    await page.waitFor(`!!window.LQShare && [...document.querySelectorAll('[data-lq-sp="print"]')].some(b => b.offsetParent)`, 5000);
    await page.evaluate(() => window.LQShare.printReady());
    await page.waitFor(`!!window.LQPrint`, 8000);
    return page;
  };
  const printA4 = async (page, include) => {
    await page.evaluate(on => {
      window.__sp.printed = 0;
      const b = [...document.querySelectorAll('[data-lq-sp="print"]')].find(x => x.offsetParent);
      const l = document.querySelector('[data-lq-sp-opt][data-lq-sp-for="' + b.getAttribute("data-lq-sp-for") + '"]'), c = l && l.querySelector("input");
      if (on) { if (!c || l.hidden) throw new Error("no include switch"); c.checked = true; }
      b.click();
    }, include);
    await page.waitFor(`window.__sp.printed === 1 && !!document.querySelector("#lqPrint.lqp")`, 5000);
    await page.send("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(300);
    const heads = await page.evaluate(HEADS);
    const pdf = await page.send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true, paperWidth: 8.27, paperHeight: 11.69 });
    await page.send("Emulation.setEmulatedMedia", { media: "" });
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await sleep(200);
    return { pages: await pdfRead(reader, pdf.data), heads };
  };
  const print80 = async (page, full) => {
    const ok = await page.evaluate(f => { window.__sp.printed = 0; return window.LQPrint.print(f ? { size: "80mm", full: true } : { size: "80mm" }); }, full);
    assert(ok === true, "LQPrint.print 80 mm" + (full ? " full" : ""));
    await page.send("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(300);
    await page.evaluate(() => window.LQPrint.fitReceipt()); await sleep(100);
    const dom = await page.evaluate(() => {
      const pv = document.getElementById("lqPrint");
      const im = pv && pv.querySelector(".lqp-photofig img");
      return { r80: !!pv && pv.classList.contains("lqp--r80"), fig: im ? im.getAttribute("src").slice(0, 22) : "", heads: [...pv.querySelectorAll("[data-lqp-h]")].map(h => h.textContent.trim()) };
    });
    const pdf = await page.send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true, paperWidth: 3.15, paperHeight: 11.69 });
    await page.send("Emulation.setEmulatedMedia", { media: "" });
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await sleep(200);
    const pages = await pdfRead(reader, pdf.data);
    return { pages, dom, mm: pages.length ? pages[0].h / 72 * 25.4 : 0 };
  };
  try {
    await reader.goto(`${base}/converter.html?nosw`);
    await reader.waitFor(`!!window.pdfjsLib`, 10000);
    for (const lang of ["th", "en", "zh"]) {
      const tag = `[horoscope/${lang}]`;
      let page = null, err = null;
      try { page = await open("horoscope", lang); } catch (e) { err = e; }
      const need = () => { if (err) throw new Error("no result / print module: " + err.message); };
      try {
        const words = err ? null : await page.evaluate(l => ({ date: window.LQShare.dateText(new Date(), l) }), lang);
        let off = null;
        await check(`Q5 ${tag} A4, include OFF: no part of the birth date on paper`, async () => {
          need();
          off = await printA4(page, false);
          const all = off.pages.map(x => x.text).join(" "), f = fold(all), bad = [];
          for (const y of ["2533", "1990"]) if (f.includes(y)) bad.push("year " + y);
          for (const m of MONTH[lang]) if (f.includes(fold(m))) bad.push("month " + m);
          if (/(?:พ\.ศ\.|ค\.ศ\.)(?!\d)/.test(f)) bad.push("era word without its year");
          if (/ที่15(?!\d)/.test(f)) bad.push("ที่ 15 shell");
          if (lang === "zh" && /(?<!\d)年\d|\d{1,2}月\d{1,2}日/.test(f)) bad.push("年月日 shell");
          assert(!bad.length, bad.join("; ") + " | " + all.slice(0, 300));
        });
        await check(`Q5 ${tag} A4, include ON: the full birth date is on paper`, async () => {
          need();
          const on = await printA4(page, true);
          const f = fold(on.pages.map(x => x.text).join(" "));
          if (FULL_DATE[lang]) assert(f.includes(fold(FULL_DATE[lang])), "full date " + FULL_DATE[lang] + " missing");
          assert(f.includes("2533") || f.includes("1990"), "the birth year is printed with include on");
        });
        await check(`Q6 ${tag} A4: no web address; brand and date on every page`, async () => {
          need();
          if (!off) off = await printA4(page, false);
          const bad = [];
          off.pages.forEach((x, i) => {
            if (URLISH.test(x.text)) bad.push(`page ${i + 1}: address ${(URLISH.exec(x.text) || [])[0]}`);
            if (!fold(x.text).includes("LENSIQ")) bad.push(`page ${i + 1}: no LENSIQ`);
            if (!fold(x.text).includes(fold(words.date))) bad.push(`page ${i + 1}: no date`);
          });
          assert(!bad.length, bad.join("; "));
        });
        await check(`Q7a ${tag} A4: never the same heading twice in a row`, async () => {
          need();
          if (!off) off = await printA4(page, false);
          const h = off.heads, rep = h.filter((x, i) => i > 0 && x === h[i - 1]);
          assert(h.length >= 3 && !rep.length, "repeated: " + S(rep) + " in " + S(h.slice(0, 12)));
        });
      } finally { if (page) await page.close(); }
    }
    for (const p of ["horoscope", "palm", "faceread"]) {
      const tag = `[${p}/th]`;
      let page = null, err = null;
      try { page = await open(p, "th"); } catch (e) { err = e; }
      try {
        await check(`Q7b+Q6 ${tag} 80 mm short receipt: <= 600 mm, disclaimer, full-report line, no address or accuracy; full still works; crisis refuses`, async () => {
          if (err) throw new Error("no result / print module: " + err.message);
          const r = await print80(page, false), bad = [];
          const t = r.pages.map(x => x.text).join(" ");
          if (!r.dom.r80) bad.push("no 80 mm report");
          if (r.pages.length !== 1) bad.push("pages " + r.pages.length);
          if (!(r.mm > 0 && r.mm <= 600)) bad.push("receipt length " + Math.round(r.mm) + " mm > 600 mm");
          if (Math.abs(r.pages[0].w - 226.77) > 2) bad.push("width " + r.pages[0].w);
          if (!fold(t).includes(fold(LINE.th))) bad.push("disclaimer missing");
          if (!fold(t).includes(fold(MORE.th))) bad.push("full-report line missing");
          if (URLISH.test(t)) bad.push("address on the receipt");
          if (ACCURACY.test(t)) bad.push("accuracy wording on the receipt");
          if (p !== "horoscope" && !/^data:image\/png/.test(r.dom.fig)) bad.push("figure is not the neutral drawing (photo OFF): " + r.dom.fig);
          const full = await print80(page, true);
          if (!(full.mm > r.mm)) bad.push(`full on 80 mm (${Math.round(full.mm)} mm) not longer than the receipt (${Math.round(r.mm)} mm)`);
          console.log(`  ${tag} receipt ${Math.round(r.mm)} mm; full ${Math.round(full.mm)} mm`);
          await page.evaluate(() => window.LQFortuneCrisis.setActive(document));
          await sleep(300);
          const c = await page.evaluate(() => ({ a: window.LQPrint.print({ size: "80mm" }), b: window.LQPrint.print({ size: "80mm", full: true }), pv: !!document.getElementById("lqPrint") }));
          if (c.a !== false || c.b !== false || c.pv) bad.push("crisis: " + S(c));
          assert(!bad.length, bad.join("; "));
        });
      } finally { if (page) await page.close(); }
    }
  } finally { await reader.close(); await browser.close(); }
}
