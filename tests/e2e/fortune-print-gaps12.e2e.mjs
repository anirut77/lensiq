// tests/e2e/fortune-print-gaps12.e2e.mjs — fortune-print relock12 (2026-12-04), the two leaks left open after relock10 (coordinator
// follow-up). Chrome, 375 px. Written before the fix; must fail on 0ef68a0a. "include personal details" OFF unless said.
//   M1  numbers, house number "9/5" (TH / EN / ZH): the merit guidance line ("ผลรวมเลข 14" / "digit sum 14" / "数字总和14", the digit
//       sum of the typed number, lensiq-merit-focus.js) is on no OFF paper (full A4, short A4, 80 mm) and not on the share card; the
//       ON paper still prints it; the line is still on screen
//   P1  palm v2 (TH / EN / ZH): the reading title "… · <nickname>" (#pv2ResTitle, palm-v2-ui.js): the nickname is in an element marked
//       data-lq-typed on screen; after the nickname field is cleared (so the text layer no longer knows the name) the print model of
//       the v2 result (LQPrint.fromDom, OFF) and the share-card text of that result (LQShare.model, OFF) hold no nickname; the ON
//       print model still does
// Synthetic inputs only (no person).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { assert } from "./cdp.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const SYNTH = readFileSync(join(here, "..", "fixtures", "palm-v2", "synth-hand.js"), "utf8");
const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const STUBS = `(() => { window.print = () => {}; })()`;
const setSel = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const SUM = { th: /ผลรวมเลข\s*14/, en: /digit sum 14/, zh: /数字总和\s*14/ };
const TAP_ORDER = ["wrist", "indexBase", "pinkyBase", "indexTip", "middleTip", "ringTip", "pinkyTip"];
const NICK = "ทองดีqx";

const COLLECT = `(async () => {
  for (let i = 0; i < 80 && !window.LQShare; i++) await new Promise(r => setTimeout(r, 100));
  await window.LQShare.printReady();
  const txt = pv => { if (!pv) return ""; const c = pv.cloneNode(true); c.querySelectorAll("style").forEach(s => s.remove()); return c.textContent.replace(/\\s+/g, " "); };
  const out = {};
  for (const [k, o] of [["a4", { include: false }], ["short", { include: false, short: true }], ["r80", { include: false, size: "80mm" }], ["on", { include: true }]]) {
    let pv = null; try { pv = window.LQPrint.build(o); } catch (e) { out[k + "Err"] = String(e); }
    out[k] = txt(pv); window.LQPrint.unmount();
  }
  try { out.card = window.LQShare.model(window.LQShare.resultFor(null), false).text; } catch (e) { out.card = "ERR " + e.message; }
  out.screen = (document.querySelector(".lq-merit-focus") || {}).textContent || "";
  return out;
})()`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  const open = async (p, lang, extra, q) => {
    const page = await browser.newPage(null, { initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`].concat(extra || [], [STUBS]) });
    await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
    await page.goto(`${base}/${p}.html${q || "?nosw"}`);
    await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
    await sleep(500);
    return page;
  };
  try {
    for (const lang of ["th", "en", "zh"]) {
      await check(`M1 [numbers/${lang}] house 9/5: the merit line "digit sum 14" is on no OFF paper and not on the card; ON prints it`, async () => {
        const page = await open("numbers", lang);
        try {
          await page.evaluate(() => document.querySelector('.nm-tab[data-tab="house"]').click());
          await sleep(300); await page.evaluate(setSel("nmHouse", "9/5")); await page.evaluate(() => document.getElementById("nmGo").click());
          await page.waitFor(sections(2), 20000);
          await page.waitFor(`/\\d/.test((document.querySelector(".lq-merit-focus") || {}).textContent || "")`, 20000);
          const o = await page.evaluate(COLLECT);
          const bad = [];
          if (!SUM[lang].test(o.screen)) bad.push("screen: no sum line: " + o.screen);
          for (const k of ["a4", "short", "r80", "card"]) { const m = SUM[lang].exec(o[k] || ""); if (m) bad.push(`${k}: …${o[k].slice(Math.max(0, m.index - 40), m.index + 30)}…`); }
          if (!SUM[lang].test(o.on)) bad.push("ON: sum line not printed");
          assert(!bad.length, bad.join("; "));
        } finally { await page.close(); }
      });
    }
    for (const lang of ["th", "en", "zh"]) {
      await check(`P1 [palm v2/${lang}] the nickname in the reading title is marked data-lq-typed; OFF print model and card text of the v2 result hold no nickname`, async () => {
        const page = await open("palm", lang, [SYNTH, "window.LENSIQ_PALM_V2 = true;"], "?cpu&nosw");
        try {
          await page.waitFor(`!!(window.__palmV2 && window.__palmV2.ready)`, 15000);
          await page.evaluate(setSel("plNick", NICK));
          const taps = await page.evaluate(async () => {
            const h = window.PalmSynth.synthHand({ seed: 3, lines: ["heart", "head", "life", "fate"] }), c = document.createElement("canvas"); c.width = h.w; c.height = h.h;
            c.getContext("2d").putImageData(new ImageData(h.rgba, h.w, h.h), 0, 0);
            await window.__palmV2.useImage(c.toDataURL("image/png"));
            return h.taps;
          });
          for (const k of TAP_ORDER) {
            const p = await page.evaluate(q => window.__palmV2.imgToClient(q), taps[k]);
            for (const type of ["mousePressed", "mouseReleased"]) await page.send("Input.dispatchMouseEvent", { type, x: p[0], y: p[1], button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, pointerType: "mouse" });
            await sleep(60);
          }
          await page.waitFor(`document.querySelectorAll("#pv2List [data-line]").length === 10 && !window.__palmV2.busy`, 30000);
          await page.evaluate(() => { const e = document.getElementById("pv2Read"); e.scrollIntoView({ block: "center" }); e.click(); });
          await page.waitFor(`(() => { const r = document.getElementById("pv2Result"); return r && !r.hidden && document.getElementById("pv2Reading").textContent.trim().length > 20; })()`, 10000);
          const o = await page.evaluate(async nick => {
            for (let i = 0; i < 80 && !window.LQShare; i++) await new Promise(r => setTimeout(r, 100));
            await window.LQShare.printReady();
            const t = document.getElementById("pv2ResTitle"), out = { title: t.textContent, marked: [...t.querySelectorAll("[data-lq-typed]")].some(x => x.textContent.includes(nick)) };
            const e = document.getElementById("plNick"); e.value = ""; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true }));
            const res = document.getElementById("pv2Result"), per = window.LQShare.personal();
            const m = inc => JSON.stringify(window.LQPrint.fromDom(res, { lang: document.documentElement.lang.slice(0, 2), page: "palm", include: inc, personal: per }));
            out.off = m(false); out.on = m(true);
            try { out.card = window.LQShare.model({ root: "#pv2Result" }, false).text; } catch (err) { out.card = "ERR " + err.message; }
            return out;
          }, NICK);
          const bad = [];
          if (!o.title.includes(NICK)) bad.push("screen title lost the nickname: " + o.title);
          if (!o.marked) bad.push("nickname not inside [data-lq-typed]: " + o.title);
          if (o.off.includes(NICK)) bad.push("OFF print model holds the nickname");
          if (String(o.card).includes(NICK)) bad.push("card: " + o.card);
          if (!o.on.includes(NICK)) bad.push("ON print model lost the nickname");
          assert(!bad.length, bad.join("; "));
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
