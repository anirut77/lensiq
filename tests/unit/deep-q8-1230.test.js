"use strict";
// tests/unit/deep-q8-1230.test.js - lane Q8 deep repair (owner entry 232), child of integ-deep-qa7-1229 a96e5d99.
// Locked before the data commit (~/LENSIQ-field/evals/deep-q8-1230/, evals-locks/deep-q8-1230.sha256). Ids, rules and digests only (data file: deep-q8-1230.data.json).
// Seven per-system repair builders' edits (restore to qa3 or rewrite) replace the same row ids (tools/deep-import.mjs --strict --partial --replace):
//   A1 every edited row is there, fields kept, status draft, row count unchanged (18964); the importer's own structure and text rules accept each row
//   A2 the 8 owner-QA'd rows (all langs) are unchanged; array lengths within the rules (deep_points 4-5, actions 2-3, hooks 2)
//   A3 banned patterns absent in the edited fields (cash-flow / money-order verbs, fortune absolutes, open-ended time_hint)
//   A4 restored fields equal the qa3 text (digest); the delivered rows pinned (digest)
//   A5 frame cap (more than 5 rows sharing one opening in a system/lang, qa/deep-frames-qa4-7.txt definition) measured over the fields that differ from qa3:
//      a report; frames still over are listed in data.over and may not grow and no new one may appear
//   A6 manifest / index follow the files; deep/ under the cap
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const DEEP = path.join(__dirname, "..", "..", "deep");
const json = p => JSON.parse(fs.readFileSync(path.join(DEEP, p), "utf8"));
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const short = s => crypto.createHash("sha256").update(s).digest("base64url").slice(0, 22);
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, "deep-q8-1230.data.json"), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
const ROWS = {};
for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
  for (const [iid, o] of Object.entries(json(f.replace(/\?.*$/, "")).items)) for (const [ori, r] of Object.entries(o)) ROWS[r.row_id] = { system, lang, area, item_id: iid, orientation: ori, ...r };
}
const KEYS = ["system", "lang", "area", "item_id", "orientation"];
const CASHFLOW = new RegExp(["โอน", "กันเงิน", "กันงบ", "กันค่า", "วงเงิน", "จัดสรร", "ตัดรายจ่าย", "ตัดงบ", "ลดรายจ่าย", "ตั้งงบ", "แบ่งเก็บ", "ยอดเก็บ",
  "ตั้งเพดาน", "กำหนดงบ", "แบ่งงบ", "ซองออม", "ยอดออม", "ตั้งเป้าหมายเก็บ", "ตั้งยอด", "กำหนดหมวดเงิน", "ตัดเงินอัตโนมัติ"].join("|"));
const ABSOLUTE = /\bguarantee[sd]?\b|\bfor sure\b|\bdefinitely\b|รับประกัน|แน่นอนว่า|ต้องรวย|ชัวร์|保证|一定会|肯定会/i;
const OPEN_END = /(^|\s)(หาก|ถ้า|เมื่อ|หรือ|และ|ที่)\s*$/; // a separate closing word; เข้าที่ / สัปดาห์ก่อน are finished phrases // ก่อน / หลัง left out: they also end a finished phrase
const ORDERS_EN = /\b(transfer|invest in|buy|wire|deposit)\b[^.]{0,20}\b(now|today|immediately)\b/i;

test("A1 edited rows are there, fields kept, importer rules accept them, row count unchanged", async () => {
  const ids = Object.keys(DATA.edited);
  assert.ok(ids.length > 2000);
  const imp = await import(path.join(__dirname, "..", "..", "tools", "deep-import.mjs"));
  const kb = imp.loadKB();
  for (const id of ids) {
    const r = ROWS[id];
    assert.ok(r, "missing " + id);
    assert.equal(r.status, "draft", id);
    assert.deepEqual(imp.structureRules(r, kb), [], id);
    for (const [f, t] of [["why", r.why], ...r.deep_points.map(t => ["deep", t]), ["time", r.time_hint], ...r.actions.map(t => ["action", t]), ...r.question_hooks.map(t => ["hook", t])]) {
      assert.ok(t.trim() === t && t.length > 0, id);
      assert.deepEqual(imp.textRules(f, t, r, kb).filter(x => !/^W/.test(x)), [], id + " " + f);
    }
  }
  assert.equal(Object.keys(ROWS).length, 18964); assert.equal(MAN.totals.rows, 18964);
});

test("A2 the 8 owner-QA'd rows are unchanged in every language; array lengths within the rules", () => {
  assert.equal(Object.keys(DATA.owner8).length, 24);
  for (const [id, d] of Object.entries(DATA.owner8)) {
    const r = ROWS[id];
    assert.equal(short(JSON.stringify({ why: r.why, deep_points: r.deep_points, time_hint: r.time_hint, actions: r.actions, question_hooks: r.question_hooks })), d, id);
    assert.ok(!(id in DATA.edited), "owner row edited " + id);
  }
  for (const id of Object.keys(DATA.edited)) {
    const r = ROWS[id];
    assert.ok(r.deep_points.length >= 4 && r.deep_points.length <= 5, id);
    assert.ok(r.actions.length >= 2 && r.actions.length <= 3, id);
    assert.equal(r.question_hooks.length, 2, id);
  }
});

test("A3 no cash-flow wording / absolutes in the edited elements that differ from qa3, no open-ended time_hint", () => {
  // elements equal to qa3 (restored or carried over) keep the wording the site had; only text new since qa3 is checked
  for (const [id, fl] of Object.entries(DATA.edited)) {
    const r = ROWS[id], fields = fl.split(",");
    for (const part of (DATA.scope[id] || "").split(",").filter(Boolean)) {
      const [f, ix] = part.split(":");
      if (!fields.includes(f)) continue;
      const vals = ix === undefined ? [r[f]] : ix.split(".").map(i => r[f][+i]);
      for (const t of vals) {
        assert.doesNotMatch(t, ABSOLUTE, id + " " + f);
        if (r.lang === "th" && (f === "actions" || f === "time_hint")) assert.doesNotMatch(t, CASHFLOW, id + " " + f);
        if (r.lang === "en" && (f === "actions" || f === "time_hint")) assert.doesNotMatch(t, ORDERS_EN, id + " " + f);
      }
    }
    if (fields.includes("time_hint") && r.lang === "th") assert.doesNotMatch(r.time_hint.trim(), OPEN_END, "time_hint ends open " + id);
  }
});

test("A4 restored fields equal the qa3 text; the delivered rows are pinned", () => {
  assert.ok(DATA.restore.length > 100);
  for (const [id, f, d] of DATA.restore) assert.equal(short(JSON.stringify(ROWS[id][f])), d, id + " " + f);
  const rowjson = r => JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => !KEYS.includes(k))));
  const dig = short(Object.keys(DATA.edited).map(k => k + "\0" + rowjson(ROWS[k])).sort().join("\n"));
  assert.equal(dig, DATA.delivered, "the delivered rows");
});

const frame = (t, lang) => {
  t = t.toLowerCase().replace(/\d+/g, "");
  if (lang === "en") return t.split(/\s+/).filter(Boolean).slice(0, 5).join(" ");
  if (lang === "zh") return [...t.replace(/[\s，。、,.；;：:！!？?“”"（）()—\-–]/g, "")].slice(0, 5).join("");
  return [...t.replace(/\s+/g, "")].slice(0, 24).join("");
};
test("A5 frame cap measured over the fields that differ from qa3: nothing grows, no new frame over 5 rows", () => {
  const by = {};
  for (const [id, spec] of Object.entries(DATA.scope)) {
    const r = ROWS[id];
    for (const part of spec.split(",")) {
      const [f, ix] = part.split(":");
      const vals = ix === undefined ? [r[f]] : ix.split(".").map(i => r[f][+i]);
      for (const t of vals) { const key = r.system + "|" + r.lang + "|" + frame(t, r.lang); (by[key] = by[key] || new Set()).add(id); }
    }
  }
  const over = Object.fromEntries(Object.entries(by).filter(([, s]) => s.size > 5).map(([k, s]) => [k, s.size]));
  const perSys = {};
  for (const k of Object.keys(over)) { const sl = k.split("|").slice(0, 2).join("/"); perSys[sl] = (perSys[sl] || 0) + 1; }
  console.log("frames still over 5 rows (system/lang: frames):", JSON.stringify(perSys));
  for (const k of Object.keys(over)) assert.ok(k in DATA.over, "new frame over the cap: " + k);
  for (const [k, n] of Object.entries(DATA.over)) assert.ok((over[k] || 0) <= n, "frame grew: " + k);
});

test("A6 manifest / index follow the files; deep/ under the cap", () => {
  let total = 0;
  for (const [s, S] of Object.entries(MAN.systems)) for (const [l, L] of Object.entries(S.langs)) for (const [a, f] of Object.entries(L.files)) {
    const b = fs.readFileSync(path.join(DEEP, f.path));
    total += b.length;
    assert.deepEqual([f.bytes, f.sha256], [b.length, sha(b)], f.path);
    assert.equal(INDEX.files[s][l][a], f.path + "?v=" + sha(b).slice(0, 12));
  }
  assert.equal(MAN.totals.bytes, total);
  const all = total + ["index.json", "manifest.json"].reduce((n, f) => n + fs.statSync(path.join(DEEP, f)).size, 0);
  assert.ok(all <= 37748736, "deep/ over the cap");
  assert.equal(MAN.import.rejected.length, 26); assert.equal(MAN.import.missing.length, 125);
});
