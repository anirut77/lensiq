// tests/e2e/line-wrap-reapply.e2e.mjs — owner inbox slot S3c (2026-12-09): regression for the line-wrap-4 flake (CI run 48152888299,
// Chrome shard 2/7: "index.html en … 360 / 375 / 393 W p.uses: Booth Analytics · Photo | Booth"; the retry passed).
// Root cause (app): nav.js keeps the last words of a line together in <lq-t> pieces and remembers every text node it has glued
// (DONE: text + previous sibling). Each English / Chinese dictionary file that arrives later calls LQI18N.add() -> apply(), and
// setText() unwraps the <lq-t> pieces and moves the SAME text node back. Its remembered key is unchanged, so nav.js skips it and the
// widow guard is gone for good. On a fast machine every dictionary arrives before nav.js glues; on a slow one (Chrome with 4x CPU
// throttling: 2 of 20 loads locally) a dictionary arrives after the glue -> a lone last word.
// Rule: after the page has settled, applying the language again (as a late dictionary does, twice) leaves every nowrap piece the
// page had: same number of <lq-t> pieces with the same text, within 1.5 s. Pages / languages from the line-wrap parts that carry
// such pieces in the reading area. Fails on main 9c85623a (index en: the pieces of p.uses are not rebuilt).
import { assert } from "./cdp.mjs";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const CASES = [["index.html", "en"], ["index.html", "zh"], ["index.html", "th"], ["cameras.html", "en"], ["pricing.html", "en"]];
const PIECES = `(() => [...document.querySelectorAll("main lq-t, body > section lq-t, .uses lq-t")].filter(e => !e.closest("#siteNav, .lq-crumbs"))
  .map(e => e.textContent.replace(/\\s+/g, " ").trim()).filter(Boolean).sort())()`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const [p, lang] of CASES) {
      await check(`${p} ${lang}: a later language apply (late dictionary, twice) keeps every nowrap piece (no widow comes back)`, async () => {
        const page = await browser.newPage(null, { initScripts: [`try { localStorage.setItem("lq-lang", ${JSON.stringify(lang)}); } catch (e) {}`] });
        try {
          await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
          await page.goto(`${base}/${p}?nosw`);
          await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${JSON.stringify(HTML_LANG[lang])}`, 10000);
          await page.evaluate("document.fonts ? document.fonts.ready.then(() => 1) : 1");
          await sleep(1500);
          const before = await page.evaluate(PIECES);
          assert(before.length > 0, "the page has nowrap pieces to keep");
          await page.evaluate(() => { window.LQI18N.apply(document.body); window.LQI18N.apply(document.body); });
          await sleep(1500);
          const after = await page.evaluate(PIECES);
          const lost = before.filter((t, i) => after.indexOf(t) < 0 || after.filter(x => x === t).length < before.filter(x => x === t).length);
          assert(after.length >= before.length && !lost.length, `${before.length} piece(s) before, ${after.length} after; lost: ${JSON.stringify([...new Set(lost)].slice(0, 8))}`);
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
