// tests/e2e/fortune-print-short.e2e.mjs — A4 short print ("ฉบับย่อ", owner channel entry 39 item 3), Design A, Chrome.
// Written before the build. The page's own print button [data-lq-sp="print"] still prints the FULL report (locked R2 / P1 / S5 /
// entry27 press it and stay byte-identical); the NEW control [data-lq-sp="print-short"] (horoscope / palm / faceread) prints:
//   H1  a visible short control with the result, labelled in the page language (the locked S1 rule), next to the print button,
//       which now reads as the full version
//   H2  A4 PDF of the short report: 1-3 pages; it holds a summary, the main reading (at least 3 group headings of the screen),
//       the plan heading, the belief notice (the disclaimer line) and the "full version" line; the full print is longer
//   H3  privacy with "include" OFF (horoscope, birth 15 Aug 2533): no birth year (BE / CE), no "15 สิงหาคม" / "15 August" /
//       "August 15" / "8月15日" / "15 ส.ค.", no era word without its year
//   H4  no web address on paper; LENSIQ and today's date on every page (entry27 Q6 rule)
//   H5  face / palm: the figure is the neutral drawing (photo OFF by default: a PNG, never a JPEG photo)
//   H6  no http / https / ws request from the tap to the end of the PDF
//   H7  clean print view: no control text (share / print / short / include labels) and no site menu on paper; every colour
//       swatch and icon in the report has a text label
//   H3b with a name, a typed text (name-number field) and a partner (name, 20 Sep 2535) entered, "include" OFF: none of them on
//       the short paper (no partner year BE / CE, no partner day-month)
//   H8  crisis state: the short control was visible before and is not after, a click on it prints nothing, LQShare.print({ short:
//       true }) and LQPrint.print({ short: true }) refuse, no report in the page; a beforeprint (Ctrl+P) puts no report in the page
// Synthetic inputs only (birth 15 Aug 2533; the face / palm pages read the synthetic test camera, no person).
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const SCRIPT = { th: "[\\u0E00-\\u0E7F]", en: "^[A-Za-z][\\x20-\\x7E]*$", zh: "[\\u4E00-\\u9FFF]" };
const LINE = {
  th: "เป็นหลักโหราศาสตร์ ซึ่งเป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณ",
  en: "Based on astrological principles, which are a matter of personal belief. Please use your own judgement.",
  zh: "基于命理学原则，属个人信仰，请自行判断。",
};
// RE-LOCK (owner inbox entry 54, item 3 of entry 47): the palm and face-reading pages name their own school instead of astrology.
// On those two pages only this exact line counts, and the astrology line must not be shown there; every other page is unchanged.
const SCHOOL = {
  palm: { th: "เป็นหลักตำราลายมือ ซึ่งเป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณ",
    en: "Based on palm-reading principles, which are a matter of personal belief. Please use your own judgement.",
    zh: "基于手相学原则，属个人信仰，请自行判断。" },
  faceread: { th: "เป็นหลักตำราโหงวเฮ้ง ซึ่งเป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณ",
    en: "Based on face-reading principles, which are a matter of personal belief. Please use your own judgement.",
    zh: "基于面相学原则，属个人信仰，请自行判断。" },
};
const lineOf = (p, lang) => (SCHOOL[p] || LINE)[lang];
const NAME3 = "Somjaiqx", TYPED3 = "Manaqxtest", PNAME3 = "Tonkhaoqx";
const URLISH = /https?:|:\/\/|localhost|127\.0\.0\.1|github\.io|\.html\b|www\./i;
const NETWORK = /^(?:https?|wss?):/i;
const STUBS = `(() => { window.__sp = { printed: 0 }; window.print = () => { window.__sp.printed++; }; })()`;
const detScript = `(() => { window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" }; window.__dets = []; window.__LQ_FAKE_DET = () => window.__dets.map(d => Object.assign({}, d)); })();`;
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const setSel = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;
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
    for (let i = 1; i <= pdf.numPages; i++) { const pg = await pdf.getPage(i), tc = await pg.getTextContent(); out.push(tc.items.map(x => x.str).join(" ")); }
    return out;
  }, b64);
}
const VIS = `const vis = e => { if (!e || !e.isConnected) return false; const cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden") return false;
  for (let a = e; a; a = a.parentElement) { if (a.hidden) return false; const c = getComputedStyle(a); if (c.display === "none" || c.visibility === "hidden" || c.opacity === "0") return false; }
  const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };`;
const CONTROLS = `(() => { ${VIS}
  const t = k => [...document.querySelectorAll('[data-lq-sp="' + k + '"]')].filter(vis).map(b => b.textContent.trim());
  // the whole option label (a Thai label is wrapped word by word in spans by the line-wrap code: a single word is not the label)
  const opt = [...document.querySelectorAll("[data-lq-sp-opt], [data-lq-sp-photo]")].map(s => s.textContent.trim());
  return { short: t("print-short"), print: t("print"), share: t("share"), opt };
})()`;
// the screen's group headings of the reading (what the short report must take its main reading from)
const SCREEN_HEADS = `(() => [...document.querySelectorAll(".fa-section h2, .fa-section h3, .fa-section summary, .fa-section .fa-h")]
  .map(h => h.textContent.replace(/\\s+/g, " ").trim()).filter(Boolean))()`;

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
    await sleep(200);
    return page;
  };
  const printPdf = async (page, kind) => {
    const n0 = page.requests.length;
    const clicked = await page.evaluate(k => {
      window.__sp.printed = 0;
      const b = [...document.querySelectorAll('[data-lq-sp="' + k + '"]')].find(x => x.offsetParent);
      if (!b) return false; b.click(); return true;
    }, kind);
    assert(clicked, "no visible " + kind + " control");
    await page.waitFor(`window.__sp.printed === 1 && !!document.querySelector("#lqPrint.lqp")`, 5000);
    await page.send("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(300);
    const dom = await page.evaluate(() => {
      const pv = document.getElementById("lqPrint"), im = pv && pv.querySelector(".lqp-photofig img");
      const lab = e => { const p = e.parentElement; return !!p && (p.textContent || "").replace(/\s+/g, " ").trim().length > 0; };
      const unl = [];
      for (const e of pv.querySelectorAll("[style*=background], .lqp-chip")) if (!lab(e)) unl.push(e.outerHTML.slice(0, 80));
      for (const s of pv.querySelectorAll("svg")) if (!s.closest(".lqp-mark") && !lab(s)) unl.push(s.outerHTML.slice(0, 80));
      const today = window.LQShare.dateText(new Date(), document.documentElement.lang.slice(0, 2));
      return { fig: im ? im.getAttribute("src").slice(0, 22) : "", unl, today, heads: [...pv.querySelectorAll("[data-lqp-h]")].map(h => h.textContent.trim()) };
    });
    const pdf = await page.send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true, paperWidth: 8.27, paperHeight: 11.69 });
    const net = page.requests.slice(n0).map(q => q.url).filter(u => NETWORK.test(u));
    await page.send("Emulation.setEmulatedMedia", { media: "" });
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await sleep(300);
    return { pages: await pdfRead(reader, pdf.data), dom, net };
  };
  try {
    await reader.goto(`${base}/converter.html?nosw`);
    await reader.waitFor(`!!window.pdfjsLib`, 10000);
    for (const p of ["horoscope", "palm", "faceread"]) for (const lang of ["th", "en", "zh"]) {
      const tag = `[${p}/${lang}]`;
      let page = null, err = null;
      try { page = await open(p, lang); } catch (e) { err = e; }
      const need = () => { if (err) throw new Error("no result / print module: " + err.message); };
      try {
        await check(`H1 ${tag} a visible short-print control in the page language; the print button reads as the full version`, async () => {
          need();
          const c = await page.evaluate(CONTROLS), re = new RegExp(SCRIPT[lang]);
          assert(c.short.length === 1 && c.print.length >= 1, "controls " + S(c));
          for (const t of c.short.concat(c.print)) assert(re.test(t), `label not in ${lang}: ${t}`);
          assert(c.short[0] !== c.print[0], "short and full have the same label: " + S(c));
        });
        let short = null;
        await check(`H2-H7 ${tag} short A4: 1-3 pages, summary + main reading + plan + belief notice + full-version line; private; clean; no requests`, async () => {
          need();
          const screen = await page.evaluate(SCREEN_HEADS);
          const ctl = await page.evaluate(CONTROLS);
          short = await printPdf(page, "print-short");
          const all = short.pages.join(" "), f = fold(all), bad = [];
          if (!(short.pages.length >= 1 && short.pages.length <= 3)) bad.push("H2 pages " + short.pages.length);
          if (!f.includes(fold(lineOf(p, lang)))) bad.push("H2 belief notice missing");
          if (SCHOOL[p] && f.includes(fold(LINE[lang]))) bad.push("H2 astrology line on the " + p + " paper");
          const more = { th: "ฉบับเต็ม", en: "full", zh: "完整" }[lang];
          if (!f.toLowerCase().includes(fold(more).toLowerCase())) bad.push("H2 full-version line missing");
          const onPaper = screen.filter(h => f.includes(fold(h)));
          if (new Set(onPaper).size < 3) bad.push("H2 main reading: only " + S([...new Set(onPaper)]) + " of the screen's group headings");
          if (short.dom.heads.length < 4) bad.push("H2 headings on paper " + S(short.dom.heads));
          // H3
          if (p === "horoscope") {
            for (const y of ["2533", "1990"]) if (f.includes(y)) bad.push("H3 year " + y);
            // the sign's fixed range beside its label is not the birth date (verdict C); only that exact string is set aside
            const g = ["ช่วงโดยประมาณ15ก.ค.–15ส.ค.", "approx.dates15Jul–15Aug", "大约日期7月15日–8月15日"].reduce((x, r) => x.split(fold(r)).join(" "), f);
            for (const d of ["15สิงหาคม", "15ส.ค.", "15August", "August15", "15Aug", "Aug15", "8月15日"]) if (g.includes(d)) bad.push("H3 birth day-month " + d);
            if (/(?:พ\.ศ\.|ค\.ศ\.)(?!\d)/.test(g)) bad.push("H3 era word without its year");
          }
          // H4
          short.pages.forEach((x, i) => {
            if (URLISH.test(x)) bad.push(`H4 page ${i + 1}: address ${(URLISH.exec(x) || [])[0]}`);
            if (!fold(x).includes("LENSIQ")) bad.push(`H4 page ${i + 1}: no LENSIQ`);
            if (!fold(x).includes(fold(short.dom.today))) bad.push(`H4 page ${i + 1}: no date`);
          });
          // H5
          if (p !== "horoscope" && !/^data:image\/png/.test(short.dom.fig)) bad.push("H5 figure is not the neutral drawing (photo OFF): " + short.dom.fig);
          // H6
          if (short.net.length) bad.push("H6 requests while printing: " + short.net.slice(0, 3).join(", "));
          // H7
          for (const t of ctl.short.concat(ctl.print, ctl.share, ctl.opt)) if (t && f.includes(fold(t)) && fold(t).length > 3) bad.push("H7 control text on paper: " + t);
          if (short.dom.unl.length) bad.push("H7 swatch / icon without a label: " + short.dom.unl.slice(0, 2).join(" "));
          assert(!bad.length, bad.join("; ") + " | " + all.slice(0, 200));
        });
        await check(`H2 ${tag} the print button still prints the full report (longer than the short one)`, async () => {
          need();
          if (!short) throw new Error("no short print");
          const full = await printPdf(page, "print");
          assert(full.pages.length > short.pages.length && fold(full.pages.join(" ")).length > fold(short.pages.join(" ")).length * 1.3,
            `full ${full.pages.length} pages vs short ${short.pages.length}`);
        });
        await check(`H8 ${tag} crisis: the short control is hidden, prints nothing and refuses`, async () => {
          need();
          const before = await page.evaluate(`(() => { ${VIS} const b = document.querySelector('[data-lq-sp="print-short"]'); return !!b && vis(b); })()`);
          assert(before, "the short control was not visible before the crisis state, so hiding it proves nothing");
          await page.evaluate(() => window.LQFortuneCrisis.setActive(document));
          await sleep(300);
          const c = await page.evaluate(`(() => { ${VIS}
            window.__sp.printed = 0;
            const b = document.querySelector('[data-lq-sp="print-short"]');
            const shown = !!b && vis(b);
            if (b) b.click();
            const a = window.LQShare.print({ short: true }), p = window.LQPrint.print({ short: true });
            return { shown, a, p, printed: window.__sp.printed, pv: !!document.querySelector("#lqPrint.lqp") };
          })()`);
          assert(!c.shown && c.a === false && c.p === false && c.printed === 0 && !c.pv, "crisis: " + S(c));
          // the browser's own print (Ctrl+P / menu) fires beforeprint: in crisis no report is put in the page for it
          await page.evaluate(() => { window.__sp.printed = 0; window.dispatchEvent(new Event("beforeprint")); });
          await sleep(300);
          const k = await page.evaluate(() => ({ printed: window.__sp.printed, pv: !!document.querySelector("#lqPrint.lqp"),
            txt: (document.getElementById("lqPrint") || { textContent: "" }).textContent.trim().length }));
          await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
          assert(k.printed === 0 && !k.pv && k.txt === 0, "crisis beforeprint: " + S(k));
        });
      } finally { if (page) await page.close(); }
    }
    // H3b: a name, a typed text and a partner (name + birth date) on the horoscope page; "include" stays OFF (its default)
    for (const lang of ["th", "en", "zh"]) {
      const tag = `[horoscope/${lang}]`;
      await check(`H3b ${tag} short A4, include OFF: no name, no typed text, no partner name / year / birth date`, async () => {
        const page = await browser.newPage(null, { initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, STUBS] });
        try {
          await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
          await page.goto(`${base}/horoscope.html?nosw`);
          await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 10000);
          await sleep(500);
          await page.evaluate(setSel("hsName", NAME3));
          await READ.horoscope(page);
          await page.waitFor(`!!document.getElementById("hsNameNum")`, 8000);
          await page.evaluate(setSel("hsNameNum", TYPED3));
          await page.evaluate(setSel("hsPName", PNAME3));
          await page.evaluate(setSel("hsPDay", "20")); await page.evaluate(setSel("hsPMonth", "9")); await page.evaluate(setSel("hsPYear", "2535"));
          await page.evaluate(() => document.getElementById("hsPartner").requestSubmit());
          await page.waitFor(`document.getElementById("hsCompat").textContent.trim().length > 20`, 10000);
          await page.waitFor(`!!window.LQShare && [...document.querySelectorAll('[data-lq-sp="print-short"]')].some(b => b.offsetParent)`, 5000);
          await page.evaluate(() => window.LQShare.printReady());
          await page.waitFor(`!!window.LQPrint`, 8000);
          const inc = await page.evaluate(() => [...document.querySelectorAll("[data-lq-sp-opt] input")].map(i => i.checked));
          assert(!inc.some(Boolean), "include is not OFF: " + S(inc));
          const r = await printPdf(page, "print-short"), all = r.pages.join(" "), f = fold(all), bad = [];
          for (const v of [NAME3, TYPED3, PNAME3]) if (f.toLowerCase().includes(fold(v).toLowerCase())) bad.push("typed / name " + v);
          for (const y of ["2533", "1990", "2535", "1992"]) if (f.includes(y)) bad.push("year " + y);
          for (const d of ["20กันยายน", "20ก.ย.", "20September", "September20", "20Sep", "Sep20", "9月20日"]) if (f.includes(d)) bad.push("partner day-month " + d);
          assert(!bad.length, bad.join("; ") + " | " + all.slice(0, 200));
        } finally { await page.close(); }
      });
    }
  } finally { await reader.close(); await browser.close(); }
}
