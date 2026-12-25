// tests/e2e/golive-g3-1225.e2e.mjs — FIXED TEST SET, slot golive G3 (owner entries 204 / 206 / 211 L1; golive/11 dry run rows 8, 17, 19 and
// items 1, 3, 9, 11, 12). Written and locked (evals-locks/golive-g3-1225.sha256) BEFORE the product change. Pure half:
// tests/unit/golive-g3-1225.test.js. Headless Chrome, 390 x 844. Every switch and owner value is set by an init script inside this
// test's throwaway browser only (synthetic PromptPay ID built at run time, small prices, a letters PIN). Real mouse input (CDP), because
// the booth rules count only a person's touch. Idle time shortened with window.LENSIQ_BOOTH_IDLE_MS.
//   F1 booth, whole journey (TH / EN): reading -> real tap on the full offer -> the pay tab that really opens has ?booth, the tapped plan
//      chosen and its QR drawn, no placeholder note, no demo box -> staff PIN -> "back to the reading" closes the tab -> the reading is whole ->
//      idle -> the unlock is gone, and a new reading, here and on another fortune page, is locked again
//   F2 booth, "ดูใหม่ / คนถัดไป" (again / next person): the unlock is gone at once
//   F3 pay page at a booth, customer walks away without touching: notice, then it starts again clean (nothing chosen, unlock gone, ?booth kept),
//      and the way back leads to the reading page with ?booth
//   F4 two booth tabs: while the pay tab is in use, the idle reading tab does not end the unlock; after both are idle it ends
//   F5 the customer's own phone: same steps and idle setting; the unlock stays, no idle helper requested, no reset; way back without ?booth
//   F6 pay page note and demo box: shown while a sold price (full, single-topic, bundle-3, couple) or the ID is missing (and no QR without the ID), hidden when set,
//      although the disabled year / plus have no price
//   F7 no Plus offer, ladder row or preview on a reading, TH / EN / ZH, with a membership price in the owner values
//   F8 (relock2) the "next person" button of every one of the 14 reading pages ends the unlock at a booth, not only the pages whose button
//      also drops the consent tick (bazi, taksa, lek7, lifegraph and tarot do not)
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const SYNTH = `(function(){var b="12345"+"67890"+"12",s=0;for(var i=0;i<12;i++)s+=+b[i]*(13-i);return b+((11-(s%11))%10);})()`;
const PIN = ["pin", "booth", "g3"].join("-");
// relock3 (owner entry 214): the launch set is priced as a whole (a listed package without a price counts as a missing price)
const PRICES = { "single-topic": 10, "full-system": 20, "bundle-3": 40, couple: 50, tourist: 60, membership: 30 };
const owner = (prices, id = true) => `window.LENSIQ_OWNER_VALUES={${id ? `promptpayId:${SYNTH},` : ""}staffPin:${S(PIN)},vatIncluded:true,prices:${S(prices)}};`;
const preset = (lang, { idle = 60000, prices = PRICES, id = true, values = true } = {}) => [
  `try{localStorage.setItem("lq-lang",${S(lang)});}catch(e){}`, `window.LENSIQ_PAY_ON=true;window.LENSIQ_FORTUNE_PAID=true;window.LENSIQ_BOOTH_IDLE_MS=${idle};`,
  ...(values ? [owner(prices, id)] : [])];
const STORE = `localStorage.getItem("lq-pay-unlock")`;
const token = (ago = 0) => `(() => { const t = Date.now() - ${ago}; localStorage.setItem("lq-pay-unlock", JSON.stringify({ full: { m: "staff", at: t, exp: t + 86400000 } })); return 1; })()`;
const vis = sel => `(() => { const e = document.querySelector(${S(sel)}); if (!e) return false;
  const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility === "visible"; })()`;
// relock3 (owner entry 214): the page is drawn (with no priced package it has no plan cards)
const PAY_READY = `document.readyState === "complete" && !!document.getElementById("payRoot") && document.getElementById("payRoot").children.length > 1`;
const PLAN = `(document.querySelector('[data-pay-plan][aria-pressed="true"]') || { getAttribute: () => null }).getAttribute("data-pay-plan")`;
const BACK = `[data-pay="back"]`;
const SECTIONS = `document.querySelectorAll(".fa-section").length >= 3 && !document.querySelector(".fa-loading, [aria-busy=true] .fa-section")`;
const READ = {
  zodiac: async (p, n = 6) => { await p.evaluate(`document.querySelector('input[name="zdAnimal"][value="${n}"]').click(); document.getElementById("zdForm").requestSubmit(); 1`); },
  iching: async p => { await p.evaluate(`document.getElementById("icStart").click(); document.getElementById("icAuto").click(); 1`); },
};
const OFFERS = `[...document.querySelectorAll("[data-lq-offer]")].map(e => e.getAttribute("data-lq-offer"))`;

async function open(browser, url, init, ready) {
  const p = await browser.newPage(null, { initScripts: init });
  await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await p.goto(url); await p.waitFor(ready, 20000); await sleep(400);
  return p;
}
async function reading(browser, base, page, lang, q, opt) {
  const p = await open(browser, `${base}/${page}.html?nosw${q}`, preset(lang, opt),
    `document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])} && !!window.LQPaid && !!window.LQPay && !!window.LQPrices`);
  await READ[page](p); await p.waitFor(SECTIONS, 20000); await sleep(800);
  return p;
}
/** a zodiac reading with a full offer (not every animal has in-depth text in every language); returns the animal */
async function withFull(p) {
  for (const n of [6, 0, 3, 8, 10, 1, 2, 4, 5, 7, 9, 11]) {
    await READ.zodiac(p, n); await sleep(1200);
    if ((await p.evaluate(OFFERS)).includes("full")) return n;
  }
  throw new Error("no zodiac reading with a full offer (test not exercised)");
}
const pay = (browser, base, q, lang, opt) => open(browser, `${base}/pay/index.html?nosw${q}`, preset(lang, opt), PAY_READY);
/** a real mouse click in the middle of an element */
async function tap(p, sel) {
  const at = await p.evaluate(`(() => { const e = document.querySelector(${S(sel)}); if (!e) return null; e.scrollIntoView({ block: "center", behavior: "instant" });
    const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  assert(at, "no " + sel);
  await sleep(150);
  for (const type of ["mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
}
/** click something that opens a tab; returns the new tab, prepared with the init scripts before its first script runs */
async function tapOpens(browser, p, sel, init) {
  let got; const opened = new Promise(r => { got = r; });
  const off = browser.on(m => { if (m.method === "Target.attachedToTarget" && m.params.waitingForDebugger && m.params.targetInfo.type === "page") got(m.params); });
  await browser.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
  try {
    const tapped = tap(p, sel); tapped.catch(() => {}); // not awaited yet: the opener's click returns only after the paused tab runs
    const a = await Promise.race([opened, sleep(10000).then(() => null)]);
    assert(a, "the tap opened no tab");
    // an own session: the automatic one ends when auto-attach is turned off again
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId: a.targetInfo.targetId, flatten: true });
    const send = (m, x) => browser.send(m, x, sessionId);
    await send("Page.enable"); await send("Runtime.enable");
    for (const source of init) await send("Page.addScriptToEvaluateOnNewDocument", { source });
    await browser.send("Runtime.runIfWaitingForDebugger", {}, a.sessionId); await tapped;
    const evaluate = async expression => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error("tab: " + ((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text));
      return r.result.value;
    };
    const waitFor = async (e, ms) => {
      for (const end = Date.now() + ms; Date.now() < end; await sleep(60)) { try { if (await evaluate(e)) return; } catch { /* loading */ } }
      throw new Error("tab: timed out: " + e.slice(0, 160));
    };
    const alive = async () => (await browser.send("Target.getTargets")).targetInfos.some(t => t.targetId === a.targetInfo.targetId);
    return { send, evaluate, waitFor, alive, async close() { if (await alive()) await browser.send("Target.closeTarget", { targetId: a.targetInfo.targetId }); } };
  } finally { off(); await browser.send("Target.setAutoAttach", { autoAttach: false, waitForDebuggerOnStart: false, flatten: true }); }
}
const inBrowser = async (launch, fn) => { const b = await launch(); try { await fn(b); } finally { await b.close(); } };

export default async function ({ base, launch, check }) {
  for (const lang of ["th", "en"]) await check(`F1 booth ${lang}: buy tap -> pay tab with ?booth + the tapped plan -> PIN -> back -> whole reading -> ` +
    "idle -> next customer locked", () => inBrowser(launch, async b => {
    const p = await reading(b, base, "zodiac", lang, "&booth");
    const animal = await withFull(p);
    const t = await tapOpens(b, p, `[data-lq-offer="full"] [data-lq-buy]`, preset(lang));
    try {
      await t.waitFor(PAY_READY, 15000);
      const href = await t.evaluate("location.href"), n0 = p.requests.length;
      assert(/\/pay\/index\.html\?booth(?:&|$)/.test(href), "?booth lost: " + href);
      await t.waitFor(`!!document.querySelector("canvas#payQr")`, 10000);
      const st = await t.evaluate(`({ plan: ${PLAN}, amount: document.querySelector('[data-pay="amount"]').textContent, note: ${vis('[data-pay="placeholder-note"]')},
        demo: ${vis('[data-pay="demo"]')}, back: ${vis(BACK)}, payload: document.getElementById("payQr").getAttribute("data-payload") })`);
      assert(st.plan === "full" && /20/.test(st.amount) && /540520\.00/.test(st.payload), "tapped plan not ready to pay: " + S(st));
      assert(!st.note && !st.demo, "placeholder note / demo box shown to a customer: " + S(st));
      assert(st.back, "no way back to the reading");
      await tap(t, `[data-pay="staff-open"]`); await t.waitFor(`!!document.getElementById("payPin")`, 5000);
      await t.evaluate(`document.getElementById("payPin").value = ${S(PIN)}; 1`); await tap(t, `[data-pay="staff-ok"]`);
      await t.waitFor(vis(`[data-pay="unlocked"]`), 5000);
      assert(await t.evaluate(vis(BACK)), "no way back after paying");
      await tap(t, BACK);
      for (let i = 0; i < 50 && await t.alive(); i++) await sleep(100);
      assert(!(await t.alive()), "the way back did not return to the reading tab");
      assert(!p.requests.slice(n0).some(q => q.method !== "GET" || !q.url.startsWith(base)), "something was sent");
    } finally { await t.close(); }
    await p.evaluate(`window.dispatchEvent(new Event("focus")); 1`); await sleep(400);
    const got = await p.evaluate(`({ n: document.querySelectorAll("[data-lq-paid]").length, sections: document.querySelectorAll(".fa-section").length, store: ${STORE} })`);
    assert(got.store && got.n === 0 && got.sections >= 3, "the paid reading is not whole on return: " + S(got));
    // the customer leaves: idle time over, no touch
    await p.evaluate("window.LENSIQ_BOOTH_IDLE_MS = 3000; 1");
    await p.waitFor(`${STORE} === null`, 9000);
    await READ.zodiac(p, animal); await p.waitFor(`${OFFERS}.includes("full")`, 15000);
    const q = await reading(b, base, "iching", lang, "&booth");
    assert(!(await q.evaluate(`window.LQPay.isUnlocked("full")`)), "the next customer reads for free on another page");
  }));

  await check("F2 booth: 'ดูใหม่ / คนถัดไป' ends the unlock at once; the next reading is locked", () => inBrowser(launch, async b => {
    const p = await reading(b, base, "zodiac", "th", "&booth");
    const animal = await withFull(p); // relock3: an animal with more than one paid group (a one-group reading offers single-topic, no Full)
    await p.evaluate(token()); assert(await p.evaluate(`window.LQPay.isUnlocked("full")`), "precondition: unlocked");
    await tap(p, "#zdAgain"); await sleep(300);
    assert((await p.evaluate(STORE)) === null, "the unlock survived the next-person button");
    await READ.zodiac(p, animal); await p.waitFor(`${OFFERS}.includes("full")`, 15000);
  }));

  await check("F3 booth pay page left alone: notice, clean start, unlock gone, ?booth kept, the way back goes to the reading page", () => inBrowser(launch, async b => {
    const p = await pay(b, base, "&booth&plan=single-topic&from=zodiac", "th", { idle: 5000 });
    assert((await p.evaluate(PLAN)) === "single-topic", "tapped plan not chosen");
    // relock1: the unlock is as old as the page's last use (a real one is written by the touch itself), not newer than it
    await p.evaluate(token(1000)); await p.evaluate("window.__lqMark = 1");
    await p.waitFor(`[...document.querySelectorAll("[role=status]")].some(e => !e.hidden && /กลับหน้าเริ่มต้นใน/.test(e.textContent))`, 5000);
    await p.waitFor(`!window.__lqMark && ${PAY_READY}`, 12000); await sleep(400);
    const st = await p.evaluate(`({ plan: ${PLAN}, store: ${STORE}, search: location.search, qr: !!document.getElementById("payQr"), un: document.querySelectorAll('[data-unlocked="1"]').length })`);
    assert(st.plan === null && st.store === null && !st.qr && st.un === 0, "not clean for the next customer: " + S(st));
    assert(/[?&]booth(?:[=&]|$)/.test(st.search), "?booth lost: " + st.search);
    await tap(p, BACK); await p.waitFor(`/\\/zodiac\\.html$/.test(location.pathname) && /[?&]booth\\b/.test(location.search)`, 8000);
  }));

  await check("F4 two booth tabs: the idle reading tab does not end an unlock while the pay tab is in use; it ends when both are idle", () => inBrowser(launch, async b => {
    const p = await reading(b, base, "zodiac", "th", "&booth", { idle: 4000 }); await tap(p, "h1");
    const q = await pay(b, base, "&booth&from=zodiac", "th", { idle: 4000 }); await q.evaluate(token());
    for (let i = 0; i < 7; i++) { await tap(q, "h1"); await sleep(1000); }
    assert((await q.evaluate(STORE)) !== null, "the unlock ended although the customer was at the pay tab");
    await p.waitFor(`${STORE} === null`, 9000);
  }));

  await check("F5 own phone: the unlock stays after idle time and 'again', no idle helper, no reset; way back without ?booth; plan kept on reload", () => inBrowser(launch, async b => {
    const p = await reading(b, base, "zodiac", "th", "", { idle: 2000 });
    await p.evaluate(token(3600000)); await tap(p, "#zdAgain"); await p.evaluate("window.__lqMark = 1"); await sleep(5000);
    assert(await p.evaluate(`window.__lqMark === 1 && window.LQPay.isUnlocked("full")`), "a personal phone lost its unlock");
    const q = await pay(b, base, "&plan=single-topic&from=zodiac", "th", { idle: 2000 }); await tap(q, "h1"); await q.evaluate("window.__lqMark = 1"); await sleep(5000);
    assert(await q.evaluate(`window.__lqMark === 1 && window.LQPay.isUnlocked("full")`), "the pay page reset on a phone");
    assert(![...p.requests, ...q.requests].some(r => /lensiq-booth-idle/.test(r.url)), "idle helper requested on a phone");
    assert(!(await q.evaluate(`Object.keys(localStorage).some(k => /^lq-pay-seen/.test(k))`)), "booth note written on a phone");
    await q.reload(); await q.waitFor(PAY_READY, 15000); await sleep(300);
    assert((await q.evaluate(PLAN)) === "single-topic", "plan lost on reload (the bank app may push the tab out of memory)");
    await tap(q, BACK); await q.waitFor(`/\\/zodiac\\.html$/.test(location.pathname)`, 8000);
    assert(!/booth/.test(await q.evaluate("location.search")), "?booth added on a phone");
  }));

  await check("F6 placeholder note + demo box: only while a sold price or the ID is missing; no QR without the ID; a bad ?plan / ?from is ignored", () => inBrowser(launch, async b => {
    const bad = [];
    // relock3 (owner entry 214): a package with no price is not listed (n = the packages listed), so a missing price no longer raises the note
    for (const [name, opt, want, n] of [["real values", {}, false, 4], ["no values", { values: false }, true, 0], ["only full priced", { prices: { "full-system": 20 } }, false, 1],
      ["couple unpriced", { prices: { "single-topic": 10, "full-system": 20, "bundle-3": 40 } }, false, 3], ["no ID", { id: false }, true, 4]]) for (const lang of ["th", "en", "zh"]) {
      const p = await pay(b, base, "&plan=full&from=zodiac", lang, opt);
      try {
        const st = await p.evaluate(`({ note: ${vis('[data-pay="placeholder-note"]')}, demo: ${vis('[data-pay="demo"]')}, qr: !!document.getElementById("payQr"),
          ready: !document.querySelector('[data-pay="not-ready"]'), n: document.querySelectorAll("[data-pay-plan]").length })`);
        if (st.note !== want || st.demo !== want) bad.push(`${name} ${lang}: note ${st.note} demo ${st.demo}, want ${want}`);
        if (st.n !== n) bad.push(`${name} ${lang}: ${st.n} plans, want ${n}`);
        const can = opt.id !== false && opt.values !== false && n > 0;
        if (st.qr !== can || (n > 0 && st.ready !== can)) bad.push(`${name} ${lang}: QR ${st.qr} ready ${st.ready}, want ${can}`);
      } finally { await p.close(); }
    }
    const p = await pay(b, base, "&plan=toString&from=" + encodeURIComponent("//x.test/a"), "th");
    if ((await p.evaluate(PLAN)) !== null) bad.push("an unknown plan was chosen");
    const back = await p.evaluate(`document.querySelector(${S(BACK)}).href`);
    if (back !== `${base}/index.html`) bad.push("way back with a bad ?from: " + back);
    assert(!bad.length, bad.join("\n"));
  }));

  await check("F7 no Plus offer, ladder row or text on a reading (TH / EN / ZH), other offers there", () => inBrowser(launch, async b => {
    const bad = []; let n = 0;
    for (const lang of ["th", "en", "zh"]) for (const page of ["zodiac", "iching"]) {
      const p = await reading(b, base, page, lang, "");
      try {
        const st = await p.evaluate(`({ offers: ${OFFERS}, rows: [...document.querySelectorAll(".lq-paid-ladder li")].map(e => e.textContent),
          text: [...document.querySelectorAll("[data-lq-paid]")].map(e => e.textContent).join(" ") })`);
        if (!st.offers.length) continue;
        n++;
        // relock3 (owner entry 214): exactly one of Full / single-topic (one paid group = single-topic only), never both, never group; one ladder row
        if (st.offers.filter(o => o === "full" || o === "single-topic").length !== 1 || st.offers.includes("group")) bad.push(`${lang} ${page}: offers ${S(st.offers)}`);
        if (st.offers.includes("plus") || /Plus/.test(st.text) || st.rows.length !== 1) bad.push(`${lang} ${page}: offers ${S(st.offers)} ladder ${S(st.rows)}`);
      } finally { await p.close(); }
    }
    if (n < 3) bad.push(`only ${n} readings with offers`);
    assert(!bad.length, bad.join("\n"));
  }));

  await check("F8 booth: the next-person button on each of the 14 reading pages ends the unlock at once", () => inBrowser(launch, async b => {
    const bad = [];
    const NEXT = { faceread: "frAgain", palm: "plAgain", horoscope: "hsAgain", tarot: "trAgain", fengshui: "fsReset", numbers: "nmAgain", iching: "icAgain", zodiac: "zdAgain",
      astro: "asAgain", dream: "drAgain", bazi: "lcAgain", taksa: "lcAgain", lek7: "lcAgain", lifegraph: "lcAgain" };
    for (const [page, id] of Object.entries(NEXT)) {
      const p = await open(b, `${base}/${page}.html?nosw&booth`, preset("th"), `document.readyState === "complete" && !!window.LQPay && !!window.LQPaid`);
      try {
        await p.evaluate(token()); assert(await p.evaluate(`window.LQPay.isUnlocked("full")`), page + ": precondition: unlocked");
        // the button is drawn with a reading; here only its hidden parents are opened
        await p.evaluate(`(() => { for (let e = document.getElementById(${S(id)}); e && e !== document.body; e = e.parentElement) {
          e.hidden = false; if (getComputedStyle(e).display === "none") e.style.display = "block"; } return 1; })()`);
        // a real key press on the focused button: the page around it still moves here, so a mouse point could miss it
        assert(await p.evaluate(`(() => { const e = document.getElementById(${S(id)}); e.focus(); return document.activeElement === e; })()`), page + ": button not focusable");
        const key = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" };
        await p.send("Input.dispatchKeyEvent", { type: "keyDown", ...key }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", ...key }); await sleep(300);
        if ((await p.evaluate(STORE)) !== null) bad.push(`${page}: the unlock survived #${id}`);
      } catch (e) { bad.push(`${page}: ${e.message}`); } finally { await p.close(); }
    }
    assert(!bad.length, bad.join(" | "));
  }));
}
