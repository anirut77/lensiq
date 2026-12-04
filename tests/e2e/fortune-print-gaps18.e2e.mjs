// tests/e2e/fortune-print-gaps18.e2e.mjs — fortune-print relock18 (2026-12-05), coordinator after the Fable review of 2a72c751
// ("stop patching heuristics; redesign once, simply"). Chrome, 375 px. Written before the fix; must fail on 2a72c751. Papers from
// LQPrint.build (A4 / short A4 / 80 mm with include OFF; A4 / short A4 / 80 mm with include ON), the card from LQShare.model
// (OFF: {}, ON: { birth: true }), the "include" switch. Synthetic values only (no person).
// The snapshot of the reading's personal data is taken when the page builds the reading and dropped only by its next-person /
// idle reset, so after person A's reading the steps below change nothing: with A's fields EMPTIED, every paper, card and the
// switch are exactly those of the same page where the fields were KEPT (the same steps, the same reading on screen):
//   G1  a tab away and back (zodiac TH / EN / ZH, astro EN)
//   G2  a chip outside the result ("show less"), then a change inside it: horoscope tabs (TH / EN / ZH), the re-word of bazi TH,
//       lifegraph EN, taksa ZH, zodiac EN, astro TH, the report's "read more" ZH
//   G3  a submit that fails the page's checks, then a tab / re-word (horoscope TH, bazi EN, zodiac ZH)
//   G4  the kiosk switch with the reading on screen (zodiac TH / EN / ZH, astro ZH, horoscope EN); FortuneKit.dropTick() called
//       directly (zodiac ZH, lifegraph TH)
//   G5  ON prints what the reading holds: the nickname changed or emptied after the reading (faceread TH / EN, palm TH): a name
//       the reading on screen does not hold is on no ON paper (A4 / short / 80 mm) and not on the ON card; OFF holds neither
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const STUBS = `(() => { window.__sp = { printed: 0 }; window.print = () => {}; })()`;
const detScript = `(() => { window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" }; window.__dets = []; window.__LQ_FAKE_DET = () => window.__dets.map(d => Object.assign({}, d)); })();`;
const FACE = { x: 0.35, y: 0.2, w: 0.3, h: 0.45, score: 0.95 }, HAND = { x: 0.35, y: 0.18, w: 0.3, h: 0.6, score: 0.95, side: "right" };
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const setAll = pairs => `(() => { const out = []; for (const [id, v] of ${S(pairs)}) { const e = document.getElementById(id); if (!e) { out.push(id + ":none"); continue; }
  if (e.tagName === "SELECT" && v === "") e.selectedIndex = 0; else e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); out.push(id); } return out; })()`;
const click = id => `(() => { const e = document.getElementById(${S(id)}); if (!e) throw new Error("no #" + ${S(id)}); e.click(); })()`;

const COLLECT = `(async () => {
  window.dispatchEvent(new Event("scroll"));
  for (let i = 0; i < 80 && !window.LQShare; i++) await new Promise(r => setTimeout(r, 100));
  await window.LQShare.printReady();
  await new Promise(r => setTimeout(r, 300));
  const txt = pv => { if (!pv) return ""; const c = pv.cloneNode(true); c.querySelectorAll("style").forEach(s => s.remove()); return c.textContent.replace(/\\s+/g, " "); };
  const out = {};
  for (const [k, o] of [["a4", { include: false }], ["short", { include: false, short: true }], ["r80", { include: false, size: "80mm" }],
    ["on", { include: true }], ["onShort", { include: true, short: true }], ["on80", { include: true, size: "80mm" }]]) {
    let pv = null; try { pv = window.LQPrint.build(o); } catch (e) { out[k + "Err"] = String(e); }
    out[k] = txt(pv); window.LQPrint.unmount();
  }
  const r = window.LQShare.resultFor(null);
  try { out.card = window.LQShare.model(r, {}).text; out.cardOn = window.LQShare.model(r, { birth: true }).text; } catch (e) { out.card = "ERR " + e.message; }
  const b = r && document.querySelector('[data-lq-sp="print"][data-lq-sp-for="' + r.root + '"]');
  const l = r && document.querySelector('[data-lq-sp-opt][data-lq-sp-for="' + r.root + '"]');
  out.opt = !b || !b.offsetParent ? "no print button" : !l ? "none" : l.hidden ? "hidden" : "shown";
  const el = r && document.querySelector(r.printRoot || r.root); out.screen = el ? el.innerText.replace(/\\s+/g, " ") : "";
  return out;
})()`;
const OFF = ["a4", "short", "r80", "card"], ON = ["on", "onShort", "on80", "cardOn"], KEYS = OFF.concat(ON);
const first = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
const same = (o, c) => {
  const bad = [];
  for (const k of KEYS.concat(["opt"])) if (String(o[k]) !== String(c[k])) { const i = first(String(o[k]), String(c[k])); bad.push(`${k} differs from the page with the fields kept at ${i}: emptied …${String(o[k]).slice(Math.max(0, i - 40), i + 60)}… / kept …${String(c[k]).slice(Math.max(0, i - 40), i + 60)}…`); }
  return bad;
};
const holds = (o, keys, needles) => {
  const out = [];
  for (const k of keys) { const t = String(o[k] || ""); for (const m of needles) { const i = t.indexOf(m); if (i >= 0) out.push(`${k} "${m}": …${t.slice(Math.max(0, i - 40), i + m.length + 20)}…`); } }
  return out;
};

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  const open = async (p, lang, o = {}) => {
    const pre = [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`].concat(o.cam ? [fakeCams, detScript] : [], [STUBS]);
    const page = await browser.newPage(null, { initScripts: pre, isolated: p === "report" });
    await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
    await page.goto(`${base}/${p}.html${o.cam ? "?cpu&fakedet&nosw" : "?nosw"}`);
    await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
    await sleep(500);
    return page;
  };
  const loadShare = async page => { await page.evaluate(async () => { for (let i = 0; i < 100 && !window.LQShare; i++) { window.dispatchEvent(new Event("scroll")); await new Promise(r => setTimeout(r, 100)); } }); await sleep(300); };
  const lc = async page => { await page.evaluate(setAll([["lcDay", "15"], ["lcMonth", "5"], ["lcYear", "2533"], ["lcTime", "07:30"], ["lcLon", "100.5"]]));
    await page.evaluate(() => document.querySelector("#lcForm button[type=submit]").click()); await page.waitFor(sections(2), 20000); await sleep(400); };
  const hs = async page => { await page.evaluate(setAll([["hsName", "ทองดีqx"], ["hsDay", "15"], ["hsMonth", "5"], ["hsYear", "2533"], ["hsTime", "07:30"]]));
    await page.evaluate(click("hsGo")); await page.waitFor(sections(3), 25000); await sleep(400); };
  const zd = async page => { await page.evaluate(setAll([["zdDay", "15"], ["zdMonth", "5"], ["zdBirthYear", "2533"]])); await sleep(300);
    await page.evaluate(() => document.getElementById("zdForm").requestSubmit()); await page.waitFor(sections(3), 20000); await sleep(400); };
  const as = async page => { await page.evaluate(setAll([["asDay", "15"], ["asMonth", "5"], ["asYear", "2533"], ["asTime", "07:30"]]));
    await page.evaluate(() => document.getElementById("asForm").requestSubmit()); await page.waitFor(sections(3), 20000); await sleep(400); };
  const rp = async page => {
    await page.waitFor(`!!window.__rp && document.getElementById("rpMode").textContent.length > 10`, 10000);
    await page.evaluate(() => { document.querySelector('[data-rp-type="report_basic"]').click();
      const set = (id, v) => { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); } };
      const th = document.documentElement.lang === "th"; set("rpADay", "15"); set("rpAMonth", "5"); set("rpAYear", th ? "2533" : "1990"); set("rpATime", "07:30"); set("rpName", "ทองดีqx");
      document.getElementById("rpGo").click(); });
    await page.waitFor(`document.querySelectorAll("#rpOut .rp-part").length >= 1`, 20000); await sleep(2500);
  };
  const face = (nick, age) => async page => {
    await page.evaluate(setAll([["frNick", nick], ["frAge", age]]));
    await page.evaluate(click("frStartCam"));
    await page.waitFor(`!document.getElementById("frRead").hidden && document.querySelector("#frCam.live")`, 15000);
    await page.evaluate(d => { window.__dets = d; }, [FACE]);
    await page.waitFor(`!document.getElementById("frRead").disabled`, 10000);
    await page.evaluate(click("frRead"));
    await page.waitFor(`!document.getElementById("frResult").hidden && ` + sections(3), 25000); await sleep(400);
  };
  const palm = nick => async page => {
    await page.waitFor(`!!(window.__palm && document.getElementById("plEngine").classList.contains("ok"))`, 15000);
    await page.evaluate(setAll([["plNick", nick]]));
    await page.evaluate(click("plStartCam"));
    await page.waitFor(`document.querySelector("#plCam.live") && !document.getElementById("plSnap").hidden`, 15000);
    await page.evaluate(d => { window.__dets = d; }, [HAND]); await sleep(600);
    await page.evaluate(click("plSnap"));
    await page.waitFor(`!document.getElementById("plEdit").hidden && !!window.__palm.S.lines && !window.__palm.S.busy`, 25000);
    await page.evaluate(click("plRead"));
    await page.waitFor(`!document.getElementById("plResult").hidden && document.querySelectorAll("#plNarr .fa-section").length >= 3`, 25000); await sleep(400);
  };
  const tap = (id, wait = 800) => async page => { await page.evaluate(click(id)); await sleep(wait); };
  const empty = ids => async page => { await page.evaluate(setAll(ids.map(id => [id, ""]))); await sleep(500); };
  // a visible chip outside the result (the "show less" of a section above it): a click that is not the person's submit
  const outChip = async page => {
    const r = await page.evaluate(() => { const key = location.pathname.split("/").pop().replace(".html", ""); const sel = window.LQShare.PAGES[key].results.map(x => x.root).join(",");
      const b = [...document.querySelectorAll(".lq-more")].find(x => x.offsetParent && !x.closest(sel) && !x.closest("nav, header, #siteNav, .lq-helpbar")); if (!b) return ""; b.click(); return b.textContent.trim(); });
    if (!r) throw new Error("no chip outside the result"); await sleep(400);
  };
  const inChip = async page => {
    const r = await page.evaluate(() => { const sel = window.LQShare.PAGES.report.results.map(x => x.root).join(",");
      const b = [...document.querySelectorAll(".lq-more")].find(x => x.offsetParent && x.closest(sel)); if (!b) return ""; b.click(); return b.textContent.trim(); });
    if (!r) throw new Error("no 'read more' in the report"); await sleep(1500);
  };
  const failHs = async page => { await page.evaluate(setAll([["hsName", ""], ["hsDay", ""], ["hsYear", ""]])); await page.evaluate(click("hsGo")); await sleep(1200);
    if (await page.evaluate(() => document.getElementById("hsResult").hidden)) throw new Error("the failed submit hid the reading"); };
  const failLc = async page => { await page.evaluate(setAll([["lcDay", ""], ["lcYear", ""]])); await page.evaluate(() => document.querySelector("#lcForm button[type=submit]").click()); await sleep(1200);
    if (await page.evaluate(() => document.getElementById("lcResult").hidden)) throw new Error("the failed submit hid the reading"); };
  const failZd = async page => { await page.evaluate(setAll([["zdBirthYear", "1"]])); await page.evaluate(() => document.querySelector("#zdForm button[type=submit]").click()); await sleep(1200);
    if (await page.evaluate(() => document.getElementById("zdResult").hidden)) throw new Error("the failed submit hid the reading"); };
  const dropTick = async page => { const k = await page.evaluate(() => { const K = window.FortuneKit; if (!K || !K.dropTick) return false; K.dropTick(); return true; });
    if (!k) throw new Error("no FortuneKit.dropTick on the page"); await sleep(400); };
  const papers = o => { for (const k of KEYS) if (o[k + "Err"] || !o[k] || /^ERR/.test(o[k])) throw new Error(`no ${k}: ${o[k + "Err"] || o[k] || "empty"}`); };
  const ZDIDS = ["zdDay", "zdMonth", "zdBirthYear"], ASIDS = ["asDay", "asMonth", "asYear", "asTime"], LCIDS = ["lcDay", "lcMonth", "lcYear", "lcTime", "lcLon"],
    HSIDS = ["hsName", "hsDay", "hsMonth", "hsYear", "hsTime"], RPIDS = ["rpName", "rpADay", "rpAMonth", "rpAYear", "rpATime"];
  /** A's reading, its fields emptied (or not: the control), then the steps: the two pages' outputs */
  const pair = async (p, lang, A, stale, steps) => {
    const run = async emptyIt => {
      const page = await open(p, lang);
      try { await A(page); await loadShare(page); if (emptyIt) await stale(page); for (const s of steps) await s(page); const o = await page.evaluate(COLLECT); papers(o); return o; }
      finally { await page.close(); }
    };
    return [await run(true), await run(false)];
  };

  try {
    const CASES = [
      ["G1", "zodiac", "th", zd, empty(ZDIDS), [tap("tabChong"), tap("tabYear")], "a tab away and back"],
      ["G1", "zodiac", "en", zd, empty(ZDIDS), [tap("tabChong"), tap("tabYear")], "a tab away and back"],
      ["G1", "zodiac", "zh", zd, empty(ZDIDS), [tap("tabChong"), tap("tabYear")], "a tab away and back"],
      ["G1", "astro", "en", as, empty(ASIDS), [tap("tabSigns"), tap("tabChart")], "a tab away and back"],
      ["G2", "horoscope", "th", hs, empty(HSIDS), [outChip, tap("tab-th"), tap("tab-ov")], "a chip outside the result, then the result's tabs"],
      ["G2", "horoscope", "en", hs, empty(HSIDS), [outChip, tap("tab-th"), tap("tab-ov")], "a chip outside the result, then the result's tabs"],
      ["G2", "horoscope", "zh", hs, empty(HSIDS), [outChip, tap("tab-th"), tap("tab-ov")], "a chip outside the result, then the result's tabs"],
      ["G2", "bazi", "th", lc, empty(LCIDS), [outChip, tap("lcRd-again", 2500)], "a chip outside the result, then the re-word"],
      ["G2", "lifegraph", "en", lc, empty(LCIDS), [outChip, tap("lcRd-again", 2500)], "a chip outside the result, then the re-word"],
      ["G2", "taksa", "zh", lc, empty(LCIDS), [outChip, tap("lcRd-again", 2500)], "a chip outside the result, then the re-word"],
      ["G2", "zodiac", "en", zd, empty(ZDIDS), [outChip, tap("zdRd-again", 2500)], "a chip outside the result, then the re-word"],
      ["G2", "astro", "th", as, empty(ASIDS), [outChip, tap("asRd-again", 2500)], "a chip outside the result, then the re-word"],
      ["G2", "report", "zh", rp, empty(RPIDS), [outChip, inChip], "a chip outside the result, then the report's 'read more'"],
      ["G3", "horoscope", "th", hs, failHs, [tap("tab-th"), tap("tab-ov")], "a submit that fails its checks, then the result's tabs"],
      ["G3", "bazi", "en", lc, failLc, [tap("lcRd-again", 2500)], "a submit that fails its checks, then the re-word"],
      ["G3", "zodiac", "zh", zd, async page => { await failZd(page); await empty(ZDIDS)(page); }, [tap("zdRd-again", 2500)], "a submit that fails its checks, then the re-word"],
      ["G4", "zodiac", "th", zd, empty(ZDIDS), [tap("zdKiosk")], "the kiosk switch"],
      ["G4", "zodiac", "en", zd, empty(ZDIDS), [tap("zdKiosk")], "the kiosk switch"],
      ["G4", "zodiac", "zh", zd, empty(ZDIDS), [tap("zdKiosk")], "the kiosk switch"],
      ["G4", "astro", "zh", as, empty(ASIDS), [tap("asKiosk")], "the kiosk switch"],
      ["G4", "horoscope", "en", hs, empty(HSIDS), [tap("hsKiosk")], "the kiosk switch"],
      ["G4", "zodiac", "zh", zd, empty(ZDIDS), [dropTick], "FortuneKit.dropTick() with the reading on screen"],
      ["G4", "lifegraph", "th", lc, empty(LCIDS), [dropTick], "FortuneKit.dropTick() with the reading on screen"],
    ];
    for (const [g, p, lang, A, stale, steps, what] of CASES) {
      await check(`${g} [${p}/${lang}] A's reading, ${g === "G3" ? "" : "its fields emptied, "}${what}: papers (A4 / short / 80 mm, OFF and ON), cards and switch as with the fields kept`, async () => {
        const [after, kept] = await pair(p, lang, A, stale, steps);
        const bad = same(after, kept);
        if (kept.opt !== "shown" && !(g === "G4" && kept.opt === "no print button")) bad.push("the include switch with the fields kept: " + kept.opt); // a kiosk may hide print
        assert(!bad.length, bad.join("; "));
      });
    }
    const G5 = [
      ["faceread", "th", face("ทองดีqx", ""), async page => { await page.evaluate(setAll([["frNick", "มานีzz"]])); await sleep(2500); }, "the nickname changed"],
      ["palm", "th", palm("ทองดีqx"), async page => { await page.evaluate(setAll([["plNick", "มานีzz"]])); await sleep(2500); }, "the nickname changed"],
      ["faceread", "en", face("ทองดีqx", ""), async page => { await page.evaluate(setAll([["frNick", ""]])); await sleep(2500); }, "the nickname emptied"],
    ];
    for (const [p, lang, A, step, what] of G5) {
      await check(`G5 [${p}/${lang}] ${what} after the reading: ON papers (A4 / short / 80 mm) and the ON card hold only a name the reading on screen holds; OFF neither`, async () => {
        const page = await open(p, lang, { cam: true });
        try {
          await A(page); await loadShare(page); await step(page);
          const o = await page.evaluate(COLLECT); papers(o);
          const names = ["ทองดีqx", "มานีzz"];
          const bad = holds(o, OFF, names).map(x => "OFF " + x);
          bad.push(...holds(o, ON, names.filter(n => !o.screen.includes(n))).map(x => "ON, not in the reading on screen: " + x));
          if (o.opt !== "shown") bad.push("the include switch: " + o.opt);
          assert(!bad.length, bad.join("; "));
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
