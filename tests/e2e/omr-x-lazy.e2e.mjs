// tests/e2e/omr-x-lazy.e2e.mjs — omr.html X-sheet (plain paper, square boxes) loads its reader (lensiq-omr-box.js), wording
// (omr-x.js) and dictionaries (i18n/*-omr-x.js) only when the teacher picks an X-sheet: a bubble-sheet visit never
// requests them (S1 budget of omr.html). Then, in the real page: the X-sheet exam is created, its printed A4 preview has
// the boxes, a "photo" of the page's own sheet with pen X marks is read right (one row left empty = sent to the teacher), a
// reload with the X-sheet exam selected loads the files again on demand, and no console error appears.
import { assert } from "./cdp.mjs";
import { noErrors } from "./zones-lib.mjs";

const XFILES = ["lensiq-omr-box.js", "omr-x.js"];
const asked = page => page.requests.map(r => r.url).filter(u => XFILES.some(f => u.includes(f)));
const HELPERS = `
window.confirm = () => true;
/** the page's own X-sheet, pen X in the given boxes, "photographed" slightly rotated on a dark table */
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
  answers.forEach((a, q) => { if (a != null) x(L.q[q][a]); });
  const pc = document.createElement("canvas"); pc.width = 1200; pc.height = 1600; // ~4.9 px/mm: a blank row can be confirmed
  const p = pc.getContext("2d"); p.fillStyle = "#3a3a3a"; p.fillRect(0, 0, pc.width, pc.height);
  p.save(); p.translate(600, 800); p.rotate(3 * Math.PI / 180); const s = Math.min(1200 / sc.width, 1600 / sc.height) * 0.9; p.scale(s, s);
  p.drawImage(sc, -sc.width / 2, -sc.height / 2); p.restore();
  return pc;
};
`;

export default async function (ctx) {
  const browser = await ctx.launch();
  try {
    const page = await browser.newPage(null, { initScripts: [HELPERS] });
    await page.goto(`${ctx.base}/omr.html`);
    await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitFor(`!!window.__LQOMRP && !!window.LQOMR`, 5000);

    await ctx.check("omr X-sheet: nothing of the X-sheet is loaded for a bubble-sheet visit", async () => {
      await page.evaluate(() => { const f = document.getElementById("newExam"); document.getElementById("newWrap").open = true;
        f.elements.title.value = "Bubble"; f.elements.n.value = "20"; f.requestSubmit(); });
      await page.waitFor(`document.querySelectorAll("#sheetPreview svg circle").length > 50`, 5000);
      assert(asked(page).length === 0, "no X-sheet file requested: " + JSON.stringify(asked(page)));
      assert(await page.evaluate(() => !window.LQOMRX && !window.LQOMRBOX && !window.LQOMR.boxReady()), "X reader not loaded");
    });

    await ctx.check("omr X-sheet: picking it loads the reader + wording; exam, A4 preview with boxes, pen X photo read", async () => {
      await page.evaluate(() => { const f = document.getElementById("newExam"); document.getElementById("newWrap").open = true;
        const k = f.elements.kind; k.value = "box"; k.dispatchEvent(new Event("change", { bubbles: true })); });
      await page.waitFor(`!!window.LQOMRX && !!window.LQOMRBOX && window.LQOMR.boxReady()`, 8000);
      const got = asked(page);
      for (const f of ["lensiq-omr-box.js?v=", "omr-x.js?v=", "i18n/zh-omr-x.js?v="]) assert(got.some(u => u.includes(f)), "requested " + f + " " + JSON.stringify(got));
      await page.evaluate(() => { const f = document.getElementById("newExam"); f.elements.title.value = "X sheet"; f.elements.n.value = "20";
        f.elements.choices.value = "4"; f.elements.idDigits.value = "0"; f.requestSubmit(); });
      await page.waitFor(`window.__LQOMRP.state.exams.some(e => e.kind === "box") && document.querySelectorAll("#sheetPreview svg rect").length >= 80`, 8000);
      const ans = Array.from({ length: 20 }, (_, i) => (i * 3 + 1) % 4); ans[6] = null;
      const r = await page.evaluate(async a => { const c = await window.__xPhoto(a), s = window.__LQOMRP.processCanvas(c);
        return { s: s && s.id ? { marks: s.marks, flags: s.flags, reasons: s.reasons } : s, status: document.getElementById("scanStatus").textContent }; }, ans);
      assert(r.s && r.s.marks, "X sheet read: " + JSON.stringify(r));
      for (let q = 0; q < 20; q++) {
        if (q === 6) { assert(!r.s.marks[q].length && r.s.flags[q] === "unsure", "q7 blank goes to the teacher " + JSON.stringify([r.s.marks[q], r.s.flags[q]])); continue; }
        // the answer is read; it is confirmed, or (a photo that cannot show a 5 % pencil mark in the other boxes) sent to
        // the teacher as "blind" with that answer pre-filled
        const okFlag = !r.s.flags[q] || (r.s.flags[q] === "unsure" && r.s.reasons[q] === "blind");
        assert(r.s.marks[q].length === 1 && r.s.marks[q][0] === ans[q] && okFlag, `q${q + 1} ${JSON.stringify([r.s.marks[q], r.s.flags[q], r.s.reasons[q]])}`);
      }
    });

    await ctx.check("omr X-sheet: reload with the X-sheet exam selected loads it again on demand; no console error", async () => {
      await page.evaluate(() => document.fonts.ready.then(() => 1)); // no font request cut off by the reload
      await page.reload();
      await page.waitFor(`!!window.__LQOMRP && !!window.LQOMRX && document.querySelectorAll("#sheetPreview svg rect").length >= 80`, 8000);
      noErrors(page);
    });
    await page.close();
  } finally { await browser.close(); }
}
