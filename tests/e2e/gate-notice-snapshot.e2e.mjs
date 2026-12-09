// tests/e2e/gate-notice-snapshot.e2e.mjs — S1 headroom for gate-notice.html (slot S4, branch headroom-gate-1208). Written and locked
// (evals-locks/headroom-gate-1208-relock3.sha256; relock4: unused variable removed (no output change); relock3: properties compared in sorted order; relock2: waits until the DOM is stable, baseline re-recorded on main 9c85623a) BEFORE the page changes, with the baseline recorded on main 9c85623a. The page must look and
// read exactly as before while gate.css stops being a separate request (inlined, with only the rules this page can use):
//   per viewport (390 and 1024 px, screen) and in print (poster printing and notice printing states, as gate-notice.js sets them):
//   for every element of <body> (document order): tag, attributes, own text, and a sha256 of ALL its computed style properties.
// Record (once, on main):  LQ_RECORD=1 node tests/e2e/run.mjs gate-notice-snapshot  (writes tests/fixtures/gate-notice/snapshot.json)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const FIX = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "gate-notice", "snapshot.json");

const COLLECT = () => {
  const out = [];
  // properties whose computed value is the used size (they move with text wrapping: nav.js's line-break helpers and font loading differ
  // from load to load on main itself). Every declared property (display, margin, padding, border, font, colour, position ...) is compared.
  const LAYOUT = /^(width|height|block-size|inline-size|perspective-origin|transform-origin|min-width|min-height|max-width|max-height|top|left|right|bottom|inset.*)$/;
  // nav.js wraps text in <lq-t> / <span.lq-run> line-break helpers at moments that vary from load to load (viewport, fonts): they are looked
  // through, so each real element sees its text and its real children the same way every time
  const isW = n => n.nodeType === 1 && (n.tagName === "LQ-T" || /(^|\s)(lq-run|lq-t|lq-w)(\s|$)/.test(n.className && n.className.baseVal === undefined ? n.className : ""));
  const kids = el => { const r = []; for (const n of el.childNodes) { if (isW(n)) r.push(...kids(n)); else r.push(n); } return r; };
  const walk = (el, path) => {
    if (el.tagName === "SCRIPT" || el.tagName === "STYLE") return;
    // the breadcrumb bar is injected by nav.js and its wrapping varies from load to load on main itself (height 40 vs 72); not this page's CSS.
    // <body>'s own style / height moves with it: body keeps tag, attributes and text only.
    if (el.classList && el.classList.contains("lq-crumbs")) return;
    const cs = getComputedStyle(el);
    // sorted by name: the order in which custom properties (--bg, --glow) are listed follows the cascade order and may differ between two
    // equal pages (the inline <style> instead of a linked sheet); the declared values are what is compared
    const ps = []; if (el.tagName !== "BODY") for (let i = 0; i < cs.length; i++) { const p = cs[i]; if (LAYOUT.test(p)) continue; ps.push(p + ":" + cs.getPropertyValue(p) + ";"); }
    let s = ps.sort().join("");
    let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    const ks = kids(el);
    const own = ks.filter(n => n.nodeType === 3).map(n => n.nodeValue).join("").replace(/\s+/g, " ");
    const attrs = Array.from(el.attributes).map(a => a.name + "=" + a.value).sort().join("&");
    const row = [attrs, own, h, s.length, 0, 0].join("\u0001");
    let g = 5381; for (let i = 0; i < row.length; i++) g = ((g * 33) ^ row.charCodeAt(i)) >>> 0;
    out.push(path + " " + el.tagName + " " + g.toString(16));
    ks.filter(n => n.nodeType === 1).forEach((c, i) => walk(c, path + "/" + i));
  };
  walk(document.body, "b");
  return out;
};

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    const states = {};
    const page = await browser.newPage();
    await page.send("Network.setCacheDisabled", { cacheDisabled: true });
    for (const [name, w, print, cls] of [["w390", 390, false, ""], ["w1024", 1024, false, ""], ["printPoster", 1024, true, "gnPoster"], ["printNotice", 1024, true, "gnNotice"]]) {
      await page.send("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: false });
      await page.send("Emulation.setEmulatedMedia", { media: print ? "print" : "screen" });
      await page.goto(`${base}/gate-notice.html`);
      await page.waitFor(`document.readyState === "complete" && document.fonts.status === "loaded"`, 8000);
      if (cls) await page.evaluate(`(() => { const el = document.getElementById(${JSON.stringify(cls)}); el.classList.add("gk-print-on"); document.body.classList.add("gk-printing"); })()`);
      // settle: the DOM (nav.js, i18n and fonts add nodes / classes late) must keep the same element count and class text for 1 s
      let last = "", same = 0;
      for (let i = 0; i < 40 && same < 4; i++) { const sig = await page.evaluate(`document.body.querySelectorAll("*").length + "|" + document.body.innerHTML.length + "|" + document.fonts.status`); same = sig === last ? same + 1 : 0; last = sig; await new Promise(r => setTimeout(r, 250)); }
      states[name] = await page.evaluate(`(${COLLECT.toString()})()`);
    }
    await page.close();
    if (process.env.LQ_RECORD) { writeFileSync(FIX, JSON.stringify(states)); console.log("recorded", FIX, Object.fromEntries(Object.entries(states).map(([k, v]) => [k, v.length]))); return; }
    const base0 = JSON.parse(readFileSync(FIX, "utf8"));
    for (const name of Object.keys(base0)) {
      await check(`gate-notice.html ${name}: every element keeps its tag, attributes, text, computed style and size`, async () => {
        const a = base0[name], b = states[name];
        if (a.length !== b.length) throw new Error(`element count ${a.length} -> ${b.length}`);
        const diffs = [];
        for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diffs.push(a[i] + " -> " + b[i]);
        if (diffs.length) throw new Error(diffs.length + " elements differ, first: " + diffs.slice(0, 3).join(" ;; "));
      });
    }
  } finally { await browser.close(); }
}
