// tests/unit/small-1214.test.js — small fixes batch (owner entries 111 + 112, slot S2, branch small-1214). Written and locked
// BEFORE the product changes (~/LENSIQ-field/evals/small-1214/).
//   V  parked 56: lensiq-i18n.js and fortune-share-card.js got real fixes in e535790e without a ?v bump, so a returning visitor
//      may keep the old copies. nav.js BYTES stay as they are (the K3P pin guards them); only ?v numbers move:
//      V1 lensiq-i18n.js (and i18n/zh-common.js) are fetched with nav.js's own ?v when a page has no tag of its own: every page
//         loads nav.js with ONE ?v, above 46; every direct lensiq-i18n.js / i18n/zh-common.js tag or preload uses that same ?v;
//         the page generators (tools/cat-pages.mjs, tools/promo-meta.mjs) write that same nav.js ?v
//      V2 fortune-share-card.js is fetched with fortune-share.js's ?v: the fortune-share loader (fortune-notice.js and its
//         embedded copy in fortune-read.js) fetches fortune-share.js above ?v=29, the same number in both
//      V3 the two loader hosts changed, so their own ?v moved too: fortune-read.js above 54 and fortune-notice.js above 30,
//         one ?v per script on every page
//   X  parked 59: the exam CSV keeps its ISO-with-offset time column and ADDS columns at the end of each row (board.csv labels
//      "extra": [[header, cell(time)], ...]); without "extra" the CSV is byte-for-byte what it was (with or without the clip column)
//   D  parked 60 D: importing a file whose profile change times do not count (LQExam okTime) says so: parseFile reports how many
//      were left out (ptIgnored); a file without such times has no ptIgnored; the dashboard text exists in TH / EN / ZH
//   C  parked 60 C: the text that tells a device that another device did not use its change exists in TH / EN / ZH
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const PAGES = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));
const THAI = /[฀-๿]/;
/** every ?v number of a script name in a text (src= / href= / string literals) */
const vs = (text, name) => [...text.matchAll(new RegExp("(?:^|[\"'/])" + name.replace(/[.]/g, "\\.") + "\\?v=(\\d+)", "g"))].map(m => +m[1]);
const allV = name => { const out = new Map(); for (const p of PAGES) for (const v of vs(SRC(p), name)) out.set(v, (out.get(v) || []).concat(p)); return out; };

test("V1 one nav.js ?v above 46 on every page; lensiq-i18n.js / zh-common.js tags and preloads use it; the generators too", () => {
  const nav = allV("nav.js");
  assert.equal(nav.size, 1, "one nav.js ?v across pages: " + [...nav.keys()].join(", "));
  const N = [...nav.keys()][0];
  assert.ok(N > 46, "nav.js ?v moved above 46 (lensiq-i18n.js changed in e535790e): " + N);
  assert.ok(nav.get(N).length >= 70, "nav.js ?v found on " + nav.get(N).length + " pages");
  for (const name of ["lensiq-i18n.js", "zh-common.js"]) {
    const m = allV(name);
    assert.ok(m.size >= 1, name + " has direct tags or preloads on some pages");
    for (const [v, ps] of m) assert.equal(v, N, name + "?v=" + v + " on " + ps.slice(0, 4).join(", ") + " must follow nav.js ?v=" + N);
  }
  for (const t of ["tools/cat-pages.mjs", "tools/promo-meta.mjs"]) {
    const v = vs(SRC(t), "nav.js");
    assert.ok(v.length >= 1 && v.every(x => x === N), t + " writes nav.js ?v=" + N + ": " + v.join(","));
  }
  // nav.js itself still asks for lensiq-i18n.js with its own query (the route this bump relies on)
  assert.match(SRC("nav.js"), /\["lensiq-i18n\.js", !window\.LQI18N\]/);
  assert.match(SRC("nav.js"), /sc\.src = f\[0\] \+ q;/);
});

test("V2 the fortune-share loader fetches fortune-share.js above ?v=29 (the card follows it), same number in both hosts", () => {
  const block = s => (/\/\* BEGIN fortune-share loader \*\/[\s\S]*?\/\* END fortune-share loader \*\//.exec(s) || [""])[0];
  const a = block(SRC("fortune-notice.js")), b = block(SRC("fortune-read.js"));
  assert.ok(a && a === b, "fortune-read.js still embeds the loader of fortune-notice.js byte for byte");
  const v = vs(a, "fortune-share.js");
  assert.equal(v.length, 1, "one fortune-share.js ?v in the loader");
  assert.ok(v[0] > 29, "fortune-share.js ?v above 29 (fortune-share-card.js changed in e535790e): " + v[0]);
  // the card URL still takes fortune-share.js's ?v
  assert.match(SRC("fortune-share.js"), /s\.src = "fortune-share-card\.js" \+ \(v \? "\?v=" \+ v\[1\] : ""\)/);
});

test("V3 fortune-read.js above ?v=54 and fortune-notice.js above ?v=30, one ?v per script on every page", () => {
  for (const [name, old] of [["fortune-read.js", 54], ["fortune-notice.js", 30]]) {
    const m = allV(name);
    assert.equal(m.size, 1, "one " + name + " ?v across pages: " + [...m.keys()].join(", "));
    const v = [...m.keys()][0];
    assert.ok(v > old, name + " ?v above " + old + ": " + v);
  }
});

const E = require("../../lensiq-exam.js");
function sampleBoard(withClip) {
  const b = E.createBoard({ room: "R1" }), node = "nodeaaaa0001";
  b.ingest({ v: 1, type: "ev", room: "R1", node, src: "hall", seat: "4", sig: "phone", lvl: "check", t: 1000, id: "e1-aa" }, 1000);
  b.ingest({ v: 1, type: "ev", room: "R1", node, src: "hall", seat: "3", sig: "extra", lvl: "check", t: 2000, id: "e2-aa" }, 2000);
  if (withClip) b.ingest({ v: 1, type: "clip", room: "R1", node, src: "hall", seat: "4", t: 1100, id: "e1-aa", st: "kept" }, 1100);
  return b;
}

test("X board.csv: 'extra' columns are added at the end of every row; without them the CSV is unchanged", () => {
  for (const clip of [false, true]) {
    const b = sampleBoard(clip), L = { time: t => "T" + t };
    const before = b.csv(L);
    const rowsA = before.slice(1).split("\r\n").map(r => r.split(","));
    const ext = b.csv(Object.assign({}, L, { extra: [["Date", t => "D" + t], ["Clock", t => "C" + t]] }));
    const rowsB = ext.slice(1).split("\r\n").map(r => r.split(","));
    assert.equal(rowsB.length, rowsA.length, "same rows");
    rowsB.forEach((r, i) => {
      assert.deepEqual(r.slice(0, rowsA[i].length), rowsA[i], "the original columns are unchanged, in place (clip " + clip + ")");
      assert.equal(r.length, rowsA[i].length + 2, "two columns added");
    });
    assert.deepEqual(rowsB[0].slice(-2), ["Date", "Clock"], "headers at the end");
    rowsB.slice(1).forEach(r => { const t = r[0].slice(1); assert.deepEqual(r.slice(-2), ["D" + t, "C" + t], "cells from the row's own time"); });
    assert.equal(b.csv(Object.assign({}, L, { extra: [] })), before, "an empty extra list changes nothing");
  }
});

function link() {
  const ctx = { self: { LQExam: E } };
  vm.runInNewContext(SRC("exam-link.js"), ctx, { filename: "exam-link.js" });
  return ctx.self.LQExamLink;
}

test("D parseFile reports profile change times that do not count (ptIgnored); the message itself is kept", () => {
  const Lk = link(), now = Date.now();
  const prof = (pt) => ({ v: 1, type: "prof", room: "R1", t: now, profiles: { 3: { breaks: true } }, pt });
  const ev = { v: 1, type: "ev", room: "R1", node: "nodeaaaa0001", src: "hall", seat: "4", sig: "phone", lvl: "check", t: now };
  const bad = Lk.parseFile(JSON.stringify({ format: "lensiq-exam", v: 1, msgs: [ev, prof({ 3: now + 3600000, 4: now - 1000 }), prof({ 5: now + 7200000 })] }));
  assert.equal(bad.msgs.length, 3, "all three messages kept");
  assert.equal(bad.ptIgnored, 2, "two change times left out");
  const good = Lk.parseFile(JSON.stringify([ev, prof({ 3: now - 1000 })]));
  assert.equal(good.msgs.length, 2);
  assert.ok(!good.ptIgnored, "no ptIgnored when every time counts");
  assert.equal(Lk.parseFile("not json").rejected, 1, "a broken file still says so");
});

test("C / D the new dashboard texts exist in TH (code), EN and ZH; EN / ZH without Thai", () => {
  const db = SRC("exam-dashboard.js"), en = SRC("i18n/en-exam.js"), zh = SRC("i18n/zh-exam.js");
  for (const key of ["exam.db.clockNotUsed", "exam.db.fileClock"]) {
    const th = new RegExp('T\\("' + key.replace(/\./g, "\\.") + '", "([^"]+)"').exec(db);
    assert.ok(th && THAI.test(th[1]), key + " has a Thai text in exam-dashboard.js");
    for (const [name, d] of [["en", en], ["zh", zh]]) {
      const m = new RegExp('"' + key.replace(/\./g, "\\.") + '": "([^"]+)"').exec(d);
      assert.ok(m && m[1].length > 10 && !THAI.test(m[1]), key + " in " + name + " without Thai");
    }
  }
});
