// tests/e2e/omr-s68-1224.e2e.mjs — S68 (owner entry 207 item 1): the whole teacher flow of an X-sheet exam on a phone
// (390 x 844, touch), the way the pilot will use it: make the exam with the "ไม่ตอบ" box, print it, type the key, pick two
// phone photos (JPEG, real file input), settle every flagged row, confirm the sheet, export the CSV. Also: a format with no
// room for the "ไม่ตอบ" box says so (TH / EN / ZH). Locked BEFORE the code. The photos are drawn in the browser from the page's
// own printed sheet: nothing real, nothing from intake/.
import { assert, privacyScan } from "./cdp.mjs";
import { noErrors } from "./zones-lib.mjs";

const HELPERS = `
window.confirm = () => true;
window.print = () => { const s = document.querySelector("#printArea svg"); window.__printed = { cls: document.body.className, text: s ? s.textContent : "" }; };
/** the page's own sheet with pen marks; rows[q] = list of {c: 0-4 | "none", t: "x" | "circle" | "black", ink}; JPEG file */
window.__photo = async (rows, sid, name, deg) => {
  const O = window.LQOMR, P = window.__LQOMRP, L = P.layout(), e = P.state.exams.find(x => x.id === P.state.cur), k = 8;
  const svg = O.sheetSvg(L, window.LQOMRX.sheetText(e, (a, b, v) => window.LQI18N.tf(a, b, v)));
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); });
  const c = document.createElement("canvas"); c.width = 210 * k; c.height = 297 * k;
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); g.lineCap = "round";
  const mark = (b, m, r) => {
    g.strokeStyle = g.fillStyle = m.ink || "#16161c"; g.lineWidth = 0.5 * k; const x = b.x * k, y = b.y * k, d = b.s * 0.8 * k, s = b.s * k;
    if (m.t === "black") { g.fillRect(x - s, y - s, 2 * s, 2 * s); return; }
    g.beginPath();
    if (m.t === "circle") g.arc(x, y, r * 0.9 * k, 0, 7); else { g.moveTo(x - d, y - d); g.lineTo(x + d, y + d); g.moveTo(x + d, y - d); g.lineTo(x - d, y + d); }
    g.stroke();
  };
  rows.forEach((r, q) => { for (const m of r) mark(m.c === "none" ? L.none[q] : L.q[q][m.c], m, L.ring.q); });
  String(sid).split("").forEach((d, i) => mark(L.id[i][+d], {}, L.ring.id));
  const p = document.createElement("canvas"); p.width = 1800; p.height = 2400;
  const z = p.getContext("2d"); z.fillStyle = "#4a4038"; z.fillRect(0, 0, p.width, p.height);
  z.save(); z.translate(900, 1200); z.rotate(deg * Math.PI / 180); const s = Math.min(p.width / c.width, p.height / c.height) * 0.9; z.scale(s, s);
  z.drawImage(c, -c.width / 2, -c.height / 2); z.restore();
  return new File([await new Promise(r => p.toBlob(r, "image/jpeg", 0.9))], name, { type: "image/jpeg" });
};
window.__pick = files => { const i = document.getElementById("photoFile"), dt = new DataTransfer(); for (const f of files) dt.items.add(f);
  i.files = dt.files; i.dispatchEvent(new Event("change", { bubbles: true })); };
window.__csv = async id => {
  let blob = null, name = null; const o = URL.createObjectURL, c = HTMLAnchorElement.prototype.click;
  URL.createObjectURL = b => { blob = b; return "blob:x"; }; HTMLAnchorElement.prototype.click = function () { name = this.download; };
  try { document.getElementById(id).click(); } finally { URL.createObjectURL = o; HTMLAnchorElement.prototype.click = c; }
  return { name, text: blob ? new TextDecoder("utf-8", { ignoreBOM: true }).decode(await blob.arrayBuffer()) : null };
};
window.__wide = () => ({ page: document.documentElement.scrollWidth, over: [...document.querySelectorAll("main *")]
  .filter(e => e.offsetParent && !e.closest(".om-tablewrap") && !e.closest("svg") && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.tagName + "#" + e.id).slice(0, 5) });
`;
const N = 20, KEY = Array.from({ length: N }, (_, q) => "กขคง"[q % 4]).join("");

export default async function (ctx) {
  const browser = await ctx.launch();
  try {
    const page = await browser.newPage(null, { initScripts: [HELPERS] });
    await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await page.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    await page.goto(`${ctx.base}/omr.html`);
    await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitFor(`!!window.__LQOMRP && !!window.LQOMR`, 5000);
    const make = async (title, n, choices) => {
      await page.evaluate(() => { const k = document.getElementById("newExam").elements.kind; document.getElementById("newWrap").open = true;
        k.value = "box"; k.dispatchEvent(new Event("change", { bubbles: true })); });
      await page.waitFor(`!!window.LQOMRX && window.LQOMR.boxReady()`, 8000);
      await page.evaluate((t, n1, c1) => { const f = document.getElementById("newExam"), el = f.elements;
        el.title.value = t; el.n.value = String(n1); el.choices.value = String(c1); el.labels.value = "th"; el.idDigits.value = "5"; el.noAnswer.value = "on"; f.requestSubmit(); }, title, n, choices);
      await page.waitFor(`(() => { const P = window.__LQOMRP, e = P.state.exams.find(x => x.id === P.state.cur); return e && e.title === ${JSON.stringify(title)} &&
        document.querySelectorAll("#sheetPreview svg rect").length >= ${n * choices}; })()`, 8000);
    };
    const wide = async where => { const w = await page.evaluate(() => window.__wide()); assert(w.page <= 390 && !w.over.length, where + " wider than the phone: " + JSON.stringify(w)); };

    await ctx.check("omr S68 phone: exam with the no-answer box, printed sheet has the pen / 2B line and the box", async () => {
      await make("Pilot 20", N, 4);
      await wide("exam + preview");
      await page.evaluate(() => document.getElementById("printBtn").click());
      const p = await page.evaluate(() => window.__printed);
      assert(p && /om-printing/.test(p.cls) && /2B/.test(p.text) && /ไม่ตอบ/.test(p.text), "printed sheet: " + JSON.stringify(p && p.text.slice(0, 200)));
      assert(await page.evaluate(() => { const h = document.getElementById("noneFit"); return !h || h.hidden; }), "no 'no room' line when the box is printed");
      await page.evaluate(k => { document.getElementById("keyText").value = k; document.getElementById("keyApply").click(); }, KEY);
      assert(/20/.test(await page.evaluate(() => document.getElementById("keyMsg").textContent)), "key of 20");
    });

    await ctx.check("omr S68 phone: two JPEG photos through the file input are read; only the unclear rows are flagged", async () => {
      await page.evaluate(async n => {
        const clean = Array.from({ length: n }, (_, q) => [{ c: q % 4 }]), rows = clean.map(r => r.slice());
        rows[2] = [{ c: 0 }, { c: 2 }];                                     // two answers
        rows[4] = [];                                                       // left empty
        rows[6] = [{ c: "none" }];                                          // the student marked "no answer"
        rows[8] = [{ c: 0 }, { c: 2, t: "circle", ink: "#c4c4c6" }];        // answer + a light circle (about 23 % darker than paper)
        rows[10] = [{ c: 1, t: "black" }, { c: 2 }];                        // changed answer
        window.__pick([await window.__photo(rows, "10234", "IMG_0001.jpg", 2.5), await window.__photo(clean, "10235", "IMG_0002.jpg", -3)]);
      }, N);
      await page.waitFor(`window.__LQOMRP.state.exams[0].sheets.length === 2 && !document.getElementById("photoFile").value`, 30000);
      const r = await page.evaluate(() => { const s = window.__LQOMRP.state.exams[0].sheets;
        return { sid: s.map(x => x.sid).join(), flags: s[0].flags.map((f, q) => f ? q + 1 + ":" + f + ":" + (s[0].reasons[q] || "") : "").filter(Boolean).join(), none: s[0].reasons[6],
          m11: s[0].marks[10].join(), clean: s[1].flags.filter(Boolean).length, status: document.getElementById("scanStatus").textContent }; });
      assert(r.sid === "10234,10235", "student numbers " + r.sid);
      assert(r.flags === "3:multi:,5:unsure:blank,9:unsure:light", "flags " + r.flags);
      assert(r.none === "none" && r.m11 === "2", "no-answer row and changed answer " + JSON.stringify(r));
      assert(r.clean === 0, "clean sheet: no flag, got " + r.clean);
      assert(/2/.test(r.status), "status " + r.status);
    });

    await ctx.check("omr S68 phone: every flagged row needs its own look, then the sheet is confirmed", async () => {
      await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector("#resBody .om-edit")).click());
      await wide("review");
      const st = () => page.evaluate(() => ({ sum: document.getElementById("revSum").textContent, done: document.getElementById("revDone").disabled,
        flagged: [...document.querySelectorAll("#revGrid .om-q.om-flag")].map(x => x.dataset.q).join() }));
      let s = await st();
      assert(s.flagged === "3,5,9" && s.done, "3 rows on top, sheet confirm waits: " + JSON.stringify(s));
      // row 3: the teacher picks ค; row 5: empty, confirmed with the blank button; row 9: kept as read
      await page.evaluate(() => { document.querySelectorAll('#revGrid .om-q[data-q="3"] .om-ch')[2].click(); });
      await page.evaluate(() => document.getElementById("revBlankOk").click());
      await page.evaluate(() => document.querySelector('#revGrid .om-q[data-q="9"] .om-ok').click());
      s = await st();
      assert(!s.flagged && !s.done, "nothing left to check: " + JSON.stringify(s));
      await page.evaluate(() => document.getElementById("revDone").click());
      const e = await page.evaluate(() => ({ hidden: document.getElementById("review").hidden, c: window.__LQOMRP.state.exams[0].sheets[0].confirmed }));
      assert(e.hidden && e.c === true, "sheet confirmed " + JSON.stringify(e));
      await wide("results");
    });

    await ctx.check("omr S68 phone: CSV of the scores (UTF-8 BOM, student numbers, scores, answers, nothing left to check)", async () => {
      const f = await page.evaluate(() => window.__csv("csvScores"));
      assert(/\.csv$/.test(f.name || "") && f.text && f.text.charCodeAt(0) === 0xFEFF, "CSV with BOM: " + f.name);
      const rows = f.text.slice(1).split("\r\n").map(l => l.split(","));
      const a = rows.find(r => r[0] === "10234"), b = rows.find(r => r[0] === "10235");
      assert(a && a[2] === "18" && a[3] === "20" && a[5] === "0" && a[6] === "3 5 9", "sheet 1: " + (a || []).join());
      assert(a[8 + 2] === "ค" && a[8 + 4] === "" && a[8 + 6] === "" && a[8 + 8] === "ก" && a[8 + 10] === "ค", "answers of sheet 1: " + a.slice(8).join());
      assert(b && b[2] === "20" && b[8] === "ก" && b[8 + 19] === "ง", "sheet 2: " + (b || []).join());
    });

    await ctx.check("omr S68 phone: 100 questions x 5 choices has no room for the no-answer box, and the page says so (TH / EN / ZH)", async () => {
      await make("Big 100x5", 100, 5);
      const t = () => page.evaluate(() => { const h = document.getElementById("noneFit");
        return { shown: !!h && !h.hidden && !!h.offsetParent, text: h ? h.textContent : "", box: /ไม่ตอบ/.test(document.querySelector("#sheetPreview svg").textContent) }; });
      const th = await t();
      assert(th.shown && /ไม่ตอบ/.test(th.text) && !th.box, "TH line " + JSON.stringify(th));
      for (const l of ["en", "zh"]) {
        await page.evaluate(x => window.LQI18N.setLang(x), l);
        await page.waitFor(`window.LQI18N.lang === ${JSON.stringify(l)} &&
          (h => h && !h.hidden && h.textContent.length > 10 && !/[\\u0E00-\\u0E7F]/.test(h.textContent))(document.getElementById("noneFit"))`, 8000);
      }
      await page.evaluate(() => window.LQI18N.setLang("th"));
      await wide("100 x 5 preview");
      await page.evaluate(() => { const s = document.getElementById("examPick"); s.value = window.__LQOMRP.state.exams[0].id; s.dispatchEvent(new Event("change", { bubbles: true })); });
      assert(!(await t()).shown, "line gone for the exam that has the box");
    });

    await ctx.check("omr S68 phone: no photo kept in storage, privacy scan, no console error", async () => {
      const ls = await page.evaluate(() => localStorage.getItem("lqomr-v1") || "");
      assert(ls && !/data:image|blob:/.test(ls), "no picture in storage");
      await privacyScan(page); noErrors(page);
    });
    await page.close();
  } finally { await browser.close(); }
}
