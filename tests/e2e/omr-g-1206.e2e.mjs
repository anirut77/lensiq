// tests/e2e/omr-g-1206.e2e.mjs — OMR acceptance sheet (docs/acceptance/omr.md) criterion G, third clause: "no network request
// during a scan", measured with a network hook (the sheet scores G 0 today only because no such test exists). FIXED TEST written
// and locked (evals-locks/omr-g-1206.sha256, ~/LENSIQ-field/evals/omr-g-1206/) BEFORE its first run; never edit to pass.
// OMR stays OFF for customers (nav.js VISIBILITY omr:false): the page is opened directly, as tests/e2e/omr.e2e.mjs does.
// Synthetic sheets only (the page's own printed SVG drawn to a canvas, bubbles filled); no person, no real student data.
// Window: from the moment the exam and its key are ready (page idle) until the scores are exported. Inside it the test scans
// three ways (the photo hook, the real file input, the fake rear camera with auto-capture), corrects a bubble, confirms the
// sheet and exports both CSV files. PASS = in that window
//   (1) the browser (CDP Network.requestWillBeSent) records no http(s) / ws(s) request at all, to any host, the page's own
//       origin included (data: and blob: URLs are local and not counted);
//   (2) no fetch, XMLHttpRequest, sendBeacon, WebSocket or EventSource call is made by any script (hooks installed before the
//       page's own scripts);
//   (3) the scan really happened: 3 sheets graded, the student numbers read.
// The other two G clauses (teacher confirms every flag before final; data leaves only by the teacher's export) are covered by
// omr.e2e.mjs (review / not-final / export); this file adds the network hook only.
import { assert } from "./cdp.mjs";
import { sleep } from "./zones-lib.mjs";


const HELPERS = `
window.confirm = () => true;
window.__printed = null;
window.print = () => { window.__printed = { cls: document.body.className, svg: !!document.querySelector("#printArea svg") }; };
/** draw the page's own printed sheet with filled bubbles, then "photograph" it rotated on a dark table */
window.__sheetPhoto = async (opts) => {
  const O = window.LQOMR, L = O.layout(opts.layout), k = 4;
  const svg = O.sheetSvg(L, { title: "Test", name: "n", cls: "c", date: "d", id: "id", idHint: "h", fill: "f", footer: "LENSIQ" });
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); });
  const sc = document.createElement("canvas"); sc.width = 210 * k; sc.height = 297 * k;
  const g = sc.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, sc.width, sc.height); g.drawImage(img, 0, 0, sc.width, sc.height);
  g.fillStyle = "#1c1c1c";
  const dot = b => { g.beginPath(); g.arc(b.x * k, b.y * k, b.r * 0.92 * k, 0, Math.PI * 2); g.fill(); };
  (opts.answers || []).forEach((a, q) => { for (const c of [].concat(a == null ? [] : a)) dot(L.q[q][c]); });
  String(opts.id || "").split("").forEach((d, i) => { if (L.id[i]) dot(L.id[i][+d]); });
  const pc = opts.canvas || document.createElement("canvas"); pc.width = opts.w || 1000; pc.height = opts.h || 1300;
  const p = pc.getContext("2d"); p.fillStyle = "#3a3a3a"; p.fillRect(0, 0, pc.width, pc.height);
  p.save(); p.translate(pc.width / 2, pc.height / 2); p.rotate((opts.deg || 0) * Math.PI / 180);
  const s = Math.min(pc.width / sc.width, pc.height / sc.height) * 0.88; p.scale(s, s);
  p.drawImage(sc, -sc.width / 2, -sc.height / 2); p.restore();
  return pc;
};
window.__setFiles = (input, files) => { const dt = new DataTransfer(); for (const f of files) dt.items.add(f); input.files = dt.files;
  input.dispatchEvent(new Event("change", { bubbles: true })); };
window.__capture = async id => {
  let blob = null; const o = URL.createObjectURL, c = HTMLAnchorElement.prototype.click;
  URL.createObjectURL = b => { blob = b; return "blob:x"; }; HTMLAnchorElement.prototype.click = function () {};
  try { document.getElementById(id).click(); } finally { URL.createObjectURL = o; HTMLAnchorElement.prototype.click = c; }
  return blob ? new TextDecoder("utf-8", { ignoreBOM: true }).decode(await blob.arrayBuffer()) : null;
};
// fake rear camera: streams window.__camCanvas (the test paints a sheet photo or a blank table into it)
window.__camCanvas = document.createElement("canvas"); window.__camCanvas.width = 1000; window.__camCanvas.height = 1300;
(function () {
  const md = navigator.mediaDevices; if (!md) return;
  const paint = () => { const g = window.__camCanvas.getContext("2d"); g.globalAlpha = 0.01; g.fillStyle = "#808080"; g.fillRect(0, 0, 1, 1); g.globalAlpha = 1; };
  setInterval(paint, 50);
  md.getUserMedia = async () => window.__camCanvas.captureStream(15);
  md.enumerateDevices = async () => [{ kind: "videoinput", deviceId: "fake-rear", groupId: "g", label: "Back camera" }];
})();
`;

const HOOKS = `(() => {
  const calls = window.__netCalls = [];
  const note = (k, u) => calls.push(k + " " + String(u).slice(0, 120));
  const f0 = window.fetch; window.fetch = function (u, o) { note("fetch", u && u.url || u); return f0.apply(this, arguments); };
  const x0 = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u) { note("xhr", u); return x0.apply(this, arguments); };
  if (navigator.sendBeacon) { const b0 = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = (u, d) => { note("beacon", u); return b0(u, d); }; }
  const W0 = window.WebSocket; if (W0) window.WebSocket = function (u, p) { note("ws", u); return new W0(u, p); };
  const E0 = window.EventSource; if (E0) window.EventSource = function (u, o) { note("sse", u); return new E0(u, o); };
})();`;
const ANS = Array.from({ length: 40 }, (_, i) => (i * 3 + 1) % 5);
const KEY = ANS.map(a => "ABCDE"[a]).join("");
const NET = /^(?:https?|wss?):/i;

export default async function (ctx) {
  const browser = await ctx.launch();
  try {
    await ctx.check("omr G: no network request (CDP) and no network call (fetch / XHR / beacon / WebSocket / EventSource) from the first scan to the exported scores", async () => {
      const page = await browser.newPage(null, { initScripts: [HOOKS, HELPERS] });
      try {
        await page.goto(`${ctx.base}/omr.html`);
        await page.evaluate(() => localStorage.clear()); await page.reload();
        await page.waitFor(`!!window.__LQOMRP && !!window.LQOMR`, 8000);
        await page.evaluate((k) => {
          const f = document.getElementById("newExam"); document.getElementById("newWrap").open = true;
          f.elements.title.value = "Net check"; f.elements.n.value = "40"; f.elements.choices.value = "5"; f.elements.idDigits.value = "5"; f.elements.labels.value = "en"; f.requestSubmit();
          const i = document.getElementById("keyText"); i.value = k; document.getElementById("keyApply").click();
        }, KEY);
        await sleep(2500); // the page settles (fonts, lazy files) before the window opens
        const r0 = page.requests.length, c0 = await page.evaluate(() => window.__netCalls.length);
        // 1 the photo hook (the page's processCanvas, as the camera and the file input call it)
        await page.evaluate(async (ans) => {
          const c = await window.__sheetPhoto({ layout: { n: 40, choices: 5, idDigits: 5 }, answers: ans, id: "30412", deg: 5 }); window.__LQOMRP.processCanvas(c);
        }, ANS);
        // 2 the real file input
        await page.evaluate(async (ans) => {
          const c = await window.__sheetPhoto({ layout: { n: 40, choices: 5, idDigits: 5 }, answers: ans, id: "30413", deg: -3 });
          const blob = await new Promise(res => c.toBlob(res, "image/png"));
          window.__setFiles(document.getElementById("photoFile"), [new File([blob], "sheet.png", { type: "image/png" })]);
          for (let i = 0; i < 100 && window.__LQOMRP.state.exams[0].sheets.length < 2; i++) await new Promise(r => setTimeout(r, 50));
        }, ANS);
        // 3 the fake rear camera, auto-capture when steady
        await page.evaluate(async (ans) => {
          await window.__sheetPhoto({ layout: { n: 40, choices: 5, idDigits: 5 }, answers: ans, id: "55555", deg: 2, canvas: window.__camCanvas });
          document.getElementById("camStart").click();
        }, ANS);
        await page.waitFor(`window.__LQOMRP.state.exams[0].sheets.length === 3`, 15000);
        await page.evaluate(() => document.getElementById("camStop").click());
        // correct one bubble with the question buttons, confirm the sheet, export both CSV files
        await page.evaluate(async () => {
          const all = document.getElementById("revAll"); if (all) { all.checked = true; all.dispatchEvent(new Event("change")); }
          const row = document.querySelectorAll("#revGrid .om-q")[0]; const b = row && row.querySelector("button"); if (b) b.click();
          const ok = document.getElementById("revDone"); if (ok && !ok.closest("[hidden]")) ok.click();
          await window.__capture("csvScores"); await window.__capture("csvItems");
        });
        await sleep(1500);
        const got = await page.evaluate(() => ({ n: window.__LQOMRP.state.exams[0].sheets.length, sids: window.__LQOMRP.state.exams[0].sheets.map(s => s.sid), calls: window.__netCalls.slice() }));
        assert(got.n === 3 && got.sids.includes("30412") && got.sids.includes("55555"), "(3) the scans happened: " + JSON.stringify(got.sids));
        const net = page.requests.slice(r0).filter(q => NET.test(q.url));
        assert(net.length === 0, "(1) network requests during the scan: " + net.map(q => q.method + " " + q.url).join(", "));
        const calls = got.calls.slice(c0);
        assert(calls.length === 0, "(2) network calls during the scan: " + calls.join(", "));
        console.log(`    omr G: ${page.requests.length - r0} browser request(s) in the window (all local: ${page.requests.slice(r0).map(q => q.url.split(":")[0]).join(",") || "none"}), 0 network`);
      } finally { await page.close(); }
    });
  } finally { await browser.close(); }
}
