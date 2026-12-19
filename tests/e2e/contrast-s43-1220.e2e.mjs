// tests/e2e/contrast-s43-1220.e2e.mjs — FIXED TEST SET, slot S43, owner inbox entry 185 (2026-12-19, priority bug: button text that
// is readable only on hover). NEW e2e file ordered by the owner (entry 185 item 3). Written and locked
// (~/LENSIQ-field/evals/contrast-s43-1220/, evals-locks/contrast-s43-1220.sha256) BEFORE the fix. Headless Chrome, no network
// beyond the local test server, fixed viewports, fonts loaded and finite animations ended before every measurement.
// Every VISIBLE, enabled button and button-like link (button, [role=button], input buttons, summary, and an <a> that has a
// background or border with padding, or a btn / button / cta / chip / pill / tab class) is measured in its RESTING state (no
// hover, no focus): each text piece's colour (alpha and element opacity composited) against the background under it (the
// element and its ancestors, background colours and every gradient stop composited; an image background with no colour under
// it counts as a failure, "unknown"). WCAG 2.1 AA: >= 4.5:1, or >= 3:1 for large text (>= 24 px, or >= 18.66 px and bold).
//   K1 main pages at rest (TH): index, fortune, cat-fortune, compat, petread, zodiac, palm, tarot, pricing, solutions; OS light
//      AND dark theme (prefers-color-scheme), 390 px phone AND 1280 px desktop: no button under AA; at least one button measured
//   K2 EN and ZH: index and compat, light and dark, 390 px: same rule
//   K3 the in-app browser notice (lensiq-camguard.js, S40) under a LINE user agent on palm.html, TH / EN / ZH, light and dark,
//      390 and 1280 px: the notice is shown with its copy-link and LINE buttons, and no button on the page is under AA;
//      one Facebook in-app user agent run (light, 390 px) the same
//   K4 the beta feedback box (?beta=1, lensiq-beta.js, S38) after a zodiac reading (TH light + dark, EN / ZH dark) and after a
//      compatibility reading (TH dark): the box is shown and no button on the page (box, reading chips, notices) is under AA
// On main ca9edb63 K1, K2 and K4 fail in the dark OS theme (button.lq-more "read more" chips: #c9bcff on the light reading
// paper, about 1.6:1); K3 passes (guard: the notice keeps its own colours).
import { assert } from "./cdp.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const LINE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/13.6.1";
const FB_UA = "Mozilla/5.0 (Linux; Android 13; SM-A505F) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 " +
  "[FB_IAB/FB4A;FBAV/440.0.0.0;]";
const MAIN = ["index.html", "fortune.html", "cat-fortune.html", "compat.html", "petread.html", "zodiac.html", "palm.html", "tarot.html",
  "pricing.html", "solutions.html"];

// the resting-state probe (runs in the page; returns { n, bad: [...] })
const PROBE = `(() => {
  const SEL = 'button, [role="button"], input[type="button"], input[type="submit"], input[type="reset"], a, summary';
  const BTN = /(^|[\\s_-])(btn|button|cta|chip|pill|tab)([\\s_-]|$)/i;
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
  const canvas = () => /dark/.test(getComputedStyle(document.documentElement).colorScheme) && !/light/.test(getComputedStyle(document.documentElement).colorScheme)
    ? [18, 18, 18, 1] : [255, 255, 255, 1];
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
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x);
      if (cs.display === "none" || cs.visibility !== "visible" || +cs.opacity < 0.05) return false; }
    if (e.closest('[hidden], [aria-hidden="true"], [inert]')) return false;
    const cs = getComputedStyle(e); return !(cs.clip === "rect(0px, 0px, 0px, 0px)" || cs.clipPath === "inset(50%)");
  }
  function buttonLike(e) {
    if (e.tagName !== "A" || e.getAttribute("role") === "button") return true;
    const cs = getComputedStyle(e), bg = parse(cs.backgroundColor), padded = parseFloat(cs.paddingLeft) >= 6 && parseFloat(cs.paddingTop) >= 3;
    const hasBg = (bg && bg[3] > 0.05) || cs.backgroundImage !== "none";
    const hasBorder = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none" && parseFloat(cs.borderLeftWidth) > 0;
    return ((hasBg || hasBorder) && padded) || BTN.test(typeof e.className === "string" ? e.className : "");
  }
  const bad = []; let n = 0;
  for (const e of new Set(document.querySelectorAll(SEL))) {
    if (e.disabled || e.getAttribute("aria-disabled") === "true" || !shown(e) || !buttonLike(e)) continue;
    const pieces = [];
    if (e.tagName === "INPUT") { if ((e.value || "").trim()) pieces.push(e); }
    else { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      for (let t; (t = w.nextNode());) { const p = t.parentElement; if (t.nodeValue.trim() && p && !pieces.includes(p) && shown(p)) pieces.push(p); } }
    if (!pieces.length) continue;
    n++;
    let worst = null;
    for (const p of pieces) {
      const cs = getComputedStyle(p), fill = parse(cs.webkitTextFillColor), fg = fill && fill[3] > 0 ? fill : parse(cs.color);
      if (!fg) continue;
      let op = 1; for (let x = p; x && x.nodeType === 1; x = x.parentElement) op *= +getComputedStyle(x).opacity;
      const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10) || 400, need = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5;
      const { res, unknown } = backs(p);
      for (const bg of res) {
        let f = over(fg, bg); if (op < 1) f = over([f[0], f[1], f[2], op], bg);
        const r = ratio(f, bg);
        if (!worst || r / need < worst.r / worst.need) worst = { r, need, fg: hex(f), bg: hex(bg), unknown };
      }
    }
    if (worst && (worst.r < worst.need || worst.unknown))
      bad.push(where(e) + ' "' + (e.innerText || e.value || "").trim().replace(/\\s+/g, " ").slice(0, 30) + '" ' + worst.fg + " on " + worst.bg + " " +
        worst.r.toFixed(2) + ":1 (needs " + worst.need + ")" + (worst.unknown ? " unknown: " + worst.unknown : ""));
  }
  return { n, bad };
})()`;
const SETTLE = `(async () => { try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 3000))]); } catch (e) {}
  await new Promise(r => setTimeout(r, 500));
  const an = document.getAnimations().filter(a => { const t = a.effect && a.effect.getComputedTiming(); return t && isFinite(t.endTime) && t.endTime < 6000; });
  await Promise.race([Promise.all(an.map(a => a.finished.catch(() => 0))), new Promise(r => setTimeout(r, 2500))]); return true; })()`;

async function open(browser, base, path, { lang = "th", theme = "light", ua = "", width = 390, query = "" } = {}) {
  const page = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`] });
  if (ua) await page.send("Emulation.setUserAgentOverride", { userAgent: ua });
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }, { name: "prefers-reduced-motion", value: "no-preference" }] });
  await size(page, width);
  await page.goto(`${base}/${path}?nosw${query}`);
  await page.waitFor(`document.readyState === "complete" && document.documentElement.lang === ${S(HTML_LANG[lang])}`, 15000);
  return page;
}
const size = (page, width) => page.send("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 844 : 900, deviceScaleFactor: 1, mobile: width < 600 });
/** measure at each width (resized in place) and collect failures into bad[] */
async function measure(page, label, widths, bad) {
  for (const w of widths) {
    await size(page, w);
    await sleep(250);
    await page.evaluate(SETTLE);
    const r = await page.evaluate(PROBE);
    if (r.n < 1) bad.push(`[${label} ${w}px] no button measured`);
    for (const b of r.bad) bad.push(`[${label} ${w}px] ${b}`);
  }
}
const readZodiac = `(async () => { document.querySelector('input[name="zdAnimal"][value="6"]').click(); document.getElementById("zdForm").requestSubmit();
  for (let k = 0; k < 150 && !document.querySelector(".lq-beta"); k++) await new Promise(r => setTimeout(r, 100)); return !!document.querySelector(".lq-beta"); })()`;
const readCompat = `(async () => { const c = document.getElementById("cpConsent"); if (!c.checked) c.click();
  const set = (fs, q, v) => { const e = document.querySelector('[data-cp-person="' + fs + '"] ' + q); e.value = v;
    e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
  const r = document.getElementById("cpRel"); r.value = "couple"; r.dispatchEvent(new Event("change"));
  const P = [[14, 2, 1990], [3, 8, 1992]], N = ["Ann", "Ben"];
  P.forEach((p, i) => { set(i, "select[name=d]", String(p[0])); set(i, "select[name=m]", String(p[1])); set(i, "input[name=y]", String(p[2]));
    set(i, "input[name=nick]", N[i]); });
  document.getElementById("cpGo").click();
  for (let k = 0; k < 150 && !document.querySelector(".lq-beta"); k++) await new Promise(r => setTimeout(r, 100)); return !!document.querySelector(".lq-beta"); })()`;
const NOTICE = `(() => { const d = document.querySelector(".lq-camguard"); if (!d || !d.getClientRects().length) return { shown: false, buttons: 0 };
  return { shown: true, kind: d.dataset.kind, buttons: [...d.querySelectorAll("button")].filter(b => b.getClientRects().length && b.textContent.trim().length > 1).length }; })()`;

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    await check("K1 main pages at rest (TH): every visible button / button-like link >= 4.5:1 (3:1 large), light + dark, 390 + 1280 px", async () => {
      const bad = [];
      for (const path of MAIN) for (const theme of ["light", "dark"]) {
        const page = await open(browser, base, path, { theme });
        try { await measure(page, `${path} th ${theme}`, [390, 1280], bad); } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("K2 EN / ZH: index and compat, light + dark, 390 px: no button under AA at rest", async () => {
      const bad = [];
      for (const lang of ["en", "zh"]) for (const path of ["index.html", "compat.html"]) for (const theme of ["light", "dark"]) {
        const page = await open(browser, base, path, { lang, theme });
        try { await measure(page, `${path} ${lang} ${theme}`, [390], bad); } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("K3 in-app browser notice (LINE / Facebook user agent, palm.html): shown with its buttons, no button under AA, TH / EN / ZH, both themes", async () => {
      const bad = [];
      const runs = [];
      for (const lang of ["th", "en", "zh"]) for (const theme of ["light", "dark"]) runs.push({ lang, theme, ua: LINE_UA, line: true, widths: [390, 1280] });
      runs.push({ lang: "th", theme: "light", ua: FB_UA, line: false, widths: [390] });
      for (const r of runs) {
        const page = await open(browser, base, "palm.html", r);
        const label = `palm.html ${r.lang} ${r.theme} ${r.line ? "LINE" : "FB"}`;
        try {
          await page.waitFor(`!!document.querySelector(".lq-camguard")`, 10000).catch(() => {});
          const nt = await page.evaluate(NOTICE);
          if (!nt.shown || nt.kind !== "inapp" || nt.buttons < (r.line ? 2 : 1)) bad.push(`[${label}] notice not shown with its buttons: ${S(nt)}`);
          await measure(page, label, r.widths, bad);
        } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("K4 beta feedback box (?beta=1) after a zodiac / compatibility reading: shown, no button under AA (light + dark)", async () => {
      const bad = [];
      const runs = [["zodiac.html", "th", "light"], ["zodiac.html", "th", "dark"], ["zodiac.html", "en", "dark"], ["zodiac.html", "zh", "dark"],
        ["compat.html", "th", "dark"]];
      for (const [path, lang, theme] of runs) {
        const page = await open(browser, base, path, { lang, theme, query: "&beta=1" });
        const label = `${path} ${lang} ${theme} beta`;
        try {
          await sleep(400);
          const ok = await page.evaluate(path === "zodiac.html" ? readZodiac : readCompat);
          if (!ok) { bad.push(`[${label}] no feedback box after the reading`); continue; }
          await sleep(400);
          await measure(page, label, [390], bad);
        } finally { await page.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });
  } finally {
    await browser.close();
  }
}
