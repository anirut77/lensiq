// tests/e2e/fortune-print-gaps10.e2e.mjs — fortune-print relock10 (2026-12-04), Fable review of eab2c92d (NO). Chrome, 375 px.
// Written before the fix (unit half: tests/unit/fortune-print-gaps10.test.js); must fail on eab2c92d. "include personal details" OFF
// (the default) unless said; each paper is read from the print view LQPrint.build() puts in the page (full A4, short A4, 80 mm) and the
// share card text (LQShare.model):
//   E1  horoscope TH, a 1-character name (明 / ฮ / Q): "คุณ" + name is on no paper and not on the card
//   E2  palm TH, a 1-character name 明 and a name typed "<มานี>": "คุณ明" / "มานี" are on no paper and not on the card
//   E3  faceread TH, a 1-character name ฮ and a name typed "<มานี>": the same
//   E4  bazi TH / EN / ZH, born 15 May 2533 07:30 (day and hour pillar 庚辰): OFF papers hold neither 庚辰 nor an exact age ("อายุ 3",
//       "43岁", "3.1 岁", "age 36"); the Day Master ("เจ้าชะตา" / "Day Master" / "日主") and the animal year stay (relock11: the year
//       pillar 庚午 on the full OFF paper and any animal-year word the ON paper holds; relock21: EN added, the ON paper must print
//       庚午, and ZH "马" is kept only as "on the full OFF paper whenever ON prints it", see below); ON prints 庚辰 as before
//   E5  report TH: OFF papers hold no run of three pillars and no exact age; a name typed, the report made, then the field cleared:
//       the name is on no paper
//   E6  lifegraph TH: OFF papers hold no exact age ("อายุ 45", "ตอน 43 ปี")
//   E7  numbers TH, phone 0891112233 and plate "9กฮ 7731": OFF papers hold no pair or sum number ("คู่ 11", "ผลรวม 30", "ผลรวมทั้งป้าย
//       33"), the card neither; every group heading of the reading on screen (.fa-section / .fa-summary / .fa-plan > h3 / h4, as the
//       locked R2 reads them) is still on the full paper
//   N10b (stricter N10 keep, G6) horoscope TH / EN / ZH born 2531 / 1988 (Dragon; 2026 is a Horse year): the full OFF paper holds the
//       birth animal year (มะโรง / Dragon / 龙), so the keep cannot be met by this year's animal
// Synthetic inputs only (no person).
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const STUBS = `(() => { window.__sp = { printed: 0 }; window.print = () => { window.__sp.printed++; }; })()`;
const detScript = `(() => { window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" }; window.__dets = []; window.__LQ_FAKE_DET = () => window.__dets.map(d => Object.assign({}, d)); })();`;
const FACE = { x: 0.35, y: 0.2, w: 0.3, h: 0.45, score: 0.95 }, HAND = { x: 0.35, y: 0.18, w: 0.3, h: 0.6, score: 0.95, side: "right" };
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const setSel = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const PILLARS3 = /(?:[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]\s*){3,}/;
const AGE_TH = /อายุ\s*\d|(?:ตอน|เมื่อ|ราว|ที่|ถึง)\s*\d{1,3}(?:[.,]\d)?\s*ปี/;
const AGE_ZH = /\d\s*岁/;
const AGE_EN = /\bage[sd]?\s*\d|\d{1,3}(?:[.,]\d)?\s*(?:years?|yrs?)\s*old/i; // relock21: as fortune-print-bazi-year.e2e.mjs (relock20)

// every paper (OFF: full A4, short A4, 80 mm; ON: full A4) and the card, as text; the screen's reading headings (R2's selector)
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
  const r = window.LQShare.resultFor(null);
  try { out.card = window.LQShare.model(r, {}).text; } catch (e) { out.card = "ERR " + e.message; }
  const roots = (window.LQShare.config().results || []).map(x => document.querySelector(x.printRoot || x.root)).filter(Boolean);
  out.heads = [...document.querySelectorAll(".fa-section > h3, .fa-section > h4, .fa-summary > h3, .fa-plan > h3")]
    .filter(h => roots.some(x => x.contains(h)) && !h.closest("form") && !h.closest(".fa-support")).map(h => (h.innerText || h.textContent).replace(/\\s+/g, " ").trim()).filter(Boolean);
  return out;
})()`;
const OFFK = ["a4", "short", "r80"];

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  const open = async (p, lang, cam) => {
    const pre = [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`].concat(cam ? [fakeCams, detScript] : [], [STUBS]);
    const page = await browser.newPage(null, { initScripts: pre, isolated: p === "report" });
    await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
    await page.goto(`${base}/${p}.html${cam ? "?cpu&fakedet&nosw" : "?nosw"}`);
    await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
    await sleep(500);
    return page;
  };
  /** run a recipe and collect; every failure becomes the check's failure */
  const run = async (p, lang, drive, cam) => {
    let page = null;
    try {
      page = await open(p, lang, cam);
      await drive(page);
      const o = await page.evaluate(COLLECT);
      for (const k of OFFK.concat(["on"])) if (o[k + "Err"] || !o[k]) throw new Error(`no ${k} paper: ${o[k + "Err"] || "empty"}`);
      return o;
    } finally { if (page) try { await page.close(); } catch { /* closed */ } }
  };
  const hs = (name, y) => async page => {
    await page.evaluate(setSel("hsName", name));
    await page.evaluate(setSel("hsDay", "15")); await page.evaluate(setSel("hsMonth", "5")); await page.evaluate(setSel("hsYear", y || "2533"));
    await page.evaluate(setSel("hsTime", "07:30"));
    await page.evaluate(() => document.getElementById("hsGo").click()); await page.waitFor(sections(3), 25000);
  };
  const palm = nick => async page => {
    await page.waitFor(`!!(window.__palm && document.getElementById("plEngine").classList.contains("ok"))`, 15000);
    await page.evaluate(setSel("plNick", nick));
    await page.evaluate(() => document.getElementById("plStartCam").click());
    await page.waitFor(`document.querySelector("#plCam.live") && !document.getElementById("plSnap").hidden`, 15000);
    await page.evaluate(d => { window.__dets = d; }, [HAND]); await sleep(600);
    await page.evaluate(() => document.getElementById("plSnap").click());
    await page.waitFor(`!document.getElementById("plEdit").hidden && !!window.__palm.S.lines && !window.__palm.S.busy`, 25000);
    await page.evaluate(() => document.getElementById("plRead").click());
    await page.waitFor(`!document.getElementById("plResult").hidden && document.querySelectorAll("#plNarr .fa-section").length >= 3`, 25000);
  };
  const face = nick => async page => {
    await page.evaluate(setSel("frNick", nick));
    await page.evaluate(() => document.getElementById("frStartCam").click());
    await page.waitFor(`!document.getElementById("frRead").hidden && document.querySelector("#frCam.live")`, 15000);
    await page.evaluate(d => { window.__dets = d; }, [FACE]);
    await page.waitFor(`!document.getElementById("frRead").disabled`, 10000);
    await page.evaluate(() => document.getElementById("frRead").click());
    await page.waitFor(`!document.getElementById("frResult").hidden && ` + sections(3), 25000);
  };
  const lc = async page => {
    await page.evaluate(() => { document.getElementById("lcDay").value = "15"; document.getElementById("lcMonth").value = "5"; document.getElementById("lcYear").value = "2533"; document.getElementById("lcTime").value = "07:30"; document.querySelector("#lcForm button[type=submit]").click(); });
    await page.waitFor(sections(2), 20000);
  };
  const report = (name, clearAfter) => async page => {
    await page.waitFor(() => window.__rp && document.getElementById("rpMode").textContent.length > 10, 10000);
    await page.evaluate(n => {
      document.querySelector('[data-rp-type="report_basic"]').click();
      const set = (id, v) => { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); } };
      set("rpADay", "15"); set("rpAMonth", "5"); set("rpAYear", "2533"); document.getElementById("rpName").value = n; document.getElementById("rpGo").click();
    }, name);
    await page.waitFor(() => document.querySelectorAll("#rpOut .rp-part").length >= 3, 15000);
    if (clearAfter) { await page.evaluate(() => { const e = document.getElementById("rpName"); e.value = ""; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); }); await sleep(600); }
  };
  const numbers = (id, v) => async page => {
    const tab = { nmPhone: "phone", nmPlate: "plate" }[id];
    await page.evaluate(t => { const b = document.querySelector('#nmTabs [data-tab="' + t + '"], #nmTabs [data-kind="' + t + '"], #nmTabs [data-mode="' + t + '"]') || [...document.querySelectorAll("#nmTabs [role=tab]")].find(x => (x.id || "").toLowerCase().includes(t)); if (b) b.click(); }, tab);
    await sleep(300); await page.evaluate(setSel(id, v)); await page.evaluate(() => document.getElementById("nmGo").click()); await page.waitFor(sections(2), 20000);
  };
  /** the needles found on which papers / the card */
  const found = (o, needles, keys) => {
    const bad = [];
    for (const k of keys) for (const n of needles) {
      const t = o[k] || "", hit = n instanceof RegExp ? n.exec(t) : t.includes(n) ? { index: t.indexOf(n), 0: n } : null;
      if (hit) bad.push(`${k}: ${n} in …${t.slice(Math.max(0, hit.index - 50), hit.index + String(hit[0]).length + 30)}…`);
    }
    return bad;
  };

  try {
    for (const nm of ["明", "ฮ", "Q"]) {
      await check(`E1 [horoscope/th] 1-character name ${nm}: "คุณ${nm}" on no paper (A4 / short / 80 mm) and not on the card`, async () => {
        const o = await run("horoscope", "th", hs(nm));
        const bad = found(o, ["คุณ" + nm], OFFK.concat(["card"]));
        assert(!bad.length, bad.join("; "));
      });
    }
    for (const [nm, needle] of [["明", "คุณ明"], ["<มานี>", "มานี"]]) {
      await check(`E2 [palm/th] name typed ${S(nm)}: ${S(needle)} on no paper and not on the card`, async () => {
        const o = await run("palm", "th", palm(nm), true);
        const bad = found(o, [needle], OFFK.concat(["card"]));
        assert(!bad.length, bad.join("; "));
      });
    }
    for (const [nm, needle] of [["ฮ", "คุณฮ"], ["<มานี>", "มานี"]]) {
      await check(`E3 [faceread/th] name typed ${S(nm)}: ${S(needle)} on no paper and not on the card`, async () => {
        const o = await run("faceread", "th", face(nm), true);
        const bad = found(o, [needle], OFFK.concat(["card"]));
        assert(!bad.length, bad.join("; "));
      });
    }
    for (const lang of ["th", "en", "zh"]) {
      await check(`E4 [bazi/${lang}] OFF: no day / hour pillar 庚辰, no run of pillars, no exact age; Day Master and animal year kept; ON prints 庚辰`, async () => {
        const o = await run("bazi", lang, lc);
        const bad = found(o, ["庚辰", PILLARS3, { th: AGE_TH, en: AGE_EN, zh: AGE_ZH }[lang]], OFFK);
        if (!o.a4.includes({ th: "เจ้าชะตา", en: "Day Master", zh: "日主" }[lang])) bad.push("a4: Day Master missing");
        // relock11: bazi TH prints no "มะเมีย" even with ON (the page shows the animal year as the year pillar), and ZH "马" was met by
        // "马上"; now the year pillar 庚午 (午 = the Horse) must be on the full OFF paper (as N10; the short / 80 mm papers carry no chart), and an animal-year word
        // the ON paper holds must also be on the full OFF paper
        // relock21 (owner inbox entry 83 item 1): relock11's unconditional ZH "马" on the full OFF paper was met only by text unrelated to
        // the person ("马上" in a seeded sentence, the current year's Horse lines) and fails on correct output on a clock with none of it
        // (before 立春 2026; from 2027-02, a Goat year). The page prints the person's animal year as the year pillar 庚午: the ON paper
        // must now print it (the chart was computed, not vacuous), the full OFF paper keeps it (above), and every animal-year word the ON
        // paper prints ("马" / "馬" / "Horse" included) must be on the full OFF paper too
        if (!o.on.includes("庚午")) bad.push("ON: the year pillar 庚午 is not printed (the page's animal year)");
        if (!o.a4.includes("庚午")) bad.push("a4: year pillar 庚午 missing");
        for (const w of ["มะเมีย", "ปีม้า", "Horse", "午马", "午馬", "马年", "馬年", "马", "馬"]) if (o.on.includes(w) && !o.a4.includes(w)) bad.push("a4: animal year " + w + " missing");
        if (!o.on.includes("庚辰")) bad.push("ON: 庚辰 not printed");
        assert(!bad.length, bad.join("; "));
      });
    }
    await check(`E5 [report/th] OFF: no run of three pillars, no exact age`, async () => {
      const o = await run("report", "th", report("ทดสอบqx", false));
      const bad = found(o, [PILLARS3, AGE_TH], OFFK);
      assert(!bad.length, bad.join("; "));
    });
    await check(`E5 [report/th] a name cleared from the field after the report is made: on no paper`, async () => {
      const o = await run("report", "th", report("ทองดีqx", true));
      const bad = found(o, ["ทองดีqx"], OFFK);
      assert(!bad.length, bad.join("; "));
    });
    await check(`E6 [lifegraph/th] OFF: no exact age`, async () => {
      const o = await run("lifegraph", "th", lc);
      const bad = found(o, [AGE_TH], OFFK);
      assert(!bad.length, bad.join("; "));
    });
    for (const [id, v] of [["nmPhone", "0891112233"], ["nmPlate", "9กฮ 7731"]]) {
      await check(`E7 [numbers/th] ${id} OFF: no pair or sum number on paper or the card; every reading heading on screen is on the full paper`, async () => {
        const o = await run("numbers", "th", numbers(id, v));
        const bad = found(o, [/คู่\s*\d/, /ผลรวม(?:ทั้งป้าย|ค่าอักษร)?\s*\d/], OFFK.concat(["card"]));
        if (!o.heads.length) bad.push("no reading headings on screen");
        for (const h of o.heads) if (!o.a4.includes(h)) bad.push("heading missing on the full paper: " + h);
        assert(!bad.length, bad.join("; "));
      });
    }
    for (const [lang, ws] of [["th", ["มะโรง"]], ["en", ["Dragon"]], ["zh", ["龙", "龍"]]]) {
      await check(`N10b [horoscope/${lang}] born 2531 / 1988 (Dragon; 2026 is a Horse year): the full OFF paper keeps the birth animal year`, async () => {
        const o = await run("horoscope", lang, hs("Qxname", "2531"));
        assert(ws.some(w => o.a4.includes(w)), "animal year " + ws.join(" / ") + " missing on the full OFF paper | " + o.a4.slice(0, 200));
      });
    }
  } finally { try { await browser.close(); } catch { /* closed */ } }
}
