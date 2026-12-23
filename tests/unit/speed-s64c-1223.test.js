"use strict";
// tests/unit/speed-s64c-1223.test.js — FIXED TEST SET, slot S64c, locked with the S64b fix: the early period line before the language
// layer exists (browser run: html lang still th, LQI18N undefined) must not show Thai when the visitor chose English / Chinese.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "fortune-period.js"), "utf8");

function run({ search = "", stored = null }) {
  const el = { hidden: true, textContent: "", getAttribute() { return "draw"; } };
  const doc = { readyState: "loading", documentElement: { lang: "th" }, querySelectorAll: s => (/data-lq-period-none/.test(s) ? [el] : []), addEventListener() {} };
  const win = { document: doc, LENSIQ_FORTUNE_PERIOD: true, addEventListener() {}, Math, Date, location: { search },
    localStorage: { getItem: k => (k === "lq-lang" ? stored : null) } };
  win.window = win;
  vm.runInNewContext(SRC, win, { filename: "fortune-period.js" });
  return el;
}

test("language layer not up, visitor chose en / zh (URL or stored): hidden and empty", () => {
  for (const o of [{ search: "?lang=en" }, { search: "?x=1&lang=zh" }, { stored: "en" }, { stored: "zh" }]) {
    const e = run(o); assert.equal(e.hidden, true, JSON.stringify(o)); assert.equal(e.textContent, "", JSON.stringify(o));
  }
});

test("language layer not up, Thai or no choice: filled in Thai at once; ?lang= wins over the stored value", () => {
  for (const o of [{}, { search: "?lang=th" }, { stored: "th" }, { search: "?lang=th", stored: "en" }]) {
    const e = run(o); assert.equal(e.hidden, false, JSON.stringify(o)); assert.match(e.textContent, /[฀-๿]/, JSON.stringify(o));
  }
});
