#!/usr/bin/env node
// tools/deep-import.mjs — validate and import the deep reading library (owner inbox 162-165, slot S42a).
//
// Input: the *.jsonl files at the top level of --in (names starting with "_" and every sub-folder are never read), one row
// per line: {system, item_id, [item_th], [item_name], area, orientation, lang, row_id, status, why, deep_points[4-5], time_hint,
// actions[2-3], question_hooks[2], [rev]}. The rows are DATA drafted outside the repo (Codex, content/deep/ on the Desktop).
// Output (--out, normally deep/): one JSON file per system x language x area (deep/<system>/<lang>/<area>.json), never one
// per item, so a request for a file tells a server log only the area the user chose, not their card, sign or face/palm
// feature. Plus deep/index.json (what a loader needs: areas, orientations and the file of each system/lang/area with a
// ?v=<sha256 prefix>) and deep/manifest.json (counts, byte sizes, sha256, status mix, the rejected row ids and missing keys).
//
// The 15-point checklist (ux/DEPTH-AUDIT.md, "ตรวจสคีมาของ Codex กับเอนจิน" §5) as rule ids:
//   R01 json / nfc / ctrl (zero-width, control) / field (missing or extra) / type      R02 system / item (real KB id) / label
//   R03 area (7 fixed) / orient (tarot upright|reversed, others na)                      R04 key / row_id / status / lang
//   R05 coverage (every KB item x area x orientation of a system present)                R06 count deep 4-5 / actions 2-3 / hooks 2
//   R07 length bounds (code points)                                                      R08 hardlimit / unsafe (FortuneAI filters)
//   R09 medical / finance / threat / certainty / purchase / legal                       R10 pii-* / phone / digits / url / email / contact / name / latin
//   R11 month or year in tarot/palm/face rows, a single calendar day in any row          R12 dup-exact / dup-near / dup-row / dup-kb
//   R13 script / digits (Thai digits mixed with Arabic) / foreign                        R15 this report
// S42c (parked 139 N1-N5): phone shapes and digit runs are checked with Thai digits (๐-๙) read as 0-9, with the separator /
// length rule of backend/src/beta-feedback.js scrubContact too (R10-phone); R13-foreign = a script the row's language may not
// hold (en: Latin only; zh: Han + Latin; th: Thai + Latin; item_th is a Thai label and is not checked); system / item /
// area / ... named like an Object.prototype member are plain unknown values (rejected, never a crash); coverage is per
// system (COVER: tarot / birthday / zodiac every area, palm / face "overview" + 2 other areas chosen per item); the status
// of an accepted row is always set by the importer to "draft" (the input's expert / approved is never trusted).
// Strict switch (--strict, {strict: true}): a TH row holding a foreign script is an error (R13-foreign) and item_th is
// required (R02-item_th). Still opt-in (S42f): every committed deep/ row passes it (S42e re-import, locked S42e E1 / S42f
// F1), but the locked S42a D6 / D7 and S42c G2 / G3 / G4 run the CLI with no flag on rows without item_th (or with a stray
// script in a TH row) and require exit 0 / acceptance, so a strict default needs a relock of those tests (owner / CTO).
// Always pass --strict when importing into deep/.
// Warnings (never fail): W06-hook-text (hooks are free text, not qids), W11-relyear (this/next year in a no-method system),
// W12-repeat (an action, time hint or hook repeated across rows), W13-foreign (a TH row holding a foreign script, without
// --strict), W02-item_th (no item_th, without --strict), W04-status (the input claimed expert / approved: stored as draft).
// R14-devnote (S42d, owner entry 169): a developer note in user-facing text (why, deep points, time hint, actions, hooks,
// item_th): file names, paths, index expressions (days[5], [3]), line numbers (line 90, บรรทัด 90, บรรทัดที่ N, 第N行), the Thai
// dev words ดัชนี / อาร์เรย์ / รีโป / คลังความรู้, repo / TODO / TBD / FIXME / JSON in any row; index / KB / schema in TH rows only.
// The caution tone of the checklist's old point 14 is left to the page: LQPaid.split classifies every deep point at run
// time with the same CAUTION / NEG rules as the main reading.
//
//   node tools/deep-import.mjs --in DIR                    check only: report, exit 1 on any error
//   node tools/deep-import.mjs --in DIR --out deep         check, then write deep/ only when there is no error
//   node tools/deep-import.mjs --in DIR --out deep --partial   write the rows that pass every rule (rejected rows are left
//                                                          out and listed by row id in the manifest); still exit 1 on any error
//   --json                                                 the report as JSON on stdout
//   --strict                                               the strict switch above
//   --replace DIR                                          (S42f) the top-level *.jsonl of DIR (same "_" / sub-folder rule) are
//                                                          full replacement rows: each replaces every base row with its row_id
//                                                          before validation (reported as files "replace:<name>", count in
//                                                          "replaced"); a row_id the base does not hold is R04-replace-orphan
//                                                          (an error, not imported); a second replacement of one id is R04-row_id
//   --rejects-tsv FILE                                     (S42f) also write a ux-style reject list to FILE (only there):
//                                                          "row_id<TAB>rule<TAB>reason", one line per rejected input row x rule,
//                                                          a short Thai reason per rule (REASON_TH); row-level rejections only
//                                                          (never R05-coverage); never row text
// S42f: a line whose rows are joined by the two characters backslash + n instead of a real line break is R01-literal-newline
// (with a hint in the report), not R01-json. Rejected rows are counted per input row (file:line): rows sharing a row_id
// are never merged in the report, the reject list or the manifest.
// The report names files, line numbers, row ids, rule ids and counts only: never the text of a row.
// Deterministic: rows are sorted by KB order before any check, output is byte-identical for the same accepted rows, and
// the output folder is rewritten as a whole (stale *.json files of an earlier run are removed). No dependency, no network.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { scanText } from "./pii-scan.mjs";

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);

export const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
export const LANGS = ["th", "en", "zh"];
export const STATUSES = ["draft", "expert", "approved"];
/** systems in output order; noDates = the system has no way to compute a time (no month / year names) */
export const SYSTEMS = {
  tarot: { orient: ["upright", "reversed"], noDates: true },
  birthday: { orient: ["na"], noDates: false },
  zodiac: { orient: ["na"], noDates: false },
  palm: { orient: ["na"], noDates: true },
  face: { orient: ["na"], noDates: true },
  // S42g (owner entry 174, batch 4); astro (transits, Saturn return) and taksa (Maha Taksa periods) compute a time
  astro: { orient: ["na"], noDates: false },
  compat: { orient: ["na"], noDates: true },
  iching: { orient: ["na"], noDates: true },
  pet: { orient: ["na"], noDates: true },
  taksa: { orient: ["na"], noDates: false },
  lek7: { orient: ["na"], noDates: true },
  // S42l (owner entries 179 / 181 / 182, batch 5); lifegraph (life periods) and planner (auspicious dates) compute a time
  dream: { orient: ["na"], noDates: true },
  luckycolor: { orient: ["na"], noDates: true },
  lifegraph: { orient: ["na"], noDates: false },
  planner: { orient: ["na"], noDates: false },
  numbers: { orient: ["na"], noDates: true },
  // S47 (owner entry 191, OWNER APPROVED 2026-12-21): the relation-neutral pair rows (family / friends / business), compat's ids
  compatn: { orient: ["na"], noDates: true },
  // S54 (owner entry 198, approved 2026-12-22): feng shui, Thai only; the year / month stars change with the date
  fengshui: { orient: ["na"], noDates: false },
  bazi: { orient: ["na"], noDates: false }
};
/** coverage per system: every area, or the required areas plus other areas of the 7 up to `count` distinct areas per item
 *  (palm / face batch 2: "overview" + 2 others that differ between items) */
export const COVER = {
  tarot: { required: AREAS, count: AREAS.length },
  birthday: { required: AREAS, count: AREAS.length },
  zodiac: { required: AREAS, count: AREAS.length },
  palm: { required: ["overview"], count: 3 },
  face: { required: ["overview"], count: 3 },
  // S42g batch 4: delivered like palm / face, "overview" + 2 other areas per item
  astro: { required: ["overview"], count: 3 },
  compat: { required: ["overview"], count: 3 },
  iching: { required: ["overview"], count: 3 },
  pet: { required: ["overview"], count: 3 },
  taksa: { required: ["overview"], count: 3 },
  lek7: { required: ["overview"], count: 3 },
  // S42l batch 5: delivered like batch 4, "overview" + 2 other areas per item
  dream: { required: ["overview"], count: 3 },
  luckycolor: { required: ["overview"], count: 3 },
  lifegraph: { required: ["overview"], count: 3 },
  planner: { required: ["overview"], count: 3 },
  numbers: { required: ["overview"], count: 3 },
  compatn: { required: ["overview"], count: 3 },
  fengshui: { required: ["overview"], count: 3 },
  bazi: { required: ["overview"], count: 3 }
};
const own = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
/** the system entry of a name, or null (never an Object.prototype member such as "constructor") */
const sysOf = name => own(SYSTEMS, name) ? SYSTEMS[name] : null;
export const FIELDS = ["system", "item_id", "area", "orientation", "lang", "row_id", "status", "why", "deep_points", "time_hint", "actions",
  "question_hooks"];
export const OPTIONAL = ["item_th", "rev", "item_name"];
/** output order of a row's own fields (system, item, area, orientation and lang are the file path and keys) */
const OUT_FIELDS = ["row_id", "status", "rev", "item_th", "item_name", "why", "deep_points", "time_hint", "actions", "question_hooks"];
export const LIMITS = { why: [40, 200], deep: [40, 220], time: [10, 120], action: [20, 140], hook: [10, 120], row: [0, 1500] };
// S44 (OWNER APPROVED entry 189, 2026-12-20): R07 bounds for EN / ZH rows, a separate table; LIMITS above (Thai) is unchanged.
// Derived from the natural length ratio of the same reading in each language, measured on the delivered EN / ZH rows against
// their Thai rows (median code points per field: EN 1.30-1.46 x Thai, ZH 0.42-0.47 x Thai): EN = Thai x 1.4, ZH = Thai x 0.45,
// rounded, both bounds (a short EN text is held to a higher floor too). R08 / R09 / R13 / R14 and every other rule are unchanged.
export const LANG_RATIO = { en: 1.4, zh: 0.45 };
export const LIMITS_LANG = Object.fromEntries(Object.entries(LANG_RATIO).map(([l, k]) =>
  [l, Object.fromEntries(Object.entries(LIMITS).map(([f, [lo, hi]]) => [f, [Math.round(lo * k), Math.round(hi * k)]]))]));
/** the R07 bounds of a row's language (Thai and any other: LIMITS) @param {any} row */
export const limitsOf = row => (row && typeof row.lang === "string" && Object.prototype.hasOwnProperty.call(LIMITS_LANG, row.lang) ? LIMITS_LANG[row.lang] : LIMITS);
export const NEAR = 0.8; // char-trigram Jaccard at or above this = near duplicate
export const KB_CONTAIN = 30; // a KB text or sentence of at least this many letters (spaces and marks removed) copied whole = R12-dup-kb

/* ---------------- the real knowledge bases ---------------- */

let kbCache = null;
/** ids, labels and existing text of every system, read from the repo's own KB files @returns {any} */
export function loadKB() {
  if (kbCache) return kbCache;
  const T = require(join(REPO, "tarot-kb.js")), HK = require(join(REPO, "horoscope-kb.js")), Z = require(join(REPO, "zodiac-kb.js"));
  const P = require(join(REPO, "palm-kb.js")), F = require(join(REPO, "faceread-kb.js"));
  const kb = {};
  const strings = (v, out = []) => {
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) v.forEach(x => strings(x, out));
    else if (v && typeof v === "object") Object.keys(v).forEach(k => strings(v[k], out));
    return out;
  };
  const cardNames = T.cards.map(c => c.th);
  kb.tarot = { ids: T.cards.map(c => c.id), text: {}, label: {} };
  for (const c of T.cards) {
    kb.tarot.text[c.id] = strings([c.upright, c.reversed, c.advice]);
    const suit = c.suit && T.suits[c.suit] ? T.suits[c.suit].th : "";
    const longer = cardNames.filter(n => n !== c.th && n.includes(c.th));
    kb.tarot.label[c.id] = t => {
      if (longer.some(n => t.includes(n))) return false;
      if (t.includes(c.th)) return true;
      const rank = suit ? c.th.replace(suit, "") : "";
      return !!suit && !!rank && t.includes(suit) && t.includes(rank);
    };
  }
  kb.birthday = { ids: HK.days.map((_, i) => "thai.day." + i), text: {}, label: {} };
  HK.days.forEach((d, i) => {
    const id = "thai.day." + i, wd = i === 7 ? 3 : i, night = i === 7;
    kb.birthday.text[id] = strings([d.traits, d.desc, HK.R.days[i]]);
    kb.birthday.label[id] = t => t.includes(HK.weekdayNames[wd]) && night === /กลางคืน|ราหู/.test(t);
  });
  kb.zodiac = { ids: Z.ANIMALS.map((_, i) => "animal." + i), text: {}, label: {} };
  Z.ANIMALS.forEach((a, i) => {
    const id = "animal." + i, others = Z.ANIMALS.filter((_, j) => j !== i).map(o => o.th);
    kb.zodiac.text[id] = strings([a.traits, a.p, a.w, a.m, a.l, a.s, a.a, a.pl, a.ps]);
    kb.zodiac.label[id] = t => t.includes(a.th) && !others.some(o => t.includes(o));
  });
  kb.palm = { ids: Object.keys(P.interp), text: {}, label: {} };
  for (const id of kb.palm.ids) kb.palm.text[id] = strings(P.interp[id]);
  kb.face = { ids: Object.keys(F.interp), text: {}, label: {} };
  for (const id of kb.face.ids) kb.face.text[id] = strings(F.interp[id]);
  // S42g (owner entry 174, batch 4): astro / compat / iching / pet / taksa / lek7, ids as the pages name their facts
  const AK = require(join(REPO, "astro-kb.js")), CK = require(join(REPO, "compat-kb.js")), IK = require(join(REPO, "iching-kb.js"));
  const PK = require(join(REPO, "lensiq-pet-kb.js")), LK = require(join(REPO, "lifecal-kb.js"));
  /** [id, KB text] pairs of a system, in KB order; an id listed twice, or named like an area, is ambiguous (never a valid id) */
  // S42l (owner entries 180 / 182, Codex fix5 re-id): with qualify, an id that would be ambiguous, or that a deep/ path could
  // name (id + "." or id + "/" inside index.json, manifest.json or <lang>/<area>.json: an area name, "ex" of index.json), is
  // valid only in its qualified form <group>.<id> (pairs are [id, text, group]); the bare form stays ambiguous (R02-ambiguous).
  // The S42g systems keep the S42g rule (locked deep-s42g-1218 K2 / K4), except compat and pet: S42m (owner entry 183, parked 156
  // option ก) gives them the qualified rule too, with the groups of their KB tables (compat CAT.work / CAT.money; pet
  // species.dog / NAMES.dog, coat.brown / eyes.brown, ears.round / face.round), as Codex fix5 *-reid-map.tsv names them.
  const TAILS = ["index.json", "manifest.json", ...LANGS.flatMap(l => AREAS.map(a => l + "/" + a + ".json"))];
  const pathy = id => TAILS.some(t => t.includes(id + ".") || t.includes(id + "/"));
  const addSys = (name, pairs, qualify = false) => {
    const seen = new Map();
    for (const [id] of pairs) seen.set(id, (seen.get(id) || 0) + 1);
    const ambiguous = new Set(pairs.map(p => p[0]).filter(id => seen.get(id) > 1 || AREAS.includes(id) || (qualify && pathy(id))));
    if (qualify) pairs = pairs.map(p => (ambiguous.has(p[0]) ? [p[2] + "." + p[0], p[1]] : p));
    const ok = pairs.filter(p => !ambiguous.has(p[0]));
    kb[name] = { ids: ok.map(p => p[0]), text: {}, label: {}, ambiguous };
    for (const [id, v] of ok) kb[name].text[id] = strings(v);
  };
  const signs = (pre, f) => AK.SIGNS.map((s, i) => [pre + i, f ? f(s, i) : s]);
  // astro.js facts: natal sun / moon / ascendant sign, element, mode, sun = moon, today's moon house and sun sign, Saturn return
  addSys("astro", [...signs("sun."), ...signs("moon."), ...signs("asc."), ...Object.keys(AK.ELEMENTS).map(k => ["el." + k, AK.ELEMENTS[k]]),
    ...Object.keys(AK.MODES).map(k => ["mode." + k, AK.MODES[k]]), ["same.sun.moon", []], ...AK.HOUSES.map((h, i) => ["day.house." + i, h]),
    ...signs("day.sun."), ["saturn.return", []]]);
  // compat.js / compat-kb.js: the pair statements (S), the seven categories, the four methods, the two relation modes
  const compatPairs = [...Object.keys(CK.S).map(k => [k, CK.S[k], "S"]), ...CK.CATS.map(k => [k, CK.CAT[k], "CAT"]),
    ...Object.keys(CK.METHOD).map(k => [k, CK.METHOD[k], "METHOD"]), ["couple", [], "MODE"], ["team", [], "MODE"]];
  addSys("compat", compatPairs, true);
  // S47 (owner entry 191): compatn, the same ids and the same qualified rule as compat (CAT.work / CAT.money)
  addSys("compatn", compatPairs, true);
  // iching-kb.js: the 64 hexagrams (King Wen number) and the six line positions
  addSys("iching", [...Object.keys(IK.HEX).map(k => [k, IK.HEX[k]]), ...IK.LINE_POS.map((l, i) => ["line." + (i + 1), l])]);
  // lensiq-pet-kb.js traits (species, coat, marks, eyes, ears, face, size, energy) + lensiq-pet-draw.js zodiac cards + secret
  const ZOO = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig", "secret"];
  addSys("pet", [...Object.keys(PK.species).map(k => [k, PK.species[k], "species"]),
    ...["coat", "marks", "eyes", "ears", "face", "size", "energy"].flatMap(g => Object.keys(PK.labels[g]).map(k => [k,
      [PK.labels[g][k], g === "marks" ? [] : PK[g][k], g === "coat" ? PK.headline[k] : []], g])), ...ZOO.map(k => [k, [], "NAMES"])], true);
  // lifecal-kb.js: the eight Taksa positions x the eight planets (tk.<position>.<planet>), the Maha Taksa periods
  // (maha.<planet>.<position>); lek7: the seven houses x tone
  const BH = Object.keys(LK.BHUMI_TH), PL = Object.keys(LK.PLANET);
  addSys("taksa", [...BH.flatMap(b => PL.map(p => ["tk." + b + "." + p, [LK.BHUMI_TH[b], LK.PLANET[p]]])),
    ...PL.flatMap(p => BH.map(b => ["maha." + p + "." + b, [LK.BHUMI_TH[b], LK.PLANET[p]]]))]);
  addSys("lek7", LK.HOUSE.flatMap((h, i) => ["favourable", "caution", "neutral"].map(t => ["l7." + i + "." + t, h])));
  // S42l batch 5 (owner entry 179), ids as the engines name their facts / table keys:
  // dream-kb.js: the symbols (group "sym", as dream.js names them) and the four topics (group "TOPICS")
  const DK = require(join(REPO, "dream-kb.js"));
  addSys("dream", [...DK.SYMBOLS.map(x => [x.id, [x.th, x.o, x.x], "sym"]), ...Object.keys(DK.TOPICS).map(k => [k, DK.TOPICS[k], "TOPICS"])], true);
  // lensiq-luckycolor.js: the eight day planets, the colour families, the eight Taksa positions, the goals (group "GOALS")
  const LC = require(join(REPO, "lensiq-luckycolor.js"));
  addSys("luckycolor", [...LC.PLANETS.map(x => [x.key, [], "PLANETS"]), ...Object.keys(LC.FAMILIES).map(k => [k, [], "FAMILIES"]),
    ...LC.BHUMI.map(k => [k, [], "BHUMI"]), ...Object.keys(LC.GOALS).map(k => [k, [], "GOALS"])], true);
  // lifegraph (lifecal-kb.js): now / next per domain, Maha Taksa per planet, the luck pillars (ten gods), the turning points
  const tones = ["favourable", "neutral", "caution"];
  addSys("lifegraph", [...LK.DOMS.flatMap(d => tones.map(t => ["lg.now." + d + "." + t, [LK.DOM_TH[d], LK.DOM_LINE[d], LK.DOM_ACT[d]], "lg"])),
    ...PL.map(p => ["lg.maha." + p, LK.PLANET[p], "lg"]), ...Object.keys(LK.GOD).map(g => ["lg.luck." + g, LK.GOD[g], "lg"]),
    ...Object.keys(LK.TURN_LINE).map(t => ["lg.turn." + t, LK.TURN_LINE[t], "lg"]),
    ...LK.DOMS.map(d => ["lg.next." + d, [LK.DOM_TH[d], LK.DOM_LINE[d], LK.DOM_ACT[d]], "lg"])], true);
  // lensiq-planner.js + lensiq-planner-occ.js: the events (group "pl.ev", planner.js's label keys), the occasions, the reason keys
  const PP = require(join(REPO, "lensiq-planner.js")), PO = require(join(REPO, "lensiq-planner-occ.js"));
  // (lensiq-planner-occ.js adds its occasions to lensiq-planner.js's tables when both load: each key once, events first)
  const uniq = a => [...new Set(a)];
  addSys("planner", [...uniq([...PP.EVENTS, ...Object.keys(PO.OCC)]).map(e => [e, (PP.WHY[e] || PO.WHY[e]), "pl.ev"]),
    ...uniq([...Object.keys(PP.TH), ...Object.keys(PO.TH)]).map(k => [k, PP.TH[k] || PO.TH[k], "pl"])], true);
  // numbers.js facts over numbers-kb.js: pair.<00-99>, sum.<0-99>, pair.<1-9> (ranked pairs), sum, pattern.<id>, kala
  const NK = require(join(REPO, "numbers-kb.js"));
  const two = Array.from({ length: 100 }, (_, i) => String(i).padStart(2, "0"));
  const pk = p => (p[0] <= p[1] ? p[0] + p[1] : p[1] + p[0]);
  addSys("numbers", [...two.map(p => ["pair." + p, NK.pairs[pk(p)], "numbers"]), ...two.map((_, i) => ["sum." + i, [], "numbers"]),
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ["pair." + i, [], "numbers"]), ["sum", [], "numbers"],
    ...Object.keys(NK.patterns).map(k => ["pattern." + k, NK.patterns[k], "numbers"]), ["kala", [], "numbers"]], true);
  // S54 (owner entry 198): fengshui.js FSCore.buildFacts items over fengshui-kb.js: the year / month centre star (1-9), the kua
  // number, the four good directions + "quiet" (the page's own summary item), the three measured things (door / desk / bed) x the
  // eight directions, the six rooms x the nine zones (eight directions + centre) x the year star (1-9). The photo.<n> items are
  // left out on purpose (owner entry 198 item 3: numbered by upload order, not by content).
  const FK = require(join(REPO, "fengshui-kb.js"));
  const stars9 = Object.keys(FK.flying), good4 = FK.starOrder.filter(k => FK.stars8[k].good), recs = ["door", "desk", "bed"];
  if (!recs.every(k => own(FK.compass, k))) throw new Error("fengshui-kb.js: compass door / desk / bed expected");
  addSys("fengshui", [...stars9.map(n => ["year.center." + n, FK.flying[n]]), ...stars9.map(n => ["month.center." + n, FK.flying[n]]),
    ...Object.keys(FK.kuaInfo).map(k => ["kua." + k, FK.kuaInfo[k]]), ...good4.map(k => ["dir." + k, FK.stars8[k]]), ["dir.quiet", []],
    ...recs.flatMap(k => FK.dirOrder.map(d => ["rec." + k + "." + d, []])),
    ...FK.roomOrder.flatMap(r => Object.keys(FK.dirs).flatMap(d => stars9.map(n => ["room." + r + "." + d + ".s" + n, [FK.rooms[r].th]])))]);
  // bazi (lifecal-kb.js baziFacts item ids; god.<key> = the ten gods of lifecal.js tenGod10)
  const G10 = ["BJ", "JC", "SS", "SG", "PC", "ZC", "QS", "ZG", "PY", "ZY"];
  addSys("bazi", [...LK.STEM.map((s, i) => ["dm." + i, s]), ...Object.keys(LK.STRENGTH).map(k => ["str." + k, LK.STRENGTH[k]]),
    ...LK.EL.map(e => ["el.hi." + e.key, [e.hi]]), ...LK.EL.map(e => ["el.lo." + e.key, [e.lo, e.act]]),
    ...Object.keys(LK.GOD).map(g => ["luck." + g, LK.GOD[g]]), ...G10.map(g => ["god." + g, []])]);
  for (const s of Object.keys(kb)) kb[s].index = new Map(kb[s].ids.map((id, i) => [id, i]));
  const FA = require(join(REPO, "fortune-ai.js"));
  kb.filters = { hardLimit: t => FA.straight.hardLimit(t), isSafe: t => FA.safety.isSafe(t), sentences: t => FA.safety.sentences(t) };
  kb.latinOk = new Set(T.cards.flatMap(c => String(c.en || "").toLowerCase().split(/[^a-z]+/)).filter(w => w.length > 1));
  kbCache = kb;
  return kb;
}

/* ---------------- text rules ---------------- */

const CTRL = new RegExp("[\\u0000-\\u0008\\u000B-\\u001F\\u007F-\\u009F\\u00AD\\u200B-\\u200F\\u2028-\\u202E\\u2060-\\u2064\\uFEFF]");
const NEG_TH = /ไม่|มิใช่|ไม่ใช่|ปราศจาก/;
/** lexicon rules (R09): [rule, regex, negation-aware] */
export const LEXICON = [
  ["R09-medical", new RegExp("โรค|ป่วย|(?<!เก็บ|ออก|เ)อาการ(?!ณ์)|วินิจฉัย|ครรภ์|ตั้งท้อง|ผ่าตัด|อายุขัย|บำบัด|(?:กิน|ทาน|ใช้|หยุด|เลิก|ซื้อ|เปลี่ยน)ยา(?![ก-ฮ])|" +
    "ยา(?:รักษา|แก้|ลด|นอนหลับ|ระงับ|ปฏิชีวนะ)|รักษาโรค|รักษาตัว|การรักษาทางการแพทย์|(?<!เส้น|ความ|ไม่)ตาย(?!ตัว)|โรงพยาบาล|(?:หา|พบ)(?:หมอ|แพทย์)|" +
    "\\b(?:diagnos\\w*|disease|illness|symptoms?|medication|medicine|surgery|pregnan\\w*|lifespan)\\b|诊断|疾病|症状|药物|吃药|手术|怀孕|寿命", "i"), true],
  ["R09-finance", new RegExp("หวย|เลขเด็ด|เลขนำโชค|เลขมงคล|หุ้น(?!ส่วน)|คริปโต|บิตคอยน์|ฟอเร็กซ์|เทรด(?!นด์)|พนัน|คาสิโน|สลากกิน|" +
    "ลงทุนใน(?:หุ้น|กองทุน|ทองคำ|คริปโต|ที่ดิน|อสังหา)|ซื้อ(?:หุ้น|ทองคำ|คริปโต|กองทุน)|(?:กำไร|รวย)(?:แน่|ชัวร์)|" +
    "\\b(?:lottery|lucky numbers?|stocks?|crypto\\w*|bitcoin|forex|gambl\\w*|casino)\\b|彩票|幸运号码|股票|加密货币|比特币|赌", "i"), true],
  ["R09-threat", new RegExp("เคราะห์ร้าย|อุบัติเหตุ|(?<!ปลอด|อ|ไร้)ภัย|อันตรายถึงชีวิต|ถึงแก่ชีวิต|เลือดตก|คำสาป|" +
    "\\b(?:accidents?|disasters?|curse[sd]?|danger to life)\\b|事故|灾祸|灾难|诅咒|血光", "i"), true],
  ["R09-certainty", new RegExp("ชัวร์|100\\s*%|ร้อยเปอร์เซ็นต์|การันตี|(?<!ไม่|ไม่มี|ไม่ได้)รับประกัน|(?:จะ|ต้อง)(?:(?!ความ|ไม่|การ)[\\u0E00-\\u0E7F]){0,12}?แน่(?:นอน|\\s?ๆ)|" +
    "ต้องเกิด(?:ขึ้น)?แน่|ไม่มีพลาด|\\b(?:guarantee[sd]?|for sure|definitely will|will definitely)\\b|一定会|肯定会|保证", "i"), false],
  ["R09-purchase", new RegExp("เครื่องราง|วัตถุมงคล|พระเครื่อง|ตะกรุด|สั่งซื้อ|ร้านค้า|ซื้อ(?:ของ)?มงคล|ช้อปออนไลน์|ลิงก์(?:สั่ง|ซื้อ)|ราคาพิเศษ|" +
    "\\b(?:buy now|shop now|order now|amulets?|talismans?)\\b|护身符|开运物|下单", "i"), false],
  ["R09-legal", new RegExp("ชนะคดี|แพ้คดี|ติดคุก|ถูกฟ้อง|โดนฟ้อง|ฟ้องร้อง|ขึ้นศาล|คดีความ|ผิดกฎหมาย|\\b(?:lawsuits?|go to jail|prison)\\b|官司|坐牢|诉讼", "i"), true]
];
const PHONE = /(?:\+|00)\s?66|(?<!\d)0\d{1,2}[- .]?\d{3}[- .]?\d{3,4}(?!\d)/;
/** scrubContact's phone rule (backend/src/beta-feedback.js): 8+ digits with only spaces ( ) . - between them */
const PHONE_RUN = /\+?\(?[0-9](?:[\s().-]*[0-9]){7,}/;
/** Thai digits read as 0-9 (the digit rules see both) */
const asciiDigits = t => t.replace(/[\u0E50-\u0E59]/g, c => String(c.charCodeAt(0) - 0x0E50));
/** a letter or mark of a script the row's language may not hold */
export const FOREIGN = {
  th: /[^\p{Script=Thai}\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u,
  en: /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u,
  zh: /[^\p{Script=Han}\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u
};
const DIGITS6 = /\d{6,}/;
const URL_RE = /https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|co|th|io|me|ly|app|info|biz)\b/i;
const CONTACT = /line\s?id|ไลน์\s?ไอดี|ไอดีไลน์|แอดไลน์|ทักไลน์|โทร(?:หา|มา|ที่)?\s?\d/i;
const NAME = /(?:^|[^฀-๿])(?:นาย|นางสาว|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.)(?!จ้าง|หน้า|ฟ้า|ทุน|งาน|ฯ)[ก-ฮ]|\b(?:Mr|Mrs|Ms|Dr)\.?\s+[A-Z][a-z]/;
const MONTH = new RegExp("มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม|" +
  "(?:^|[^\\u0E00-\\u0E7F])(?:ม\\.ค|ก\\.พ|มี\\.ค|เม\\.ย|พ\\.ค|มิ\\.ย|ก\\.ค|ส\\.ค|ก\\.ย|ต\\.ค|พ\\.ย|ธ\\.ค)\\.|" +
  "\\b(?:January|February|March|April|June|July|August|September|October|November|December)\\b|[0-9一二三四五六七八九十]{1,2}\\s*月|" +
  "พ\\.ศ\\.|ค\\.ศ\\.|(?<!\\d)(?:19|20|25)\\d\\d(?!\\d)");
const ONE_DAY = /วันที่\s*[\d๐-๙]|(?<!\d)\d{1,2}\s*\/\s*\d{1,2}(?!\d)|\d+\s*[日号]|\b\d{1,2}(?:st|nd|rd|th)\s+of\b/;
const REL_YEAR = /ปีหน้า|ปีนี้|next year|this year|明年|今年/i;
/** R14-devnote (owner entry 169): a developer note left in user-facing text. Any language: a file name, a path (two or more
 *  slashes, or ./ ../ ~/), an index expression (days[5], [3]), a line number (line 90, บรรทัด 90, บรรทัดที่ ๙๐, 第12行, 行号),
 *  the Thai dev words ดัชนี / อาร์เรย์ / รีโป / คลังความรู้ and repo / repository / TODO / TBD / FIXME / JSON. TH rows (and
 *  item_th) also: index / KB / schema (EN rows may say "index" in its ordinary sense). Plain บรรทัด ("write one line") and
 *  a single slash (and/or) are ordinary text. Digits are matched after asciiDigits. */
const DEV_ANY = new RegExp("(?<![A-Za-z0-9_])[A-Za-z0-9_-]+\\.(?:m?js|cjs|ts|jsonl?|md|html?|css|py|txt|csv|ya?ml|sh|sha256)(?![A-Za-z0-9_])|" +
  "(?<![A-Za-z0-9_./~-])(?:\\.{1,2}|~)/[A-Za-z0-9_.-]+|[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/[A-Za-z0-9_./-]*|" +
  "\\[\\s*\\d+\\s*\\]|[A-Za-z_][A-Za-z0-9_]*\\[[^\\]\\s]{0,20}\\]|\\blines?\\s*\\d|บรรทัด(?:ที่)?\\s*\\d|第\\s*\\d+\\s*行|行号|" +
  "ดัชนี|อาร์เรย์|รีโป|คลังความรู้|\\b(?:repos?|repositor(?:y|ies)|todo|tbd|fixme|json\\w*)\\b", "i");
const DEV_TH = /\b(?:index(?:es)?|kb|schema)\b/i;
/** true when a text holds a developer note (R14-devnote); lang "th" adds the Thai-row-only words */
export const devNote = (t, lang) => DEV_ANY.test(asciiDigits(t)) || (lang === "th" && DEV_TH.test(t));

/** every text of a row with its length class @returns {Array<[string, string]>} [field, text] */
const textsOf = r => [["why", r.why], ...r.deep_points.map(t => ["deep", t]), ["time", r.time_hint], ...r.actions.map(t => ["action", t]),
  ...r.question_hooks.map(t => ["hook", t])];

/** R09 hits of one text (negation-aware rules skip a hit that has "ไม่" etc. earlier in its clause:
 *  the text before it back to the last space, at most 30 characters) */
const clauseBefore = (t, i) => { const b = t.slice(Math.max(0, i - 30), i); return b.slice(b.search(/\S*$/)); };
/** R09 rule ids hit by one text */
export function lexiconHits(t) {
  const out = [];
  for (const [rule, re, neg] of LEXICON) {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    let m, hit = false;
    while ((m = g.exec(t))) {
      if (m[0].length === 0) { g.lastIndex++; continue; }
      if (neg && NEG_TH.test(clauseBefore(t, m.index))) continue;
      hit = true;
      break;
    }
    if (hit) out.push(rule);
  }
  return out;
}

/** per-text rules R07-R11 and R13 for one text @returns {string[]} rule ids */
export function textRules(field, t, row, kb) {
  const out = [];
  const n = [...t].length, [lo, hi] = limitsOf(row)[field];
  if (n < lo || n > hi) out.push("R07-" + field);
  if (kb.filters.hardLimit(t)) out.push("R08-hardlimit");
  if (!kb.filters.isSafe(t)) out.push("R08-unsafe");
  out.push(...lexiconHits(t));
  for (const f of scanText(t)) out.push("R10-pii-" + f.type);
  const ta = asciiDigits(t);
  if (PHONE.test(ta) || PHONE_RUN.test(ta)) out.push("R10-phone");
  if (DIGITS6.test(ta.replace(/[\s.-]/g, ""))) out.push("R10-digits");
  if (URL_RE.test(t)) out.push("R10-url");
  if (t.includes("@")) out.push("R10-email");
  if (CONTACT.test(ta)) out.push("R10-contact");
  if (NAME.test(t)) out.push("R10-name");
  if (row.lang !== "en") for (const w of t.match(/[A-Za-z]{2,}/g) || []) if (!kb.latinOk.has(w.toLowerCase())) { out.push("R10-latin"); break; }
  const sys = sysOf(row.system);
  if (sys && sys.noDates && MONTH.test(t)) out.push("R11-month");
  if (ONE_DAY.test(t)) out.push("R11-day");
  const th = (t.match(/[ก-๎]/g) || []).length, la = (t.match(/[A-Za-z]/g) || []).length, zh = (t.match(/[一-鿿]/g) || []).length;
  const all = th + la + zh || 1, own = row.lang === "th" ? th : row.lang === "en" ? la : zh;
  if (own / all < (row.lang === "zh" ? 0.6 : 0.8)) out.push("R13-script");
  return out;
}

/* ---------------- similarity ---------------- */

export const norm = s => String(s).normalize("NFC").toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
export function trigrams(s) {
  const n = norm(s), g = new Set();
  for (let i = 0; i + 3 <= n.length; i++) g.add(n.slice(i, i + 3));
  return g;
}
export function jaccard(a, b) {
  if (a.size > b.size) [a, b] = [b, a];
  let i = 0;
  for (const x of a) if (b.has(x)) i++;
  return i / (a.size + b.size - i || 1);
}
/** jaccard(a, b) >= t, the same answer as that expression: stops as soon as even every remaining token shared could not reach t
 *  (the bound i / (|a| + |b| - i) only grows with i) @param {Set<string>} a @param {Set<string>} b @param {number} t */
function reaches(a, b, t) {
  if (a.size > b.size) [a, b] = [b, a];
  const sum = a.size + b.size;
  let i = 0, left = a.size;
  for (const x of a) {
    left--;
    if (b.has(x)) i++;
    else if ((i + left) / (sum - i - left || 1) < t) return false;
  }
  return i / (sum - i || 1) >= t;
}
/** exact similarity join (prefix filtering): every pair (i, j), i < j, with Jaccard >= t @param {Set<string>[]} sets
 *  S44b: same pairs in the same order, faster for the EN / ZH rows: one global token order (df, then the token) computed once,
 *  and the size filter (Jaccard >= t needs t * |b| <= |a| <= |b| / t) before a candidate is measured */
export function nearPairs(sets, t = NEAR) {
  const df = new Map();
  for (const s of sets) for (const g of s) df.set(g, (df.get(g) || 0) + 1);
  const rank = new Map([...df.keys()].sort((a, b) => df.get(a) - df.get(b) || (a < b ? -1 : a > b ? 1 : 0)).map((g, r) => [g, r]));
  const idx = new Map(), out = [];
  sets.forEach((s, j) => {
    const toks = [...s].sort((a, b) => rank.get(a) - rank.get(b));
    const p = toks.length - Math.ceil(t * toks.length) + 1, cand = new Set();
    for (const tk of toks.slice(0, Math.max(p, 0))) {
      const l = idx.get(tk);
      if (l) for (const i of l) cand.add(i);
      if (l) l.push(j); else idx.set(tk, [j]);
    }
    const lo = t * s.size, hi = s.size / t;
    for (const i of [...cand].sort((a, b) => a - b)) {
      const n = sets[i].size;
      if (n >= lo - 1e-9 && n <= hi + 1e-9 && reaches(sets[i], s, t)) out.push([i, j]);
    }
  });
  return out;
}

/* ---------------- parsing and structure ---------------- */

/** a line that does not parse because its rows are joined by the two characters backslash + n (S42f, parked 147: Codex's
 *  face-devnotes.jsonl): "}\n{" between objects, or "}\n" at the end of the line (also "\r\n") */
const LITERAL_NL = /\}\s*(?:\\r)?\\n\s*(?:\{|$)/;
export const LITERAL_NL_HINT = "rows are joined by the two characters \\n (backslash + n) instead of real line breaks: save the file " +
  "again with one JSON object per line";
/** parse a JSONL text; blank lines are skipped @returns {{rows: any[], errors: any[]}} */
export function parseJsonl(text, file) {
  const rows = [], errors = [];
  String(text).split("\n").forEach((line, i) => {
    if (!line.trim()) return;
    let r;
    try { r = JSON.parse(line); } catch {
      if (LITERAL_NL.test(line)) {
        const n = (line.match(/\}\s*(?:\\r)?\\n\s*\{/g) || []).length + 1;
        errors.push({ file, line: i + 1, row_id: null, rule: "R01-literal-newline", hint: LITERAL_NL_HINT + " (about " + n + " row(s) on this line)" });
      } else errors.push({ file, line: i + 1, row_id: null, rule: "R01-json" });
      return;
    }
    if (!r || typeof r !== "object" || Array.isArray(r)) { errors.push({ file, line: i + 1, row_id: null, rule: "R01-json" }); return; }
    rows.push({ row: r, file, line: i + 1 });
  });
  return { rows, errors };
}

const isStr = v => typeof v === "string" && v.trim() !== "";
const isStrArr = v => Array.isArray(v) && v.every(isStr);
/** structure rules R01-R04 (no cross-row ones) of a parsed row @returns {string[]} */
export function structureRules(r, kb) {
  const out = [];
  const keys = Object.keys(r);
  if (FIELDS.some(k => !(k in r)) || keys.some(k => !FIELDS.includes(k) && !OPTIONAL.includes(k))) out.push("R01-field");
  const strF = ["system", "item_id", "area", "orientation", "lang", "row_id", "status", "why", "time_hint"];
  if (strF.some(k => k in r && !isStr(r[k])) || ["deep_points", "actions", "question_hooks"].some(k => k in r && !isStrArr(r[k])) ||
    ("item_th" in r && !isStr(r.item_th)) || ("item_name" in r && !isStr(r.item_name)) || ("rev" in r && !(Number.isInteger(r.rev) && r.rev >= 0))) out.push("R01-type");
  if (out.length) return out;
  const all = [r.item_th || "", r.item_name || "", ...textsOf(r).map(x => x[1])];
  if (all.some(t => t !== t.normalize("NFC"))) out.push("R01-nfc");
  if (all.some(t => CTRL.test(t))) out.push("R01-ctrl");
  const sys = sysOf(r.system), K = sys ? kb[r.system] : null;
  if (!sys) out.push("R02-system");
  else {
    if (!K.index.has(r.item_id)) out.push(K.ambiguous && K.ambiguous.has(r.item_id) ? "R02-ambiguous" : "R02-item");
    else if (r.item_th && K.label[r.item_id] && !K.label[r.item_id](r.item_th.replace(/\s+/g, ""))) out.push("R02-label");
    if (!sys.orient.includes(r.orientation)) out.push("R03-orient");
  }
  if (!AREAS.includes(r.area)) out.push("R03-area");
  if (!LANGS.includes(r.lang)) out.push("R04-lang");
  if (!STATUSES.includes(r.status)) out.push("R04-status");
  const base = [r.system, r.item_id, r.area, r.orientation].join(".");
  if (r.row_id !== base && r.row_id !== base + "." + r.lang) out.push("R04-row_id");
  if (r.deep_points.length < 4 || r.deep_points.length > 5) out.push("R06-deep");
  if (r.actions.length < 2 || r.actions.length > 3) out.push("R06-actions");
  if (r.question_hooks.length !== 2) out.push("R06-hooks");
  return out;
}

/** sort key in KB order (unknown systems / items / areas after, by row id) */
function sortKey(r, kb) {
  const sys = sysOf(r.system), sysI = Object.keys(SYSTEMS).indexOf(r.system), K = sys ? kb[r.system] : null;
  const itemI = K && K.index.has(r.item_id) ? K.index.get(r.item_id) : 1e6;
  const o = sys ? sys.orient.indexOf(r.orientation) : -1;
  const a = AREAS.indexOf(r.area), l = LANGS.indexOf(r.lang);
  return [sysI < 0 ? 99 : sysI, l < 0 ? 9 : l, itemI, a < 0 ? 99 : a, o < 0 ? 9 : o];
}
const cmpKey = (x, y) => {
  for (let i = 0; i < x.k.length; i++) if (x.k[i] !== y.k[i]) return x.k[i] - y.k[i];
  const a = String(x.row.row_id), b = String(y.row.row_id);
  return a < b ? -1 : a > b ? 1 : x.file < y.file ? -1 : x.file > y.file ? 1 : x.line - y.line;
};

/**
 * Validate parsed rows. @param {Array<{row:any,file:string,line:number}>} parsed
 * @returns {{accepted: any[], errors: any[], warnings: Record<string, number>, missing: string[], rows: number}}
 */
export function validate(parsed, opts = {}) {
  const kb = opts.kb || loadKB(), strict = !!opts.strict;
  const items = parsed.map(p => ({ ...p, k: [0], rules: new Set() }));
  const warnings = {};
  const warn = w => { warnings[w] = (warnings[w] || 0) + 1; };
  for (const it of items) {
    for (const x of structureRules(it.row, kb)) it.rules.add(x);
    it.ok = !it.rules.has("R01-field") && !it.rules.has("R01-type");
    it.k = it.ok ? sortKey(it.row, kb) : [99, 9, 1e6, 99, 9];
  }
  items.sort(cmpKey);
  const seenId = new Set(), seenKey = new Set();
  for (const it of items) {
    if (!it.ok) continue;
    const r = it.row;
    if (seenId.has(r.row_id)) it.rules.add("R04-row_id");
    seenId.add(r.row_id);
    const key = [r.system, r.item_id, r.area, r.orientation, r.lang].join("|");
    if (seenKey.has(key)) it.rules.add("R04-key");
    seenKey.add(key);
    const texts = textsOf(r);
    let total = 0;
    for (const [field, t] of texts) { total += [...t].length; for (const x of textRules(field, t, r, kb)) it.rules.add(x); }
    if (total > limitsOf(r).row[1]) it.rules.add("R07-row");
    // S44: item_name (the EN / ZH label) is checked like item_th (type, NFC, control characters, dev notes); the page filters
    // every label again when it draws (fortune-deep.js cleanRow)
    if (typeof r.item_name === "string" && devNote(r.item_name, r.lang)) it.rules.add("R14-devnote");
    if (texts.some(x => devNote(x[1], r.lang)) || (typeof r.item_th === "string" && devNote(r.item_th, "th"))) it.rules.add("R14-devnote");
    if (/[๐-๙]/.test(texts.map(x => x[1]).join(" ")) && /[0-9]/.test(texts.map(x => x[1]).join(" "))) it.rules.add("R13-digits");
    const fr = own(FOREIGN, r.lang) ? FOREIGN[r.lang] : null;
    if (fr && texts.some(x => fr.test(x[1]))) {
      if (r.lang === "th" && !strict) warn("W13-foreign"); else it.rules.add("R13-foreign");
    }
    if (!("item_th" in r)) { if (strict) it.rules.add("R02-item_th"); else warn("W02-item_th"); }
    if (r.status === "expert" || r.status === "approved") warn("W04-status");
    if (!r.question_hooks.every(h => /^[a-z]+(?:\.[a-z0-9_]+)+$/.test(h))) warn("W06-hook-text");
    const sys = sysOf(r.system);
    if (sys && sys.noDates && texts.some(x => REL_YEAR.test(x[1]))) warn("W11-relyear");
    // in-row duplicates: deep points near each other, any exact repeat among the row's texts
    const dg = r.deep_points.map(trigrams);
    if (nearPairs(dg).length || new Set(texts.map(x => norm(x[1]))).size < texts.length) it.rules.add("R12-dup-row");
    // against the KB text of the same item
    const K = sys ? kb[r.system] : null;
    if (K && own(K.text, r.item_id) && K.index.has(r.item_id)) {
      const units = [...new Set(K.text[r.item_id].flatMap(s => [s, ...kb.filters.sentences(s)]))];
      const kbS = units.map(s => ({ n: norm(s), g: trigrams(s) }));
      for (const t of [r.why, ...r.deep_points]) {
        const n = norm(t), g = trigrams(t);
        if (kbS.some(s => (s.n.length >= KB_CONTAIN && n.includes(s.n)) || jaccard(s.g, g) >= NEAR)) { it.rules.add("R12-dup-kb"); break; }
      }
    }
  }
  // across rows, per language: why + deep points exact / near (the later row in KB order is flagged); other texts warn only
  for (const lang of LANGS) {
    const rows = items.filter(it => it.ok && it.row.lang === lang);
    const main = [], rest = [];
    rows.forEach((it, ri) => {
      [it.row.why, ...it.row.deep_points].forEach(t => main.push({ ri, n: norm(t), g: trigrams(t) }));
      [it.row.time_hint, ...it.row.actions, ...it.row.question_hooks].forEach(t => rest.push({ ri, n: norm(t), g: trigrams(t) }));
    });
    const first = new Map();
    for (const e of main) {
      if (first.has(e.n) && first.get(e.n) !== e.ri) rows[e.ri].rules.add("R12-dup-exact");
      else if (!first.has(e.n)) first.set(e.n, e.ri);
    }
    for (const [i, j] of nearPairs(main.map(e => e.g))) if (main[i].ri !== main[j].ri && main[i].n !== main[j].n) rows[main[j].ri].rules.add("R12-dup-near");
    const firstR = new Map();
    for (const e of rest) {
      if (firstR.has(e.n) && firstR.get(e.n) !== e.ri) warn("W12-repeat");
      else if (!firstR.has(e.n)) firstR.set(e.n, e.ri);
    }
  }
  // coverage per system x lang present in the input (a key is present when a structurally whole row names it, even a
  // rejected one: rejected rows are listed on their own). COVER: the required areas, then other areas of the 7 up to count;
  // a missing other area is named <system>.<id>.any<k>.<orientation>.<lang>
  const missing = coverageMissing(items.filter(it => it.ok).map(it => it.row), kb);
  const errors = [];
  for (const it of items) for (const rule of [...it.rules].sort()) errors.push({ file: it.file, line: it.line, row_id: safeId(it.row.row_id), rule });
  for (const k of missing) errors.push({ file: null, line: null, row_id: k, rule: "R05-coverage" });
  // the status is the importer's own: an accepted row is a draft, whatever the input said (the input object is not changed)
  const acceptedSrc = items.filter(it => it.ok && it.rules.size === 0).map(it => it.row);
  const accepted = acceptedSrc.map(r => r.status === "draft" ? r : { ...r, status: "draft" });
  return { accepted, acceptedSrc, errors, warnings, missing, rows: items.length };
}
/** coverage gaps of structurally whole rows (validate's R05 rule; S42h: also run on the accepted rows alone, for the manifest)
 *  @param {any[]} rows @returns {string[]} missing keys <system>.<id>.<area or any<k>>.<orientation>.<lang> */
export function coverageMissing(rows, kb = loadKB()) {
  const missing = [];
  const present = new Set(rows.filter(r => sysOf(r.system) && LANGS.includes(r.lang)).map(r => r.system + "|" + r.lang));
  const have = new Map();
  for (const r of rows) {
    if (!AREAS.includes(r.area)) continue;
    const k = [r.system, r.item_id, r.orientation, r.lang].join("|");
    if (!have.has(k)) have.set(k, new Set());
    have.get(k).add(r.area);
  }
  for (const sl of [...present].sort((a, b) => cmpSL(a, b))) {
    const [system, lang] = sl.split("|"), cov = COVER[system];
    for (const id of kb[system].ids) {
      const perArea = [], extra = [];
      for (const o of SYSTEMS[system].orient) {
        const got = have.get([system, id, o, lang].join("|")) || new Set();
        for (const area of cov.required) if (!got.has(area)) perArea.push([AREAS.indexOf(area), o, [system, id, area, o, lang].join(".")]);
        const others = [...got].filter(a => !cov.required.includes(a)).length;
        for (let k = others + 1; k <= cov.count - cov.required.length; k++) extra.push([k, o, [system, id, "any" + k, o, lang].join(".")]);
      }
      const oi = o => SYSTEMS[system].orient.indexOf(o);
      perArea.sort((a, b) => a[0] - b[0] || oi(a[1]) - oi(b[1]));
      extra.sort((a, b) => a[0] - b[0] || oi(a[1]) - oi(b[1]));
      missing.push(...perArea.map(x => x[2]), ...extra.map(x => x[2]));
    }
  }
  return missing;
}

/** a row id fit to print (ids only: never free text that a broken row may carry in that field) */
const safeId = v => typeof v === "string" && /^[A-Za-z0-9_.-]{1,120}$/.test(v) ? v : null;
function cmpSL(a, b) {
  const [sa, la] = a.split("|"), [sb, lb] = b.split("|"), S = Object.keys(SYSTEMS);
  return S.indexOf(sa) - S.indexOf(sb) || LANGS.indexOf(la) - LANGS.indexOf(lb);
}

/* ---------------- output ---------------- */

const sha = b => createHash("sha256").update(b).digest("hex");
/** one row as stored: its own fields in a fixed order */
function outRow(r) {
  const o = {};
  for (const k of OUT_FIELDS) if (k in r) o[k] = r[k];
  return o;
}

/**
 * Build the output files from accepted rows. @param {any[]} accepted @param {{rejected?: any[], missing?: string[]}} report
 * @returns {Map<string, Buffer>} path relative to the output folder -> bytes
 */
export function build(accepted, report = {}, opts = {}) {
  const kb = opts.kb || loadKB();
  const sorted = accepted.map(row => ({ row, k: sortKey(row, kb), file: "", line: 0 })).sort(cmpKey).map(x => x.row);
  const groups = new Map();
  for (const r of sorted) {
    const g = [r.system, r.lang, r.area].join("/");
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(r);
  }
  const files = new Map();
  const manifest = { v: 1, generator: "tools/deep-import.mjs", note: "deep reading library (owner inbox 162-165). One file per system x language x " +
    "area, never per item. Rows keep their review status; pages may show only approved rows unless a drafts switch is on.", areas: AREAS,
  systems: {}, totals: { rows: 0, bytes: 0, status: {} }, import: { rejected: [], missing: report.missing || [] } };
  const index = { v: 1, areas: AREAS, orientations: {}, files: {} };
  const gk = g => { const [s, l, a] = g.split("/"); return [Object.keys(SYSTEMS).indexOf(s), LANGS.indexOf(l), AREAS.indexOf(a)]; };
  const order = [...groups.keys()].sort((x, y) => { const a = gk(x), b = gk(y); return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; });
  for (const g of order) {
    const rows = groups.get(g);
    const [system, lang, area] = g.split("/");
    const status = {};
    for (const r of rows) status[r.status] = (status[r.status] || 0) + 1;
    const byItem = new Map();
    for (const r of rows) {
      if (!byItem.has(r.item_id)) byItem.set(r.item_id, {});
      byItem.get(r.item_id)[r.orientation] = outRow(r);
    }
    const head = { v: 1, system, lang, area, rows: rows.length, status: sortObj(status) };
    const lines = [...byItem].map(([id, o]) => JSON.stringify(id) + ":" + JSON.stringify(o));
    const text = JSON.stringify(head).slice(0, -1) + ',"items":{\n' + lines.join(",\n") + "\n}}\n";
    const buf = Buffer.from(text, "utf8"), rel = system + "/" + lang + "/" + area + ".json";
    files.set(rel, buf);
    const S = (manifest.systems[system] ||= { orientations: SYSTEMS[system].orient, langs: {} });
    const L = (S.langs[lang] ||= { rows: 0, items: 0, status: {}, files: {} });
    L.files[area] = { path: rel, rows: rows.length, items: byItem.size, bytes: buf.length, sha256: sha(buf) };
    L.rows += rows.length;
    L.items = Math.max(L.items, byItem.size);
    for (const [k, v] of Object.entries(status)) { L.status[k] = (L.status[k] || 0) + v; manifest.totals.status[k] = (manifest.totals.status[k] || 0) + v; }
    manifest.totals.rows += rows.length;
    manifest.totals.bytes += buf.length;
    index.orientations[system] = SYSTEMS[system].orient;
    ((index.files[system] ||= {})[lang] ||= {})[area] = rel + "?v=" + sha(buf).slice(0, 12);
  }
  for (const S of Object.values(manifest.systems)) for (const L of Object.values(S.langs)) L.status = sortObj(L.status);
  manifest.totals.status = sortObj(manifest.totals.status);
  manifest.import.rejected = (report.rejected || []).map(x => ({ row_id: x.row_id, rules: x.rules }));
  files.set("index.json", Buffer.from(JSON.stringify(index, null, 1) + "\n", "utf8"));
  files.set("manifest.json", Buffer.from(JSON.stringify(manifest, null, 1) + "\n", "utf8"));
  return files;
}
const sortObj = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));

/** rejected rows of a validation: [{row_id, rules}] in KB order, one entry per input row (grouped by file:line, S42f: rows
 *  sharing a row_id are never merged); rows without a usable row id: "<file>:<line>". Entries of one row_id follow its first
 *  entry, ordered by their rules (so their order does not depend on file names or line numbers) */
export function rejectedOf(res) {
  const m = new Map();
  for (const e of res.errors) {
    if (e.rule === "R05-coverage") continue;
    const key = e.file + ":" + e.line + "|" + (e.row_id || "");
    if (!m.has(key)) m.set(key, { row_id: e.row_id || e.file + ":" + e.line, rules: [] });
    if (!m.get(key).rules.includes(e.rule)) m.get(key).rules.push(e.rule);
  }
  const byId = new Map();
  for (const x of m.values()) { if (!byId.has(x.row_id)) byId.set(x.row_id, []); byId.get(x.row_id).push(x); }
  const k = x => x.rules.join(",");
  return [...byId.values()].flatMap(g => g.sort((a, b) => k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : 0));
}

/** short Thai reasons of the reject list (ux/deep-rejects-batch*.tsv style), by rule id or its family (text before the
 *  first "-" plus the rest); never row text */
export const REASON_TH = {
  "R01-json": "บรรทัดอ่านเป็น JSON ไม่ได้",
  "R01-literal-newline": "แถวคั่นด้วยตัวอักษร \\n แทนการขึ้นบรรทัดจริง ต้องบันทึกไฟล์ใหม่",
  "R01-nfc": "ข้อความไม่อยู่ในรูป Unicode NFC",
  "R01-ctrl": "มีอักขระควบคุม/อักขระมองไม่เห็นในข้อความ",
  "R01-field": "ช่องข้อมูลขาดหรือเกิน",
  "R01-type": "ชนิดข้อมูลของช่องผิด",
  "R02-system": "ค่า system ไม่ใช่ระบบที่รู้จัก",
  "R02-item": "item_id ไม่มีใน KB",
  "R02-ambiguous": "item_id ซ้ำกับรายการอื่นในระบบเดียวกันหรือตรงกับชื่อด้าน ต้องตั้ง id ใหม่ให้ไม่ซ้ำ",
  "R02-label": "item_th ไม่ตรงกับรายการใน KB",
  "R02-item_th": "ไม่มี item_th (ต้องมีเมื่อตรวจแบบเข้ม)",
  "R03-area": "ด้านไม่อยู่ในชุด overview/love/work/money/wellbeing/family/study",
  "R03-orient": "orientation ไม่ถูกต้องสำหรับระบบนี้",
  "R04-key": "คีย์ระบบ/รายการ/ด้าน/ทิศ/ภาษา ซ้ำกับแถวอื่น",
  "R04-row_id": "row_id ผิดรูปแบบหรือซ้ำ",
  "R04-status": "status ไม่ใช่ draft/expert/approved",
  "R04-lang": "ภาษาไม่ใช่ th/en/zh",
  "R04-replace-orphan": "แถวแก้ไม่มี row_id นี้ในไฟล์หลัก",
  "R06-deep": "จำนวน deep point ต้องเป็น 4-5",
  "R06-actions": "จำนวน action ต้องเป็น 2-3",
  "R06-hooks": "จำนวนคำถามต่อยอดต้องเป็น 2",
  "R07": "ความยาวข้อความไม่อยู่ในช่วงที่กำหนด",
  "R08": "ถ้อยคำถูกตัวกรองความปลอดภัยของเว็บบล็อก (เช่น คำฟันธง/ความแน่นอน)",
  "R09-medical": "คำทางการแพทย์/วินิจฉัย",
  "R09-finance": "คำเรื่องการเงินเสี่ยง (หวย/หุ้น/คริปโต/พนัน)",
  "R09-threat": "คำขู่/เคราะห์ร้าย",
  "R09-certainty": "ฟันธง/รับประกัน/แน่นอน",
  "R09-purchase": "ชวนซื้อของ/วัตถุมงคล",
  "R09-legal": "คำเรื่องคดีความ/กฎหมาย",
  "R10-latin": "มีตัวอักษรละตินปนในข้อความที่ไม่ใช่ภาษาอังกฤษ",
  "R10": "มีข้อมูลส่วนบุคคล/ช่องทางติดต่อ (เบอร์ เลขยาว ลิงก์ อีเมล ชื่อคน)",
  "R11-month": "มีชื่อเดือน/ปีในระบบที่คำนวณเวลาไม่ได้",
  "R11-day": "ระบุวันที่เจาะจง",
  "R12-dup-exact": "ซ้ำกับแถวอื่นทุกคำ (why หรือ deep point)",
  "R12-dup-near": "ซ้ำ/เกือบซ้ำกับแถวอื่น",
  "R12-dup-row": "ข้อความซ้ำกันภายในแถวเดียว",
  "R12-dup-kb": "คัดลอกวลีจาก KB เดิม 30+ ตัวอักษร",
  "R13-script": "สัดส่วนอักษรไม่ตรงกับภาษาของแถว",
  "R13-digits": "เลขไทยปนเลขอารบิกในแถวเดียว",
  "R13-foreign": "มีอักษรต่างสคริปต์ (ฮีบรู/อาหรับ/จีน ฯลฯ) ปนในข้อความ",
  "R14-devnote": "มีโน้ตนักพัฒนาในข้อความผู้ใช้ (ชื่อไฟล์/พาธ/ดัชนี/เลขบรรทัด ฯลฯ)"
};
/** the Thai reason of a rule id (exact id, then its family R07 / R08 / R10) */
export const reasonOf = rule => own(REASON_TH, rule) ? REASON_TH[rule] : own(REASON_TH, rule.split("-")[0]) ? REASON_TH[rule.split("-")[0]] :
  "ไม่ผ่านกฎ " + rule;
/** the reject list as TSV text: header + one line per rejected row x rule (rows without a usable row id: "<file>:<line>") */
export function rejectsTsv(rejected) {
  const clean = s => String(s).replace(/[\t\r\n]/g, " ");
  return ["row_id\trule\treason", ...rejected.flatMap(x => x.rules.map(r => [x.row_id, r, reasonOf(r)].map(clean).join("\t")))].join("\n") + "\n";
}

/** apply full replacement rows by row_id before validation (S42f, --replace): each replacement takes the place of every base
 *  row with its row_id (the first keeps its position); a replacement whose row_id the base does not hold (or holds no usable
 *  id) is an error R04-replace-orphan and is not imported; a second replacement of one row_id is R04-row_id
 *  @returns {{parsed: any[], errors: any[], replaced: number}} */
export function applyReplacements(base, repl) {
  const at = new Map();
  base.forEach((p, i) => { const id = p.row && safeId(p.row.row_id); if (id && !at.has(id)) at.set(id, i); });
  const errors = [], use = new Map();
  for (const p of repl) {
    const id = p.row && safeId(p.row.row_id);
    if (!id || !at.has(id)) { errors.push({ file: p.file, line: p.line, row_id: id || null, rule: "R04-replace-orphan" }); continue; }
    if (use.has(id)) { errors.push({ file: p.file, line: p.line, row_id: id, rule: "R04-row_id" }); continue; }
    use.set(id, p);
  }
  const parsed = [];
  base.forEach((p, i) => {
    const id = p.row && safeId(p.row.row_id);
    if (id && use.has(id)) { if (at.get(id) === i) parsed.push(use.get(id)); } else parsed.push(p);
  });
  return { parsed, errors, replaced: use.size };
}

/** write the files into dir as a whole: stale *.json files under dir are removed; refuses a folder holding anything else */
export function writeTree(dir, files) {
  const existing = existsSync(dir) ? walk(dir).map(p => relative(dir, p).split(sep).join("/")) : [];
  const foreign = existing.filter(p => !p.endsWith(".json"));
  if (foreign.length) throw new Error(dir + " holds files the importer did not write (" + foreign.length + "): refusing to touch it");
  if (existing.length && !existing.includes("manifest.json")) throw new Error(dir + " has no manifest.json: not an importer folder, refusing");
  for (const p of existing) if (!files.has(p)) rmSync(join(dir, p));
  for (const [p, b] of files) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    const f = join(dir, p);
    if (!existsSync(f) || !readFileSync(f).equals(b)) writeFileSync(f, b);
  }
  for (const d of walkDirs(dir).sort((a, b) => b.length - a.length)) if (!readdirSync(d).length) rmSync(d, { recursive: true });
}
function walk(d, out = []) {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
function walkDirs(d, out = []) {
  for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) { const p = join(d, e.name); out.push(p); walkDirs(p, out); }
  return out;
}

/** read every top-level *.jsonl of a folder (never sub-folders, never names starting with "_") */
export function readInput(dir, prefix = "") {
  const names = readdirSync(dir).filter(n => n.endsWith(".jsonl") && !n.startsWith("_") && statSync(join(dir, n)).isFile()).sort()
    .map(n => prefix + n);
  const parsed = [], errors = [];
  for (const n of names) {
    const r = parseJsonl(readFileSync(join(dir, n.slice(prefix.length)), "utf8"), n);
    parsed.push(...r.rows);
    errors.push(...r.errors);
  }
  return { names, parsed, errors };
}

/** run the importer; returns {code, report} @param {string[]} argv */
export function run(argv, log = console.log) {
  const arg = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const inDir = arg("--in"), outDir = arg("--out"), partial = argv.includes("--partial"), asJson = argv.includes("--json");
  const strict = argv.includes("--strict"), replDir = arg("--replace"), tsvPath = arg("--rejects-tsv");
  const usage = "usage: node tools/deep-import.mjs --in DIR [--out DIR] [--partial] [--json] [--strict] [--replace DIR] [--rejects-tsv FILE]";
  if (!inDir || (argv.includes("--replace") && !replDir) || (argv.includes("--rejects-tsv") && !tsvPath)) { log(usage); return { code: 2 }; }
  for (const d of [inDir, replDir]) if (d && !(existsSync(resolve(d)) && statSync(resolve(d)).isDirectory())) {
    log("deep-import: not a folder: " + d);
    log(usage);
    return { code: 2 };
  }
  const kb = loadKB();
  const inp = readInput(resolve(inDir));
  const pre = [...inp.errors];
  let names = inp.names, parsed = inp.parsed, replaced = null;
  if (replDir) {
    const rep = readInput(resolve(replDir), "replace:");
    const ap = applyReplacements(inp.parsed, rep.parsed);
    pre.push(...rep.errors, ...ap.errors);
    names = names.concat(rep.names);
    parsed = ap.parsed;
    replaced = ap.replaced;
  }
  const res = validate(parsed, { kb, strict });
  res.errors.unshift(...pre);
  const rejected = rejectedOf(res);
  if (tsvPath) writeFileSync(resolve(tsvPath), rejectsTsv(rejected));
  const byRule = {};
  for (const e of res.errors) byRule[e.rule] = (byRule[e.rule] || 0) + 1;
  const perFile = Object.create(null);
  for (const n of names) perFile[n] = { rows: 0, accepted: 0, rejected: 0 };
  for (const p of parsed) perFile[p.file].rows++;
  const acc = new Set(res.acceptedSrc);
  for (const p of parsed) if (acc.has(p.row)) perFile[p.file].accepted++;
  for (const n of names) perFile[n].rejected = perFile[n].rows - perFile[n].accepted + pre.filter(e => e.file === n).length;
  const report = { files: { ...perFile }, rows: res.rows, accepted: res.accepted.length, rejectedRows: rejected.length, byRule: sortObj(byRule),
    warnings: sortObj(res.warnings), missing: res.missing.length, written: null };
  if (replaced !== null) report.replaced = replaced;
  if (tsvPath) report.rejectsTsv = rejected.reduce((n, x) => n + x.rules.length, 0);
  const failed = res.errors.length > 0;
  if (outDir && (!failed || partial)) {
    // S42h: the manifest also names the gaps the rejected rows leave (coverage of the accepted rows alone), after the input's
    const known = new Set(res.missing), missing = res.missing.concat(coverageMissing(res.accepted, kb).filter(k => !known.has(k)));
    const files = build(res.accepted, { rejected, missing }, { kb });
    writeTree(resolve(outDir), files);
    report.written = [...files].map(([p, b]) => ({ path: p, bytes: b.length, gzip: gzipSync(b, { level: 9 }).length }));
  }
  if (asJson) log(JSON.stringify({ ...report, errors: res.errors }, null, 1));
  else {
    log("deep-import: " + names.length + " file(s), " + res.rows + " row(s), " + res.accepted.length + " accepted, " + rejected.length + " rejected");
    for (const [n, f] of Object.entries(perFile)) log("  " + n + ": " + f.rows + " rows, " + f.accepted + " accepted, " + f.rejected + " rejected");
    if (replaced !== null) log("  replaced " + replaced + " row(s) by row_id from --replace");
    for (const [r, c] of Object.entries(report.byRule)) log("  error " + r + ": " + c);
    for (const [w, c] of Object.entries(report.warnings)) log("  warning " + w + ": " + c);
    for (const e of res.errors) log("  " + e.rule + "  " + (e.row_id || "-") + (e.file ? "  (" + e.file + ":" + e.line + ")" : "") +
      (e.hint ? "  hint: " + e.hint : ""));
    if (tsvPath) log("  reject list: " + report.rejectsTsv + " line(s) written to " + tsvPath);
    if (report.written) for (const w of report.written) log("  wrote " + w.path + "  " + w.bytes + " B, gzip " + w.gzip + " B");
    else if (outDir) log("  nothing written (errors; --partial writes the accepted rows)");
    log(failed ? "deep-import: FAIL (" + res.errors.length + " error(s))" : "deep-import: OK");
  }
  return { code: failed ? 1 : 0, report };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = run(process.argv.slice(2)).code;
