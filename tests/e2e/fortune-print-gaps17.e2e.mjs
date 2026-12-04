// tests/e2e/fortune-print-gaps17.e2e.mjs — fortune-print relock17 (2026-12-05), coordinator after the Fable review of baa19510.
// Chrome, 375 px. Written before the fix; must fail on baa19510. Papers from LQPrint.build (A4 / short A4 / 80 mm with include OFF,
// A4 with include ON), the card from LQShare.model (OFF: {}, ON: { birth: true }). Synthetic values only (no person).
//   N1  person A reads, the page's own next-person control is pressed, person B reads: zodiac / horoscope / lifegraph / bazi
//       TH / EN / ZH: B's papers (ON and OFF) and cards (ON and OFF) and the "include" switch are exactly those of a fresh page
//       where only B read (nothing of A held: no union with A, no A value scrubbed out of B); zodiac B with nothing typed (animal
//       only). faceread / palm TH / EN / ZH (their wording varies per run): A's nickname is on none of B's papers / cards; faceread
//       B with nothing typed has the switch state of a fresh page.
//   N1i the kiosk idle reset (zodiac ?kiosk, timers sped up) between A and B: the same as a fresh page with B only
//   N1r a second reading with other data on the same page, no next-person control (bazi EN, horoscope ZH): the same as a fresh page
//       with that reading only (one reading = one snapshot)
//   N1s slow network: the share module arrives only after a second reading was built and its fields emptied (bazi TH): no value
//       of either reading on the OFF papers / card
//   N4  a name with SARA AM (ำ) or in NFD, typed with two spaces or a tab (faceread TH / EN, palm TH): on no OFF paper / OFF card
// N2 / N3 are the switch and the OFF scrub of N1 / N1i (a fresh page's state and text).
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const STUBS = `(() => { window.__sp = { printed: 0 }; window.print = () => {}; })()`;
const detScript = `(() => { window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" }; window.__dets = []; window.__LQ_FAKE_DET = () => window.__dets.map(d => Object.assign({}, d)); })();`;
// the kiosk idle timeout (60 s) runs in 0.3 s while window.__fast is set
const FAST_IDLE = `(() => { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, window.__fast && ms >= 30000 ? 300 : ms, ...a); })()`;
// the share module's script is held until window.__releaseShare() (a slow network)
const SLOW_SHARE = `(() => { const ap = Node.prototype.appendChild, held = []; window.__releaseShare = () => { held.splice(0).forEach(([p, n]) => ap.call(p, n)); };
  Node.prototype.appendChild = function (n) { if (n && n.tagName === "SCRIPT" && /fortune-share\\.js/.test(n.src || "")) { held.push([this, n]); return n; } return ap.call(this, n); }; })()`;
const FACE = { x: 0.35, y: 0.2, w: 0.3, h: 0.45, score: 0.95 }, HAND = { x: 0.35, y: 0.18, w: 0.3, h: 0.6, score: 0.95, side: "right" };
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const setAll = pairs => `(() => { const out = []; for (const [id, v] of ${S(pairs)}) { const e = document.getElementById(id); if (!e) { out.push(id + ":none"); continue; }
  if (e.tagName === "SELECT" && v === "") e.selectedIndex = 0; else e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); out.push(id); } return out; })()`;
const click = id => `document.getElementById(${S(id)}).click()`;

const COLLECT = `(async () => {
  window.dispatchEvent(new Event("scroll"));
  for (let i = 0; i < 80 && !window.LQShare; i++) await new Promise(r => setTimeout(r, 100));
  await window.LQShare.printReady();
  await new Promise(r => setTimeout(r, 300));
  const txt = pv => { if (!pv) return ""; const c = pv.cloneNode(true); c.querySelectorAll("style").forEach(s => s.remove()); return c.textContent.replace(/\\s+/g, " "); };
  const out = {};
  for (const [k, o] of [["a4", { include: false }], ["short", { include: false, short: true }], ["r80", { include: false, size: "80mm" }], ["on", { include: true }]]) {
    let pv = null; try { pv = window.LQPrint.build(o); } catch (e) { out[k + "Err"] = String(e); }
    out[k] = txt(pv); window.LQPrint.unmount();
  }
  const r = window.LQShare.resultFor(null);
  try { out.card = window.LQShare.model(r, {}).text; out.cardOn = window.LQShare.model(r, { birth: true }).text; } catch (e) { out.card = "ERR " + e.message; }
  const b = r && document.querySelector('[data-lq-sp="print"][data-lq-sp-for="' + r.root + '"]');
  const l = r && document.querySelector('[data-lq-sp-opt][data-lq-sp-for="' + r.root + '"]');
  out.opt = !b || !b.offsetParent ? "no print button" : !l ? "none" : l.hidden ? "hidden" : "shown";
  return out;
})()`;
const KEYS = ["a4", "short", "r80", "on", "card", "cardOn"];
const first = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
const same = (o, c) => {
  const bad = [];
  for (const k of KEYS.concat(["opt"])) if (String(o[k]) !== String(c[k])) { const i = first(String(o[k]), String(c[k])); bad.push(`${k} differs from a fresh page at ${i}: after A …${String(o[k]).slice(Math.max(0, i - 40), i + 60)}… / fresh …${String(c[k]).slice(Math.max(0, i - 40), i + 60)}…`); }
  return bad;
};
const holds = (o, needles) => {
  const out = [];
  for (const k of KEYS) { const t = String(o[k] || ""); for (const m of needles) { const i = t.indexOf(m); if (i >= 0) out.push(`${k} "${m}": …${t.slice(Math.max(0, i - 40), i + m.length + 20)}…`); } }
  return out;
};

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  const open = async (p, lang, o = {}) => {
    const pre = [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`].concat(o.cam ? [fakeCams, detScript] : [], [STUBS], o.init || []);
    const page = await browser.newPage(null, { initScripts: pre });
    await page.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 800, deviceScaleFactor: 2, mobile: true });
    await page.goto(`${base}/${p}.html${o.cam ? "?cpu&fakedet&nosw" : "?nosw"}${o.q || ""}`);
    await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
    await sleep(500);
    return page;
  };
  const lc = (d, m, y, t) => async page => { await page.evaluate(setAll([["lcDay", d], ["lcMonth", m], ["lcYear", y], ["lcTime", t]]));
    await page.evaluate(() => document.querySelector("#lcForm button[type=submit]").click()); await page.waitFor(sections(2), 20000); await sleep(400); };
  const hs = (n, d, m, y, t) => async page => { await page.evaluate(setAll([["hsName", n], ["hsDay", d], ["hsMonth", m], ["hsYear", y], ["hsTime", t]]));
    await page.evaluate(click("hsGo")); await page.waitFor(sections(3), 25000); await sleep(400); };
  const zd = (d, m, y) => async page => { await page.evaluate(setAll([["zdDay", d], ["zdMonth", m], ["zdBirthYear", y]])); await sleep(300);
    await page.evaluate(() => document.getElementById("zdForm").requestSubmit()); await page.waitFor(sections(3), 20000); await sleep(400); };
  const zdAnimal = async page => { await page.evaluate(() => { document.querySelector('input[name="zdAnimal"][value="6"]').click(); document.getElementById("zdForm").requestSubmit(); });
    await page.waitFor(sections(3), 20000); await sleep(400); };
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
  const next = id => async page => { await page.evaluate(click(id)); await sleep(700); };
  const papers = o => { for (const k of KEYS) if (o[k + "Err"] || !o[k] || /^ERR/.test(o[k])) throw new Error(`no ${k}: ${o[k + "Err"] || o[k] || "empty"}`); };
  /** B after A (with the step between) against a fresh page with B only */
  const versus = async (p, lang, A, between, B, o = {}) => {
    const page = await open(p, lang, o);
    let after, fresh;
    try { await A(page); await between(page); await B(page); after = await page.evaluate(COLLECT); papers(after); } finally { await page.close(); }
    const ctl = await open(p, lang, o);
    try { await B(ctl); fresh = await ctl.evaluate(COLLECT); papers(fresh); } finally { await ctl.close(); }
    return [after, fresh];
  };
  const A_NEEDLES = ["ทองดีqx", "2533", "1990", "07:30"];

  try {
    const DET = {
      zodiac: [zd("15", "5", "2533"), "zdAgain", zdAnimal, "B: animal only, nothing typed"],
      horoscope: [hs("ทองดีqx", "15", "5", "2533", "07:30"), "hsAgain", hs("มานีzz", "3", "9", "2540", "10:10"), "B: other name and birth"],
      lifegraph: [lc("15", "5", "2533", "07:30"), "lcAgain", lc("3", "9", "2540", "10:10"), "B: other birth"],
      bazi: [lc("15", "5", "2533", "07:30"), "lcAgain", lc("3", "9", "2540", "10:10"), "B: other birth"],
    };
    for (const p of Object.keys(DET)) for (const lang of ["th", "en", "zh"]) {
      const [A, btn, B, what] = DET[p];
      await check(`N1 [${p}/${lang}] A, then next person (#${btn}), then B (${what}): B's papers, cards and switch are those of a fresh page`, async () => {
        const [after, fresh] = await versus(p, lang, A, next(btn), B);
        const bad = same(after, fresh);
        assert(!bad.length, bad.join("; "));
      });
    }
    for (const lang of ["th", "en", "zh"]) {
      await check(`N1 [faceread/${lang}] A (nickname, age), next person (#frAgain), B with nothing typed: nothing of A on B's papers / cards; the switch as on a fresh page`, async () => {
        const [after, fresh] = await versus("faceread", lang, face("ทองดีqx", "36"), next("frAgain"), face("", ""), { cam: true });
        const bad = holds(after, ["ทองดีqx"]);
        if (after.opt !== fresh.opt) bad.push(`switch ${after.opt}, fresh page ${fresh.opt}`);
        assert(!bad.length, bad.join("; "));
      });
      await check(`N1 [palm/${lang}] A (nickname), next person (#plAgain), B (other nickname): A's nickname on none of B's papers / cards`, async () => {
        const page = await open("palm", lang, { cam: true });
        try {
          await palm("ทองดีqx")(page); await next("plAgain")(page); await palm("มานีzz")(page);
          const o = await page.evaluate(COLLECT); papers(o);
          const bad = holds(o, ["ทองดีqx"]);
          assert(!bad.length, bad.join("; "));
        } finally { await page.close(); }
      });
    }
    for (const [p, lang, nick, marks] of [["faceread", "th", "น้ำฝน  ทดสอบqx", ["ทดสอบqx", "น้ำฝน"]], ["palm", "th", "คำ\tแก้วqx", ["แก้วqx"]],
      ["faceread", "en", "Jose\u0301  Garci\u0301aqx", ["garcíaqx", "josé"]]]) {
      await check(`N4 [${p}/${lang}] the name typed as ${S(nick)} (SARA AM / NFD, two spaces or a tab): on no OFF paper and not on the OFF card`, async () => {
        const page = await open(p, lang, { cam: true });
        try {
          await (p === "palm" ? palm(nick) : face(nick, "36"))(page);
          const o = await page.evaluate(COLLECT); papers(o);
          const low = Object.fromEntries(["a4", "short", "r80", "card"].map(k => [k, String(o[k] || "").normalize("NFC").replace(/\u0E4D\u0E32/g, "\u0E33").toLowerCase()]));
          const bad = holds(low, marks);
          assert(!bad.length, bad.join("; "));
        } finally { await page.close(); }
      });
    }
    await check(`N1i [zodiac/th ?kiosk] A, the idle reset, then B (animal only): B's papers, cards and switch are those of a fresh page`, async () => {
      const idle = async page => { await page.evaluate(() => { window.__fast = true; document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); }); await sleep(1500);
        await page.evaluate(() => { window.__fast = false; });
        const hid = await page.evaluate(() => document.getElementById("zdResult").hidden); if (!hid) throw new Error("the idle reset did not run"); };
      const [after, fresh] = await versus("zodiac", "th", zd("15", "5", "2533"), idle, zdAnimal, { q: "&kiosk", init: [FAST_IDLE] });
      const bad = same(after, fresh);
      assert(!bad.length, bad.join("; "));
    });
    for (const [p, lang, A, B] of [["bazi", "en", lc("15", "5", "2533", "07:30"), lc("3", "9", "2540", "10:10")],
      ["horoscope", "zh", hs("ทองดีqx", "15", "5", "2533", "07:30"), hs("มานีzz", "3", "9", "2540", "10:10")]]) {
      await check(`N1r [${p}/${lang}] a second reading with other data (no next-person control): the same as a fresh page with that reading only`, async () => {
        const [after, fresh] = await versus(p, lang, A, async () => {}, B);
        const bad = same(after, fresh);
        assert(!bad.length, bad.join("; "));
      });
    }
    await check(`N1s [bazi/th] slow network: the share module arrives after a second reading was built and its fields emptied: no value of either reading on the OFF papers / card`, async () => {
      const page = await open("bazi", "th", { init: [SLOW_SHARE] });
      try {
        await lc("15", "5", "2533", "07:30")(page); await lc("3", "9", "2540", "10:10")(page);
        await page.evaluate(setAll([["lcDay", ""], ["lcMonth", ""], ["lcYear", ""], ["lcTime", ""]])); await sleep(400);
        const early = await page.evaluate(() => typeof window.LQShare);
        await page.evaluate(() => window.__releaseShare());
        const o = await page.evaluate(COLLECT); papers(o);
        const off = Object.assign({}, o, { on: "", cardOn: "" });
        const bad = holds(off, A_NEEDLES.concat(["2540", "1997", "10:10", "3/9/"]));
        if (early !== "undefined") bad.push("the share module was not held back (" + early + ")");
        if (o.opt !== "shown") bad.push("the include switch: " + o.opt);
        assert(!bad.length, bad.join("; "));
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
