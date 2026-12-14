// tests/e2e/ux-s7-brand-1213.e2e.mjs — owner entries 114 + 115 (UX round brand layer), slot S7: brand ฝากดวง + mascot หมอฮู้
// behind the ONE UX switch. Written and locked BEFORE the code (~/LENSIQ-field/evals/ux-s7-brand-1213/). Real Chrome, 390 x 844.
//   X1 OFF (fresh device, no dev mode): fortune.html and tarot.html ask for no lensiq-ux-brand.js and nothing under art/brand/;
//      the favicon is the page's own (data: SVG), the title still ends "| LENSIQ", the header logo still reads LENSIQ, no
//      [data-lqb] element
//   X2 ?dev=1 fortune.html: title ends "| ฝากดวง"; favicon = art/brand/fakduang-icon-night-64.png; apple-touch-icon = the 192 PNG;
//      the header logo reads ฝากดวง (old LENSIQ mark hidden); หมอฮู้ on the hub ([data-lqb="hub"], visible, inside 390 px, no
//      sideways scroll); every brand image asked for is under art/brand/, none above 192 px, no 1024 / transparent original,
//      brand bytes on the page <= 30 000
//   X3 ?dev=1 on B2B pages (index.html, omr.html): no brand: no art/brand/ request, no [data-lqb], title and favicon unchanged
//   X4 ?dev=1&kiosk=1 fortune.html: the favicon and the logo use the cream icon
//   X5 ?dev=1&lang=en / zh: the logo and the hub mascot hold no Thai; the logo reads FakDuang; title ends "| FakDuang"
//   X6 ?dev=1 hub topic tile -> the bottom sheet heading carries the mascot ([data-lqb="sheet"]); the sheet still opens at the
//      bottom; Escape closes it
//   every check: no uncaught exception
// RE-LOCK relock1 (2026-12-13, before the code commit): X5's text probe is wrapped over two lines (format-check: one line was
// 206 characters, max 200). Same expression, same assertions: not looser.
import { assert } from "./cdp.mjs";

const THAI = /[฀-๿]/;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const exceptions = page => page.consoleErrors.filter(e => e.kind === "exception").map(e => String(e.text).slice(0, 200));
const path = u => { try { return new URL(u).pathname; } catch { return ""; } };
// relock2 (owner inbox 132 item 5): the art/ux hub codes P01-P09 / S01-S18 / B04 are accepted on the hub (TEST site only)
const HUB_UX = /^\/art\/ux\/(mor-hoo-p0[1-9]|fakduang-sci-s(0[1-9]|1[0-8])|fakduang-bg-b04)-\d+\.(png|webp|avif)$/;
const brandReqs = page => page.requests.map(r => r.url).filter(u => /\/art\/brand\/|\/lensiq-ux-brand\.js/.test(path(u)));

async function open(browser, base, url, { width = 390, store = {} } = {}) {
  const page = await browser.newPage(null, { isolated: true });
  await page.send("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 2, mobile: width < 600 });
  await page.goto(`${base}/robots.txt`);
  await page.evaluate(`(() => { localStorage.clear(); const s = ${JSON.stringify(store)}; for (const k in s) localStorage.setItem(k, s[k]); })()`);
  page.requests.length = 0;
  await page.goto(`${base}/${url}`);
  return page;
}
const STATE = `(() => {
  const ic = document.querySelector('link[rel~="icon"]'), ap = document.querySelector('link[rel="apple-touch-icon"]');
  const logo = document.querySelector("header .logo");
  return { title: document.title, icon: ic ? ic.getAttribute("href") : "", apple: ap ? ap.getAttribute("href") : "",
    logo: logo ? logo.innerText.replace(/\\s+/g, "") : "", lqb: document.querySelectorAll("[data-lqb]").length,
    sw: document.documentElement.scrollWidth };
})()`;
const brandReady = page => page.waitFor(`!!document.querySelector("header .logo [data-lqb]") && /ฝากดวง|FakDuang/.test(document.title)`, 8000);

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("ux brand X1: off — no brand request, favicon / title / logo as today, no [data-lqb]", async () => {
      for (const url of ["fortune.html", "tarot.html"]) {
        const page = await open(browser, base, url);
        try {
          await sleep(800);
          assert(brandReqs(page).length === 0, url + ": brand requests " + brandReqs(page));
          const s = await page.evaluate(STATE);
          assert(/^data:image\/svg\+xml/.test(s.icon), url + ": favicon changed: " + s.icon.slice(0, 60));
          assert(/\| LENSIQ$/.test(s.title), url + ": title " + s.title);
          assert(s.logo === "LENSIQ", url + ": logo " + s.logo);
          assert(s.lqb === 0, url + ": [data-lqb] elements " + s.lqb);
          assert(exceptions(page).length === 0, url + ": " + exceptions(page));
        } finally { await page.close(); }
      }
    });

    await check("ux brand X2: ?dev=1 fortune — ฝากดวง title / logo / favicon, หมอฮู้ on the hub, small images only", async () => {
      const page = await open(browser, base, "fortune.html?dev=1");
      try {
        await brandReady(page);
        await page.waitFor(`!!document.querySelector('#lqUxHub [data-lqb="hub"] img')`, 8000);
        await page.waitFor(`[...document.querySelectorAll('[data-lqb] img')].every(i => i.complete)`, 8000);
        await sleep(300);
        const s = await page.evaluate(STATE);
        assert(/\| ฝากดวง$/.test(s.title), "title " + s.title);
        assert(/(^|\/)art\/brand\/fakduang-icon-night-64\.png$/.test(s.icon), "favicon " + s.icon);
        assert(/(^|\/)art\/brand\/fakduang-icon-night-192\.png$/.test(s.apple), "apple-touch-icon " + s.apple);
        assert(s.logo === "ฝากดวง", "logo " + s.logo);
        assert(s.sw <= 390, "no sideways scroll: " + s.sw);
        const h = await page.evaluate(`(() => { const m = document.querySelector('#lqUxHub [data-lqb="hub"]'), r = m.getBoundingClientRect();
          const old = document.querySelector("header .logo .logo-mark");
          return { l: r.left, r: r.right, w: r.width, h: r.height, vis: getComputedStyle(m).display !== "none" && r.width > 0,
            oldHidden: !old || getComputedStyle(old).display === "none" }; })()`);
        assert(h.vis && h.l >= 0 && h.r <= 390 && h.w <= 96 && h.h <= 140, "hub mascot visible inside 390 px: " + JSON.stringify(h));
        assert(h.oldHidden, "old LENSIQ mark hidden");
        const imgs = page.requests.map(r => path(r.url)).filter(p => /\.(png|webp|avif)$/.test(p) && /brand|hoo|fakduang/.test(p));
        assert(imgs.length > 0, "brand images asked for");
        for (const p of imgs) {
          assert(/^\/art\/brand\/(mor-hoo|fakduang-icon-(night|cream))-(64|192)\.(png|webp|avif)$/.test(p) || HUB_UX.test(p), "only small brand images: " + p);
        }
        const bytes = await page.evaluate(`performance.getEntriesByType("resource").filter(e => /\\/art\\/brand\\//.test(e.name)).reduce((a, e) => a + (e.encodedBodySize || e.transferSize || 0), 0)`);
        assert(bytes > 0 && bytes <= 30000, "brand bytes " + bytes);
        assert(exceptions(page).length === 0, String(exceptions(page)));
      } finally { await page.close(); }
    });

    await check("ux brand X3: ?dev=1 on B2B pages — LENSIQ stays: no brand request, no [data-lqb], title / favicon unchanged", async () => {
      for (const url of ["index.html", "omr.html"]) {
        const off = await open(browser, base, url);
        let before;
        try { await sleep(600); before = await off.evaluate(STATE); } finally { await off.close(); }
        const page = await open(browser, base, url + "?dev=1");
        try {
          await sleep(1500);
          const s = await page.evaluate(STATE);
          assert(page.requests.every(r => !/\/art\/brand\//.test(path(r.url))), url + ": brand image asked for");
          assert(s.lqb === 0, url + ": [data-lqb] " + s.lqb);
          assert(s.title === before.title, url + ": title " + s.title + " vs " + before.title);
          assert(s.icon === before.icon, url + ": favicon changed");
          assert(!/ฝากดวง|FakDuang/.test(s.logo), url + ": logo " + s.logo);
          assert(exceptions(page).length === 0, url + ": " + exceptions(page));
        } finally { await page.close(); }
      }
    });

    await check("ux brand X4: ?dev=1&kiosk=1 — favicon and logo use the cream icon", async () => {
      const page = await open(browser, base, "fortune.html?dev=1&kiosk=1");
      try {
        await brandReady(page);
        const s = await page.evaluate(`(() => { const ic = document.querySelector('link[rel~="icon"]'); const i = document.querySelector("header .logo [data-lqb] img");
          return { icon: ic.getAttribute("href"), img: i ? (i.currentSrc || i.src) : "" }; })()`);
        assert(/fakduang-icon-cream-64\.png$/.test(s.icon), "kiosk favicon cream: " + s.icon);
        await page.waitFor(`(() => { const i = document.querySelector("header .logo [data-lqb] img"); return !!i && i.complete && !!i.currentSrc; })()`, 8000);
        const cur = await page.evaluate(`document.querySelector("header .logo [data-lqb] img").currentSrc`);
        assert(/fakduang-icon-cream-/.test(cur), "kiosk logo cream: " + cur);
        assert(exceptions(page).length === 0, String(exceptions(page)));
      } finally { await page.close(); }
    });

    await check("ux brand X5: EN / ZH — FakDuang, no Thai in the logo, the hub mascot or the title brand", async () => {
      for (const lang of ["en", "zh"]) {
        const page = await open(browser, base, "fortune.html?dev=1&lang=" + lang);
        try {
          await brandReady(page);
          await page.waitFor(`!!document.querySelector('#lqUxHub [data-lqb="hub"]')`, 8000);
          await sleep(400);
          const s = await page.evaluate(STATE);
          assert(s.logo === "FakDuang", lang + ": logo " + s.logo);
          assert(/\| FakDuang$/.test(s.title), lang + ": title " + s.title);
          const txt = await page.evaluate(`[...document.querySelectorAll("[data-lqb]")]
            .map(e => e.innerText + " " + (e.getAttribute("aria-label") || "") + " " + (e.getAttribute("title") || "")).join(" | ")
            + " | " + (document.querySelector("header .logo").getAttribute("aria-label") || "")`);
          assert(!THAI.test(txt), lang + ": Thai left: " + (txt.match(/.{0,30}[฀-๿]+.{0,30}/) || [""])[0]);
          assert(exceptions(page).length === 0, lang + ": " + exceptions(page));
        } finally { await page.close(); }
      }
    });

    await check("ux brand X6: hub tile -> bottom sheet heading carries หมอฮู้; sheet at the bottom; Escape closes", async () => {
      const page = await open(browser, base, "fortune.html?dev=1");
      try {
        await page.waitFor(`!!document.querySelector("#lqUxHub .lqux-tile")`, 8000);
        await page.evaluate(`document.querySelector('.lqux-tile[data-topic="love"]').click()`);
        await page.waitFor(`document.getElementById("lqUxSheet") && document.getElementById("lqUxSheet").open`, 3000);
        await page.waitFor(`!!document.querySelector('#lqUxSheet h2 [data-lqb="sheet"]')`, 3000);
        const r = await page.evaluate(`(() => { const s = document.getElementById("lqUxSheet"), m = s.querySelector('[data-lqb="sheet"]').getBoundingClientRect();
          return { bottom: s.getBoundingClientRect().bottom, mw: m.width, mr: m.right, sr: s.getBoundingClientRect().right }; })()`);
        assert(r.bottom >= 800 && r.bottom <= 844, "sheet at the bottom: " + r.bottom);
        assert(r.mw > 0 && r.mw <= 40 && r.mr <= r.sr, "sheet mascot small and inside: " + JSON.stringify(r));
        await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await page.waitFor(`!document.getElementById("lqUxSheet").open`, 3000);
        assert(exceptions(page).length === 0, String(exceptions(page)));
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
