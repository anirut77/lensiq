// tests/e2e/ux-s3-result.e2e.mjs — UX round slot S3 (owner entry 113, spec section 3): the one result-page frame
// (lensiq-ux-result.js). Written and locked BEFORE the product code (~/LENSIQ-field/evals/ux-s3-1213/); fails on main 600fc2e0.
// "ON" = the UX switch through dev mode (?dev=1) plus a stand-in for lensiq-ux.js (slot S1) used only when the page has no
// window.LQUX of its own: it answers on() = true and appends lensiq-ux-result.js?v=1, which is what S1's loader does.
// "OFF" = a plain page load (no dev mode, no stand-in). Phone width 390 px. Each run in its own browser context.
//   X1 OFF: no request for lensiq-ux-result.js, no frame element, no frame style (inert for customers)
//   X2 READINGS BYTE-IDENTICAL: the result element's markup (innerHTML) and text are the same ON and OFF on zodiac, dream,
//      numbers and tarot (tarot's draw with the same seeded Math.random in both runs)
//   X3 ON: the frame is there: top part right before the result (heading, summary), bottom part after it (advice line, the
//      "พลังของวันนี้" box = today's sentence for the science, <= 60 characters, buttons save/share · again · other science,
//      one "อยากรู้ลึกกว่านี้" link to another page); the result's details are folded and open with one button (aria-expanded)
//   X4 share card: ON the card's first line is "พลังของวันนี้ · <sentence>" and every other line equals the OFF card's lines
//   X5 kiosk (?kiosk): only "พิมพ์ฉบับย่อ" in place of the buttons and the deeper link
//   X6 EN: the frame has no Thai
//   X7 crisis state: the frame is not shown and the result is not folded
//   X8 luckycolor: the frame wraps the colour box shown at load (no folding)
//   no console errors in any ON run
import { assert } from "./cdp.mjs";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const S = JSON.stringify;
const THAI = /[฀-๿]/;
const STUB = `(() => {
  const go = () => {
    if (!window.LQUX) window.LQUX = { on: () => true, stub: true };
    if (window.LQUXResult || document.querySelector('script[src*="lensiq-ux-result.js"]') || !window.LQUX.on()) return;
    const s = document.createElement("script"); s.src = "lensiq-ux-result.js?v=1"; document.head.appendChild(s);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(go, 0)); else setTimeout(go, 0);
})();`;
// the same pseudo-random sequence in the ON and the OFF run (tarot draws with crypto.getRandomValues; Math.random too)
const SEED = `(() => { let a = 20261213; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const max = a => a instanceof Uint8Array || a instanceof Int8Array || a instanceof Uint8ClampedArray ? 256 : a instanceof Uint16Array || a instanceof Int16Array ? 65536 : 4294967296;
  crypto.getRandomValues = a => { const m = max(a); for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * m); return a; }; })();`;
const sections = n => `document.querySelectorAll(".fa-section").length >= ${n} && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const setSel = (id, v) => `(() => { const e = document.getElementById(${S(id)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`;
const ev = (p, f) => p.evaluate(f);
const PAGES = {
  zodiac: { root: "#zdResult", sci: "zodiac", read: async p => { await ev(p, () => { document.querySelector('input[name="zdAnimal"][value="6"]').click(); document.getElementById("zdForm").requestSubmit(); }); await p.waitFor(sections(3), 15000); } },
  dream: { root: "#drResult", sci: "dream", read: async p => {
    await ev(p, setSel("drText", "ฝันเห็นงูใหญ่ในบ้าน")); await p.waitFor(`!document.getElementById("drGo").disabled`, 5000);
    await ev(p, () => document.getElementById("drGo").click()); await p.waitFor(sections(3), 15000); } },
  numbers: { root: "#nmResult", sci: "numbers", read: async p => { await ev(p, setSel("nmPhone", "0812345678")); await ev(p, () => document.getElementById("nmGo").click()); await p.waitFor(sections(2), 15000); } },
  tarot: { root: "#trResult", sci: "tarot", seed: true, read: async p => {
    await ev(p, () => { document.querySelector('input[value="three"]').click(); document.querySelector('input[value="love"]').click(); document.getElementById("trStart").click(); });
    await sleep(600); await ev(p, () => document.getElementById("trAuto").click()); await sleep(900); await ev(p, () => document.getElementById("trReveal").click());
    await p.waitFor(sections(3), 25000); } },
};

export default async function ({ base, launch, check }) {
  const browser = await launch();
  const open = async (name, { on, query = "", lang = "th", seed = false }) => {
    const init = [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`].concat(seed ? [SEED] : [], on ? [STUB] : []);
    const p = await browser.newPage(null, { initScripts: init, isolated: true });
    await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    const qs = [on ? "dev=1" : "", query].filter(Boolean).join("&");
    await p.goto(`${base}/${name}.html${qs ? "?" + qs : ""}`);
    await p.waitFor(`document.readyState === "complete"`, 10000);
    await sleep(300);
    return p;
  };
  const firstUse = p => p.evaluate(() => { window.scrollBy(0, 2); window.dispatchEvent(new Event("scroll")); });
  const resultOf = (p, sel) => p.evaluate(`(() => { const e = document.querySelector(${S(sel)}); return { html: e.innerHTML, text: e.textContent }; })()`);
  const frameReady = (p, sel) => p.waitFor(`(() => { const r = document.querySelector(${S(sel)}); const t = r && r.previousElementSibling, b = document.querySelector('.lqux-bot[data-lqux-for=${S(sel).replace(/"/g, '\\"')}]');
    return !!(t && t.classList.contains("lqux-top") && !t.hidden && b && !b.hidden && b.querySelector("[data-lqux-energy]")); })()`, 10000);
  const card = async (p, btnSel) => {
    await p.waitFor(`!!window.LQShare && !!document.querySelector(${S(btnSel)})`, 15000);
    await p.evaluate(`window.LQShare.last = null; document.querySelector(${S(btnSel)}).click()`);
    await p.waitFor(`!!(window.LQShare.last && window.LQShare.last.lines)`, 15000);
    const last = await p.evaluate(`window.LQShare.last.lines`);
    await p.evaluate(`(() => { const b = document.querySelector('[data-lq-sp-act="close"]'); if (b) b.click(); })()`);
    return last;
  };
  // dev mode (?dev=1) shows the dev-updates badge, which asks for dev-updates/updates.json (made at deploy; 404 in a checkout);
  // lensiq-ux.js (S1) also appends the other slots' modules (ritual / today / biz), absent on this slot's branch until the merge
  const errorsOf = p => p.consoleErrors.filter(e => !/favicon|\/api\/|dev-updates\/updates\.json|lensiq-ux-(?!result)[a-z]+\.js/.test((e.url || "") + " " + (e.text || "")));
  try {
    for (const [name, P] of Object.entries(PAGES)) {
      await check(`ux-s3 ${name}: OFF inert (X1), readings byte-identical ON/OFF (X2), frame (X3), share card + energy line (X4)`, async () => {
        const off = await open(name, { on: false, seed: P.seed });
        await P.read(off); await firstUse(off); await sleep(600);
        const A = await resultOf(off, P.root);
        const offState = await off.evaluate(() => ({ frames: document.querySelectorAll(".lqux-res").length, style: !!document.getElementById("lqux-res-style"), api: !!window.LQUXResult }));
        assert(offState.frames === 0 && !offState.style && !offState.api, "OFF: no frame / style / module: " + S(offState));
        assert(!off.requests.some(r => /lensiq-ux-result\.js/.test(r.url)), "OFF: lensiq-ux-result.js was requested");
        const offCard = await card(off, `[data-lq-sp="share"][data-lq-sp-for="${P.root}"]`);
        assert(!offCard.some(l => /พลังของวันนี้/.test(l)), "OFF card has no energy line");
        await off.close();

        const on = await open(name, { on: true, seed: P.seed });
        await P.read(on); await firstUse(on);
        await frameReady(on, P.root); await sleep(400);
        const B = await resultOf(on, P.root);
        assert(B.text === A.text, `${name}: result text differs ON/OFF`);
        assert(B.html === A.html, `${name}: result markup differs ON/OFF`);
        const f = await on.evaluate(`(() => {
          const r = document.querySelector(${S(P.root)}), t = r.previousElementSibling, b = document.querySelector('.lqux-bot[data-lqux-for="${P.root}"]');
          const X = window.LQUXResult, fold = b.querySelector('[data-lqux-act="fold"]');
          return { title: (t.querySelector("h2") || {}).textContent || "", sum: (t.querySelector(".lqux-sum") || {}).textContent || "",
            adv: (b.querySelector(".lqux-adv") || {}).textContent || "", energy: b.querySelector("[data-lqux-energy] span").textContent,
            want: X.energy(${S(P.sci)}, "th", new Date()), acts: [...b.querySelectorAll("[data-lqux-act]")].map(e => e.getAttribute("data-lqux-act")),
            deeper: (b.querySelector('[data-lqux-act="deeper"]') || {}).getAttribute ? b.querySelector('[data-lqux-act="deeper"]').getAttribute("href") : "",
            label: b.textContent, foldExp: fold ? fold.getAttribute("aria-expanded") : null, maxH: getComputedStyle(r).maxHeight,
            rootAttrs: [...r.attributes].map(a => a.name).filter(n => /lqux/.test(n)) };
        })()`);
        assert(f.title.trim().length > 0 && f.sum.length > 8, "heading and summary: " + S(f).slice(0, 300));
        assert(f.adv.includes("คำแนะนำ") && f.adv.length > 10, "advice line: " + f.adv);
        assert(f.energy === f.want && f.energy.length > 0 && f.energy.length <= 60, "energy sentence: " + f.energy + " / " + f.want);
        assert(f.label.includes("พลังของวันนี้") && f.label.includes("อยากรู้ลึกกว่านี้"), "labels");
        for (const k of ["fold", "share", "again", "other", "deeper"]) assert(f.acts.includes(k), "action " + k + ": " + f.acts);
        assert(/^[a-z]+\.html$/.test(f.deeper) && f.deeper !== name + ".html", "deeper link to another page: " + f.deeper);
        assert(f.foldExp === "false" && f.maxH !== "none", "details folded: " + f.foldExp + " " + f.maxH);
        assert(!f.rootAttrs.length, "no frame attribute on the result element: " + f.rootAttrs);
        await on.evaluate(`document.querySelector('.lqux-bot[data-lqux-for="${P.root}"] [data-lqux-act="fold"]').click()`);
        const opened = await on.evaluate(`({ exp: document.querySelector('.lqux-bot[data-lqux-for="${P.root}"] [data-lqux-act="fold"]').getAttribute("aria-expanded"), maxH: getComputedStyle(document.querySelector(${S(P.root)})).maxHeight })`);
        assert(opened.exp === "true" && opened.maxH === "none", "details open: " + S(opened));
        const onCard = await card(on, `.lqux-bot[data-lqux-for="${P.root}"] [data-lqux-act="share"]`);
        assert(onCard[0] === "พลังของวันนี้ · " + f.want, "ON card first line: " + onCard[0]);
        assert(S(onCard.slice(1)) === S(offCard), "ON card's other lines equal the OFF card: " + S(onCard.slice(1)).slice(0, 200) + " vs " + S(offCard).slice(0, 200));
        const C = await resultOf(on, P.root);
        assert(C.html === A.html, `${name}: result markup changed after using the frame`);
        const errs = errorsOf(on);
        assert(!errs.length, "console errors: " + errs.map(e => (e.text || "").slice(0, 160)).join(" || "));
        await on.close();
      });
    }

    await check("ux-s3 kiosk (X5), EN (X6), crisis (X7) on zodiac", async () => {
      const k = await open("zodiac", { on: true, query: "kiosk" });
      await PAGES.zodiac.read(k); await firstUse(k); await frameReady(k, "#zdResult"); await sleep(600);
      const ka = await k.evaluate(() => { const b = document.querySelector('.lqux-bot[data-lqux-for="#zdResult"]'); return { acts: [...b.querySelectorAll("[data-lqux-act]")].map(e => e.getAttribute("data-lqux-act")), text: b.textContent }; });
      assert(ka.acts.includes("printShort") && !ka.acts.some(a => ["share", "again", "other", "deeper"].includes(a)), "kiosk actions: " + ka.acts);
      assert(ka.text.includes("พิมพ์ฉบับย่อ") && ka.text.includes("พลังของวันนี้"), "kiosk labels");
      await k.close();

      const e = await open("zodiac", { on: true, lang: "en" });
      await PAGES.zodiac.read(e); await firstUse(e); await frameReady(e, "#zdResult"); await sleep(400);
      const et = await e.evaluate(() => [...document.querySelectorAll(".lqux-res")].map(x => x.textContent).join(" "));
      assert(/Today's energy/.test(et) && !THAI.test(et), "EN frame without Thai: " + et.slice(0, 300));

      await e.evaluate(() => document.documentElement.setAttribute("data-lq-crisis", "1"));
      await sleep(500);
      const cr = await e.evaluate(() => ({ shown: [...document.querySelectorAll(".lqux-res")].filter(x => getComputedStyle(x).display !== "none").length,
        maxH: getComputedStyle(document.getElementById("zdResult")).maxHeight }));
      assert(cr.shown === 0 && cr.maxH === "none", "crisis: frame hidden, result not folded: " + S(cr));
      await e.close();
    });

    await check("ux-s3 luckycolor (X8): frame around the colour box at load, no folding, OFF inert", async () => {
      const off = await open("luckycolor", { on: false });
      await off.waitFor(`document.getElementById("recBox").textContent.trim().length > 10`, 8000); await firstUse(off); await sleep(500);
      const A = await resultOf(off, "#recBox");
      assert(await off.evaluate(() => document.querySelectorAll(".lqux-res").length === 0), "OFF: no frame");
      await off.close();
      const on = await open("luckycolor", { on: true });
      await on.waitFor(`document.getElementById("recBox").textContent.trim().length > 10`, 8000); await firstUse(on);
      await frameReady(on, "#recBox"); await sleep(400);
      const B = await resultOf(on, "#recBox");
      assert(A.html === B.html, "luckycolor colour box identical ON/OFF");
      const l = await on.evaluate(() => { const b = document.querySelector('.lqux-bot[data-lqux-for="#recBox"]'); return { fold: !!b.querySelector('[data-lqux-act="fold"]'), energy: b.querySelector("[data-lqux-energy] span").textContent, want: window.LQUXResult.energy("luckycolor", "th", new Date()), maxH: getComputedStyle(document.getElementById("recBox")).maxHeight }; });
      assert(!l.fold && l.maxH === "none" && l.energy === l.want, "luckycolor frame: " + S(l));
      const errs = errorsOf(on);
      assert(!errs.length, "console errors: " + errs.map(x => (x.text || "").slice(0, 160)).join(" || "));
      await on.close();
    });
  } finally { await browser.close(); }
}
