"use strict";
// tests/unit/speed-s64b-1223.test.js — FIXED TEST SET, slot S64b (Fable review of ddc919a2), written and locked BEFORE the code change.
// Browser check (tarot / dream ?beta=1, EN and ZH): the no-method line first showed the Thai phrase (language not yet known at
// script run, or LQI18N.lang already "th" at DOMContentLoaded while the page language is zh), then the English / Chinese one.
// Rule: the line is filled only when the language is settled (page <html lang> and LQI18N.lang agree); otherwise it stays hidden
// and the lq-lang pass fills it. Thai and the switch are unchanged. Also: lensiq-ux-biz.js DEPS.period names fortune-period.js ?v=7.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const TH = /[฀-๿]/;

function sandbox({ htmlLang, i18nLang, readyState = "loading" }) {
  const el = { hidden: true, textContent: "", getAttribute() { return "draw"; } };
  const h = { dcl: [], win: {} };
  const doc = { readyState, documentElement: { lang: htmlLang }, querySelectorAll: s => (/data-lq-period-none/.test(s) ? [el] : []),
    addEventListener: (t, f) => { if (t === "DOMContentLoaded") h.dcl.push(f); } };
  const win = { document: doc, LENSIQ_FORTUNE_PERIOD: true, addEventListener: (t, f) => { h.win[t] = f; }, Math, Date };
  if (i18nLang) win.LQI18N = { lang: i18nLang };
  win.window = win;
  vm.runInNewContext(read("fortune-period.js"), win, { filename: "fortune-period.js" });
  return { el, h, win, doc };
}

test("1 EN page, language layer not up yet: stays hidden and empty (no Thai flash), then lq-lang fills English", () => {
  const s = sandbox({ htmlLang: "en", i18nLang: null });
  assert.equal(s.el.hidden, true); assert.equal(s.el.textContent, "");
  s.win.LQI18N = { lang: "en" }; s.h.win["lq-lang"]();
  assert.equal(s.el.hidden, false); assert.ok(s.el.textContent && !TH.test(s.el.textContent) && !/[一-鿿]/.test(s.el.textContent));
});

test("2 ZH page while LQI18N.lang is still th (DOMContentLoaded): never shows Thai; lq-lang then fills Chinese", () => {
  const s = sandbox({ htmlLang: "zh-Hans", i18nLang: "th" });
  assert.equal(s.el.hidden, true); assert.equal(s.el.textContent, "");
  s.h.dcl.forEach(f => f());
  assert.equal(s.el.hidden, true); assert.equal(s.el.textContent, "");
  s.win.LQI18N.lang = "zh"; s.h.win["lq-lang"]();
  assert.equal(s.el.hidden, false); assert.ok(/[一-鿿]/.test(s.el.textContent) && !TH.test(s.el.textContent));
});

test("3 EN / ZH page with the language settled at script run: filled at once in that language", () => {
  const en = sandbox({ htmlLang: "en", i18nLang: "en" });
  assert.equal(en.el.hidden, false); assert.ok(!TH.test(en.el.textContent) && en.el.textContent.length > 10);
  const zh = sandbox({ htmlLang: "zh-Hans", i18nLang: "zh" });
  assert.equal(zh.el.hidden, false); assert.ok(/[一-鿿]/.test(zh.el.textContent));
});

test("4 Thai page (with or without the language layer): filled at once in Thai, as locked in speed-s64-1223", () => {
  for (const i of [null, "th"]) { const s = sandbox({ htmlLang: "th", i18nLang: i }); assert.equal(s.el.hidden, false); assert.ok(TH.test(s.el.textContent)); }
});

test("5 lensiq-ux-biz.js lazy dependency names fortune-period.js?v=7 (its own ?v=1 stays)", () => {
  assert.match(read("lensiq-ux-biz.js"), /period: "fortune-period\.js\?v=7"/);
  assert.match(read("lensiq-ux.js"), /"lensiq-ux-biz\.js\?v=1"/);
});
