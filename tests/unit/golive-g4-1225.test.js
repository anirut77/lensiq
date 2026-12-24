"use strict";
// tests/unit/golive-g4-1225.test.js — FIXED TEST SET, slot golive G4 (defect 4 of the switch-on dry run, golive/11, 2026-12-25).
// Written and locked (evals-locks/golive-g4-1225.sha256) BEFORE the change of lensiq-ux-result.js. Browser half:
// tests/e2e/golive-g4-1225.e2e.mjs. With the UX switch on, the result frame folds the result again when its TEXT changes (a new
// reading). The text it compares must be the reading only: LQUXResult.readingText(el), pure (el = any node with cloneNode).
//   R1 the "read more" / "show less" label (TH / EN / ZH) is not the reading: same text before and after a tap
//   R2 paid parts are not the reading: offers, panel, preview, notes ([data-lq-paid]) and the in-depth paragraphs behind
//      "read more" (.lq-more-body: taken out while locked, given back after payment) leave the text the same
//   R3 the deep block and the tester box stay left out (S58), a new reading still gives another text, and a reading that itself
//      holds the label's words keeps them
//   R4 reading the text changes nothing on the page
//   R5 the shipped switches stay off
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const X = require(path.join(ROOT, "lensiq-ux-result.js"));

/* a small tree: h(tag, "class [attr]", ...children), strings are text */
class N {
  constructor(tag, cls, attrs, kids) { this.tag = tag; this.cls = cls; this.attrs = attrs; this.kids = kids; this.up = null; for (const k of kids) if (k instanceof N) k.up = this; }
  get textContent() { return this.kids.map(k => (k instanceof N ? k.textContent : k)).join(""); }
  cloneNode(deep) { return new N(this.tag, this.cls.slice(), this.attrs.slice(), deep ? this.kids.map(k => (k instanceof N ? k.cloneNode(true) : k)) : []); }
  remove() { if (this.up) { this.up.kids.splice(this.up.kids.indexOf(this), 1); this.up = null; } }
  matches(sel) {
    return sel.split(",").some(p => {
      const m = /^([a-z]*)((?:\.[\w-]+)*)((?:\[[\w-]+\])*)$/.exec(p.trim());
      assert.ok(m, "a simple selector: " + p);
      return (!m[1] || m[1] === this.tag) && (m[2].match(/[\w-]+/g) || []).every(c => this.cls.includes(c)) && (m[3].match(/[\w-]+/g) || []).every(a => this.attrs.includes(a));
    });
  }
  querySelectorAll(sel) { const out = []; const walk = n => { for (const k of n.kids) if (k instanceof N) { if (k.matches(sel)) out.push(k); walk(k); } }; walk(this); return out; }
}
const h = (tag, spec, ...kids) => new N(tag, (spec.match(/(?:^|\s)[\w-]+/g) || []).map(s => s.trim()), (spec.match(/\[[\w-]+\]/g) || []).map(s => s.slice(1, -1)), kids);
const LABELS = { th: ["อ่านเพิ่มเติม", "ย่อลง"], en: ["Read more", "Show less"], zh: ["阅读更多", "收起"] };
const DEEP = "เนื้อหาเชิงลึกของหมวดนี้ อ่านต่อได้เมื่อเปิด";
const reading = o => h("div", "", h("h2", "", o.title || "ปีมะเมีย"),
  h("div", "fa-section [data-section]", h("h3", "", "การงาน"), h("p", "lq-gist", o.gist || "งานเดินช้าลงเล็กน้อย ค่อย ๆ ย่อลงให้เหลือเรื่องสำคัญ"),
    ...(o.offer ? [h("div", "lq-paid-offer [data-lq-paid]", h("p", "", "อ่านต่อฉบับเต็ม"), h("button", "chip lq-paid-buy", "ปลดล็อก"), h("p", "lq-paid-note", o.note || ""))] : []),
    h("button", "chip lq-more", o.label || LABELS.th[0]), h("div", "lq-more-body", ...(o.locked ? [] : [h("p", "", DEEP)]))),
  ...(o.offer ? [h("section", "lq-paid-panel [data-lq-paid]", h("h3", "", "ฉบับเต็ม"))] : []),
  ...(o.deep ? [h("section", "lq-deep", o.deep)] : []), ...(o.beta ? [h("div", "lq-beta", o.beta)] : []));

test("R1 the read-more / show-less label is not the reading (TH / EN / ZH)", () => {
  assert.equal(typeof X.readingText, "function", "LQUXResult.readingText");
  for (const l of Object.keys(LABELS)) assert.equal(X.readingText(reading({ label: LABELS[l][1] })), X.readingText(reading({ label: LABELS[l][0] })), l);
});

test("R2 locked with offers, after a tap on buy, and after payment: the same reading", () => {
  const paid = X.readingText(reading({}));
  assert.equal(X.readingText(reading({ locked: true, offer: true })), paid, "locked + offers");
  assert.equal(X.readingText(reading({ locked: true, offer: true, note: "ยังไม่เปิดขาย" })), paid, "the note after a tap");
  assert.equal(X.readingText(reading({ label: LABELS.th[1] })), paid, "after payment, opened");
});

test("R3 deep block and tester box left out; a new reading differs; the reading keeps its own words", () => {
  const a = X.readingText(reading({}));
  assert.equal(X.readingText(reading({ deep: "ชั้นลึก", beta: "ช่วงทดสอบ" })), a, "deep / beta");
  assert.notEqual(X.readingText(reading({ gist: "งานเดินหน้าได้ดี" })), a, "another gist");
  assert.notEqual(X.readingText(reading({ title: "ปีมะแม" })), a, "another title");
  assert.ok(a.includes("ปีมะเมีย") && a.includes("การงาน") && a.includes("ย่อลงให้เหลือเรื่องสำคัญ"), "title, heading and gist kept: " + a);
});

test("R4 the page's own nodes are not changed", () => {
  const el = reading({ offer: true, deep: "ชั้นลึก" }), before = el.textContent;
  X.readingText(el);
  assert.equal(el.textContent, before);
});

test("R5 the shipped switches stay off", () => {
  const cfg = fs.readFileSync(path.join(ROOT, "lensiq-config.js"), "utf8");
  for (const k of ["LENSIQ_UX_ON", "LENSIQ_FORTUNE_PAID"]) assert.ok(cfg.includes(`window.${k} = window.${k} === true;`), k);
});
