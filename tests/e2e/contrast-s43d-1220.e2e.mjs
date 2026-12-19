// tests/e2e/contrast-s43d-1220.e2e.mjs — FIXED TEST SET, slot S43d, owner inbox entry 185 (2026-12-19, "audit ALL pages": text and
// buttons readable at rest), third part after the Fable review of S43c (main 43589540). NEW e2e file (owner 185 approves new
// locked contrast e2e; contrast-s43-1220 / contrast-s43c-1220 are unchanged). Written and locked
// (~/LENSIQ-field/evals/contrast-s43d-1220/, evals-locks/contrast-s43d-1220.sha256) BEFORE the fix. Headless Chrome, local server
// only, fixed viewports, fonts loaded and finite animations ended before each measurement.
// Measured AT REST (no hover / focus): every visible element holding its own text inside the named area — HTML text by its colour,
// SVG <text> / <tspan> by its fill — against the composited background under it (element and HTML ancestors, background
// colours and every gradient stop; an image background with no colour under it fails as "unknown"); WCAG 2.1 AA 4.5:1, 3:1 for
// large text (>= 24 px, or >= 18.66 px bold). Text inside a disabled control or a disabled fieldset (an inactive component,
// WCAG 1.4.3 exception) is not held to AA but must really be disabled.
//   M1 the share dialog .lq-sp-box (fortune-share.js), opened with the page's own share button after a reading, on zodiac,
//      lifegraph and lek7: shown, every title / label / button text AA, light AND dark OS theme, 390 px (zodiac also 1280 px)
//   M2 the life chart of lifegraph (.lc-svg: axis numbers, axis title, "now" label), light AND dark, 390 + 1280 px: AA
//   M3 compatibility form at rest (TH / EN / ZH, light AND dark, 390 px): every visible text in main is AA unless it sits in a
//      disabled control / fieldset (the second person stays disabled until consent, compat-ui.js); and after consent is
//      ticked, that person's labels are AA too
// On main 43589540: M1 fails in the dark OS theme (.lq-sp-box turns #161b36 but its title, labels and .btn.ghost buttons keep
// the page's #1e1844 / #525c78, about 1.0-2.5:1); M2 fails in the dark theme (lifecal.css paints the axis #aab3d6 and the "now"
// label #e9ecff on the light chart card #eceffa, 1.8 / 1.0:1); M3 passes (guard: the dimmed labels are the disabled fieldset).
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };

// resting-state probe for the text inside window.__lqArea (runs in the page; returns { n, bad: [...], dimmed: [...] })
const PROBE = `(() => {
  const parse = s => { const m = /rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:\\s*[,/]\\s*([\\d.]+%?))?\\s*\\)/.exec(s || "");
    if (!m) return null; const a = m[4] == null ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : +m[4]; return [+m[1], +m[2], +m[3], a]; };
  const over = (t, u) => [0, 1, 2].map(i => t[i] * t[3] + u[i] * (1 - t[3])).concat(1);
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = c => "#" + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
  const stops = p => (p.match(/rgba?\\([^)]*\\)/g) || []).map(parse).filter(Boolean);
  const SVG = "http://www.w3.org/2000/svg";
  const cls = e => (typeof e.className === "string" ? e.className : (e.className && e.className.baseVal) || "").trim();
  const tag = e => { let s = e.tagName.toLowerCase(); if (e.id) s += "#" + e.id; const c = cls(e).split(/\\s+/).filter(Boolean).slice(0, 3);
    return c.length ? s + "." + c.join(".") : s; };
  const where = e => { const p = []; for (let x = e; x && x.nodeType === 1 && p.length < 3; x = x.parentElement) p.unshift(tag(x)); return p.join(" > "); };
  const canvas = () => { const cs = getComputedStyle(document.documentElement).colorScheme;
    return /dark/.test(cs) && !/light/.test(cs) ? [18, 18, 18, 1] : [255, 255, 255, 1]; };
  function backs(el) {
    const layers = []; let unknown = "";
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      if (e.namespaceURI === SVG && e.tagName.toLowerCase() !== "svg") continue;
      const cs = getComputedStyle(e), bc = parse(cs.backgroundColor) || [0, 0, 0, 0], img = cs.backgroundImage !== "none" ? cs.backgroundImage : "";
      if (!img) { if (bc[3] > 0) { layers.push([bc]); if (bc[3] >= 0.99) break; } continue; }
      const parts = []; let d = 0, cur = "";
      for (const ch of img) { if (ch === "(") d++; if (ch === ")") d--; if (ch === "," && !d) { parts.push(cur); cur = ""; } else cur += ch; }
      parts.push(cur);
      const own = bc[3] > 0 ? [[bc]] : []; let opaque = bc[3] >= 0.99, img0 = false;
      for (let i = parts.length - 1; i >= 0; i--) {
        if (/url\\(/.test(parts[i])) { img0 = true; continue; }
        const g = stops(parts[i]); if (!g.length) continue;
        if (g.every(c => c[3] >= 0.99)) { own.length = 0; opaque = true; }
        own.push(g);
      }
      if (img0 && !opaque) unknown = unknown || "image on " + tag(e);
      for (let i = own.length - 1; i >= 0; i--) layers.push(own[i]);
      if (opaque) break;
    }
    let res = [canvas()];
    for (let i = layers.length - 1; i >= 0; i--) { const next = []; for (const u of res) for (const c of layers[i]) next.push(over(c, u)); res = next.slice(0, 64); }
    return { res, unknown };
  }
  function shown(e) {
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x);
      if (cs.display === "none" || cs.visibility !== "visible" || +cs.opacity < 0.05) return false; }
    return !e.closest('[hidden], [aria-hidden="true"], [inert]');
  }
  const disabled = e => { if (e.closest(":disabled, [aria-disabled=true]")) return true;
    const l = e.closest("label"); return !!(l && l.control && l.control.disabled); };
  const out = { n: 0, bad: [], dimmed: [] }, seen = new Set();
  for (const area of document.querySelectorAll(window.__lqArea)) for (const e of [area, ...area.querySelectorAll("*")]) {
    if (seen.has(e)) continue; seen.add(e);
    if (e.closest("script, style, title, desc, option, textarea")) continue;
    const svg = e.namespaceURI === SVG;
    if (svg && !/^(text|tspan)$/i.test(e.tagName)) continue;
    if (![...e.childNodes].some(t => t.nodeType === 3 && t.nodeValue.trim()) || !shown(e)) continue;
    const cs = getComputedStyle(e), fill = svg ? null : parse(cs.webkitTextFillColor);
    const fg = svg ? parse(cs.fill) : fill && fill[3] > 0 ? fill : parse(cs.color);
    if (!fg) continue;
    out.n++;
    let op = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) op *= +getComputedStyle(x).opacity;
    const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10) || 400, need = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5;
    const { res, unknown } = backs(e); let w = null;
    for (const bg of res) { let f = over(fg, bg); if (op < 1) f = over([f[0], f[1], f[2], op], bg);
      const r = ratio(f, bg); if (!w || r < w.r) w = { r, fg: hex(f), bg: hex(bg) }; }
    if (!w || (w.r >= need && !unknown)) continue;
    const rec = where(e) + ' "' + [...e.childNodes].filter(t => t.nodeType === 3).map(t => t.nodeValue).join(" ").trim().replace(/\\s+/g, " ").slice(0, 30) +
      '" ' + w.fg + " on " + w.bg + " " + w.r.toFixed(2) + ":1 (needs " + need + ")" + (unknown ? " unknown: " + unknown : "");
    (disabled(e) ? out.dimmed : out.bad).push(rec);
  }
  return out;
})()`;
const SETTLE = `(async () => { try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 3000))]); } catch (e) {}
  await new Promise(r => setTimeout(r, 500));
  const an = document.getAnimations().filter(a => { const t = a.effect && a.effect.getComputedTiming(); return t && isFinite(t.endTime) && t.endTime < 6000; });
  await Promise.race([Promise.all(an.map(a => a.finished.catch(() => 0))), new Promise(r => setTimeout(r, 2500))]); return true; })()`;
const readZodiac = `(async () => { document.querySelector('input[name="zdAnimal"][value="6"]').click(); document.getElementById("zdForm").requestSubmit();
  for (let k = 0; k < 150 && document.querySelectorAll("#zdResult .fa-section").length < 3; k++) await new Promise(r => setTimeout(r, 100));
  await new Promise(r => setTimeout(r, 600)); return document.querySelectorAll("#zdResult .fa-section").length >= 3; })()`;
const readLife = `(async () => { const s = (id, v) => { const e = document.getElementById(id); e.value = v;
    e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
  s("lcDay", "14"); s("lcMonth", "2"); s("lcYear", "2533"); document.getElementById("lcForm").requestSubmit();
  for (let k = 0; k < 100 && document.getElementById("lcResult").hidden; k++) await new Promise(r => setTimeout(r, 100));
  await new Promise(r => setTimeout(r, 600)); return !document.getElementById("lcResult").hidden; })()`;
const FLOW = { "zodiac.html": readZodiac, "lifegraph.html": readLife, "lek7.html": readLife };
const openShare = `(async () => { const b = document.querySelector('[data-lq-sp="share"]:not([data-lq-sp-off])'); if (!b) return false; b.click();
  for (let k = 0; k < 80; k++) { const e = document.querySelector(".lq-sp-box"); if (e && e.getClientRects().length) return true; await new Promise(r => setTimeout(r, 100)); }
  return false; })()`;

const size = (page, width) => page.send("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 900, deviceScaleFactor: 1, mobile: width < 600 });
async function open(browser, base, path, { lang = "th", theme = "light" } = {}) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`] });
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  await size(page, 390);
  await page.goto(`${base}/${path}?nosw`);
  await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
  await sleep(400);
  return page;
}
/** measure window.__lqArea at each width; failures into bad[]; returns the dimmed (disabled) records of the last width */
async function measure(page, label, area, widths, bad, min) {
  let dimmed = [];
  for (const w of widths) {
    await size(page, w);
    await sleep(250);
    await page.evaluate(SETTLE);
    await page.evaluate(`window.__lqArea = ${S(area)}`);
    const r = await page.evaluate(PROBE);
    if (r.n < min) bad.push(`[${label} ${w}px] only ${r.n} text element(s) measured in ${area}`);
    for (const b of r.bad) bad.push(`[${label} ${w}px] ${b}`);
    dimmed = r.dimmed;
  }
  return dimmed;
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("M1 share dialog .lq-sp-box after a reading (zodiac, lifegraph, lek7): shown, every text and button AA, light + dark", async () => {
      const bad = [];
      for (const path of ["zodiac.html", "lifegraph.html", "lek7.html"]) for (const theme of ["light", "dark"]) {
        const page = await open(browser, base, path, { theme });
        const label = `${path} ${theme} share`;
        try {
          if (!(await page.evaluate(FLOW[path]))) { bad.push(`[${label}] no reading shown`); continue; }
          if (!(await page.evaluate(openShare))) { bad.push(`[${label}] share dialog not shown`); continue; }
          await measure(page, label, ".lq-sp-box", path === "zodiac.html" ? [390, 1280] : [390], bad, 5);
        } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("M2 lifegraph life chart (.lc-svg axis numbers, axis title, now label): AA, light + dark, 390 + 1280 px", async () => {
      const bad = [];
      for (const theme of ["light", "dark"]) {
        const page = await open(browser, base, "lifegraph.html", { theme });
        try {
          if (!(await page.evaluate(readLife))) { bad.push(`[lifegraph ${theme}] no reading shown`); continue; }
          await measure(page, `lifegraph.html ${theme} chart`, ".lc-svg", [390, 1280], bad, 10);
        } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("M3 compatibility form at rest (TH / EN / ZH, light + dark): AA except inside a disabled fieldset; after consent those labels AA", async () => {
      const bad = [];
      for (const lang of ["th", "en", "zh"]) for (const theme of ["light", "dark"]) {
        const page = await open(browser, base, "compat.html", { lang, theme });
        const label = `compat.html ${lang} ${theme}`;
        try {
          const dimmed = await measure(page, label, "main", [390], bad, 20);
          const off = await page.evaluate(`document.querySelectorAll("fieldset[data-cp-person]:disabled").length`);
          if (dimmed.length && !off) bad.push(`[${label}] dimmed text but no disabled fieldset: ${dimmed[0]}`);
          await page.evaluate(`(() => { const c = document.getElementById("cpConsent"); if (c && !c.checked) c.click(); return true; })()`);
          await sleep(300);
          await measure(page, label + " consent", "#cpPeople", [390], bad, 10);
        } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });
  } finally { await browser.close(); }
}
