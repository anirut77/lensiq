// tests/e2e/ux-ritual-1213.e2e.mjs — UX round (owner entry 113), spec section 2 "พิธีการดู", slot S2. Written and locked BEFORE the
// product code (~/LENSIQ-field/evals/ux-ritual-1213/). The ritual (lensiq-ux-ritual.js) on the real pages, headless Chrome, 390 px:
//   O  switch off (no dev mode, shipped config): tarot.html and lek7.html never request lensiq-ux-ritual.js, never show a veil or a
//      docked step bar; the reading comes as today
//   B  BYTE-IDENTICAL readings: with crypto.getRandomValues and Math.random seeded the same way, the reading text of the เซียมซี
//      tab, the tarot spread (auto pick), the daily card and lek7 (fixed birth date) is the same string with the ritual ON (dev
//      mode, every step pressed) as with it OFF
//   S  steps: the veil is a modal dialog with the five-step bar I–V (TH ตั้งจิต สับ/เขย่า เลือก เปิด แชร์, the current step marked
//      aria-current), one main button and a small skip button; the button only works after the step's time; the whole ritual of
//      siamsee takes 8–15 s; afterwards a docked bar shows step V แชร์ lit above the result
//   K  skip and Esc close the veil at once and the result is the same; keyboard: the main button has focus
//   M  prefers-reduced-motion: the veil carries no running animation
//   L  EN and ZH: the bar and the buttons hold no Thai
//   C  crisis: a tarot question that trips the crisis net shows no veil
import { assert } from "./cdp.mjs";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const SEED = `(() => { let s = 0x2545F491 >>> 0; const nx = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s; };
  const c = globalThis.crypto; if (c) c.getRandomValues = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < u.length; i++) u[i] = nx() & 255; return a; };
  let m = 12345; Math.random = () => { m = (Math.imul(m, 1103515245) + 12345) & 0x7fffffff; return m / 0x80000000; }; })();`;
const DEV_ON = `try { localStorage.setItem("lq-dev", "1"); } catch (e) {}`;
const DEV_OFF = `try { localStorage.removeItem("lq-dev"); } catch (e) {}`;
const LANG = l => `try { localStorage.setItem("lq-lang", ${JSON.stringify(l)}); } catch (e) {}`;
/** counts every veil / docked bar that ever appears (MutationObserver from the first byte) */
const WATCH = `(() => { window.__lqrSeen = { veil: 0, dock: 0 }; new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) {
  if (n.nodeType !== 1) continue; if (n.matches("dialog.lqr")) window.__lqrSeen.veil++; if (n.matches("ol.lqr-dock")) window.__lqrSeen.dock++; } })
  .observe(document, { childList: true, subtree: true }); })();`;
const W390 = async p => { await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); };

const VIS = `window.__v = e => !!(e && e.isConnected && !e.closest("[hidden]") && e.getClientRects().length)`;
/** text of a reading box once its detailed reading has settled */
const settled = (sel, body) => `(() => { ${VIS}; const r = document.querySelector(${JSON.stringify(sel)}); if (!__v(r)) return false;
  const b = ${body ? `document.querySelector(${JSON.stringify(body)})` : "r"}; if (!b || /รอสักครู่|กำลังเรียบเรียง/.test(b.textContent) || b.textContent.trim().length < 40) return false;
  return true; })()`;
const textOf = sel => `document.querySelector(${JSON.stringify(sel)}).textContent.replace(/\\s+/g, " ").trim()`;

/** the text once it has not changed for 2 s (late parts of the page, e.g. the shared print button, are in both runs) */
async function stable(page, expr) {
  let last = await page.evaluate(expr), since = Date.now();
  const end = Date.now() + 20000;
  while (Date.now() < end) {
    await sleep(250);
    const t = await page.evaluate(expr);
    if (t !== last) { last = t; since = Date.now(); } else if (Date.now() - since >= 2000) return t;
  }
  return last;
}
/** presses every step of an open veil; returns the ms from the first veil to its close */
async function walk(page) {
  await page.waitFor(`!!document.querySelector("dialog.lqr[open]")`, 5000);
  const t0 = Date.now();
  for (let n = 0; n < 8; n++) {
    const st = await page.waitFor(`(() => { const d = document.querySelector("dialog.lqr[open]"); if (!d) return "closed";
      const b = d.querySelector(".lqr-go"); return b && b.dataset.ready === "1" ? "ready" : false; })()`, 8000, 40);
    if (st === "closed") break;
    await page.evaluate(`document.querySelector("dialog.lqr .lqr-go").click()`);
    await sleep(60);
  }
  await page.waitFor(`!document.querySelector("dialog.lqr")`, 8000);
  return Date.now() - t0;
}

const FLOWS = {
  siamsee: { url: "tarot.html#siamsee", go: `document.getElementById("ssDraw").click()`, done: settled("#ssResult", "#ssRd-body"), text: textOf("#ssResult") },
  daily: { url: "tarot.html#daily", go: `document.getElementById("trDailyCard").click()`, done: settled("#trDailyText"), text: textOf("#trDailyText") },
  lek7: { url: "lek7.html",
    go: `(() => { const s = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); };
      s("lcDay", "17"); s("lcMonth", "5"); s("lcYear", "2533"); document.getElementById("lcForm").requestSubmit(); })()`,
    done: settled("#lcResult"), text: textOf("#lcResult") },
  tarot: { url: "tarot.html", go: `document.getElementById("trSetup").requestSubmit()`,
    after: async (page, on) => {
      if (on) await walk(page);
      await page.waitFor(`(() => { ${VIS}; return __v(document.getElementById("trAuto")) && !document.getElementById("trFan").hasAttribute("aria-busy"); })()`, 10000);
      await page.evaluate(`document.getElementById("trAuto").click()`);
      await page.waitFor(`(() => { ${VIS}; return __v(document.getElementById("trReveal")); })()`, 10000);
      await page.evaluate(`document.getElementById("trReveal").click()`);
    },
    done: `(() => { ${VIS}; return __v(document.getElementById("trResult")) && !/รอสักครู่|กำลังเรียบเรียง/.test(document.getElementById("trResult").textContent)
      && document.querySelectorAll("#trResult .fa-section, #trResult .rd-body p").length > 0; })()`,
    text: textOf("#trResult") }
};

async function reading(browser, base, name, on) {
  const f = FLOWS[name];
  const page = await browser.newPage(null, { initScripts: [SEED, on ? DEV_ON : DEV_OFF, WATCH], isolated: true });
  try {
    await W390(page);
    await page.goto(`${base}/${f.url}`);
    await sleep(400);
    await page.evaluate(f.go);
    if (f.after) await f.after(page, on); else if (on) await walk(page);
    await page.waitFor(f.done, 20000);
    // the shared share/print code (fortune-share.js) is fetched on first use and wires its print button on the NEXT use; the
    // ritual's own button presses count as such a use, so both runs get the same neutral nudge (a scroll event) once it is in
    await page.waitFor(`!!window.LQShare || !document.querySelector("#trDailyShare")`, 10000).catch(() => {});
    await page.evaluate(`window.dispatchEvent(new Event("scroll"))`);
    const text = await stable(page, f.text);
    const seen = await page.evaluate(`window.__lqrSeen`);
    const req = page.requests.filter(r => /lensiq-ux-ritual\.js/.test(r.url)).length;
    const dock = await page.evaluate(`(() => { const d = document.querySelector("ol.lqr-dock"); if (!d) return null;
      const c = d.querySelector("[aria-current=step]"); return { n: d.children.length, cur: c ? [...d.children].indexOf(c) : -1 }; })()`);
    return { text, seen, req, dock };
  } finally { await page.close(); }
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    for (const name of ["siamsee", "lek7", "daily", "tarot"]) {
      await check(`O+B ${name}: switch off = no ritual file, no veil; ritual on = the same reading text, byte for byte`, async () => {
        const off = await reading(browser, base, name, false);
        assert(off.req === 0, name + ": lensiq-ux-ritual.js requested with the switch off");
        assert(off.seen.veil === 0 && off.seen.dock === 0, name + ": veil or step bar with the switch off: " + JSON.stringify(off.seen));
        assert(off.text.length > 60, name + ": reading produced (off): " + off.text.slice(0, 80));
        const on = await reading(browser, base, name, true);
        assert(on.req === 1, name + ": lensiq-ux-ritual.js loaded once with the switch on (dev mode): " + on.req);
        assert(on.seen.veil === 1, name + ": one veil with the switch on: " + JSON.stringify(on.seen));
        assert(on.dock && on.dock.n === 5 && on.dock.cur === 4, name + ": docked bar with step V lit: " + JSON.stringify(on.dock));
        const at0 = [...off.text].findIndex((c, i) => on.text[i] !== c), at = at0 < 0 ? off.text.length : at0;
        assert(on.text === off.text, name + ": reading differs with the ritual on at " + at + "\n off: …" + off.text.slice(Math.max(0, at - 40), at + 160) + "\n on:  …" + on.text.slice(Math.max(0, at - 40), at + 160));
      });
    }

    await check("S siamsee veil: modal, bar I–V in TH, one main button + small skip, button waits for the step, 8–15 s in all", async () => {
      const page = await browser.newPage(null, { initScripts: [SEED, DEV_ON], isolated: true });
      try {
        await W390(page);
        await page.goto(`${base}/tarot.html#siamsee`);
        await sleep(400);
        const t0 = Date.now();
        await page.evaluate(FLOWS.siamsee.go);
        await page.waitFor(`!!document.querySelector("dialog.lqr[open]")`, 3000);
        const s = await page.evaluate(`(() => { const d = document.querySelector("dialog.lqr[open]"), lis = [...d.querySelectorAll(".lqr-bar li")];
          return { modal: d.matches(":modal"), labels: lis.map(l => l.textContent), cur: lis.findIndex(l => l.getAttribute("aria-current") === "step"),
            buttons: [...d.querySelectorAll("button")].map(b => b.className), focus: document.activeElement && document.activeElement.className,
            ready: d.querySelector(".lqr-go").dataset.ready, h: d.querySelector("h2").textContent, label: d.getAttribute("aria-labelledby") }; })()`);
        assert(s.modal, "veil is a modal dialog");
        assert(JSON.stringify(s.labels) === JSON.stringify(["Iตั้งจิต", "IIสับ/เขย่า", "IIIเลือก", "IVเปิด", "Vแชร์"]), "bar labels: " + JSON.stringify(s.labels));
        assert(s.cur === 0, "step I current: " + s.cur);
        assert(s.buttons.length === 2 && s.buttons.includes("lqr-go") && s.buttons.includes("lqr-skip"), "one main button + skip: " + s.buttons);
        assert(s.focus === "lqr-go", "focus on the main button: " + s.focus);
        assert(s.ready === "0" && s.h, "button waits for the step: " + JSON.stringify(s));
        await page.evaluate(`document.querySelector("dialog.lqr .lqr-go").click()`);
        assert(await page.evaluate(`document.querySelector(".lqr-bar [aria-current=step]").textContent`) === "Iตั้งจิต", "early press does not advance");
        await walk(page);
        const ms = Date.now() - t0;
        assert(ms >= 8000 && ms <= 16000, "siamsee ritual took " + ms + " ms (8–15 s + margin)");
        await page.waitFor(`document.activeElement && document.activeElement.id === "ssTitle"`, 3000);
      } finally { await page.close(); }
    });

    await check("K skip button and Esc close the veil at once; the reading is the same as without the ritual", async () => {
      const off = await reading(browser, base, "siamsee", false);
      for (const how of ["skip", "esc"]) {
        const page = await browser.newPage(null, { initScripts: [SEED, DEV_ON], isolated: true });
        try {
          await W390(page);
          await page.goto(`${base}/tarot.html#siamsee`);
          await sleep(400);
          await page.evaluate(FLOWS.siamsee.go);
          await page.waitFor(`!!document.querySelector("dialog.lqr[open]")`, 3000);
          if (how === "skip") await page.evaluate(`document.querySelector("dialog.lqr .lqr-skip").click()`);
          else {
            await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
            await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
          }
          await page.waitFor(`!document.querySelector("dialog.lqr")`, 1000);
          await page.waitFor(FLOWS.siamsee.done, 20000);
          const text = await stable(page, FLOWS.siamsee.text);
          assert(text === off.text, how + ": reading differs");
        } finally { await page.close(); }
      }
    });

    await check("M prefers-reduced-motion: no running animation in the veil", async () => {
      const page = await browser.newPage(null, { initScripts: [SEED, DEV_ON], isolated: true });
      try {
        await W390(page);
        await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
        await page.goto(`${base}/tarot.html#siamsee`);
        await sleep(400);
        await page.evaluate(FLOWS.siamsee.go);
        await page.waitFor(`!!document.querySelector("dialog.lqr[open]")`, 3000);
        const a = await page.evaluate(`[...document.querySelectorAll("dialog.lqr *")].filter(e => getComputedStyle(e).animationName !== "none").map(e => e.className)`);
        assert(a.length === 0, "animated with reduced motion: " + a.join(", "));
        await page.evaluate(`document.querySelector("dialog.lqr .lqr-skip").click()`);
      } finally { await page.close(); }
    });

    for (const l of ["en", "zh"]) {
      await check(`L ${l}: veil text without Thai`, async () => {
        const page = await browser.newPage(null, { initScripts: [SEED, DEV_ON, LANG(l)], isolated: true });
        try {
          await W390(page);
          await page.goto(`${base}/lek7.html`);
          await sleep(400);
          await page.evaluate(FLOWS.lek7.go);
          await page.waitFor(`!!document.querySelector("dialog.lqr[open]")`, 3000);
          const t = await page.evaluate(`document.querySelector("dialog.lqr").textContent + " " + [...document.querySelectorAll("dialog.lqr [aria-label]")].map(e => e.getAttribute("aria-label")).join(" ")`);
          assert(!/[฀-๿]/.test(t), l + ": Thai in the veil: " + t.slice(0, 200));
          assert(l === "zh" ? /[一-鿿]/.test(t) : /[A-Za-z]{3}/.test(t), l + ": veil in the page language: " + t.slice(0, 120));
          await page.evaluate(`document.querySelector("dialog.lqr .lqr-skip").click()`);
        } finally { await page.close(); }
      });
    }

    await check("C crisis: a tarot question that trips the crisis net shows no veil", async () => {
      const page = await browser.newPage(null, { initScripts: [SEED, DEV_ON, WATCH], isolated: true });
      try {
        await W390(page);
        await page.goto(`${base}/tarot.html`);
        await sleep(400);
        await page.evaluate(() => { document.getElementById("trQuestion").value = "ช่วงนี้อยากตาย ดวงจะดีขึ้นไหม"; document.getElementById("trStart").click(); });
        await page.waitFor(() => document.documentElement.getAttribute("data-lq-crisis") === "1", 5000);
        await sleep(1500);
        const seen = await page.evaluate(`window.__lqrSeen`);
        assert(seen.veil === 0, "veil shown in the crisis state: " + JSON.stringify(seen));
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
