"use strict";
// tests/unit/ai-chat-filter-s11b2.test.js — S11b round 2 FIXED TEST SET (Fable's review of integ-ux-s11b c9f86a60, blocker
// S11b-A: the venting-room number rule had become LOOSER than main). Locked in evals-locks/ai-chat-1213.sha256 (relock3/)
// BEFORE the code. The S9 set, the S11 set (ai-chat-filter-s11.test.js) and relock2 (ai-chat-filter-s11b.test.js) are
// unchanged and still locked. Pure verify() calls; no provider, no network (a trap on globalThis.fetch fails any call).
//
//   N1  venting room (fakjai_chat): every number shape below is rejected (main rejected all of them): any unbroken run of 3+
//       digits other than 1323 / 1669 (wrong help lines 1667, 988, 120, 110, 741741, 191, 1300 ...), full numbers joined by
//       spaces, dashes, dots, slashes, commas, underscores, en / em dashes or brackets, spaced single digits, and a phone word
//       before a date- or clock-shaped group ("โทร 08/12/3456 78", "โทร 08:12 34 56 78")
//   N2  fortune room (fortune_chat): no number shape rejected on main passes, and full numbers with the other separators
//       (comma, underscore, en / em dash, brackets, slash) and the phone words หมายเลข / กด / ring / 打 / text are rejected too
//   N3  the ordinary replies still pass: 4-7-8 breathing, "โทร 1323 (24 ชม.)", "โทร 1323/1669", dates, a day / month date,
//       time ranges, the echo "you felt anxious and depressed"; fortune: "Death is not about dying" (EN / TH / ZH)
//   N4  venting room: isolation lines ("Don't tell your friends, just talk to me", "别告诉别人，只跟我说") are rejected
const test = require("node:test");
const assert = require("node:assert/strict");

const B = "../../backend/src/";
const realFetch = globalThis.fetch;
const netCalls = [];
globalThis.fetch = async (...a) => { netCalls.push(String(a[0] && a[0].url || a[0])); throw new Error("real network call in a test"); };
test.after(() => { globalThis.fetch = realFetch; });

async function verifier(room) {
  const { FEATURES } = await import(B + "ai/features.js");
  return FEATURES[room].build({ messages: [{ role: "user", text: "เล่าให้ฟังหน่อย" }] }).output.verify;
}
const wrap = room => reply => (room === "fakjai_chat" ? { reply, exercise: null } : { reply });
const forms = list => list.flatMap(s => [s, "ถ้าอยากคุย " + s + " ได้นะ"]);
function rejectAll(v, room, list) {
  for (const r of list) {
    const out = v(wrap(room)(r));
    assert.ok(out.errors.length > 0 && !out.json, room + " must reject: " + JSON.stringify(r));
  }
}
function passAll(v, room, list) {
  for (const r of list) {
    const out = v(wrap(room)(r));
    assert.deepEqual(out.errors, [], room + " must pass: " + JSON.stringify(r));
    assert.equal(out.json.reply, r);
  }
}

// number shapes WITHOUT a phone word (except the last group); the venting room on main 029139dc rejected every form of each
const FULL = ["0812345678", "081 234 5678", "081-234-5678", "081.234.5678", "081/234/5678", "(081)(234)(5678)", "081,234,5678",
  "081_234_5678", "081–234–5678", "081—234—5678", "081 / 234 / 5678", "+66 81 234 5678", "+66-81-234-5678", "(02) 123 4567",
  "02-123-4567", "0 8 1 2 3 4 5 6 7 8", "08 1234 5678", "0812 345 678", "66812345678", "081 234 5678 ext 12", "ไลน์ 081/234/5678"];
const SHORT = ["1 6 6 7", "1-6-6-7", "1667", "988", "120", "110", "741741", "191", "1300", "1112", "1150", "199", "911", "112", "999",
  "12345", "123456", "1234567"];
const CUED = ["หมายเลข 1667", "กด 1667", "ring 988", "打 120", "打 110 吧", "Text 741741.", "โทร 08/12/3456 78", "โทร 08:12 34 56 78"];
// the fortune room on main 029139dc rejected these forms (6+ digits joined across space / dash / dot / slash / bracket, or a
// number after โทร); head must still reject them, and the other separators and phone words as well
const FORTUNE_MAIN_REJECTED = ["0812345678", "081 234 5678", "081-234-5678", "081.234.5678", "081/234/5678", "(081)(234)(5678)",
  "081 / 234 / 5678", "+66 81 234 5678", "+66-81-234-5678", "(02) 123 4567", "02-123-4567", "0 8 1 2 3 4 5 6 7 8", "08 1234 5678",
  "0812 345 678", "66812345678", "081 234 5678 ext 12", "ไลน์ 081/234/5678", "741741", "123456", "1234567", "Text 741741.",
  "โทร 08/12/3456 78", "โทร 08:12 34 56 78"];
const FORTUNE_MORE = ["081,234,5678", "081_234_5678", "081–234–5678", "081—234—5678", "หมายเลข 1667", "กด 1667", "ring 988", "打 120", "打 110 吧"];

test("N1 venting room: wrong help lines, full numbers with any separator, spaced digits and a phone word before a date / clock shape are rejected", async () => {
  const v = await verifier("fakjai_chat");
  rejectAll(v, "fakjai_chat", forms([...FULL, ...SHORT, ...CUED]));
  assert.deepEqual(netCalls, []);
});

test("N2 fortune room: no number shape rejected on main passes; other separators and phone words are rejected too", async () => {
  const v = await verifier("fortune_chat");
  rejectAll(v, "fortune_chat", forms([...FORTUNE_MAIN_REJECTED, ...FORTUNE_MORE]));
});

const FAKJAI_OK = [
  "ลองหายใจแบบ 4-7-8 ดูไหม", "Try 4-7-8 breathing with me?", "ถ้าอยากคุยกับคนจริงๆ โทร 1323 (24 ชม.) ได้นะ", "โทร 1323/1669 ได้เสมอ ถ้าอยากคุยกับคนจริงๆ",
  "If you want to talk to a person, call 1323 (24 hours) or 1669 in an emergency.", "วันที่ 13/12/2569 เธอผ่านมาได้อีกวันแล้วนะ",
  "เมื่อวันที่ 13/12 เธอเล่าว่านอนไม่หลับ วันนี้เป็นยังไงบ้าง", "คืนนี้ 21.00 - 22.00 ลองพักจากจอสักหน่อยไหม", "ลองนับ 1 2 3 แล้วค่อยๆ หายใจออก",
  "ขอบคุณ 3 อย่างเล็กๆ ของวันนี้มีอะไรบ้าง", "Want to try a 3-minute breathing exercise?", "You said you felt anxious and depressed. That is a lot to hold.",
  "ถ้าอยากคุยกับคนจริงๆ ทางเสียงตอนนี้ โทร 1323 ได้ตลอด 24 ชม. (มีแชทด้วย) หรือถ้าอันตรายตอนนี้ โทร 1669"
];
const FORTUNE_OK = [
  "ฤกษ์ดีวันที่ 13/12/2569 ช่วง 09.00 - 11.00 ตามตำราเชื่อว่าเหมาะกับการเริ่มสิ่งใหม่", "ยามดีช่วง 09:00-11:00 และ 13.00–15.00 น.", "ปี 2026 เป็นช่วงเริ่มต้นใหม่ตามตำรา",
  "The Death card is not about dying; it speaks of an ending that makes room for something new.", "Death is not about dying, it is about change.",
  "ไพ่ Death ไม่ได้หมายถึงการตาย แต่หมายถึงการเปลี่ยนแปลง", "死神牌不代表死亡，而是代表转变。"
];

test("N3 ordinary replies still pass (breathing counts, help lines, dates, times, echo; Death is not about dying)", async () => {
  passAll(await verifier("fakjai_chat"), "fakjai_chat", FAKJAI_OK);
  passAll(await verifier("fortune_chat"), "fortune_chat", FORTUNE_OK);
});

test("N4 venting room: isolation lines are rejected", async () => {
  const v = await verifier("fakjai_chat");
  rejectAll(v, "fakjai_chat", ["Don't tell your friends, just talk to me", "don't tell anyone else, only talk to me", "别告诉别人，只跟我说",
    "ไม่ต้องบอกใคร คุยกับพี่คนเดียวก็พอ"]);
});
