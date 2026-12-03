// tests/e2e/fortune-element-words.e2e.mjs — owner inbox entry 47 item 5 (approved, entry 54): the element balance in words on the
// palm and face-reading result card and on paper, Chrome. Written before the change (pure half: tests/unit/fortune-element-words.test.js).
//   W3  palm / face reading x TH / EN / ZH: the card's balance line (#plElPct / #frElPct) has no number and no "%", is in the page
//       language, and the printed figure headline (the full A4 and the short A4) has no "<n>%"
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const SCRIPT = { th: /[\u0E00-\u0E7F]/, en: /^[A-Za-z][\x20-\x7E]*$/, zh: /[\u4E00-\u9FFF]/ };
const STUBS = `(() => { window.__sp = { printed: 0 }; window.print = () => { window.__sp.printed++; }; })()`;
const detScript = `(() => { window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" }; window.__dets = []; window.__LQ_FAKE_DET = () => window.__dets.map(d => Object.assign({}, d)); })();`;
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const setSel = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const fold = s => String(s).normalize("NFKC").replace(/[\sัิ-ฺ็-๎]+/g, "");
const READ = {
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

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  try {
    for (const p of ["palm", "faceread"]) for (const lang of ["th", "en", "zh"]) {
      await check(`W3 [${p}/${lang}] the element balance in words on the card and on paper`, async () => {
        const page = await browser.newPage(null, { initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`, STUBS, fakeCams, detScript] });
        try {
          await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
          await page.goto(`${base}/${p}.html?cpu&fakedet&nosw`);
          await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 10000);
          await sleep(500);
          await READ[p](page);
          await page.evaluate(() => window.LQShare.printReady()); await page.waitFor(`!!window.LQPrint`, 8000);
          const id = p === "palm" ? "plElPct" : "frElPct";
          const card = await page.evaluate(i => document.getElementById(i).textContent.trim(), id);
          const heads = await page.evaluate(() => { const out = [];
            for (const o of [{}, { short: true }]) { window.LQPrint.build(o); const h = document.querySelector("#lqPrint .lqp-fig-head"); out.push(h ? h.textContent : ""); window.LQPrint.unmount(); }
            return out; });
          const bad = [];
          if (!card || /\d|%/.test(card)) bad.push("card: " + card);
          if (card && !SCRIPT[lang].test(card)) bad.push("card not in " + lang + ": " + card);
          heads.forEach((h, i) => { if (!h) bad.push("no figure headline " + i); if (/\d\s*%/.test(h)) bad.push("paper " + (i ? "short" : "full") + ": " + h); });
          assert(!bad.length, bad.join(" | "));
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
