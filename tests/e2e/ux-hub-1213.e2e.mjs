// tests/e2e/ux-hub-1213.e2e.mjs — owner entry 113 (UX round), slot S1, spec section 1. Written and locked BEFORE the code
// (~/LENSIQ-field/evals/ux-hub-1213/). Real Chrome, phone width 390 x 844 unless said.
//   E1 OFF (a fresh device, no dev mode): fortune.html and tarot.html ask for no lensiq-ux*.js, carry no .lqux* element, keep
//      the existing hub (pd-lead visible); LQUX.on() is false
//   E2 ?dev=1 fortune.html: lensiq-ux.js once; the today slot #lqUxToday sits above the hub #lqUxHub; hub title
//      "วันนี้อยากรู้เรื่องไหน?"; 8 topic tiles (buttons, icon + 2 lines) inside the 390 px width (no sideways scroll);
//      "ดูตามศาสตร์" heading (#lqUxSci) below the hub with >= 16 existing science links after it; no price text anywhere new
//   E3 tile -> bottom sheet (dialog#lqUxSheet, open, modal): love lists 2-3 links incl. compat.html and tarot.html; focus moves
//      into the sheet; Escape closes it and focus returns to the tile; Enter on a focused tile opens it (keyboard);
//      biz shows the fixed not-financial-advice line; health says it is not a diagnosis
//   E4 bottom bar nav#lqUxBar: 5 links in order (หน้าแรก ดูดวง วันนี้ ประวัติ บัญชี), fixed at the bottom, visible at 390 px,
//      the page's last content is not hidden under it; hidden at 1280 px; also on tarot.html; NOT on ?kiosk / ?booth
//   E5 ?lang=en / ?lang=zh: hub, sheet and bar text hold no Thai; ZH shows Chinese
//   E6 prefers-reduced-motion: the sheet has no transition / animation
//   E7 (relock2) the read bar of a reading page (.lq-readbar, fortune-readbar.js) is never under the bottom bar: with ?dev=1 at 390 px
//      on tarot.html the read bar sits right above #lqUxBar (no overlap); with ?dev=1&kiosk=1 (no bottom bar) and with the switch OFF
//      it stays at the very bottom as on main
//   every check: no uncaught exception
// RE-LOCK relock2 (2026-12-13, branch ux-s1b-1213, Fable finding A after the ux-s1 merge): adds E7 (stricter) and wraps the long
// innerText line of E5 over two lines (format only, same expression). E1-E6 assertions unchanged.
// RE-LOCK relock1 (2026-12-13, before any counted run): E4 scrolls with behavior "instant" (styles.css sets html
// scroll-behavior:smooth, so scrollTo(0, y) had not moved yet when the footer was measured). Same assertion: not looser.
import { assert } from "./cdp.mjs";

const THAI = /[฀-๿]/;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const exceptions = page => page.consoleErrors.filter(e => e.kind === "exception").map(e => String(e.text).slice(0, 200));
const uxReqs = page => page.requests.map(r => r.url).filter(u => /\/lensiq-ux[^/]*\.js/.test(new URL(u).pathname));

async function open(browser, base, url, { width = 390, store = null, reduce = false } = {}) {
  const page = await browser.newPage(null, { isolated: true });
  await page.send("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: width < 600 });
  if (reduce) await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  if (store) {
    await page.goto(`${base}/robots.txt`);
    await page.evaluate(`(() => { localStorage.clear(); const s = ${JSON.stringify(store)}; for (const k in s) localStorage.setItem(k, s[k]); })()`);
  }
  await page.goto(`${base}/${url}`);
  return page;
}
const hubReady = page => page.waitFor(`!!document.querySelector("#lqUxHub .lqux-tile")`, 8000);
const barReady = page => page.waitFor(`!!document.querySelector("#lqUxBar a")`, 8000);

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("ux hub E1: off — no lensiq-ux request, no .lqux element, existing hub kept, LQUX.on() false", async () => {
      for (const url of ["fortune.html", "tarot.html"]) {
        const page = await open(browser, base, url, { store: {} });
        try {
          await sleep(600);
          assert(uxReqs(page).length === 0, url + ": requests " + uxReqs(page));
          const r = await page.evaluate(`({ n: document.querySelectorAll("[class*=lqux],[id^=lqUx]").length, on: !!(window.LQUX && window.LQUX.on()),
            lead: !!document.querySelector(".pd-lead") && getComputedStyle(document.querySelector(".pd-lead") || document.body).display !== "none" })`);
          assert(r.n === 0, url + ": .lqux elements " + r.n);
          assert(r.on === false, url + ": LQUX.on() false");
          if (url === "fortune.html") assert(r.lead, "existing pd-lead visible");
          assert(exceptions(page).length === 0, url + ": " + exceptions(page));
        } finally { await page.close(); }
      }
    });

    await check("ux hub E2: ?dev=1 — today slot above hub, title, 8 tiles in width, ดูตามศาสตร์ + existing links, no price", async () => {
      const page = await open(browser, base, "fortune.html?dev=1", { store: {} });
      try {
        await hubReady(page);
        assert(uxReqs(page).filter(u => /\/lensiq-ux\.js/.test(u)).length === 1, "lensiq-ux.js once: " + uxReqs(page));
        const r = await page.evaluate(`(() => {
          const hub = document.getElementById("lqUxHub"), today = document.getElementById("lqUxToday"), sci = document.getElementById("lqUxSci");
          const tiles = [...hub.querySelectorAll(".lqux-tile")];
          const after = sci ? [...document.querySelectorAll("a[href$='.html']")].filter(a => sci.compareDocumentPosition(a) & 4 && a.offsetParent && !a.closest("#lqUxBar,#lqUxSheet")) : [];
          return { title: (hub.querySelector("h2") || {}).textContent, todayAbove: !!today && !!(today.compareDocumentPosition(hub) & 4),
            tiles: tiles.map(t => ({ tag: t.tagName, lines: [...t.querySelectorAll(".lqux-t,.lqux-s")].map(e => e.textContent.trim()).filter(Boolean).length,
              icon: !!t.querySelector(".lqux-ic"), l: t.getBoundingClientRect().left, r: t.getBoundingClientRect().right, topic: t.dataset.topic })),
            sci: sci && sci.textContent.trim(), sciBelow: !!sci && !!(hub.compareDocumentPosition(sci) & 4), links: new Set(after.map(a => a.getAttribute("href"))).size,
            sw: document.documentElement.scrollWidth, text: [...document.querySelectorAll("[id^=lqUx],[class*=lqux]")].map(e => e.textContent).join(" ") };
        })()`);
        assert(r.title && r.title.trim() === "วันนี้อยากรู้เรื่องไหน?", "hub title: " + r.title);
        assert(r.todayAbove, "#lqUxToday above #lqUxHub");
        assert(r.tiles.length === 8, "8 tiles: " + r.tiles.length);
        assert(r.tiles.map(t => t.topic).join() === "life,work,money,love,health,biz,decide,merit", "order " + r.tiles.map(t => t.topic));
        for (const t of r.tiles) {
          assert(t.tag === "BUTTON", "tile is a button");
          assert(t.lines === 2 && t.icon, t.topic + ": icon + 2 lines");
          assert(t.l >= 0 && t.r <= 390, t.topic + ": inside 390 px (" + t.l + "-" + t.r + ")");
        }
        assert(r.sw <= 390, "no sideways scroll: " + r.sw);
        assert(r.sci === "ดูตามศาสตร์" && r.sciBelow, "ดูตามศาสตร์ below the hub: " + r.sci);
        assert(r.links >= 16, "existing science links after ดูตามศาสตร์: " + r.links);
        assert(!/฿|บาท|ราคา/.test(r.text), "no price text");
        assert(exceptions(page).length === 0, String(exceptions(page)));
      } finally { await page.close(); }
    });

    await check("ux hub E3: bottom sheet — love links, focus in, Escape closes + focus back, Enter opens, biz fixed line, health note", async () => {
      const page = await open(browser, base, "fortune.html?dev=1", { store: {} });
      try {
        await hubReady(page);
        await page.evaluate(`document.querySelector('.lqux-tile[data-topic="love"]').click()`);
        await page.waitFor(`document.getElementById("lqUxSheet") && document.getElementById("lqUxSheet").open`, 3000);
        const s = await page.evaluate(`(() => { const d = document.getElementById("lqUxSheet");
          return { modal: d.matches(":modal"), links: [...d.querySelectorAll(".lqux-rec a, a.lqux-rec")].map(a => a.getAttribute("href")),
            focusIn: d.contains(document.activeElement), bottom: Math.round(d.getBoundingClientRect().bottom) }; })()`);
        assert(s.modal, "sheet is modal");
        assert(s.links.length >= 2 && s.links.length <= 3, "2-3 links: " + s.links);
        assert(s.links.some(h => /^compat\.html/.test(h)) && s.links.some(h => /^tarot\.html/.test(h)), "love: compat + tarot: " + s.links);
        assert(s.focusIn, "focus moved into the sheet");
        assert(s.bottom >= 800 && s.bottom <= 844, "sheet sits at the bottom: " + s.bottom);
        await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await page.waitFor(`!document.getElementById("lqUxSheet").open`, 3000);
        await page.waitFor(`document.activeElement && document.activeElement.dataset && document.activeElement.dataset.topic === "love"`, 3000);
        await page.evaluate(`document.querySelector('.lqux-tile[data-topic="biz"]').focus()`);
        await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
        await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
        await page.waitFor(`document.getElementById("lqUxSheet").open`, 3000);
        const biz = await page.evaluate(`document.getElementById("lqUxSheet").textContent`);
        assert(biz.includes("ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ"), "biz fixed line");
        await page.evaluate(`document.querySelector("#lqUxSheet .lqux-close").click()`);
        await page.waitFor(`!document.getElementById("lqUxSheet").open`, 3000);
        await page.evaluate(`document.querySelector('.lqux-tile[data-topic="health"]').click()`);
        await page.waitFor(`document.getElementById("lqUxSheet").open`, 3000);
        assert((await page.evaluate(`document.getElementById("lqUxSheet").textContent`)).includes("ไม่ใช่การวินิจฉัย"), "health: not a diagnosis");
        assert(exceptions(page).length === 0, String(exceptions(page)));
      } finally { await page.close(); }
    });

    await check("ux hub E4: bottom bar — 5 slots, fixed, visible at 390, nothing hidden under it, hidden at 1280, tarot too, none in kiosk/booth", async () => {
      const page = await open(browser, base, "fortune.html?dev=1", { store: {} });
      try {
        await barReady(page);
        const b = await page.evaluate(`(() => { const n = document.getElementById("lqUxBar"), r = n.getBoundingClientRect();
          window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }); const last = [...document.querySelectorAll("footer, main")].pop();
          return { labels: [...n.querySelectorAll("a")].map(a => a.textContent.trim()), pos: getComputedStyle(n).position, top: r.top, bottom: r.bottom, h: r.height,
            label: n.getAttribute("aria-label"), lastBottom: last ? last.getBoundingClientRect().bottom : 0, barTop: n.getBoundingClientRect().top }; })()`);
        assert(b.labels.length === 5, "5 slots: " + b.labels);
        const want = ["หน้าแรก", "ดูดวง", "วันนี้", "ประวัติ", "บัญชี"];
        b.labels.forEach((l, i) => assert(l.includes(want[i]), "slot " + i + ": " + l));
        assert(b.pos === "fixed", "fixed: " + b.pos);
        assert(Math.round(b.bottom) === 844 && b.h >= 48 && b.h <= 90, "at the bottom, 48-90 px: " + b.bottom + " / " + b.h);
        assert(b.label, "bar has an aria-label");
        assert(b.lastBottom <= b.barTop + 1, "last content not under the bar: " + b.lastBottom + " > " + b.barTop);
        await page.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 844, deviceScaleFactor: 1, mobile: false });
        await sleep(200);
        assert(await page.evaluate(`getComputedStyle(document.getElementById("lqUxBar")).display === "none"`), "hidden at 1280 px");
        assert(exceptions(page).length === 0, String(exceptions(page)));
      } finally { await page.close(); }
      const t = await open(browser, base, "tarot.html?dev=1", { store: {} });
      try { await barReady(t); } finally { await t.close(); }
      for (const q of ["?dev=1&kiosk=1", "?dev=1&booth"]) {
        const k = await open(browser, base, "fortune.html" + q, { store: {} });
        try {
          await hubReady(k);
          await sleep(300);
          assert(await k.evaluate(`!document.getElementById("lqUxBar")`), q + ": no bottom bar in kiosk");
        } finally { await k.close(); }
      }
    });

    await check("ux hub E5: EN / ZH — hub, sheet and bar hold no Thai; ZH shows Chinese", async () => {
      for (const lang of ["en", "zh"]) {
        const page = await open(browser, base, "fortune.html?dev=1&lang=" + lang, { store: {} });
        try {
          await hubReady(page); await barReady(page);
          await page.evaluate(`document.querySelector('.lqux-tile[data-topic="biz"]').click()`);
          await page.waitFor(`document.getElementById("lqUxSheet").open`, 3000);
          await sleep(300);
          const txt = await page.evaluate(`["lqUxHub", "lqUxSheet", "lqUxBar", "lqUxSci"].map(id => { const e = document.getElementById(id);
            return e ? e.innerText + " " + (e.getAttribute("aria-label") || "") : "MISSING " + id; }).join(" | ")`);
          assert(!/MISSING/.test(txt), lang + ": " + txt.slice(0, 120));
          assert(!THAI.test(txt), lang + ": Thai left: " + (txt.match(/.{0,30}[฀-๿]+.{0,30}/) || [""])[0]);
          if (lang === "zh") assert(/[一-鿿]/.test(txt), "zh: Chinese shown");
          assert(exceptions(page).length === 0, lang + ": " + exceptions(page));
        } finally { await page.close(); }
      }
    });

    await check("ux hub E6: prefers-reduced-motion — the sheet has no transition / animation", async () => {
      const page = await open(browser, base, "fortune.html?dev=1", { store: {}, reduce: true });
      try {
        await hubReady(page);
        await page.evaluate(`document.querySelector('.lqux-tile[data-topic="life"]').click()`);
        await page.waitFor(`document.getElementById("lqUxSheet").open`, 3000);
        const m = await page.evaluate(`(() => { const s = getComputedStyle(document.getElementById("lqUxSheet")); return [s.transitionDuration, s.animationName, s.animationDuration]; })()`);
        assert(m[0].split(",").every(v => parseFloat(v) === 0), "no transition: " + m[0]);
        assert(m[1] === "none" || parseFloat(m[2]) === 0, "no animation: " + m[1] + " " + m[2]);
      } finally { await page.close(); }
    });

    await check("ux hub E7: the read bar sits above the bottom bar (dev), at the bottom without it (kiosk, off)", async () => {
      const RB = `(() => { const r = document.querySelector(".lq-readbar:not([hidden])"), u = document.getElementById("lqUxBar");
        const a = r && r.getBoundingClientRect(), b = u && getComputedStyle(u).display !== "none" ? u.getBoundingClientRect() : null;
        return a && a.height ? { rt: a.top, rb: a.bottom, ut: b ? b.top : null, ub: b ? b.bottom : null } : false; })()`;
      for (const [q, ux] of [["?dev=1", true], ["?dev=1&kiosk=1", false], ["", false]]) {
        const page = await open(browser, base, "tarot.html" + q, { store: {} });
        try {
          const g = await page.waitFor(RB, 8000);
          if (ux) {
            assert(g.ut !== null && Math.round(g.ub) === 844, q + ": bottom bar at the bottom: " + JSON.stringify(g));
            assert(g.rb <= g.ut + 1, q + ": read bar not under the bottom bar: " + JSON.stringify(g));
            assert(g.rt >= 844 - 60 - 90, q + ": read bar right above the bottom bar: " + JSON.stringify(g));
          } else {
            assert(g.ut === null, q + ": no bottom bar");
            assert(Math.round(g.rb) === 844, q + ": read bar at the very bottom as on main: " + JSON.stringify(g));
          }
          assert(exceptions(page).length === 0, q + ": " + exceptions(page));
        } finally { await page.close(); }
      }
    });
  } finally { await browser.close(); }
}
