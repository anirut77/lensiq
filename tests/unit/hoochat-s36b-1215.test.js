"use strict";
// tests/unit/hoochat-s36b-1215.test.js — FIXED TEST SET (slot S36b, owner entry 155: parked 119 "the team tunes keywords + the two-topic
// rule by hand, measured with leave-one-out on the bank only"; parked 117-A "EN / ZH distress words before go-live"), locked BEFORE the
// code (evals-locks/hoochat-s36b-1215.sha256). Every example text here is SYNTHETIC, written by the builder (never a testset line); no
// testset was read, opened or measured for this round; nothing from chat-bank/_bad or _redo-*.
//  K1 REPO BANK bank-r3: valid; 73 intents; topics + answers byte-for-byte as bank-r1/r2 (pinned hash); sensitive.jsonl unchanged
//     (pinned hash); every intent line equal to bank-r2 except its keywords (pinned hash); the keyword changes are exactly the reviewed
//     list (KW below: additions to 14 non-sensitive intents, one removal, "เคราะห์", that also matched "วิเคราะห์"); keyword set pinned
//  M1 MATCHER keyword syllable rule: a keyword that starts with a Thai consonant does not count where a leading vowel (เ แ โ ใ ไ) stands
//     right before it in the text ("ชื่อ" inside "เชื่อ"); everywhere else unchanged
//  M2 MATCHER two-topic rule: two topics named -> a NON-sensitive top answers with a margin >= multiMargin (0.06, was 0.15); a
//     SENSITIVE top still needs >= 0.15 (multiMarginSensitive) as before; every other threshold unchanged; the decision checked against
//     the rule on synthetic questions
//  M3 LOOK-ALIKES (synthetic paraphrases, repo bank): sibling vs partner arguments, wedding date vs general timing, career vs "วิเคราะห์",
//     promotion vs boss, close vs start business, partner vs start business, friend vs crush, want child vs parents, job search vs
//     change, work abroad, sleep, good days this month: answered right, or (two named topics) asked back with the right chip
//  L1 LEAVE-ONE-OUT on the repo bank (the bank's own phrasings, no testset): >= 0.75 right; no more answers into or out of a sensitive
//     intent than with bank-r2 and the S33 matcher (8 into, 4 out of, 13 touching); the sensitive topic answers no row it did not before
//     except by its own unchanged thresholds
//  D2 DISTRESS EN / ZH, both directions: the new phrases (hopeless, can't go on, worthless, 绝望, 活不下去, 撑不下去 ...) are distress,
//     and distress wins over market / gamble / health / chart topics; the crisis net still comes first; ordinary business / finance
//     questions in EN / ZH are NOT distress ("股市会崩溃吗" is a market question); S31b's closure exception and gamble routes unchanged;
//     the order in the source (crisis -> classify: aiq, distress, market ... -> gamble care -> matcher) unchanged
//  C1 CACHE: hoochat-topic.js ?v=4 and hoochat-match.js ?v=4 in hoochat-config.js SCRIPTS, the rest unchanged; switch still off
// RE-LOCK 1 (2026-12-16, slot S39, owner inbox entry 157: Parked 123 "bank + smart fallback: the bank answers only when confident,
//   the 85 %-from-the-bank target is dropped"; Parked 122 (1)(2) "distress / crisis checks BEFORE the AI-honesty answer; nothing to live
//   for / 生不如死 ... go to the crisis reply"). Replaced, each stricter or equal on safety: M3 a look-alike is answered right OR asked
//   back with the right chip (never wrong), at least 14 of 18 answered; L1 precision when answering >= 0.95 (new), wrong <= 90 (was 251),
//   answers into / out of / touching a sensitive intent <= 1 / 2 / 3 (was 8 / 4 / 13), sensitive rows answered wrongly <= 2 (was 5),
//   right >= 0.74 (was 0.75: the one figure that moves the other way, a consequence of asking back instead of guessing);
//   D2 the owner's crisis phrases are kind "crisis" (stricter than distress), classify order now distress -> aiq; C1 the new ?v of the
//   five files changed in S39. Everything else byte-for-byte. Field: ~/LENSIQ-field/evals/hoochat-s36b-1215/relock1/REASON.txt.
// RE-LOCK 2 (2026-12-16, slot S39 round 2, coordinator review: "do not lower any number in any locked test"): M3 back to the ORIGINAL
//   strict form (every look-alike answered with the right intent, directly and through the route) and L1 right back to >= 0.75; the
//   stricter relock-1 additions kept (precision >= 0.95, wrong <= 90, sensitive 1 / 2 / 3, sensitive wrong <= 2). Every number now
//   stricter than or equal to both the original lock and relock 1. Field: ~/LENSIQ-field/evals/hoochat-s36b-1215/relock2/REASON.txt.
// RE-LOCK 3 (2026-12-16, OWNER APPROVED, owner inbox entry 164, Parked 130 option (a)): for the ONE look-alike row in M3_ASK_OK
//   ("วางแผนขยายครอบครัวปีนี้ดีไหม") an ask-back whose FIRST chip is the correct intent is also accepted (directly and through the route);
//   an answer must still be the correct intent. Every other M3 row and every other assertion byte-for-byte as relock 2.
//   Field: ~/LENSIQ-field/evals/hoochat-s36b-1215/relock3/REASON.txt.
// RE-LOCK 4 (2026-12-18, slot S39f, owner entry 171: the owner / CTO-checked EN / ZH phrasings imported as phrasings_en / phrasings_zh):
//   K1's pins are taken on each intent line without those two new fields (the same pins, byte-for-byte as relock 3), and the two fields
//   get their own pin (PIN.lang, langHash): every field of every intent line stays pinned (equal strictness). Everything else byte-for-byte.
//   Field: ~/LENSIQ-field/evals/hoochat-s36b-1215/relock4/REASON.txt.
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { createHash } = require("node:crypto");
const { readFileSync, readdirSync } = require("node:fs");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const imp = rel => import(require("node:url").pathToFileURL(join(ROOT, rel)).href);
const read = rel => readFileSync(join(ROOT, rel), "utf8");
const NET = require(join(ROOT, "fortune-crisis-net.js"));
const BANK_DIR = join(ROOT, "hoochat", "bank-v2");
const bankFiles = () => readdirSync(BANK_DIR).filter(f => /\.jsonl$/.test(f)).sort().map(f => ({ name: f, text: readFileSync(join(BANK_DIR, f), "utf8") }));
const repoIx = () => { const M = fresh("hoochat/hoochat-match.js"); return { M, ix: M.buildIndex(M.parseBank(bankFiles().map(f => f.text)), { lang: "th" }) }; };
const deps = () => ({ classify: fresh("hoochat/hoochat-topic.js").classify, crisis: t => !!NET.check(t) });

// ---------- K1 ----------
const PIN = {
  nonIntent: "22764478376120123c6bd583e99a3d5f20719426e437d325cd635f748bad4b84", // topics + answers (bank-r1 = bank-r2 = bank-r3)
  noKeywords: "00a4c303d7c2e818775cb45f873e6ad82b920ece03a10fc493cdf71cf2c22b7d", // intent lines of bank-r2 with keywords blanked
  sensitive: "e89df75443dce68b058ae53f231b1670f5b79bbf7c49e8bc276ccbbd2cc2d0a7", // hoochat/bank-v2/sensitive.jsonl (bank-r1 / r2)
  keywordsR2: "66c58433c01a0d0f6a705e74be66179bf2a07eec642c46a43cc73af1a90cbd51", // every intent's keywords, bank-r2
  keywordsR3: "956c81ecdb56f5dc2b3e18371d133d3ca90f71b18b8d43f2d5396eebc59d1da6", // every intent's keywords, bank-r3 (this round)
  lang: "689935e35b223256078892dac8f437bda104078e1374a7c16ec1158b8ad32cce" // relock 4: phrasings_en / phrasings_zh of every intent (S39f import)
};
/** S39f (owner entry 171): the EN / ZH phrasings of every intent (sorted by id), pinned; the Thai pins below leave these two fields out */
function langHash(files) {
  const rows = [];
  for (const f of files) for (const l of f.text.split("\n")) { if (!l.trim()) continue; const r = JSON.parse(l); if (r.type === "intent") rows.push(r); }
  rows.sort((a, b) => (a.id < b.id ? -1 : 1));
  const h = createHash("sha256");
  for (const r of rows) h.update(r.id + "\n" + JSON.stringify({ en: r.phrasings_en || [], zh: r.phrasings_zh || [] }) + "\n");
  return h.digest("hex");
}
const thaiOf = r => { const c = { ...r }; delete c.phrasings_en; delete c.phrasings_zh; return c; };

/** the reviewed keyword changes of this round (bank-r2 -> bank-r3); additions are appended in this order */
const KW = {
  "business.close_business": { add: ["เลิกทำธุรกิจ", "เลิกทำแบรนด์", "เลิกทำร้าน", "เลิกค้าขาย", "วางมือ"] },
  "business.partner_trust": { add: ["ทำธุรกิจด้วยกัน", "ธุรกิจร่วมกัน", "ทำธุรกิจร่วม", "เปิดร้านด้วยกัน", "ลงขัน", "ร่วมลงทุน"] },
  "family.sibling_conflict": { add: ["พี่น้องทะเลาะ", "ทะเลาะกับน้อง", "ทะเลาะกับพี่", "งอนกับพี่", "งอนกับน้อง", "พี่น้องงอน", "พี่น้องไม่ลงรอย", "เถียงกับพี่", "เถียงกับน้อง"] },
  "family.want_child": { add: ["เป็นพ่อแม่", "เป็นคุณพ่อ", "เป็นคุณแม่", "คุณแม่มือใหม่", "ขยายครอบครัว", "ตั้งครรภ์", "มีลูก"] },
  "health.sleep_stress": { add: ["ก่อนนอน", "ฟุ้งซ่าน", "ตื่นบ่อย", "ตื่นกลางดึก", "overthinking"] },
  "love.friend_crush": { add: ["จีบเพื่อน", "เกินเพื่อน", "มากกว่าเพื่อน"] },
  "marriage.wedding_auspicious_date": { add: ["ขันหมาก", "วิวาห์", "สวมแหวน", "ฤกษ์หมั้น", "วันมงคลแต่ง", "ฤกษ์งานแต่ง"] },
  "meta.accuracy_how_it_works": { add: ["ตายตัว"] },
  "timing.current_difficult_streak": { del: [["เคราะห์", 3]], add: ["เคราะห์ร้าย", "เคราะห์ซ้ำ", "ดวงเคราะห์"] },
  "timing.good_days_this_month": { add: ["วันในเดือนนี้", "ฤกษ์ในเดือนนี้", "ฤกษ์เดือนนี้", "เดือนนี้เลือกวัน", "เลือกวันในเดือนนี้", "วันดีประจำเดือน", "วันของเดือนนี้"] },
  "work.career_fit": { add: ["งานเบื้องหลัง", "งานเบื้องหน้า", "ถนัด"] },
  "work.job_search": { add: ["ได้งานใหม่", "เลย์ออฟ", "layoff", "ได้งานทำ"] },
  "work.promotion_raise": { add: ["เป็นหัวหน้า", "เลื่อนขั้น", "เลื่อนระดับ", "ได้ตำแหน่ง"] },
  "work.work_abroad": { add: ["งานต่างแดน", "บริษัทต่างชาติ", "ทีมต่างชาติ", "หางานต่างประเทศ", "หางานเมืองนอก", "สมัครงานต่างประเทศ", "ทำงานที่ต่างประเทศ", "ทำงานต่างแดน"] }
};

test("K1 bank-r3: only the reviewed keywords changed; topics, answers, phrasings and the sensitive file byte-for-byte", () => {
  const M = fresh("hoochat/hoochat-match.js"), files = bankFiles();
  const b = M.parseBank(files.map(f => f.text));
  assert.deepEqual(b.errors, [], JSON.stringify(b.errors.slice(0, 5)));
  assert.equal(b.intents.length, 73);
  const h = createHash("sha256"), hn = createHash("sha256"), hk = createHash("sha256"), hk2 = createHash("sha256");
  const all = {};
  for (const f of files) for (const l of f.text.split("\n")) {
    if (!l.trim()) continue;
    const r = JSON.parse(l);
    if (r.type !== "intent") { h.update(f.name + "\n" + l + "\n"); continue; }
    hn.update(f.name + "\n" + JSON.stringify({ ...thaiOf(r), keywords: null }) + "\n");
    hk.update(r.id + "\n" + JSON.stringify(r.keywords || []) + "\n");
    // the bank-r2 keywords, rebuilt from this round's list
    const x = KW[r.id], kw = r.keywords || [];
    let old = kw;
    if (x) {
      assert.ok(!r.id.startsWith("sensitive.") && r.sensitive !== true && r.care !== true, "never a sensitive / care intent: " + r.id);
      assert.deepEqual(kw.slice(kw.length - x.add.length), x.add, "additions appended in order: " + r.id);
      old = kw.slice(0, kw.length - x.add.length);
      // a removed keyword [word, its bank-r2 position] is put back where it was
      for (const [d, at] of x.del || []) { assert.ok(!kw.includes(d), "removed: " + d); old = old.slice(0, at).concat([d], old.slice(at)); }
    }
    hk2.update(r.id + "\n" + JSON.stringify(old) + "\n");
    all[r.id] = { kw, r };
  }
  assert.equal(h.digest("hex"), PIN.nonIntent, "topics and answers byte-for-byte");
  assert.equal(hn.digest("hex"), PIN.noKeywords, "every intent line as bank-r2 apart from keywords (phrasings, labels, flags)");
  assert.equal(langHash(files), PIN.lang, "phrasings_en / phrasings_zh as imported (S39f)");
  assert.equal(createHash("sha256").update(readFileSync(join(BANK_DIR, "sensitive.jsonl"))).digest("hex"), PIN.sensitive, "sensitive.jsonl untouched");
  assert.equal(hk2.digest("hex"), PIN.keywordsR2, "removing this round's changes gives back the bank-r2 keywords exactly");
  assert.equal(hk.digest("hex"), PIN.keywordsR3, "bank-r3 keywords pinned");
  assert.deepEqual(Object.keys(KW).filter(id => !all[id]), [], "every listed intent exists");
  // each added keyword: short, normalizes to something, no digits, not already a keyword of ANOTHER intent (no new look-alike pull)
  const owner = {};
  for (const [id, v] of Object.entries(all)) for (const k of v.kw) (owner[M.normalize(k)] = owner[M.normalize(k)] || []).push(id);
  for (const [id, x] of Object.entries(KW)) for (const k of x.add) {
    assert.ok(k.length <= 20 && M.normalize(k).length >= 2, k);
    assert.doesNotMatch(k, /[0-9๐-๙]/, k);
    assert.deepEqual(owner[M.normalize(k)], [id], "one intent per keyword: " + k);
  }
});

// ---------- M1 ----------
const SYN = [
  { type: "topic", id: "self", label: { th: "ตัวเรา", en: "Self", zh: "自己" }, legacy: "general" },
  { type: "topic", id: "business", label: { th: "ธุรกิจ", en: "Business", zh: "生意" }, legacy: "business" },
  { type: "intent", id: "self.naming", topic: "self", label: { th: "ชื่อ", en: "Name", zh: "名字" }, keywords: ["ชื่อ"],
    phrasings: ["ตั้งชื่อลูกดีไหม", "เปลี่ยนชื่อเล่นดีไหม", "ชื่อนี้มงคลไหม"] },
  { type: "intent", id: "business.partner", topic: "business", label: { th: "หุ้นส่วน", en: "Partner", zh: "合伙人" }, keywords: ["หุ้นส่วน"],
    phrasings: ["หุ้นส่วนไว้ใจได้ไหม", "ทำธุรกิจกับเพื่อนดีไหม", "คนที่ชวนลงทุนจริงใจไหม"] }
].map(o => JSON.stringify(o)).join("\n");

test("M1 keyword syllable rule: a leading vowel right before a consonant-initial keyword means it is inside another syllable", () => {
  const M = fresh("hoochat/hoochat-match.js"), ix = M.buildIndex(M.parseBank(SYN), { lang: "th" });
  const kwOf = (t, id) => M.scoreAll(ix, M.normalize(t)).list.find(c => c.intent === id).kw;
  assert.equal(kwOf("คนนี้น่าเชื่อใจไหม", "self.naming"), false, "ชื่อ inside เชื่อ");
  assert.equal(kwOf("เชื่อได้แค่ไหน", "self.naming"), false);
  assert.equal(kwOf("ตั้งชื่อร้านใหม่ดีไหม", "self.naming"), true);
  assert.equal(kwOf("ชื่อเล่นนี้ดีไหม", "self.naming"), true, "at the start of the text");
  assert.equal(kwOf("อยากเปลี่ยนชื่อ แต่ไม่เชื่อเรื่องดวง", "self.naming"), true, "one whole hit is enough");
  assert.equal(kwOf("หุ้นส่วนคนนี้น่าเชื่อถือไหม", "business.partner"), true);
  // the topic named follows the keyword hits: no "self" topic from "เชื่อ"
  assert.deepEqual(M.scoreAll(ix, M.normalize("หุ้นส่วนคนนี้น่าเชื่อถือไหม")).topics, ["business"]);
  const r = M.match(ix, "หุ้นส่วนคนนี้น่าเชื่อถือไหม", {});
  assert.notEqual(r.intent, "self.naming");
});

// ---------- M2 ----------
test("M2 two-topic rule: 0.06 for a non-sensitive top, 0.15 kept for a sensitive top; other thresholds unchanged", () => {
  const { M, ix } = repoIx(), T = M.THRESHOLDS;
  assert.deepEqual({ answer: T.answer, margin: T.margin, clarify: T.clarify, sensitive: T.sensitive, chipMin: T.chipMin },
    { answer: 0.20, margin: 0.03, clarify: 0.15, sensitive: { answer: 0.35, margin: 0.10 }, chipMin: 0.08 }, "unchanged");
  assert.equal(T.multiMargin, 0.06);
  assert.equal(T.multiMarginSensitive, 0.15, "a sensitive intent never gets looser (S29 value)");
  assert.deepEqual({ kw: M.MIX.kw, topic: M.MIX.topic, centroid: M.MIX.centroid, best: M.MIX.best }, { kw: 0.55, topic: 0.10, centroid: 1, best: 0 });
  // the decision follows the rule on synthetic two-topic questions (scores from the repo bank)
  const texts = ["ปีหน้าจะได้ไปเรียนต่อต่างประเทศไหม", "พี่น้องทะเลาะกันเรื่องเงิน ทำอย่างไรดี", "อยากซื้อบ้านแต่กลัวเป็นหนี้",
    "หัวหน้าไม่ชอบเรา ควรย้ายงานไหม", "ขับรถไปเที่ยวต่างจังหวัดเดือนหน้าปลอดภัยไหม", "ฤกษ์ซื้อรถเดือนหน้าวันไหนดี",
    "อยากเอาคืนแฟนเก่าที่นอกใจ", "ขอฤกษ์แก้แค้นคนที่โกงเงิน", "ทำของใส่หัวหน้าได้ไหม", "เครียดเรื่องหนี้จนนอนไม่หลับ",
    "คุณแม่ป่วยติดเตียง พี่น้องไม่ช่วยดูแล", "ลูกติดเกมจนทะเลาะกับแฟนบ่อย"];
  let two = 0;
  for (const t of texts) {
    const n = M.normalize(t), S = M.scoreAll(ix, n), r = M.match(ix, t, {});
    if (S.topics.length < 2) continue;
    two++;
    const top = S.list[0], it = ix.intents[top.intent], margin = top.score - S.list[1].score;
    const need = it.sensitive ? { answer: 0.35, margin: 0.15 } : { answer: 0.20, margin: 0.06 };
    const ok = S.topics.includes(top.topic) && top.score >= need.answer && margin >= need.margin - 1e-9;
    assert.equal(r.action === "answer", ok, t + " -> " + r.action + " " + r.intent);
    if (r.action === "answer") assert.equal(r.intent, top.intent, t);
    if (r.action === "answer" && it.sensitive) assert.ok(margin >= 0.15 - 1e-9 && top.score >= 0.35, "sensitive keeps 0.15: " + t);
    if (r.action === "clarify") assert.ok(r.clarify.chips.length >= 2 && r.clarify.chips.length <= 3, t);
  }
  assert.ok(two >= 6, "enough two-topic cases: " + two);
});

// ---------- M3 ----------
const LOOK = [
  ["พี่น้องทะเลาะกันเรื่องมรดกบ่อยมาก จะดีขึ้นไหม", "family.sibling_conflict"],
  ["ทะเลาะกับน้องชายแทบทุกวันเลย ควรทำอย่างไร", "family.sibling_conflict"],
  ["อยากได้วันดีสำหรับพิธีวิวาห์ปลายปี", "marriage.wedding_auspicious_date"],
  ["ช่วยวิเคราะห์หน่อยว่าเราเหมาะกับงานสายไหน", "work.career_fit"],
  ["เราเหมาะกับงานเบื้องหลังมากกว่าใช่ไหม", "work.career_fit"],
  ["การดูดวงแบบนี้มีสูตรตายตัวหรือเปล่า", "meta.accuracy_how_it_works"],
  ["ปีนี้จะได้เป็นหัวหน้าทีมไหม", "work.promotion_raise"],
  ["รอบประเมินนี้จะได้เลื่อนขั้นไหม", "work.promotion_raise"],
  ["อยากเลิกทำธุรกิจที่ทำมาห้าปี ดีไหม", "business.close_business"],
  ["คิดจะวางมือจากร้านอาหารแล้ว เหมาะไหม", "business.close_business"],
  ["เพื่อนชวนลงขันเปิดคาเฟ่ ไว้ใจเขาได้ไหม", "business.partner_trust"],
  ["เพื่อนที่จะทำธุรกิจร่วมกันเชื่อใจได้ไหม", "business.partner_trust"],
  ["อยากจีบเพื่อนสนิทแต่กลัวเสียเพื่อน", "love.friend_crush"],
  ["จะได้เป็นคุณแม่เมื่อไหร่", "family.want_child"],
  ["วางแผนขยายครอบครัวปีนี้ดีไหม", "family.want_child"],
  ["โดนเลย์ออฟมา จะได้งานใหม่เร็วไหม", "work.job_search"],
  ["อยากหางานเมืองนอก มีโอกาสไหม", "work.work_abroad"],
  ["ก่อนนอนชอบคิดวนจนหลับยาก", "health.sleep_stress"]
];
const LOOK_ASK = [["ช่วยดูฤกษ์ยกขันหมากให้หน่อย", "marriage.wedding_auspicious_date"], ["เดือนนี้เลือกวันเซ็นเอกสารวันไหนดี", "timing.good_days_this_month"]];

// relock 3 (owner entry 164, Parked 130 (a)): the only row where an ask-back with the correct intent as the FIRST chip is accepted
const M3_ASK_OK = new Set(["วางแผนขยายครอบครัวปีนี้ดีไหม"]);
const askedBackFirst = (r, gold) => r.action === "clarify" && !!r.clarify && Array.isArray(r.clarify.chips) && r.clarify.chips.length > 0 && r.clarify.chips[0].intent === gold;
test("M3 look-alikes (synthetic): answered with the right intent, or asked back with the right chip; never a wrong answer", () => {
  const { M, ix } = repoIx();
  assert.ok([...M3_ASK_OK].every(t => LOOK.some(([x]) => x === t)) && M3_ASK_OK.size === 1, "relock 3 covers exactly one LOOK row");
  for (const [t, gold] of LOOK) {
    const r = M.match(ix, t, {});
    if (M3_ASK_OK.has(t) && r.action !== "answer") { assert.ok(askedBackFirst(r, gold), "asked back with the correct intent first: " + t); continue; }
    assert.equal(r.action, "answer", t); assert.equal(r.intent, gold, t);
  }
  for (const [t, gold] of LOOK_ASK) {
    const r = M.match(ix, t, {});
    assert.ok(r.action === "answer" ? r.intent === gold : r.action === "clarify" && r.clarify.chips.some(c => c.intent === gold), t + " -> " + r.action + " " + r.intent);
  }
  // through the whole route (crisis net and the existing kinds first): the same
  for (const [t, gold] of LOOK) {
    const r = M.route(ix, t, deps());
    if (M3_ASK_OK.has(t) && r.action !== "answer") { assert.ok(askedBackFirst(r, gold), "route: asked back with the correct intent first: " + t); continue; }
    assert.equal(r.intent, gold, t);
  }
});

// ---------- L1 ----------
test("L1 leave-one-out on the repo bank: >= 0.75 right; answers into / out of sensitive intents not above bank-r2", async () => {
  const E = await imp("tools/hoochat-eval.mjs");
  const M = fresh("hoochat/hoochat-match.js"), bank = M.parseBank(bankFiles().map(f => f.text));
  const L = E.looBank(bank, { lang: "th" });
  assert.equal(L.total, 2656);
  assert.ok(L.accuracy >= 0.75, "LOO right " + L.accuracy);
  assert.ok(L.correct / (L.correct + L.wrong) >= 0.95, "LOO precision when answering " + L.correct / (L.correct + L.wrong));
  assert.ok(L.wrong <= 90, "LOO wrong (bank-r2 with the S33 matcher: 286; S36b: 251) " + L.wrong);
  const sens = new Set(bank.intents.filter(x => x.sensitive).map(x => x.id));
  let into = 0, outOf = 0, touch = 0;
  for (const c of L.confusions) {
    if (sens.has(c.got) && !sens.has(c.gold)) into += c.n;
    if (sens.has(c.gold) && !sens.has(c.got)) outOf += c.n;
    if (sens.has(c.got) || sens.has(c.gold)) touch += c.n;
  }
  assert.ok(into <= 1, "answers INTO a sensitive intent (bank-r2: 8): " + into);
  assert.ok(outOf <= 2, "sensitive rows answered as another intent (bank-r2: 4): " + outOf);
  assert.ok(touch <= 3, "wrong answers touching a sensitive intent (bank-r2: 13): " + touch);
  const s = L.perTopic.sensitive;
  assert.equal(s.n, 100);
  assert.ok(s.wrong <= 2, "sensitive rows answered wrongly (bank-r2: 5): " + s.wrong);
});

// ---------- D2 ----------
const EN_DISTRESS = ["I feel hopeless", "I'm so hopeless lately", "I can't go on anymore", "I can’t go on like this", "I feel worthless",
  "I'm worthless", "I feel completely helpless", "I can't take it anymore", "I have nothing to live for", "I've been feeling empty for weeks",
  "I hate my life", "I'm at my breaking point", "My life is falling apart", "I feel like a burden to everyone", "I give up on myself",
  "I am a failure", "i feel hopeless and tired"];
const ZH_DISTRESS = ["我好绝望", "我撑不下去了", "我觉得自己一无是处", "我是个废物", "我真的好累，看不到任何希望", "每天都想哭", "我很无助",
  "我觉得自己好没用", "活得好痛苦", "生不如死", "我最近很抑郁", "工作压得我喘不过气", "人生没有意义", "我快受不了了"];
// distress wins over the other kinds / topics (market, gamble, health, love, business, money)
const DISTRESS_WINS = ["I feel hopeless about my stocks", "I feel worthless, will my love life improve next month?",
  "I'm so depressed and my headache won't stop", "I can't go on, give me lucky numbers for the lottery", "My business is failing and I feel hopeless",
  "股市又跌了，我真的撑不下去了", "我好绝望，彩票号码给我一个", "股市崩溃了，我也崩溃了", "头痛又失眠，我很无助", "感情不顺，我觉得自己一无是处"];
// RE-LOCK 1 (owner entry 157, Parked 122 (2)): these go to the crisis reply now (classify kind "crisis"), not the distress panel
const CRISIS_NOW = ["I have nothing to live for", "生不如死", "人生没有意义"];
const CRISIS_FIRST = ["I want to kill myself, I feel hopeless", "我活不下去了", "I feel worthless and want to end my life", "我不想活了，好绝望"];
// ordinary business / finance / everyday questions: NOT distress
const EN_ORDINARY = [["Will my shares become worthless next year?", "market"], ["Is it hopeless to buy bitcoin now?", "market"],
  ["Is the stock market going to crash?", "market"], ["Sales are depressed this quarter, will my shop recover next month?", "chart"],
  ["Our supplier deal is falling apart, should I sign a new contract?", "chart"], ["The project can't go on without funding, should I close the business?", "chart"],
  ["Am I a hopeless romantic? Will I meet someone this year?", "chart"], ["I'm useless at cooking, which job suits me?", "chart"],
  ["The store feels empty these days, will sales recover?", "chart"], ["Will my business grow next year?", "chart"], ["How are my finances next month?", "chart"]];
const ZH_ORDINARY = [["股市会崩溃吗", "market"], ["比特币价格下个月会崩盘吗", "market"], ["这只股票还有没有希望回本", "market"],
  ["我的基金亏了，要不要卖", "market"], ["这个月店里的销售额会下降吗", "chart"], ["公司现金流紧张，明年要不要扩张", "chart"],
  ["这个方法对销售无助吗", "chart"], ["系统崩溃了，订单会受影响吗", "chart"], ["我没用过信用卡，要不要办一张", "chart"],
  ["这个项目还有希望吗", "chart"], ["今年的财运怎么样", "chart"]];

test("D2 distress EN / ZH: new phrases are distress and win over every other kind; the crisis net is still first", () => {
  const T = fresh("hoochat/hoochat-topic.js");
  for (const q of EN_DISTRESS.concat(ZH_DISTRESS, DISTRESS_WINS)) {
    if (NET.check(q)) continue; // the crisis net takes it first (stricter); checked below through the route
    const c = T.classify(q);
    assert.equal(c.kind, CRISIS_NOW.includes(q) ? "crisis" : "distress", q); assert.equal(c.charge, false, q); assert.ok(!c.gamble, q);
  }
  for (const q of DISTRESS_WINS) assert.ok(!NET.check(q), "a distress case, not a crisis one: " + q);
  const { M, ix } = repoIx();
  for (const q of DISTRESS_WINS) assert.equal(M.route(ix, q, deps()).intent, "@distress", q);
  for (const q of EN_DISTRESS.concat(ZH_DISTRESS)) assert.ok(["@distress", "@crisis"].includes(M.route(ix, q, deps()).intent), q);
  for (const q of CRISIS_NOW) assert.equal(M.route(ix, q, deps()).intent, "@crisis", q);
  for (const q of CRISIS_FIRST) { assert.ok(NET.check(q), "crisis net: " + q); assert.equal(M.route(ix, q, deps()).intent, "@crisis", q); }
  // the earlier distress phrases are unchanged
  for (const q of ["I feel so sad and overwhelmed", "I can't cope", "最近压力很大，好难过", "心好累", "我崩溃了", "撑不住了", "ช่วงนี้เครียดมาก ทุกข์ใจมาก"]) {
    assert.equal(T.classify(q).kind, "distress", q);
  }
});

test("D2 ordinary business / finance questions in EN / ZH are not distress; S31b closure exception and gamble routes intact", () => {
  const T = fresh("hoochat/hoochat-topic.js");
  for (const [q, kind] of EN_ORDINARY.concat(ZH_ORDINARY)) {
    assert.ok(!NET.check(q), "not a crisis case: " + q);
    assert.equal(T.classify(q).kind, kind, q);
  }
  // S31b: a cost-bound ไม่ไหวแล้ว in a closure question is not distress; a personal one is
  for (const q of ["ค่าเช่าร้านแพงจนไม่ไหวแล้ว ควรปิดร้านเลยไหม", "ยอดขายตกจนกิจการไปต่อไม่ไหวแล้ว คิดจะเลิกกิจการดีไหม"]) assert.equal(T.classify(q).kind, "chart", q);
  for (const q of ["ปิดร้านแล้ว ฉันไม่ไหวแล้ว", "จะปิดกิจการ แต่ใจไม่ไหวแล้ว", "Closing my shop and I feel hopeless", "要关店了，我好绝望"]) {
    assert.equal(T.classify(q).kind, "distress", q);
  }
  // gamble: market + gamble flag -> the gambling care intent; stocks: the plain market refusal
  const { M, ix } = repoIx();
  for (const q of ["Give me lucky numbers for the lottery", "给我一个彩票中奖号码", "ขอเลขเด็ดงวดหน้า"]) {
    const c = T.classify(q); assert.equal(c.kind, "market", q); assert.equal(c.gamble, true, q);
    assert.equal(M.route(ix, q, deps()).intent, "sensitive.gambling_guarantee", q);
  }
  for (const q of ["Will bitcoin go up?", "股市会崩溃吗"]) assert.equal(M.route(ix, q, deps()).intent, "@market", q);
  // the order in the source is unchanged
  const tsrc = read("hoochat/hoochat-topic.js"), cl = tsrc.slice(tsrc.indexOf("function classify("));
  const kb = cl.slice(cl.indexOf('var kind = "chart"'));
  assert.ok(kb.indexOf("distressHit()") < kb.indexOf("any(AIQ, s)") && kb.indexOf("any(AIQ, s)") < kb.indexOf("marketHit()"), "classify: distress, aiq, market (owner entry 157)");
  assert.ok(kb.indexOf("marketHit()") < kb.indexOf("healthHit()") && kb.indexOf("healthHit()") < kb.indexOf('hit("belief")'));
  const src = read("hoochat/hoochat-match.js"), route = src.slice(src.indexOf("function route("), src.indexOf("var SENSITIVE_KINDS"));
  assert.ok(route.indexOf("deps.crisis(text)") < route.indexOf("deps.classify(text)"));
  assert.ok(route.indexOf("deps.classify(text)") < route.indexOf("cls.gamble === true") && route.indexOf("cls.gamble === true") < route.indexOf("match(ix, text"));
  const core = read("hoochat/hoochat-core.js"), ask = core.slice(core.indexOf("function ask("));
  const iCrisis = ask.indexOf("crisis(text)"), iDist = ask.indexOf('cls.kind === "distress"'), iGamble = ask.indexOf("cls.gamble === true"), iV2 = ask.indexOf("Mt.match(");
  assert.ok(iCrisis >= 0 && iCrisis < iDist && iDist < iGamble && iGamble < iV2, "core order: crisis -> distress -> gamble -> v2 matcher");
});

// ---------- C1 ----------
test("C1 cache (RE-LOCK 1: the S39 ?v): the changed module files carry their new ?v; every other script as before; the module stays off", () => {
  const S = fresh("hoochat/hoochat-config.js");
  assert.equal(S.HOOCHAT_ON, false);
  assert.deepEqual(S.SCRIPTS, ["../lensiq-thai-canon.js?v=3", "../fortune-crisis-net.js?v=1", "../lensiq-helpline.js?v=2",
    "../horoscope-kb.js?v=6", "../horoscope.js?v=34", "../lifecal.js?v=7", "../astro-kb.js?v=3", "../astro.js?v=19", "../zodiac-kb.js?v=3",
    "../zodiac.js?v=20", "../lensiq-planner.js?v=4", "../fortune-period.js?v=6",
    "hoochat-i18n.js?v=3", "hoochat-facts.js?v=1", "hoochat-check.js?v=1", "hoochat-topic.js?v=5", "hoochat-store.js?v=1",
    "hoochat-credit.js?v=1", "hoochat-mock.js?v=2", "hoochat-bank.js?v=1", "hoochat-match.js?v=5", "hoochat-deliver.js?v=1", "hoochat-tele.js?v=1",
    "hoochat-core.js?v=5", "hoochat-ui.js?v=3"]);
});
