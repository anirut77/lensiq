/* omr-x.js — LQOMRX: the X-sheet (plain-paper answer sheet, square boxes) wording of omr.html: the printed sheet's
 * text, the "why not read" lines only an X-sheet gives, and the teacher-check reasons. Loaded by omr.js loadX() together
 * with lensiq-omr-box.js (the X-sheet reader) and i18n/zh-omr-x.js / en-omr-x.js, only when the teacher uses an X-sheet:
 * a bubble-sheet page never downloads it. No network, no storage, nothing but strings.
 */
(function (W) {
  "use strict";
  const pad = v => String(v).padStart(4, "0");
  W.LQOMRX = {
    /** printed X-sheet text (lensiq-omr.js boxSvg) */
    sheetText: (e, T) => ({
      title: e.title, name: T("om.sheet.name", "ชื่อ-สกุล"), cls: T("om.sheet.cls", "ชั้น / ห้อง / เลขที่"), date: T("om.sheet.date", "วันที่"),
      id: T("om.sheet.id", "รหัสนักเรียน"), codeL: T("om.sheet.code", "รหัสชุดข้อสอบ {c}", { c: pad(e.examCode) }),
      fill: e.cancel === "none" ? T("om.sheet.fillXNone", "ทำเครื่องหมาย X หรือ ✓ ในช่อง หรือวงกลมรอบช่อง ข้อละหนึ่งช่อง ด้วยปากกาหรือดินสอเข้ม")
        : T("om.sheet.fillX", "ทำเครื่องหมาย X หรือ ✓ ในช่อง หรือวงกลมรอบช่อง ด้วยปากกาหรือดินสอเข้ม · เปลี่ยนคำตอบ: ระบายช่องเดิมให้ดำทึบ"),
      ex: { x: T("om.sheet.exX", "ตอบ"), tick: T("om.sheet.exTick", "ตอบ"), circle: T("om.sheet.exCircle", "ตอบ"), cancel: T("om.sheet.exCancel", "ยกเลิก") },
      cancel: e.cancel !== "none",
      naHead: T("om.sheet.naHead", "ไม่ตอบ"), naLegend: T("om.sheet.naLegend", "ไม่ตอบข้อนี้"),
      footer: T("om.sheet.footerX", "LENSIQ · {n} ข้อ · {c} ตัวเลือก · รหัสชุด {k} · อย่าเขียนทับสี่เหลี่ยมดำ", { n: e.n, c: e.choices, k: pad(e.examCode) })
    }),
    /** refusals only the X-sheet reader gives (lensiq-omr-box.js readBoxes) */
    why: T => ({
      dark: T("om.why.dark", "ภาพมืดหรือมีเม็ดรบกวนมากเกินไป อ่านรอยดินสอจางไม่ได้ เพิ่มแสงแล้วถ่ายใหม่"),
      small: T("om.why.small", "กระดาษในภาพเล็กหรือเอียงเกินไป อ่านรอยดินสอจางไม่ได้ ถ่ายใกล้และตรงขึ้น")
    }),
    examCode: (T, got, want) => T("om.why.examCode", "กระดาษนี้เป็นของชุดข้อสอบรหัส {k} ไม่ใช่ชุดที่เลือก ({ek}) เลือกชุดให้ตรงก่อน",
      { k: pad(got), ek: pad(want) }),
    /** teacher-check reason of one row (s.reasons[q]) */
    flags: T => ({ multi: T("om.flagX.multi", "ทำเครื่องหมายหลายช่อง"), light: T("om.flagX.light", "รอยจางเกินไป"),
      unclear: T("om.flagX.unclear", "เครื่องหมายไม่ชัด"), both: T("om.flagX.both", "ตอบแล้วแต่กาช่องไม่ตอบด้วย"), "cancel-only": T("om.flagX.cancelOnly", "มีแต่ช่องที่ระบายดำ (ยกเลิกหรือตอบ?)"), blank: T("om.flagX.blank", "ไม่เห็นเครื่องหมาย ตรวจว่าว่างจริง (รอยจางหรือขีดเลยขอบช่องอาจมองไม่เห็น)") })
  };
})(/** @type {any} */ (window));
