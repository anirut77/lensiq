// tests/e2e/golive-g4-1225.e2e.mjs — FIXED TEST SET, slot golive G4 (defect 4 of the switch-on dry run, golive/11, 2026-12-25).
// Written and locked (evals-locks/golive-g4-1225.sha256) BEFORE the change of lensiq-ux-result.js. Unit half:
// tests/unit/golive-g4-1225.test.js. Headless Chrome, 390 x 844. The shipped files keep every switch OFF; the switches are set here
// only, by an init script in a throwaway (isolated) context (lensiq-config.js keeps a pre-set true). Test-only prices.
//   F1 UX on: with the reading open, a real tap on every "read more" shows its text and the reading stays open (no fold), and so
//      does "show less" (zodiac, dream, numbers, tarot, iching, horoscope TH; zodiac EN / ZH)
//   F2 UX on, reading folded: "read more" pressed without moving the focus (iPhone Safari does not focus a tapped button) opens the
//      reading; the frame's own button still folds it again
//   F3 UX + paid + pay on: after a full unlock on this device (another tab), coming back shows the reading open and whole, without
//      an offer, whether it was open or folded before; a tap on "read more" then keeps it open
//   F4 a NEW reading still folds to the preview
//   F5 every switch off: no result frame, no request for it, no fold
import { assert } from "./cdp.mjs";
// owner-approved 1 Jan 2027 date-pin (test only): page clock starts 2026-12-31 12:00 Bangkok (the day the values were recorded) and keeps ticking
const PIN_DATE = `(() => { const R = Date, off = ${Date.parse("2026-12-31T12:00:00+07:00")} - R.now();
  class F extends R { constructor(...a) { if (a.length === 0) super(R.now() + off); else super(...a); } static now() { return R.now() + off; } }
  window.Date = F; })();`;

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const LESS = { th: "ย่อลง", en: "Show less", zh: "收起" };
const TEST_PHONE = ["08", "1234", "5678"].join("");
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const setSel = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const animal = n => `(() => { document.querySelector('input[name="zdAnimal"][value="${n}"]').click(); document.getElementById("zdForm").requestSubmit(); })()`;
const PAGES = {
  zodiac: { root: "#zdResult", read: async p => { await p.evaluate(animal(6)); await p.waitFor(sections(3), 15000); } },
  dream: { root: "#drResult", read: async p => {
    await p.evaluate(setSel("drText", "ฝันเห็นงูใหญ่ในบ้าน")); await p.waitFor(`!document.getElementById("drGo").disabled`, 5000);
    await p.evaluate(() => document.getElementById("drGo").click()); await p.waitFor(sections(3), 15000); } },
  numbers: { root: "#nmResult", read: async p => { await p.evaluate(setSel("nmPhone", TEST_PHONE)); await p.evaluate(() => document.getElementById("nmGo").click());
    await p.waitFor(sections(2), 15000); } },
  tarot: { root: "#trResult", read: async p => {
    await p.evaluate(() => { document.querySelector('input[value="three"]').click(); document.querySelector('input[value="love"]').click(); document.getElementById("trStart").click(); });
    await sleep(600); await p.evaluate(() => document.getElementById("trAuto").click()); await sleep(900); await p.evaluate(() => document.getElementById("trReveal").click());
    await p.waitFor(sections(3), 25000); } },
  iching: { root: "#icResult", read: async p => { await p.evaluate(() => { document.getElementById("icStart").click(); document.getElementById("icAuto").click(); });
    await p.waitFor(sections(3), 20000); } },
  horoscope: { root: "#hsResult", read: async p => {
    await p.evaluate(setSel("hsDay", "15")); await p.evaluate(setSel("hsMonth", "8")); await p.evaluate(setSel("hsYear", "1990"));
    await p.evaluate(() => document.getElementById("hsGo").click()); await p.waitFor(sections(3), 20000); } }
};
const OWNER = `window.LENSIQ_OWNER_VALUES = ${S({ prices: { "single-topic": 1, "full-system": 2 } })};`;
const TOKEN = `(() => { const t = Date.now(); localStorage.setItem("lq-pay-unlock", JSON.stringify({ full: { m: "staff", at: t, exp: t + 3600000 } })); })()`;

async function openPage(browser, base, name, lang, { ux = true, paid = false } = {}) {
  const init = [PIN_DATE, `try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`];
  if (ux) init.push("window.LENSIQ_UX_ON = true;");
  if (paid) init.push("window.LENSIQ_FORTUNE_PAID = true; window.LENSIQ_PAY_ON = true; window.open = () => ({});", OWNER);
  const p = await browser.newPage(null, { isolated: true, initScripts: init });
  await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await p.goto(`${base}/${name}.html?nosw`);
  await p.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
  if (paid) await p.waitFor("!!window.LQPaid && !!window.LQPay", 8000);
  await sleep(400);
  return p;
}
const bot = root => `document.querySelector('.lqux-bot[data-lqux-for="${root}"]')`;
const foldBtn = root => `${bot(root)}.querySelector('[data-lqux-act="fold"]')`;
/** the frame's state: open = nothing folds the result element */
const STATE = root => `(() => { const r = document.querySelector(${S(root)}), b = ${bot(root)} && ${foldBtn(root)};
  return { open: getComputedStyle(r).maxHeight === "none", exp: b ? b.getAttribute("aria-expanded") : null,
    offers: r.querySelectorAll("[data-lq-paid]").length, deepP: r.querySelectorAll(".lq-more-body p").length }; })()`;
const isOpen = s => s.open && s.exp === "true";
const isFolded = s => !s.open && s.exp === "false";
async function read(p, P) {
  await P.read(p);
  await sleep(500); // tarot: the ritual's steps (S2) lie over the page until they are skipped
  await p.evaluate(`(() => { const b = document.querySelector("dialog.lqr[open] .lqr-skip"); if (b) b.click(); })()`);
  await p.waitFor(`!document.querySelector("dialog.lqr[open]")`, 5000);
  await p.waitFor(`(() => { const b = ${bot(P.root)}; return !!b && !b.hidden && !!${foldBtn(P.root)}; })()`, 15000);
  await sleep(700);
}
/** the "read more" buttons of the reading's groups that can be seen: indexes in document order */
const MORE = root => `[...document.querySelectorAll(${S(root + " .fa-section button.lq-more")})]`;
const usable = (p, root) => p.evaluate(`${MORE(root)}.map((b, i) => (b.getClientRects().length ? i : -1)).filter(i => i >= 0)`);
/** a real mouse press at the middle of button i @returns {Promise<boolean>} false = something else is on top there */
async function tap(p, root, i) {
  const at = await p.evaluate(`(() => { const b = ${MORE(root)}[${i}]; b.scrollIntoView({ block: "center", behavior: "instant" });
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, e = document.elementFromPoint(x, y);
    return { x, y, hit: !!e && (e === b || b.contains(e)) }; })()`);
  if (!at.hit) return false;
  for (const type of ["mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
  await sleep(450); // the frame looks at the page 120 ms after a change
  return true;
}
const button = (p, root, i) => p.evaluate(`(() => { const b = ${MORE(root)}[${i}], ids = (b.getAttribute("aria-controls") || "").split(" ");
  const seen = ids.map(x => document.getElementById(x)).filter(e => e && e.getClientRects().length && e.textContent.trim().length > 10);
  return { exp: b.getAttribute("aria-expanded"), label: b.textContent.trim(), seen: seen.length }; })()`);

async function readMore(browser, base, name, lang, bad) {
  const P = PAGES[name], label = `F1 ${name} ${lang}`; let p;
  try {
    p = await openPage(browser, base, name, lang); await read(p, P);
    let s = await p.evaluate(STATE(P.root));
    if (!isFolded(s)) bad.push(`[${label}] a new reading is not folded: ${S(s)}`);
    await p.evaluate(`${foldBtn(P.root)}.click()`); await sleep(300);
    const list = (await usable(p, P.root)).slice(0, 4); let done = 0;
    if (!list.length) bad.push(`[${label}] no "read more" in the reading (not exercised)`);
    for (const i of list) {
      if (!(await tap(p, P.root, i))) continue;
      done++;
      s = await p.evaluate(STATE(P.root)); const b = await button(p, P.root, i);
      if (!isOpen(s)) bad.push(`[${label}] "read more" ${i} folded the reading: ${S(s)}`);
      if (b.exp !== "true" || b.label !== LESS[lang] || !b.seen) bad.push(`[${label}] "read more" ${i} shows no text: ${S(b)}`);
      if (!(await tap(p, P.root, i))) { bad.push(`[${label}] "show less" ${i} covered`); continue; }
      s = await p.evaluate(STATE(P.root));
      if (!isOpen(s)) bad.push(`[${label}] "show less" ${i} folded the reading: ${S(s)}`);
    }
    if (list.length && !done) bad.push(`[${label}] every "read more" is covered`);
  } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
}

async function unlock(browser, base, lang, openFirst, bad) {
  const P = PAGES.zodiac, label = `F3 zodiac ${lang} ${openFirst ? "open" : "folded"}`; let p;
  try {
    p = await openPage(browser, base, "zodiac", lang, { paid: true }); await read(p, P);
    if (openFirst) { await p.evaluate(`${foldBtn(P.root)}.click()`); await sleep(300); }
    const a = await p.evaluate(STATE(P.root));
    if (!a.offers) { bad.push(`[${label}] no offer (not exercised)`); return; }
    if (openFirst ? !isOpen(a) : !isFolded(a)) bad.push(`[${label}] before: ${S(a)}`);
    await p.evaluate(TOKEN); await p.evaluate(`window.dispatchEvent(new Event("focus"))`); await sleep(600);
    const b = await p.evaluate(STATE(P.root));
    if (b.offers || !(b.deepP > a.deepP)) bad.push(`[${label}] not unlocked: ${S(a)} -> ${S(b)}`);
    if (!isOpen(b)) bad.push(`[${label}] folded after payment: ${S(b)}`);
    const list = await usable(p, P.root);
    if (!list.length) bad.push(`[${label}] no "read more" after payment`);
    else if (await tap(p, P.root, list[0])) {
      const c = await p.evaluate(STATE(P.root));
      if (!isOpen(c)) bad.push(`[${label}] "read more" after payment folded the reading: ${S(c)}`);
    } else bad.push(`[${label}] "read more" covered`);
    // F4 also after payment: the next reading starts as a preview
    await p.evaluate(animal(3)); await sleep(1500);
    const d = await p.evaluate(STATE(P.root));
    if (!isFolded(d)) bad.push(`[${label}] a new reading after payment is not folded: ${S(d)}`);
  } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const [name, langs] of [["zodiac", ["th", "en", "zh"]], ["dream", ["th"]], ["numbers", ["th"]], ["tarot", ["th"]], ["iching", ["th"]], ["horoscope", ["th"]]]) {
      await check(`F1 ${name} (${langs.join(" / ")}): "read more" and "show less" keep an open reading open`, async () => {
        const bad = []; for (const l of langs) await readMore(browser, base, name, l, bad);
        assert(!bad.length, bad.join("\n"));
      });
    }
    await check(`F2 folded reading: "read more" without focus opens it; the frame's button folds it again; F4 a new reading folds`, async () => {
      const P = PAGES.zodiac, bad = [], p = await openPage(browser, base, "zodiac", "th");
      try {
        await read(p, P);
        const list = await usable(p, P.root);
        assert(list.length > 0, "no read more (not exercised)");
        await p.evaluate(`${MORE(P.root)}[${list[0]}].click()`); await sleep(450);
        let s = await p.evaluate(STATE(P.root)); const b = await button(p, P.root, list[0]);
        if (!isOpen(s) || b.exp !== "true") bad.push(`"read more" left the reading folded: ${S(s)} ${S(b)}`);
        if (isOpen(s)) await p.evaluate(`${foldBtn(P.root)}.click()`);
        await sleep(450); s = await p.evaluate(STATE(P.root));
        if (!isFolded(s)) bad.push(`the frame's button did not fold: ${S(s)}`);
        await p.evaluate(`${foldBtn(P.root)}.click()`); await sleep(300);
        await p.evaluate(animal(3)); await sleep(1500);
        s = await p.evaluate(STATE(P.root));
        if (!isFolded(s)) bad.push(`a new reading is not folded: ${S(s)}`);
      } finally { await p.close(); }
      assert(!bad.length, bad.join("\n"));
    });
    await check("F3 after payment: the reading is open and whole, whether it was open or folded before; F4 the next reading folds", async () => {
      const bad = []; await unlock(browser, base, "th", true, bad); await unlock(browser, base, "th", false, bad);
      assert(!bad.length, bad.join("\n"));
    });
    await check("F5 every switch off: no frame, no request for it, nothing folded", async () => {
      const p = await openPage(browser, base, "zodiac", "th", { ux: false });
      try {
        await PAGES.zodiac.read(p); await sleep(700);
        const s = await p.evaluate(`({ frames: document.querySelectorAll(".lqux-res").length, api: !!window.LQUXResult, mh: getComputedStyle(document.querySelector("#zdResult")).maxHeight })`);
        assert(!s.frames && !s.api && s.mh === "none", S(s));
        assert(!p.requests.some(r => /lensiq-ux[\w-]*\.js/.test(r.url)), "a lensiq-ux file was requested");
      } finally { await p.close(); }
    });
  } finally { await browser.close(); }
}
