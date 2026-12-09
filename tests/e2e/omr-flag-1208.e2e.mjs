// tests/e2e/omr-flag-1208.e2e.mjs — OMR result screen after owner inbox entry 98 (2026-12-08 07:45): "the teacher always
// reviews the sheet again, and the system must highlight every row it is not sure about ... Show on the result screen:
// 'ตรวจแล้ว N ข้อ · ให้ครูดู M ข้อ', flagged rows on top, one tap to confirm or change each. OMR stays off for customers
// until the owner switches it on." Locked (evals-locks/omr-x.sha256, ~/LENSIQ-field/evals/omr-x/relock1/) BEFORE the code.
// In the real omr.html, with a "photo" of the page's own X-sheet drawn in the browser (synthetic, no real sheet, nothing
// from intake/): 20 rows, pen X in 18 rows, two X in rows 3 and 11 (must be flagged "multi").
//   1 summary #revSum (role status): TH 'ตรวจแล้ว 20 ข้อ · ให้ครูดู 2 ข้อ', EN 'Checked 20 questions · 2 for the teacher
//     to look at', ZH '已检查 20 题 · 请老师查看 2 题'
//   2 #revGrid: the flagged rows first (class om-flag, data-q = question number), in question order, then the others; with
//     "show every question" all 20 rows, the flagged two still on top
//   3 every flagged row: a native <button class="om-ok"> naming its question (aria-label), role="group" row with a label;
//     choice buttons carry aria-pressed. Keyboard: Enter on the focused confirm button confirms the row (M - 1), focus
//     moves to the next flagged row's confirm button. One tap on a choice button makes that choice the row's only answer
//     (M - 1). The rows stay where they were while the teacher works (no jump).
//   4 no photo leaves the device: every request during the scan and the review is same-origin GET (page files), no
//     fetch / XMLHttpRequest / sendBeacon / WebSocket call is made, no image in localStorage; no console error.
// relock6 (owner inbox 101, Fable interim review of omr-flow-1208 @ 81778a4c): after a confirm, focus goes to the next row to check itself, never onto its confirm button (a held Enter must not confirm it).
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
  answers.forEach((a, q) => { for (const c of [].concat(a == null ? [] : a)) x(L.q[q][c]); });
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
    (document.activeElement.classList.contains("om-ok") ? "om-ok" : document.activeElement.classList.contains("om-q") ? "row" : document.activeElement.className) : null,
});
`;
const SUM = {
  th: (n, m) => `ตรวจแล้ว ${n} ข้อ · ให้ครูดู ${m} ข้อ`,
  en: (n, m) => `Checked ${n} questions · ${m} for the teacher to look at`,
  zh: (n, m) => `已检查 ${n} 题 · 请老师查看 ${m} 题`,
};

export default async function (ctx) {
  const browser = await ctx.launch();
  try {
    const page = await browser.newPage(null, { initScripts: [HELPERS] });
    await page.goto(`${ctx.base}/omr.html`);
    await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitFor(`!!window.__LQOMRP && !!window.LQOMR`, 5000);
    const r0 = page.requests.length;
    const ans = Array.from({ length: 20 }, (_, i) => (i * 3 + 1) % 4); ans[2] = [0, 2]; ans[10] = [1, 3];

    await ctx.check("omr flag: X-sheet read; summary 'ตรวจแล้ว N ข้อ · ให้ครูดู M ข้อ', flagged rows on top", async () => {
      await page.evaluate(() => { const f = document.getElementById("newExam"); document.getElementById("newWrap").open = true;
        const k = f.elements.kind; k.value = "box"; k.dispatchEvent(new Event("change", { bubbles: true })); });
      await page.waitFor(`!!window.LQOMRX && window.LQOMR.boxReady()`, 8000);
      await page.evaluate(() => { const f = document.getElementById("newExam"); f.elements.title.value = "X flag"; f.elements.n.value = "20";
        f.elements.choices.value = "4"; f.elements.idDigits.value = "0"; f.requestSubmit(); });
      await page.waitFor(`window.__LQOMRP.state.exams.some(e => e.kind === "box") && document.querySelectorAll("#sheetPreview svg rect").length >= 80`, 8000);
      const r = await page.evaluate(async a => { const c = await window.__xPhoto(a), s = window.__LQOMRP.processCanvas(c);
        return { flags: s && s.flags, hidden: document.getElementById("review").hidden, rev: window.__rev() }; }, ans);
      assert(r.flags && r.flags[2] === "multi" && r.flags[10] === "multi", "rows 3 and 11 flagged multi: " + JSON.stringify(r.flags));
      const m = r.flags.filter(f => f === "multi" || f === "unsure").length;
      assert(m === 2, "a clear pen photo: only the two planted rows flagged: " + JSON.stringify(r.flags));
      assert(!r.hidden, "the result screen (review) is open after the scan");
      assert(r.rev.sum === SUM.th(20, 2), "TH summary: " + JSON.stringify(r.rev.sum));
      assert(r.rev.role === "status", "summary is a status (read out when it changes): " + r.rev.role);
      assert(r.rev.rows.length >= 2 && r.rev.rows[0].q === "3" && r.rev.rows[1].q === "11" && r.rev.rows[0].flag && r.rev.rows[1].flag,
        "flagged rows on top: " + JSON.stringify(r.rev.rows.slice(0, 3)));
      const all = await page.evaluate(() => { const a = document.getElementById("revAll"); a.checked = true; a.dispatchEvent(new Event("change")); return window.__rev(); });
      assert(all.rows.length === 20, "show every question: 20 rows, got " + all.rows.length);
      const order = all.rows.map(x => x.q).join(",");
      assert(order === "3,11,1,2,4,5,6,7,8,9,10,12,13,14,15,16,17,18,19,20", "flagged first, then question order: " + order);
      assert(all.rows.filter(x => x.flag).length === 2, "exactly the flagged rows highlighted: " + JSON.stringify(all.rows.map(x => x.flag)));
    });

    await ctx.check("omr flag: summary in EN and ZH (and back to TH)", async () => {
      for (const lang of ["en", "zh", "th"]) {
        await page.evaluate(l => window.LQI18N.setLang(l), lang);
        await page.waitFor(`window.LQI18N.lang === ${JSON.stringify(lang)}`, 5000);
        await page.waitFor(`!!window.__rev().sum && window.__rev().sum === ${JSON.stringify(SUM[lang](20, 2))}`, 5000)
          .catch(async () => { throw new Error(lang + " summary: " + JSON.stringify((await page.evaluate(() => window.__rev())).sum)); });
      }
    });

    await ctx.check("omr flag: keyboard + aria; one tap confirms a row, one tap changes a row; rows do not jump", async () => {
      const a = await page.evaluate(() => window.__rev());
      for (const row of a.rows.filter(x => x.flag)) {
        assert(row.ok && row.ok.includes(row.q), `row ${row.q}: a confirm button that names the question: ${row.ok}`);
        assert(row.role === "group" && row.label.includes(row.q), `row ${row.q}: role group with a label: ${row.role} ${row.label}`);
      }
      assert(a.rows.every(x => x.pressed.length === 4 && x.pressed.every(p => p === "true" || p === "false")), "choice buttons carry aria-pressed");
      // keyboard: focus the confirm button of row 3, press Enter
      await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector('#revGrid .om-q[data-q="3"] button.om-ok')).focus());
      for (const type of ["keyDown", "keyUp"]) await page.send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, ...(type === "keyDown" ? { text: "\r" } : {}) });
      await page.waitFor(`window.__rev().sum === ${JSON.stringify(SUM.th(20, 1))}`, 3000)
        .catch(async () => { throw new Error("Enter on confirm: " + JSON.stringify(await page.evaluate(() => window.__rev()))); });
      const b = await page.evaluate(() => ({ rev: window.__rev(), s: window.__LQOMRP.state.exams.find(e => e.kind === "box").sheets[0] }));
      assert(b.rev.rows[0].q === "3" && !b.rev.rows[0].flag, "row 3 confirmed, still in place, no longer highlighted: " + JSON.stringify(b.rev.rows[0]));
      assert(b.s.manual.includes(2) && b.s.marks[2].join() === "0,2", "confirm keeps the marks read and records the teacher's look: " + JSON.stringify([b.s.manual, b.s.marks[2]]));
      assert(b.rev.focus === "11:row", "focus moves to the next flagged ROW, not onto a confirm button the teacher has not chosen: " + b.rev.focus);
      // one tap changes row 11 to choice index 1 (its only answer)
      await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelectorAll('#revGrid .om-q[data-q="11"] button.om-ch')[1]).click());
      const c = await page.evaluate(() => ({ rev: window.__rev(), s: window.__LQOMRP.state.exams.find(e => e.kind === "box").sheets[0] }));
      assert(c.rev.sum === SUM.th(20, 0), "one tap on a choice settles the row: " + c.rev.sum);
      assert(c.s.marks[10].join() === "1" && c.s.manual.includes(10), "row 11 is now choice 2 only: " + JSON.stringify(c.s.marks[10]));
      assert(c.rev.rows[1].q === "11" && c.rev.rows[1].pressed.join() === "false,true,false,false", "row 11 in place, aria-pressed follows: " + JSON.stringify(c.rev.rows[1]));
    });

    await ctx.check("omr flag: no photo leaves the device (same-origin GET only, no network call, no image stored); no console error", async () => {
      const origin = new URL(ctx.base).origin;
      const reqs = page.requests.slice(r0);
      const away = reqs.filter(q => !/^(data|blob):/.test(q.url) && (new URL(q.url).origin !== origin || q.method !== "GET" || q.postData));
      assert(!away.length, "requests that could carry the photo: " + away.map(q => q.method + " " + q.url).join(", "));
      const calls = await page.evaluate(() => window.__netCalls.slice());
      assert(!calls.length, "network calls from the page: " + calls.join(", "));
      await privacyScan(page);
      noErrors(page);
    });
    await page.close();
  } finally { await browser.close(); }
}
