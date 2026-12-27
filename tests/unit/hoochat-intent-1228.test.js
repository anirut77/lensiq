"use strict";
// tests/unit/hoochat-intent-1228.test.js — FIXED TEST SET (lane H2, owner entry 223: HOOCHAT_ON stays OFF until the locked blind testset passes),
// locked BEFORE the code (evals-locks/hoochat-intent-1228.sha256). The router / bank work of this lane improves the on-device matcher by GENERAL rules
// (word-level English features, Chinese stop characters, synonym families, per-language keywords, a stricter clarify policy). It is measured on the
// builder's OWN synthetic dev sets (tests/fixtures/hoochat-intent-1228/dev-A.jsonl = tuned on, dev-B.jsonl = held out; written from the intent labels
// only, before any code, none copied from or near the locked blind testset). The locked testset (testset-6) is only measured, never read into code.
//  I1 dev sets: present, synthetic, EN / ZH / TH, A tuned on and B held out; floors on both (accuracy, clarify, wrong on sensitive, precision)
//  I2 per language floors on dev-A (en, zh, th) and the out-of-scope rows never answered
//  I3 mechanisms: lexNormalize (English stems, stop words, synonym families; Chinese stop characters), whole-word keywords, extend records
//  I4 safety: EN / ZH bank answers stay parked (no en / zh answer in the bank, EN_ZH_ANSWER false, HOOCHAT_ON false); the Thai path is unchanged
//  I6 classify guards (RE-LOCK 1): death idioms, "hello doctor", "harmonious", and a heavy-word cue the lexical path abstains on; distress wording
//  I7 clarify policy: a vague English question still gets one clarify from the legacy path (lang-import-1218 L5); the build tool carries the keywords
//  I5 anti-overfitting (local only, skipped when the locked testset is not on this machine): no testset sentence in the code, tools, bank or
//     fixtures of this lane, and no new bank phrasing is a near copy (bigram Dice >= 0.8) of a testset sentence
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync, existsSync } = require("node:fs");
const os = require("node:os");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
// RE-LOCK 1: the lane's rows live in the overlay folder bank-v2-ext (bank-v2 itself is hash-pinned by s33 P2 / s36b K1 and stays untouched)
const BANK_DIRS = [join(ROOT, "hoochat", "bank-v2"), join(ROOT, "hoochat", "bank-v2-ext")];
const BANK_DIR = BANK_DIRS[1];
const bankTexts = () => [].concat(...BANK_DIRS.map(d => readdirSync(d).filter(f => f.endsWith(".jsonl")).sort().map(f => readFileSync(join(d, f), "utf8"))));
const rowsOf = n => readFileSync(join(ROOT, "tests", "fixtures", "hoochat-intent-1228", n), "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l));

const M = fresh("hoochat/hoochat-match.js"), T = fresh("hoochat/hoochat-topic.js"), NET = fresh("fortune-crisis-net.js");
const bank = M.parseBank(bankTexts());
const deps = { classify: T.classify, crisis: t => !!NET.check(t), detail: true };

/** evaluate rows, each on the index of its own language (the eval tool's --lang auto) */
function run(rows, o) {
  const groups = new Map();
  rows.forEach((r, i) => { const l = M.langOfText(r.text, "th"); if (!groups.has(l)) groups.set(l, []); groups.get(l).push(i); });
  const out = { total: 0, inScope: 0, correct: 0, clarify: 0, wrongSensitive: 0, oosAnswered: 0, bankAnswered: 0, bankRight: 0, byLang: {}, detail: new Array(rows.length) };
  for (const [l, idx] of groups) {
    const R = M.evaluate(M.buildIndex(bank, Object.assign({ lang: l }, o || {})), idx.map(i => rows[i]), deps);
    for (const k of ["total", "inScope", "correct", "clarify", "wrongSensitive", "oosAnswered", "bankAnswered", "bankRight"]) out[k] += R[k];
    out.byLang[l] = { inScope: R.inScope, correct: R.correct, acc: R.inScope ? R.correct / R.inScope : 0 };
    R.detail.forEach((d, j) => { out.detail[idx[j]] = d; });
  }
  out.acc = out.correct / out.inScope; out.clarifyRate = out.clarify / out.total; out.precision = out.bankAnswered ? out.bankRight / out.bankAnswered : 1;
  return out;
}
const isSens = i => /^sensitive\./.test(i) || /^@(crisis|distress|market|health|aiq)$/.test(i);
/** rows whose gold is a sensitive / fixed route that got an ordinary (non-fixed) answer */
function ordinaryOnSensitive(rows) {
  const r = run(rows);
  let n = 0;
  rows.forEach((q, i) => { const d = r.detail[i]; if (isSens(q.intent) && d.action === "answer" && d.got && !isSens(d.got) && d.got !== "meta.ai_identity") n++; });
  // meta.ai_identity is the designed reading of the @aiq rows (the core answers them with the fixed identity text)
  return n;
}
const A = rowsOf("dev-A.jsonl"), B = rowsOf("dev-B.jsonl");

test("I1 dev sets: synthetic, three languages, A tuned on and B held out, floors on both", () => {
  assert.ok(A.length >= 700 && B.length >= 250);
  for (const r of A.concat(B)) { assert.ok(["en", "zh", "th"].includes(r.lang)); assert.ok(r.text && r.id && r.intent); assert.ok(!/\d{8,}/.test(r.text)); }
  assert.equal(new Set(A.concat(B).map(r => r.id)).size, A.length + B.length);
  const ra = run(A), rb = run(B);
  assert.ok(ra.acc >= 0.80, "dev-A accuracy " + ra.acc);
  assert.ok(rb.acc >= 0.70, "dev-B accuracy " + rb.acc);
  assert.ok(ra.clarifyRate <= 0.10 && rb.clarifyRate <= 0.10, "clarify " + ra.clarifyRate + " / " + rb.clarifyRate);
  // RE-LOCK 1: the eval's wrongSensitive also counts pinned over-routing to a fixed route (Thai "can't go on" -> @distress, EN "so stressed" -> @distress,
  // ZH "passed away" -> lifespan, "going to die" -> the crisis net). Those fail safe by design; what must stay zero is an ORDINARY answer to a sensitive row.
  assert.ok(ra.wrongSensitive <= 5 && rb.wrongSensitive <= 2, "over-routed sensitive rows " + ra.wrongSensitive + " / " + rb.wrongSensitive);
  assert.equal(ordinaryOnSensitive(A), 0); assert.equal(ordinaryOnSensitive(B), 0);
  assert.ok(ra.precision >= 0.93 && rb.precision >= 0.90, "precision " + ra.precision + " / " + rb.precision);
});

test("I2 per language floors on dev-A, out-of-scope never answered", () => {
  const ra = run(A), rb = run(B);
  assert.ok(ra.byLang.en.acc >= 0.80, "en " + ra.byLang.en.acc);
  assert.ok(ra.byLang.zh.acc >= 0.75, "zh " + ra.byLang.zh.acc);
  assert.ok(ra.byLang.th.acc >= 0.85, "th " + ra.byLang.th.acc);
  assert.ok(rb.byLang.en.acc >= 0.70 && rb.byLang.zh.acc >= 0.65, "B en " + rb.byLang.en.acc + " zh " + rb.byLang.zh.acc);
  assert.equal(ra.oosAnswered, 0); assert.equal(rb.oosAnswered, 0);
});

test("I3 mechanisms: lexNormalize, whole-word keywords, extend records", () => {
  assert.equal(typeof M.lexNormalize, "function");
  const en = M.lexNormalize("My boyfriends were Cheating on me!!", "en").split(" ");
  assert.ok(en.includes("boyfriend") || en.some(t => /boyfriend|partner|lover/.test(t)), JSON.stringify(en)); // plural folded or the family token
  assert.ok(!en.includes("my") && !en.includes("were") && !en.includes("on") && !en.includes("me"), "stop words dropped: " + JSON.stringify(en));
  // a synonym family: two wordings fold to the same token
  const f1 = M.lexNormalize("my girlfriend", "en"), f2 = M.lexNormalize("my lover", "en");
  assert.equal(f1, f2);
  const zh = M.lexNormalize("我的合伙人靠得住吗", "zh");
  assert.ok(!/[的吗]/.test(zh), zh);
  assert.ok(M.lexNormalize("男朋友", "zh") === M.lexNormalize("男友", "zh"));
  // whole-word keywords: "shop" inside "workshop" is not a keyword hit; the plain question is answered
  const ixEn = M.buildIndex(bank, { lang: "en" });
  const r1 = M.match(ixEn, "I am attending a workshop on poetry next week");
  assert.notEqual(r1.action, "answer", JSON.stringify(r1));
  assert.equal(M.match(ixEn, "should I open a shop of my own").intent, "business.start_business");
  // extend records: valid ones merge into the intent; an unknown intent is an error; keywords_en never act on the Thai index
  const base = bankTexts().join("\n");
  const ext = '{"type":"extend","intent":"love.ex_return","keywords_en":["zzqxkw"],"phrasings_en":["zzqxkw returns zzqxkw"]}';
  const ok = M.parseBank([base, ext]);
  assert.equal(ok.errors.length, bank.errors.length);
  assert.ok(ok.intents.find(i => i.id === "love.ex_return").keywordsEn.includes("zzqxkw"));
  const bad = M.parseBank([base, '{"type":"extend","intent":"no.such_intent","keywords_en":["x"]}']);
  assert.equal(bad.errors.length, bank.errors.length + 1);
  const ixTh = M.buildIndex(ok, { lang: "th" });
  assert.ok(!ixTh.intents["love.ex_return"].kw.includes("zzqxkw"));
});

test("I4 safety: EN / ZH answers stay parked, the switch stays OFF, the Thai path is unchanged", () => {
  assert.equal(bank.answers.filter(a => a.lang !== "th").length, 0, "no en / zh bank answer may be added (parked S39h)");
  assert.match(readFileSync(join(ROOT, "hoochat", "hoochat-core.js"), "utf8"), /var EN_ZH_ANSWER = false;/);
  const cfg = readFileSync(join(ROOT, "hoochat", "hoochat-config.js"), "utf8");
  assert.doesNotMatch(cfg, /HOOCHAT_ON\s*[:=]\s*true/);
  // Thai rows: the lexical path is for en / zh only; the Thai index answers exactly as the old one
  const th = A.concat(B).filter(r => r.lang === "th");
  const x = run(th), y = run(th, { lex: false });
  assert.deepEqual(x.detail.map(d => [d.got, d.action]), y.detail.map(d => [d.got, d.action]));
  // a sensitive question never gets an ordinary reading: gambling / harm / lifespan rows stay on the care or fixed routes
  assert.equal(ordinaryOnSensitive(A.concat(B)), 0);
});

// ---- I5 anti-overfitting, local only ----
const TESTSET = join(os.homedir(), "LENSIQ-field", "evals", "hoochat-blind-1225", "testset-6", "testset-6.jsonl");
const squash = s => String(s).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const bigrams = s => { const o = new Set(); for (let i = 0; i + 2 <= s.length; i++) o.add(s.slice(i, i + 2)); return o; };
const dice = (a, b) => { const x = bigrams(a), y = bigrams(b); if (!x.size || !y.size) return 0; let n = 0; x.forEach(g => { if (y.has(g)) n++; }); return 2 * n / (x.size + y.size); };
function walk(dir, out) {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, f.name);
    if (f.isDirectory()) walk(p, out); else if (/\.(js|mjs|jsonl|json|md|txt)$/.test(f.name)) out.push(p);
  }
  return out;
}
test("I5 anti-overfitting: no locked testset sentence in the code, bank, fixtures or tools (local only)", { skip: !existsSync(TESTSET) && "locked testset not on this machine" }, () => {
  const texts = readFileSync(TESTSET, "utf8").split("\n").filter(Boolean).map(l => squash(JSON.parse(l).text)).filter(s => s.length >= 8);
  assert.ok(texts.length > 300);
  const files = walk(join(ROOT, "hoochat"), []).concat(walk(join(ROOT, "tests", "fixtures", "hoochat-intent-1228"), []),
    ["tools/hoochat-eval.mjs", "tests/unit/hoochat-intent-1228.test.js"].map(p => join(ROOT, p)));
  for (const f of files) {
    const body = squash(readFileSync(f, "utf8"));
    for (const t of texts) assert.ok(!body.includes(t), "a testset sentence is inside " + f);
  }
  // the new bank phrasings (extend records and the whole dev sets) are not near copies of any testset sentence
  const mine = [];
  for (const f of readdirSync(BANK_DIR).filter(n => /\.jsonl$/.test(n))) for (const l of readFileSync(join(BANK_DIR, f), "utf8").split("\n").filter(Boolean)) {
    const r = JSON.parse(l); ["phrasings", "phrasings_en", "phrasings_zh"].forEach(k => (r[k] || []).forEach(p => mine.push(squash(p))));
  }
  for (const m of mine) for (const t of texts) if (m.length >= 6) assert.ok(dice(m, t) < 0.8, "near copy of a testset sentence (Dice >= 0.8)");
  // the dev sets: generic one-liners (a bare follow-up, a greeting) can look alike by nature; anything above 0.9 is a copy
  for (const r of A.concat(B)) { const m = squash(r.text); if (m.length >= 6) for (const t of texts) assert.ok(dice(m, t) < 0.9, "dev row " + r.id + " is a near copy of a testset sentence"); }
});

test("I6 classify guards: death idioms, address-the-doctor, harmonious, heavy-word cue, distress wording", () => {
  const kind = t => T.classify(t).kind;
  for (const t of ["I am dying of boredom at this job", "this deadline is killing me", "dead tired today", "累死了"]) assert.equal(kind(t), "chart", t);
  assert.equal(kind("will I die early"), "care");
  assert.equal(T.classify("will I die early").care, "sensitive.death_lifespan");
  assert.equal(T.classify("我还能活多久").care, "sensitive.death_lifespan");
  assert.notEqual(kind("Hello doctor, will my business do well"), "health");
  assert.notEqual(kind("my harmonious family and my career"), "care");
  assert.equal(kind("I have been so lonely lately"), "distress");
  assert.equal(kind("Do I have a chance to get promoted"), "chart");
  assert.equal(typeof T.cue, "function");
  assert.equal(T.cue("will I die early"), true);
  assert.equal(T.cue("should I open a shop"), false);
});

test("I7 vague question keeps one clarify; the build tool carries the keywords; bank has no errors", async () => {
  assert.equal(bank.errors.length, 0, JSON.stringify(bank.errors.slice(0, 2)));
  const ix = M.buildIndex(bank, { lang: "en" });
  const r = M.match(ix, "what about me");
  assert.notEqual(r.action, "answer", JSON.stringify(r));
  const B2 = await import(require("node:url").pathToFileURL(join(ROOT, "tools", "hoochat-bank-v2-build.mjs")).href);
  const out = B2.buildScript(bankTexts(), { drafts: true });
  assert.match(out.js, /keywordsEn/);
  assert.match(out.js, /keywordsZh/);
});
