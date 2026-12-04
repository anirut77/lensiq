// tests/e2e/fortune-print-gaps16.e2e.mjs — fortune-print relock16 (2026-12-05), coordinator after the Fable review of 09cbd0e5.
// Chrome, 375 px. Written before the fix; must fail on 09cbd0e5. Papers from LQPrint.build (full A4, short A4, 80 mm, include OFF),
// the card from LQShare.model with include {} (personal details off). Birth 15 May 2533 (1990) 07:30, synthetic.
//   G1a  stale birth, fields emptied right after the reading is built (before anything else happens on the page): bazi, lifegraph,
//        lek7, taksa, horoscope, report, zodiac, TH / EN / ZH: the birth (date in any form, year BE / CE, time, day pillar 庚辰,
//        age 36, the lagna / ascendant with its sign) is on no OFF paper and not on the card, and the "include" switch is shown
//        (the sidereal sign's own range "15 May – 14 Jun" is the sign's and stays, entry 73)
//   G1b  the birth changed (another day and year typed) with the reading still on screen: bazi TH, lifegraph ZH, horoscope EN,
//        report TH: the earlier birth is on no OFF paper / card; the live papers before the change hold none of it either
//   G1c  emptied, then another birth typed: bazi EN, horoscope ZH, zodiac TH, report EN: the same
//   G2   a name typed with two inner spaces or a tab: faceread TH / EN, palm TH, horoscope ZH: the name (any spacing, any case) is
//        on no OFF paper and not on the card
// Synthetic inputs only (no person).
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const STUBS = `(() => { window.__sp = { printed: 0 }; window.print = () => { window.__sp.printed++; }; })()`;
const detScript = `(() => { window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" }; window.__dets = []; window.__LQ_FAKE_DET = () => window.__dets.map(d => Object.assign({}, d)); })();`;
const FACE = { x: 0.35, y: 0.2, w: 0.3, h: 0.45, score: 0.95 }, HAND = { x: 0.35, y: 0.18, w: 0.3, h: 0.6, score: 0.95, side: "right" };
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const SET = `window.__set = (id, v) => { const e = document.getElementById(id); if (!e) return id + ":none"; if (e.tagName === "SELECT" && v === "") e.selectedIndex = 0; else e.value = v;
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); return id; };`;
const setAll = pairs => `(() => { ${SET} return ${S(pairs)}.map(([id, v]) => window.__set(id, v)); })()`;

const COLLECT = `(async () => {
  window.dispatchEvent(new Event("scroll"));
  for (let i = 0; i < 80 && !window.LQShare; i++) await new Promise(r => setTimeout(r, 100));
  await window.LQShare.printReady();
  await new Promise(r => setTimeout(r, 300));
  const txt = pv => { if (!pv) return ""; const c = pv.cloneNode(true); c.querySelectorAll("style").forEach(s => s.remove()); return c.textContent.replace(/\\s+/g, " "); };
  const out = {};
  for (const [k, o] of [["a4", { include: false }], ["short", { include: false, short: true }], ["r80", { include: false, size: "80mm" }]]) {
    let pv = null; try { pv = window.LQPrint.build(o); } catch (e) { out[k + "Err"] = String(e); }
    out[k] = txt(pv); window.LQPrint.unmount();
  }
  const r = window.LQShare.resultFor(null);
  try { out.card = window.LQShare.model(r, {}).text; } catch (e) { out.card = "ERR " + e.message; }
  const b = r && document.querySelector('[data-lq-sp="print"][data-lq-sp-for="' + r.root + '"]');
  const l = r && document.querySelector('[data-lq-sp-opt][data-lq-sp-for="' + r.root + '"]');
  out.opt = !b || !b.offsetParent ? "no print button" : !l ? "none" : l.hidden ? "hidden" : "shown";
  return out;
})()`;
const KEYS = ["a4", "short", "r80", "card"];
const SIGNS = "เมษ|พฤษภ|เมถุน|มิถุน|กรกฎ|สิงห์|กันย์|ตุลย์|พิจิก|ธนู|มังกร|กุมภ์|มีน|Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces|白羊|金牛|双子|巨蟹|狮子|处女|天秤|天蝎|射手|摩羯|水瓶|双鱼";
const OWN = ["1990", "2533", "07:30", "7:30", "15/5/", "15 พ.ค", "15 พฤษภาคม", "May 15", "15 May", "5月15", "庚辰", "อายุ 36", "36 ปี", "36岁", "age 36", "aged 36", "36 years"];
const OWN_RE = [new RegExp("(?:ลัคนา|\\bascendant\\b|\\brising\\s+sign\\b|上升(?:星座)?)[^。.!?()（）]{0,16}?(?:" + SIGNS + ")", "i")];
// the sidereal sign's own date range (owner inbox entry 73: the sign and its range print) is the sign's, not the birth date
const SIGN_RANGE = /(?:15 พ\.ค\.|15 May|5月15日)\s*[–-]\s*(?:14 มิ\.ย\.|14 Jun|6月14日)/g;
const hits = (o, needles, res) => {
  const out = [];
  for (const k of KEYS) {
    const t = String(o[k] || "").replace(SIGN_RANGE, "‹sign range›");
    for (const m of needles) { const i = t.indexOf(m); if (i >= 0) out.push(`${k} "${m}": …${t.slice(Math.max(0, i - 50), i + m.length + 25)}…`); }
    for (const re of res || []) { const x = re.exec(t); if (x) out.push(`${k} ${re}: …${t.slice(Math.max(0, x.index - 40), x.index + x[0].length + 20)}…`); }
  }
  return out;
};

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
  /* recipes: build the reading from the 15 May 1990 07:30 birth; fields: the birth fields (to empty); other: another birth */
  const LC = {
    fields: ["lcDay", "lcMonth", "lcYear", "lcTime"], other: [["lcDay", "1"], ["lcYear", "2540"]],
    drive: async page => { await page.evaluate(setAll([["lcDay", "15"], ["lcMonth", "5"], ["lcYear", "2533"], ["lcTime", "07:30"]]));
      await page.evaluate(() => document.querySelector("#lcForm button[type=submit]").click()); await page.waitFor(sections(2), 20000); },
  };
  const R = {
    bazi: LC, lifegraph: LC, lek7: LC, taksa: LC,
    horoscope: { fields: ["hsName", "hsDay", "hsMonth", "hsYear", "hsTime"], other: [["hsDay", "1"], ["hsYear", "2540"], ["hsName", "Zed"]],
      drive: async page => { await page.evaluate(setAll([["hsName", "ทองดีqx"], ["hsDay", "15"], ["hsMonth", "5"], ["hsYear", "2533"], ["hsTime", "07:30"]]));
        await page.evaluate(() => document.getElementById("hsGo").click()); await page.waitFor(sections(3), 25000); } },
    report: { fields: ["rpName", "rpADay", "rpAMonth", "rpAYear", "rpATime"], other: lang => [["rpADay", "1"], ["rpAYear", lang === "th" ? "2540" : "1997"]],
      drive: async (page, lang) => {
        await page.waitFor(`!!(window.__rp && document.getElementById("rpMode").textContent.length > 10)`, 10000);
        await page.evaluate(`document.querySelector('[data-rp-type="report_basic"]').click()`);
        await page.evaluate(setAll([["rpADay", "15"], ["rpAMonth", "5"], ["rpAYear", lang === "th" ? "2533" : "1990"], ["rpATime", "07:30"], ["rpName", "ทองดีqx"]]));
        await page.evaluate(() => document.getElementById("rpGo").click());
        await page.waitFor(`document.querySelectorAll("#rpOut .rp-part").length >= 1`, 20000); await sleep(2500); } },
    zodiac: { fields: ["zdDay", "zdMonth", "zdBirthYear"], other: [["zdDay", "1"], ["zdMonth", "5"], ["zdBirthYear", "2540"]],
      drive: async page => { await page.evaluate(setAll([["zdDay", "15"], ["zdMonth", "5"], ["zdBirthYear", "2533"]])); await sleep(300);
        await page.evaluate(() => document.getElementById("zdForm").requestSubmit()); await page.waitFor(sections(3), 20000); } },
  };
  const other = (p, lang) => (typeof R[p].other === "function" ? R[p].other(lang) : R[p].other);
  const empty = p => R[p].fields.map(id => [id, ""]);
  const papers = o => { for (const k of KEYS) if (o[k + "Err"] || !o[k] || /^ERR/.test(o[k])) throw new Error(`no ${k}: ${o[k + "Err"] || o[k] || "empty"}`); };

  try {
    // G1a: emptied right after the reading is built
    for (const p of ["bazi", "lifegraph", "lek7", "taksa", "horoscope", "report", "zodiac"]) for (const lang of ["th", "en", "zh"]) {
      await check(`G1a [${p}/${lang}] the birth fields emptied with the reading on screen: the birth is on no OFF paper and not on the card; the switch is shown`, async () => {
        const page = await open(p, lang);
        try {
          await R[p].drive(page, lang);
          await page.evaluate(setAll(empty(p))); await sleep(400);
          const o = await page.evaluate(COLLECT); papers(o);
          const bad = hits(o, OWN.concat(["ทองดีqx"]), OWN_RE);
          if (o.opt !== "shown") bad.push("the include switch: " + o.opt);
          assert(!bad.length, bad.join("; "));
        } finally { await page.close(); }
      });
    }
    // G1b: changed; G1c: emptied, then another birth typed
    for (const [tag, p, lang, steps] of [
      ["G1b", "bazi", "th", ["other"]], ["G1b", "lifegraph", "zh", ["other"]], ["G1b", "horoscope", "en", ["other"]], ["G1b", "report", "th", ["other"]],
      ["G1c", "bazi", "en", ["empty", "other"]], ["G1c", "horoscope", "zh", ["empty", "other"]], ["G1c", "zodiac", "th", ["empty", "other"]], ["G1c", "report", "en", ["empty", "other"]],
    ]) {
      await check(`${tag} [${p}/${lang}] the birth ${steps.join(" then ")} with the reading on screen: the earlier birth is on no OFF paper and not on the card`, async () => {
        const page = await open(p, lang);
        try {
          await R[p].drive(page, lang);
          const live = await page.evaluate(COLLECT); papers(live);
          for (const s of steps) { await page.evaluate(setAll(s === "empty" ? empty(p) : other(p, lang))); await sleep(400); }
          const o = await page.evaluate(COLLECT); papers(o);
          const bad = hits(live, OWN.concat(["ทองดีqx"]), OWN_RE).map(x => "live " + x).concat(hits(o, OWN.concat(["ทองดีqx"]), OWN_RE));
          if (o.opt !== "shown") bad.push("the include switch: " + o.opt);
          assert(!bad.length, bad.join("; "));
        } finally { await page.close(); }
      });
    }
    // G2: a name with two inner spaces or a tab
    const camDrive = {
      palm: async (page, nick) => {
        await page.waitFor(`!!(window.__palm && document.getElementById("plEngine").classList.contains("ok"))`, 15000);
        await page.evaluate(setAll([["plNick", nick]]));
        await page.evaluate(() => document.getElementById("plStartCam").click());
        await page.waitFor(`document.querySelector("#plCam.live") && !document.getElementById("plSnap").hidden`, 15000);
        await page.evaluate(d => { window.__dets = d; }, [HAND]); await sleep(600);
        await page.evaluate(() => document.getElementById("plSnap").click());
        await page.waitFor(`!document.getElementById("plEdit").hidden && !!window.__palm.S.lines && !window.__palm.S.busy`, 25000);
        await page.evaluate(() => document.getElementById("plRead").click());
        await page.waitFor(`!document.getElementById("plResult").hidden && document.querySelectorAll("#plNarr .fa-section").length >= 3`, 25000);
      },
      faceread: async (page, nick) => {
        await page.evaluate(setAll([["frNick", nick], ["frAge", "36"]]));
        await page.evaluate(() => document.getElementById("frStartCam").click());
        await page.waitFor(`!document.getElementById("frRead").hidden && document.querySelector("#frCam.live")`, 15000);
        await page.evaluate(d => { window.__dets = d; }, [FACE]);
        await page.waitFor(`!document.getElementById("frRead").disabled`, 10000);
        await page.evaluate(() => document.getElementById("frRead").click());
        await page.waitFor(`!document.getElementById("frResult").hidden && ` + sections(3), 25000);
      },
      horoscope: async (page, nick) => {
        await page.evaluate(setAll([["hsName", nick], ["hsDay", "15"], ["hsMonth", "5"], ["hsYear", "2533"], ["hsTime", "07:30"]]));
        await page.evaluate(() => document.getElementById("hsGo").click()); await page.waitFor(sections(3), 25000);
      },
    };
    for (const [p, lang, nick, marks] of [
      ["faceread", "th", "Bob  Smithqx", ["Smithqx"]], ["faceread", "en", "Bob\tSmithqx", ["Smithqx"]],
      ["palm", "th", "สมใจ  ทดสอบqx", ["ทดสอบqx"]], ["horoscope", "zh", "Bob  Smithqx", ["Smithqx"]],
    ]) {
      await check(`G2 [${p}/${lang}] the name typed as ${S(nick)}: on no OFF paper and not on the card, however it is spaced`, async () => {
        const page = await open(p, lang, p !== "horoscope");
        try {
          await camDrive[p](page, nick);
          const o = await page.evaluate(COLLECT); papers(o);
          const low = Object.fromEntries(KEYS.map(k => [k, String(o[k] || "").toLowerCase()]));
          const bad = hits(low, marks.map(m => m.toLowerCase()));
          assert(!bad.length, bad.join("; "));
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
