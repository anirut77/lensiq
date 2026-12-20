// tests/e2e/contrast-s43e2-1220.e2e.mjs — FIXED TEST SET, slot S43e2, owner inbox entry 187 (2026-12-20): OWNER APPROVED parked
// item 161 — darken the lifegraph system badges (span.lc-sys, white text on #2f9e44 / #e8590c / #1c7ed6 = 3.45 / 3.58 / 4.20:1)
// and the bazi element letter colours (earth #b08900 2.93:1 and metal #868e96 2.97:1 on the highlighted row #f3f1fe) by the
// MINIMUM needed for WCAG AA, same hue family, no other colour change (follows owner entry 185, text readable at rest). NEW e2e
// file; it replaces the unmerged contrast-s43e-1220 (branch integ-ux-s43e-1220, review NO: its N2 used one birth date whose
// highlighted row only held earth + wood, and which row is highlighted depends on today's date). contrast-s43 / s43c / s43d are
// unchanged. Written and locked (~/LENSIQ-field/evals/contrast-s43e2-1220/, evals-locks/contrast-s43e2-1220.sha256) BEFORE the
// fix. Headless Chrome, local server only, fixed viewports, fonts loaded and finite animations ended before each measurement.
// Synthetic birth dates only.
// Measured AT REST: every visible element holding its own text in the named area against the composited background under it
// (same probe as contrast-s43d-1220); WCAG 2.1 AA 4.5:1, 3:1 for large text (>= 24 px, or >= 18.66 px bold), by the real
// computed size and weight (the bazi letters are 19.2 px bold on a phone and 24 px on a desktop: large text).
//   N1 lifegraph reading: every .lc-sys badge text AA (TH / EN / ZH, light + dark, 390 + 1280 px); at least 3 badges and all
//      three systems (taksa / bazi / west) shown
//   N2 bazi readings for four birth dates (14 Feb 2533, 14 Feb 2510, 14 Feb 2515, 9 Aug 2524 BE): every table row holding element
//      letters is put in the highlighted state (class lc-cur, as for the current period), so the result does not depend on
//      today's date; then every element letter (.lc-gz b) is AA on that row (TH / EN / ZH, light + dark, 390 + 1280 px). The
//      highlight must really be under the letters, and across the four dates all FIVE element colours must have been measured.
//   N3 no other colour changes: lifegraph chart turn lines (.lc-turn) and legend lines keep the system colours #e8590c /
//      #2f9e44 / #1c7ed6; bazi element bars keep #2f9e44 / #e8590c / #b08900 / #868e96 / #1c7ed6
// On main ba6d06d9: N1 fails (badges 3.45-4.20:1) and N2 fails (earth #b08900 2.93:1 and metal #868e96 2.97:1 on #f3f1fe);
// N3 passes (guard).
// RE-LOCK relock1 (2026-12-20, slot S43e2, OWNER-APPROVED owner inbox entry 187, parked 161;
//   ~/LENSIQ-field/evals/contrast-s43e2-1220/relock1/): FORMAT ONLY, before the fix: the N2 check name was 202 characters on one
//   line (format-check limit 200) and is now split over two lines; the name, every assertion, date and threshold are unchanged.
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
const readAt = (d, m, y) => `(async () => { const s = (id, v) => { const e = document.getElementById(id); e.value = v;
    e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
  const box = document.getElementById("lcResult"), was = box.hidden ? "" : box.innerHTML;
  s("lcDay", "${d}"); s("lcMonth", "${m}"); s("lcYear", "${y}"); document.getElementById("lcForm").requestSubmit();
  for (let k = 0; k < 100 && (box.hidden || box.innerHTML === was); k++) await new Promise(r => setTimeout(r, 100));
  await new Promise(r => setTimeout(r, 600)); return !box.hidden && box.innerHTML !== was; })()`;
const readLife = readAt(14, 2, 2533);
const DATES = [[14, 2, 2533], [14, 2, 2510], [14, 2, 2515], [9, 8, 2524]];
// every table row with element letters in the highlighted state; returns how many letters sit on a highlighted cell background
const HIGHLIGHT = `(() => { let on = 0;
  for (const g of document.querySelectorAll(".lc-gz")) { const tr = g.closest("tr"); if (tr) tr.classList.add("lc-cur");
    const td = g.closest("td, th"); const bg = td ? getComputedStyle(td).backgroundColor : "";
    if (tr && bg && !/^rgba\\(0, 0, 0, 0\\)$|^transparent$/.test(bg)) on += g.querySelectorAll("b").length; }
  return on; })()`;
const LETTER_COLOURS = `[...new Set([...document.querySelectorAll(".lc-gz b")].map(b => getComputedStyle(b).color))]`;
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
/** read, then measure area at both widths; failures into bad[] */
async function run(browser, base, bad, path, area, min, extra) {
  for (const lang of ["th", "en", "zh"]) for (const theme of ["light", "dark"]) {
    const label = `${path} ${lang} ${theme}`;
    const page = await open(browser, base, path, { lang, theme });
    try {
      if (!(await page.evaluate(readLife))) { bad.push(`[${label}] no reading shown`); continue; }
      for (const w of [390, 1280]) {
        await size(page, w);
        await sleep(250);
        await page.evaluate(SETTLE);
        await page.evaluate(`window.__lqArea = ${S(area)}`);
        const r = await page.evaluate(PROBE);
        if (r.n < min) bad.push(`[${label} ${w}px] only ${r.n} text element(s) measured in ${area}`);
        for (const b of r.bad.concat(r.dimmed)) bad.push(`[${label} ${w}px] ${b}`);
      }
      if (extra) { const e = await page.evaluate(extra); if (e) bad.push(`[${label}] ${e}`); }
    } finally { await page.close(); }
  }
}
const SYSTEMS = `(() => { const s = new Set([...document.querySelectorAll(".lc-sys")].map(e => e.getAttribute("style") || ""));
  return s.size >= 3 ? "" : "fewer than 3 system badge colours: " + [...s].join(" | "); })()`;
const norm = v => String(v || "").trim().toLowerCase();
const KEEP = `(() => { const n = ${norm.toString()}, bad = [];
  const sys = ["#e8590c", "#2f9e44", "#1c7ed6"], el = ["#2f9e44", "#e8590c", "#b08900", "#868e96", "#1c7ed6"];
  const turns = [...document.querySelectorAll(".lc-svg .lc-turn")].map(e => n(e.getAttribute("stroke")));
  const legend = [...document.querySelectorAll(".lc-legend svg line")].map(e => n(e.getAttribute("stroke")));
  const bars = [...document.querySelectorAll(".elbar i")].map(e => n(e.style.getPropertyValue("--c")));
  if (document.querySelector(".lc-svg")) {
    if (!turns.length || turns.some(c => !sys.includes(c))) bad.push("turn lines " + turns.join(","));
    const lsys = legend.filter(c => sys.includes(c)); if (new Set(lsys).size !== 3) bad.push("legend system lines " + legend.join(","));
  }
  if (document.querySelector(".lc-pillars")) { if (bars.length !== 5 || bars.some((c, i) => c !== el[i])) bad.push("element bars " + bars.join(",")); }
  return bad.join("; "); })()`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("N1 lifegraph system badges .lc-sys: AA at rest (TH / EN / ZH, light + dark, 390 + 1280 px), all three systems shown", async () => {
      const bad = [];
      await run(browser, base, bad, "lifegraph.html", ".lc-sys", 3, SYSTEMS);
      assert(!bad.length, bad.join("\n"));
    });

    // relock1: this check name split over two lines (format-check: max 200 characters per line); same name, same assertions
    await check("N2 bazi element letters .lc-gz b on the highlighted row: AA by their real size for four birth dates, " +
      "all five element colours (TH / EN / ZH, light + dark, 390 + 1280 px)", async () => {
      const bad = [];
      for (const lang of ["th", "en", "zh"]) for (const theme of ["light", "dark"]) {
        const label = `bazi.html ${lang} ${theme}`, colours = new Set();
        const page = await open(browser, base, "bazi.html", { lang, theme });
        try {
          for (const [d, m, y] of DATES) {
            await size(page, 390);
            if (!(await page.evaluate(readAt(d, m, y)))) { bad.push(`[${label} ${d}/${m}/${y}] no reading shown`); continue; }
            for (const w of [390, 1280]) {
              await size(page, w);
              await sleep(250);
              const on = await page.evaluate(HIGHLIGHT);
              await page.evaluate(SETTLE);
              await page.evaluate(`window.__lqArea = ".lc-gz"`);
              const r = await page.evaluate(PROBE);
              if (r.n < 8) bad.push(`[${label} ${d}/${m}/${y} ${w}px] only ${r.n} letter(s) measured`);
              if (on < 8) bad.push(`[${label} ${d}/${m}/${y} ${w}px] only ${on} letter(s) on a highlighted row background`);
              for (const b of r.bad.concat(r.dimmed)) bad.push(`[${label} ${d}/${m}/${y} ${w}px] ${b}`);
              for (const c of await page.evaluate(LETTER_COLOURS)) colours.add(c);
            }
          }
        } finally { await page.close(); }
        if (colours.size < 5) bad.push(`[${label}] only ${colours.size} element colour(s) measured: ${[...colours].join(" | ")}`);
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("N3 no other colour changes: lifegraph turn / legend lines and bazi element bars keep their colours", async () => {
      const bad = [];
      for (const path of ["lifegraph.html", "bazi.html"]) {
        const page = await open(browser, base, path);
        try {
          if (!(await page.evaluate(readLife))) { bad.push(`[${path}] no reading shown`); continue; }
          const e = await page.evaluate(KEEP);
          if (e) bad.push(`[${path}] ${e}`);
        } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });
  } finally { await browser.close(); }
}
