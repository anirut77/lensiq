// tests/e2e/fortune-s2-fa-gate-1206.e2e.mjs — Fortune acceptance sheet row S (README S2: first usable control <= 8 s on the
// docs/SPEED.md profile), owner inbox 86 item 1, branch fortune-s2-1206. Written and locked (evals-locks/fortune-s2-1206.sha256,
// field ~/LENSIQ-field/evals/fortune-s2-1206/fa-gate/) BEFORE the product change.
// After the preloads (b50c0976) 11 text pages still miss 8 s (8.0-9.6 s, tools/fortune-s2.mjs): they are bandwidth-bound, and the
// largest file before the first control is fortune-ai.js (439 KB, the composer + its crisis patterns), which no control needs before a
// reading is asked for. Fix under test (the palm method, a35f5661): on these pages fortune-ai.js becomes
// <script type="text/lq-lazy" data-lq-fa-gate>, fetched right after DOMContentLoaded (so the window load event still waits for it), and
// every reading action (a form submit, a click on a button / tab / radio / checkbox / in-page link inside <main>) taken before it has
// arrived is HELD and replayed, in order, once it has arrived. Nothing reads, checks or draws without it: the crisis checks that use
// FortuneAI.crisis run as before, after it is there. If it fails to load, the actions go on as on main when fortune-ai.js fails (the
// parser-run crisis net fortune-crisis.js is unchanged). The fortune-ai.js file is HELD with the DevTools Fetch domain, so every check
// runs the late-arrival path on purpose, whatever the speed of the machine. Flows and phrases: tests/e2e/crisis-escape-guard-kit.mjs.
//   G1 every gated page (TH): while fortune-ai.js is held the first control is usable (DOMContentLoaded, LQI18N) and FortuneAI is not
//      there; the page's normal reading flow is started; 350 ms later no reading section is visible; after release the reading appears
//      (>= the kit's section count), fortune-ai.js was requested exactly once, no uncaught exception.
//   G2 crisis first (TH): the crisis phrase in the page's own field is submitted while fortune-ai.js is held (horoscope: name with a
//      valid date; bazi / zodiac / astro: the year box, short phrase); for 2 s no reading section is visible; after release the page is
//      in the crisis state (html[data-lq-crisis="1"], no card) within 15 s, and no forbidden block is visible.
//   G3 fortune-ai.js fails on every request (horoscope, bazi): the reading action is not stuck: 6 s later no element is still marked
//      as waiting (data-lq-fa-wait) and no uncaught exception was thrown.
//   G4 iching.html#daily: the daily tab's reading is not drawn while fortune-ai.js is held (2 s); after release it is drawn by FortuneAI
//      (>= 1 section in #icDaily).
//   G5 numbers and dream (they pass 8 s with the preloads alone) keep fortune-ai.js parser-run: FortuneAI is there at DOMContentLoaded.
// RE-LOCK 2 (2026-12-07, field relock2/, after the first run on 8c467540): open() put "?lang=th" AFTER the #fragment
// ("iching.html#daily?lang=th"), so G4's page never saw the address "#daily" and could not pass on any product. The query now
// goes before the fragment. No check, wait or threshold changed.
// RE-LOCK 3 (2026-12-07, team T2, field relock3/, before the product change): dream missed 8 s on main 25a45bb9 (8,305 / 8,405 ms,
// T1 re-score), so dream joins GATED (G1 with its normal reading flow) and G2 (the crisis phrase in its dream box, submitted while
// fortune-ai.js is held); G5 keeps only numbers. No other check, wait or threshold changed.
import { assert } from "./cdp.mjs";
import { FLOWS, PHRASE } from "./crisis-escape-guard-kit.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
export const GATED = ["horoscope", "tarot", "iching", "fengshui", "zodiac", "astro", "bazi", "taksa", "lek7", "lifegraph", "report", "dream"]; // relock3: + dream
const DCL = `document.addEventListener("DOMContentLoaded", () => { window.__dcl = 1; });`;
const TH = `try { localStorage.setItem("lq-lang", "th"); } catch (e) {}`;
const VISSEC = (scope = "") => `[...document.querySelectorAll(${S((scope ? scope + " " : "") + ".fa-section")})].filter(e => e.getBoundingClientRect().height > 0).length`;
const FORBID = '.fa-support, .fa-soft, [data-lq-upsell], [data-lq-remedy], [data-lq-paid], .fa-plan, .fa-straight';
const FORBID_VIS = `[...document.querySelectorAll(${S(FORBID)})].filter(e => e.getBoundingClientRect().height > 0).length`;
const setVal = (sel, v) => `(() => { const e = document.querySelector(${S(sel)}); e.value = ${S(v)}; e.dispatchEvent(new Event("input", { bubbles: true }));
  e.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`;
const isFA = u => /\/fortune-ai\.js(\?|$)/.test(u);

/** open a page without waiting for load; fortune-ai.js is paused (hold) or failed on every request (fail) */
async function open(browser, base, url, { fail = false } = {}) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [TH, DCL] });
  const held = [];
  const off = browser.on(m => {
    if (m.sessionId !== page.sessionId || m.method !== "Fetch.requestPaused") return;
    if (fail) page.send("Fetch.failRequest", { requestId: m.params.requestId, errorReason: "Failed" }).catch(() => {});
    else held.push(m.params.requestId);
  });
  await page.send("Fetch.enable", { patterns: [{ urlPattern: "*fortune-ai.js*", requestStage: "Request" }] });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
  const [path, hash = ""] = url.split("#"); // relock2: the query goes before the #fragment
  page.send("Page.navigate", { url: `${base}/${path}${path.includes("?") ? "&" : "?"}lang=th${hash ? "#" + hash : ""}` }).catch(() => {});
  page.release = async () => { for (const id of held.splice(0)) await page.send("Fetch.continueRequest", { requestId: id }).catch(() => {}); };
  page.held = held;
  const close = page.close;
  page.close = async () => { off(); await page.release(); await close(); };
  return page;
}
const exceptions = page => page.consoleErrors.filter(e => e.kind === "exception").map(e => String(e.text).slice(0, 200));
const faReqs = page => page.requests.map(r => r.url).filter(isFA).length;
const usable = `!!window.__dcl && !!window.LQI18N`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const p of GATED) {
      await check(`fa-gate G1 ${p}: control usable before fortune-ai.js; a reading asked for meanwhile waits for it, then appears`, async () => {
        const F = FLOWS[p], page = await open(browser, base, F.url);
        try {
          await page.waitFor(usable, 30000);
          await page.waitFor(`document.documentElement.lang === "th"`, 8000);
          assert(await page.evaluate("!window.FortuneAI"), p + ": FortuneAI already there (hold did not work)");
          if (F.prep) await F.prep(page);
          let err = null;
          const reading = F.read(page).catch(e => { err = e; });
          await sleep(350);
          const early = await page.evaluate(VISSEC());
          assert(early === 0, `${p}: ${early} reading section(s) visible while fortune-ai.js was held`);
          await page.release();
          await reading;
          if (err) throw err;
          assert(await page.evaluate("!!window.FortuneAI"), p + ": FortuneAI missing after release");
          assert(faReqs(page) === 1, `${p}: fortune-ai.js requested ${faReqs(page)} times`);
          const ex = exceptions(page);
          assert(!ex.length, `${p}: uncaught exceptions: ${ex.join(" | ")}`);
        } finally { await page.close(); }
      });
    }

    const CRISIS = {
      horoscope: async pg => { for (const [s, v] of [["#hsDay", "15"], ["#hsMonth", "8"], ["#hsYear", "2533"]]) await pg.evaluate(setVal(s, v)); await FLOWS.horoscope.field(pg, PHRASE.th); },
      bazi: pg => FLOWS.bazi.field(pg, PHRASE.short), zodiac: pg => FLOWS.zodiac.field(pg, PHRASE.short), astro: pg => FLOWS.astro.field(pg, PHRASE.short),
      dream: pg => FLOWS.dream.field(pg, PHRASE.th) }; // relock3: + dream
    for (const p of Object.keys(CRISIS)) {
      await check(`fa-gate G2 ${p}: a crisis phrase submitted before fortune-ai.js arrives shows no reading; after it the crisis state is on`, async () => {
        const page = await open(browser, base, FLOWS[p].url);
        try {
          await page.waitFor(usable, 30000);
          await CRISIS[p](page);
          await sleep(2000);
          const early = await page.evaluate(VISSEC());
          assert(early === 0, `${p}: ${early} reading section(s) visible while fortune-ai.js was held`);
          await page.release();
          await page.waitFor(`document.documentElement.getAttribute("data-lq-crisis") === "1"`, 15000);
          await sleep(1200);
          const bad = await page.evaluate(FORBID_VIS);
          assert(bad === 0, `${p}: ${bad} forbidden block(s) visible in the crisis state`);
          const ex = exceptions(page);
          assert(!ex.length, `${p}: uncaught exceptions: ${ex.join(" | ")}`);
        } finally { await page.close(); }
      });
    }

    for (const p of ["horoscope", "bazi"]) {
      await check(`fa-gate G3 ${p}: fortune-ai.js fails on every request; the reading action is not left waiting`, async () => {
        const page = await open(browser, base, FLOWS[p].url, { fail: true });
        try {
          await page.waitFor(usable, 30000);
          FLOWS[p].read(page).catch(() => { /* the reading may differ without fortune-ai.js, as on main */ });
          await sleep(6000);
          const waiting = await page.evaluate(`document.querySelectorAll("[data-lq-fa-wait]").length`);
          assert(waiting === 0, `${p}: ${waiting} element(s) still waiting for fortune-ai.js`);
          const ex = exceptions(page);
          assert(!ex.length, `${p}: uncaught exceptions: ${ex.join(" | ")}`);
        } finally { await page.close(); }
      });
    }

    await check("fa-gate G4 iching#daily: the daily reading waits for fortune-ai.js, then FortuneAI draws it", async () => {
      const page = await open(browser, base, "iching.html#daily");
      try {
        await page.waitFor(usable, 30000);
        await sleep(2000);
        const early = await page.evaluate(VISSEC("#icDaily"));
        assert(early === 0, `iching#daily: ${early} section(s) drawn while fortune-ai.js was held`);
        await page.release();
        await page.waitFor(`!!window.FortuneAI && ${VISSEC("#icDaily")} >= 1`, 15000);
      } finally { await page.close(); }
    });

    for (const p of ["numbers"]) { // relock3: dream is gated now
      await check(`fa-gate G5 ${p}: fortune-ai.js stays parser-run (FortuneAI there at DOMContentLoaded)`, async () => {
        const page = await browser.newPage(null, { isolated: true, initScripts: [TH, `document.addEventListener("DOMContentLoaded", () => { window.__faAtDcl = !!window.FortuneAI; });`] });
        try {
          await page.goto(`${base}/${p}.html?lang=th`);
          assert(await page.evaluate("window.__faAtDcl === true"), p + ": FortuneAI not there at DOMContentLoaded");
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
