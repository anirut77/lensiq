// tests/e2e/contrast-layout-s60-1223.e2e.mjs — FIXED TEST SET, slot S60, on main d6e2376a: S59 gave feng shui English and Chinese
// deep rows (fortune-deep.js LANGS_OF, ?beta=1 only). This NEW e2e file extends the contrast / layout lock of
// contrast-layout-s58-1223 (pet, taksa, lek7, numbers, planner, luckycolor, lifegraph) and s55-1222 (feng shui, Thai) to
// fengshui.html in EN and ZH (s50 / s51 / s53 / s55 / s58 unchanged). Written and locked (~/LENSIQ-field/evals/contrast-layout-s60-1223/,
// evals-locks/contrast-layout-s60-1223.sha256) before any product change. Headless Chrome, phone width 390 x 844, light + dark OS
// theme (prefers-color-scheme), ?lang=en|zh&beta=1. The page is driven the real way (as contrast-layout-s55-1222), so the fact ids
// come from FSCore.buildFacts: birth date 15 Jun 1990 with the page's CE era, the manual compass slider + the page's own record
// buttons (door / desk / bed), the house facing and three rooms placed on the plan, then the read button. No photo.
// Contrast is measured AT REST with the probe of contrast-s43d-1220 / s43e2-1220 (WCAG 2.1 AA 4.5:1, 3:1 for large text, by the
// real computed size and weight).
//   H1 fengshui ?beta=1, EN + ZH, light + dark, 390 px:
//     a. exactly one deep block (section.lq-deep), marked with the page language, with at least one item; no Thai text in it
//        nor in the tester box (section.lq-beta), which is shown; no Thai text anywhere on the page outside an element marked
//        lang="th" (the language picker names Thai in Thai)
//     b. each deep area (<details>) opens and closes without folding the reading again (UX issue 171), and the deep block is still
//        the only one; all seven feng shui files of the page language (deep/fengshui/<en|zh>/*.json) have loaded, none in Thai
//     c. with every area open: at least seven items, drawn with their headings (.lq-deep-name), reasons (.lq-deep-why) and hooks
//        (.lq-deep-hooks); the deep block, the tester box and the reading (#fsReading) are AA throughout; the page has no
//        horizontal overflow, no text outside the screen width, no text clipped by an overflow-hidden box, no empty heading
//     d. no console error and no uncaught exception from loading the page to the end of the check
import { assert } from "./cdp.mjs";
import { sleep } from "./crisis-escape-guard-kit.mjs";

const S = JSON.stringify;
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
const LAYOUT = `(() => {
  const SVG = "http://www.w3.org/2000/svg", iw = innerWidth, out = { overflow: 0, off: [], clipX: [], clipY: [], emptyH: [] };
  const cls = e => (typeof e.className === "string" ? e.className : (e.className && e.className.baseVal) || "").trim();
  const tag = e => { let s = e.tagName.toLowerCase(); if (e.id) s += "#" + e.id; const c = cls(e).split(/\\s+/).filter(Boolean).slice(0, 3); return c.length ? s + "." + c.join(".") : s; };
  const where = e => { const p = []; for (let x = e; x && x.nodeType === 1 && p.length < 3; x = x.parentElement) p.unshift(tag(x)); return p.join(" > "); };
  const shown = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === "none" || cs.visibility !== "visible" || +cs.opacity < 0.05) return false; }
    return !e.closest('[hidden], [aria-hidden="true"], [inert]'); };
  const srOnly = e => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const r = x.getBoundingClientRect(), cs = getComputedStyle(x);
    if ((r.width <= 2 || r.height <= 2) && (cs.overflow === "hidden" || cs.clip !== "auto" || cs.clipPath !== "none")) return true; } return false; };
  const scroller = e => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) {
    const o = getComputedStyle(x).overflowX; if (o === "auto" || o === "scroll") return true; } return false; };
  const txt = e => [...e.childNodes].filter(t => t.nodeType === 3).map(t => t.nodeValue).join(" ").trim().replace(/\\s+/g, " ").slice(0, 30);
  out.overflow = document.documentElement.scrollWidth - iw;
  for (const e of document.body.querySelectorAll("*")) {
    if (e.namespaceURI === SVG || e.closest("script, style, noscript, template, option")) continue;
    const own = [...e.childNodes].some(t => t.nodeType === 3 && t.nodeValue.trim());
    if (/^H[1-6]$/.test(e.tagName) || e.getAttribute("role") === "heading") {
      if (shown(e) && !e.textContent.trim() && !e.getAttribute("aria-label") && !e.querySelector("img[alt]:not([alt=''])")) out.emptyH.push(where(e));
    }
    if (!own || !shown(e) || srOnly(e)) continue;
    const r = e.getBoundingClientRect();
    if ((r.right > iw + 1 || r.left < -1) && !scroller(e)) out.off.push(where(e) + ' "' + txt(e) + '" ' + Math.round(r.left) + ".." + Math.round(r.right));
    for (let x = e; x && x !== document.body; x = x.parentElement) {
      const cs = getComputedStyle(x);
      if ((cs.overflowX === "hidden" || cs.overflowX === "clip") && cs.textOverflow !== "ellipsis") {
        const xr = x.getBoundingClientRect(); if (xr.width > 2 && (r.right > xr.right + 2 || r.left < xr.left - 2)) { out.clipX.push(where(e) + ' "' + txt(e) + '" in ' + tag(x)); break; }
      }
      if ((cs.overflowY === "hidden" || cs.overflowY === "clip") && cs.webkitLineClamp === "none") {
        const xr = x.getBoundingClientRect(); if (xr.height > 2 && (r.bottom > xr.bottom + 2 || r.top < xr.top - 2)) { out.clipY.push(where(e) + ' "' + txt(e) + '" in ' + tag(x)); break; }
      }
    }
  }
  return out;
})()`;
const fill = (sel, v) => `(() => { const e = document.querySelector(${S(sel)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`;
const click = sel => `(() => { const e = document.querySelector(${S(sel)}); if (!e) throw new Error("no " + ${S(sel)}); e.click(); return true; })()`;
const slide = deg => `(() => { const e = document.getElementById("fsHeadingSlider"); e.value = ${S(String(deg))};
  e.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`;
// the real feng shui flow (contrast-layout-s55-1222), with the CE era an EN / ZH reader uses
const FENGSHUI = { url: "fengshui.html", read: async p => {
  await p.evaluate(fill("#fsDay", "15")); await p.evaluate(fill("#fsMonth", "6"));
  await p.evaluate(fill("#fsEra", "ce")); await p.evaluate(fill("#fsYear", "1990"));
  await p.evaluate(`(() => { document.getElementById("fsKuaForm").requestSubmit(); return true; })()`);
  await p.waitFor(`!document.getElementById("fsKuaOut").hidden`, 8000);
  await p.evaluate(click("#fsManualToggle")); await sleep(200);
  for (const [deg, what] of [[0, "door"], [95, "desk"], [220, "bed"]]) { await p.evaluate(slide(deg)); await sleep(150); await p.evaluate(click(`[data-rec="${what}"]`)); }
  await p.evaluate(fill("#fsFacing", "N")); await sleep(200);
  for (const [room, cell] of [["bed", 0], ["work", 4], ["kitchen", 7]]) {
    await p.evaluate(click(`#fsTools [data-room="${room}"]`)); await p.evaluate(click(`#fsGrid .fs-cell[data-i="${cell}"]`));
  }
  await p.evaluate(click("#fsReadBtn"));
  await p.waitFor(`!document.getElementById("fsReading").hidden && document.querySelectorAll("#fsReading .fa-section").length >= 2`, 20000);
} };
const PAGES = { fengshui: FENGSHUI };

/** open a reading page with ?beta=1 in lang / theme at 390 px, run its reading, skip the ritual veil */
async function reading(browser, base, k, lang, theme) {
  const F = PAGES[k];
  const p = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`] });
  await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await p.goto(`${base}/${F.url}${F.url.includes("?") ? "&" : "?"}lang=${lang}&beta=1&nosw`);
  await p.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
  await sleep(400);
  if (F.prep) await F.prep(p);
  await F.read(p);
  await sleep(500);
  if (await p.evaluate(`!!document.querySelector("dialog.lqr[open]")`)) {
    await p.evaluate(`(() => { const b = document.querySelector("dialog.lqr[open] .lqr-skip"); if (b) b.click(); return true; })()`);
    await p.waitFor(`!document.querySelector("dialog.lqr[open]")`, 5000);
  }
  return p;
}
async function probe(p, area) { await p.evaluate(`window.__lqArea = ${S(area)}`); return p.evaluate(PROBE); }
const UNFOLD = `(() => { for (const b of document.querySelectorAll(".lqux-fold")) if (b.getAttribute("aria-expanded") === "false") b.click(); return true; })()`;
const FOLDED = `[...document.querySelectorAll(".lqux-top")].filter(e => !e.hidden && e.getAttribute("data-fold") === "1").length`;
const DEEP = `(() => { const d = [...document.querySelectorAll("section.lq-deep")];
  return { n: d.length, lang: d[0] ? d[0].getAttribute("lang") : "", items: d[0] ? d[0].querySelectorAll(".lq-deep-item").length : 0,
    areas: d[0] ? d[0].querySelectorAll("details.lq-deep-area").length : 0 }; })()`;
const THAI_IN = sel => `/[\\u0E00-\\u0E7F]/.test([...document.querySelectorAll(${S(sel)})].map(e => e.textContent).join(" "))`;
// Thai text shown on the page outside an element marked lang="th" (the language picker writes "ไทย" with lang="th")
const THAI_PAGE = `(() => { const out = [];
  const shown = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === "none" || cs.visibility !== "visible") return false; }
    return !e.closest('[hidden], [aria-hidden="true"]'); };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) { const e = t.parentElement;
    if (!e || !/[\\u0E00-\\u0E7F]/.test(t.nodeValue) || e.closest("script, style, noscript, template, option") || e.closest('[lang="th"], [lang^="th-"]')) continue;
    if (shown(e)) out.push(e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + ' "' + t.nodeValue.trim().slice(0, 30) + '"'); }
  return out; })()`;

const FILES = l => `performance.getEntriesByType("resource").filter(e => /\\/deep\\/fengshui\\/${l}\\/[a-z]+\\.json/.test(e.name))`;
const PARTS = `(() => { const d = document.querySelector("section.lq-deep"), n = s => d ? d.querySelectorAll(s).length : 0;
  return { items: n(".lq-deep-item"), name: n(".lq-deep-name"), why: n(".lq-deep-why"), hooks: n(".lq-deep-hooks li") }; })()`;

/** checks a-d for one reading in EN and ZH, light + dark; failures into bad[] */
async function guard(browser, base, k, bad) {
  for (const lang of ["en", "zh"]) for (const theme of ["light", "dark"]) {
    const label = `${k} ${lang} ${theme}`;
    let p = null;
    try {
      p = await reading(browser, base, k, lang, theme);
      // a. one deep block in the page language, tester box, no Thai
      try { await p.waitFor(`!!document.querySelector("section.lq-deep .lq-deep-item")`, 10000); } catch { bad.push(`[${label}] no deep block item`); }
      try { await p.waitFor(`!!document.querySelector("section.lq-beta")`, 8000); } catch { bad.push(`[${label}] no tester box`); }
      await sleep(800);
      const D = await p.evaluate(DEEP);
      if (D.n !== 1) bad.push(`[${label}] ${D.n} deep blocks (expected exactly one)`);
      if (D.n && D.lang !== HTML_LANG[lang]) bad.push(`[${label}] deep block marked lang="${D.lang}", page is ${HTML_LANG[lang]}`);
      if (await p.evaluate(THAI_IN("section.lq-deep"))) bad.push(`[${label}] Thai text in the deep block`);
      if (await p.evaluate(THAI_IN("section.lq-beta"))) bad.push(`[${label}] Thai text in the tester box`);
      for (const t of (await p.evaluate(THAI_PAGE)).slice(0, 5)) bad.push(`[${label}] Thai text on the page: ${t}`);
      // b. areas open / close without folding the reading again
      await p.evaluate(UNFOLD); await sleep(400);
      const before = await p.evaluate(FOLDED);
      for (let i = 0; i < D.areas; i++) {
        await p.evaluate(`(() => { const d = document.querySelectorAll("section.lq-deep details.lq-deep-area")[${i}]; if (d) d.open = true; return true; })()`);
        await sleep(1200);
        await p.evaluate(`(() => { const d = document.querySelectorAll("section.lq-deep details.lq-deep-area")[${i}]; if (d) d.open = false; return true; })()`);
        await sleep(300);
      }
      const after = await p.evaluate(FOLDED);
      if (after > before) bad.push(`[${label}] opening / closing a deep area folded the reading again (UX issue 171)`);
      const D2 = await p.evaluate(DEEP);
      if (D2.n !== 1) bad.push(`[${label}] ${D2.n} deep blocks after opening / closing the areas`);
      try { await p.waitFor(`${FILES(lang)}.length >= 7`, 60000); } catch { bad.push(`[${label}] the seven ${lang} feng shui files did not all load`); }
      if (await p.evaluate(`${FILES("th")}.length`)) bad.push(`[${label}] a Thai feng shui file was fetched`);
      // c. everything open: AA + layout
      await p.evaluate(`(() => { for (const d of document.querySelectorAll("details.lq-deep-area")) d.open = true; return true; })()`);
      await sleep(1500);
      await p.evaluate(UNFOLD); await sleep(600);
      await p.evaluate(SETTLE);
      const P = await p.evaluate(PARTS);
      if (P.items < 7) bad.push(`[${label}] only ${P.items} deep item(s) with every area open`);
      for (const k of ["name", "why", "hooks"]) if (!P[k]) bad.push(`[${label}] no .lq-deep-${k} drawn in the deep block`);
      for (const area of ["section.lq-deep", "section.lq-beta", "#fsReading"]) {
        const r = await probe(p, area);
        if (r.n < 3) bad.push(`[${label}] only ${r.n} text element(s) measured in ${area}`);
        for (const b of r.bad) bad.push(`[${label}] ${b}`);
      }
      const L = await p.evaluate(LAYOUT);
      if (L.overflow > 1) bad.push(`[${label}] horizontal overflow ${L.overflow} px`);
      for (const [what, list] of [["off screen", L.off], ["clipped (x)", L.clipX], ["clipped (y)", L.clipY], ["empty heading", L.emptyH]])
        for (const e of list.slice(0, 5)) bad.push(`[${label}] ${what}: ${e}`);
      // d. console
      for (const e of p.consoleErrors.slice(0, 5)) bad.push(`[${label}] console ${e.kind}: ${String(e.text || "").slice(0, 160)}`);
    } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
  }
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("H1 fengshui ?beta=1, EN + ZH, light + dark, 390 px: one deep block in the page language, no Thai, seven files, areas keep the reading open, " +
      "headings / reasons / hooks drawn, AA, no overflow / clipped text / empty heading, no console error", async () => {
      const bad = [];
      await guard(browser, base, "fengshui", bad);
      assert(!bad.length, bad.join("\n"));
    });
  } finally { await browser.close(); }
}
