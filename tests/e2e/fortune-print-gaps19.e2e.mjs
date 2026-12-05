// tests/e2e/fortune-print-gaps19.e2e.mjs — fortune-print relock19 (2026-12-05), coordinator after the Fable review of df19b9a6.
// Chrome, 375 px. Written before the fix; must fail on df19b9a6. Papers from LQPrint.build (A4 / short A4 / 80 mm with include OFF
// and ON), the card from LQShare.model (OFF: {}, ON: { birth: true }), the "include" switch, LQShare.personal(). Synthetic values only.
//   X1  report TH / EN / ZH: A's report, the fields changed to B, the language switched (the report is re-composed from the fields):
//       ON papers / ON card hold neither A's name nor A's birth year; OFF holds no name or birth year of A or B
//   X2  fengshui: A's kua and reading, then B's kua and a re-read (TH: #fsAgain; EN: the language): OFF holds no birth year of A / B
//   X3  faceread / palm TH / EN / ZH: the nickname typed at reading time is on the ON paper header and the ON card although the
//       reading text may not hold it; OFF holds it nowhere
//   X5  horoscope TH: A then B (no next person): B's papers, cards, switch and personal() are those of a fresh page with B only;
//       tarot TH: A's spread, "again", B's spread: nothing of A's question in personal() or on any paper / card; planner TH: A then
//       B (direct, and after "again"): personal() and papers as a fresh page with B only
//   W   a consent withdrawal (FortuneKit.dropTick) with a reading on screen (zodiac TH): the reading leaves the screen, nothing can
//       be printed or shared from it; person B's reading after it is that of a fresh page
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
  out.personal = JSON.stringify(window.LQShare.personal());
  const el = r && document.querySelector(r.printRoot || r.root); out.screen = el ? el.innerText.replace(/\\s+/g, " ") : "";
  return out;
})()`;
const OFF = ["a4", "short", "r80", "card"], ON = ["on", "onShort", "on80", "cardOn"], KEYS = OFF.concat(ON);
const first = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
const same = (o, c, keys) => {
  const bad = [];
  for (const k of keys) if (String(o[k]) !== String(c[k])) { const i = first(String(o[k]), String(c[k])); bad.push(`${k} differs from a fresh page at ${i}: …${String(o[k]).slice(Math.max(0, i - 40), i + 60)}… / fresh …${String(c[k]).slice(Math.max(0, i - 40), i + 60)}…`); }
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
  const papers = o => { for (const k of KEYS) if (o[k + "Err"] || !o[k] || /^ERR/.test(o[k])) throw new Error(`no ${k}: ${o[k + "Err"] || o[k] || "empty"}`); };
  const toLang = l => async page => { await page.evaluate(l => window.LQI18N.setLang(l), l); await page.waitFor(`document.documentElement.lang === ${S(HTML_LANG[l])}`, 15000); await sleep(2500); };
  const rp = (name, d, m, y, t) => async page => {
    await page.waitFor(`!!window.__rp && document.getElementById("rpMode").textContent.length > 10`, 10000);
    await page.evaluate(([n, d, m, y, t]) => { document.querySelector('[data-rp-type="report_basic"]').click();
      const set = (id, v) => { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); } };
      const th = document.documentElement.lang === "th"; set("rpADay", d); set("rpAMonth", m); set("rpAYear", th ? String(+y + 543) : y); set("rpATime", t); set("rpName", n);
      document.getElementById("rpGo").click(); }, [name, d, m, y, t]);
    await page.waitFor(`document.querySelectorAll("#rpOut .rp-part").length >= 1`, 20000); await sleep(2500);
  };
  const face = nick => async page => {
    await page.evaluate(setAll([["frNick", nick], ["frAge", ""]]));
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
  const hs = (n, d, m, y, t) => async page => { await page.evaluate(setAll([["hsName", n], ["hsDay", d], ["hsMonth", m], ["hsYear", y], ["hsTime", t]]));
    await page.evaluate(click("hsGo")); await page.waitFor(sections(3), 25000); await sleep(600); };
  const tarot = q => async page => {
    await page.evaluate(setAll([["trQuestion", q]]));
    await page.evaluate(() => { document.querySelector('input[value="three"]').click(); document.querySelector('input[value="love"]').click(); document.getElementById("trStart").click(); });
    await page.waitFor(`!!document.getElementById("trAuto").offsetParent`, 10000); await page.evaluate(click("trAuto"));
    await page.waitFor(`!document.getElementById("trReveal").hidden`, 10000); await page.evaluate(click("trReveal"));
    await page.waitFor(`!document.getElementById("trResult").hidden && ` + sections(3), 30000); await sleep(400);
  };
  const plan = bd => async page => {
    await page.evaluate(bd => { const b = document.querySelector(".pl-bd"); b.value = bd; b.dispatchEvent(new Event("input", { bubbles: true })); b.dispatchEvent(new Event("change", { bubbles: true }));
      const f = document.getElementById("plFrom"); if (!f.value) { f.selectedIndex = 1; f.dispatchEvent(new Event("change", { bubbles: true })); } document.getElementById("plForm").requestSubmit(); }, bd);
    await page.waitFor(`!document.getElementById("plResult").hidden`, 20000); await sleep(1500);
  };
  const zd = async page => { await page.evaluate(setAll([["zdDay", "15"], ["zdMonth", "5"], ["zdBirthYear", "2533"]])); await sleep(300);
    await page.evaluate(() => document.getElementById("zdForm").requestSubmit()); await page.waitFor(sections(3), 20000); await sleep(400); };
  const zdAnimal = async page => { await page.evaluate(() => { document.querySelector('input[name="zdAnimal"][value="6"]').click(); document.getElementById("zdForm").requestSubmit(); });
    await page.waitFor(sections(3), 20000); await sleep(400); };
  /** the steps on one page, then the same B on a fresh page */
  const versus = async (p, lang, steps, B, keys) => {
    const page = await open(p, lang); let after, fresh;
    try { for (const s of steps) await s(page); after = await page.evaluate(COLLECT); papers(after); } finally { await page.close(); }
    const ctl = await open(p, lang);
    try { await B(ctl); await loadShare(ctl); fresh = await ctl.evaluate(COLLECT); papers(fresh); } finally { await ctl.close(); }
    return same(after, fresh, keys);
  };
  const A_NAME = "ทองดีqx", B_NAME = "มานีzz";

  try {
    for (const [lang, to] of [["th", "en"], ["en", "zh"], ["zh", "en"]]) {
      await check(`X1 [report/${lang}] A's report, the fields changed to B, the language switched to ${to}: ON papers / card hold no name or birth year of A; OFF none of A or B`, async () => {
        const page = await open("report", lang);
        try {
          await rp(A_NAME, "15", "5", "1990", "07:30")(page); await loadShare(page);
          await page.evaluate(th => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
            set("rpName", "มานีzz"); set("rpADay", "3"); set("rpAMonth", "9"); set("rpAYear", th ? "2540" : "1997"); set("rpATime", "10:10"); }, lang === "th");
          await toLang(to)(page);
          const o = await page.evaluate(COLLECT); papers(o);
          // ON is one person: the one the report on screen is now made from (B if it was re-composed from the fields, else A)
          const isB = o.screen.includes(B_NAME) || /2540|1997/.test(o.screen), other = isB ? [A_NAME, "2533", "1990", "07:30"] : [B_NAME, "2540", "1997", "10:10"];
          const bad = holds(o, ON, other).map(x => `ON (report on screen made from ${isB ? "B" : "A"}) ` + x).concat(holds(o, OFF, [A_NAME, B_NAME, "2533", "1990", "2540", "1997"]).map(x => "OFF " + x));
          if (o.opt !== "shown") bad.push("the include switch: " + o.opt);
          assert(!bad.length, bad.join("; "));
        } finally { await page.close(); }
      });
    }
    for (const [lang, how] of [["th", "again"], ["en", "language"]]) {
      await check(`X2 [fengshui/${lang}] A's kua and reading, then B's kua and a re-read (${how}): no birth year of A or B on the OFF papers / card`, async () => {
        const page = await open("fengshui", lang);
        try {
          const kua = (d, m, y) => async pg => { await pg.evaluate(setAll([["fsDay", d], ["fsMonth", m], ["fsEra", "be"], ["fsYear", y]])); await pg.evaluate(() => document.getElementById("fsKuaForm").requestSubmit()); await sleep(600); };
          await kua("15", "6", "2533")(page); await page.evaluate(click("fsReadBtn")); await page.waitFor(sections(2), 15000); await sleep(600); await loadShare(page);
          await kua("3", "9", "2540")(page);
          if (how === "again") { await page.evaluate(click("fsAgain")); await sleep(2500); } else await toLang("zh")(page);
          const o = await page.evaluate(COLLECT); papers(o);
          const bad = holds(o, OFF, ["2533", "1990", "2540", "1997"]);
          assert(!bad.length, bad.join("; "));
        } finally { await page.close(); }
      });
    }
    for (const [p, lang] of [["faceread", "th"], ["faceread", "en"], ["faceread", "zh"], ["palm", "th"], ["palm", "en"], ["palm", "zh"]]) {
      await check(`X3 [${p}/${lang}] the nickname typed at reading time: on the ON paper header (A4 / short / 80 mm) and the ON card; on no OFF paper / card`, async () => {
        const page = await open(p, lang, { cam: true });
        try {
          await (p === "palm" ? palm(A_NAME) : face(A_NAME))(page); await loadShare(page);
          const o = await page.evaluate(COLLECT); papers(o);
          const bad = ON.filter(k => !o[k].includes(A_NAME)).map(k => `${k} lacks the nickname: …${o[k].slice(0, 90)}…`);
          bad.push(...holds(o, OFF, [A_NAME]).map(x => "OFF " + x));
          assert(!bad.length, bad.join("; "));
        } finally { await page.close(); }
      });
    }
    await check(`X5 [horoscope/th] A, then B with no next-person control: B's papers, cards, switch and personal() are those of a fresh page with B only`, async () => {
      const bad = await versus("horoscope", "th", [hs(A_NAME, "15", "5", "2533", "07:30"), loadShare, hs("", "3", "9", "2540", "")], hs("", "3", "9", "2540", ""), KEYS.concat(["opt", "personal"]));
      assert(!bad.length, bad.join("; "));
    });
    await check(`X5 [tarot/th] A's spread, "again", B's spread: nothing of A's question in personal() or on any paper / card`, async () => {
      const page = await open("tarot", "th");
      try {
        await tarot("รักแท้ของทองดีqxอยู่ไหนzz")(page); await loadShare(page); await page.evaluate(click("trAgain")); await sleep(600);
        await tarot("งานใหม่จะดีไหม")(page);
        const o = await page.evaluate(COLLECT); papers(o);
        const bad = holds(o, KEYS.concat(["personal"]), [A_NAME, "อยู่ไหนzz", "รักแท้ของ"]);
        assert(!bad.length, bad.join("; "));
      } finally { await page.close(); }
    });
    for (const [what, mid] of [["direct", []], ["after again", [async page => { await page.evaluate(click("plAgain")); await sleep(500); }]]]) {
      await check(`X5 [planner/th] A, then B (${what}): personal() and papers as a fresh page with B only`, async () => {
        const bad = await versus("planner", "th", [plan("1990-05-15"), loadShare, ...mid, plan("1997-09-03")], plan("1997-09-03"), KEYS.concat(["personal"]));
        assert(!bad.length, bad.join("; "));
      });
    }
    await check(`W [zodiac/th] a consent withdrawal (FortuneKit.dropTick) with A's reading on screen: it leaves the screen, nothing prints / shares; B after it as a fresh page`, async () => {
      const page = await open("zodiac", "th"); let after;
      const bad = [];
      try {
        await zd(page); await loadShare(page);
        await page.evaluate(setAll([["zdDay", ""], ["zdMonth", ""], ["zdBirthYear", ""]]));
        await page.evaluate(() => window.FortuneKit.dropTick()); await sleep(600);
        const w = await page.evaluate(() => ({ shown: !document.getElementById("zdResult").hidden && !!document.getElementById("zdResult").offsetParent, build: !!window.LQPrint && !!window.LQPrint.build({ include: false }),
          allowed: window.LQShare.allowed(document), personal: JSON.stringify(window.LQShare.personal()) }));
        await page.evaluate(() => window.LQPrint && window.LQPrint.unmount());
        if (w.shown) bad.push("A's reading is still on screen");
        if (w.build) bad.push("a paper can still be built");
        if (w.allowed) bad.push("print / share still allowed");
        for (const n of ["2533", "1990", "15"]) if (w.personal.includes('"' + n)) bad.push("personal() still holds " + n + ": " + w.personal);
        await zdAnimal(page); after = await page.evaluate(COLLECT); papers(after);
      } finally { await page.close(); }
      const ctl = await open("zodiac", "th");
      try { await zdAnimal(ctl); await loadShare(ctl); const fresh = await ctl.evaluate(COLLECT); papers(fresh); bad.push(...same(after, fresh, KEYS.concat(["opt", "personal"]))); } finally { await ctl.close(); }
      assert(!bad.length, bad.join("; "));
    });
  } finally { await browser.close(); }
}
