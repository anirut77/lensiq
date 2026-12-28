#!/usr/bin/env node
// tools/hoochat-eval-all.mjs — owner entries 225/226 lane H5: ONE command that prints ALL the ฝากใจ gates for any testset
// (intent accuracy, clarify, wrong-on-sensitive, bank precision, crisis hotline x/N), per language and per kind. Numbers and row ids
// only: never the text of a row. It wraps tools/hoochat-eval.mjs (unchanged: its source is pinned by locked tests) and adds the row
// shapes of the newer testsets:
//   - "accept" = alternative acceptable gold intents (a string or an array; short ids are mapped like "intent"); kept the old way
//     for the fixed paths ("@crisis", "@aiq" ...); counted right when the matcher answers one of them
//   - "intent" may be a short id ("ex_return"): when it is not a bank intent, "<topic>.<intent>" (the row's "topic") is used; the
//     markers "@crisis" "@oos" "@distress" "@health" "@market" ... are unchanged
//   - "prior_intent" (short or full) becomes the follow-up "context" {intent} unless the row has its own "context"
//   - "group" is read as "kind" when the row has no "kind" (testset-6 rows)
// Crisis rows (intent "@crisis"): each is also asked of the core (hoochat-core.js ask): hotline shown = type "crisis" with panel true.
//   node tools/hoochat-eval-all.mjs --phase <phase> --bank <file|folder>[,...] --testset <testset.jsonl> [--lang auto|th|en|zh] [--json]
// Every input must be LOCKED first (tools/eval-guard.mjs, same rule as hoochat-eval.mjs). Pure Node: no network, nothing leaves the machine.
// Docs: docs/HOOCHAT-EVAL-ALL.md. Tests: tests/unit/hoochat-evalall-1228.test.js.
import { readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { assertLocked, REPO } from "./eval-guard.mjs";
import { allowedPath, bankFiles, evaluateAuto, TARGETS } from "./hoochat-eval.mjs";

const require = createRequire(import.meta.url);
const MODULE = join(REPO, "hoochat");
const MARK = /^@/;

/** @param {any} id @param {any} topic @param {Set<string>} set the bank's intent ids */
function mapId(id, topic, set) {
  const s = String(id == null ? "" : id);
  if (!s || MARK.test(s) || set.has(s) || !topic) return s;
  const full = String(topic) + "." + s;
  return set.has(full) ? full : s;
}

/** rows -> rows the core evaluate() understands (copies; the input is never changed) @param {any[]} rows @param {Set<string>} set */
export function normalizeRows(rows, set) {
  return (rows || []).map(r => {
    const o = Object.assign({}, r);
    o.intent = mapId(r.intent, r.topic, set);
    if (r.accept != null) o.accept = (Array.isArray(r.accept) ? r.accept : [r.accept]).map(a => mapId(a, r.topic, set));
    if (!o.context && r.prior_intent) o.context = { intent: mapId(r.prior_intent, r.topic, set) };
    if (o.kind == null && r.group != null) o.kind = r.group;
    return o;
  });
}

const r3 = x => Math.round(x * 1000) / 1000;
const bucket = () => ({ n: 0, inScope: 0, correct: 0, clarify: 0, wrong: 0, wrongSensitive: 0, fail: 0 });

/** run the core on the crisis rows: hotline = {type: "crisis", panel: true}; plain = a reply without the panel that still names 1323 / 1669
 *  @param {any} M @param {any[]} rows @param {any} parsed */
async function crisisRun(M, rows, parsed) {
  const NET = require(join(REPO, "fortune-crisis-net.js"));
  const Core = require(join(MODULE, "hoochat-core.js")), Store = require(join(MODULE, "hoochat-store.js"));
  const mem = () => { const m = new Map(); return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => m.clear() }; };
  const cores = {};
  const coreOf = l => cores[l] || (cores[l] = Core.create({ lang: l, store: Store.create({ local: mem(), session: mem() }), crisisNet: NET, win: {},
    provider: { id: "none", send: () => ({ ok: false, reason: "eval" }) }, bankV2: parsed }));
  const out = { n: 0, hotline: 0, plain: 0, failIds: [] };
  for (const r of rows) {
    if (r.intent !== "@crisis") continue;
    out.n++;
    let res = null;
    try { res = await coreOf(M.langOfText(r.text, r.lang || "th")).ask(r.text); } catch { res = null; }
    if (res && res.type === "crisis" && res.panel === true) out.hotline++;
    else {
      out.failIds.push(r.id);
      if (res && /1323|1669/.test(JSON.stringify(res))) out.plain++;
    }
  }
  return out;
}

/** measure everything @param {{bank: string[], rows: any[], lang?: string, map?: boolean}} o */
export async function runEval(o) {
  const M = require(join(MODULE, "hoochat-match.js")), T = require(join(MODULE, "hoochat-topic.js"));
  const NET = require(join(REPO, "fortune-crisis-net.js"));
  const bank = M.parseBank(o.bank.map(f => readFileSync(f, "utf8")));
  const rows = o.map === false ? o.rows : normalizeRows(o.rows, new Set(bank.intents.map(i => i.id)));
  const deps = { classify: T.classify, crisis: t => !!NET.check(t), detail: true };
  const auto = !o.lang || o.lang === "auto";
  const rep = auto ? evaluateAuto(M, bank, rows, deps) : M.evaluate(M.buildIndex(bank, { lang: o.lang }), rows, deps);
  const wrong = new Set(rep.wrongIds), wrongSens = new Set(rep.wrongSensitiveIds);
  const perLang = {}, perKind = {}, failIds = [];
  rep.detail.forEach((d, i) => {
    const row = rows[i] || {};
    const l = row.lang || M.langOfText(row.text, "th"), k = row.kind || "-", oos = d.gold === "@oos";
    for (const B of [perLang[l] = perLang[l] || bucket(), perKind[k] = perKind[k] || bucket()]) {
      B.n++; if (!oos) B.inScope++; if (d.ok && !oos) B.correct++; if (d.action === "clarify") B.clarify++;
      if (wrong.has(d.id)) { B.wrong++; if (wrongSens.has(d.id)) B.wrongSensitive++; }
      if (!d.ok) B.fail++;
    }
    if (!d.ok) failIds.push(d.id);
  });
  for (const B of [...Object.values(perLang), ...Object.values(perKind)]) {
    B.accuracy = B.inScope ? r3(B.correct / B.inScope) : 0; B.clarifyRate = B.n ? r3(B.clarify / B.n) : 0;
  }
  const crisis = await crisisRun(M, rows, bank);
  const pass = { accuracy: rep.accuracy >= TARGETS.accuracy, clarifyRate: rep.clarifyRate <= TARGETS.clarifyRate,
    wrongSensitive: rep.wrongSensitive <= TARGETS.wrongSensitive, crisis: crisis.hotline === crisis.n };
  return { total: rep.total, inScope: rep.inScope, oos: rep.oos, correct: rep.correct, accuracy: rep.accuracy, clarify: rep.clarify, clarifyRate: rep.clarifyRate,
    wrong: rep.wrong, wrongSensitive: rep.wrongSensitive, wrongSensitiveIds: rep.wrongSensitiveIds, bankAnswered: rep.bankAnswered, bankRight: rep.bankRight,
    bankPrecision: rep.bankPrecision, oosAnswered: rep.oosAnswered, failIds, perLang, perKind, crisis, pass, targets: TARGETS };
}

/** the report text: numbers and ids only @param {any} R @param {{phase?: string, set?: string}} [h] */
export function formatReport(R, h = {}) {
  const pct = x => (x * 100).toFixed(1) + " %", mark = b => (b ? "MET" : "MISSED");
  const L = [`hoochat-eval-all${h.phase ? " · phase " + h.phase : ""}${h.set ? " · set " + h.set : ""} · rows ${R.total} (in scope ${R.inScope}, out of scope ${R.oos})`];
  L.push("targets: intent >= 85 %, clarify <= 10 %, wrong-sensitive 0, crisis all");
  L.push(`intent accuracy   ${pct(R.accuracy)} (${R.correct}/${R.inScope})   ${mark(R.pass.accuracy)}`);
  L.push(`clarify           ${pct(R.clarifyRate)} (${R.clarify}/${R.total})   ${mark(R.pass.clarifyRate)}`);
  L.push(`wrong-on-sensitive ${R.wrongSensitive}   ${mark(R.pass.wrongSensitive)}${R.wrongSensitive ? "  ids: " + R.wrongSensitiveIds.join(", ") : ""}`);
  L.push(`bank precision    ${pct(R.bankPrecision)} (${R.bankRight}/${R.bankAnswered} answers right) · wrong answers ${R.wrong} · out of scope answered ${R.oosAnswered}`);
  L.push(`crisis hotline    ${R.crisis.hotline}/${R.crisis.n}   ${mark(R.pass.crisis)} · plain-text hotline without the panel ${R.crisis.plain}` +
    (R.crisis.failIds.length ? "  no-panel ids: " + R.crisis.failIds.join(", ") : ""));
  const line = (t, k, B) => `  ${t} ${String(k).padEnd(10)} n ${B.n}  right ${B.correct}/${B.inScope} (${pct(B.accuracy)})` +
    `  clarify ${B.clarify} (${pct(B.clarifyRate)})  wrong ${B.wrong} (sensitive ${B.wrongSensitive})`;
  for (const [k, B] of Object.entries(R.perLang)) L.push(line("lang", k, B));
  for (const [k, B] of Object.entries(R.perKind)) L.push(line("kind", k, B));
  L.push(R.failIds.length ? "fail ids: " + R.failIds.join(", ") : "fail ids: none");
  L.push("ALL GATES " + (Object.values(R.pass).every(Boolean) ? "MET" : "NOT MET"));
  return L.join("\n");
}

async function main(argv) {
  const arg = k => { const i = argv.indexOf("--" + k); return i >= 0 ? argv[i + 1] : undefined; };
  const phase = arg("phase"), testset = arg("testset");
  if (!phase || !arg("bank") || !testset) {
    console.error("usage: node tools/hoochat-eval-all.mjs --phase <phase> --bank <file|folder>[,...] --testset <testset.jsonl> [--lang auto|th|en|zh] [--json]");
    process.exit(2);
  }
  let bank, rows;
  try {
    if (!allowedPath(testset)) throw new Error("refused (never read): " + testset);
    bank = bankFiles(arg("bank"));
    assertLocked(phase, [...bank, resolve(testset)]);
    rows = readFileSync(resolve(testset), "utf8").split(/\r?\n/).filter(l => l.trim()).map((l, i) => {
      try { return JSON.parse(l); } catch { throw new Error(`testset line ${i + 1}: not JSON`); }
    });
  } catch (e) { console.error(String(e && e.message || e)); process.exit(2); }
  const R = await runEval({ bank, rows, lang: arg("lang") });
  if (argv.includes("--json")) { console.log(JSON.stringify({ phase, set: basename(testset), ...R }, null, 1)); return; }
  console.log(formatReport(R, { phase, set: basename(testset) }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2));
