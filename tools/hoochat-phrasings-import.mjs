#!/usr/bin/env node
// tools/hoochat-phrasings-import.mjs — adds Codex "more phrasings" rounds (owner entries 113 / 148 / 149, slot S33) to the หมอฮู้ bank v2
// (docs/HOOCHAT-BANK-V2.md) as extra phrasings of EXISTING intents. Nothing else in the bank changes: answers, topics, labels, keywords,
// statuses and the order of every line stay byte-for-byte; an intent line only gets its new phrasings appended at the end of "phrasings".
// Input: <src>/<topic>.jsonl, one {"topic", "intent", "phrasing"} per line ("intent" with or without the "<topic>." prefix; the converter's
// RENAME applies). Each row is checked and either kept or dropped for ONE reason (the first that applies, in this order):
//   format          not JSON, other keys than topic / intent / phrasing, not strings, topic not the file's topic
//   testset         the phrasing equals, or is a near-duplicate (>= NEAR, character 2/3-gram Dice on the normalised text) of, ANY line of
//                   the locked testset given with --testset: the testset is never trained on (owner entry 148)
//   unknown-intent  no such intent in the bank (or not in that topic)
//   sensitive-intent the intent is sensitive / care: its phrasings and answers are hand-written only (owner entry 147)
//   empty / too-long / no-thai   blank, over 80 characters (the schema's phrasing limit), or no Thai letter (th phrasings)
//   pii             tools/pii-scan.mjs finds personal data, or a run of 6+ digits (phone-shaped)
//   banned          a banned-word group of the module's bank rules (hoochat-bank.js: BANNED, STOCK) or a brand name (BRANDS)
//   bank-duplicate  equal (normalised) to, or a near-duplicate of, a phrasing already in the bank (same intent)
//   bank-conflict   a near-duplicate of a phrasing of ANOTHER intent (it would blur two intents)
//   batch-duplicate equal to, or a near-duplicate of, an earlier kept row of this round
// Prints ids and counts only, never phrasing text. Never reads _bad/ or _redo-*; no network.
//   node tools/hoochat-phrasings-import.mjs --src <more-phrasings folder> --bank <the module's bank-v2 folder> --testset <locked testset.jsonl> [--write] [--json]
// Tests: tests/unit/hoochat-s33-1215.test.js (P1).
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { allowedPath } from "./hoochat-eval.mjs";
import { RENAME } from "./hoochat-bank-v2-convert.mjs";
import { scanText } from "./pii-scan.mjs";

const require = createRequire(import.meta.url);
const HOO = resolve(new URL("../hoochat", import.meta.url).pathname);
const M = require(join(HOO, "hoochat-match.js"));
const B = require(join(HOO, "hoochat-bank.js"));

export const NEAR = 0.9;
export const MAX_LEN = 80;
export const MAX_PHRASINGS = 200;
export const BRANDS = /ฝากดวง|fakduang|lensiq/i;
export const REASONS = ["format", "testset", "unknown-intent", "sensitive-intent", "empty", "too-long", "no-thai", "pii", "banned",
  "bank-duplicate", "bank-conflict", "batch-duplicate"];
const THAI = /[฀-๿]/;

/** the character 2- and 3-grams of a normalised text, spaces left out @param {string} n */
export function gramSet(n) {
  const t = String(n).replace(/\s+/g, ""), s = new Set();
  for (let k = 2; k <= 3; k++) for (let i = 0; i + k <= t.length; i++) s.add(t.slice(i, i + k));
  if (!s.size && t) s.add(t);
  return s;
}
/** Dice similarity of two gram sets (1 = same grams) @param {Set<string>} a @param {Set<string>} b */
export function dice(a, b) {
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const g of a) if (b.has(g)) shared++;
  return 2 * shared / (a.size + b.size);
}
/** normalised text + grams @param {string} text */
const prep = text => { const n = M.normalize(text); return { n: n.replace(/\s+/g, ""), g: gramSet(n) }; };
/** the best similarity of p against a list (exact normalised match = 1) @param {{n: string, g: Set<string>}} p @param {any[]} list */
function best(p, list) {
  let top = 0;
  for (const q of list) { const s = q.n === p.n ? 1 : dice(p.g, q.g); if (s > top) top = s; if (top >= 1) break; }
  return top;
}

/** the intent id of a row: "<topic>.<intent>" (prefix added when missing), RENAME applied @param {string} topic @param {string} intent */
export function intentId(topic, intent) {
  const raw = String(intent).includes(".") ? String(intent) : String(topic) + "." + String(intent);
  return RENAME[raw] || raw;
}

/** the text problems of one phrasing (first reason or null) @param {string} p */
export function textReason(p) {
  if (!p.trim()) return "empty";
  if (p.length > MAX_LEN) return "too-long";
  if (!THAI.test(p)) return "no-thai";
  if (scanText(p, "phrasing").length || /\d{6,}|\d{3}[\s.-]\d{3}[\s.-]?\d{3,4}/.test(p)) return "pii";
  if (B.BANNED.some(re => re.test(p) || re.test(p.replace(/\s+/g, ""))) || B.STOCK.test(p) || BRANDS.test(p)) return "banned";
  return null;
}

/**
 * Check a round. files = [{name: "<topic>.jsonl", text}], bankTexts = the bank's jsonl texts, testTexts = the testset lines' text.
 * Returns {kept: [{intent, phrasing, file, line}], dropped: [{file, line, reason, intent?}], counts: {reason: n}, perIntent: {id: n kept}}.
 * @param {{files: {name: string, text: string}[], bankTexts: string[], testTexts: string[], near?: number}} o
 */
export function checkRound(o) {
  const near = o.near ?? NEAR;
  const bank = M.parseBank(o.bankTexts);
  const intents = new Map(bank.intents.map(x => [x.id, x]));
  const test = (o.testTexts || []).map(prep);
  const own = new Map(), all = [];
  for (const x of bank.intents) {
    const list = ((x.phrasings && x.phrasings.th) || []).map(prep);
    own.set(x.id, list);
    for (const p of list) all.push({ id: x.id, ...p });
  }
  const kept = [], dropped = [], counts = Object.fromEntries(REASONS.map(r => [r, 0])), perIntent = {}, keptPrep = [];
  const drop = (file, line, reason, intent) => { dropped.push({ file, line, reason, ...(intent ? { intent } : {}) }); counts[reason]++; };
  for (const f of o.files) {
    const topic = basename(f.name).replace(/\.jsonl$/, "");
    String(f.text).split(/\r?\n/).forEach((l, i) => {
      if (!l.trim()) return;
      const line = i + 1;
      let r;
      try { r = JSON.parse(l); } catch { return drop(f.name, line, "format"); }
      if (!r || typeof r !== "object" || Array.isArray(r) || Object.keys(r).sort().join(",") !== "intent,phrasing,topic" ||
        typeof r.topic !== "string" || typeof r.intent !== "string" || typeof r.phrasing !== "string" || r.topic !== topic) return drop(f.name, line, "format");
      const id = intentId(r.topic, r.intent), text = r.phrasing.trim(), p = prep(text);
      if (test.length && best(p, test) >= near) return drop(f.name, line, "testset", id);
      const it = intents.get(id);
      if (!it || it.topic !== r.topic) return drop(f.name, line, "unknown-intent", id);
      if (it.sensitive || it.care) return drop(f.name, line, "sensitive-intent", id);
      const tr = textReason(text);
      if (tr) return drop(f.name, line, tr, id);
      if (best(p, own.get(id)) >= near) return drop(f.name, line, "bank-duplicate", id);
      if (best(p, all.filter(q => q.id !== id)) >= near) return drop(f.name, line, "bank-conflict", id);
      if (best(p, keptPrep) >= near) return drop(f.name, line, "batch-duplicate", id);
      keptPrep.push(p);
      kept.push({ intent: id, phrasing: text, file: f.name, line });
      perIntent[id] = (perIntent[id] || 0) + 1;
    });
  }
  return { kept, dropped, counts, perIntent };
}

/**
 * Append kept phrasings to the bank files: only the intent lines change (phrasings appended, in input order); every other line and
 * every other field stays as it was. Throws when an intent would pass MAX_PHRASINGS or a line does not round-trip.
 * @param {{name: string, text: string}[]} bankFiles @param {{intent: string, phrasing: string}[]} kept @returns {{name: string, text: string}[]}
 */
export function applyRound(bankFiles, kept) {
  const add = new Map();
  for (const k of kept) (add.get(k.intent) || add.set(k.intent, []).get(k.intent)).push(k.phrasing);
  const done = new Set();
  const out = bankFiles.map(f => {
    const text = String(f.text).split("\n").map(l => {
      if (!l.trim()) return l;
      const r = JSON.parse(l);
      if (r.type !== "intent" || !add.has(r.id)) return l;
      if (JSON.stringify(r) !== l) throw new Error("intent line does not round-trip: " + r.id);
      const ph = r.phrasings.concat(add.get(r.id));
      if (ph.length > MAX_PHRASINGS) throw new Error("too many phrasings: " + r.id);
      r.phrasings = ph;
      done.add(r.id);
      return JSON.stringify(r);
    }).join("\n");
    return { name: f.name, text };
  });
  for (const id of add.keys()) if (!done.has(id)) throw new Error("intent not in the bank files: " + id);
  return out;
}

const jsonl = dir => readdirSync(dir).filter(f => /\.jsonl$/.test(f) && !/^testset/.test(f) && allowedPath(join(dir, f))).sort();

function main(argv) {
  const arg = k => { const i = argv.indexOf("--" + k); return i >= 0 ? argv[i + 1] : undefined; };
  const src = arg("src"), bankDir = arg("bank"), testset = arg("testset");
  if (!src || !bankDir || !testset) { console.error("usage: --src <folder> --bank <bank folder> --testset <testset.jsonl> [--write] [--json]"); process.exit(2); }
  for (const p of [src, bankDir, testset]) if (!allowedPath(p)) { console.error("refused (never read): " + p); process.exit(2); }
  const files = jsonl(src).map(f => ({ name: f, text: readFileSync(join(src, f), "utf8") }));
  const bankFiles = jsonl(bankDir).map(f => ({ name: f, text: readFileSync(join(bankDir, f), "utf8") }));
  const testTexts = readFileSync(testset, "utf8").split(/\r?\n/).filter(l => l.trim()).map(l => String(JSON.parse(l).text || ""));
  const R = checkRound({ files, bankTexts: bankFiles.map(f => f.text), testTexts });
  const rows = R.kept.length + R.dropped.length;
  if (argv.includes("--json")) console.log(JSON.stringify({ rows, kept: R.kept.length, counts: R.counts, perIntent: R.perIntent,
    dropped: R.dropped }, null, 1));
  else {
    console.log(`rows ${rows}: kept ${R.kept.length}, dropped ${R.dropped.length}`);
    for (const r of REASONS) if (R.counts[r]) console.log(`  dropped ${r.padEnd(16)} ${R.counts[r]}`);
    for (const [id, n] of Object.entries(R.perIntent).sort()) console.log(`  kept ${id.padEnd(40)} ${n}`);
  }
  if (argv.includes("--write")) {
    for (const f of applyRound(bankFiles, R.kept)) if (f.text !== bankFiles.find(x => x.name === f.name).text) writeFileSync(join(bankDir, f.name), f.text);
    console.log("bank updated: " + bankDir);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2));
