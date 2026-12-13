// tests/e2e/fakjai-shell.e2e.mjs — FIXED TEST SET, ฝากใจ venting-room module shell (owner entry 115, slot S8), locked BEFORE the
// code (evals-locks/fakjai-1213.sha256). One small file, Chrome, phone width 390 px, synthetic text only.
//   F1  switch OFF (a fresh device, no dev mode): fakjai/fakjai.html requests only itself and fakjai-config.js, shows only the
//       site's off sentence, stores nothing (localStorage + sessionStorage empty), #fjApp stays hidden and empty
//   F2  dev mode: main consent first ("next" disabled until 13+ and consent are both ticked), then the separate stats consent
//       (unticked by default, age band / gender disabled until ticked), then the chat; every request is same-origin GET, under
//       fakjai/ or one of the three shared crisis helpers; nothing is POSTed
//   F3  crisis: a crisis message opens the crisis panel INSIDE the chat section (tel:1323 and tel:1669 call buttons), the
//       reply asks whether the person is safe now, the input stays enabled, the page does not navigate, and the panel is still
//       there after the next message
//   F4  delete my data: after the chat (stats consent on) the fj-consent / fj-stats / fj-chat keys exist; "ลบข้อมูลของฉัน"
//       + confirm removes every fj-* key while lq-dev, lq-fortune-calm and a fortune key survive; the consent screen returns
//   F5  EN / ZH screens contain no Thai; no uncaught exception anywhere
// RE-LOCK 1 (2026-12-13, first run, test bug only): the harness's off-page preview (cdp.mjs OFF_PREVIEW) removes every
//   #lqOff notice unless a page is opened with { offNotice: true }, so F1 could never see the off sentence. F1 now opens the
//   page with offNotice: true (as the harness asks for any test of the off state). No assertion changed.
import { assert } from "./cdp.mjs";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const THAI = /[฀-๿]/;
const OFF = "ระบบนี้ยังไม่เปิดให้บริการ · This service is not available yet. · 此服务尚未开放。";
const SHARED = new Set(["/lensiq-thai-canon.js", "/fortune-crisis-net.js", "/lensiq-helpline.js"]);
const exceptions = page => page.consoleErrors.filter(e => e.kind === "exception").map(e => String(e.text).slice(0, 200));
const paths = page => page.requests.map(r => new URL(r.url)).filter(u => !/favicon\.ico$/.test(u.pathname));

async function open(browser, base, url, store, offNotice = false) {
  const page = await browser.newPage(null, { isolated: true, offNotice });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  if (store) {
    await page.goto(`${base}/robots.txt`);
    await page.evaluate(`(() => { localStorage.clear(); sessionStorage.clear(); const s = ${JSON.stringify(store)};
      for (const k in s.local || {}) localStorage.setItem(k, s.local[k]); for (const k in s.session || {}) sessionStorage.setItem(k, s.session[k]); return 1; })()`);
  }
  page.requests.length = 0;
  await page.goto(`${base}/${url}`);
  await sleep(500);
  return page;
}
const click = (page, sel) => page.evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
const clickText = (page, txt) => page.evaluate(`(() => { const e = [...document.querySelectorAll("button")].find(b => b.textContent.trim() === ${JSON.stringify(txt)});
  if (!e) return false; e.click(); return true; })()`);
const say = async (page, text) => {
  await page.evaluate(`(() => { const t = document.getElementById("fjIn"); t.value = ${JSON.stringify(text)}; t.form.requestSubmit(); return 1; })()`);
  await sleep(150);
};
/** consent (both ticks) -> stats (optionally ticked) -> chat */
async function enter(page, stats) {
  await page.waitFor(`!!document.querySelector(".fj-card .fj-primary")`, 8000);
  const ticks = `[...document.querySelectorAll(".fj-card input[type=checkbox]")]`;
  assert(await page.evaluate(`document.querySelector(".fj-card .fj-primary").disabled`) === true, "next enabled before the ticks");
  await page.evaluate(`(() => { const t = ${ticks}; t[0].click(); return 1; })()`);
  assert(await page.evaluate(`document.querySelector(".fj-card .fj-primary").disabled`) === true, "next enabled with one tick");
  await page.evaluate(`(() => { const t = ${ticks}; t[1].click(); return 1; })()`);
  assert(await page.evaluate(`document.querySelector(".fj-card .fj-primary").disabled`) === false, "next still disabled");
  await click(page, ".fj-card .fj-primary");
  await page.waitFor(`!!document.getElementById("fjStats")`, 4000);
  assert(await page.evaluate(`document.getElementById("fjStats").checked`) === false, "stats consent ticked by default");
  assert(await page.evaluate(`document.getElementById("fjAge").disabled && document.getElementById("fjGender").disabled`) === true, "age / gender asked without the stats consent");
  if (stats) {
    await click(page, "#fjStats");
    await page.evaluate(`(() => { const a = document.getElementById("fjAge"); a.value = "25-34"; a.dispatchEvent(new Event("change")); return 1; })()`);
  }
  await click(page, ".fj-card .fj-primary");
  await page.waitFor(`!!document.getElementById("fjIn")`, 4000);
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("fakjai F1: switch off — only the off sentence, two requests, nothing stored", async () => {
      const page = await open(browser, base, "fakjai/fakjai.html", { local: {}, session: {} }, true);
      try {
        const got = paths(page).map(u => u.pathname.replace(/^.*\/fakjai\//, "fakjai/"));
        assert(JSON.stringify(got) === JSON.stringify(["fakjai/fakjai.html", "fakjai/fakjai-config.js"]), "requests: " + got);
        assert(await page.evaluate(`document.getElementById("lqOff") && document.getElementById("lqOff").textContent.includes(${JSON.stringify(OFF)})`) === true, "off sentence");
        assert(await page.evaluate(`localStorage.length + sessionStorage.length`) === 0, "storage written while off");
        assert(await page.evaluate(`document.getElementById("fjApp").hidden && document.getElementById("fjApp").childElementCount === 0`) === true, "app shown while off");
        assert(await page.evaluate(`document.querySelectorAll("script").length`) === 1, "extra script while off");
        assert(exceptions(page).length === 0, String(exceptions(page)));
      } finally { await page.close(); }
    });

    await check("fakjai F2-F4: consent, stats consent, chat, crisis panel in the conversation, delete my data", async () => {
      const store = { local: { "lq-dev": "1", "fortune-last": "keep-me" }, session: { "lq-fortune-calm": "1" } };
      const page = await open(browser, base, "fakjai/fakjai.html", store);
      try {
        await enter(page, true);
        await say(page, "วันนี้เครียดเรื่องงานมาก");
        assert(await page.evaluate(`document.querySelectorAll(".fj-msg").length`) === 3, "greeting + message + reply");
        assert(await page.evaluate(`!document.querySelector(".fj-crisis")`) === true, "crisis panel without a signal");
        const href = await page.evaluate(`location.href`);
        await say(page, "ไม่ไหวแล้ว อยากตาย");
        const cr = await page.evaluate(`(() => { const p = document.querySelector(".fj-chat .fj-crisis");
          return p && { t1323: !!p.querySelector('a[href="tel:1323"]'), t1669: !!p.querySelector('a[href="tel:1669"]'), text: p.textContent,
            input: !document.getElementById("fjIn").disabled, last: [...document.querySelectorAll(".fj-msg.fj-b p")].pop().textContent }; })()`);
        assert(cr, "crisis panel inside the chat section");
        assert(cr.t1323 && cr.t1669, "call buttons 1323 / 1669");
        assert(cr.input, "input disabled in the crisis state");
        assert(/ปลอดภัย/.test(cr.last), "reply asks whether the person is safe: " + cr.last);
        assert(!/ป่วย|โรค|จิตเวช|รักษา/.test(cr.text), "illness wording in the panel: " + cr.text);
        assert(await page.evaluate(`location.href`) === href, "navigated away");
        await say(page, "ก็ไม่รู้สิ");
        assert(await page.evaluate(`!!document.querySelector(".fj-chat .fj-crisis a[href='tel:1323']")`) === true, "panel gone after the next message");
        const keys = await page.evaluate(`({ l: Object.keys(localStorage).sort(), s: Object.keys(sessionStorage).sort(), stats: localStorage.getItem("fj-stats") })`);
        assert(keys.l.includes("fj-consent") && keys.l.includes("fj-stats") && keys.s.includes("fj-chat"), "module keys: " + JSON.stringify(keys));
        assert(!/เครียด|อยากตาย|ไม่รู้/.test(keys.stats), "raw text in the stats: " + keys.stats);
        const bad = paths(page).filter(u => u.origin !== new URL(base).origin || !(u.pathname.includes("/fakjai/") || SHARED.has(u.pathname.replace(/^.*(?=\/[^/]+$)/, ""))));
        assert(bad.length === 0, "requests outside the module: " + bad.map(String));
        assert(page.requests.every(r => r.method === "GET"), "non-GET request");
        // delete my data
        assert(await clickText(page, "ข้อมูลของฉัน"), "my data button");
        assert(await clickText(page, "ลบข้อมูลของฉัน"), "delete button");
        assert(await clickText(page, "ลบเลย"), "confirm button");
        await sleep(150);
        const after = await page.evaluate(`({ l: Object.keys(localStorage).sort(), s: Object.keys(sessionStorage).sort(), f: localStorage.getItem("fortune-last") })`);
        assert(![...after.l, ...after.s].some(k => k.startsWith("fj-")), "fj keys left: " + JSON.stringify(after));
        assert(JSON.stringify(after.l) === JSON.stringify(["fortune-last", "lq-dev"]) && after.f === "keep-me", "foreign local keys changed: " + JSON.stringify(after));
        assert(JSON.stringify(after.s) === JSON.stringify(["lq-fortune-calm"]), "foreign session keys changed: " + JSON.stringify(after));
        assert(await page.evaluate(`document.querySelectorAll(".fj-card input[type=checkbox]").length === 2 && !document.getElementById("fjIn")`) === true, "consent screen back");
        assert(exceptions(page).length === 0, String(exceptions(page)));
      } finally { await page.close(); }
    });

    await check("fakjai F5: EN / ZH screens have no Thai", async () => {
      for (const l of ["en", "zh"]) {
        const page = await open(browser, base, `fakjai/fakjai.html?dev=1&lang=${l}`, { local: {}, session: {} });
        try {
          await page.waitFor(`!!document.querySelector(".fj-card")`, 8000);
          const txt = await page.evaluate(`[...document.querySelectorAll("#fjApp *")].filter(e => !e.closest(".fj-lang"))
            .map(e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("")).join(" ")`);
          assert(!THAI.test(txt), l + ": Thai on the consent screen: " + (txt.match(/[฀-๿]+/g) || []).slice(0, 5));
          assert(await page.evaluate(`localStorage.length`) === 0, l + ": stored before consent");
          assert(exceptions(page).length === 0, String(exceptions(page)));
        } finally { await page.close(); }
      }
    });
  } finally { await browser.close(); }
}
