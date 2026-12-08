// tests/e2e/omr-xb-1208.e2e.mjs — option (b) PROTOTYPE of owner order inbox 99 slot S2: the X-sheet with a printed
// "no answer" box (ไม่ตอบ) at the end of every row. Locked (evals-locks/omr-xb-1208.sha256) with the synthetic set BEFORE
// the reader / sheet support. In the real omr.html (the X-sheet stays OFF for customers; this is the teacher page):
//   1 the new-exam form offers the box for an X-sheet ("noAns" checkbox); a 20-question X-sheet with it prints 20 dashed
//     no-answer boxes, the column head 'ไม่ตอบ' and a legend entry; EN 'No answer' / ZH '不作答' on the printed sheet
//   2 a synthetic photo of the page's own sheet (pen X): rows 4 and 9 with only the no-answer box marked are read as an
//     explicit blank (no answer, NOT flagged); row 6 with an answer AND the no-answer box -> flagged (reason "both");
//      row 12 with nothing at all -> flagged (blank); every other row read right and unflagged
//   3 summary 'ตรวจแล้ว 20 ข้อ · ให้ครูดู 2 ข้อ'; nothing leaves the device; no console error
import { assert, privacyScan } from "./cdp.mjs";
import { noErrors } from "./zones-lib.mjs";

const HELPERS = `
window.confirm = () => true;
window.__netCalls = [];
(() => { const f = window.fetch; window.fetch = function (u) { window.__netCalls.push("fetch " + u); return f.apply(this, arguments); };
  const o = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u) { window.__netCalls.push("xhr " + u); return o.apply(this, arguments); };
  if (navigator.sendBeacon) { const b = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = (u, d) => { window.__netCalls.push("beacon " + u); return b(u, d); }; }
  const W = window.WebSocket; window.WebSocket = function (u) { window.__netCalls.push("ws " + u); return new W(u); }; })();
/** the page's own X-sheet, pen X in the given boxes (a number or a list per row), photographed slightly rotated */
window.__xPhoto = async (answers) => {
  const O = window.LQOMR, L = window.__LQOMRP.layout(), k = 4;
  const svg = O.sheetSvg(L, { title: "X", name: "n", cls: "c", date: "d", id: "id", codeL: "code", fill: "f",
    ex: { x: "a", tick: "a", circle: "a", cancel: "c" }, cancel: true, footer: "LENSIQ" });
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); });
  const sc = document.createElement("canvas"); sc.width = 210 * k; sc.height = 297 * k;
  const g = sc.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, sc.width, sc.height); g.drawImage(img, 0, 0, sc.width, sc.height);
  g.strokeStyle = "#151530"; g.lineWidth = 0.55 * k; g.lineCap = "round";
  const x = b => { const d = b.s * 0.75 * k; g.beginPath(); g.moveTo(b.x * k - d, b.y * k - d); g.lineTo(b.x * k + d, b.y * k + d);
    g.moveTo(b.x * k + d, b.y * k - d); g.lineTo(b.x * k - d, b.y * k + d); g.stroke(); };
  answers.forEach((a, q) => { for (const c of [].concat(a == null ? [] : a)) x(c === "na" ? L.na[q] : L.q[q][c]); });
  const pc = document.createElement("canvas"); pc.width = 1200; pc.height = 1600;
  const p = pc.getContext("2d"); p.fillStyle = "#3a3a3a"; p.fillRect(0, 0, pc.width, pc.height);
  p.save(); p.translate(600, 800); p.rotate(3 * Math.PI / 180); const s = Math.min(1200 / sc.width, 1600 / sc.height) * 0.9; p.scale(s, s);
  p.drawImage(sc, -sc.width / 2, -sc.height / 2); p.restore();
  return pc;
};
window.__rev = () => ({
  sum: document.getElementById("revSum") ? document.getElementById("revSum").textContent.replace(/\\s+/g, " ").trim() : null,
  role: document.getElementById("revSum") && document.getElementById("revSum").getAttribute("role"),
  rows: [...document.querySelectorAll("#revGrid .om-q")].map(r => ({ q: r.dataset.q, flag: r.classList.contains("om-flag"), role: r.getAttribute("role"),
    label: r.getAttribute("aria-label") || "", ok: r.querySelector("button.om-ok") ? r.querySelector("button.om-ok").getAttribute("aria-label") : null,
    pressed: [...r.querySelectorAll("button.om-ch")].map(b => b.getAttribute("aria-pressed")) })),
  focus: document.activeElement ? (document.activeElement.closest(".om-q") || {}).dataset?.q + ":" +
    (document.activeElement.classList.contains("om-ok") ? "om-ok" : document.activeElement.className) : null,
});
`;

export default async function (ctx) {
  const browser = await ctx.launch();
  try {
    const page = await browser.newPage(null, { initScripts: [HELPERS] });
    await page.goto(`${ctx.base}/omr.html`);
    await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitFor(`!!window.__LQOMRP && !!window.LQOMR`, 5000);
    const r0 = page.requests.length;

    await ctx.check("omr (b): X-sheet with a no-answer box per row; printed boxes, head and legend in TH / EN / ZH", async () => {
      await page.evaluate(() => { const f = document.getElementById("newExam"); document.getElementById("newWrap").open = true;
        const k = f.elements.kind; k.value = "box"; k.dispatchEvent(new Event("change", { bubbles: true })); });
      await page.waitFor(`!!window.LQOMRX && window.LQOMR.boxReady()`, 8000);
      await page.evaluate(() => { const f = document.getElementById("newExam"); f.elements.title.value = "X no-answer"; f.elements.n.value = "20";
        f.elements.choices.value = "4"; f.elements.idDigits.value = "0"; f.elements.noAns.checked = true; f.requestSubmit(); });
      await page.waitFor(`window.__LQOMRP.state.exams.some(e => e.kind === "box" && e.noAns) && document.querySelectorAll("#sheetPreview svg rect[stroke-dasharray]").length === 20`, 8000)
        .catch(async () => { throw new Error("20 dashed no-answer boxes: " + await page.evaluate(() => document.querySelectorAll("#sheetPreview svg rect[stroke-dasharray]").length)); });
      const txt = () => document.getElementById("sheetPreview").textContent;
      assert((await page.evaluate(txt)).includes("ไม่ตอบ"), "TH head / legend on the sheet");
      for (const [lang, word] of [["en", "No answer"], ["zh", "不作答"], ["th", "ไม่ตอบ"]]) {
        await page.evaluate(l => window.LQI18N.setLang(l), lang);
        await page.waitFor(`document.getElementById("sheetPreview").textContent.includes(${JSON.stringify(word)})`, 5000)
          .catch(() => { throw new Error(lang + ": no '" + word + "' on the printed sheet"); });
      }
    });

    await ctx.check("omr (b): explicit blank read without a flag; answer + no-answer and empty rows flagged", async () => {
      const ans = Array.from({ length: 20 }, (_, i) => (i * 3 + 1) % 4);
      ans[3] = "na"; ans[8] = "na"; ans[5] = [ans[5], "na"]; ans[11] = null;
      const r = await page.evaluate(async a => { const c = await window.__xPhoto(a), s = window.__LQOMRP.processCanvas(c);
        return { marks: s && s.marks, flags: s && s.flags, reasons: s && s.reasons, sum: window.__rev().sum }; }, ans);
      assert(r.marks, "read: " + JSON.stringify(r));
      for (const q of [3, 8]) assert(!r.marks[q].length && !r.flags[q], `row ${q + 1} explicit blank, not flagged: ${JSON.stringify([r.marks[q], r.flags[q], r.reasons[q]])}`);
      assert(r.flags[5] === "unsure" && r.reasons[5] === "both", "row 6 answer + no-answer -> both: " + JSON.stringify([r.marks[5], r.flags[5], r.reasons[5]]));
      assert(r.flags[11] === "unsure" && r.reasons[11] === "blank", "row 12 nothing -> flagged blank: " + JSON.stringify([r.flags[11], r.reasons[11]]));
      for (let q = 0; q < 20; q++) if (![3, 5, 8, 11].includes(q)) assert(r.marks[q].join() === String(ans[q]) && !r.flags[q], `row ${q + 1}: ${JSON.stringify([r.marks[q], r.flags[q]])}`);
      assert(r.sum === "ตรวจแล้ว 20 ข้อ · ให้ครูดู 2 ข้อ", "summary: " + r.sum);
    });

    await ctx.check("omr (b): nothing leaves the device; no console error", async () => {
      const origin = new URL(ctx.base).origin, reqs = page.requests.slice(r0);
      const away = reqs.filter(q => !/^(data|blob):/.test(q.url) && (new URL(q.url).origin !== origin || q.method !== "GET" || q.postData));
      assert(!away.length, "requests: " + away.map(q => q.method + " " + q.url).join(", "));
      const calls = await page.evaluate(() => window.__netCalls.slice());
      assert(!calls.length, "network calls: " + calls.join(", "));
      await privacyScan(page);
      noErrors(page);
    });
    await page.close();
  } finally { await browser.close(); }
}
