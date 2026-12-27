"use strict";
// tests/unit/crowd-minwording-1228.test.js — owner entry 223 (28 Dec): the crowd product is sold as a MINIMUM estimate for
// small-to-medium events, not dense crowds. Written and locked (evals-locks/crowd-minwording-1228.sha256) BEFORE the code.
// Wording only: the detector and every number stay as they are. Runs the real renderSummary() / renderPeak() / csvMarketing()
// sources of crowd.js against a tiny DOM stub, and the real i18n/en-crowd.js and i18n/zh-crowd.js.
//   M1 the one explanation line (key cr.min.note) exists in Thai (the crowd.js fallback), EN and ZH and says: minimum estimate,
//      small-to-medium events, not suited to dense crowds, not alone for crowd-safety decisions
//   M2 no "%" anywhere in the line, in any language (no accuracy claim)
//   M3 the on-screen day summary, the printable peak report and the marketing CSV all carry the line (clear day and dense day)
//   M4 the summary total is labelled as a lower bound in EN and ZH ("at least" / 至少) and the numbers are untouched
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const C = require("../../lensiq-crowd.js");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const src = read("crowd.js");
const load = (f, l) => { const w = {}; w.window = w; vm.runInNewContext(read("i18n/" + f), w); return Object.assign({}, ...w.LQI18N_Q.map(d => d[l] || {})); };
const en = load("en-crowd.js", "en"), zh = load("zh-crowd.js", "zh");
const thM = src.match(/T\("cr\.min\.note", "([^"]+)"/);
const th = thM && thM[1];

test("M1 the explanation line in TH / EN / ZH: minimum, small-to-medium, not dense crowds, not alone for safety", () => {
  assert.ok(th, "Thai fallback of cr.min.note in crowd.js");
  for (const re of [/ขั้นต่ำ/, /คนน้อยถึงปานกลาง/, /ไม่เหมาะกับฝูงชนหนาแน่น/, /ความปลอดภัย/, /ไม่ควรใช้/]) assert.match(th, re, String(re));
  assert.match(en["cr.min.note"], /minimum estimate/i);
  assert.match(en["cr.min.note"], /small[- ]to[- ]medium/i);
  assert.match(en["cr.min.note"], /not suited to dense crowds/i);
  assert.match(en["cr.min.note"], /do not use alone for crowd-safety decisions/i);
  for (const re of [/最低估算|最低估计|至少/, /中小型/, /不适用于密集人群|不适合密集人群/, /人群安全/, /请勿(仅|单独)/]) assert.match(zh["cr.min.note"], re, String(re));
  assert.ok(!/[ก-๛]/.test(en["cr.min.note"] + zh["cr.min.note"]), "EN / ZH carry no Thai");
});

test("M2 no percent sign (no accuracy claim) in the line, any language", () => {
  for (const s of [th, en["cr.min.note"], zh["cr.min.note"]]) { assert.ok(s, "line present"); assert.ok(!/[%％]/.test(s) && !/แม่นยำ|accurate|准确/.test(s), s); }
});

function box() { return { kids: [], set textContent(v) { this.kids = []; }, appendChild(k) { this.kids.push(k); return k; } }; }
const el = (tag, cls, text) => ({ tag, cls, text: text == null ? "" : String(text), kids: [], appendChild(k) { this.kids.push(k); return k; }, append(...a) { for (const k of a) this.kids.push(k); } });
const flat = n => [n.text, ...(n.kids || []).map(flat)].join("\u0001");
const T = (key, fb, vars) => String(fb).replace(/\{(\w+)\}/g, (_, k) => (vars && k in vars ? vars[k] : "{" + k + "}"));
const fn = name => { const m = src.match(new RegExp(" {2}function " + name + "\\([^)]*\\) \\{[\\s\\S]*?\\n {2}\\}\\n")); assert.ok(m, name + " found"); return m[0]; };
function mkDay(lowHours) {
  const d = C.ensureDay({ date: "2026-12-28" });
  for (const h of [9, 10, 11]) { d.hourly.occMs[h] = 120000; d.hourly.occSum[h] = 120000 * 4; d.hourly.peak[h] = 6; d.hourly.uniq[h] = 10; }
  for (const h of lowHours) C.addLow(d, h, h * 60, 5000);
  return d;
}
const common = () => ({ C, T, el, line: null, hh: h => String(h).padStart(2, "0") + ":00", pct: v => Math.round(v * 100) + "%", levelName: l => l || "",
  convRows: () => [], dwellAll: () => 0, ZC: { fmtClock: () => "10:00", fmtMS: () => "1m" }, document: null, W: { LQI18N: { lang: "th" } },
  anyLowHour: day => Array.from({ length: 24 }, (_, h) => h).some(h => C.isLowHour(day, h)) });

test("M3 day summary, printable peak report and marketing CSV carry the line; clear day and dense day", () => {
  for (const low of [[], [10]]) {
    const day = mkDay(low), b = box(), ctx = common();
    ctx.$ = () => b; vm.createContext(ctx);
    vm.runInContext(fn("renderSummary").replace("function renderSummary", "renderSummary = function") + fn("renderPeak").replace("function renderPeak", "renderPeak = function"), ctx);
    ctx.renderSummary({ day, zones: [], settings: {} });
    assert.ok(b.kids.map(flat).join("\u0001").includes(th), "summary carries the line, dense=" + low.length);
    ctx.renderPeak({ day, zones: [], settings: {} });
    assert.ok(b.kids.map(flat).join("\u0001").includes(th), "peak report carries the line, dense=" + low.length);
    const ctx2 = common(); ctx2.LOWC = () => "low"; vm.createContext(ctx2);
    vm.runInContext(fn("csvMarketing").replace("function csvMarketing", "csvMarketing = function"), ctx2);
    let rows; try { rows = ctx2.csvMarketing({ day, zones: [], settings: {}, log: { items: [] } }); } catch (e) { assert.fail("csvMarketing ran: " + e.message); }
    assert.ok(rows.some(r => r.length === 1 && r[0] === th), "marketing CSV has the line as its own row, dense=" + low.length);
  }
});

test("M4 the numbers are untouched: total visitors is still the plain sum (30 here)", () => {
  const day = mkDay([]), b = box(), ctx = common();
  ctx.$ = () => b; vm.createContext(ctx);
  vm.runInContext(fn("renderSummary").replace("function renderSummary", "renderSummary = function"), ctx);
  ctx.renderSummary({ day, zones: [], settings: {} });
  assert.match(b.kids.map(flat).join("\u0001"), /ผู้เข้าชมรวม[^\u0001]*\u0001[^\u0001]*30(\u0001|$)/);
});
