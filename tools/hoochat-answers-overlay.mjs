#!/usr/bin/env node
// tools/hoochat-answers-overlay.mjs — additive answer overlay for the HOOCHAT bank (lane Q2, owner entry 228).
// The module bank-v2 folder is hash-pinned, so rewritten answers live in an overlay folder (bank-v2-answers-th-safety, beside it).
// The bank parser refuses
// two answers with the same key, so this tool drops the base answer of every key the overlay names and appends the overlay rows.
// It touches no pinned file and loads nothing at runtime; its output feeds tools/hoochat-bank-v2-build.mjs (file arguments) at build time.
//   node tools/hoochat-answers-overlay.mjs <bank-folder-or-files> --overlay <answers.jsonl> --out <merged.jsonl>
// Tests: tests/unit/hoochat-answers-safety-1228.test.js (S9).
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const keyOf = r => [r.intent, r.lang, r.element, r.state, r.variant].join("|");

/** base bank texts + overlay text -> {texts, replaced}; an overlay key that is not in the base is an error @param {string[]} baseTexts @param {string} overlayText */
export function mergeOverlay(baseTexts, overlayText) {
  const ov = String(overlayText).split(/\r?\n/).filter(l => l.trim()).map(l => JSON.parse(l));
  const keys = new Set(ov.map(keyOf));
  if (keys.size !== ov.length) throw new Error("overlay has a duplicate key");
  const seen = new Set();
  const texts = baseTexts.map(t => String(t).split(/\r?\n/).filter(line => {
    if (!line.trim()) return false;
    let r;
    try { r = JSON.parse(line); } catch { return true; }
    if (r && r.type === "answer" && keys.has(keyOf(r))) { seen.add(keyOf(r)); return false; }
    return true;
  }).join("\n") + "\n");
  for (const k of keys) if (!seen.has(k)) throw new Error("overlay key not in the base bank: " + k);
  texts.push(ov.map(r => JSON.stringify(r)).join("\n") + "\n");
  return { texts, replaced: ov.length };
}

const files = p => (statSync(p).isDirectory() ? readdirSync(p).filter(f => f.endsWith(".jsonl")).sort().map(f => join(p, f)) : [p]);

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const a = process.argv.slice(2), val = f => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : null; };
  const overlay = val("--overlay"), out = val("--out");
  const bases = a.filter((x, i) => !x.startsWith("--") && a[i - 1] !== "--overlay" && a[i - 1] !== "--out");
  if (!overlay || !out || !bases.length) { console.error("usage: hoochat-answers-overlay.mjs <bank folder|files> --overlay <answers.jsonl> --out <merged.jsonl>"); process.exit(2); }
  const m = mergeOverlay(bases.flatMap(files).map(f => readFileSync(f, "utf8")), readFileSync(overlay, "utf8"));
  writeFileSync(out, m.texts.join(""));
  console.log(`overlay: ${m.replaced} answer(s) replaced -> ${out}`);
}
