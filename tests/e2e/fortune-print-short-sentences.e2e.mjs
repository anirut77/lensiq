// tests/e2e/fortune-print-short-sentences.e2e.mjs — A4 short print, owner inbox entry 47 items 1, 2 and 4, Chrome. Written before
// the fix (the pure half: tests/unit/fortune-print-short-sentences.test.js). A new no-truncation check for the short paper; the locked
// probes are not touched. For TH / EN / ZH on every page that prints the short paper (the page map's shortPrint: horoscope, palm,
// face reading), with the synthetic inputs of fortune-print-short.e2e.mjs:
//   S1  every printed paragraph and list item of the short report (summary, main reading, plan) ends at a sentence end: it is a
//       whole paragraph / item of the full report, that unit without its lead-in clause, or its start up to a sentence mark
//       (. ! ? 。！？); nothing ends in "…" (the palm defect: "การงาน: … มือธาตุน้ำตีความได้ว่าในทีม", the owner's Q2); and it is not a
//       part of a screen paragraph: the screen folds a long paragraph into parts at a space (fortune-read.js, data-lq-para), and
//       the full report prints the parts as they are, so the check also reads the screen's paragraphs whole
//   S2  no printed paragraph ends in a lead-in: TH "ดังนี้" / "ต่อไปนี้" / ":" / a last phrase "สำหรับ…" / a bare connective; EN "as
//       follows" / "the following" / ":" / "and" / "but" / "with"; ZH "如下" / "以下" / "：" (horoscope "ความรัก: … มีจุดที่ควรรู้ดังนี้")
//   S3  the belief notice is in the report once (the footer), not again as a paragraph
//   S4  (Fable G3) no paragraph of the result that is not the reading's own (a disclaimer, the pointer to the beliefs picker "เลือก
//       ความเชื่อของคุณ…", a page note) fills a slot of the short paper
//   S5  (Fable G3) the summary's sentence is not printed again under "ภาพรวม"
//   S6  (owner inbox entry 54) the short summary keeps the label of the screen's first summary point ("เด่นที่สุด"); a list item's
//       bold label is not part of its sentence for S1-S5 (both reports are read the same way)
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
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
// the report's units: paragraphs and list items of the body (figure, footer and the closing "full version" line left out)
const UNITS = `(() => { const pv = document.getElementById("lqPrint"); if (!pv) return null;
  const t = e => { const c = e.cloneNode(true); c.querySelectorAll(".lqp-belief-i, .lqp-sw, .lqp-sws, [class*=lqp-sw]" + (e.tagName === "LI" ? ", :scope > b" : "")).forEach(x => x.remove());
    return c.textContent.replace(/\\s+/g, " ").trim(); };
  const body = pv.querySelector(".lqp-body");
  const els = [...body.querySelectorAll("section p.lqp-p, section li")].filter(e => !e.closest(".lqp-photofig") && t(e));
  return { units: els.map(t), kinds: els.map(e => e.tagName),
    lines: [...pv.querySelectorAll("p.lqp-line")].length, sumLabel: ((body.querySelector("section li > b") || {}).textContent || "").trim(), all: pv.textContent.replace(/\\s+/g, " ") }; })()`;
// the screen's paragraphs, whole: fortune-read.js folds a long paragraph into parts (data-lq-para); joined again with SEP
const SCREEN_PARAS = `(() => { const sep = (document.documentElement.lang || "th").startsWith("zh") ? "" : " ", out = [];
  let last = null, cur = null;
  for (const p of document.querySelectorAll(".fa-section p[data-lq-para]")) {
    const sec = p.closest(".fa-section"), k = p.getAttribute("data-lq-para");
    if (cur && last && last.sec === sec && last.k === k) cur.t += sep + p.textContent.trim(); else { cur = { t: p.textContent.trim() }; out.push(cur); }
    last = { sec, k };
  }
  // the summary's key points are whole elements of their own (a clause of the reading, quoted): not parts of a paragraph
  const keys = [...document.querySelectorAll(".fa-summary li")].map(li => { const c = li.cloneNode(true); c.querySelectorAll("b").forEach(b => b.remove()); return c.textContent.trim(); });
  // S4: paragraphs of the result that are not the reading's own (a disclaimer, a pointer to a control, a page note)
  const r = window.LQShare.resultFor(null), root = r && document.querySelector(r.printRoot || r.root);
  const other = root ? [...root.querySelectorAll("p")].filter(p => !p.hasAttribute("data-lq-para") && !p.closest(".fa-summary, .fa-plan, .lq-advice, figure, figcaption"))
    .map(p => p.textContent.replace(/\\s+/g, " ").trim()).filter(t => t.length >= 20) : [];
  return { paras: out.map(x => x.t.replace(/\\s+/g, " ")), keys, other }; })()`;
const LEADIN = {
  th: [/(?:ดังนี้|ต่อไปนี้|[:：])$/, /(?:^|\s)(?:สำหรับ|เกี่ยวกับ|ในเรื่อง)\S*$/, /(?:และ|แต่|หรือ|กับ|ว่า|คือ|โดย|เพราะ|ซึ่ง)$/],
  en: [/(?:as follows|the following|below)[.:]?$/i, /[:：]$/, /\b(?:and|but|with|or)[.,]?$/i],
  zh: [/(?:如下|以下)[。：:，,]?$/, /[：:]$/],
};
const MARK = /[.!?。！？]$/;

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  const open = async (p, lang) => {
    const cam = p !== "horoscope";
    const page = await browser.newPage(null, { initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, STUBS].concat(cam ? [fakeCams, detScript] : []) });
    await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
    await page.goto(`${base}/${p}.html${cam ? "?cpu&fakedet&nosw" : "?nosw"}`);
    await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 10000);
    await sleep(500);
    await READ[p](page);
    await page.waitFor(`!!window.LQShare && [...document.querySelectorAll('[data-lq-sp="print-short"]')].some(b => b.offsetParent)`, 5000);
    await page.evaluate(() => window.LQShare.printReady());
    await page.waitFor(`!!window.LQPrint`, 8000);
    await sleep(200);
    return page;
  };
  try {
    for (const p of ["horoscope", "palm", "faceread"]) for (const lang of ["th", "en", "zh"]) {
      const tag = `[${p}/${lang}]`;
      await check(`S1-S3 ${tag} short A4: every paragraph whole or to a sentence end, no lead-in ending, the belief notice once`, async () => {
        const page = await open(p, lang);
        try {
          const bad0 = [];
          const more = await page.evaluate(() => window.LQPrint.RW[(document.documentElement.lang || "th").slice(0, 2)].moreA4);
          assert(await page.evaluate(() => !!window.LQPrint.build({ short: true })), "no short report");
          const short = await page.evaluate(UNITS);
          await page.evaluate(() => window.LQPrint.unmount());
          assert(await page.evaluate(() => !!window.LQPrint.build({})), "no full report");
          const full = await page.evaluate(UNITS);
          await page.evaluate(() => window.LQPrint.unmount());
          const scr = await page.evaluate(SCREEN_PARAS), paras = scr.paras.map(fold).filter(x => x.length > 20), keys = scr.keys.map(fold);
          if (!paras.length) bad0.push("no screen paragraph parts found (data-lq-para)");
          // the full report prints a folded screen paragraph as its parts: a whole paragraph is a run of consecutive full units
          const fu0 = full.units.map(fold), fu = fu0.slice(), bad = bad0;
          for (let i = 0; i < fu0.length; i++) for (let j = i + 1; j < Math.min(fu0.length, i + 8); j++) fu.push(fu0.slice(i, j + 1).join(""));
          const units = short.units.filter(u => u !== more), kinds = short.kinds.filter((k, i) => short.units[i] !== more);
          // a main unit printed without the summary's sentence (G3): whole when it stands right before or after that sentence
          const sumF = units.length ? fold(units[0]) : "\u0000";
          const besideSum = f => f !== sumF && paras.concat(fu).some(x => x.includes(f + sumF) || x.includes(sumF + f) || x.includes(sumF + "。" + f) || x.includes(sumF + "." + f));
          for (const [ui, u] of units.entries()) {
            const f = fold(u);
            if (besideSum(f)) { if (LEADIN[lang].some(r => r.test(u))) bad.push("S2 lead-in: " + u.slice(-50)); continue; }
            if (/…$/.test(u)) bad.push("S1 cut with …: " + u.slice(-50));
            else if (!(fu.includes(f) || fu.some(x => x.endsWith(f)) || (MARK.test(u) && fu.some(x => x.startsWith(f))))) bad.push("S1 cut mid-sentence: " + u.slice(-50));
            // a part of a screen paragraph (the fold's cut, e.g. "… มือธาตุน้ำตีความได้ว่าในทีม") is not a sentence end
            if (kinds[ui] === "P" && !MARK.test(u) && !keys.includes(f) && paras.some(x => x !== f && x.includes(f) && !x.endsWith(f))) bad.push("S1 a part of a screen paragraph: " + u.slice(-50));
            if (LEADIN[lang].some(r => r.test(u))) bad.push("S2 lead-in: " + u.slice(-50));
          }
          // S4 the main reading is the reading's own paragraphs only; S5 the summary's sentence is printed once
          const others = scr.other.map(fold).filter(x => x.length >= 12);
          for (const u of units) { const f = fold(u); const o = others.find(x => f.includes(x) || x.includes(f)); if (o) bad.push("S4 not the reading's own: " + u.slice(0, 50)); }
          if (units.length) { const sum = fold(units[0]), all = units.map(fold).join("|"); if (sum.length >= 12 && all.split(sum).length - 1 > 1) bad.push("S5 the summary is printed again: " + units[0].slice(0, 40)); }
          if (units.length < 4) bad.push("only " + units.length + " paragraphs: " + S(units.map(u => u.slice(0, 30))));
          if (short.lines !== 1) bad.push("S3 footer lines " + short.lines);
          const scrLabel = await page.evaluate(() => ((document.querySelector(".fa-summary li > b") || {}).textContent || "").trim());
          if (scrLabel && short.sumLabel !== scrLabel) bad.push("S6 summary label " + S(short.sumLabel) + " (screen " + S(scrLabel) + ")");
          const line = await page.evaluate(() => (document.querySelector(".lq-disc-line, [data-i18n='fortune.disc.line']") || {}).textContent || "");
          if (line.trim() && short.units.some(u => fold(u) === fold(line))) bad.push("S3 the belief notice is also a paragraph");
          assert(!bad.length, bad.join(" | "));
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
