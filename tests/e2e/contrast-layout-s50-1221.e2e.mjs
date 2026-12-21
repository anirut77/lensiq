// tests/e2e/contrast-layout-s50-1221.e2e.mjs — FIXED TEST SET, slot S50 (track C), owner inbox entry 195 (2026-12-21): beta
// polish. The deep reading pages opened with the tester link ?beta=1 (the 17 readings of the deep library: tarot, horoscope,
// zodiac, palm, faceread, astro, compat (couple), compatn (compat, family), iching, petread, taksa, lek7, dream, luckycolor,
// lifegraph, planner, numbers), headless Chrome, phone width 390 px. NEW e2e file; no existing test changed. Written and locked
// (~/LENSIQ-field/evals/contrast-layout-s50-1221/, evals-locks/contrast-layout-s50-1221.sha256) BEFORE the fix. Synthetic input
// only (the reading flows of crisis-escape-guard-kit.mjs, imported unchanged; fake camera + scripted detector, no photo of a person).
// Contrast is measured AT REST with the probe of contrast-s43d-1220 / s43e2-1220 (WCAG 2.1 AA 4.5:1, 3:1 for large text, by the
// real computed size and weight); a disabled control is exempt (as contrast-s43d-1220 M3). Before measuring, the ritual veil is
// skipped, every deep area (<details>) is opened and the folded result preview is opened with its own button.
//   B1 numbers reading, the merit box after it (.lq-merit, shown on the page): every text AA (TH / EN / ZH, light + dark)
//   B2 astro reading, the zodiac wheel (svg.as-wheel): every sign glyph and the Sun / Moon marks AA against the shape really
//      under them (the disc a mark sits on, else the wheel ring), TH / EN / ZH, light + dark. The ASC mark (white on #0891b2,
//      3.68:1) is NOT asserted here: it needs a colour outside owner entry 187's set (parked for the owner). The wheel's
//      element colours elsewhere on the page (element bars, sign buttons) keep #e8590c / #8d6e3f / #1c7ed6 / #5f3dc4.
//   B3 guard, every one of the 17 readings with ?beta=1 (TH light + dark; tarot / horoscope / zodiac / palm / faceread also EN
//      and ZH light, the five systems with EN / ZH deep rows): the deep block (section.lq-deep) is drawn with at least one item
//      and the tester box (section.lq-beta) is shown; both are AA throughout; the page has no horizontal overflow, no text
//      outside the screen width, no text clipped by an overflow-hidden box, and no empty heading
// On main 2a533c7c: B1 fails (dark: the merit card turns #1b2140 while its heading keeps the page text #1e1844, 1.05:1), B2 fails
// (fire glyphs and the Sun mark #e8590c 3.58:1, air glyphs #1c7ed6 4.20:1 on white); B3 passes (guard).
// RE-LOCK relock1 (2026-12-21, slot S50, owner inbox entry 195; ~/LENSIQ-field/evals/contrast-layout-s50-1221/relock1/):
//   FORMAT ONLY, before the fix and before any push: two code lines of 213 and 231 characters (format-check limit 200) are split
//   over two lines each (the layout probe's scroller helper and the fill helper); same code, no check, page, threshold or count
//   changed.
import { assert } from "./cdp.mjs";
import { FLOWS, sleep } from "./crisis-escape-guard-kit.mjs";

const S = JSON.stringify;
const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
const DET = `(() => { window.__LQ_FAKE_CAMS = { n: 1, mode: "ok" }; window.__dets = []; window.__LQ_FAKE_DET = () => window.__dets.map(d => Object.assign({}, d)); })();`;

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
// relock1: the next line split over two lines (format-check: max 200 characters per line); same code
const fill = (sel, v) => `(() => { const e = document.querySelector(${S(sel)}); e.value = ${S(v)};
  e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`;
const EXTRA = {
  luckycolor: { url: "luckycolor.html", read: async p => {
    await p.evaluate(`document.querySelector('.lc-goal[data-goal="money"]').click()`); await p.evaluate(fill("#daySel", "5"));
    await p.waitFor(`document.querySelectorAll("#recBox .lc-rec-row").length >= 2`, 8000); } },
  planner: { url: "planner.html", prep: async p => { await p.waitFor(`!!window.__pl`, 8000); }, read: async p => {
    await p.evaluate(`(() => { document.querySelector('input[name=plGroup][value="family"]').closest("label").click();
      document.querySelector('input[name=plEvent][value="wedding"]').closest("label").click(); document.getElementById("plGo").click(); return true; })()`);
    await p.waitFor(`document.querySelectorAll(".pl-day").length > 0 && !document.getElementById("plResult").hidden`, 8000); } },
  compatn: { url: "compat.html", prep: FLOWS.compat.prep, read: async p => { await p.evaluate(fill("#cpRel", "family")); await FLOWS.compat.read(p); } },
};
const flow = k => EXTRA[k] || FLOWS[k];
const ALL = ["tarot", "horoscope", "zodiac", "palm", "faceread", "astro", "compat", "compatn", "iching", "petread", "taksa", "lek7", "dream",
  "luckycolor", "lifegraph", "planner", "numbers"];
const MULTI = ["tarot", "horoscope", "zodiac", "palm", "faceread"];

/** open a reading page with ?beta=1, run its reading, skip the ritual veil, open the deep areas and the folded result */
async function reading(browser, base, fakeCams, k, lang, theme) {
  const F = flow(k);
  const p = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`].concat(F.cam ? [fakeCams, DET] : []) });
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
async function openAll(p) {
  await p.evaluate(`(() => { for (const d of document.querySelectorAll("details.lq-deep-area")) d.open = true; return true; })()`);
  await sleep(2500);
  await p.evaluate(`(() => { for (const b of document.querySelectorAll(".lqux-fold")) if (b.getAttribute("aria-expanded") === "false") b.click(); return true; })()`);
  await sleep(600);
  await p.evaluate(SETTLE);
}
async function probe(p, area) { await p.evaluate(`window.__lqArea = ${S(area)}`); return p.evaluate(PROBE); }

// svg.as-wheel: each <text> against the topmost circle drawn before it that contains its anchor point
const WHEEL = `(() => {
  const svg = document.querySelector("svg.as-wheel"); if (!svg) return { n: 0, bad: ["no wheel"], marks: 0 };
  const hex = s => { const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(s || "").trim()); if (!m) return null; let h = m[1]; if (h.length === 3) h = h.replace(/./g, c => c + c);
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const named = { "#fff": "#ffffff", white: "#ffffff" };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const vb = svg.viewBox.baseVal, scale = vb && vb.width ? svg.getBoundingClientRect().width / vb.width : 1;
  const kids = [...svg.children], out = { n: 0, bad: [], marks: 0 };
  kids.forEach((t, i) => {
    if (t.tagName.toLowerCase() !== "text") return;
    const word = t.textContent.trim(); if (word === "ASC") return; // parked for the owner (see the header)
    const x = +t.getAttribute("x"), y = +t.getAttribute("y"); let bg = null;
    for (let j = i - 1; j >= 0 && !bg; j--) { const c = kids[j]; if (c.tagName.toLowerCase() !== "circle") continue;
      const cx = +c.getAttribute("cx"), cy = +c.getAttribute("cy"), r = +c.getAttribute("r");
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) { bg = c.getAttribute("fill"); if (j === i - 1) out.marks++; } }
    const fg = hex(named[t.getAttribute("fill")] || t.getAttribute("fill")), b = hex(named[bg] || bg);
    if (!fg || !b) { out.bad.push('"' + word + '" unreadable colours ' + t.getAttribute("fill") + " on " + bg); return; }
    out.n++;
    const px = parseFloat(getComputedStyle(t).fontSize) * scale, w = parseInt(t.getAttribute("font-weight") || getComputedStyle(t).fontWeight, 10) || 400;
    const need = px >= 24 || (px >= 18.66 && w >= 700) ? 3 : 4.5, r = ratio(fg, b);
    if (r < need) out.bad.push('"' + word + '" ' + t.getAttribute("fill") + " on " + bg + " " + r.toFixed(2) + ":1 (needs " + need + ", " + px.toFixed(1) + " px)");
  });
  return out; })()`;
// the element colours used outside the wheel text (element bars, sign buttons) stay as they are
const ASTRO_KEEP = `(() => { const n = v => String(v || "").trim().toLowerCase(), allowed = ["#e8590c", "#8d6e3f", "#1c7ed6", "#5f3dc4"];
  const used = [...document.querySelectorAll("#asSignGrid .as-sign, .as-big")].map(e => n(e.style.getPropertyValue("--c"))).filter(Boolean);
  const bad = used.filter(c => !allowed.includes(c)); return !used.length ? "no element colours found" : bad.length ? "changed: " + [...new Set(bad)].join(",") : ""; })()`;

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  try {
    await check("B1 numbers ?beta=1: the merit box after the reading is AA (TH / EN / ZH, light + dark, 390 px)", async () => {
      const bad = [];
      for (const lang of ["th", "en", "zh"]) for (const theme of ["light", "dark"]) {
        const label = `numbers ${lang} ${theme}`, p = await reading(browser, base, fakeCams, "numbers", lang, theme);
        try {
          try { await p.waitFor(`!!document.querySelector(".lq-merit .lq-merit-card")`, 10000); } catch { bad.push(`[${label}] no merit card shown`); continue; }
          await openAll(p);
          const r = await probe(p, ".lq-merit");
          if (r.n < 5) bad.push(`[${label}] only ${r.n} text element(s) measured in the merit box`);
          for (const b of r.bad) bad.push(`[${label}] ${b}`);
        } finally { await p.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("B2 astro ?beta=1: zodiac wheel sign glyphs and Sun / Moon marks AA on the shape under them; element colours elsewhere unchanged", async () => {
      const bad = [];
      for (const lang of ["th", "en", "zh"]) for (const theme of ["light", "dark"]) {
        const label = `astro ${lang} ${theme}`, p = await reading(browser, base, fakeCams, "astro", lang, theme);
        try {
          await openAll(p);
          const r = await p.evaluate(WHEEL);
          if (r.n < 14) bad.push(`[${label}] only ${r.n} wheel text(s) measured`);
          if (r.marks < 2) bad.push(`[${label}] only ${r.marks} mark(s) on a disc measured`);
          for (const b of r.bad) bad.push(`[${label}] ${b}`);
          const k = await p.evaluate(ASTRO_KEEP); if (k) bad.push(`[${label}] element colours ${k}`);
        } finally { await p.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });

    await check("B3 guard: the 17 deep readings with ?beta=1 show the deep block and the tester box, AA, with no overflow, clipped text or empty heading", async () => {
      const bad = [], runs = [];
      for (const k of ALL) { runs.push([k, "th", "light"], [k, "th", "dark"]); if (MULTI.includes(k)) runs.push([k, "en", "light"], [k, "zh", "light"]); }
      for (const [k, lang, theme] of runs) {
        const label = `${k} ${lang} ${theme}`;
        let p = null;
        try {
          p = await reading(browser, base, fakeCams, k, lang, theme);
          try { await p.waitFor(`!!document.querySelector("section.lq-deep .lq-deep-item")`, 10000); } catch { bad.push(`[${label}] no deep block item`); }
          try { await p.waitFor(`!!document.querySelector("section.lq-beta")`, 8000); } catch { bad.push(`[${label}] no tester box`); }
          await openAll(p);
          for (const area of ["section.lq-deep", "section.lq-beta"]) {
            const r = await probe(p, area);
            if (r.n < 3) bad.push(`[${label}] only ${r.n} text element(s) measured in ${area}`);
            for (const b of r.bad) bad.push(`[${label}] ${b}`);
          }
          const L = await p.evaluate(LAYOUT);
          if (L.overflow > 1) bad.push(`[${label}] horizontal overflow ${L.overflow} px`);
          for (const [what, list] of [["off screen", L.off], ["clipped (x)", L.clipX], ["clipped (y)", L.clipY], ["empty heading", L.emptyH]])
            for (const e of list.slice(0, 5)) bad.push(`[${label}] ${what}: ${e}`);
        } catch (e) { bad.push(`[${label}] ${String(e && e.message || e).slice(0, 200)}`); } finally { if (p) await p.close(); }
      }
      assert(!bad.length, bad.join("\n"));
    });
  } finally { await browser.close(); }
}
