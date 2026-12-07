// tests/e2e/dev-updates.e2e.mjs — owner inbox entries 91 + 92 (2026-12-07): dev-only "updated" dots. LOCKED
// (evals-locks/dev-updates-1207.sha256, field copy ~/LENSIQ-field/evals/dev-updates-1207/) BEFORE any product code. Synthetic:
// the manifest is built from the checkout (tools/dev-updates.mjs, no git) and served to the page with the DevTools Fetch domain.
// RE-LOCK 1 (2026-12-07, before any counted run): paths only, dev/ -> dev-updates/ and dev/updates.html -> dev-updates/index.html.
// A repo folder named dev/ makes tools/eval-guard.mjs repo read the older "dev/..." FIELD paths of other phases' locks
// (thai-sara-am, pc-f) as repo files and fail. No assertion loosened; C3 also asserts dev/x.js is not dev-only (stricter).
//   D1  dev mode OFF (a fresh device): index / cat-fortune / palm request nothing under dev-updates/, show no dot, store no flag
//   D2  ?dev=1 on index (390 px): dev-updates/badge.js and dev-updates/updates.json once each; round blue (or green) dots 8-10 px, no text,
//       position absolute, a hover title with the date; removing every dot leaves every card, the title and the page size
//       exactly where they were (no reflow); no dot covers text; menu items get dots too
//   D3  seen per device: opening palm shows the dot next to its title once and records the version; the palm card on
//       cat-fortune then has no dot while other cards keep theirs; a reload shows no title dot; a newer version brings both
//       back; the index card of the fortune hub stays lit while one of its pages is not yet opened
//   D4  print: no dot is rendered in print media
//   D5  kiosk / booth: with dev mode on, ?kiosk and ?booth load nothing from dev-updates/
//   D6  /dev-updates/: turns dev mode on, noindex, one row per page with status / date / what changed / link, not-yet-seen
//       first; "ล้างทั้งหมด" marks all seen; per-row "ยังไม่ได้ทดสอบ" brings one back; the per-device note; off button turns
//       dev mode off (next page loads nothing from dev-updates/)
//   D7  TH / EN / ZH: the dev page chrome has no Thai in EN / ZH; ZH shows Chinese; the dot title in EN / ZH has no Thai
//   every check: no uncaught exception
import { assert } from "./cdp.mjs";
import { buildManifest } from "../../tools/dev-updates.mjs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const THAI = /[฀-๿]/;
const isDev = u => /\/dev-updates\//.test(new URL(u).pathname);

function manifest() {
  const m = buildManifest({ root: repo, history: false });
  let i = 0;
  for (const [p, e] of Object.entries(m.pages)) {
    i++;
    e.commit = "abc1234"; e.date = `2026-12-0${1 + (i % 7)}T10:00:00+07:00`;
    e.subject = "test change of " + p; e.th = "ทดสอบการเปลี่ยน " + p;
  }
  return m;
}

/** a page whose dev-updates/updates.json comes from `state.m`; `store` is written to localStorage of a fresh context first */
async function open(browser, base, url, state, { store = null, ctx = null, width = 390 } = {}) {
  const page = ctx ? ctx : await browser.newPage(null, { isolated: true });
  if (!ctx) {
    page.off = browser.on(async m => {
      if (m.sessionId !== page.sessionId || m.method !== "Fetch.requestPaused") return;
      const body = Buffer.from(JSON.stringify(state.m)).toString("base64");
      await page.send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 200,
        responseHeaders: [{ name: "Content-Type", value: "application/json" }, { name: "Cache-Control", value: "no-store" }], body }).catch(() => {});
    });
    await page.send("Fetch.enable", { patterns: [{ urlPattern: "*dev-updates/updates.json*", requestStage: "Request" }] });
    await page.send("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: width < 600 });
    const close = page.close;
    page.close = async () => { page.off(); await close(); };
  }
  if (store) {
    await page.goto(`${base}/robots.txt`);
    await page.evaluate(`(() => { localStorage.clear(); const s = ${JSON.stringify(store)}; for (const k in s) localStorage.setItem(k, s[k]); })()`);
  }
  page.requests.length = 0;
  await page.goto(`${base}/${url}`);
  await sleep(1200);
  return page;
}
const exceptions = page => page.consoleErrors.filter(e => e.kind === "exception").map(e => String(e.text).slice(0, 200));
const devReqs = page => page.requests.map(r => r.url).filter(isDev).map(u => new URL(u).pathname.replace(/^.*\/dev-updates\//, "dev-updates/"));
const waitDots = (page, n = 1) => page.waitFor(`document.querySelectorAll(".lqdd").length >= ${n}`, 10000);

const GEOM = `(() => {
  const r = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(x => Math.round(x * 2) / 2); };
  const hosts = [...document.querySelectorAll(".pd-card, .cat-tool, .ft-card, .cat-card, .app, h1, header.nav li a")];
  return { hosts: hosts.map(r), sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight };
})()`;
const DOTS = `(() => [...document.querySelectorAll(".lqdd")].map(d => {
  const b = d.getBoundingClientRect(), cs = getComputedStyle(d);
  const host = d.closest(".pd-card, .cat-tool, .ft-card, .app, h1, a") || d.parentElement;
  const hit = [];
  if (b.width > 0) {
    const w = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    for (let t; (t = w.nextNode());) {
      if (!t.textContent.trim() || d.contains(t)) continue;
      const rg = document.createRange(); rg.selectNodeContents(t);
      for (const q of rg.getClientRects()) {
        if (q.width && q.height && b.left < q.right - 0.5 && b.right > q.left + 0.5 && b.top < q.bottom - 0.5 && b.bottom > q.top + 0.5) hit.push(t.textContent.trim().slice(0, 30));
      }
    }
  }
  return { w: b.width, h: b.height, pos: cs.position, radius: cs.borderRadius, bg: cs.backgroundColor, text: d.textContent,
    title: d.getAttribute("title") || (d.parentElement && d.parentElement.getAttribute("title")) || "", hit, display: cs.display,
    inMenu: !!d.closest("header.nav") };
}))()`;
const STRIP = `(() => { document.querySelectorAll(".lqdd-a, .lqdd").forEach(e => e.remove());
  document.querySelectorAll("[data-lqdd-rel]").forEach(e => { e.style.position = ""; e.removeAttribute("data-lqdd-rel"); }); return true; })()`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  const state = { m: manifest() };
  const pages = Object.keys(state.m.pages);
  try {
    await check("dev updates D1: dev mode off — no request under dev-updates/, no dot, no flag", async () => {
      for (const url of ["index.html", "cat-fortune.html", "palm.html?cpu"]) {
        const page = await open(browser, base, url, state);
        try {
          assert(devReqs(page).length === 0, `${url}: requests ${devReqs(page)}`);
          assert(await page.evaluate(`document.querySelectorAll(".lqdd, .lqdd-a").length`) === 0, url + ": a dot");
          assert(await page.evaluate(`localStorage.getItem("lq-dev")`) === null, url + ": flag stored");
          assert(exceptions(page).length === 0, url + ": " + exceptions(page));
        } finally { await page.close(); }
      }
    });

    await check("dev updates D2: ?dev=1 on index — loader + manifest once, round dots, no text, title with date, no reflow, no text covered", async () => {
      const page = await open(browser, base, "index.html?dev=1", state, { store: {} });
      try {
        await waitDots(page);
        const reqs = devReqs(page);
        assert(reqs.filter(u => u === "dev-updates/badge.js").length === 1, "badge.js once: " + reqs);
        assert(reqs.filter(u => u === "dev-updates/updates.json").length === 1, "updates.json once: " + reqs);
        assert(await page.evaluate(`localStorage.getItem("lq-dev")`) === "1", "flag stored");
        const dots = await page.evaluate(DOTS);
        const vis = dots.filter(d => d.w > 0);
        assert(vis.length >= 3, "visible dots: " + vis.length);
        assert(dots.some(d => d.inMenu), "menu items carry dots too");
        for (const d of vis) {
          assert(d.w >= 8 && d.w <= 10 && d.h >= 8 && d.h <= 10, "size " + d.w + "x" + d.h);
          assert(d.pos === "absolute", "position " + d.pos);
          assert(/50%|^[4-9](\.\d+)?px|^\d\d+px/.test(d.radius), "round: " + d.radius);
          const c = (d.bg.match(/\d+(\.\d+)?/g) || []).map(Number);
          assert(c.length >= 3 && (c[2] > c[0] + 40 || c[1] > c[0] + 40), "blue or green: " + d.bg);
          assert(d.text === "", "no text in the dot");
          assert(/\d/.test(d.title) && d.title.length > 6, "hover title with the date: " + d.title);
          assert(d.hit.length === 0, "dot covers text: " + d.hit.join(" | "));
        }
        const withDots = await page.evaluate(GEOM);
        await page.evaluate(STRIP);
        const without = await page.evaluate(GEOM);
        assert(JSON.stringify(withDots) === JSON.stringify(without), "layout moved when the dots were removed");
        assert(exceptions(page).length === 0, String(exceptions(page)));
      } finally { await page.close(); }
    });

    await check("dev updates D3: seen per device; newer version brings the dot back; hub card stays lit while a child is unseen", async () => {
      const page = await open(browser, base, "palm.html?cpu", state, { store: { "lq-dev": "1" } });
      try {
        await page.waitFor(`!!document.querySelector("h1 .lqdd")`, 10000);
        const t = await page.evaluate(DOTS);
        for (const d of t.filter(x => x.w > 0)) assert(d.hit.length === 0, "title dot covers text: " + d.hit);
        const g1 = await page.evaluate(GEOM);
        await page.evaluate(STRIP);
        assert(JSON.stringify(g1) === JSON.stringify(await page.evaluate(GEOM)), "palm layout moved by the title dot");
        const seen = await page.evaluate(`JSON.parse(localStorage.getItem("lq-dev-seen") || "{}")`);
        assert(seen["palm.html"] === state.m.pages["palm.html"].v, "palm version recorded: " + JSON.stringify(seen));
        await open(browser, base, "cat-fortune.html", state, { ctx: page });
        await waitDots(page);
        const cards = await page.evaluate(`(() => { const o = {}; document.querySelectorAll("main a[href]").forEach(a => {
          const k = a.getAttribute("href").split("?")[0]; const host = a.closest(".pd-card, .cat-tool, .ft-card") || a;
          o[k] = (o[k] || false) || !!host.querySelector(".lqdd"); }); return o; })()`);
        assert(cards["palm.html"] === false, "palm card has no dot after palm was opened");
        assert(cards["tarot.html"] === true, "tarot card (not opened) keeps its dot");
        await open(browser, base, "palm.html?cpu", state, { ctx: page });
        await sleep(800);
        assert(await page.evaluate(`!document.querySelector("h1 .lqdd")`), "no title dot on the second visit");
        state.m.pages["palm.html"].v = "ffffffffffff";
        await open(browser, base, "palm.html?cpu", state, { ctx: page });
        await page.waitFor(`!!document.querySelector("h1 .lqdd")`, 10000);
        // mark everything else seen, then palm changes again: the index card of the fortune hub lights up because of palm alone
        const all = Object.fromEntries(Object.entries(state.m.pages).map(([p, e]) => [p, e.v]));
        await page.evaluate(`localStorage.setItem("lq-dev-seen", ${JSON.stringify(JSON.stringify(all))})`);
        await open(browser, base, "index.html", state, { ctx: page });
        await sleep(800);
        assert(await page.evaluate(`!document.querySelector("main .lqdd")`), "everything seen: no dot on the index");
        state.m.pages["palm.html"].v = "eeeeeeeeeeee";
        await open(browser, base, "index.html", state, { ctx: page });
        await waitDots(page);
        const lit = await page.evaluate(`[...document.querySelectorAll("main .lqdd")].map(d => (d.closest("a, .pd-card") || {}).getAttribute?.("href") || "")`);
        assert(lit.some(h => /cat-fortune\.html|fortune\.html/.test(h)), "fortune hub card lit by palm: " + lit);
        assert(exceptions(page).length === 0, String(exceptions(page)));
      } finally { state.m = manifest(); await page.close(); }
    });

    await check("dev updates D4: no dot in print media", async () => {
      const page = await open(browser, base, "index.html", state, { store: { "lq-dev": "1" } });
      try {
        await waitDots(page);
        await page.send("Emulation.setEmulatedMedia", { media: "print" });
        const shown = await page.evaluate(`[...document.querySelectorAll(".lqdd, .lqdd-a")].filter(d => getComputedStyle(d).display !== "none").length`);
        assert(shown === 0, shown + " dots render in print");
      } finally { await page.close(); }
    });

    await check("dev updates D5: kiosk / booth with dev mode on load nothing from dev-updates/", async () => {
      for (const url of ["palm.html?cpu&kiosk", "palm.html?cpu&booth=1", "index.html?kiosk&dev=1"]) {
        const page = await open(browser, base, url, state, { store: { "lq-dev": "1" } });
        try {
          assert(devReqs(page).length === 0, url + ": " + devReqs(page));
          assert(await page.evaluate(`document.querySelectorAll(".lqdd").length`) === 0, url + ": a dot");
        } finally { await page.close(); }
      }
    });

    await check("dev updates D6: /dev-updates/ — on, noindex, rows, new first, clear all, not tested yet, per-device note, off", async () => {
      const page = await open(browser, base, "dev-updates/index.html", state, { store: { "lq-dev-seen": JSON.stringify({ "about.html": state.m.pages["about.html"].v }) } });
      try {
        assert(await page.evaluate(`localStorage.getItem("lq-dev")`) === "1", "opening the dev page turns dev mode on");
        assert(await page.evaluate(`document.querySelector('meta[name="robots"]').content`) === "noindex, nofollow", "noindex");
        await page.waitFor(`document.querySelectorAll("[data-page]").length === ${pages.length}`, 10000);
        const rows = await page.evaluate(`[...document.querySelectorAll("[data-page]")].map(r => ({ p: r.dataset.page, s: r.dataset.status,
          text: r.textContent, link: (r.querySelector("a[href]") || {}).getAttribute?.("href") }))`);
        assert(rows[rows.length - 1].p === "about.html" && rows[rows.length - 1].s === "seen", "seen row last: " + rows[rows.length - 1].p);
        for (const r of rows) {
          assert(["new", "updated", "seen"].includes(r.s), r.p + " status " + r.s);
          assert(r.link === "../" + r.p, r.p + " link " + r.link);
          assert(/ใหม่|อัปเดต|เปิดแล้ว/.test(r.text), r.p + " status word");
          assert(r.text.includes("ทดสอบการเปลี่ยน " + r.p), r.p + " what changed");
          assert(/\d/.test(r.text), r.p + " date");
        }
        const body = await page.evaluate(`document.body.innerText`);
        assert(body.includes("ล้างทั้งหมด") && body.includes("ยังไม่ได้ทดสอบ"), "owner's button words");
        assert(/เครื่อง/.test(body), "per-device note (TH)");
        await page.evaluate(`[...document.querySelectorAll("button")].find(b => b.textContent.includes("ล้างทั้งหมด")).click()`);
        await page.waitFor(`[...document.querySelectorAll("[data-page]")].every(r => r.dataset.status === "seen")`, 5000);
        const seen = await page.evaluate(`JSON.parse(localStorage.getItem("lq-dev-seen"))`);
        assert(Object.keys(seen).length === pages.length, "every page recorded seen");
        await page.evaluate(`document.querySelector('[data-page="palm.html"] button').click()`);
        await page.waitFor(`document.querySelector('[data-page="palm.html"]').dataset.status !== "seen"`, 5000);
        assert(await page.evaluate(`document.querySelector("[data-page]").dataset.page`) === "palm.html", "the row comes back first");
        assert(await page.evaluate(`!(JSON.parse(localStorage.getItem("lq-dev-seen"))["palm.html"])`), "palm no longer seen");
        await page.evaluate(`document.getElementById("lqDevOff").click()`);
        await page.waitFor(`localStorage.getItem("lq-dev") === null`, 5000);
        await open(browser, base, "index.html", state, { ctx: page });
        assert(devReqs(page).length === 0, "after off: " + devReqs(page));
        assert(exceptions(page).length === 0, String(exceptions(page)));
      } finally { await page.close(); }
    });

    for (const l of ["en", "zh"]) {
      await check(`dev updates D7 (${l}): dev page chrome and dot titles have no Thai; zh shows Chinese`, async () => {
        const page = await open(browser, base, "dev-updates/index.html", state, { store: { "lq-lang": l } });
        try {
          await page.waitFor(`document.querySelectorAll("[data-page]").length > 0`, 10000);
          const chrome = await page.evaluate(`(() => { const c = document.body.cloneNode(true); c.querySelectorAll("[data-th-line]").forEach(e => e.remove());
            return c.innerText; })()`);
          assert(!THAI.test(chrome), l + ": Thai in the chrome: " + (chrome.match(/.{0,20}[฀-๿].{0,20}/) || [""])[0]);
          if (l === "zh") assert(/[一-鿿]/.test(chrome), "Chinese shown");
          await open(browser, base, "palm.html?cpu", state, { ctx: page });
          await page.waitFor(`!!document.querySelector("h1 .lqdd")`, 10000);
          const dots = await page.evaluate(DOTS);
          for (const d of dots) assert(!THAI.test(d.title), l + ": Thai in the dot title " + d.title);
          assert(exceptions(page).length === 0, String(exceptions(page)));
        } finally { await page.close(); }
      });
    }
  } finally { await browser.close(); }
}
