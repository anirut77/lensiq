// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/speed-s65-1223/relock93/REASON.txt
"use strict";
// tests/unit/speed-s65-1223.test.js — FIXED TEST SET, slot S65 (owner entry 202, 2026-12-23), written before the fix.
// EN late language pack: on an English fortune page lensiq-i18n.js loads the English siblings (en-common, en-fortune,
// en-fortune-<page>, en-kb-<page>) in one wave after DOMContentLoaded. i18n/en-fortune.js runs before en-kb-<page>.js and
// used to insert the "readings are in Thai or Chinese" note (.lq-lang-note) at once, then hide it ~0.3 s later when the
// language layer's lq-lang event came: the note became the LCP element (2.7-3.7 s) and added ~0.34 CLS (S64 report).
// Rules kept here:
//   A  English visitor, script run (and DOMContentLoaded) before lq-lang: no note is inserted, reading blocks are still marked
//   B  lq-lang with English reading data loaded: no note, nothing inserted
//   C  lq-lang when an en-kb file failed (no FORTUNE_EN items): the note IS shown (the honest fallback stays)
//   D  back to Thai: an existing note is hidden; a page without zh-kb data never shows it
//   E  nav.js and lensiq-i18n.js are not changed by this slot (sha256 equal to main 618bc8b7)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const SRC = read("i18n/en-fortune.js");
const NAV_SHA = "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e";
const I18N_SHA = "d74615120907a10c82320eb8ed34ebdbf0b157ed97550459dba5cee3ddd15bcc";

function el(tag, cls) {
  return {
    tagName: tag, className: cls || "", hidden: false, attrs: {}, children: [], classList: { contains: c => (cls || "").split(" ").includes(c) },
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, hasAttribute(k) { return k in this.attrs; },
    removeAttribute(k) { delete this.attrs[k]; }, addEventListener() {}, closest() { return null; },
    querySelector() { return { textContent: "" }; }, querySelectorAll() { return []; }, textContent: ""
  };
}

function page({ lang = "en", readyState = "interactive", kbTags = 1, enLoaded = false } = {}) {
  const inserted = [], winL = {}, docL = {};
  const lead = el("P", "lead"), h1 = el("H1");
  h1.nextElementSibling = lead;
  lead.insertAdjacentElement = (pos, n) => { inserted.push(n); };
  h1.insertAdjacentElement = lead.insertAdjacentElement;
  const doc = {
    readyState, body: el("BODY"), head: { appendChild() {} },
    createElement: t => el(t.toUpperCase()),
    addEventListener: (k, f) => { (docL[k] = docL[k] || []).push(f); },
    querySelector: s => (s === "main h1" ? h1 : null),
    querySelectorAll: s => (/zh-kb-/.test(s) ? Array.from({ length: kbTags }, () => ({})) : [])
  };
  const win = {
    document: doc, LQI18N: { lang, t: k => k, add() {} }, LQI18N_RTX: { config() {} },
    addEventListener: (k, f) => { (winL[k] = winL[k] || []).push(f); },
    FORTUNE_EN: enLoaded ? { horoscope: { items: {} } } : undefined
  };
  win.window = win;
  vm.runInNewContext(SRC, win, { filename: "en-fortune.js" });
  const fire = (on, type) => (on[type] || []).forEach(f => f({ type, detail: { lang: win.LQI18N.lang } }));
  return { win, doc, inserted, lq: () => fire(winL, "lq-lang"), dcl: () => fire(docL, "DOMContentLoaded") };
}

test("A: English visitor, en-fortune.js runs before en-kb-*.js: no note inserted at script run or DOMContentLoaded", () => {
  const p = page({ readyState: "interactive" });
  assert.equal(p.inserted.length, 0, "inserted at script run");
  const q = page({ readyState: "loading" });
  q.dcl();
  assert.equal(q.inserted.length, 0, "inserted at DOMContentLoaded");
});

test("B: lq-lang after the English reading data loaded: no note", () => {
  const p = page();
  p.win.FORTUNE_EN = { horoscope: { items: {} } };
  p.lq();
  assert.equal(p.inserted.length, 0);
});

test("C: lq-lang when en-kb failed to load: the note is shown under the heading", () => {
  const p = page();
  p.lq();
  assert.equal(p.inserted.length, 1);
  assert.equal(p.inserted[0].className, "lq-lang-note");
  assert.equal(p.inserted[0].hidden, false);
});

test("D: back to Thai hides the note; a page without zh-kb data never shows it", () => {
  const p = page();
  p.lq();
  p.win.LQI18N.lang = "th";
  p.lq();
  assert.equal(p.inserted[0].hidden, true);
  const q = page({ kbTags: 0 });
  q.lq();
  assert.equal(q.inserted.length, 0);
});

test("E: nav.js and lensiq-i18n.js bytes unchanged by S65", () => {
  const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
  assert.equal(sha("nav.js"), NAV_SHA, "nav.js");
  assert.equal(sha("lensiq-i18n.js"), I18N_SHA, "lensiq-i18n.js");
});
