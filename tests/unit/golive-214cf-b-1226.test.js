"use strict";
// tests/unit/golive-214cf-b-1226.test.js — FIXED TEST SET, slot golive 214cf-b (2026-12-26): restores the coverage the 214cf relocks narrowed (review of 0cc0311c),
// for the NEW behaviour, with exact measured counts instead of floors. Synthetic values only. Written and locked BEFORE any change.
//   B1 the old D1 walk adapted: across the reading corpus every offer is single-topic (one paid group) or full (two or more), never after a group in the page
//   B2 the old "offer only in an offerSafe group" rule: no offer is placed in a group any more, so offerSafe cannot gate one; the exact safe / not-safe split is pinned
//   B3 exact corpus counts (readings, readings with an offer, single-topic, full), so any drift fails loudly
//   B4 booth end (button, idle end, endCustomer) clears the picks of the customer; the picks of one purchase never carry over to a new one
//   B5 the lq-crisis withdraw removes every [data-lq-paid] node (the pick box sits in the panel), by source
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
for (const f of fs.readdirSync(path.join(ROOT, "i18n")).filter(f => /^(?:zh|en)-kb-.+\.js$/.test(f))) require(path.join(ROOT, "i18n", f));
const FA = require("../../fortune-ai.js");
const FS = require("../../fortune-straight.js");
const P = require("../../fortune-paid.js");
const NS = require("../../fortune-negstate.js");
const SAMPLES = require("../../lensiq-merit-seed.js");
const exportTool = () => import("../../tools/fortune-review-export.mjs");
const LANGS = ["th", "en", "zh"];
// relock16 (owner entry 214): a package with no price is not offered; test-only owner prices
globalThis.LENSIQ_OWNER_VALUES = { prices: { "single-topic": 49, "full-system": 99 } };
const on = (fn, plan) => { const a = globalThis.LENSIQ_FORTUNE_PAID, b = globalThis.LENSIQ_FORTUNE_PLAN; globalThis.LENSIQ_FORTUNE_PAID = true;
  globalThis.LENSIQ_FORTUNE_PLAN = !!plan; try { return fn(); } finally { globalThis.LENSIQ_FORTUNE_PAID = a; globalThis.LENSIQ_FORTUNE_PLAN = b; } };
const itemOf = (dom, it, l) => { try { return (l === "en" ? FA.en.item(dom, it) : l === "zh" ? FA.zh.item(dom, it) : it) || it; } catch (e) { return it; } };
const flat = x => (Array.isArray(x) ? x.flatMap(flat) : x && typeof x === "object" ? Object.values(x).flatMap(flat) : typeof x === "string" ? [x] : []);
function fragments(m, l) {
  m = String(m || "").trim();
  if (l === "zh") return m.split(/[，。；！？、：:]/).map(x => x.trim()).filter(x => x.length >= 8);
  if (l === "en") return m.split(/[,;:.!?]\s+|\s+(?:and|but|so|or)\s+/).map(x => x.trim().toLowerCase()).filter(x => x.length >= 25);
  return m.split(/\s+/).filter(x => x.length >= 14);
}
const has = (t, q, l) => (l === "en" ? String(t).toLowerCase().includes(q) : String(t).includes(q));
const PLACEMENT = /^(?:dir|rec|room|photo|year|month)\./;
const isCaut = (it, st) => it.tone === "caution" || it.polarity === "challenge" || (st && FA.straight.LABEL_NEG.test(String(it.label || "")));
// relock16 (owner entry 214): the position walk after a caution (its caution leads and the read-more plan) went with the per-group offer

let CORPUS = null;
async function corpus() {
  if (CORPUS) return CORPUS;
  const X = await exportTool();
  const out = [];
  for (const d of X.DOMAINS) for (const lang of LANGS) for (const straight of [false, true]) {
    const r = X.lcg(51515 + X.DOMAINS.indexOf(d) * 53 + (straight ? 23 : 0) + LANGS.indexOf(lang) * 1009);
    let got = 0;
    for (let i = 0; i < 300 && got < 24; i++) {
      let f; try { f = X.factsFor(d, i + 80000, r); } catch (e) { continue; }
      const res = FA.compose(f, { seed: 41000 + i * 19, lang, straight });
      if (!res || res.crisis || !(res.sections || []).length) continue;
      got++;
      const dom = f.domain || d, risk = [];
      for (const it of f.items || []) {
        const ms = (itemOf(dom, it, lang) || {}).meanings || {};
        if (isCaut(it, straight) || (dom === "fengshui" && PLACEMENT.test(String(it.id || "")))) risk.push(...Object.values(ms).flatMap(flat));
        else risk.push(...[].concat(ms.advice || []));
        const na = NS.of(dom, it); if (na) for (const a of na) risk.push(...[].concat(ms[a] || []));
      }
      for (const k of ["luckyColors", "directions", "energyWords", "tips"]) risk.push(...flat((f.extras || {})[k]));
      risk.push(...((res.plan && res.plan.items) || []).map(x => String(x.t || "")));
      out.push({ d, dom, lang, straight, f, res, risk: [...new Set(risk.flatMap(m => fragments(m, lang)))] });
    }
  }
  CORPUS = out;
  return out;
}


const SRC = fs.readFileSync(path.join(ROOT, "fortune-paid.js"), "utf8");
const COUNTS = { readings: 2160, withOffer: 2040, single: 258, full: 1782, singleSafe: 199, singleNotSafe: 59 };

async function walk() {
  const C = await corpus(), out = { readings: C.length, withOffer: 0, single: 0, full: 0, other: 0, singleSafe: 0, singleNotSafe: 0, bad: [] };
  for (const x of C) {
    const sp = on(() => P.split(x.res, { lang: x.lang, straight: x.straight }));
    const os = on(() => P.offers(sp, x.lang, {})), paid = sp.groups.filter(g => g.paid.length);
    if (os.length) out.withOffer++;
    for (const o of os) {
      if (o.plan === "single-topic") {
        out.single++;
        const g = sp.groups.find(gg => gg.id === o.group);
        if (paid.length !== 1 || !g || g !== paid[0]) out.bad.push(`${x.d} ${x.lang}: single-topic not on the one paid group`);
        if (g && g.offerSafe) out.singleSafe++; else out.singleNotSafe++;
      } else if (o.plan === "full") { out.full++; if (paid.length < 2) out.bad.push(`${x.d} ${x.lang}: full with ${paid.length} paid group(s)`); }
      else { out.other++; out.bad.push(`${x.d} ${x.lang}: plan ${o.plan}`); }
    }
    if (paid.length && !os.length) out.bad.push(`${x.d} ${x.lang}: a paid reading with no offer`);
    if (os.filter(o => o.plan === "single-topic").length + os.filter(o => o.plan === "full").length !== (paid.length ? 1 : 0)) out.bad.push(`${x.d} ${x.lang}: not exactly one of single-topic / full`);
  }
  return out;
}
let W = null;
const walked = async () => W || (W = await walk());

test("B1 old D1 walk, new offers: every offer is single-topic (one paid group) or full (two or more); none is placed after a group in the page", async () => {
  const w = await walked();
  assert.equal(w.bad.length, 0, w.bad.slice(0, 20).join("\n"));
  assert.equal(w.other, 0);
  // where an offer can sit: only inside the page panel, which is added at the end of the reading (before the help line), never inside a group
  assert.equal((SRC.match(/offerEl\(doc, o, l\)/g) || []).length, 1, "one place builds offer elements");
  const pan = SRC.slice(SRC.indexOf("function panelFor"), SRC.indexOf("function sourcesEl"));
  assert.ok(/for \(const o of all\) panel\.appendChild\(offerEl\(doc, o, l\)\)/.test(pan), "offers go into the panel");
  assert.ok(/container\.insertBefore\(panel, help\); else container\.appendChild\(panel\)/.test(pan), "the panel goes at the end of the reading");
  const dec = SRC.slice(SRC.indexOf("function decorate"), SRC.indexOf("panelFor(doc, container, l);\n    funnel"));
  assert.ok(!/offerEl\(|insertAdjacent|\.after\(|\.before\(|\bsec\.append/.test(dec), "decorate puts no offer next to a group");
  assert.ok(!/find\(o => o\.plan === "group"\)/.test(SRC), "no group offer is appended after a group");
});

test("B2 offerSafe no longer gates an offer (no offer sits in a group); the exact split on the corpus is pinned", async () => {
  const w = await walked();
  assert.equal(w.singleSafe, COUNTS.singleSafe, "single-topic offers whose group ends in a neutral part");
  assert.equal(w.singleNotSafe, COUNTS.singleNotSafe, "single-topic offers whose group ends in a caution / guidance part: placed in the panel, not after that part");
  assert.equal(w.singleSafe + w.singleNotSafe, w.single);
  assert.ok(/offerSafe = g\.paid\.length > 0/.test(SRC), "offerSafe is still computed");
  assert.ok(!/offerSafe/.test(SRC.slice(SRC.indexOf("function offers"), SRC.indexOf("function allowed"))), "offers() does not read offerSafe: it cannot place an offer in a group");
});

test("B3 exact corpus counts: readings, readings with an offer, single-topic offers, full offers", async () => {
  const w = await walked();
  assert.equal(w.readings, COUNTS.readings, "readings");
  assert.equal(w.withOffer, COUNTS.withOffer, "readings with an offer");
  assert.equal(w.single, COUNTS.single, "single-topic offers");
  assert.equal(w.full, COUNTS.full, "full offers");
  assert.equal(w.single + w.full, w.withOffer, "one offer per paid reading");
});

function memStore() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, _m: m };
}
const KEY = "lq-pay-unlock", PICKS = "lq-pay-picks";
function booth() {
  const U = require("../../lensiq-pay-unlock.js"), w = { t: 1_000_000_000_000 }, st = memStore();
  const S = U.makeStore({ storage: st, now: () => w.t, hours: 24, on: () => true });
  const B = U.makeBooth({ storage: st, now: () => w.t, idle: () => 60000, on: () => true });
  return { U, w, st, S, B };
}

test("B4 booth: end() and the idle end clear the picks with the unlock; a new purchase starts with no picks", () => {
  assert.equal(require("../../lensiq-pay-unlock.js").PICKS_KEY, PICKS);
  const a = booth();
  a.S.unlock("bundle-3", "staff"); assert.equal(a.S.pick("bundle-3", "zodiac"), "ok"); assert.equal(a.S.pick("bundle-3", "iching"), "ok");
  assert.ok(a.st.getItem(PICKS), "picks stored"); assert.equal(a.S.isPicked("zodiac"), true);
  assert.equal(a.B.end(), true);
  assert.equal(a.st.getItem(PICKS), null, "end() removed the picks"); assert.equal(a.st.getItem(KEY), null);
  assert.equal(a.S.isPicked("zodiac"), false); assert.equal(a.S.picksLeft("bundle-3"), 0);
  a.S.unlock("bundle-3", "staff"); assert.equal(a.S.picksLeft("bundle-3"), 3, "the next customer starts with 3 left");
  const b = booth();
  b.S.unlock("single-topic", "staff"); assert.equal(b.S.pick("single-topic", "zodiac"), "ok");
  b.w.t += 60000; assert.equal(b.B.check(), true, "idle end");
  assert.equal(b.st.getItem(PICKS), null, "the idle end removed the picks"); assert.equal(b.S.isPicked("zodiac"), false);
  const c = booth();
  c.S.unlock("tourist", "staff"); assert.equal(c.S.pick("tourist", "zodiac"), "ok");
  c.w.t += 5000; c.S.unlock("tourist", "staff"); // a new purchase: a new stamp
  assert.equal(c.S.isPicked("zodiac"), false, "picks of the earlier purchase do not carry over");
  assert.equal(c.S.picksLeft("tourist"), 3);
  // not a booth (switch off in the booth object): nothing is removed
  const d = booth(); d.S.unlock("bundle-3", "staff"); d.S.pick("bundle-3", "zodiac");
  const off = d.U.makeBooth({ storage: d.st, now: () => d.w.t, idle: () => 60000, on: () => false });
  assert.equal(off.end(), false); assert.ok(d.st.getItem(PICKS), "off: picks stay");
});

test("B4b endCustomer (the page hook) clears the picks too", () => {
  const U = require("../../lensiq-pay-unlock.js"), src = fs.readFileSync(path.join(ROOT, "lensiq-pay-unlock.js"), "utf8");
  assert.ok(/const endCustomer = \(\) => \{ if \(booth\) booth\.end\(\); \};/.test(src), "endCustomer ends through the booth end (which clears the picks)");
  assert.equal(typeof U.endCustomer, "function");
});

test("B5 the lq-crisis withdraw removes every paid node, and the pick box is inside the panel that carries data-lq-paid", () => {
  assert.ok(/addEventListener\("lq-crisis", withdraw\)/.test(SRC), "withdraw is bound to lq-crisis");
  const wd = SRC.slice(SRC.indexOf("function withdraw"), SRC.indexOf("const HOOK"));
  assert.ok(/restore\(rec\)/.test(wd) && /querySelectorAll\("\[data-lq-paid\]"\)/.test(wd) && /\.remove\(\)/.test(wd), "withdraw removes [data-lq-paid]");
  const pan = SRC.slice(SRC.indexOf("function panelFor"), SRC.indexOf("function sourcesEl"));
  assert.ok(/panel\.setAttribute\("data-lq-paid", ""\)/.test(pan) && /panel\.appendChild\(pk\)/.test(pan), "the pick box is a child of the paid panel");
});
