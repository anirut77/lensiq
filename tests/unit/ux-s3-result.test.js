// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/ux-s3-1213/relock93/REASON.txt
// RE-LOCK relock1 (2026-12-20, slot S43d integ-ux-s43d-1220 on main 43589540, OWNER-ORDERED: owner inbox entry 185, text readable
//   at rest; ~/LENSIQ-field/evals/ux-s3-1213/relock1/): pin only: the sha256 of fortune-share.js re-pinned to its new bytes
//   (its dark-theme .lq-sp-box colours removed at the source: the box stays white with its own dark text; -89 B). No assertion
//   changed, no pin removed.
"use strict";
// tests/unit/ux-s3-result.test.js — UX round slot S3 (owner entry 113, spec ~/Desktop/LENSIQ-review/ux/UX-SPEC-2026-12-13-TH.md
// section 3): ONE result-page frame for every science, lensiq-ux-result.js. Written and locked BEFORE the product code
// (~/LENSIQ-field/evals/ux-s3-1213/); every check fails on main 600fc2e0 (the module does not exist there).
//   R1 "พลังของวันนี้" pools: 8 sciences (tarot, siamsi, zodiac, horoscope, numbers, iching, dream, luckycolor), TH / EN / ZH with the
//      same number of sentences (>= 7), each <= 60 characters, no duplicates, EN / ZH without Thai, every sentence passes the
//      reading safety check (FortuneAI.safety.isSafe; filterText leaves it unchanged) and names no money / lottery / market word
//   R2 deterministic: energy(sci, lang, date) is the same for the same local day, uses the same index in all three languages,
//      and changes over a month (>= 3 different sentences in 30 days); no Math.random in the module
//   R3 UI words: TH / EN / ZH have the same keys; EN / ZH without Thai; the spec's Thai labels are used
//   R4 frameModel: summary / advice / title within their limits; advice falls back to a fixed line; normal = share · again · other
//      + one "go deeper" link to another existing page; kiosk = only "พิมพ์ฉบับย่อ" (and nothing when there is no print button),
//      no deeper link, no share
//   R5 withEnergy: the share card's model gets the energy line FIRST, everything else unchanged; idempotent
//   R6 inert when off: run in a stand-in window whose LQUX.on() is false (or LQUX missing), the module touches no DOM (any
//      document access throws), defines nothing, adds no listener, starts no timer
//   R7 no request for customers: no page has a parser-run <script> for lensiq-ux-result.js; the share-card code keeps its
//      bytes (fortune-share.js, fortune-share-card.js sha256 as on main 600fc2e0) and nav.js is untouched
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const FILE = path.join(ROOT, "lensiq-ux-result.js");
const THAI = /[฀-๿]/;
const SCIENCES = ["tarot", "siamsi", "zodiac", "horoscope", "numbers", "iching", "dream", "luckycolor"];
const LANGS = ["th", "en", "zh"];
const load = () => { delete require.cache[FILE]; return require(FILE); };
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");

test("R1 energy pools: 8 sciences x TH/EN/ZH, aligned, <= 60 chars, unique, EN/ZH no Thai, safe, no money words", () => {
  const X = load();
  const FA = require(path.join(ROOT, "fortune-ai.js"));
  assert.ok(FA.safety && typeof FA.safety.isSafe === "function", "FortuneAI.safety.isSafe");
  const BAD = /หวย|ลอตเตอรี่|ถูกรางวัล|รวย|หุ้น|คริปโต|ราคา|ซื้อ|ขาย|lotter|jackpot|stock|crypto|price|\brich\b|\bbuy\b|\bsell\b|彩票|股票|加密|价格|买|卖|发财/i;
  for (const s of SCIENCES) {
    const P = X.SCI[s];
    assert.ok(P && P.pool, "science " + s);
    const n = P.pool.th.length;
    assert.ok(n >= 7, s + ": at least 7 sentences (" + n + ")");
    for (const l of LANGS) {
      const pool = P.pool[l];
      assert.equal(pool.length, n, s + "/" + l + " same length as th");
      assert.equal(new Set(pool).size, n, s + "/" + l + " no duplicates");
      for (const t of pool) {
        assert.ok(typeof t === "string" && t.trim() === t && t.length > 0, s + "/" + l + " text: " + t);
        assert.ok(t.length <= 60, s + "/" + l + " <= 60 characters (" + t.length + "): " + t);
        if (l !== "th") assert.ok(!THAI.test(t), s + "/" + l + " no Thai: " + t);
        else assert.ok(THAI.test(t), s + "/th is Thai: " + t);
        assert.ok(!BAD.test(t), s + "/" + l + " no money / lottery / market word: " + t);
        assert.ok(FA.safety.isSafe(t), s + "/" + l + " passes FortuneAI.safety.isSafe: " + t);
        if (typeof FA.safety.filterText === "function") assert.equal(FA.safety.filterText(t), t, s + "/" + l + " unchanged by filterText: " + t);
      }
    }
  }
});

test("R2 deterministic: same day same sentence, same index in all languages, varies over a month, no Math.random", () => {
  const X = load();
  assert.ok(!/Math\.random/.test(fs.readFileSync(FILE, "utf8")), "no Math.random in lensiq-ux-result.js");
  const d0 = new Date(2026, 11, 13, 8, 0), d1 = new Date(2026, 11, 13, 23, 30);
  for (const s of SCIENCES) {
    const i = X.energyIndex(s, d0);
    assert.equal(X.energyIndex(s, d1), i, s + ": same local day, same index");
    for (const l of LANGS) {
      assert.equal(X.energy(s, l, d0), X.energy(s, l, d1), s + "/" + l + " same day");
      assert.equal(X.energy(s, l, d0), X.SCI[s].pool[l][i], s + "/" + l + " index " + i);
    }
    const seen = new Set();
    for (let k = 0; k < 30; k++) seen.add(X.energy(s, "th", new Date(2026, 11, 1 + k, 12)));
    assert.ok(seen.size >= 3, s + ": at least 3 different sentences in 30 days (" + seen.size + ")");
  }
  assert.equal(X.energy("nope", "th", d0), "", "unknown science: empty");
});

test("R3 UI words: same keys in TH/EN/ZH, EN/ZH no Thai, the spec's Thai labels", () => {
  const X = load();
  const keys = Object.keys(X.L.th).sort();
  for (const k of ["energy", "share", "again", "other", "deeper", "advice", "summary", "details", "printShort", "open", "fold"]) assert.ok(keys.includes(k), "key " + k);
  for (const l of ["en", "zh"]) {
    assert.deepEqual(Object.keys(X.L[l]).sort(), keys, l + " keys");
    for (const k of keys) assert.ok(X.L[l][k] && !THAI.test(X.L[l][k]), l + "." + k + " no Thai: " + X.L[l][k]);
    for (const s of SCIENCES) assert.ok(!THAI.test(X.SCI[s].name[l]), s + " name " + l + " no Thai");
  }
  assert.equal(X.L.th.energy, "พลังของวันนี้");
  assert.equal(X.L.th.printShort, "พิมพ์ฉบับย่อ");
  assert.equal(X.L.th.deeper, "อยากรู้ลึกกว่านี้");
  assert.equal(X.L.th.advice, "คำแนะนำ");
});

test("R4 frameModel: limits, advice fallback, normal actions + one deeper link, kiosk = only print short", () => {
  const X = load();
  const long = "ก".repeat(30) + " " + "ข".repeat(30) + " " + "ค".repeat(400);
  for (const s of SCIENCES) for (const l of LANGS) {
    const m = X.frameModel({ sci: s, lang: l, title: long, summary: long, advice: long, date: new Date(2026, 11, 13), hasShare: true, hasAgain: true, hasPrint: true });
    assert.ok(m, s + "/" + l + " model");
    assert.ok(m.summary.length <= X.LIMIT.summary[l], s + "/" + l + " summary limit");
    assert.ok(m.advice.length <= X.LIMIT.advice[l], s + "/" + l + " advice limit");
    assert.ok(m.title.length <= X.LIMIT.title[l], s + "/" + l + " title limit");
    assert.equal(m.energy, X.energy(s, l, new Date(2026, 11, 13)), s + "/" + l + " energy");
    assert.deepEqual(m.actions, ["share", "again", "other"], s + "/" + l + " actions");
    assert.ok(m.deeper && /^[a-z]+\.html$/.test(m.deeper.href), s + "/" + l + " deeper link");
    assert.ok(fs.existsSync(path.join(ROOT, m.deeper.href)), s + " deeper page exists: " + m.deeper.href);
    assert.notEqual(m.deeper.science, s, s + ": deeper is another science");
    if (l !== "th") assert.ok(!THAI.test(m.deeper.label) && !THAI.test(m.kicker), s + "/" + l + " no Thai in labels");
    const k = X.frameModel({ sci: s, lang: l, kiosk: true, hasShare: true, hasAgain: true, hasPrint: true });
    assert.deepEqual(k.actions, ["printShort"], s + "/" + l + " kiosk: only print short");
    assert.equal(k.deeper, null, s + "/" + l + " kiosk: no deeper link");
    assert.deepEqual(X.frameModel({ sci: s, lang: l, kiosk: true, hasPrint: false }).actions, [], "kiosk without a print button: no button");
    const f = X.frameModel({ sci: s, lang: l, advice: "" });
    assert.ok(f.advice.length > 0 && f.advice.length <= X.LIMIT.advice[l], s + "/" + l + " advice fallback");
    assert.deepEqual(f.actions, ["other"], s + "/" + l + " no share / again button when the page has none");
  }
  assert.equal(X.frameModel({ sci: "nope", lang: "th" }), null);
});

test("R5 withEnergy: the energy line first, the rest of the card model unchanged, idempotent", () => {
  const X = load();
  const m = { page: "tarot", lang: "th", title: "ไพ่", dateText: "13 ธันวาคม 2569", names: [], lines: ["a", "b"], birthLine: null,
    help: "H", disclaimer: "D", link: "https://x/tarot.html", photo: false, birth: false, art: true };
  m.text = [m.title, m.dateText, "a", "b", m.help, m.disclaimer, m.link].join("\n");
  const e = X.withEnergy(m, "พลังของวันนี้ · ใจสงบ");
  assert.deepEqual(e.lines, ["พลังของวันนี้ · ใจสงบ", "a", "b"]);
  assert.equal(e.text, [m.title, m.dateText, "พลังของวันนี้ · ใจสงบ", "a", "b", m.help, m.disclaimer, m.link].join("\n"));
  for (const k of ["page", "lang", "title", "dateText", "help", "disclaimer", "link", "photo", "birth", "art", "birthLine"]) assert.equal(e[k], m[k], k);
  assert.deepEqual(m.lines, ["a", "b"], "input not changed");
  assert.equal(X.withEnergy(e, "พลังของวันนี้ · ใจสงบ"), e, "idempotent");
  assert.equal(X.withEnergy(m, ""), m, "no line: unchanged");
});

test("R6 inert when the switch is off: no DOM, no globals, no listeners, no timers", () => {
  const src = fs.readFileSync(FILE, "utf8");
  for (const LQUX of [undefined, { on: () => false }]) {
    const touched = [];
    const trap = name => new Proxy({}, { get(_, k) { touched.push(name + "." + String(k)); throw new Error("touched " + name + "." + String(k)); } });
    const win = { LQUX, document: trap("document"), location: { pathname: "/tarot.html", search: "" },
      addEventListener: () => touched.push("addEventListener"), setTimeout: () => touched.push("setTimeout"),
      MutationObserver: function () { touched.push("MutationObserver"); }, getComputedStyle: () => { touched.push("getComputedStyle"); return {}; } };
    win.window = win;
    const before = Object.keys(win).sort();
    vm.runInNewContext(src, { window: win, globalThis: win, setTimeout: win.setTimeout });
    assert.deepEqual(touched, [], "nothing touched with LQUX " + (LQUX ? "off" : "missing"));
    assert.deepEqual(Object.keys(win).sort(), before, "no global defined");
  }
});

test("R7 no customer request, share-card bytes and nav.js unchanged", () => {
  const pages = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));
  for (const p of pages) {
    const html = fs.readFileSync(path.join(ROOT, p), "utf8");
    for (const m of html.matchAll(/<script\b([^>]*)>/g)) {
      if (!/lensiq-ux-result\.js/.test(m[1])) continue;
      assert.match(m[1], /\stype="text\/lq-lazy"/, p + ": lensiq-ux-result.js only as a lazy tag (never fetched by the parser)");
    }
  }
  // relock1 (S43d, owner entry 185): pin only: fortune-share.js without its dark-theme .lq-sp-box colours (-89 B)
  assert.equal(sha("fortune-share.js"), "d6cd91053f7438e2b85c6b115f14581308b6b8ab7eca343b0e978cdc2bddf6c7", "fortune-share.js bytes as on main");
  assert.equal(sha("fortune-share-card.js"), "e5aaeadd3122ebd0593303c88c4d4f6ae47d9c3f3b7b7f369dd09447fdb00e1a", "fortune-share-card.js bytes as on main");
  assert.equal(sha("nav.js"), "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e", "nav.js bytes as on main");
  assert.ok(fs.existsSync(FILE), "lensiq-ux-result.js exists");
});
