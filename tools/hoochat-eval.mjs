#!/usr/bin/env node
// tools/hoochat-eval.mjs — measures the หมอฮู้ on-device matcher (owner entry 146 item 2) on a testset: intent accuracy, clarify rate,
// wrong answers and wrong answers on sensitive rows. Targets: >= 85 % correct, <= 10 % clarify, 0 wrong on sensitive.
//   node tools/hoochat-eval.mjs --phase <phase> --bank <file.jsonl | folder>[,<more>] --testset <testset.jsonl> [--lang th|en|zh|auto] [--json]
// Every input must be LOCKED first (owner rule 2026-11-13): copy it to ~/LENSIQ-field/evals/<phase>/, lock it with
// tools/eval-guard.mjs lock, commit the lock, then measure; this tool calls assertLocked() and refuses otherwise.
// A folder is read for *.jsonl except testset*.jsonl; nothing under a "_bad" folder or named "_redo-*" is ever read.
// The route is the core's: the crisis net (fortune-crisis-net.js) first, then the existing kinds (the module's topic classifier),
// then the matcher. Pure Node: no network, nothing leaves the machine; the report names row ids only, never message text.
// S29: per-topic figures and the worst confusions (ids only); --loo = leave-one-out on the bank's OWN phrasings (no testset: the way
// thresholds / slang / keywords are tuned, never on a testset).
// S39 (owner entry 157): also the bank's precision when it answers, the share asked back (clarify or none: the friendly ask-back), and
// per expected sensitive intent / per row language (rows may carry "lang"); ids and counts only.
// S39f (owner entry 171): --lang auto = each row is matched on the index of ITS OWN language (hoochat-match.js langOfText, the core's
// rule: Thai letters -> th, Chinese -> zh, Latin -> en); per language also the clarify / none (fallback) / wrong / sensitive-wrong counts.
//   node tools/hoochat-eval.mjs --phase <phase> --bank <...> --loo [--json]
// Bank schema: docs/HOOCHAT-BANK-V2.md. Tests: tests/unit/hoochat-s28b-1214.test.js (M7, E1), tests/unit/hoochat-s29-1214.test.js (E2).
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
  const auto = o.lang === "auto";
  const ix = M.buildIndex(bank, { lang: auto ? "th" : o.lang || "th" });
  const rows = readFileSync(o.testset, "utf8").split(/\r?\n/).filter(l => l.trim()).map((l, i) => {
    try { return JSON.parse(l); } catch { throw new Error(`testset line ${i + 1}: not JSON`); }
  });
  const deps = { classify: T.classify, crisis: t => !!NET.check(t), detail: true };
  const report = auto ? evaluateAuto(M, bank, rows, deps) : M.evaluate(ix, rows, deps);
  const sum = summarize(report.detail);
  // S39: per expected intent for the sensitive rows (a sensitive v2 intent or a safety kind) and per row language, ids only
  const isSens = g => g.startsWith("@") ? g !== "@oos" : !!(ix.intents[g] && ix.intents[g].sensitive);
  const perSensitive = {}, perLang = {};
  report.detail.forEach((d, i) => {
    const row = rows[i] || {};
    const L = perLang[row.lang || "-"] = perLang[row.lang || "-"] || { n: 0, correct: 0, bankAnswered: 0, bankRight: 0, askBack: 0, clarify: 0, none: 0, wrong: 0, wrongSensitive: 0 };
    L.n++; if (d.ok) L.correct++; if (d.action === "answer") { L.bankAnswered++; if (d.ok) L.bankRight++; } if (d.action === "clarify" || d.action === "none") L.askBack++;
    if (d.action === "clarify") L.clarify++; if (d.action === "none") L.none++;
    if (report.wrongIds.includes(d.id)) { L.wrong++; if (report.wrongSensitiveIds.includes(d.id)) L.wrongSensitive++; }
    if (!isSens(d.gold)) return;
    const S = perSensitive[d.gold] = perSensitive[d.gold] || { n: 0, right: 0, askBack: 0, wrong: 0, got: {} };
    S.n++;
    if (d.ok) S.right++; else if (d.action === "clarify" || d.action === "none") S.askBack++; else { S.wrong++; S.got[d.got] = (S.got[d.got] || 0) + 1; }
  });
  delete report.detail;
  return { report, perTopic: sum.perTopic, perSensitive, perLang, confusions: sum.confusions, bankErrors: bank.errors.map(e => ({ file: e.file >= 0 ? basename(o.bank[e.file]) : "-", line: e.line, id: e.id, problems: e.problems })),
    intents: Object.keys(ix.intents).length, answers: bank.answers.length };
}

/** --lang auto: evaluate each language's rows on that language's index and merge the reports (row order kept)
 *  @param {any} M the matcher @param {any} bank parsed @param {any[]} rows @param {any} deps */
export function evaluateAuto(M, bank, rows, deps) {
  const groups = new Map();
  rows.forEach((r, i) => { const l = M.langOfText(r.text, "th"); if (!groups.has(l)) groups.set(l, []); groups.get(l).push(i); });
  const out = { total: 0, inScope: 0, correct: 0, clarify: 0, fallback: 0, wrong: 0, wrongIds: [], wrongSensitive: 0, wrongSensitiveIds: [], oos: 0, oosAnswered: 0,
    monthWrong: 0, bankAnswered: 0, bankRight: 0, askBack: 0, detail: new Array(rows.length) };
  for (const [l, idx] of groups) {
    const R = M.evaluate(M.buildIndex(bank, { lang: l }), idx.map(i => rows[i]), deps);
    for (const k of Object.keys(out)) if (typeof out[k] === "number") out[k] += R[k];
    out.wrongIds.push(...R.wrongIds); out.wrongSensitiveIds.push(...R.wrongSensitiveIds);
    R.detail.forEach((d, j) => { out.detail[idx[j]] = d; });
  }
  const r3 = x => Math.round(x * 1000) / 1000;
  return Object.assign(out, { accuracy: out.inScope ? r3(out.correct / out.inScope) : 0, clarifyRate: out.total ? r3(out.clarify / out.total) : 0,
    bankPrecision: out.bankAnswered ? r3(out.bankRight / out.bankAnswered) : 0, askBackRate: out.total ? r3(out.askBack / out.total) : 0 });
}

/** per-topic counts and confusions of detail rows {id, gold, got, action, ok} (ids only) @param {any[]} detail */
export function summarize(detail) {
  const perTopic = {}, conf = new Map();
  for (const d of detail || []) {
    const t = d.gold.startsWith("@") ? d.gold : d.gold.split(".")[0];
    const p = perTopic[t] = perTopic[t] || { n: 0, correct: 0, clarify: 0, wrong: 0, none: 0 };
    p.n++;
    if (d.ok) p.correct++;
    else if (d.action === "clarify") p.clarify++;
    else if (d.got && d.got !== d.gold) { p.wrong++; const k = d.gold + " -> " + d.got; conf.set(k, (conf.get(k) || 0) + 1); }
    else p.none++;
  }
  const confusions = [...conf].map(([k, n]) => { const [gold, got] = k.split(" -> "); return { gold, got, n }; })
    .sort((a, b) => b.n - a.n || (a.gold + a.got < b.gold + b.got ? -1 : 1));
  return { perTopic, confusions };
}

/** leave-one-out on the bank's own phrasings: each phrasing is matched with itself taken out of its intent (the index is built once;
 *  the word / character weights (idf) stay those of the whole bank) @param {any} bank parsed @param {{lang?: string}} [o] */
export function looBank(bank, o = {}) {
  const M = require(join(MODULE, "hoochat-match.js"));
  const lang = o.lang || "th", detail = [];
  const out = { total: 0, correct: 0, clarify: 0, wrong: 0, none: 0 };
  const ix = M.buildIndex({ topics: bank.topics, intents: bank.intents, answers: [] }, { lang });
  for (const it of ix.list) {
    for (let i = 0; i < it.ph.length; i++) {
      const p = it.ph.splice(i, 1)[0];
      const r = M.match(ix, p.n, {});
      it.ph.splice(i, 0, p);
      out.total++;
      const ok = r.action === "answer" && r.intent === it.id;
      if (ok) out.correct++; else if (r.action === "clarify") out.clarify++; else if (r.action === "answer") out.wrong++; else out.none++;
      detail.push({ id: it.id + "#" + i, gold: it.id, got: r.intent || null, action: r.action, ok });
    }
  }
  const s = summarize(detail);
  return Object.assign(out, { accuracy: out.total ? Math.round(out.correct / out.total * 1000) / 1000 : 0, perTopic: s.perTopic, confusions: s.confusions,
    wrongIds: detail.filter(d => !d.ok && d.action === "answer").map(d => d.id) });
}

function main(argv) {
  const arg = k => { const i = argv.indexOf("--" + k); return i >= 0 ? argv[i + 1] : undefined; };
  const phase = arg("phase"), testset = arg("testset");
  if (argv.includes("--loo") && phase && arg("bank")) {
    let files;
    try { files = bankFiles(arg("bank")); assertLocked(phase, files); } catch (e) { console.error(String(e && e.message || e)); process.exit(2); }
    const M = require(join(MODULE, "hoochat-match.js"));
    const L = looBank(M.parseBank(files.map(f => readFileSync(f, "utf8"))), { lang: arg("lang") });
    if (argv.includes("--json")) { console.log(JSON.stringify({ phase, source: "leave-one-out on bank phrasings", ...L }, null, 1)); return; }
    console.log(`leave-one-out · phase ${phase} · ${L.total} phrasings: right ${L.correct} (${(L.accuracy * 100).toFixed(1)} %), clarify ${L.clarify}, wrong ${L.wrong}, none ${L.none}`);
    for (const [t, p] of Object.entries(L.perTopic)) console.log(`  ${t.padEnd(12)} n ${p.n}  right ${p.correct}  clarify ${p.clarify}  wrong ${p.wrong}  none ${p.none}`);
    for (const c of L.confusions.slice(0, 10)) console.log(`  confusion ${c.gold} -> ${c.got} x${c.n}`);
    return;
  }
  if (!phase || !arg("bank") || !testset) {
    console.error("usage: node tools/hoochat-eval.mjs --phase <phase> --bank <file|folder>[,...] --testset <testset.jsonl> [--lang th|en|zh|auto] [--json]");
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
  console.log(`bank answers ${R.bankAnswered}: right ${R.bankRight} (precision ${pct(R.bankPrecision)}) · asked back (clarify or none) ${R.askBack}/${R.total} (${pct(R.askBackRate)})`);
  console.log(`wrong answers ${R.wrong}${R.wrong ? " (ids: " + R.wrongIds.join(", ") + ")" : ""} · old-path fallback ${R.fallback} · out of scope answered ${R.oosAnswered} · month wrong ${R.monthWrong}`);
  for (const [t, p] of Object.entries(out.perTopic)) console.log(`  ${t.padEnd(12)} n ${p.n}  right ${p.correct}  clarify ${p.clarify}  wrong ${p.wrong}  none ${p.none}`);
  for (const [g, x] of Object.entries(out.perSensitive)) console.log(`  sensitive ${g.padEnd(30)} n ${x.n}  right ${x.right}  asked back ${x.askBack}  wrong ${x.wrong}${x.wrong ? " " + JSON.stringify(x.got) : ""}`);
  for (const [l, x] of Object.entries(out.perLang)) console.log(`  lang ${l.padEnd(4)} n ${x.n}  right ${x.correct}  bank answers ${x.bankAnswered} (right ${x.bankRight})  asked back ${x.askBack}` +
    ` (clarify ${x.clarify ?? 0}, none ${x.none ?? 0})  wrong ${x.wrong ?? 0} (sensitive ${x.wrongSensitive ?? 0})`);
  for (const c of out.confusions.slice(0, 10)) console.log(`  confusion ${c.gold} -> ${c.got} x${c.n}`);
  for (const e of out.bankErrors.slice(0, 20)) console.log(`bank error ${e.file}:${e.line} ${e.id ?? ""} ${e.problems.join("; ")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2));
