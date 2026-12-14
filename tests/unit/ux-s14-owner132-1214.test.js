// tests/unit/ux-s14-owner132-1214.test.js — slot S14: owner decisions of entry 132 (14 Dec 08:45) items 1-3 (+ entry 133 record).
// Written and locked BEFORE the code (~/LENSIQ-field/evals/ux-s14-owner132-1214/); on main N1, C1-C3, L1 and D1 fail.
//   N  พี่ฮู้ in EN / ZH = "P'Hoo" / "胡哥" everywhere, from ONE source: lensiq-ux-brand.js NAMES["p-hoo"]. The ฝากใจ module
//      (fakjai/fakjai-i18n.js NAMES) and the AI room prompts (backend/src/ai/chat-prompts.js NAMES.roomMascot) are separate
//      modules that cannot load that file, so they must MATCH it exactly; the old drafts "Brother Hoo" / "阿胡哥" are gone from
//      every code file. TH names unchanged.
//   C  calendar non-good days (lensiq-ux-today.js, behind the UX switch): label "วันควรระวัง" / "A day to take care" / "宜谨慎日"
//      for every day the EXISTING planner rules do not mark good (the no-bad-day rule replaced for this label only); which days
//      are good is unchanged (LQPlanner.plan for the three general occasions); calm wording: the rest of the line is the old
//      line word for word, no fear word, no new claim.
//   L  locked "ของดวงคุณ" slot: lock icon + "เร็วๆ นี้" / "Coming soon" / "即将推出" (owner overrides decision 226 for this slot
//      only): the 226 label ban (accuracy-removal-223.spec.json labelBanned) is unchanged and its allow list grows by exactly
//      these two words for lensiq-ux-today.js; every other S4 text still passes the ban.
//   D  entry 133 (S10e / S10f relock approved by the owner) recorded in docs/UX-TEXT-DRAFTS-S7.md.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const THAI = /[฀-๿]/;
const NAME = { th: "พี่ฮู้", en: "P'Hoo", zh: "胡哥" };

/** NAMES of lensiq-ux-brand.js (window.LQBrand.NAMES with the switch on, in a fresh realm) */
function brandNames() {
  const win = { addEventListener() {}, LQUX: { on: () => true } };
  const ctx = { window: win, console, setTimeout, clearTimeout, Promise, location: { pathname: "/index.html", search: "", hostname: "localhost" },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
  ctx.MutationObserver = function () { this.observe = () => {}; this.disconnect = () => {}; };
  vm.createContext(ctx);
  vm.runInContext(SRC("lensiq-ux-brand.js"), ctx);
  return JSON.parse(JSON.stringify(win.LQBrand.NAMES));
}

test("N1 พี่ฮู้ = P'Hoo / 胡哥 in the ONE source and the ฝากใจ and AI-room blocks match it exactly", async () => {
  const N = brandNames();
  assert.deepEqual(N["p-hoo"], NAME, "lensiq-ux-brand.js NAMES p-hoo");
  const p = path.join(ROOT, "fakjai", "fakjai-i18n.js");
  delete require.cache[require.resolve(p)];
  const F = require(p).NAMES;
  for (const l of ["th", "en", "zh"]) assert.equal(F[l].mascot, N["p-hoo"][l], "fakjai-i18n.js NAMES." + l + ".mascot");
  const P = await import(pathToFileURL(path.join(ROOT, "backend", "src", "ai", "chat-prompts.js")).href);
  assert.deepEqual({ ...P.NAMES.roomMascot }, N["p-hoo"], "chat-prompts.js NAMES.roomMascot");
});

test("N2 the old drafts 'Brother Hoo' / '阿胡哥' are gone from every code file; TH names and the other names unchanged", () => {
  const skip = new Set(["node_modules", ".git", "tests", "evals-locks", "vendor", "docs"]);
  const hits = [];
  const walk = d => {
    for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
      const r = d ? d + "/" + e.name : e.name;
      if (e.isDirectory()) { if (!skip.has(e.name) && !e.name.startsWith(".")) walk(r); continue; }
      if (!/\.(js|mjs|cjs|html|json)$/.test(e.name)) continue;
      const s = fs.readFileSync(path.join(ROOT, r), "utf8");
      if (/Brother Hoo|阿胡哥/.test(s)) hits.push(r);
    }
  };
  walk("");
  assert.deepEqual(hits, []);
  const N = brandNames();
  assert.deepEqual(N["mor-hoo"], { th: "หมอฮู้", en: "Master Hoo", zh: "胡大师" });
  assert.deepEqual(N.fakjai, { th: "ฝากใจ", en: "FakJai", zh: "FakJai" });
  assert.deepEqual(N.brand, { th: "ฝากดวง", en: "FakDuang", zh: "FakDuang" });
  const p = path.join(ROOT, "fakjai", "fakjai-i18n.js");
  delete require.cache[require.resolve(p)];
  const F = require(p);
  assert.deepEqual(JSON.parse(JSON.stringify(F.NAMES)), { th: { name: "ฝากใจ", mascot: "พี่ฮู้" }, en: { name: "FakJai", mascot: "P'Hoo" }, zh: { name: "FakJai", mascot: "胡哥" } });
  for (const l of ["en", "zh"]) assert.doesNotMatch(F.t(l, "ch.bot"), THAI);
  assert.equal(F.t("en", "ch.bot"), "P'Hoo");
  assert.equal(F.t("zh", "ch.bot"), "胡哥");
});

// ---------- calendar ----------
const TODAY = "lensiq-ux-today.js";
const loadToday = () => { const p = path.join(ROOT, TODAY); delete require.cache[require.resolve(p)]; return require(p); };
require(path.join(ROOT, "horoscope.js"));
const PL = require(path.join(ROOT, "lensiq-planner.js"));
const TR = require(path.join(ROOT, "tarot.js"));
const DATES = (() => { const out = []; for (let i = 0; i < 400; i++) out.push(new Date(2026, 0, 1 + i * 2, 9, 30)); return out; })();
const CARE = { th: "วันควรระวัง", en: "A day to take care", zh: "宜谨慎日" };
// the rest of the line, word for word as on main (only the label in front changes)
const PLAIN = {
  th: "วันควรระวัง: ทำเรื่องประจำได้ตามปกติ ถ้ามีงานสำคัญ ลองดูวันดีในปฏิทิน",
  en: "A day to take care: go about your usual things. For an important event, look for a good day in the calendar",
  zh: "宜谨慎日：照常处理日常事务即可。如有重要事项，可在日历中查看好日子"
};
const FEAR = /ไม่ดี|อัปมงคล|ร้าย|กาลกิณี|โชคไม่ดี|ห้าม|อันตราย|เคราะห์|ซวย|หายนะ|เสีย|unlucky|bad|inauspicious|ominous|danger|beware|misfortune|avoid|warning|不吉|凶|忌|危险|灾|祸|倒霉|不宜/i;
/** good days straight from LQPlanner.plan (the existing rules), n days from date */
function goodFromPlanner(date, n) {
  const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate(), end = new Date(y, m - 1, d + n - 1);
  const set = new Set();
  for (const ev of ["work", "shop", "move"]) for (const x of PL.plan({ event: ev, from: { y, m, d }, to: { y: end.getFullYear(), m: end.getMonth() + 1, d: end.getDate() } })) set.add(`${x.y}-${x.m}-${x.d}`);
  return set;
}

test("C1 non-good days say 'วันควรระวัง' / 'A day to take care' / '宜谨慎日'; good days keep the good-day line; which days are good is unchanged", () => {
  const C = loadToday();
  let care = 0, good = 0;
  for (const d of DATES) {
    const set = goodFromPlanner(d, 1), isGood = set.has(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
    for (const lang of ["th", "en", "zh"]) {
      const x = C.dayLine(PL, d, lang);
      assert.equal(x.good, isGood, "good flag = planner rules");
      if (isGood) { assert.ok(!x.text.includes(CARE[lang]), lang); assert.ok(x.text.startsWith(C.tr("uxt.good", lang, { ev: "" })), lang); }
      else assert.ok(x.text.startsWith(PLAIN[lang]), lang + " " + x.text);
    }
    isGood ? good++ : care++;
  }
  assert.ok(care > 20 && good > 20, `both kinds seen (care ${care}, good ${good})`);
  for (const d of DATES.slice(0, 60)) {
    const set = goodFromPlanner(d, 7);
    for (const x of C.days(PL, d, 7)) assert.equal(x.good, set.has(`${x.y}-${x.m}-${x.d}`));
  }
});

test("C2 calm wording: the exact label and line in TH / EN / ZH, no fear word, no new claim, EN / ZH without Thai", () => {
  const C = loadToday();
  const T = { th: C.TH, en: C.DICT.en, zh: C.DICT.zh };
  for (const lang of ["th", "en", "zh"]) {
    assert.equal(T[lang]["uxt.plain"], PLAIN[lang], lang);
    assert.equal(T[lang]["uxt.cal.care"], CARE[lang], lang);
    assert.doesNotMatch(T[lang]["uxt.plain"] + " " + T[lang]["uxt.cal.care"], FEAR, lang);
    if (lang !== "th") assert.doesNotMatch(T[lang]["uxt.plain"] + T[lang]["uxt.cal.care"], THAI, lang);
  }
  assert.deepEqual(Object.keys(C.DICT.en).sort(), Object.keys(C.TH).sort());
  assert.deepEqual(Object.keys(C.DICT.zh).sort(), Object.keys(C.TH).sort());
});

const MODEL = (C, lang, d) => {
  const r = C.result(TR, d), tx = C.cardText(r.card, lang, null);
  return { lang, day: r.day, id: r.id, img: r.card.img, name: tx.name, general: tx.general, advice: tx.advice, open: false,
    line: C.dayLine(PL, d, lang), week: C.days(PL, d, 7), dateText: r.day };
};

test("C3 7-day calendar: good days keep the gold 'วันดี' dot; every other day carries the 'วันควรระวัง' label", () => {
  const C = loadToday();
  let seenCare = 0;
  for (const d of DATES.slice(0, 40)) for (const lang of ["th", "en", "zh"]) {
    const m = MODEL(C, lang, d), h = C.html(m);
    const cells = [...h.matchAll(/<li class="lqt-d( good)?[^"]*">[\s\S]*?<\/li>/g)];
    assert.equal(cells.length, 7);
    cells.forEach((c, i) => {
      assert.equal(!!c[1], m.week[i].good);
      const want = m.week[i].good ? C.tr("uxt.cal.good", lang) : CARE[lang];
      assert.ok(c[0].includes(`aria-label="${want}"`), lang + " " + c[0]);
      if (!m.week[i].good) seenCare++;
    });
  }
  assert.ok(seenCare > 0);
});

test("L1 locked 'ของดวงคุณ' slot: lock icon + 'เร็วๆ นี้' / 'Coming soon' / '即将推出'; 226 ban unchanged, allowed for this slot only", () => {
  const C = loadToday();
  const soon = { th: "เร็วๆ นี้", en: "Coming soon", zh: "即将推出" };
  const T = { th: C.TH, en: C.DICT.en, zh: C.DICT.zh };
  for (const lang of ["th", "en", "zh"]) {
    assert.equal(T[lang]["uxt.lock.soon"], soon[lang]);
    assert.ok(T[lang]["uxt.lock.aria"].endsWith(soon[lang]), lang);
    const h = C.html(MODEL(C, lang, new Date(2026, 11, 14)));
    const lock = /<div class="lqt-lock"[^>]*>([\s\S]*?)<\/div>/.exec(h);
    assert.ok(lock, lang);
    assert.match(lock[0], /aria-disabled="true"/);
    assert.match(lock[1], /<svg class="lqt-lockic"/);
    assert.ok(lock[1].includes(soon[lang]), lang);
    assert.doesNotMatch(lock[1], /<a |<button|href=/);
  }
  const S = require(path.join(ROOT, "tests/unit/accuracy-removal-223.spec.json"));
  assert.deepEqual(S.labelBanned.map(b => b.re), [
    "รุ่นทดลอง|เร็ว ๆ นี้|ทดลองใช้ได้ตอนนี้|\\(ทดลอง\\)|\\(นำร่อง\\)",
    "[Tt]rial version|Coming soon|Available to try now|\\((experimental|pilot)\\)|\\bExperimental\\b",
    "试用版|即将推出|实验性|（试验）|（试点）|现在可试用"], "226 ban unchanged");
  const mine = S.labelAllow.filter(a => a.file === TODAY);
  assert.deepEqual(mine.map(a => a.contains).sort(), ["Coming soon", "即将推出"].sort());
  for (const a of mine) assert.match(a.reason, /entry 132/);
  assert.equal(S.labelAllow.length, 3, "only the two slot words added (tarot-depth.js entry kept)");
  assert.ok(S.labelAllow.some(a => a.file === "tarot-depth.js"));
  // every other S4 text still passes the ban
  const banned = S.labelBanned.map(b => new RegExp(b.re, b.flags || ""));
  for (const lang of ["th", "en", "zh"]) for (const [k, v] of Object.entries(T[lang])) {
    if (lang !== "th" && (k === "uxt.lock.soon" || k === "uxt.lock.aria")) continue;
    for (const re of banned) assert.doesNotMatch(v, re, `${lang} ${k}`);
  }
});

test("D1 entry 133 recorded: docs/UX-TEXT-DRAFTS-S7.md notes the owner's approval of the S10e / S10f relock", () => {
  const s = SRC("docs/UX-TEXT-DRAFTS-S7.md");
  assert.match(s, /entry 133[^\n]*(approved|APPROVED)[^\n]*relock/);
});
