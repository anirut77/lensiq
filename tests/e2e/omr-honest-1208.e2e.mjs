// tests/e2e/omr-honest-1208.e2e.mjs — relock6 (owner inbox 101, Fable interim review of omr-flow-1208 @ 81778a4c), locked
// BEFORE the code. Synthetic sheets drawn in the browser (no real sheet, nothing from intake/).
//   1 classic BUBBLE sheet, 20 rows, rows 6 and 13 left empty (reader flag "blank"): an empty row is not a row the reader is
//     sure of — summary 'ตรวจแล้ว 20 ข้อ · ให้ครูดู 2 ข้อ', '#revSureOk' 'ยืนยัน 18 ข้อที่ไม่ถูกเตือน', the sheet confirm is
//     disabled; the one-tap empty-rows line '2 ข้อว่าง — ตรวจรวมครั้งเดียว' settles them, then the sheet can be confirmed
//   2 X-sheet with 5 student-number digits left unmarked (read '?????'), every answer clear: nothing to check in the rows,
//     but the sheet confirm stays disabled with the reason naming the student number ('รหัสนักเรียน') and the results table
//     does not say 'ยืนยันแล้ว'; once the teacher types the number, the sheet can be confirmed
//   3 nothing leaves the device; no console error
// relock11 (Fable review of omr-flow-1212, finding C; coordinator 2026-12-12): status lines written before a language switch
// ('สร้างชุดข้อสอบแล้ว…' in #examMsg, 'อ่านแผ่นแล้ว…' in #scanStatus, #keyMsg, #resMsg, #wipeMsg) follow the new language:
// after switching to EN or ZH no status line and no open review line shows Thai, and the exam-created and sheet-read lines
// are re-written in that language (not just cleared); back in TH they are Thai again. Locked before the fix.
// relock10 (owner entry 108, 2026-12-12): the empty-rows group reads 'ข้อว่าง N ข้อ' with the button 'ยืนยันว่างทั้งหมด'; wording only.
// relock7 (Fable verdict on integ-omrflow @ 81778a4c): the button label is 'ยืนยัน N ข้อที่ไม่ถูกเตือน' (rows the scanner did not flag); wording only.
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
`;

export default async function (ctx) {
  const browser = await ctx.launch();
  try {
    const page = await browser.newPage(null, { initScripts: [HELPERS] });
    await page.goto(`${ctx.base}/omr.html`);
    await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitFor(`!!window.__LQOMRP && !!window.LQOMR`, 5000);
    const r0 = page.requests.length;

    await ctx.check("omr honest: bubble sheet — empty rows are not 'sure', they are counted for the teacher", async () => {
      await page.evaluate(() => { const f = document.getElementById("newExam"); document.getElementById("newWrap").open = true;
        f.elements.title.value = "Bubble blanks"; f.elements.n.value = "20"; f.elements.choices.value = "4"; f.elements.idDigits.value = "0"; f.requestSubmit(); });
      await page.waitFor(`document.querySelectorAll("#sheetPreview svg circle").length >= 80`, 5000);
      const ans = Array.from({ length: 20 }, (_, i) => (i * 3 + 1) % 4); ans[5] = null; ans[12] = null;
      const r = await page.evaluate(async a => { const c = await window.__sheetPhoto({ layout: { n: 20, choices: 4, idDigits: 0 }, answers: a, deg: 3 });
        const s = window.__LQOMRP.processCanvas(c), b = document.getElementById("revBlank");
        return { flags: s && s.flags, sum: window.__rev().sum, sure: document.getElementById("revSureOk").textContent.trim(), done: document.getElementById("revDone").disabled,
          blank: b && !b.hidden ? b.textContent.replace(/\s+/g, " ").trim() : null }; }, ans);
      assert(r.flags && r.flags[5] === "blank" && r.flags[12] === "blank", "rows 6, 13 read empty: " + JSON.stringify(r.flags));
      assert(r.sum === "ตรวจแล้ว 20 ข้อ · ให้ครูดู 2 ข้อ", "empty rows counted for the teacher: " + r.sum);
      assert(r.sure === "ยืนยัน 18 ข้อที่ไม่ถูกเตือน", "unflagged rows exclude the empty ones: " + r.sure);
      assert(r.done, "sheet confirm waits for the empty rows");
      assert(r.blank && r.blank.includes("ข้อว่าง 2 ข้อ") && r.blank.includes("ยืนยันว่างทั้งหมด"), "one-tap empty-rows group: " + r.blank);
      const after = await page.evaluate(() => { document.getElementById("revBlankOk").click(); return { sum: window.__rev().sum, done: document.getElementById("revDone").disabled }; });
      assert(after.sum === "ตรวจแล้ว 20 ข้อ · ให้ครูดู 0 ข้อ" && !after.done, "after the teacher's tap: 0 left, sheet confirm enabled: " + JSON.stringify(after));
    });

    await ctx.check("omr honest: X-sheet with an unread student number cannot be confirmed until the teacher types it", async () => {
      await page.evaluate(() => { const f = document.getElementById("newExam"); document.getElementById("newWrap").open = true;
        const k = f.elements.kind; k.value = "box"; k.dispatchEvent(new Event("change", { bubbles: true })); });
      await page.waitFor(`!!window.LQOMRX && window.LQOMR.boxReady()`, 8000);
      await page.evaluate(() => { const f = document.getElementById("newExam"); f.elements.title.value = "X sid"; f.elements.n.value = "20";
        f.elements.choices.value = "4"; f.elements.idDigits.value = "5"; f.requestSubmit(); });
      await page.waitFor(`window.__LQOMRP.state.exams.some(e => e.kind === "box" && e.idDigits === 5) && document.querySelectorAll("#sheetPreview svg rect").length >= 130`, 8000);
      const ans = Array.from({ length: 20 }, (_, i) => (i * 3 + 1) % 4);
      const r = await page.evaluate(async a => { const c = await window.__xPhoto(a), s = window.__LQOMRP.processCanvas(c);
        return { sid: s && s.sid, flags: s && s.flags, sum: window.__rev().sum, done: document.getElementById("revDone").disabled,
          why: document.getElementById("revDoneWhy").textContent, table: document.getElementById("resBody").textContent }; }, ans);
      assert(r.sid && r.sid.includes("?"), "student number unread: " + r.sid);
      assert(r.sum === "ตรวจแล้ว 20 ข้อ · ให้ครูดู 0 ข้อ", "no row to check: " + r.sum);
      assert(r.done && r.why.includes("รหัสนักเรียน"), "sheet confirm waits for the student number: " + JSON.stringify([r.done, r.why]));
      assert(!r.table.includes("ยืนยันแล้ว"), "results table does not say confirmed");
      const ok = await page.evaluate(() => { const i = document.getElementById("revSid"); i.value = "12345"; i.dispatchEvent(new Event("input")); i.dispatchEvent(new Event("change"));
        const d = document.getElementById("revDone"); const was = d.disabled; d.click();
        const s = window.__LQOMRP.state.exams.find(e => e.kind === "box").sheets[0]; return { was, confirmed: !!s.confirmed, sid: s.sid }; });
      assert(!ok.was && ok.confirmed && ok.sid === "12345", "after typing the number the sheet can be confirmed: " + JSON.stringify(ok));
    });

    await ctx.check("omr honest: status lines follow a language switch (EN / ZH never show Thai)", async () => {
      const read = () => page.evaluate(() => {
        const t = id => { const el = document.getElementById(id); return el && !el.hidden && !el.closest("[hidden]") ? el.textContent.replace(/\s+/g, " ").trim() : ""; };
        return { exam: t("examMsg"), scan: t("scanStatus"), key: t("keyMsg"), res: t("resMsg"), wipe: t("wipeMsg"),
          sum: t("revSum"), why: t("revDoneWhy"), flags: t("revFlags"), blank: t("revBlankT") };
      });
      const th0 = await read();
      assert(/สร้างชุดข้อสอบแล้ว/.test(th0.exam) && /^อ่านแผ่นแล้ว/.test(th0.scan), "Thai status lines before the switch: " + JSON.stringify(th0));
      const WANT = { en: { exam: /Exam created/, scan: /^Sheet read/ }, zh: { exam: /试卷已创建/, scan: /^已读取/ } };
      for (const lang of ["en", "zh"]) {
        await page.evaluate(l => window.LQI18N.setLang(l), lang);
        await page.waitFor(`window.LQI18N.lang === ${JSON.stringify(lang)}`, 5000);
        await page.waitFor(`!/[\u0E00-\u0E7F]/.test(document.getElementById("scanStatus").textContent + document.getElementById("examMsg").textContent)`, 5000).catch(() => null);
        const r = await read();
        const thai = Object.entries(r).filter(([, v]) => /[\u0E00-\u0E7F]/.test(v));
        assert(!thai.length, lang + ": Thai left after the switch: " + JSON.stringify(thai));
        assert(WANT[lang].exam.test(r.exam) && WANT[lang].scan.test(r.scan), lang + ": exam-created / sheet-read lines re-written: " + JSON.stringify(r));
      }
      await page.evaluate(() => window.LQI18N.setLang("th"));
      await page.waitFor(`window.LQI18N.lang === "th"`, 5000);
      await page.waitFor(`/สร้างชุดข้อสอบแล้ว/.test(document.getElementById("examMsg").textContent)`, 5000)
        .catch(async () => { throw new Error("th again: " + JSON.stringify(await read())); });
    });

    await ctx.check("omr honest: nothing leaves the device; no console error", async () => {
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
