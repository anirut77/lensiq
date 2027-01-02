// tests/e2e/headroom-1208-kit.mjs — S3 headroom (owner inbox 101): each page keeps at least 1 spare request and 5 % spare kilobytes
// under its LOCKED S1 budget (tests/e2e/speed-budget.e2e.mjs BUDGET, read here, never changed), without changing what it shows.
// Team T2 headroom-1208; written and locked (evals-locks/headroom-1208.sha256) BEFORE the pages changed. The change on every page
// is one stylesheet moved inline, verbatim, in place of its <link> (as gate.css on gate.html / parking.html / village.html):
// one request fewer, the same rules in the same cascade position.
//   H1 (per page) one cold load measured as the S1 test does (tools/perf-measure.mjs measureOnce, fast, cut at 60 s):
//      requests <= budget - 1 and kilobytes <= 95 % of the budget.
//   H2 (per page, TH / EN / ZH, 375 px phone and 1280 px desktop, and print media at 1280 px) the page as served and the same
//      page with each inline copy put back as its <link> (the markup before the change; the document is served from disk by
//      the DevTools Fetch domain) render the same: the same visible text (innerText) and, for every element under <body>, the
//      same tag, box (rounded px) and computed style (display, position, visibility, colours, fonts, spacing, borders, grid /
//      flex). The page's own scripts run in both loads; the snapshot waits until the DOM has had no change for 1 s. Both loads
//      use nav.js's ?nowb switch (no background word wrapping: its spans came out differently between two loads of the SAME
//      markup on main 9c85623a, tryon / solutions / privacy). Up to 3 fresh pairs per case as a backstop; a difference caused by
//      the stylesheet move shows in every pair.
//      RE-LOCK groupC (2026-12-11, Fable review of b1d9ec5e): the inline copy was found by its full text, so a copy that had
//      drifted from its file was not put back and H2 compared the page with itself (passed vacuously; only U1 failed). Now the
//      block is found by the stylesheet's first line (its header comment) and replaced up to its </style> whatever it holds,
//      and H2 first checks the markup: the "before" variant names the <link> exactly once and holds no inline copy of the
//      stylesheet (neither its header line nor its full text). A drifted inline copy now fails H2 itself.
import { readFileSync } from "node:fs";
import { assert } from "./cdp.mjs";
import { BUDGET } from "./speed-budget.e2e.mjs";
import { measureOnce } from "../../tools/perf-measure.mjs";

const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ROOT = new URL("../../", import.meta.url);
const read = f => readFileSync(new URL(f, ROOT), "utf8");
const PROPS = ["display", "position", "visibility", "opacity", "color", "background-color", "background-image", "font-family", "font-size",
  "font-weight", "font-style", "line-height", "text-align", "text-transform", "margin", "padding", "border-top", "border-right",
  "border-bottom", "border-left", "border-radius", "box-shadow", "grid-template-columns", "flex-direction", "flex-wrap", "gap",
  "justify-content", "align-items", "overflow", "white-space", "z-index", "width", "max-width"];
const SNAP = `(() => { const P = ${S(PROPS)}, els = [];
  for (const e of document.body.querySelectorAll("*")) { const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    els.push([e.tagName, e.id, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)].concat(P.map(p => cs.getPropertyValue(p))).join("|")); }
  return { text: document.body.innerText, els, h: document.documentElement.scrollHeight }; })()`;

/** the page's markup with every inline copy put back as its <link> (the page before the change). A copy is found by the
 *  stylesheet's first line (its header comment) and replaced up to its </style>, whatever it holds, so a copy that drifted from
 *  the file is put back too and H2 compares it with the real file; unchanged when there is no copy
 *  @param {string} html @param {{ css: string, link: string }[]} inl */
export function linked(html, inl) {
  let out = html;
  for (const { css, link } of inl) {
    const open = "<style>\n" + read(css).split("\n")[0] + "\n";
    for (let at = out.indexOf(open); at >= 0; at = out.indexOf(open)) {
      const end = out.indexOf("</style>", at);
      if (end < 0) break;
      out = out.slice(0, at) + link + out.slice(end + "</style>".length);
    }
  }
  return out;
}

/** markup check of the "before" variant: each <link> exactly once, no inline copy of its stylesheet left (header or full text)
 *  @param {string} before @param {{ css: string, link: string }[]} inl @returns {string[]} problems */
export function markupProblems(before, inl) {
  const bad = [];
  for (const { css, link } of inl) {
    const n = before.split(link).length - 1, txt = read(css);
    if (n !== 1) bad.push(`${css}: the before-variant names ${link} ${n} times (expected 1)`);
    if (before.includes("<style>\n" + txt.split("\n")[0] + "\n") || before.includes(txt)) bad.push(`${css}: an inline copy is left in the before-variant`);
  }
  return bad;
}

// nav.js splits text into word spans after load (idle time): snapshot once the DOM has had no change for 1 s (at most 15 s)
const QUIET = `new Promise(res => { let last = performance.now(); const mo = new MutationObserver(() => { last = performance.now(); });
  mo.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  const t0 = performance.now(), tick = () => { const n = performance.now(); if (n - last >= 1000 || n - t0 > 15000) { mo.disconnect(); res(n - last >= 1000); } else setTimeout(tick, 100); };
  tick(); })`;
async function quiet(p) { await sleep(300); return p.evaluate(QUIET); }

async function load(browser, base, page, lang, width, html) {
  const p = await browser.newPage(null, { isolated: true, initScripts: [`try { localStorage.setItem("lq-lang", ${S(lang)}); } catch (e) {}`] });
  const off = browser.on(m => {
    if (m.sessionId !== p.sessionId || m.method !== "Fetch.requestPaused") return;
    p.send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 200,
      responseHeaders: [{ name: "Content-Type", value: "text/html; charset=utf-8" }], body: Buffer.from(html, "utf8").toString("base64") }).catch(() => {});
  });
  await p.send("Fetch.enable", { patterns: [{ urlPattern: `*/${page}*`, resourceType: "Document", requestStage: "Request" }] });
  await p.send("Emulation.setDeviceMetricsOverride", width < 600 ? { width, height: 800, deviceScaleFactor: 2, mobile: true } : { width, height: 900, deviceScaleFactor: 1, mobile: false });
  await p.goto(`${base}/${page}?lang=${lang}&nosw&nowb`);
  await p.waitFor(`document.readyState === "complete" && !!window.LQI18N && LQI18N.lang === ${S(lang)}`, 30000);
  await p.evaluate("document.fonts.ready.then(() => true)");
  await quiet(p);
  return { p, off };
}

function diff(a, b) {
  if (a.text !== b.text) {
    let i = 0; while (i < a.text.length && a.text[i] === b.text[i]) i++;
    return `text differs at ${i}: ${S(a.text.slice(Math.max(0, i - 40), i + 60))} vs ${S(b.text.slice(Math.max(0, i - 40), i + 60))}`;
  }
  if (a.els.length !== b.els.length) return `element count ${a.els.length} vs ${b.els.length}`;
  for (let i = 0; i < a.els.length; i++) if (a.els[i] !== b.els[i]) {
    const x = a.els[i].split("|"), y = b.els[i].split("|"), k = x.findIndex((v, j) => v !== y[j]);
    const name = ["tag", "id", "x", "y", "w", "h"].concat(PROPS)[k];
    return `element ${i} <${x[0]}${x[1] ? "#" + x[1] : ""}> at ${x.slice(2, 6).join(",")}: ${name} ${S(x[k])} vs ${S(y[k])}`;
  }
  if (a.h !== b.h) return `page height ${a.h} vs ${b.h}`;
  return "";
}

/** @param {{ base: string, launch: Function, check: Function }} ctx @param {{ page: string, inline: { css: string, link: string }[] }[]} PAGES */
export async function run({ base, launch, check }, PAGES) {
  const browser = await launch();
  try {
    for (const { page } of PAGES) {
      const b = BUDGET[page];
      await check(`H1 ${page}: >= 1 spare request and >= 5 % spare KB under the locked S1 budget (${b.kb} KB, ${b.req} requests)`, async () => {
        const r = await measureOnce(browser, base, page, { fast: true, capSec: 60 });
        console.log(`       ${page}: ${r.kb} KB / ${b.kb} (${(100 - 100 * r.kb / b.kb).toFixed(1)} % spare), ${r.requests} / ${b.req} requests`);
        assert(r.requests <= b.req - 1, `${page}: ${r.requests} requests, budget ${b.req}: no spare request`);
        // relock171 (owner PARKED 257 (6) option b, 2 Jan 2027): privacy.html only may use the whole locked budget
        // (the legal draft text stays as written until the lawyer review); every other page keeps 95 %
        const cap = page === "privacy.html" ? b.kb : Math.floor(b.kb * 0.95);
        assert(r.kb <= cap, `${page}: ${r.kb} KB > ${page === "privacy.html" ? "" : "95 % of "}${b.kb} KB`);
      });
    }
    for (const { page, inline } of PAGES) {
      const now = read(page), before = linked(now, inline);
      await check(`H2 ${page}: renders as the markup with its stylesheet <link> (TH / EN / ZH, 375 / 1280 px, print)`, async () => {
        const mp = markupProblems(before, inline);
        assert(!mp.length, `${page}: markup check: ${mp.join("; ")}`);
        const bad = [];
        for (const lang of ["th", "en", "zh"]) for (const width of [375, 1280]) {
          // up to 3 fresh pairs of loads (backstop for load-to-load differences of the same markup; see the header)
          let last = [];
          for (let attempt = 0; attempt < 3; attempt++) {
            const A = await load(browser, base, page, lang, width, now), B = await load(browser, base, page, lang, width, before);
            const got = [];
            try {
              const d = diff(await A.p.evaluate(SNAP), await B.p.evaluate(SNAP));
              if (d) got.push(`${lang} ${width}px: ${d}`);
              if (width > 600) {
                for (const x of [A, B]) await x.p.send("Emulation.setEmulatedMedia", { media: "print" });
                await quiet(A.p); await quiet(B.p);
                const dp = diff(await A.p.evaluate(SNAP), await B.p.evaluate(SNAP));
                if (dp) got.push(`${lang} print: ${dp}`);
              }
            } finally { for (const x of [A, B]) { x.off(); await x.p.close(); } }
            last = got;
            if (!got.length) break;
            console.log(`       ${page} ${lang} ${width}px pair ${attempt + 1} differs (tried again): ${got[0].slice(0, 160)}`);
          }
          bad.push(...last);
        }
        assert(!bad.length, `${page}: ${bad.length} difference(s):\n   ${bad.join("\n   ")}`);
      });
    }
  } finally { await browser.close(); }
}
