#!/usr/bin/env node
// tools/hoochat-eval.mjs — measures the หมอฮู้ on-device matcher (owner entry 146 item 2) on a testset: intent accuracy, clarify rate,
// wrong answers and wrong answers on sensitive rows. Targets: >= 85 % correct, <= 10 % clarify, 0 wrong on sensitive.
//   node tools/hoochat-eval.mjs --phase <phase> --bank <file.jsonl | folder>[,<more>] --testset <testset.jsonl> [--lang th] [--json]
// Every input must be LOCKED first (owner rule 2026-11-13): copy it to ~/LENSIQ-field/evals/<phase>/, lock it with
// tools/eval-guard.mjs lock, commit the lock, then measure; this tool calls assertLocked() and refuses otherwise.
// A folder is read for *.jsonl except testset*.jsonl; nothing under a "_bad" folder or named "_redo-*" is ever read.
// The route is the core's: the crisis net (fortune-crisis-net.js) first, then the existing kinds (the module's topic classifier),
// then the matcher. Pure Node: no network, nothing leaves the machine; the report names row ids only, never message text.
// Bank schema: docs/HOOCHAT-BANK-V2.md. Tests: tests/unit/hoochat-s28b-1214.test.js (M7, E1).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { basename, join, resolve, sep } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { assertLocked, REPO } from "./eval-guard.mjs";

const require = createRequire(import.meta.url);
const MODULE = join(REPO, "hoochat"); // the module folder (never published; see its switch)
export const TARGETS = { accuracy: 0.85, clarifyRate: 0.10, wrongSensitive: 0 };

/** false for anything under a _bad folder or named _redo-* (owner rule: those drafts are never read) @param {string} p */
export function allowedPath(p) {
  const parts = resolve(String(p)).split(sep);
  return !parts.some(x => x === "_bad" || x.startsWith("_redo-"));
}

/** the bank files of the --bank argument (files, or *.jsonl in folders, testset files left out) @param {string} arg */
export function bankFiles(arg) {
  const out = [];
  for (const p of String(arg || "").split(",").map(s => s.trim()).filter(Boolean)) {
    if (!allowedPath(p)) throw new Error("refused (never read): " + p);
    const st = statSync(p);
    if (st.isDirectory()) {
      for (const f of readdirSync(p).sort()) {
        const full = join(p, f);
        if (!/\.jsonl$/.test(f) || /^testset/.test(f) || !allowedPath(full) || !statSync(full).isFile()) continue;
        out.push(resolve(full));
      }
    } else out.push(resolve(p));
  }
  return out;
}

/** measure: {report, bankErrors} @param {{bank: string[], testset: string, lang?: string}} o */
export function measure(o) {
  const M = require(join(MODULE, "hoochat-match.js")), T = require(join(MODULE, "hoochat-topic.js"));
  const NET = require(join(REPO, "fortune-crisis-net.js"));
  const bank = M.parseBank(o.bank.map(f => readFileSync(f, "utf8")));
  const ix = M.buildIndex(bank, { lang: o.lang || "th" });
  const rows = readFileSync(o.testset, "utf8").split(/\r?\n/).filter(l => l.trim()).map((l, i) => {
    try { return JSON.parse(l); } catch { throw new Error(`testset line ${i + 1}: not JSON`); }
  });
  const report = M.evaluate(ix, rows, { classify: T.classify, crisis: t => !!NET.check(t) });
  return { report, bankErrors: bank.errors.map(e => ({ file: e.file >= 0 ? basename(o.bank[e.file]) : "-", line: e.line, id: e.id, problems: e.problems })),
    intents: Object.keys(ix.intents).length, answers: bank.answers.length };
}

function main(argv) {
  const arg = k => { const i = argv.indexOf("--" + k); return i >= 0 ? argv[i + 1] : undefined; };
  const phase = arg("phase"), testset = arg("testset");
  if (!phase || !arg("bank") || !testset) {
    console.error("usage: node tools/hoochat-eval.mjs --phase <phase> --bank <file|folder>[,...] --testset <testset.jsonl> [--lang th] [--json]");
    process.exit(2);
  }
  let bank;
  try {
    if (!allowedPath(testset)) throw new Error("refused (never read): " + testset);
    bank = bankFiles(arg("bank"));
    assertLocked(phase, [...bank, resolve(testset)]);
  } catch (e) { console.error(String(e && e.message || e)); process.exit(2); }
  const out = measure({ bank, testset: resolve(testset), lang: arg("lang") });
  const R = out.report;
  const pass = { accuracy: R.accuracy >= TARGETS.accuracy, clarifyRate: R.clarifyRate <= TARGETS.clarifyRate, wrongSensitive: R.wrongSensitive <= TARGETS.wrongSensitive };
  if (argv.includes("--json")) { console.log(JSON.stringify({ phase, source: "testset " + basename(testset), ...out, targets: TARGETS, pass }, null, 1)); return; }
  const pct = x => (x * 100).toFixed(1) + " %";
  console.log(`hoochat-eval · phase ${phase} · bank ${bank.length} file(s): ${out.intents} intents, ${out.answers} answers, ${out.bankErrors.length} bank error(s)`);
  console.log(`rows ${R.total} (in scope ${R.inScope}, out of scope ${R.oos})`);
  console.log(`intent accuracy   ${pct(R.accuracy)} (${R.correct}/${R.inScope})   target >= ${pct(TARGETS.accuracy)}   ${pass.accuracy ? "MET" : "MISSED"}`);
  console.log(`clarify rate      ${pct(R.clarifyRate)} (${R.clarify}/${R.total})   target <= ${pct(TARGETS.clarifyRate)}   ${pass.clarifyRate ? "MET" : "MISSED"}`);
  console.log(`wrong on sensitive ${R.wrongSensitive}   target 0   ${pass.wrongSensitive ? "MET" : "MISSED"}${R.wrongSensitive ? "  ids: " + R.wrongSensitiveIds.join(", ") : ""}`);
  console.log(`wrong answers ${R.wrong}${R.wrong ? " (ids: " + R.wrongIds.join(", ") + ")" : ""} · old-path fallback ${R.fallback} · out of scope answered ${R.oosAnswered} · month wrong ${R.monthWrong}`);
  for (const e of out.bankErrors.slice(0, 20)) console.log(`bank error ${e.file}:${e.line} ${e.id ?? ""} ${e.problems.join("; ")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2));
