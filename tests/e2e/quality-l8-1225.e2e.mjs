// tests/e2e/quality-l8-1225.e2e.mjs — FIXED TEST SET, lane L8 (owner entry 211), on main 2e6cd963. Written and locked
// (~/LENSIQ-field/evals/quality-l8-1225/, evals-locks/quality-l8-1225.sha256) BEFORE the CSS change. Headless Chrome, Thai.
// A container that the page's script fills must already have (about) its final height before that script has run, so the form below it
// does not jump on a slow phone. "Before" is the page with script execution switched off in the browser (no timing involved).
//   L1 per page (dream, zodiac, iching, luckycolor, report, booth, neuro, photobooth) at 360 / 390 / 1280 px: the height with scripts
//      off is within 24 px (one line of text) of the height once filled, and the filled container keeps no reserved height
//   L2 insights at 390 px: with scripts off the data card starts below the first screen; once the page has run, exactly one of
//      "no data" / dashboard is shown and the data card has its normal margin
//   L3 photobooth at 360 / 390 px: no background tile label is wider than its tile
//   L4 no horizontal overflow on these pages at 360 / 390 px
import { assert } from "./cdp.mjs";
import { sleep } from "./crisis-escape-guard-kit.mjs";

const S = JSON.stringify;
const PAGES = [["dream.html", "#drPopular"], ["zodiac.html", "#zdAnimals"], ["iching.html", "#icTopics"], ["luckycolor.html", "#recBox"],
  ["report.html", "#rpMode"], ["booth.html", "#boothResearch"], ["neuro.html", "#nmResearch"], ["photobooth.html", "#pbResearch"]];
const FONTS = `Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 3000))]).then(() => true)`;

/** open a page at a phone width; js = false switches the page's scripts off */
async function open(browser, base, page, js) {
  const p = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", "th"); } catch (e) {}`] });
  if (!js) await p.send("Emulation.setScriptExecutionDisabled", { value: true });
  await width(p, 390);
  await p.goto(`${base}/${page}?nosw`);
  return p;
}
async function width(p, w) {
  await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: 844, deviceScaleFactor: 1, mobile: w < 600 });
  await sleep(250);
}
const height = sel => `Math.round(document.querySelector(${S(sel)}).getBoundingClientRect().height)`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const [page, sel] of PAGES) await check(`L1 / L4 ${page} ${sel}: same height before and after the script fills it, no overflow`, async () => {
      const off = await open(browser, base, page, false), on = await open(browser, base, page, true);
      try {
        await on.waitFor(`document.querySelector(${S(sel)}).childNodes.length > 0`, 20000);
        await on.evaluate(FONTS); await sleep(600);
        const bad = [];
        for (const w of [360, 390, 1280]) {
          await width(off, w); await width(on, w);
          const a = await off.evaluate(height(sel)), b = await on.evaluate(height(sel));
          if (Math.abs(a - b) > 24) bad.push(`${w} px: ${a} px before, ${b} px filled`);
          const mh = await on.evaluate(`getComputedStyle(document.querySelector(${S(sel)})).minHeight`);
          if (!/^(0px|auto)$/.test(mh)) bad.push(`${w} px: filled container keeps min-height ${mh}`);
          if (w < 600) { const o = await on.evaluate("document.documentElement.scrollWidth - innerWidth"); if (o > 1) bad.push(`${w} px: overflow ${o} px`); }
        }
        assert(!bad.length, bad.join("; "));
      } finally { await off.close(); await on.close(); }
    });

    await check("L2 insights: the data card waits below the first screen, then sits in its normal place", async () => {
      const TOP = `document.querySelector('.data[aria-labelledby="dataTitle"]').getBoundingClientRect().top + scrollY`;
      const off = await open(browser, base, "insights.html", false), on = await open(browser, base, "insights.html", true);
      try {
        assert(await off.evaluate(`${TOP} >= innerHeight`), "data card inside the first screen before the script: " + await off.evaluate(TOP));
        await on.waitFor(`document.getElementById("empty").hidden !== document.getElementById("dash").hidden`, 20000);
        const m = await on.evaluate(`parseFloat(getComputedStyle(document.querySelector('.data[aria-labelledby="dataTitle"]')).marginTop)`);
        assert(m < 100, "reserved margin stays after the page has run: " + m);
      } finally { await off.close(); await on.close(); }
    });

    await check("L3 photobooth: every background tile label fits its tile", async () => {
      const p = await open(browser, base, "photobooth.html", true);
      try {
        await p.waitFor(`document.querySelectorAll("#bgs .swatch span").length >= 8`, 20000);
        await p.evaluate(FONTS); await sleep(600);
        for (const w of [360, 390]) {
          await width(p, w);
          const bad = await p.evaluate(`[...document.querySelectorAll("#bgs .swatch")].map(b => { const s = b.querySelector("span"), g = document.createRange();
            g.selectNodeContents(s); return [s.textContent, Math.ceil(g.getBoundingClientRect().width), b.clientWidth]; }).filter(x => x[1] > x[2] + 1)`);
          assert(!bad.length, `${w} px: ${S(bad)}`);
        }
      } finally { await p.close(); }
    });
  } finally { await browser.close(); }
}
