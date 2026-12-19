// tests/e2e/contrast-s43c-1220.e2e.mjs — FIXED TEST SET, slot S43c, owner inbox entry 185 (2026-12-19, priority bug: text readable
// only on hover / not at all) — second half after the Fable review of S43 (integ-ux-s43b-1220 4234c2f3): the same root cause
// (colours for a DARK page injected under prefers-color-scheme:dark while the reading paper stays LIGHT) also hits plain text,
// icons and the 44 px action link of the beta / dev result box. NEW e2e file (owner 185 approves new locked contrast e2e; the
// S43 file contrast-s43-1220.e2e.mjs is unchanged). Written and locked (~/LENSIQ-field/evals/contrast-s43c-1220/,
// evals-locks/contrast-s43c-1220.sha256) BEFORE the fix. Headless Chrome, local server only, fixed viewports, fonts loaded and
// finite animations ended before each measurement.
// Measured AT REST (no hover / focus): every visible element that holds its own text inside the reading result areas
// (#zdResult, #cpResult, #recBox), the result box .lqux-res (top AND bottom part), .fa-summary, .fa-reminder, .lq-toc, .lq-advice,
// .lq-notice — buttons, links and plain text alike — against the composited background under it (element and ancestors,
// background colours and every gradient stop; an image background with no colour under it fails as "unknown"); WCAG 2.1 AA
// 4.5:1, 3:1 for large text (>= 24 px, or >= 18.66 px bold). Icons .lq-icon (non-text, WCAG 1.4.11): >= 3:1.
//   L1 normal visitor reading text (customer-visible, no flag): zodiac reading TH, light AND dark, 390 + 1280 px; compatibility
//      reading TH dark 390 px
//   L2 ?beta=1 and ?dev=1 (TH): after a zodiac reading, on luckycolor and after a compatibility reading, light AND dark,
//      390 + 1280 px; on zodiac / luckycolor the result box .lqux-res (top and bottom part) is shown and its 44 px action link
//      .lqux-deep a and its label are shown and measured (compatibility draws no result box: its reading text is measured)
//   L3 EN and ZH, ?beta=1, dark, 390 px: the same three pages
//   L4 classic fortune theme (window.LENSIQ_FORTUNE_THEME = "classic", the owner's switch back): zodiac and compatibility
//      readings, light AND dark, 390 px
// On integ-ux-s43b-1220 4234c2f3: L1 (dark: .fa-summary li b / .lq-icon #b9abff on the white card), L2 and L3 (dark: .lqux-res
// bottom part #eef1ff / #b9abff on the paper, .lqux-deep a about 1.8:1) and L4 (dark, classic: button.lq-more #c9bcff) fail.
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const AREAS = "#zdResult, #cpResult, #recBox, .lqux-res, .fa-summary, .fa-reminder, .lq-toc, .lq-advice, .lq-notice";

// resting-state probe for text inside AREAS and the .lq-icon icons (runs in the page; returns { n, icons, bad: [...] })
const PROBE = `(() => {
  const AREAS = ${S(AREAS)};
  const parse = s => { const m = /rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:\\s*[,/]\\s*([\\d.]+%?))?\\s*\\)/.exec(s || "");
    if (!m) return null; const a = m[4] == null ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : +m[4]; return [+m[1], +m[2], +m[3], a]; };
  const over = (t, u) => [0, 1, 2].map(i => t[i] * t[3] + u[i] * (1 - t[3])).concat(1);
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = c => "#" + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
  const stops = p => (p.match(/rgba?\\([^)]*\\)/g) || []).map(parse).filter(Boolean);
  const tag = e => { let s = e.tagName.toLowerCase(); if (e.id) s += "#" + e.id;
    const c = (typeof e.className === "string" ? e.className : "").trim().split(/\\s+/).filter(Boolean).slice(0, 3); return c.length ? s + "." + c.join(".") : s; };
  const where = e => { const p = []; for (let x = e; x && x.nodeType === 1 && p.length < 3; x = x.parentElement) p.unshift(tag(x)); return p.join(" > "); };
  const canvas = () => { const cs = getComputedStyle(document.documentElement).colorScheme;
    return /dark/.test(cs) && !/light/.test(cs) ? [18, 18, 18, 1] : [255, 255, 255, 1]; };
  function backs(el) {
    const layers = []; let unknown = "";
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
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
    if (e.closest('[hidden], [aria-hidden="true"], [inert]')) return false;
    const cs = getComputedStyle(e); return !(cs.clip === "rect(0px, 0px, 0px, 0px)" || cs.clipPath === "inset(50%)");
  }
  function worstOf(e, fg, need) {
    let op = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) op *= +getComputedStyle(x).opacity;
    const { res, unknown } = backs(e); let w = null;
    for (const bg of res) { let f = over(fg, bg); if (op < 1) f = over([f[0], f[1], f[2], op], bg);
      const r = ratio(f, bg); if (!w || r < w.r) w = { r, fg: hex(f), bg: hex(bg), unknown }; }
    return w;
  }
  const bad = [], seen = new Set(); let n = 0, icons = 0;
  for (const area of document.querySelectorAll(AREAS)) for (const e of [area, ...area.querySelectorAll("*")]) {
    if (seen.has(e)) continue; seen.add(e);
    if (e.closest("svg, script, style, textarea, select, option, input") || e.disabled) continue;
    if (![...e.childNodes].some(t => t.nodeType === 3 && t.nodeValue.trim()) || !shown(e)) continue;
    const cs = getComputedStyle(e), fill = parse(cs.webkitTextFillColor), fg = fill && fill[3] > 0 ? fill : parse(cs.color);
    if (!fg) continue;
    n++;
    const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10) || 400, need = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5;
    const w = worstOf(e, fg, need);
    if (w && (w.r < need || w.unknown)) bad.push(where(e) + ' "' + [...e.childNodes].filter(t => t.nodeType === 3).map(t => t.nodeValue).join(" ").trim()
      .replace(/\\s+/g, " ").slice(0, 30) + '" ' + w.fg + " on " + w.bg + " " + w.r.toFixed(2) + ":1 (needs " + need + ")" + (w.unknown ? " unknown: " + w.unknown : ""));
  }
  for (const e of document.querySelectorAll(".lq-icon")) {
    if (!shown(e)) continue;
    const fg = parse(getComputedStyle(e).color); if (!fg) continue;
    icons++;
    const w = worstOf(e.parentElement || e, fg, 3);
    if (w && (w.r < 3 || w.unknown)) bad.push("icon " + where(e) + " " + w.fg + " on " + w.bg + " " + w.r.toFixed(2) + ":1 (needs 3)");
  }
  const deep = document.querySelector(".lqux-deep a"), deepB = document.querySelector(".lqux-deep b");
  return { n, icons, bad, box: !!document.querySelector(".lqux-res") && shown(document.querySelector(".lqux-res")),
    deep: !!deep && shown(deep) && !!deepB && shown(deepB) };
})()`;
const SETTLE = `(async () => { try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 3000))]); } catch (e) {}
  await new Promise(r => setTimeout(r, 500));
  const an = document.getAnimations().filter(a => { const t = a.effect && a.effect.getComputedTiming(); return t && isFinite(t.endTime) && t.endTime < 6000; });
  await Promise.race([Promise.all(an.map(a => a.finished.catch(() => 0))), new Promise(r => setTimeout(r, 2500))]); return true; })()`;
const readZodiac = `(async () => { document.querySelector('input[name="zdAnimal"][value="6"]').click(); document.getElementById("zdForm").requestSubmit();
  for (let k = 0; k < 150 && document.querySelectorAll("#zdResult .fa-section").length < 3; k++) await new Promise(r => setTimeout(r, 100));
  await new Promise(r => setTimeout(r, 600)); return document.querySelectorAll("#zdResult .fa-section").length >= 3; })()`;
const readCompat = `(async () => { const c = document.getElementById("cpConsent"); if (!c.checked) c.click();
  const set = (fs, q, v) => { const e = document.querySelector('[data-cp-person="' + fs + '"] ' + q); e.value = v;
    e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
  const r = document.getElementById("cpRel"); r.value = "couple"; r.dispatchEvent(new Event("change"));
  const P = [[14, 2, 1990], [3, 8, 1992]], N = ["Ann", "Ben"];
  P.forEach((p, i) => { set(i, "select[name=d]", String(p[0])); set(i, "select[name=m]", String(p[1])); set(i, "input[name=y]", String(p[2]));
    set(i, "input[name=nick]", N[i]); });
  document.getElementById("cpGo").click();
  for (let k = 0; k < 150 && !document.querySelector("#cpResult [data-compat-overview], #cpResult [data-cv2-harmony]"); k++) await new Promise(r => setTimeout(r, 100));
  await new Promise(r => setTimeout(r, 600)); return !!document.querySelector("#cpResult [data-compat-overview], #cpResult [data-cv2-harmony]"); })()`;
const readLucky = `(async () => { for (let k = 0; k < 100 && !(document.getElementById("recBox") || {}).textContent; k++) await new Promise(r => setTimeout(r, 100));
  await new Promise(r => setTimeout(r, 600)); return !!(document.getElementById("recBox") || {}).textContent; })()`;
const FLOW = { "zodiac.html": readZodiac, "compat.html": readCompat, "luckycolor.html": readLucky };
const waitBox = `(async () => { for (let k = 0; k < 80 && !document.querySelector(".lqux-res"); k++) await new Promise(r => setTimeout(r, 100));
  await new Promise(r => setTimeout(r, 400)); return !!document.querySelector(".lqux-res"); })()`;

const size = (page, width) => page.send("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 900, deviceScaleFactor: 1, mobile: width < 600 });
async function open(browser, base, path, { lang = "th", theme = "light", query = "", classic = false } = {}) {
  const init = [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`];
  if (classic) init.push(`window.LENSIQ_FORTUNE_THEME = "classic";`);
  const page = await browser.newPage(null, { isolated: true, initScripts: init });
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  await size(page, 390);
  await page.goto(`${base}/${path}?nosw${query}`);
  await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
  await sleep(400);
  return page;
}
/** one page run: read, optionally require the result box, measure at each width; failures into bad[] */
async function run(browser, base, bad, path, o, widths, { box = false, deep = false } = {}) {
  const label = `${path} ${o.lang || "th"} ${o.theme}${o.query ? " " + o.query.slice(1) : ""}${o.classic ? " classic" : ""}`;
  const page = await open(browser, base, path, o);
  try {
    if (!(await page.evaluate(FLOW[path]))) { bad.push(`[${label}] no reading shown`); return; }
    if (box && !(await page.evaluate(waitBox))) { bad.push(`[${label}] no result box .lqux-res`); return; }
    if (o.classic && !(await page.evaluate(`document.documentElement.classList.contains("lq-ft-classic")`))) bad.push(`[${label}] classic theme not on`);
    for (const w of widths) {
      await size(page, w);
      await sleep(250);
      await page.evaluate(SETTLE);
      const r = await page.evaluate(PROBE);
      if (r.n < 5) bad.push(`[${label} ${w}px] only ${r.n} text element(s) measured`);
      if (box && !r.box) bad.push(`[${label} ${w}px] result box not shown`);
      if (deep && !r.deep) bad.push(`[${label} ${w}px] .lqux-deep action link / label not shown`);
      for (const b of r.bad) bad.push(`[${label} ${w}px] ${b}`);
    }
  } finally { await page.close(); }
}

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("L1 normal visitor reading text and icons at rest: zodiac TH light + dark (390 + 1280 px), compatibility TH dark: AA", async () => {
      const bad = [];
      for (const theme of ["light", "dark"]) await run(browser, base, bad, "zodiac.html", { theme }, [390, 1280]);
      await run(browser, base, bad, "compat.html", { theme: "dark" }, [390]);
      assert(!bad.length, bad.join("\n"));
    });

    await check("L2 ?beta=1 / ?dev=1 result box (top + bottom, .lqux-deep action link) after zodiac / luckycolor / compatibility, TH, both themes: AA", async () => {
      const bad = [];
      for (const query of ["&beta=1", "&dev=1"]) for (const path of ["zodiac.html", "luckycolor.html", "compat.html"]) for (const theme of ["light", "dark"]) {
        await run(browser, base, bad, path, { theme, query }, [390, 1280], { box: path !== "compat.html", deep: path !== "compat.html" });
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("L3 EN / ZH ?beta=1 dark, 390 px: the result box and the reading text after zodiac / luckycolor / compatibility: AA", async () => {
      const bad = [];
      for (const lang of ["en", "zh"]) for (const path of ["zodiac.html", "luckycolor.html", "compat.html"]) {
        await run(browser, base, bad, path, { lang, theme: "dark", query: "&beta=1" }, [390], { box: path !== "compat.html", deep: path !== "compat.html" });
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("L4 classic fortune theme (LENSIQ_FORTUNE_THEME = classic): zodiac / compatibility readings, light + dark, 390 px: AA", async () => {
      const bad = [];
      for (const path of ["zodiac.html", "compat.html"]) for (const theme of ["light", "dark"]) await run(browser, base, bad, path, { theme, classic: true }, [390]);
      assert(!bad.length, bad.join("\n"));
    });
  } finally { await browser.close(); }
}
