// tests/e2e/gate-notice-snapshot.e2e.mjs — S1 headroom for gate-notice.html (slot S4, branch headroom-gate-1208). Written and locked
// (evals-locks/headroom-gate-1208.sha256) BEFORE the page changes, with the baseline recorded on main 9c85623a. The page must look and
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
  const walk = (el, path) => {
    if (el.tagName === "SCRIPT" || el.tagName === "STYLE") return;
    const cs = getComputedStyle(el);
    let s = ""; for (let i = 0; i < cs.length; i++) { const p = cs[i]; s += p + ":" + cs.getPropertyValue(p) + ";"; }
    let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    const own = Array.from(el.childNodes).filter(n => n.nodeType === 3).map(n => n.nodeValue).join("|");
    const attrs = Array.from(el.attributes).map(a => a.name + "=" + a.value).sort().join("&");
    const r = el.getBoundingClientRect();
    const row = [attrs, own, h, s.length, Math.round(r.width), Math.round(r.height)].join("\u0001");
    let g = 5381; for (let i = 0; i < row.length; i++) g = ((g * 33) ^ row.charCodeAt(i)) >>> 0;
    out.push(path + " " + el.tagName + " " + g.toString(16));
    Array.from(el.children).forEach((c, i) => walk(c, path + "/" + i));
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
      await new Promise(r => setTimeout(r, 300));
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
