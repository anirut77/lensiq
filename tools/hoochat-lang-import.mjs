#!/usr/bin/env node
// tools/hoochat-lang-import.mjs — adds the owner / CTO-checked English and Chinese phrasings (owner entry 171, slot S39f) to the หมอฮู้
// bank v2 (docs/HOOCHAT-BANK-V2.md) as "phrasings_en" / "phrasings_zh" of EXISTING ordinary intents. Nothing else in the bank changes:
// answers, topics, labels, keywords, Thai phrasings, statuses and the order of every line stay byte-for-byte; an intent line only gets
// the two fields appended at its end (replaced when already there).
// Input: <src>/<topic>.<en|zh>.jsonl, one {"topic", "intent", "lang", "phrasings": [...]} per line ("intent" with or without the
// "<topic>." prefix). Each phrasing is kept or dropped for ONE reason (the first that applies, in this order):
//   format           not JSON, other keys, not strings, topic / lang not the file's
//   testset          equal to, or a near-duplicate (>= NEAR, character 2/3-gram Dice) of, ANY line of the locked testset(s) given with
//                    --testset (comma list): a testset is never trained on
//   unknown-intent   no such intent in the bank (or not in that topic)
//   sensitive-intent a sensitive / care intent: its routes are the fixed ones (crisis, distress, harm, lifespan, gambling), never phrasings
//   empty / too-long blank, or over 80 characters (the schema's phrasing limit)
//   script           Thai letters in it; an English row without a Latin letter or with Chinese; a Chinese row without a Chinese character
//   pii              tools/pii-scan.mjs finds personal data, or a run of 6+ digits (phone-shaped)
//   banned           a banned-word group of the module's bank rules (hoochat-bank.js: BANNED, STOCK) or a brand name
//   batch-duplicate  equal to, or a near-duplicate of, an earlier kept phrasing of the SAME intent and language
//   conflict         a near-duplicate of a kept phrasing of ANOTHER intent in the same language (it would blur two intents; both stay
//                    out of that intent only for the later one)
//   (repaired: a row whose "topic" is its own intent name, a known slip of the source, is read as the file's topic and counted)
//   over-limit       past 200 phrasings of one intent and language (the schema's limit)
// Prints ids and counts only, never phrasing text. Never reads _bad/ or _redo-*; no network.
//   node tools/hoochat-lang-import.mjs --src <lang folder> --bank <the module's bank-v2 folder> --testset <locked testset.jsonl>[,...] [--write] [--json]
// Tests: tests/unit/hoochat-lang-import-1218.test.js.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { allowedPath } from "./hoochat-eval.mjs";
import { gramSet, dice, NEAR, MAX_LEN, MAX_PHRASINGS, BRANDS } from "./hoochat-phrasings-import.mjs";
import { scanText } from "./pii-scan.mjs";
import { RENAME } from "./hoochat-bank-v2-convert.mjs";

const require = createRequire(import.meta.url);
const HOO = resolve(new URL("../hoochat", import.meta.url).pathname);
const M = require(join(HOO, "hoochat-match.js")), B = require(join(HOO, "hoochat-bank.js"));
export const LANGS = ["en", "zh"];
export const REASONS = ["format", "testset", "unknown-intent", "sensitive-intent", "empty", "too-long", "script", "pii", "banned",
  "batch-duplicate", "conflict", "over-limit"];
const THAI = /[฀-๿]/, CJK = /[㐀-鿿]/, LATIN = /[a-z]/i;
const prep = text => { const n = M.normalize(text); return { n: n.replace(/\s+/g, ""), g: gramSet(n) }; };
const best = (p, list) => { let top = 0; for (const q of list) { const s = q.n === p.n ? 1 : dice(p.g, q.g); if (s > top) top = s; if (top >= 1) break; } return top; };

/** the reason a phrasing text alone is dropped, or null @param {string} p @param {string} lang */
export function textReason(p, lang) {
  if (typeof p !== "string" || !p.trim()) return "empty";
  if (p.length > MAX_LEN) return "too-long";
  if (THAI.test(p) || (lang === "en" ? !LATIN.test(p) || CJK.test(p) : !CJK.test(p))) return "script";
  if (scanText(p, "phrasing").length || /\d{6,}|\d{3}[\s.-]\d{3}[\s.-]?\d{3,4}/.test(p)) return "pii";
  if (B.BANNED.some(re => re.test(p) || re.test(p.replace(/\s+/g, ""))) || B.STOCK.test(p) || BRANDS.test(p)) return "banned";
  return null;
}

/**
 * Check the files. files = [{name: "<topic>.<lang>.jsonl", text}], bankTexts = the bank's jsonl texts, testTexts = testset lines' text.
 * Returns {kept: {id: {en: [], zh: []}}, dropped: [{file, line, reason, intent?}], counts: {reason: n}, perIntent: {id: {en, zh}}}.
 * @param {{files: {name: string, text: string}[], bankTexts: string[], testTexts: string[], near?: number}} o
 */
export function checkLang(o) {
  const near = o.near ?? NEAR;
  const intents = new Map(M.parseBank(o.bankTexts).intents.map(x => [x.id, x]));
  const test = (o.testTexts || []).map(prep);
  const kept = {}, keptPrep = { en: [], zh: [] }, dropped = [], counts = Object.fromEntries(REASONS.map(r => [r, 0]));
  let repaired = 0;
  const drop = (file, line, reason, intent) => { counts[reason]++; dropped.push(intent ? { file, line, reason, intent } : { file, line, reason }); };
  for (const f of [...o.files].sort((a, b) => a.name.localeCompare(b.name))) {
    const m = /^([a-z_]+)\.(en|zh)\.jsonl$/.exec(f.name);
    if (!m) { drop(f.name, 0, "format"); continue; }
    const [, topic, lang] = m;
    String(f.text).split(/\r?\n/).forEach((l, i) => {
      if (!l.trim()) return;
      let r;
      try { r = JSON.parse(l); } catch { drop(f.name, i + 1, "format"); return; }
      // a known slip of the source: the intent name in "topic" (e.g. {"topic":"study_abroad","intent":"study_abroad"} in study.zh.jsonl): taken as
      // the file's topic and counted as "repaired"
      if (r && typeof r === "object" && r.topic !== topic && r.topic === r.intent && intents.has(RENAME[topic + "." + r.intent] || topic + "." + r.intent)) { r.topic = topic; repaired++; }
      const keys = r && typeof r === "object" ? Object.keys(r).sort().join(",") : "";
      if (keys !== "intent,lang,phrasings,topic" || r.topic !== topic || r.lang !== lang || typeof r.intent !== "string" || !Array.isArray(r.phrasings)) {
        drop(f.name, i + 1, "format"); return;
      }
      const raw = r.intent.includes(".") ? r.intent : topic + "." + r.intent, id = RENAME[raw] || raw, x = intents.get(id);
      r.phrasings.forEach((p, k) => {
        const where = (i + 1) + ":" + (k + 1);
        if (typeof p !== "string") { drop(f.name, where, "format", id); return; }
        const q = prep(p);
        if (test.length && best(q, test) >= near) { drop(f.name, where, "testset", id); return; }
        if (!x || x.topic !== topic) { drop(f.name, where, "unknown-intent", id); return; }
        if (x.sensitive || x.care) { drop(f.name, where, "sensitive-intent", id); return; }
        const tr = textReason(p, lang);
        if (tr) { drop(f.name, where, tr, id); return; }
        const mine = keptPrep[lang].filter(e => e.id === id), other = keptPrep[lang].filter(e => e.id !== id);
        if (best(q, mine) >= near) { drop(f.name, where, "batch-duplicate", id); return; }
        if (best(q, other) >= near) { drop(f.name, where, "conflict", id); return; }
        const slot = (kept[id] = kept[id] || { en: [], zh: [] })[lang];
        if (slot.length >= MAX_PHRASINGS) { drop(f.name, where, "over-limit", id); return; }
        slot.push(p); keptPrep[lang].push({ id, ...q });
      });
    });
  }
  const perIntent = Object.fromEntries(Object.entries(kept).map(([id, v]) => [id, { en: v.en.length, zh: v.zh.length }]));
  return { kept, dropped, counts, perIntent, repaired };
}

/** the bank files with phrasings_en / phrasings_zh set on the kept intents; every other byte unchanged
 *  @param {{name: string, text: string}[]} bankFiles @param {Object<string, {en: string[], zh: string[]}>} kept */
export function applyLang(bankFiles, kept) {
  return bankFiles.map(f => ({ name: f.name, text: f.text.split("\n").map(l => {
    if (!l.trim()) return l;
    const r = JSON.parse(l);
    if (r.type !== "intent" || !kept[r.id]) return l;
    let base = l;
    if ("phrasings_en" in r || "phrasings_zh" in r) { const c = { ...r }; delete c.phrasings_en; delete c.phrasings_zh; base = JSON.stringify(c); }
    const add = LANGS.filter(k => kept[r.id][k].length).map(k => JSON.stringify("phrasings_" + k) + ":" + JSON.stringify(kept[r.id][k])).join(",");
    return add ? base.replace(/\}\s*$/, "," + add + "}") : base;
  }).join("\n") }));
}

function main(argv) {
  const arg = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const src = arg("--src"), bank = arg("--bank"), ts = arg("--testset");
  if (!src || !bank || !ts) { console.error("usage: --src <lang folder> --bank <bank-v2 folder> --testset <testset.jsonl>[,...] [--write] [--json]"); return 2; }
  for (const p of [src, bank, ...ts.split(",")]) if (!allowedPath(p)) { console.error("refused (never read): " + p); return 2; }
  const files = readdirSync(src).filter(n => /\.(en|zh)\.jsonl$/.test(n) && allowedPath(join(src, n))).map(n => ({ name: n, text: readFileSync(join(src, n), "utf8") }));
  const bankFiles = readdirSync(bank).filter(n => n.endsWith(".jsonl") && !/^testset/.test(n)).sort().map(n => ({ name: n, text: readFileSync(join(bank, n), "utf8") }));
  const testTexts = ts.split(",").flatMap(p => readFileSync(p, "utf8").split("\n").filter(l => l.trim()).map(l => JSON.parse(l).text).filter(t => typeof t === "string"));
  const res = checkLang({ files, bankTexts: bankFiles.map(f => f.text), testTexts });
  const ordinary = M.parseBank(bankFiles.map(f => f.text)).intents.filter(x => !x.sensitive && !x.care).map(x => x.id);
  const missing = ordinary.flatMap(id => LANGS.filter(k => !(res.perIntent[id] && res.perIntent[id][k])).map(k => id + ":" + k));
  const total = Object.values(res.perIntent).reduce((a, v) => a + v.en + v.zh, 0);
  const min = Math.min(...ordinary.flatMap(id => LANGS.map(k => (res.perIntent[id] || { en: 0, zh: 0 })[k])));
  if (argv.includes("--json")) console.log(JSON.stringify({ kept: total, repaired: res.repaired, counts: res.counts, perIntent: res.perIntent, dropped: res.dropped, missing, min }, null, 1));
  else {
    const byLang = LANGS.map(k => k + " " + Object.values(res.perIntent).reduce((a, v) => a + v[k], 0)).join(", ");
    console.log("hoochat-lang-import: kept " + total + " phrasings (" + byLang + "), fewest per intent and language " + min +
      "; source rows repaired (intent name in topic) " + res.repaired);
    console.log("dropped: " + Object.entries(res.counts).filter(([, n]) => n).map(([k, n]) => k + " " + n).join(", ") || "dropped: none");
    if (missing.length) console.log("ordinary intents without phrasings: " + missing.join(", "));
  }
  if (argv.includes("--write")) for (const f of applyLang(bankFiles, res.kept)) if (f.text !== bankFiles.find(b => b.name === f.name).text) writeFileSync(join(bank, f.name), f.text);
  return missing.length ? 1 : 0;
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) process.exitCode = main(process.argv.slice(2));
