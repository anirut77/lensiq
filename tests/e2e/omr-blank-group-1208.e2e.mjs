// tests/e2e/omr-blank-group-1208.e2e.mjs — OMR result screen, option (c) of owner order inbox 99 slot S2 (2026-12-08):
// rows flagged only because they are EMPTY (reader reason "blank") are grouped in one line
// 'N ข้อว่าง — ตรวจรวมครั้งเดียว' with ONE tap that confirms them all; each empty row is still listed and can still be
// changed on its own; nothing is confirmed without the teacher's tap. TH / EN / ZH. Locked (evals-locks/omr-x.sha256,
// ~/LENSIQ-field/evals/omr-x/relock3/) BEFORE the code. The reader is unchanged: every empty row is still flagged and the
// summary 'ตรวจแล้ว N ข้อ · ให้ครูดู M ข้อ' (relock1) still counts it until the teacher confirms.
// Synthetic photo drawn in the browser (no real sheet, nothing from intake/): 20 rows, pen X in 15, two X in rows 3 and 11
// (multi), rows 5, 8 and 14 left empty.
//   1 before any tap: summary M = 5; #revBlank shows '3 ข้อว่าง — ตรวจรวมครั้งเดียว' with a native button #revBlankOk
//     (aria-label names the count); rows 5, 8, 14 listed and highlighted, each with its own confirm button; nothing in
//     s.manual, s.confirmed false (no automatic confirmation)
//   2 EN 'N empty questions — check them all at once' / ZH 'N 题空白 — 一次检查' on the line
//   3 one tap on #revBlankOk: rows 5, 8, 14 confirmed (in s.manual, marks still []), summary M = 2, the multi rows 3 and 11
//     still flagged, the line is hidden; the empty rows are still listed in place; focus goes to the next row to check
//   4 an empty row can still be changed afterwards: one tap on a choice of row 8 makes it that answer
//   5 no request other than same-origin GET, no network call, no image stored, no console error
// relock10 (owner entry 108, 2026-12-12, decided parked 48; lock-records/OWNER-OMR-FLAG-GROUP-APPROVAL-2026-12-12.md): the group
// reads 'ข้อว่าง N ข้อ' (EN 'Empty questions: N', ZH '空白题 N 道') and its ONE button 'ยืนยันว่างทั้งหมด' (EN 'Confirm all empty',
// ZH '全部确认为空白'); the one-tap 'ยืนยัน N ข้อที่ไม่ถูกเตือน' never confirms an empty row (empty rows are never confirmed
// without the group tap or their own tap). Everything else above is unchanged.
// relock6 (owner inbox 101, Fable interim review of omr-flow-1208 @ 81778a4c): after the one-tap blank line, focus goes to the next row to check itself, not onto its confirm button.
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
window.__blank = () => { const b = document.getElementById("revBlank"), k = document.getElementById("revBlankOk");
  return { shown: !!b && !b.hidden && !b.closest("[hidden]"), text: b ? b.textContent.replace(/\\s+/g, " ").trim() : null,
    btn: k ? { tag: k.tagName, aria: k.getAttribute("aria-label") || "", text: k.textContent.trim() } : null }; };
`;
const SUM = (n, m) => `ตรวจแล้ว ${n} ข้อ · ให้ครูดู ${m} ข้อ`;
const LINE = { th: n => `ข้อว่าง ${n} ข้อ`, en: n => `Empty questions: ${n}`, zh: n => `空白题 ${n} 道` };
const BTN = { th: "ยืนยันว่างทั้งหมด", en: "Confirm all empty", zh: "全部确认为空白" };
const sheet = () => window.__LQOMRP.state.exams.find(e => e.kind === "box").sheets[0];

export default async function (ctx) {
  const browser = await ctx.launch();
  try {
    const page = await browser.newPage(null, { initScripts: [HELPERS] });
    await page.goto(`${ctx.base}/omr.html`);
    await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitFor(`!!window.__LQOMRP && !!window.LQOMR`, 5000);
    const r0 = page.requests.length;
    const ans = Array.from({ length: 20 }, (_, i) => (i * 3 + 1) % 4); ans[2] = [0, 2]; ans[10] = [1, 3]; ans[4] = null; ans[7] = null; ans[13] = null;

    await ctx.check("omr blanks: one line for the empty rows, nothing confirmed before the teacher's tap", async () => {
      await page.evaluate(() => { const f = document.getElementById("newExam"); document.getElementById("newWrap").open = true;
        const k = f.elements.kind; k.value = "box"; k.dispatchEvent(new Event("change", { bubbles: true })); });
      await page.waitFor(`!!window.LQOMRX && window.LQOMR.boxReady()`, 8000);
      await page.evaluate(() => { const f = document.getElementById("newExam"); f.elements.title.value = "X blanks"; f.elements.n.value = "20";
        f.elements.choices.value = "4"; f.elements.idDigits.value = "0"; f.requestSubmit(); });
      await page.waitFor(`window.__LQOMRP.state.exams.some(e => e.kind === "box") && document.querySelectorAll("#sheetPreview svg rect").length >= 80`, 8000);
      const r = await page.evaluate(async a => { const c = await window.__xPhoto(a), s = window.__LQOMRP.processCanvas(c);
        return { flags: s && s.flags, reasons: s && s.reasons, rev: window.__rev(), blank: window.__blank() }; }, ans);
      for (const q of [4, 7, 13]) assert(r.flags[q] === "unsure" && r.reasons[q] === "blank", `row ${q + 1} empty and flagged: ${r.flags[q]} ${r.reasons[q]}`);
      assert(r.flags[2] === "multi" && r.flags[10] === "multi", "rows 3, 11 multi");
      assert(r.rev.sum === SUM(20, 5), "summary before the tap: " + r.rev.sum);
      assert(r.blank.shown && r.blank.text && r.blank.text.includes(LINE.th(3)), "the empty-rows line: " + JSON.stringify(r.blank));
      assert(r.blank.btn && r.blank.btn.tag === "BUTTON" && r.blank.btn.aria.includes("3"), "a native button naming the count: " + JSON.stringify(r.blank.btn));
      assert(r.blank.btn.text === BTN.th, "ONE button 'ยืนยันว่างทั้งหมด': " + JSON.stringify(r.blank.btn));
      const fl = r.rev.rows.filter(x => x.flag).map(x => x.q).sort((a, b) => a - b).join();
      assert(fl === "3,5,8,11,14", "each empty row still listed and highlighted: " + fl);
      for (const q of ["5", "8", "14"]) assert(r.rev.rows.find(x => x.q === q).ok, `row ${q} keeps its own confirm button`);
      const s = await page.evaluate(sheet);
      assert(!s.manual.length && !s.confirmed, "nothing confirmed automatically: " + JSON.stringify([s.manual, s.confirmed]));
      const sure = await page.evaluate(() => { const b = /** @type {HTMLButtonElement} */ (document.getElementById("revSureOk")); b.click();
        const x = window.__LQOMRP.state.exams.find(e => e.kind === "box").sheets[0]; return { manual: x.manual.slice(), sum: window.__rev().sum, blank: window.__blank() }; });
      assert(![2, 4, 7, 10, 13].some(q => sure.manual.includes(q)), "'confirm the unflagged' never confirms an empty or flagged row: " + JSON.stringify(sure.manual));
      assert(sure.sum === SUM(20, 5) && sure.blank.shown && sure.blank.text.includes(LINE.th(3)), "the empty group is still there after it: " + JSON.stringify(sure));
    });

    await ctx.check("omr blanks: the line in EN and ZH", async () => {
      for (const lang of ["en", "zh", "th"]) {
        await page.evaluate(l => window.LQI18N.setLang(l), lang);
        await page.waitFor(`window.LQI18N.lang === ${JSON.stringify(lang)}`, 5000);
        await page.waitFor(`(window.__blank().text || "").includes(${JSON.stringify(LINE[lang](3))}) && window.__blank().btn.text === ${JSON.stringify(BTN[lang])}`, 5000)
          .catch(async () => { throw new Error(lang + ": " + JSON.stringify(await page.evaluate(() => window.__blank()))); });
      }
    });

    await ctx.check("omr blanks: one tap confirms all empty rows; they stay listed and changeable; multi rows untouched", async () => {
      await page.evaluate(() => { const a = document.getElementById("revAll"); a.checked = true; a.dispatchEvent(new Event("change")); });
      const before = await page.evaluate(() => window.__rev().rows.map(x => x.q).join());
      await page.evaluate(() => /** @type {HTMLElement} */ (document.getElementById("revBlankOk")).click());
      const r = await page.evaluate(() => ({ rev: window.__rev(), blank: window.__blank(), s: window.__LQOMRP.state.exams.find(e => e.kind === "box").sheets[0] }));
      assert(r.rev.sum === SUM(20, 2), "summary after the tap: " + r.rev.sum);
      assert([4, 7, 13].every(q => r.s.manual.includes(q) && !r.s.marks[q].length), "empty rows confirmed as empty: " + JSON.stringify([r.s.manual, [4, 7, 13].map(q => r.s.marks[q])]));
      assert(!r.s.manual.includes(2) && !r.s.manual.includes(10), "multi rows not confirmed by the blank line");
      assert(!r.blank.shown, "the line is gone when no empty row is left to check");
      assert(r.rev.rows.map(x => x.q).join() === before, "rows stay in place: " + r.rev.rows.map(x => x.q).join());
      const fl = r.rev.rows.filter(x => x.flag).map(x => x.q).join();
      assert(fl === "3,11", "still highlighted: only rows 3 and 11: " + fl);
      assert(r.rev.focus === "3:row", "focus goes to the next row to check (the row, not its confirm button): " + r.rev.focus);
      await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelectorAll('#revGrid .om-q[data-q="8"] button.om-ch')[2]).click());
      const c = await page.evaluate(() => window.__LQOMRP.state.exams.find(e => e.kind === "box").sheets[0].marks[7]);
      assert(c.join() === "2", "row 8 can still be changed on its own: " + JSON.stringify(c));
    });

    await ctx.check("omr blanks: nothing leaves the device; no console error", async () => {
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
