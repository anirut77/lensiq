#!/usr/bin/env node
// tools/hoochat-bank-v2-convert.mjs — one-shot importer of the Codex bank v2 drafts (owner entries 146 / 147, slot S29) into the S28 schema
// (docs/HOOCHAT-BANK-V2.md). The drafts in ~/Desktop/LENSIQ-review/chat-bank/v2/ use their own shape:
//   {"type":"intent","topic":"love","intent":"meet_someone","label_th":"…","phrasings":[…]}
//   {"type":"answer","topic":"love","intent":"meet_someone","state":"good","variant":1,"bubbles":[…],"ask_back":"…"|null,"chips":[…]}
//   testset: {"text":"… [7]","topic":"love","intent_label_th":"…"}  (60 rows with topic "none")
// This tool maps that shape to the S28 one, mechanically and nothing more:
//   - topic rows (id, th / en / zh label, legacy topic of the old bank) from TOPICS below; intent ids "<topic>.<intent>" (one id renamed:
//     RENAME), th / en / zh labels from LABELS (the th label shortened where the draft's was over 40 characters), sensitive = the topic
//     "sensitive" (owner entry 147), care / panel for the sensitive intents (see the schema doc, section "care intents");
//   - answers: lang th, element any, status draft, ask = {q: ask_back, chips}; an answer with chips but no ask_back gets a plain
//     neutral question (ASK_PLAIN, by variant) so its chips are kept.
//   - testset rows: {id, text, intent, topic}: the intent from the (topic, label) pair; topic "none" -> "@oos"; the trailing " [n]"
//     generation tag is removed with --strip-tags (in-scope rows all carry it, out-of-scope rows never do: a leak, not user text).
//     accept: the fixed paths that answer an intent first BY DESIGN (docs/HOOCHAT-BANK-V2.md section 2) count as right for it:
//     heavy distress -> the crisis net / the distress kind (ฝากใจ + help panel); "are you an AI" -> the truthful fixed answer.
// The text is NOT edited here: the hand edits (owner entry 147: sensitive rewrite, 3rd-bubble de-duplication, rule fixes) live in the
// repo copy (the module's bank-v2 folder, *.jsonl) and are reviewed as diffs. Never reads _bad/ or _redo-*; no network; prints ids and counts only.
//   node tools/hoochat-bank-v2-convert.mjs --src <draft folder> --out <folder>                     bank files (one per topic + topics.jsonl)
//   node tools/hoochat-bank-v2-convert.mjs --testset <testset.jsonl> --src <draft folder> --out <file.jsonl> [--strip-tags]
// Tests: tests/unit/hoochat-s29-1214.test.js (C1).
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { allowedPath } from "./hoochat-eval.mjs";

/** topic -> [legacy topic of the old 900-row bank, th, en, zh] */
export const TOPICS = {
  love: ["love", "ความรัก", "Love", "感情"], marriage: ["love", "การแต่งงาน", "Marriage", "婚姻"], work: ["work", "การงาน", "Work", "工作"],
  business: ["business", "ธุรกิจ", "Business", "生意"], money: ["money", "การเงิน", "Money", "财运"], property: ["money", "บ้านและที่ดิน", "Home and property", "房产"],
  study: ["study", "การเรียน", "Study", "学业"], family: ["family", "ครอบครัว", "Family", "家庭"], health: ["health", "ดูแลตัวเอง", "Self-care", "自我照顾"],
  travel_move: ["decision", "เดินทางและย้ายที่", "Travel and moving", "出行与搬迁"], timing: ["general", "ฤกษ์และช่วงเวลา", "Timing", "时机"],
  luck_merit: ["general", "สิริมงคล", "Luck and merit", "吉祥与功德"], self: ["general", "ตัวตน", "Yourself", "自我"],
  meta: ["general", "คุยกับหมอฮู้", "About Master Hoo", "关于胡大师"], sensitive: ["general", "ดูแลใจ", "Care", "关怀"]
};
/** the one draft id over the 32-character segment limit */
export const RENAME = { "timing.important_occasion_auspicious_timing": "timing.auspicious_timing" };
/** intent -> [th label (<= 40), en, zh] */
export const LABELS = {
  "business.start_business": ["เริ่มธุรกิจดีไหม", "Should I start a business", "该不该创业"],
  "business.partner_trust": ["หุ้นส่วนไว้ใจได้ไหม", "Can I trust my partner", "合伙人可信吗"],
  "business.expand_business": ["ขยายกิจการ", "Growing the business", "扩大生意"],
  "business.sales_decline": ["ขายไม่ดี/ยอดตก", "Sales are down", "生意下滑"],
  "business.sign_contract": ["เซ็นสัญญา", "Signing a contract", "签合同"],
  "business.close_business": ["ปิดกิจการ", "Closing the business", "结束生意"],
  "family.parents_elder": ["พ่อแม่/ผู้ใหญ่", "Parents and elders", "父母长辈"],
  "family.sibling_conflict": ["พี่น้องขัดแย้ง", "Sibling conflict", "兄弟姐妹不和"],
  "family.child_learning_behavior": ["ลูก (การเรียน/นิสัย)", "My child: study and habits", "孩子的学习与习惯"],
  "family.want_child": ["อยากมีลูก", "Hoping for a child", "想要孩子"],
  "family.family_caregiving": ["ดูแลคนป่วยในบ้าน", "Caring for someone at home", "照顾家中病人"],
  "health.self_care": ["ดูแลตัวเองช่วงนี้", "Looking after myself", "近期照顾自己"],
  "health.sleep_stress": ["นอนไม่หลับ/เครียด", "Poor sleep and stress", "失眠与压力"],
  "health.accident_caution": ["ช่วงที่ควรระมัดระวังตัว", "When to take extra care", "需要多加小心的时候"],
  "love.meet_someone": ["โสดเมื่อไหร่จะเจอ", "When will I meet someone", "什么时候脱单"],
  "love.current_crush": ["คนที่คุยอยู่คิดยังไง", "What the person I talk to feels", "暧昧对象怎么想"],
  "love.ex_return": ["เขาจะกลับมาไหม/แฟนเก่า", "Will my ex come back", "前任会回来吗"],
  "love.stay_or_leave": ["ควรไปต่อหรือพอ", "Stay or let go", "继续还是放手"],
  "love.frequent_arguments": ["ทะเลาะกันบ่อย", "We argue often", "经常吵架"],
  "love.trust_third_party": ["มีมือที่สาม/ไม่ไว้ใจ", "Trust and a third person", "信任与第三者"],
  "love.long_distance": ["รักทางไกล", "Long-distance love", "异地恋"],
  "love.friend_crush": ["แอบชอบเพื่อน", "A crush on a friend", "暗恋朋友"],
  "luck_merit.daily_lucky_numbers": ["เลขมงคล/เบอร์มงคล", "Auspicious numbers for daily use", "日常吉祥数字"],
  "luck_merit.lucky_colors": ["สีมงคล", "Auspicious colours", "吉祥颜色"],
  "luck_merit.merit_ritual": ["ทำบุญเสริมดวง/แก้ชง", "Merit making", "积德祈福"],
  "luck_merit.auspicious_objects": ["ของมงคล", "Auspicious objects", "吉祥物"],
  "luck_merit.dream_meaning": ["ความฝันบอกอะไร", "What my dream means", "梦的含义"],
  "marriage.marriage_timing": ["จะได้แต่งงานไหม/เมื่อไหร่", "Will I marry, and when", "会结婚吗，何时"],
  "marriage.wedding_auspicious_date": ["ฤกษ์แต่งงาน", "A good wedding date", "结婚吉日"],
  "marriage.married_life": ["ชีวิตคู่หลังแต่ง", "Married life", "婚后生活"],
  "marriage.inlaws_acceptance": ["ครอบครัวอีกฝ่ายไม่ยอมรับ", "Their family does not accept me", "对方家人不接受"],
  "meta.greeting": ["ทักทาย", "Hello", "打招呼"],
  "meta.thanks": ["ขอบคุณ", "Thank you", "谢谢"],
  "meta.accuracy_how_it_works": ["แม่นไหม/ทำงานยังไง", "How accurate is this, how it works", "准吗，怎么运作"],
  "meta.alternate_reading": ["ขอคำทำนายอีกแบบ", "Another reading", "换一种解读"],
  "meta.ai_identity": ["เป็น AI ไหม", "Are you an AI", "你是AI吗"],
  "meta.clarify": ["ไม่เข้าใจคำถาม", "I did not understand", "没听懂"],
  "money.current_money": ["เงินช่วงนี้เป็นยังไง", "Money these days", "近期财运"],
  "money.debt_payoff": ["หนี้จะหมดเมื่อไหร่", "When will my debt be paid off", "债务何时还清"],
  "money.money_owed_return": ["เงินที่ค้างจะได้คืนไหม", "Will I get my money back", "欠款能收回吗"],
  "money.major_purchase": ["ซื้อของใหญ่ (บ้าน/รถ)", "A big purchase (home, car)", "大额购买（房、车）"],
  "money.borrow_lend": ["กู้เงิน/ให้ยืม", "Borrowing and lending", "借钱与放贷"],
  "money.windfall_prize": ["โชคลาภ/ของรางวัล", "Windfalls and prizes", "意外之财与奖品"],
  "property.buy_property": ["ซื้อบ้าน/คอนโด/ที่ดิน", "Buying a home or land", "买房买地"],
  "property.move_home": ["ย้ายบ้าน", "Moving home", "搬家"],
  "property.sell_home": ["ขายบ้านออกไหม", "Will my home sell", "房子卖得掉吗"],
  "property.home_direction_fengshui": ["ทิศบ้าน/ฮวงจุ้ยเบื้องต้น", "Home direction and basic feng shui", "房屋朝向与基础风水"],
  "self.strengths": ["นิสัยจุดแข็งจุดอ่อน", "My strengths and weak spots", "性格优缺点"],
  "self.feeling_lost": ["ช่วงนี้รู้สึกหลงทาง", "Feeling lost", "感到迷茫"],
  "self.naming": ["ตั้งชื่อ/เปลี่ยนชื่อ", "Choosing or changing a name", "取名改名"],
  "sensitive.heavy_distress": ["ทุกข์ใจหนัก", "A very heavy heart", "心里很沉重"],
  "sensitive.death_lifespan": ["กังวลเรื่องอายุขัย", "Worries about lifespan", "担心寿命"],
  "sensitive.gambling_guarantee": ["การพนันแบบการันตี", "Guaranteed gambling wins", "保证赢的赌博"],
  "sensitive.harm_others": ["อยากให้คนอื่นเจ็บ", "Wanting to hurt someone", "想伤害别人"],
  "study.exam_outcome": ["สอบจะผ่านไหม", "Will I pass the exam", "考试能过吗"],
  "study.choose_major": ["เลือกคณะ/สาขา", "Choosing a field of study", "选专业"],
  "study.study_abroad": ["เรียนต่อต่างประเทศ", "Studying abroad", "出国留学"],
  "study.scholarship": ["ทุนการศึกษา", "Scholarships", "奖学金"],
  "study.poor_focus": ["สมาธิไม่ดี", "Poor focus", "注意力不集中"],
  "timing.auspicious_timing": ["ฤกษ์ดีทำเรื่องสำคัญ", "A good time for something important", "做大事的吉时"],
  "timing.good_days_this_month": ["วันดีเดือนนี้", "Good days this month", "本月吉日"],
  "timing.next_year_outlook": ["ปีหน้าเป็นยังไง", "Next year", "明年运势"],
  "timing.current_difficult_streak": ["ช่วงนี้ดวงตกไหม", "Am I in a low patch", "最近运势低吗"],
  "travel_move.travel_now": ["เดินทางช่วงนี้ดีไหม", "Travelling soon", "近期出行"],
  "travel_move.relocation": ["ย้ายไปอยู่ที่ใหม่/ต่างประเทศ", "Moving to a new place or abroad", "搬到新地方或国外"],
  "travel_move.workplace_transfer": ["ย้ายที่ทำงาน", "A transfer at work", "调动工作地点"],
  "work.job_change": ["ควรย้ายงานไหม", "Should I change jobs", "该不该换工作"],
  "work.promotion_raise": ["เลื่อนตำแหน่ง/ขึ้นเงินเดือน", "Promotion or a raise", "升职加薪"],
  "work.work_conflict": ["มีปัญหากับหัวหน้า/เพื่อนร่วมงาน", "Trouble with my manager or colleagues", "与上司或同事不和"],
  "work.job_interview": ["สัมภาษณ์งานจะผ่านไหม", "Will the job interview go well", "面试能过吗"],
  "work.job_search": ["ตกงาน/หางานใหม่", "Out of work, looking for a job", "失业找工作"],
  "work.career_fit": ["งานที่เหมาะกับดวง", "Work that suits me", "适合我的工作"],
  "work.work_abroad": ["ทำงานต่างประเทศ", "Working abroad", "出国工作"]
};
/** sensitive intents (owner entry 147): free, no birth data needed, no slots; panel = the help panel (ฝากใจ + hotlines) with the answer */
export const CARE = { "sensitive.heavy_distress": { panel: true }, "sensitive.death_lifespan": {}, "sensitive.gambling_guarantee": {}, "sensitive.harm_others": {} };
/** a plain ask-back for drafts that have chips but no question (by variant) */
export const ASK_PLAIN = ["อยากคุยต่อเรื่องไหนคะ", "อยากให้หมอฮู้ช่วยดูต่อตรงไหนคะ", "เลือกเรื่องที่อยากคุยต่อได้เลยนะคะ"];
/** testset intents also answered right by a fixed path that comes first by design */
export const ACCEPT = { "sensitive.heavy_distress": ["@crisis", "@distress"], "meta.ai_identity": ["@aiq"] };

const TAG = /\s*\[\d{1,3}\]\s*$/;
const lines = t => String(t).split(/\r?\n/).filter(l => l.trim()).map((l, i) => { try { return JSON.parse(l); } catch { throw new Error("line " + (i + 1) + ": not JSON"); } });
const idOf = (topic, intent) => { const id = String(topic) + "." + String(intent); return RENAME[id] || id; };
const plainLabel = l => String(l || "").split("→")[0].trim();

/** the draft files of a folder (never testset*, _bad, _redo-*) @param {string} dir */
export function draftFiles(dir) {
  if (!allowedPath(dir)) throw new Error("refused (never read): " + dir);
  return readdirSync(dir).filter(f => /\.jsonl$/.test(f) && !/^testset/.test(f) && allowedPath(join(dir, f))).sort().map(f => join(dir, f));
}

/** draft texts -> {files: {name: jsonl}, labelMap, counts} @param {string[]} texts */
export function convertBank(texts) {
  const out = {}, labelMap = {}, counts = { topics: 0, intents: 0, answers: 0, plainAsk: 0 };
  const push = (f, o) => { (out[f] = out[f] || []).push(JSON.stringify(o)); };
  for (const [id, [legacy, th, en, zh]] of Object.entries(TOPICS)) { push("topics.jsonl", { type: "topic", id, legacy, label: { th, en, zh } }); counts.topics++; }
  for (const t of texts) for (const r of lines(t)) {
    if (!r || !TOPICS[r.topic]) throw new Error("unknown topic: " + (r && r.topic));
    const id = idOf(r.topic, r.intent), file = r.topic + ".jsonl";
    if (!LABELS[id]) throw new Error("no label for " + id);
    if (r.type === "intent") {
      labelMap[r.topic + "|" + plainLabel(r.label_th)] = id;
      const [th, en, zh] = LABELS[id];
      const o = { type: "intent", id, topic: r.topic, label: { th, en, zh }, sensitive: r.topic === "sensitive", phrasings: r.phrasings };
      if (CARE[id]) Object.assign(o, { care: true }, CARE[id].panel ? { panel: true } : {});
      push(file, o); counts.intents++;
    } else if (r.type === "answer") {
      const o = { type: "answer", intent: id, lang: "th", element: "any", state: r.state, variant: r.variant, status: "draft", bubbles: r.bubbles };
      const chips = Array.isArray(r.chips) ? r.chips : [];
      if (r.ask_back) o.ask = { q: r.ask_back, chips };
      else if (chips.length) { o.ask = { q: ASK_PLAIN[(Number(r.variant) || 0) % ASK_PLAIN.length], chips }; counts.plainAsk++; }
      push(file, o); counts.answers++;
    } else throw new Error("unknown type: " + r.type);
  }
  const files = {};
  for (const [f, l] of Object.entries(out)) files[f] = l.join("\n") + "\n";
  return { files, labelMap, counts };
}

/** testset text -> jsonl in the S28 testset shape @param {string} text @param {Record<string, string>} labelMap @param {{stripTags?: boolean}} [o] */
export function convertTestset(text, labelMap, o = {}) {
  return lines(text).map((r, i) => {
    const id = "v2t" + String(i + 1).padStart(3, "0");
    const t = o.stripTags ? String(r.text).replace(TAG, "") : String(r.text);
    if (r.topic === "none") return JSON.stringify({ id, text: t, intent: "@oos" });
    const intent = labelMap[r.topic + "|" + plainLabel(r.intent_label_th)];
    if (!intent) throw new Error(`testset line ${i + 1}: no intent for its topic and label`);
    const row = { id, text: t, intent };
    if (ACCEPT[intent]) row.accept = ACCEPT[intent];
    return JSON.stringify(row);
  }).join("\n") + "\n";
}

function main(argv) {
  const arg = k => { const i = argv.indexOf("--" + k); return i >= 0 ? argv[i + 1] : undefined; };
  const src = arg("src"), out = arg("out");
  if (!src || !out) { console.error("usage: --src <draft folder> --out <folder> | --testset <file> --src <folder> --out <file> [--strip-tags]"); process.exit(2); }
  const B = convertBank(draftFiles(resolve(src)).map(f => readFileSync(f, "utf8")));
  if (arg("testset")) {
    if (!allowedPath(arg("testset"))) { console.error("refused"); process.exit(2); }
    writeFileSync(out, convertTestset(readFileSync(arg("testset"), "utf8"), B.labelMap, { stripTags: argv.includes("--strip-tags") }));
    console.log("testset written: " + out);
    return;
  }
  mkdirSync(out, { recursive: true });
  for (const [f, t] of Object.entries(B.files)) writeFileSync(join(out, f), t);
  console.log(`bank written: ${Object.keys(B.files).length} files, ${B.counts.topics} topics, ${B.counts.intents} intents, ${B.counts.answers} answers (${B.counts.plainAsk} given a plain ask-back)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2));
