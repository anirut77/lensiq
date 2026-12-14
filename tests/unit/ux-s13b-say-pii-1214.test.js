"use strict";
// tests/unit/ux-s13b-say-pii-1214.test.js — UX slot S13b (owner inbox entry 131; Fable finding S13-A): the read-aloud
// "ฟังหมอฮู้อ่าน" (lensiq-ux-result.js) must NEVER read the user's name or birth data by default, wherever and however the
// result shows them. Written and locked BEFORE the fix (~/LENSIQ-field/evals/ux-s13b-say-pii-1214/); P1-P3 fail on integ-ux-s13
// a37b57d2. The S13 lock (tests/unit/ux-s13-say-1214.test.js, A1-A8) is unchanged; this file reuses its stand-in page.
//   P1 personalTokens(controls): what the user entered on the page, from every form control: typed text / tel / number / date /
//      time values, the CHOSEN option (text, and the value when the text has no letters) of a birth / name select (day, month,
//      province, …; told by its label / aria-label / id) but not of a topic or "year to look at" select; empty / "auto" choices
//      give nothing; year variants BE <-> CE; a date input gives its year (both eras) and day + month name
//   P2 personalHit / sayParts: a block is left out by default when it holds an entered value in any form — a select-chosen day
//      or month, the other era's year, Thai numerals, spaced / dashed digits, a one-character name standing as a word (alone or
//      after "คุณ") — and kept when the character is only part of a word; with withPersonal (the explicit tick box) all is read
//   P3 in a page (stand-in DOM, switch on, horoscope): the birth date shown OUTSIDE the marked blocks, chosen in selects, in the
//      other era and in Thai numerals, a one-character name and a Thai-numeral phone are never spoken by default; the tick box
//      reads them; the result element is not changed
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const FILE = path.join(ROOT, "lensiq-ux-result.js");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const load = () => { delete require.cache[FILE]; return require(FILE); };
const J = v => JSON.parse(JSON.stringify(v));
// a made-up phone number, built from parts (no real number); Thai-numeral and spaced forms derived from it
const PHONE = ["08", "1", "23", "45", "678"].join("");
const PHONE_DASH = PHONE.slice(0, 3) + "-" + PHONE.slice(3, 6) + "-" + PHONE.slice(6);
const TH_DIGITS = s => s.replace(/\d/g, d => String.fromCharCode(0x0E50 + Number(d)));
const PHONE_TH_SPACED = TH_DIGITS(PHONE.slice(0, 3) + " " + PHONE.slice(3, 6) + " " + PHONE.slice(6));

const C = (o) => Object.assign({ tag: "input", type: "text", value: "", text: "", label: "", id: "", name: "" }, o);
const CONTROLS = [
  C({ id: "hsName", label: "ชื่อเล่น (ไม่บังคับ)", value: "อ" }),
  C({ tag: "select", type: "select-one", id: "hsDay", label: "วันที่", value: "12", text: "12" }),
  C({ tag: "select", type: "select-one", id: "hsMonth", label: "เดือน", value: "3", text: "มีนาคม" }),
  C({ id: "hsYear", label: "ปีเกิด", value: "2530" }),
  C({ id: "hsTime", type: "time", label: "เวลาเกิด (ถ้าทราบ)", value: "10:30" }),
  C({ id: "nmPhone", type: "tel", label: "เบอร์โทร", value: PHONE_DASH }),
  C({ id: "bd", type: "date", label: "Birth date", value: "1990-07-04" }),
  C({ tag: "select", type: "select-one", id: "nmTopic", label: "อยากรู้เรื่องไหนเป็นพิเศษ", value: "work", text: "การงาน" }),
  C({ tag: "select", type: "select-one", id: "zdYear", label: "ปีที่อยากดู", value: "2569", text: "2569" }),
  C({ tag: "select", type: "select-one", id: "nmWd", label: "วันเกิด (ไม่บังคับ)", value: "", text: "ไม่ระบุ" }),
  C({ tag: "select", type: "select-one", id: "hsPDay", label: "วันที่ของอีกคน", value: "auto", text: "auto" }),
  C({ id: "c1", type: "checkbox", label: "x", value: "on" }),
  C({ id: "r1", type: "radio", label: "ปีเกิด", value: "be" }),
];

test("P1 personalTokens: entered values incl. birth selects, both eras, date parts; not topic / view-year selects", () => {
  const X = load();
  assert.equal(typeof X.personalTokens, "function", "personalTokens exported");
  const t = J(X.personalTokens(CONTROLS));
  assert.ok(Array.isArray(t), "a list");
  const has = s => t.some(x => String(x) === s);
  for (const s of ["อ", "12", "มีนาคม", "2530", "1987", "10:30", PHONE_DASH, "1990", "2533"]) assert.ok(has(s), "token " + s + " in " + JSON.stringify(t));
  assert.ok(t.some(x => /4/.test(x) && /(กรกฎาคม|July|7月)/i.test(x)), "date input: day + month name: " + JSON.stringify(t));
  for (const s of ["การงาน", "work", "2569", "2026", "ไม่ระบุ", "auto", "on", "be"]) assert.ok(!has(s), "no token " + s + " in " + JSON.stringify(t));
  assert.deepEqual(J(X.personalTokens([])), []);
});

test("P2 personalHit / sayParts: every form of an entered value is left out; the tick box reads all", () => {
  const X = load();
  assert.equal(typeof X.personalHit, "function", "personalHit exported");
  const tokens = X.personalTokens(CONTROLS);
  const OUT = [
    "เกิดวันพฤหัสบดีที่ 12 มีนาคม", "ค.ศ. 1987 เป็นปีธาตุไฟ", "ปีเกิด " + TH_DIGITS("2530"), "คุณอ มีเสน่ห์ในการพูด", "อ · เกิดวันพฤหัสบดี",
    "เบอร์ " + PHONE_TH_SPACED, "เบอร์ " + PHONE, "เบอร์ " + PHONE.slice(0, 2) + " " + PHONE.slice(2, 6) + " " + PHONE.slice(6), "เวลา 10.30 น.",
    "เกิดเดือนมีนาคม", "born on 4 July 1990", "2533 เป็นปีม้า", "วันที่ " + TH_DIGITS("12") + " ของเดือน",
  ];
  const KEEP = ["อากาศดีช่วงนี้ งานเดินหน้า", "ช่วงนี้งานเดินหน้าได้ดี", "เรื่องการงานไปได้ดี", "ปี 2569 เป็นปีม้า", "ลองทำ 3 ข้อนี้", "ขอให้มีความสุข"];
  for (const s of OUT) assert.equal(X.personalHit(s, tokens), true, "left out: " + s);
  for (const s of KEEP) assert.equal(X.personalHit(s, tokens), false, "kept: " + s);
  const blocks = OUT.concat(KEEP).map(text => ({ text }));
  const parts = J(X.sayParts(blocks, { tokens }));
  assert.deepEqual(parts.map(p => blocks[p.i].text), KEEP, "default: only the kept blocks are read");
  const all = J(X.sayParts(blocks, { tokens, withPersonal: true }));
  assert.equal(new Set(all.map(p => p.i)).size, blocks.length, "tick box on: every block is read");
});

/* the stand-in page of the S13 lock (same bytes, locked there), with this file's controls and result */
const lockSrc = read("tests/unit/ux-s13-say-1214.test.js");
const mm = /\nfunction makePage\(o\) \{[\s\S]*?\n\}\n/.exec(lockSrc);
const makePage = mm ? new Function("vm", "read", "assert", "console", mm[0] + "\nreturn makePage;")(vm, read, assert, console) : null;
const LOC_TH = { name: "Kanya", lang: "th-TH", localService: true, default: false, voiceURI: "Kanya" };

function page() {
  assert.ok(makePage, "stand-in page from the S13 lock");
  const P = makePage({ voices: [LOC_TH] });
  const q = s => P.html.querySelector(s);
  q("#hsName").value = "อ";
  const form = q("#hsForm");
  const sel = (id, label, opts, pick) => {
    const s = P.el("select", { id, "aria-label": label });
    opts.forEach(([v, t]) => s.appendChild(P.el("option", { value: v }, t)));
    s.options = s.children; s.selectedIndex = pick; s.value = opts[pick][0]; s.type = "select-one";
    form.appendChild(P.el("label", {}, label, [s]));
    return s;
  };
  sel("hsDay", "วันที่", Array.from({ length: 31 }, (_, i) => [String(i + 1), String(i + 1)]), 11);
  sel("hsMonth", "เดือน", ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน"].map((t, i) => [String(i + 1), t]), 2);
  sel("nmTopic", "อยากรู้เรื่องไหนเป็นพิเศษ", [["overall", "ภาพรวม"], ["work", "การงาน"]], 1);
  form.appendChild(P.el("input", { id: "nmPhone", type: "tel", value: PHONE_DASH }));
  P.result.replaceChildren(
    P.el("h2", { id: "hsResTitle" }, "ดวงของคุณ"),
    P.el("div", { id: "pn-ov", class: "hs-panel", role: "tabpanel" }, "", [
      P.el("p", {}, "อ · เกิดวันพฤหัสบดีที่ 12 มีนาคม พ.ศ. 2530"),
      P.el("p", {}, "ค.ศ. 1987 เป็นปีธาตุไฟของคุณ"),
      P.el("p", {}, "ปีเกิด " + TH_DIGITS("2530") + " ตรงกับธาตุไฟ"),
      P.el("p", {}, "คุณอ มีเสน่ห์ในการพูด"),
      P.el("p", {}, "เบอร์ " + PHONE_TH_SPACED + " ผลรวมดี"),
      P.el("p", {}, "อากาศดีช่วงนี้ งานเดินหน้าได้ดี"),
      P.el("p", {}, "เรื่องการงานไปได้ดี ค่อย ๆ ทำ"),
    ]));
  return P;
}
const tap = (P, k) => { const b = P.ctl(k); assert.ok(b, "control " + k + " shown"); b.dispatch("click"); P.flush(); };
const runAll = P => { for (let i = 0; i < 30; i++) { const n = P.rec.speak.length; if (!n) return; P.fire(P.rec.speak[n - 1], "end"); P.flush(); if (P.rec.speak.length === n) return; } };

test("P3 in a page: birth date outside the marked blocks, select-chosen, other era, Thai numerals, 1-char name, phone: never read by default", () => {
  const P = page();
  const before = P.snap();
  P.run();
  tap(P, "play");
  runAll(P);
  const said = P.rec.speak.map(u => u.text).join(" | ");
  assert.ok(said.includes("อากาศดีช่วงนี้") && said.includes("เรื่องการงานไปได้ดี"), "the reading is read: " + said);
  for (const bad of ["12 มีนาคม", "2530", "1987", TH_DIGITS("2530"), "คุณอ", "อ ·", PHONE_TH_SPACED]) assert.ok(!said.includes(bad), "not read by default: " + bad + " in " + said);
  assert.ok(P.rec.speak.every(u => u.voice === LOC_TH), "local voice only");
  assert.equal(P.snap(), before, "the result element is not changed");
  // the tick box: the same page reads them
  const n = P.rec.speak.length;
  const t = P.ctl("personal"); t.checked = true; t.dispatch("change"); P.flush();
  tap(P, "play");
  runAll(P);
  const all = P.rec.speak.slice(n).map(u => u.text).join(" | ");
  for (const s of ["12 มีนาคม", "1987", "คุณอ", PHONE_TH_SPACED]) assert.ok(all.includes(s), "tick box on reads: " + s + " in " + all);
});
