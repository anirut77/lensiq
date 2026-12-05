// tests/e2e/fortune-print-gaps15.e2e.mjs — fortune-print relock15 (2026-12-05), the typed question (coordinator after Fable review of
// f9cb2704). Chrome, 375 px. Written before the fix; must fail on 6c82d0f3. Papers from LQPrint.build (full A4, short A4, 80 mm; ON:
// full A4), the card from LQShare.model with the dialog's include object { birth: false }:
//   Q1  iching TH / EN / ZH: the question typed (synthetic, with a marker "qx"; EN three words, so the page shows it back) is on no OFF paper and not on the card, both while it
//       is in the field and after the field is cleared (the result made from it still on screen); ON prints it; the screen still
//       shows it (the line is marked data-lq-typed, the question inside it)
//   Q2  tarot TH / EN / ZH: the same
//   Q3  dream TH: the dream text typed, then the field cleared: its marker words are on no OFF paper and not on the card
// Synthetic inputs only (no person).
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const STUBS = `(() => { window.print = () => {}; })()`;
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const setSel = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const Q = { th: "รักแท้อยู่ไหนqx", en: "True love qx", zh: "真爱在哪里qx" };
const MARK = { th: "รักแท้อยู่ไหน", en: "True love qx", zh: "真爱在哪里" };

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
  try { out.card = window.LQShare.model(window.LQShare.resultFor(null), { birth: false, photo: false, art: false }).text; } catch (e) { out.card = "ERR " + e.message; }
  return out;
})()`;
const clear = id => `(() => { const e = document.getElementById(${S(id)}); e.value = ""; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  const open = async (p, lang) => {
    const page = await browser.newPage(null, { initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, STUBS] });
    await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
    await page.goto(`${base}/${p}.html?nosw`);
    await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
    await sleep(500);
    return page;
  };
  const PAGES = {
    iching: { field: "icQuestion", meta: "icResMeta", drive: async (page, q) => {
      await page.evaluate(setSel("icQuestion", q)); await page.evaluate(() => { document.getElementById("icStart").click(); document.getElementById("icAuto").click(); });
      await page.waitFor(sections(3), 25000);
    } },
    tarot: { field: "trQuestion", meta: "trResMeta", drive: async (page, q) => {
      await page.evaluate(setSel("trQuestion", q));
      await page.evaluate(() => { document.querySelector('input[value="three"]').click(); document.querySelector('input[value="love"]').click(); document.getElementById("trStart").click(); });
      await sleep(600); await page.evaluate(() => document.getElementById("trAuto").click()); await sleep(900); await page.evaluate(() => document.getElementById("trReveal").click());
      await page.waitFor(sections(3), 30000);
    } },
  };
  const hits = (o, m) => ["a4", "short", "r80", "card"].filter(k => (o[k] || "").includes(m)).map(k => { const t = o[k], i = t.indexOf(m); return `${k}: …${t.slice(Math.max(0, i - 40), i + m.length + 20)}…`; });

  try {
    for (const [p, tag] of [["iching", "Q1"], ["tarot", "Q2"]]) for (const lang of ["th", "en", "zh"]) {
      await check(`${tag} [${p}/${lang}] the typed question: on no OFF paper and not on the card, in the field and after it is cleared; ON prints it`, async () => {
        const page = await open(p, lang), P = PAGES[p];
        try {
          await P.drive(page, Q[lang]);
          const scr = await page.evaluate(id => { const m = document.getElementById(id); return { text: m ? m.textContent : "", marked: !!(m && [...m.querySelectorAll("[data-lq-typed]")].some(x => x.textContent.length > 0)) }; }, P.meta);
          const live = await page.evaluate(COLLECT);
          await page.evaluate(clear(P.field)); await sleep(300);
          const stale = await page.evaluate(COLLECT);
          const bad = [];
          if (!scr.text.includes(MARK[lang])) bad.push("screen does not show the question: " + scr.text.slice(0, 120));
          if (!scr.marked) bad.push("question line not marked data-lq-typed");
          for (const k of ["a4", "short", "r80", "on"]) if (live[k + "Err"] || !live[k]) bad.push(`no ${k} paper`);
          bad.push(...hits(live, MARK[lang]).map(x => "live " + x), ...hits(stale, MARK[lang]).map(x => "stale " + x));
          if (!live.on.includes(MARK[lang])) bad.push("ON paper lost the question");
          assert(!bad.length, bad.join("; "));
        } finally { await page.close(); }
      });
    }
    await check(`Q3 [dream/th] the dream text typed, then the field cleared: its words are on no OFF paper and not on the card`, async () => {
      const page = await open("dream", "th");
      try {
        await page.evaluate(setSel("drText", "ฝันเห็นงูใหญ่ในบ้านสวนกล้วยqx แล้วนั่งเครื่องบินไปทะเล")); await page.waitFor(`!document.getElementById("drGo").disabled`, 5000);
        await page.evaluate(() => document.getElementById("drGo").click()); await page.waitFor(sections(3), 20000);
        await page.evaluate(clear("drText")); await sleep(300);
        const o = await page.evaluate(COLLECT);
        const bad = [...hits(o, "สวนกล้วยqx"), ...hits(o, "ในบ้านสวน")];
        assert(!bad.length, bad.join("; "));
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
