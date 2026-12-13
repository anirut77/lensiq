/* lensiq-ux-ritual.js — UX round (owner entry 113, spec section 2, slot S2): the short "ritual" before a reading.
   Step bar  I ตั้งจิต → II สับ/เขย่า → III เลือก → IV เปิด → V แชร์ ; one line title + one line prompt + centre art + ONE button
   per step; a small "ข้าม" (skip) button; 8–15 s in all; prefers-reduced-motion = no animation.

   DISPLAY ONLY. The ritual never starts, delays, intercepts or changes a reading:
     - it listens AFTER the page's own handler has run (bubble listeners on document; no capture, no preventDefault, no
       stopPropagation on page events), so the page computes and renders its reading exactly as today, with the same seed
       and the same text;
     - it then lays a modal veil over the finished (or still animating) result and lifts it at step IV (or on skip);
     - it reads no random source, writes no storage, sends no request, and calls no reading function of the page.
     tests/unit/ux-ritual-1213.test.js holds these rules; tests/e2e/ux-ritual-1213.e2e.mjs proves the reading text is
     byte-identical with the ritual on and off.

   Loaded only when the UX switch is on: no page names this file; lensiq-config.js loads lensiq-ux.js (S1) only when
   window.LQUX.on() is true, and lensiq-ux.js appends this file (its MODULES list) on every page; it acts only on the pages
   below and otherwise just offers window.LQRitual. If it runs anyway while LQUX.on()
   is false (or LQUX is missing) it does nothing: no DOM, no listener.

   Pages wired here (adapters below): tarot.html (tarot spread, daily card tab, เซียมซี tab) and lek7.html.
   S4 daily card (lensiq-ux-today.js): wired through S4's own hook LQUX.todayReveal(result, cardEl) (set below), awaited by S4
   before its card turns face up; S4 computes the card, the ritual only plays steps I–IV in front of it.
   Hook for other pages (nothing to add to the page, lensiq-ux.js loads this file):
       // after the page has rendered its result as today:
       if (window.LQRitual) window.LQRitual.veil("daily", { focus: "#yourResultHeading", dock: "#yourResultBox" });
     veil(kind, opts) → Promise<"done"|"skip"|"off">. kind: "tarot" | "siamsee" | "lek7" | "daily".
     opts.ready():  optional, true once the result is on screen (step IV waits for it, at most 6 s);
     opts.focus:    element or selector focused when the veil lifts (the result heading);
     opts.dock:     element or selector; a small step bar (step V แชร์ lit) is placed just before it until it is hidden.
   Text: 3-language DRAFT for the expert (docs/UX-TEXT-DRAFTS.md, section S2). EN and ZH hold no Thai. */
(function (/** @type {any} */ root) {
  "use strict";

  /** the five steps of the bar, in order */
  var STEPS = ["intent", "shuffle", "pick", "open", "share"];
  var ROMAN = ["I", "II", "III", "IV", "V"];

  /* ---------- text (DRAFT, expert review pending) ---------- */
  var TEXT = {
    th: {
      "ux.ritual.step.intent": "ตั้งจิต", "ux.ritual.step.shuffle": "สับ/เขย่า", "ux.ritual.step.pick": "เลือก",
      "ux.ritual.step.open": "เปิด", "ux.ritual.step.share": "แชร์",
      "ux.ritual.skip": "ข้าม", "ux.ritual.skipAria": "ข้ามพิธี ดูผลทันที", "ux.ritual.dialog": "พิธีก่อนดูผล",
      "ux.ritual.bar": "ขั้นที่ {n} จาก 5: {label}", "ux.ritual.wait": "รอสักครู่…",
      "ux.ritual.tarot.intent.h": "ตั้งจิตถึงคำถาม", "ux.ritual.tarot.intent.p": "หายใจช้าๆ นึกถึงเรื่องที่อยากรู้", "ux.ritual.tarot.intent.b": "ตั้งจิตแล้ว",
      "ux.ritual.tarot.shuffle.h": "สับไพ่", "ux.ritual.tarot.shuffle.p": "ไพ่ 78 ใบกำลังสับให้คุณ", "ux.ritual.tarot.shuffle.b": "ไปเลือกไพ่",
      "ux.ritual.siamsee.intent.h": "ตั้งจิตอธิษฐาน", "ux.ritual.siamsee.intent.p": "นึกถึงเรื่องที่อยากรู้ให้ชัดในใจ", "ux.ritual.siamsee.intent.b": "ตั้งจิตแล้ว",
      "ux.ritual.siamsee.shuffle.h": "เขย่ากระบอก", "ux.ritual.siamsee.shuffle.p": "เขย่าเบาๆ ให้ไม้เซียมซีเรียงตัว", "ux.ritual.siamsee.shuffle.b": "ต่อไป",
      "ux.ritual.siamsee.pick.h": "ไม้หนึ่งอันออกมาแล้ว", "ux.ritual.siamsee.pick.p": "ไม้ที่ออกมาคือคำตอบของครั้งนี้", "ux.ritual.siamsee.pick.b": "รับไม้",
      "ux.ritual.siamsee.open.h": "เปิดคำทำนาย", "ux.ritual.siamsee.open.p": "อ่านอย่างใจเย็น ใช้เป็นแนวทาง", "ux.ritual.siamsee.open.b": "เปิดดู",
      "ux.ritual.lek7.intent.h": "ตั้งจิตถึงวันเกิด", "ux.ritual.lek7.intent.p": "วันเกิดของคุณคือจุดเริ่มของผัง", "ux.ritual.lek7.intent.b": "ตั้งจิตแล้ว",
      "ux.ritual.lek7.shuffle.h": "เรียงเลข", "ux.ritual.lek7.shuffle.p": "เลขวันเกิดกำลังเรียงลงในผัง", "ux.ritual.lek7.shuffle.b": "ต่อไป",
      "ux.ritual.lek7.pick.h": "ผัง 9 ฐานพร้อมแล้ว", "ux.ritual.lek7.pick.p": "แต่ละฐานบอกพลังด้านหนึ่งของชีวิต", "ux.ritual.lek7.pick.b": "ต่อไป",
      "ux.ritual.lek7.open.h": "เปิดผัง", "ux.ritual.lek7.open.p": "อ่านทั้งด้านที่ส่งเสริมและด้านที่ควรระวัง", "ux.ritual.lek7.open.b": "เปิดดู",
      "ux.ritual.daily.intent.h": "ตั้งจิตเพื่อวันนี้", "ux.ritual.daily.intent.p": "นึกถึงสิ่งที่อยากให้วันนี้เป็น", "ux.ritual.daily.intent.b": "ตั้งจิตแล้ว",
      "ux.ritual.daily.shuffle.h": "สับไพ่", "ux.ritual.daily.shuffle.p": "ไพ่ประจำวันกำลังเรียงตัว", "ux.ritual.daily.shuffle.b": "ต่อไป",
      "ux.ritual.daily.pick.h": "ไพ่ของวันนี้", "ux.ritual.daily.pick.p": "ใบเดียวกันสำหรับทุกคนในวันนี้", "ux.ritual.daily.pick.b": "รับไพ่",
      "ux.ritual.daily.open.h": "เปิดไพ่", "ux.ritual.daily.open.p": "พลังของวันนี้อยู่ในใบนี้", "ux.ritual.daily.open.b": "เปิดดู"
    },
    en: {
      "ux.ritual.step.intent": "Focus", "ux.ritual.step.shuffle": "Shuffle", "ux.ritual.step.pick": "Choose",
      "ux.ritual.step.open": "Reveal", "ux.ritual.step.share": "Share",
      "ux.ritual.skip": "Skip", "ux.ritual.skipAria": "Skip the ritual and see the result now", "ux.ritual.dialog": "Before your reading",
      "ux.ritual.bar": "Step {n} of 5: {label}", "ux.ritual.wait": "One moment…",
      "ux.ritual.tarot.intent.h": "Hold your question in mind", "ux.ritual.tarot.intent.p": "Breathe slowly and think of what you want to know", "ux.ritual.tarot.intent.b": "I'm ready",
      "ux.ritual.tarot.shuffle.h": "Shuffling", "ux.ritual.tarot.shuffle.p": "All 78 cards are being shuffled for you", "ux.ritual.tarot.shuffle.b": "Choose my cards",
      "ux.ritual.siamsee.intent.h": "Make your wish", "ux.ritual.siamsee.intent.p": "Picture clearly what you want to know", "ux.ritual.siamsee.intent.b": "I'm ready",
      "ux.ritual.siamsee.shuffle.h": "Shake the cup", "ux.ritual.siamsee.shuffle.p": "A gentle shake lets the sticks settle", "ux.ritual.siamsee.shuffle.b": "Next",
      "ux.ritual.siamsee.pick.h": "One stick has come out", "ux.ritual.siamsee.pick.p": "The stick that fell is your answer this time", "ux.ritual.siamsee.pick.b": "Take the stick",
      "ux.ritual.siamsee.open.h": "Open the verse", "ux.ritual.siamsee.open.p": "Read it calmly, as guidance", "ux.ritual.siamsee.open.b": "Reveal",
      "ux.ritual.lek7.intent.h": "Think of your birth date", "ux.ritual.lek7.intent.p": "Your birth date is where the chart begins", "ux.ritual.lek7.intent.b": "I'm ready",
      "ux.ritual.lek7.shuffle.h": "Placing the numbers", "ux.ritual.lek7.shuffle.p": "Your birth numbers are filling the chart", "ux.ritual.lek7.shuffle.b": "Next",
      "ux.ritual.lek7.pick.h": "The nine bases are ready", "ux.ritual.lek7.pick.p": "Each base shows one side of life", "ux.ritual.lek7.pick.b": "Next",
      "ux.ritual.lek7.open.h": "Open the chart", "ux.ritual.lek7.open.p": "Read both the strengths and the points to watch", "ux.ritual.lek7.open.b": "Reveal",
      "ux.ritual.daily.intent.h": "Set an intention for today", "ux.ritual.daily.intent.p": "Think of how you would like today to go", "ux.ritual.daily.intent.b": "I'm ready",
      "ux.ritual.daily.shuffle.h": "Shuffling", "ux.ritual.daily.shuffle.p": "Today's card is settling into place", "ux.ritual.daily.shuffle.b": "Next",
      "ux.ritual.daily.pick.h": "Today's card", "ux.ritual.daily.pick.p": "The same card for everyone today", "ux.ritual.daily.pick.b": "Take the card",
      "ux.ritual.daily.open.h": "Turn the card", "ux.ritual.daily.open.p": "Today's energy is in this card", "ux.ritual.daily.open.b": "Reveal"
    },
    zh: {
      "ux.ritual.step.intent": "静心", "ux.ritual.step.shuffle": "洗牌/摇签", "ux.ritual.step.pick": "选择",
      "ux.ritual.step.open": "揭晓", "ux.ritual.step.share": "分享",
      "ux.ritual.skip": "跳过", "ux.ritual.skipAria": "跳过仪式，立即查看结果", "ux.ritual.dialog": "查看结果前的仪式",
      "ux.ritual.bar": "第 {n} 步，共 5 步：{label}", "ux.ritual.wait": "请稍候…",
      "ux.ritual.tarot.intent.h": "心中默念问题", "ux.ritual.tarot.intent.p": "放慢呼吸，想着你想知道的事", "ux.ritual.tarot.intent.b": "我准备好了",
      "ux.ritual.tarot.shuffle.h": "洗牌", "ux.ritual.tarot.shuffle.p": "78 张牌正在为你洗牌", "ux.ritual.tarot.shuffle.b": "去选牌",
      "ux.ritual.siamsee.intent.h": "诚心祈愿", "ux.ritual.siamsee.intent.p": "在心里清楚地想着想问的事", "ux.ritual.siamsee.intent.b": "我准备好了",
      "ux.ritual.siamsee.shuffle.h": "摇签筒", "ux.ritual.siamsee.shuffle.p": "轻轻摇动，让签条排好", "ux.ritual.siamsee.shuffle.b": "下一步",
      "ux.ritual.siamsee.pick.h": "一支签已经出来", "ux.ritual.siamsee.pick.p": "落下的这支签就是这次的答案", "ux.ritual.siamsee.pick.b": "接签",
      "ux.ritual.siamsee.open.h": "打开签文", "ux.ritual.siamsee.open.p": "静心阅读，作为参考", "ux.ritual.siamsee.open.b": "查看",
      "ux.ritual.lek7.intent.h": "想着你的生日", "ux.ritual.lek7.intent.p": "你的生日是命盘的起点", "ux.ritual.lek7.intent.b": "我准备好了",
      "ux.ritual.lek7.shuffle.h": "排列数字", "ux.ritual.lek7.shuffle.p": "生日数字正在填入命盘", "ux.ritual.lek7.shuffle.b": "下一步",
      "ux.ritual.lek7.pick.h": "九宫已就绪", "ux.ritual.lek7.pick.p": "每一宫代表生活的一个方面", "ux.ritual.lek7.pick.b": "下一步",
      "ux.ritual.lek7.open.h": "打开命盘", "ux.ritual.lek7.open.p": "同时看助力与需要留意之处", "ux.ritual.lek7.open.b": "查看",
      "ux.ritual.daily.intent.h": "为今天定个心意", "ux.ritual.daily.intent.p": "想想你希望今天怎样度过", "ux.ritual.daily.intent.b": "我准备好了",
      "ux.ritual.daily.shuffle.h": "洗牌", "ux.ritual.daily.shuffle.p": "今日之牌正在就位", "ux.ritual.daily.shuffle.b": "下一步",
      "ux.ritual.daily.pick.h": "今日之牌", "ux.ritual.daily.pick.p": "今天每个人都是同一张牌", "ux.ritual.daily.pick.b": "接牌",
      "ux.ritual.daily.open.h": "翻开牌面", "ux.ritual.daily.open.p": "今天的能量就在这张牌里", "ux.ritual.daily.open.b": "查看"
    }
  };

  /* ---------- kinds: which steps the veil plays, minimum time per step (ms), time of the page's own animation ----------
     overlay = indexes into STEPS played in the veil; the steps after it are the page's own (tarot: the real card pick and
     flip) and are only shown on the docked bar. dwell[i] = time before the step's button is active (its art plays);
     pageMs = the page's own animation that belongs to the ritual and runs outside the veil (tarot: deal 1350 ms + flip
     >= 320 ms + 400 ms). Total = sum(dwell) + pageMs, kept within 8–15 s (unit test). */
  var KINDS = {
    tarot: { overlay: [0, 1], dwell: [3000, 3500], pageMs: 2070, art: ["glow", "cards"] },
    siamsee: { overlay: [0, 1, 2, 3], dwell: [2500, 3000, 2500, 1500], pageMs: 0, art: ["glow", "cup", "stick", "open"] },
    lek7: { overlay: [0, 1, 2, 3], dwell: [2500, 2500, 2500, 1500], pageMs: 0, art: ["glow", "tiles", "grid", "open"] },
    daily: { overlay: [0, 1, 2, 3], dwell: [2500, 2500, 2500, 1500], pageMs: 0, art: ["glow", "cards", "card", "open"] }
  };
  var READY_MAX_MS = 6000;

  function normLang(l) { l = String(l || "th"); return l.indexOf("zh") === 0 ? "zh" : l.indexOf("en") === 0 ? "en" : "th"; }
  /** text of key in lang (fallback Thai), {vars} filled */
  function text(lang, key, vars) {
    var d = TEXT[normLang(lang)], s = d[key] != null ? d[key] : TEXT.th[key];
    if (s == null) return key;
    return vars ? s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? String(vars[k]) : m; }) : s;
  }
  /** total ritual time of a kind in ms (veil steps + the page's own part) */
  function totalMs(kind) { var k = KINDS[kind]; return k.dwell.reduce(function (a, b) { return a + b; }, 0) + k.pageMs; }
  /**
   * The plan a veil plays: [{step, roman, label, h, p, b, dwell, art, anim}] — pure, no DOM.
   * @param {string} kind @param {{lang?: string, reduced?: boolean}} [o]
   */
  function plan(kind, o) {
    o = o || {};
    var k = KINDS[kind];
    if (!k) throw new Error("unknown ritual kind: " + kind);
    return k.overlay.map(function (si, i) {
      var s = STEPS[si], base = "ux.ritual." + kind + "." + s + ".";
      return { step: si, roman: ROMAN[si], label: text(o.lang, "ux.ritual.step." + s), h: text(o.lang, base + "h"), p: text(o.lang, base + "p"),
        b: text(o.lang, base + "b"), dwell: k.dwell[i], art: k.art[i], anim: !o.reduced };
    });
  }

  var api = { STEPS: STEPS, ROMAN: ROMAN, TEXT: TEXT, KINDS: KINDS, READY_MAX_MS: READY_MAX_MS, text: text, totalMs: totalMs, plan: plan };
  if (typeof module === "object" && module.exports) { module.exports = api; return; }

  /* ======================= browser ======================= */
  var doc = root.document;
  if (!doc || !root.LQUX || typeof root.LQUX.on !== "function" || !root.LQUX.on()) return; // switch off: nothing at all
  if (root.LQRitual) return;

  var reduced = !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var lang = function () { return normLang(root.LQI18N && root.LQI18N.lang); };
  var T = function (key, vars) { return text(lang(), key, vars); };
  var $ = function (s) { return typeof s === "string" ? doc.querySelector(s) : s || null; };
  var vis = function (e) { return !!(e && e.isConnected && !e.closest("[hidden]") && e.getClientRects().length); };
  var crisis = function () { return doc.documentElement.getAttribute("data-lq-crisis") === "1"; };

  var CSS = ".lqr{width:min(420px,calc(100vw - 24px));max-height:calc(100dvh - 24px);margin:auto;padding:16px 18px 18px;border:0;border-radius:20px;" +
    "background:linear-gradient(180deg,#141a3d,#0e1430);color:#eef0ff;box-shadow:0 18px 50px #0008;font:inherit;text-align:center;overflow:auto}" +
    ".lqr::backdrop{background:#0e1430e6}" +
    ".lqr-top{display:flex;align-items:center;gap:8px;margin-bottom:10px}" +
    ".lqr-bar{display:flex;flex:1;gap:4px;margin:0;padding:0;list-style:none;font-size:.72rem;line-height:1.2}" +
    ".lqr-bar li{flex:1;min-width:0;padding:5px 2px;border-radius:99px;background:#ffffff14;color:#aab2d8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".lqr-bar li b{display:block;font-size:.66rem;font-weight:600;opacity:.8}" +
    ".lqr-bar li.done{background:#ffffff26;color:#e2e6ff}.lqr-bar li[aria-current]{background:#d9a441;color:#1b1406;font-weight:700}" +
    ".lqr-skip{flex:none;min-height:44px;min-width:44px;padding:0 8px;border:0;background:none;color:#c9d0ea;font:inherit;font-size:.8rem;text-decoration:underline;cursor:pointer}" +
    ".lqr h2{margin:6px 0 2px;font-size:1.25rem;line-height:1.3;color:#fff}.lqr p{margin:0 0 6px;font-size:.92rem;line-height:1.45;color:#c9d0ea}" +
    ".lqr-art{position:relative;height:190px;margin:8px auto 12px;display:grid;place-items:center}" +
    ".lqr-go{position:relative;display:block;width:100%;min-height:52px;border:0;border-radius:14px;background:#674ff2;color:#fff;font:inherit;font-size:1.05rem;font-weight:700;cursor:pointer;overflow:hidden}" +
    ".lqr-go[aria-disabled=true]{background:#3b3570;color:#d6d2ff;cursor:default}" +
    ".lqr-go i{position:absolute;left:0;bottom:0;height:4px;width:0;background:#d9a441}.lqr-go span{position:relative}" +
    ".lqr-go:focus-visible,.lqr-skip:focus-visible{outline:3px solid #22d3ee;outline-offset:3px}" +
    // art pieces (own drawings: soft glow, card backs, cup, stick, number tiles, 3x3 grid, opening light)
    ".lqr-glow{width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,#ffe7a8 0,#d9a441 35%,#674ff200 70%);animation:lqrBreathe 3s ease-in-out infinite}" +
    ".lqr-cards{position:relative;width:100px;height:150px}.lqr-cards i,.lqr-card{position:absolute;inset:0;border-radius:10px;border:2px solid #d9a441;" +
    "background:repeating-linear-gradient(45deg,#2a2370 0 8px,#342c86 8px 16px)}" +
    ".lqr-cards i:nth-child(1){animation:lqrShufA 1.1s ease-in-out infinite}.lqr-cards i:nth-child(2){animation:lqrShufB 1.1s ease-in-out infinite}" +
    ".lqr-cards i:nth-child(3){animation:lqrShufA 1.1s .55s ease-in-out infinite reverse}" +
    ".lqr-card{position:relative;display:block;width:100px;height:150px;animation:lqrRise 1.4s ease-out both;box-shadow:0 0 28px #d9a44188}" +
    ".lqr-cup{width:90px;height:120px;border-radius:8px 8px 14px 14px;background:linear-gradient(90deg,#7a1d1d,#c0392b,#7a1d1d);position:relative;animation:lqrShake .5s ease-in-out infinite;transform-origin:50% 100%}" +
    ".lqr-cup::before{content:\"\";position:absolute;left:14px;right:14px;top:-46px;height:50px;background:repeating-linear-gradient(90deg,#e8c983 0 6px,#0000 6px 12px)}" +
    ".lqr-stick{width:16px;height:150px;border-radius:6px;background:linear-gradient(90deg,#d9b56b,#f3dca0);animation:lqrRise 1.4s ease-out both;box-shadow:0 0 24px #f3dca088}" +
    ".lqr-tiles{display:grid;grid-template-columns:repeat(4,40px);gap:6px}.lqr-tiles i,.lqr-grid i{display:grid;place-items:center;height:40px;border-radius:8px;background:#ffffff1f;color:#ffe7a8;font-style:normal;font-weight:700}" +
    ".lqr-tiles i{animation:lqrFlip 1.2s ease-in-out infinite}.lqr-tiles i:nth-child(2n){animation-delay:.3s}.lqr-tiles i:nth-child(3n){animation-delay:.6s}" +
    ".lqr-grid{display:grid;grid-template-columns:repeat(3,48px);gap:6px}.lqr-grid i{height:48px;animation:lqrRise .8s ease-out both}" +
    ".lqr-grid i:nth-child(5){background:#d9a441;color:#1b1406}" +
    ".lqr-open{width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,#fff 0,#ffe7a8 25%,#674ff200 70%);animation:lqrOpen 1.5s ease-out both}" +
    "@keyframes lqrBreathe{50%{transform:scale(1.18);opacity:.75}}@keyframes lqrShufA{50%{transform:translateX(-46px) rotate(-8deg)}}" +
    "@keyframes lqrShufB{50%{transform:translateX(46px) rotate(8deg)}}@keyframes lqrShake{25%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}}" +
    "@keyframes lqrRise{from{transform:translateY(30px);opacity:0}}@keyframes lqrFlip{50%{transform:rotateY(180deg)}}" +
    "@keyframes lqrOpen{from{transform:scale(.3);opacity:0}}@keyframes lqrFill{to{width:100%}}" +
    ".lqr-still *,.lqr-still *::before{animation:none!important;transition:none!important}" +
    "@media (prefers-reduced-motion:reduce){.lqr *,.lqr *::before{animation:none!important;transition:none!important}}" +
    // docked bar (after the veil): the same five steps, small, above the result
    ".lqr-dock{display:flex;gap:4px;max-width:520px;margin:0 auto 12px;padding:0;list-style:none;font-size:.72rem;line-height:1.2;text-align:center}" +
    ".lqr-dock li{flex:1;min-width:0;padding:5px 2px;border-radius:99px;background:var(--alt,#eef0f8);color:var(--muted,#5a6280);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".lqr-dock li b{display:block;font-size:.66rem;font-weight:600;opacity:.8}.lqr-dock li.done{background:#e6e1ff;color:#3b2fa0}" +
    ".lqr-dock li[aria-current]{background:#d9a441;color:#1b1406;font-weight:700}" +
    "html.lqr-docked .tr-steps{display:none}";

  function ensureCss() {
    if (doc.getElementById("lqrCss")) return;
    var s = doc.createElement("style"); s.id = "lqrCss"; s.textContent = CSS; doc.head.appendChild(s);
  }
  function el(tag, cls, txt) { var e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  /** the five-step list (bar in the veil, dock on the page); cur = index lit */
  function barItems(ol, cur) {
    ol.textContent = "";
    STEPS.forEach(function (s, i) {
      var li = el("li", i < cur ? "done" : ""), b = el("b", "", ROMAN[i]);
      li.appendChild(b); li.appendChild(doc.createTextNode(T("ux.ritual.step." + s)));
      if (i === cur) { li.setAttribute("aria-current", "step"); }
      ol.appendChild(li);
    });
    ol.setAttribute("aria-label", T("ux.ritual.bar", { n: cur + 1, label: T("ux.ritual.step." + STEPS[cur]) }));
  }
  function art(kind) {
    var a = el("div", "lqr-" + kind);
    if (kind === "cards") { for (var i = 0; i < 3; i++) a.appendChild(el("i")); }
    else if (kind === "tiles") { [1, 2, 3, 4, 5, 6, 7, 1].forEach(function (n) { a.appendChild(el("i", "", String(n))); }); }
    else if (kind === "grid") { for (var j = 0; j < 9; j++) a.appendChild(el("i")); }
    a.setAttribute("aria-hidden", "true");
    return a;
  }

  /* ---------- docked bar ---------- */
  var docks = [];
  /** places (or moves) a small step bar just before `where`, step `cur` lit; returns it. ol = the bar to reuse */
  function dock(where, cur, ol) {
    var at = $(where); if (!at || !at.parentNode) return ol || null;
    ensureCss();
    if (!ol) { ol = el("ol", "lqr-dock"); ol.setAttribute("role", "list"); docks.push(ol); }
    if (ol.nextElementSibling !== at) at.parentNode.insertBefore(ol, at);
    if (ol.dataset.cur !== String(cur)) { barItems(ol, cur); ol.dataset.cur = String(cur); } // no rewrite = no mutation loop
    doc.documentElement.classList.add("lqr-docked");
    return ol;
  }
  function undock(ol) {
    if (ol && ol.parentNode) ol.parentNode.removeChild(ol);
    docks = docks.filter(function (d) { return d !== ol && d.isConnected; });
    if (!docks.length) doc.documentElement.classList.remove("lqr-docked");
  }

  /* ---------- the veil ---------- */
  var active = null;
  /**
   * Plays the ritual of `kind` over the page (the page's result is already computed underneath).
   * @param {string} kind @param {{ready?: function(): boolean, focus?: *, dock?: *}} [o]
   * @returns {Promise<string>} "done" | "skip" | "off"
   */
  function veil(kind, o) {
    o = o || {};
    if (!root.LQUX.on() || !KINDS[kind] || active || crisis() || typeof (doc.createElement("dialog").showModal) !== "function") return Promise.resolve("off");
    ensureCss();
    var steps = plan(kind, { lang: lang(), reduced: reduced }), i = 0, timer = 0, closed = false;
    var dlg = el("dialog", "lqr" + (reduced ? " lqr-still" : "")), top = el("div", "lqr-top"), ol = el("ol", "lqr-bar");
    var skip = el("button", "lqr-skip", T("ux.ritual.skip")), h = el("h2"), p = el("p"), stage = el("div", "lqr-art"), go = el("button", "lqr-go");
    var fill = el("i"), gol = el("span");
    skip.type = "button"; go.type = "button"; skip.setAttribute("aria-label", T("ux.ritual.skipAria"));
    ol.setAttribute("role", "list"); h.id = "lqrH" + Date.now().toString(36); dlg.setAttribute("aria-labelledby", h.id);
    dlg.setAttribute("aria-describedby", h.id + "p"); p.id = h.id + "p"; p.setAttribute("aria-live", "polite");
    go.appendChild(fill); go.appendChild(gol);
    top.appendChild(ol); top.appendChild(skip);
    [top, h, p, stage, go].forEach(function (x) { dlg.appendChild(x); });
    doc.body.appendChild(dlg);
    active = dlg;

    return new Promise(function (resolve) {
      function show() {
        var s = steps[i];
        barItems(ol, s.step); h.textContent = s.h; p.textContent = s.p; gol.textContent = s.b;
        stage.textContent = ""; stage.appendChild(art(s.art));
        go.setAttribute("aria-disabled", "true"); go.dataset.ready = "0";
        fill.style.animation = reduced ? "none" : "lqrFill " + s.dwell + "ms linear forwards";
        clearTimeout(timer);
        timer = setTimeout(function () { go.removeAttribute("aria-disabled"); go.dataset.ready = "1"; fill.style.width = "100%"; }, s.dwell);
      }
      function finish(how) {
        if (closed) return; closed = true; clearTimeout(timer);
        try { dlg.close(); } catch (e) { /* already closed */ }
        if (dlg.parentNode) dlg.parentNode.removeChild(dlg);
        active = null;
        var f = $(o.focus);
        if (f && vis(f)) { try { f.focus({ preventScroll: false }); } catch (e) { /* not focusable */ } }
        resolve(how);
      }
      function whenReady(cb) {
        var t0 = Date.now();
        (function poll() {
          if (closed) return;
          if (!o.ready || o.ready() || Date.now() - t0 > READY_MAX_MS) return cb();
          gol.textContent = T("ux.ritual.wait");
          setTimeout(poll, 100);
        })();
      }
      go.addEventListener("click", function () {
        if (go.dataset.ready !== "1" || closed) return;
        if (i < steps.length - 1) { i++; show(); go.focus(); return; }
        go.setAttribute("aria-disabled", "true"); go.dataset.ready = "0";
        whenReady(function () { finish("done"); });
      });
      skip.addEventListener("click", function () { finish("skip"); });
      dlg.addEventListener("cancel", function (e) { e.preventDefault(); finish("skip"); }); // Esc = skip (the veil's own event)
      show();
      dlg.showModal();
      go.focus();
    });
  }

  /* ---------- page adapters: the veil starts only AFTER the page's own handler ran (bubble phase on document) ---------- */
  /** keeps a docked bar in step with the page: stateOf() → step index 0..4, or -1 = remove; where = selector or function */
  function track(where, stateOf, scope) {
    var ol = null, raf = 0;
    function sync() {
      raf = 0;
      var s = stateOf();
      if (s < 0) { if (ol) { undock(ol); ol = null; } return; }
      ol = dock(typeof where === "function" ? where() : where, s, ol);
    }
    var mo = new MutationObserver(function () { if (!raf) raf = root.requestAnimationFrame(sync); });
    mo.observe(scope, { subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
    return { sync: sync };
  }

  function attachTarot() {
    var app = $("#trApp"); if (!app) return;
    var tarotOn = false, ssOn = false, dailyOn = false;
    // tarot: steps I–II in the veil, III เลือก = the page's real pick, IV เปิด = the real flip, V แชร์ = the result
    var tt = track(function () { return vis($("#trResult")) ? "#trResult" : "#trPick"; }, function () {
      if (!tarotOn) return -1;
      if (vis($("#trResult"))) return 4;
      if (!vis($("#trPick"))) { tarotOn = false; return -1; }
      return $("#trBoard .tcard.flip") ? 3 : 2;
    }, $("#panelTarot"));
    doc.addEventListener("submit", function (e) {
      if (e.target !== $("#trSetup") || !vis($("#trPick")) || crisis() || $("#trSupport:not([hidden])")) return;
      tarotOn = true;
      veil("tarot", { ready: function () { return !$("#trFan").hasAttribute("aria-busy"); }, focus: "#trPickTitle" }).then(tt.sync);
    });
    // เซียมซี: the page draws as today (its own 2.5 s shake runs under the veil); the veil lifts on the finished verse
    var ss = track("#ssResult", function () { return ssOn && vis($("#ssResult")) ? 4 : -1; }, $("#panelSiamsee"));
    doc.addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest("#ssDraw,#ssAgain");
      if (!b || crisis() || !$("#ssCup").classList.contains("shaking")) return;
      ssOn = true;
      veil("siamsee", { ready: function () { return vis($("#ssResult")); }, focus: "#ssTitle" }).then(ss.sync);
    });
    // daily card tab: the card is turned as today; the veil covers it until step IV
    var dc = $("#trDailyCard"), flippedBefore = null;
    var dt = track("#trDailyText", function () { return dailyOn && dc.classList.contains("flip") ? 4 : -1; }, $("#panelDaily"));
    // capture listener only READS the card's state before the page's handler turns it (it never stops or changes the event)
    doc.addEventListener("click", function (e) { if (e.target && e.target.closest && e.target.closest("#trDailyCard")) flippedBefore = dc.classList.contains("flip"); }, true);
    doc.addEventListener("click", function (e) {
      if (!(e.target && e.target.closest && e.target.closest("#trDailyCard"))) return;
      var was = flippedBefore; flippedBefore = null;
      if (was !== false || !dc.classList.contains("flip")) return;
      dailyOn = true;
      veil("daily", { focus: "#trDailyCard" }).then(dt.sync);
    });
  }

  function attachLek7() {
    var app = $('#lcApp[data-page="lek7"]'); if (!app) return;
    var on = false;
    var t = track("#lcResult", function () { return on && vis($("#lcResult")) ? 4 : -1; }, app);
    doc.addEventListener("submit", function (e) {
      if (e.target !== $("#lcForm") || !vis($("#lcResult")) || crisis()) return; // bad input = no result = no ritual
      on = true;
      veil("lek7", { ready: function () { return vis($("#lcResult")); }, focus: "#lcResTitle" }).then(t.sync);
    });
  }

  // S4's daily card (lensiq-ux-today.js, hub top) awaits LQUX.todayReveal(result, cardEl) before it turns its card face up; S4
  // has already worked out the card (TR.dailyCard), so the ritual only plays steps I–IV in front of it (step V = the opened card
  // with its own share). S4 sets todayReveal = null only when nobody set it, so the load order does not matter.
  if (typeof root.LQUX.todayReveal !== "function") root.LQUX.todayReveal = function () { return veil("daily", {}); };

  function start() {
    attachTarot(); attachLek7();
    root.addEventListener("lq-lang", function () { docks.forEach(function (d) { if (d.isConnected) barItems(d, +d.dataset.cur); }); });
  }
  root.LQRitual = { veil: veil, dock: dock, undock: undock, plan: plan, totalMs: totalMs, text: text, STEPS: STEPS, KINDS: KINDS };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})(typeof window !== "undefined" ? window : this);
