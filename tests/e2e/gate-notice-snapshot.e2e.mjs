// tests/e2e/gate-notice-snapshot.e2e.mjs — S1 headroom for gate-notice.html (slot S4, branch headroom-gate-1208). Written and locked
// (evals-locks/headroom-gate-1208-relock5.sha256) AFTER its first green run on the page (the page itself was unchanged since relock4; relock2-4 had been locked before the page change, relock5 was not). relock6 (2026-12-11) only corrects this header: no code line changed. relock5 replaces the stored baseline of relock2-4 (hashes recorded
// on one Mac: fonts / text metrics differ on the Linux CI runner, so they were not portable) by a RUNTIME A/B in the same browser, as
// tests/e2e/headroom-1208-kit.mjs does (team T2): the page as served (its inline <style> of the gate.css rules it uses) and the same page
// with that inline style put back as its original <link rel="stylesheet" href="gate.css?v=4"> (the markup before the change; the document is
// served from the DevTools Fetch domain) must render the same:
//   per case (390 px phone, 1024 px desktop, poster printing, notice printing; print media for the two print cases, with the classes
//   gate-notice.js sets) the same visible text (innerText) and, for every element under <body>, the same tag, id, box (rounded px) and
//   computed style (display, position, visibility, opacity, colours, fonts, spacing, borders, radius, shadow, grid / flex, overflow, size).
//   Both loads use nav.js's ?nowb switch (no background word wrapping: its spans differ between two loads of the same markup) and wait until
//   the DOM has had no change for 1 s. Up to 3 fresh pairs per case as a backstop; a difference caused by the stylesheet change shows in
//   every pair.
//   negative control: the same A/B against a variant with one changed value (`.gn-small` colour) must be reported as different.
const S = JSON.stringify;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PROPS = ["display", "position", "visibility", "opacity", "color", "background-color", "background-image", "font-family", "font-size",
  "font-weight", "font-style", "line-height", "text-align", "text-transform", "margin", "padding", "border-top", "border-right",
  "border-bottom", "border-left", "border-radius", "box-shadow", "grid-template-columns", "flex-direction", "flex-wrap", "gap",
  "justify-content", "align-items", "overflow", "white-space", "z-index", "width", "max-width"];
const SNAP = `(() => { const P = ${S(PROPS)}, els = [];
  for (const e of document.body.querySelectorAll("*")) { const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    els.push([e.tagName, e.id, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)].concat(P.map(p => cs.getPropertyValue(p))).join("|")); }
  return { text: document.body.innerText, els, h: document.documentElement.scrollHeight }; })()`;
const QUIET = `new Promise(res => { let last = performance.now(); const mo = new MutationObserver(() => { last = performance.now(); });
  mo.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  const t0 = performance.now(), tick = () => { const n = performance.now(); if (n - last >= 1000 || n - t0 > 15000) { mo.disconnect(); res(n - last >= 1000); } else setTimeout(tick, 100); };
  tick(); })`;
const LINK = '<link rel="stylesheet" href="gate.css?v=4">';
const CASES = [["phone 390", 390, false, ""], ["desktop 1024", 1024, false, ""], ["print poster", 1024, true, "gnPoster"], ["print notice", 1024, true, "gnNotice"]];

/** the page's markup with the inline style put back as the gate.css link; `extra` is appended after it (negative control) */
export function original(html, extra = "") {
  const m = /<style>\n[\s\S]*?<\/style>\n/.exec(html.slice(0, html.indexOf("</head>")));
  if (!m) throw new Error("no inline <style> in the head of gate-notice.html");
  return html.replace(m[0], LINK + "\n" + extra);
}

async function snap(browser, base, width, print, cls, html) {
  const p = await browser.newPage(null, { isolated: true });
  const off = browser.on(m => {
    if (m.sessionId !== p.sessionId || m.method !== "Fetch.requestPaused") return;
    p.send("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: 200,
      responseHeaders: [{ name: "Content-Type", value: "text/html; charset=utf-8" }], body: Buffer.from(html, "utf8").toString("base64") }).catch(() => {});
  });
  try {
    await p.send("Network.setCacheDisabled", { cacheDisabled: true });
    await p.send("Fetch.enable", { patterns: [{ urlPattern: "*/gate-notice.html*", resourceType: "Document", requestStage: "Request" }] });
    await p.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await p.send("Emulation.setEmulatedMedia", { media: print ? "print" : "screen" });
    await p.goto(`${base}/gate-notice.html?nowb`);
    await p.waitFor(`document.readyState === "complete"`, 30000);
    await p.evaluate("document.fonts.ready.then(() => true)");
    if (cls) await p.evaluate(`(() => { document.getElementById(${S(cls)}).classList.add("gk-print-on"); document.body.classList.add("gk-printing"); })()`);
    await sleep(300);
    await p.evaluate(QUIET);
    return await p.evaluate(SNAP);
  } finally { off(); await p.send("Fetch.disable").catch(() => {}); await p.close(); }
}
const diff = (a, b) => {
  if (a.text !== b.text) return "text differs";
  if (a.els.length !== b.els.length) return `element count ${a.els.length} -> ${b.els.length}`;
  const d = []; for (let i = 0; i < a.els.length; i++) if (a.els[i] !== b.els[i]) d.push(`#${i} ${a.els[i].slice(0, 90)} -> ${b.els[i].slice(0, 90)}`);
  return d.length ? d.length + " elements differ, first: " + d.slice(0, 2).join(" ;; ") : (a.h !== b.h ? `page height ${a.h} -> ${b.h}` : "");
};

export default async function ({ base, launch, check }) {
  const browser = await launch();
  try {
    const html = await (await fetch(`${base}/gate-notice.html`)).text();
    const old = original(html);
    for (const [name, w, print, cls] of CASES) {
      await check(`gate-notice.html ${name}: inline gate.css rules render the same as the linked gate.css (text, box, computed style of every element)`, async () => {
        let last = "";
        for (let pair = 0; pair < 3; pair++) {
          last = diff(await snap(browser, base, w, print, cls, html), await snap(browser, base, w, print, cls, old));
          if (!last) return;
        }
        throw new Error(last);
      });
    }
    await check("negative control: one changed value (.gn-small colour) in the linked variant is reported as a difference", async () => {
      const bad = original(html, "<style>.gn-poster .gn-small{color:#f00}</style>\n");
      const a = await snap(browser, base, 1024, false, "", html), b = await snap(browser, base, 1024, false, "", bad);
      if (!diff(a, b)) throw new Error("a changed colour was not detected");
    });
    await check("the original markup used for the A/B has the gate.css link and no inline style (the A/B compares what it says)", async () => {
      if (!old.includes(LINK) || /<style>/.test(old.slice(0, old.indexOf("</head>")))) throw new Error("variant markup wrong");
    });
  } finally { await browser.close(); }
}
