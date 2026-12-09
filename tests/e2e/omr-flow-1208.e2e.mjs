// tests/e2e/omr-flow-1208.e2e.mjs — OMR teacher-confirm flow (owner inbox 101 / entry 100, coordinator slot S5,
// 2026-12-09): fast by keyboard and with one thumb on a phone. Locked (evals-locks/omr-x.sha256,
// ~/LENSIQ-field/evals/omr-x/relock4/) BEFORE the code. Synthetic photo drawn in the browser (no real sheet, nothing from
// intake/): 20 rows, pen X in 16, two X in rows 3 and 11 (multi), rows 5 and 8 empty (flagged "blank").
//   1 #revSureOk 'ยืนยัน 16 ข้อที่ไม่ถูกเตือน' / EN 'Confirm the 16 unflagged questions' / ZH '确认 16 道未标记的题':
//     a native button; one tap records that the teacher accepted the rows the reader is sure of (s.sureOk) and NEVER
//     confirms a flagged row (s.manual unchanged, summary still 'ให้ครูดู 4 ข้อ'); focus goes to the first row to check
//   2 #revDone ('ยืนยันแผ่นนี้') is disabled while rows are left to check, with the reason in #revDoneWhy
//     ('ยังมี 4 ข้อให้ครูดูก่อนยืนยันแผ่น'); flagged rows first; empty rows keep their own explicit tap
//   3 keyboard only: Enter on the focused confirm button settles the row and moves focus to the next row to check; after
//     the last one focus is on #revDone, now enabled; Enter closes the review with the sheet confirmed
//   4 one thumb: at 360 px width every button of the review (choices, confirm buttons, revSureOk, revDone, revBlankOk)
//     is >= 44 x 44 px, and #revSureOk / #revDone stay in view (sticky action bar) while the row list scrolls
//   5 nothing leaves the device; no console error
// relock6 (owner inbox 101, Fable interim review of omr-flow-1208 @ 81778a4c): focus goes to the row to check, never onto a confirm button the teacher has not chosen; held / repeated Enter or Space (autoRepeat x10) and a fast double Enter confirm at most the one chosen row and never the sheet.
// relock7 (Fable verdict on integ-omrflow @ 81778a4c): the sure-rows button says what it does (confirms the rows the scanner did NOT flag), not that the scanner is sure: TH 'ยืนยัน N ข้อที่ไม่ถูกเตือน', EN 'Confirm the N unflagged questions', ZH '确认 N 道未标记的题'; wording only.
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
const SURE = { th: n => `ยืนยัน ${n} ข้อที่ไม่ถูกเตือน`, en: n => `Confirm the ${n} unflagged questions`, zh: n => `确认 ${n} 道未标记的题` };
const enter = async page => { for (const type of ["keyDown", "keyUp"]) await page.send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, ...(type === "keyDown" ? { text: "\r" } : {}) }); };

export default async function (ctx) {
  const browser = await ctx.launch();
  try {
    const page = await browser.newPage(null, { initScripts: [HELPERS] });
    await page.goto(`${ctx.base}/omr.html`);
    await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.waitFor(`!!window.__LQOMRP && !!window.LQOMR`, 5000);
    const r0 = page.requests.length;
    const ans = Array.from({ length: 20 }, (_, i) => (i * 3 + 1) % 4); ans[2] = [0, 2]; ans[10] = [1, 3]; ans[4] = null; ans[7] = null;

    await ctx.check("omr flow: 'confirm the rows the reader is sure of' never confirms a flagged row; sheet confirm waits", async () => {
      await page.evaluate(() => { const f = document.getElementById("newExam"); document.getElementById("newWrap").open = true;
        const k = f.elements.kind; k.value = "box"; k.dispatchEvent(new Event("change", { bubbles: true })); });
      await page.waitFor(`!!window.LQOMRX && window.LQOMR.boxReady()`, 8000);
      await page.evaluate(() => { const f = document.getElementById("newExam"); f.elements.title.value = "X flow"; f.elements.n.value = "20";
        f.elements.choices.value = "4"; f.elements.idDigits.value = "0"; f.requestSubmit(); });
      await page.waitFor(`window.__LQOMRP.state.exams.some(e => e.kind === "box") && document.querySelectorAll("#sheetPreview svg rect").length >= 80`, 8000);
      const r = await page.evaluate(async a => { const c = await window.__xPhoto(a), s = window.__LQOMRP.processCanvas(c);
        const b = document.getElementById("revSureOk"), d = document.getElementById("revDone");
        return { flags: s && s.flags, sum: window.__rev().sum, sure: b && { tag: b.tagName, text: b.textContent.trim(), aria: b.getAttribute("aria-label") || "" },
          done: d && { disabled: d.disabled, why: (document.getElementById("revDoneWhy") || {}).textContent || "" } }; }, ans);
      assert(r.flags.filter(f => f === "multi" || f === "unsure").length === 4, "4 rows to check: " + JSON.stringify(r.flags));
      assert(r.sum === "ตรวจแล้ว 20 ข้อ · ให้ครูดู 4 ข้อ", "summary: " + r.sum);
      assert(r.sure && r.sure.tag === "BUTTON" && r.sure.text === SURE.th(16) && r.sure.aria.includes("16"), "sure-rows button: " + JSON.stringify(r.sure));
      assert(r.done && r.done.disabled && r.done.why.includes("4"), "sheet confirm disabled while rows are left, with the reason: " + JSON.stringify(r.done));
      await page.evaluate(() => /** @type {HTMLElement} */ (document.getElementById("revSureOk")).click());
      const a = await page.evaluate(() => ({ s: window.__LQOMRP.state.exams.find(e => e.kind === "box").sheets[0], rev: window.__rev(), done: document.getElementById("revDone").disabled }));
      assert(a.s.sureOk === true && !a.s.manual.length && !a.s.confirmed, "sure rows accepted, no flagged row confirmed: " + JSON.stringify([a.s.sureOk, a.s.manual, a.s.confirmed]));
      assert(a.rev.sum === "ตรวจแล้ว 20 ข้อ · ให้ครูดู 4 ข้อ" && a.done, "still 4 to check, sheet confirm still disabled: " + a.rev.sum);
      assert(a.rev.rows.slice(0, 4).map(x => x.q).join() === "3,5,8,11" && a.rev.rows.slice(0, 4).every(x => x.flag), "flagged rows first: " + JSON.stringify(a.rev.rows.slice(0, 4)));
      assert(a.rev.focus === "3:row", "focus on the first row to check (the row, not its confirm button): " + a.rev.focus);
    });

    await ctx.check("omr flow: the sure-rows button in EN and ZH", async () => {
      for (const lang of ["en", "zh", "th"]) {
        await page.evaluate(l => window.LQI18N.setLang(l), lang);
        await page.waitFor(`(document.getElementById("revSureOk").textContent || "").trim() === ${JSON.stringify(SURE[lang](16))}`, 5000)
          .catch(async () => { throw new Error(lang + ": " + await page.evaluate(() => document.getElementById("revSureOk").textContent)); });
      }
    });

    await ctx.check("omr flow: a held or doubled Enter never confirms a row or the sheet the teacher did not choose", async () => {
      const st0 = () => page.evaluate(() => { const s = window.__LQOMRP.state.exams.find(e => e.kind === "box").sheets[0]; return { manual: s.manual.slice().sort((a, b) => a - b).join(), confirmed: !!s.confirmed, sum: window.__rev().sum, focus: window.__rev().focus }; });
      const key = async (k, code, vk, repeat) => page.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, autoRepeat: !!repeat, ...(k === "Enter" ? { text: "\r" } : {}) });
      const up = (k, code, vk) => page.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk });
      // held Enter on the (already used) sure-rows button: 1 press + 10 auto-repeats
      await page.evaluate(() => { const b = document.getElementById("revSureOk"); b.disabled = false; b.focus(); });
      await key("Enter", "Enter", 13, false); for (let i = 0; i < 10; i++) await key("Enter", "Enter", 13, true); await up("Enter", "Enter", 13);
      let st = await st0();
      assert(st.manual === "" && !st.confirmed && st.sum === "ตรวจแล้ว 20 ข้อ · ให้ครูดู 4 ข้อ", "held Enter after the sure-rows button: no flagged row, no sheet: " + JSON.stringify(st));
      // held Space on a chosen row confirm: that one row only
      await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector('#revGrid .om-q[data-q="3"] button.om-ok')).focus());
      await key(" ", "Space", 32, false); for (let i = 0; i < 10; i++) await key(" ", "Space", 32, true); await up(" ", "Space", 32);
      st = await st0();
      assert(st.manual === "2" && !st.confirmed && st.focus === "5:row", "held Space: only the chosen row 3; focus on row 5: " + JSON.stringify(st));
      // held Enter on a chosen row confirm: that one row only
      await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector('#revGrid .om-q[data-q="5"] button.om-ok')).focus());
      await key("Enter", "Enter", 13, false); for (let i = 0; i < 10; i++) await key("Enter", "Enter", 13, true); await up("Enter", "Enter", 13);
      st = await st0();
      assert(st.manual === "2,4" && !st.confirmed && st.focus === "8:row", "held Enter: only the chosen row 5; focus on row 8: " + JSON.stringify(st));
      // fast double activation: two separate Enter presses on a chosen confirm
      await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector('#revGrid .om-q[data-q="8"] button.om-ok')).focus());
      await enter(page); await enter(page);
      st = await st0();
      assert(st.manual === "2,4,7" && !st.confirmed, "double Enter: only the chosen row 8: " + JSON.stringify(st));
    });

    await ctx.check("omr flow: keyboard only — Enter on a chosen confirm settles that row; the sheet confirm needs its own press", async () => {
      await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector('#revGrid .om-q[data-q="11"] button.om-ok')).focus());
      await enter(page);
      const st = await page.evaluate(() => ({ id: document.activeElement && document.activeElement.id, dis: document.getElementById("revDone").disabled, sum: window.__rev().sum,
        open: !document.getElementById("review").hidden }));
      assert(st.id !== "revDone" && !st.dis && st.open && st.sum === "ตรวจแล้ว 20 ข้อ · ให้ครูดู 0 ข้อ", "after the last row: sheet confirm enabled but NOT focused: " + JSON.stringify(st));
      await enter(page);
      assert(await page.evaluate(() => !document.getElementById("review").hidden), "a further Enter does not close the sheet");
      await page.evaluate(() => /** @type {HTMLElement} */ (document.getElementById("revDone")).focus());
      await enter(page);
      const end = await page.evaluate(() => ({ hidden: document.getElementById("review").hidden, s: window.__LQOMRP.state.exams.find(e => e.kind === "box").sheets[0] }));
      assert(end.hidden && end.s.confirmed && [2, 4, 7, 10].every(q => end.s.manual.includes(q)), "sheet confirmed by Enter, every flagged row by its own tap: " + JSON.stringify([end.hidden, end.s.confirmed, end.s.manual]));
    });

    await ctx.check("omr flow: one thumb at 360 px — 44 px targets, action bar stays in view", async () => {
      await page.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
      const c = await page.evaluate(async a => { const cv = await window.__xPhoto(a); window.__LQOMRP.processCanvas(cv);
        const all = document.getElementById("revAll"); all.checked = true; all.dispatchEvent(new Event("change"));
        await new Promise(r => setTimeout(r, 100));
        const small = [...document.querySelectorAll("#review button")].filter(b => b.offsetParent).map(b => [b.id || b.className, b.getBoundingClientRect()])
          .filter(([, r]) => r.width < 44 || r.height < 44).map(([n, r]) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`);
        const grid = document.getElementById("revGrid"); grid.lastElementChild.scrollIntoView({ block: "end" }); await new Promise(r => setTimeout(r, 100));
        const inView = id => { const r = document.getElementById(id).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; };
        return { small, sure: inView("revSureOk"), done: inView("revDone") }; }, ans);
      assert(!c.small.length, "targets under 44 px: " + c.small.join(", "));
      assert(c.sure && c.done, "action bar in view while scrolling the rows: " + JSON.stringify(c));
      await page.send("Emulation.clearDeviceMetricsOverride", {});
    });

    await ctx.check("omr flow: nothing leaves the device; no console error", async () => {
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
