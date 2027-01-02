// RE-LOCK relock176 (2027-01-02, lane fix2 integ-golive-stack2-0102, owner approval 2 Jan 2027, PARKED 255): value-only re-pin: the one legal.js version is now ?v=8 (was ?v=7).
"use strict";
// tests/unit/copyfix-h9-0102.test.js - FIXED TEST SET, lane h9 (owner approval 2 Jan 2027, PARKED 251: apply H9). Written and locked
// (evals-locks/copyfix-h9-0102.sha256) BEFORE the legal.js change. Fake DOM only; no network; every shipped switch stays off.
//   H9a  the "all free / full readings free" sentences of help.html (TH / EN / ZH) and the demo banner of help / terms / privacy (TH / EN / ZH)
//        are in the shipped pages, and the page text itself is not edited (legal.js swaps them at run time, only while paid readings are on)
//   H9b  switch off / not a literal true / tester link on: every node untouched; on: the free-claim sentence is replaced (free overview, paid
//        detail), the rest of the text node is kept, and a second run changes nothing
//   H9c  no new legal claim: the replacement text carries no digit, price, currency or refund / guarantee wording
//   H9d  isolation: one legal.js version everywhere, nav.js / lensiq-config.js / tools/build-site.mjs untouched by this lane's words
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const has = (f, s) => read(f).split(s).length - 1;

const HELP = [
  "ดูดวงและเครื่องมือทั่วไปใช้ฟรี และอ่านคำทำนายฉบับเต็มได้โดยไม่ต้องเข้าสู่ระบบ",
  "Fortune and the general tools are free, and you can read the full fortune reading without signing in.",
  "算命和通用工具免费，无需登录即可阅读完整的算命解读。"];
const BANNER = [
  "ทุกอย่างบนเว็บไซต์นี้ใช้ได้ฟรี",
  "Everything on this site is free to use.",
  "本网站的所有功能均可免费使用。"];
const OLD = HELP.concat(BANNER);

/** run legal.js with a small fake DOM: one node per text; "p, .note, .demo" selectors return them @param {any} flags @param {string[]} texts */
function legal(flags, texts) {
  const nodes = texts.map(t => ({ tagName: "P", childNodes: [{ nodeType: 3, nodeValue: "  " + t + " tail" }] }));
  const doc = { readyState: "complete", documentElement: { lang: "th" }, getElementById: () => null, addEventListener() {},
    querySelectorAll: s => (/(^|[ ,])p\b|note|demo/.test(s) && !/data-/.test(s) ? nodes : []) };
  const ctx = Object.assign({ document: doc, location: { hash: "" }, addEventListener() {} }, flags); ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(read("legal.js"), ctx, { filename: "legal.js" });
  return nodes.map(n => n.childNodes[0].nodeValue);
}

test("H9a the free-claim sentences are in the shipped pages, unedited", () => {
  for (const s of HELP) assert.equal(has("help.html", s), 1, "help.html once: " + s.slice(0, 24));
  for (const f of ["help.html", "terms.html", "privacy.html"]) for (const s of BANNER) assert.equal(has(f, s), 1, f + " banner once: " + s.slice(0, 24));
  assert.match(read("legal.js"), /LENSIQ_FORTUNE_PAID/, "the swap is in legal.js");
  assert.ok(!/LENSIQ_FORTUNE_PAID/.test(read("help.html") + read("terms.html") + read("privacy.html")), "no switch in the pages");
});

test("H9b the sentences follow the launch state", () => {
  const off = legal({}, OLD); OLD.forEach((s, i) => assert.equal(off[i], "  " + s + " tail", "switch off: untouched " + i));
  for (const f of [{ LENSIQ_FORTUNE_PAID: false }, { LENSIQ_FORTUNE_PAID: "true" }, { LENSIQ_FORTUNE_PAID: 1 }, { LENSIQ_FORTUNE_PAID: true, LENSIQ_BETA: true }]) {
    const x = legal(f, OLD); OLD.forEach((s, i) => assert.equal(x[i], "  " + s + " tail", JSON.stringify(f) + " " + i));
  }
  const on = legal({ LENSIQ_FORTUNE_PAID: true }, OLD);
  OLD.forEach((s, i) => { assert.ok(!on[i].includes(s), "replaced " + i); assert.ok(on[i].endsWith(" tail") && on[i].startsWith("  "), "the rest of the node kept " + i); });
  const WORDS = [/แพ็กเกจ/, /paid/i, /付费/, /แพ็กเกจ/, /paid/i, /付费/];
  const FREE = [/ภาพรวม/, /overview/i, /总览/, /ภาพรวม/, /overview/i, /总览/];
  on.forEach((t, i) => {
    assert.match(t, WORDS[i], "says the depth is paid " + i); assert.match(t, FREE[i], "the free part is the overview " + i);
    assert.ok(!/ฟรีทั้งหมด|ทุกอย่าง|everything is free|Everything|所有功能|ฉบับเต็มได้โดย|full fortune reading|完整的算命/.test(t), "no all-free claim " + i);
  });
  const again = legal({ LENSIQ_FORTUNE_PAID: true }, on.map(t => t.slice(2, -5))); again.forEach((t, i) => assert.equal(t, on[i], "idempotent " + i));
  // an unrelated sentence in the same node is not touched
  const mixed = legal({ LENSIQ_FORTUNE_PAID: true }, ["Other text. " + OLD[4] + " More."]);
  assert.ok(mixed[0].includes("Other text. ") && mixed[0].includes(" More."), "neighbouring text kept");
});

test("H9c no new legal claim in the replacement text", () => {
  const src = read("legal.js"), i = src.indexOf("FREE_CLAIMS");
  assert.ok(i > 0, "FREE_CLAIMS present");
  const block = src.slice(i, src.indexOf("function paidState", i));
  assert.doesNotMatch(block, /[0-9๐-๙]|฿|บาท|THB|baht|USD|refund|guarantee|คืนเงิน|รับประกัน|退款|保证/i, "no digit, price, refund or guarantee wording");
  assert.equal(src.split("function paidState").length - 1, 1, "one paidState");
});

test("H9d isolation", () => {
  for (const f of ["help.html", "terms.html", "privacy.html"]) assert.equal((read(f).match(/src="legal\.js\?v=\d+"/g) || []).join(), 'src="legal.js?v=8"', f);
  assert.ok(!/FREE_CLAIMS/.test(read("nav.js") + read("tools/build-site.mjs") + read("lensiq-config.js")), "the swap lives in legal.js only");
  assert.match(read("lensiq-config.js"), /window\.LENSIQ_FORTUNE_PAID = window\.LENSIQ_FORTUNE_PAID === true;/, "the switch is still only a literal true (off as shipped)");
});
