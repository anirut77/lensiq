/* ทำนายฝัน — LENSIQ
   ส่วนบน: ฟังก์ชันล้วน (หาสัญลักษณ์จากข้อความความฝัน, ประเภทฝัน 4 แบบตามตำราไทย, facts) — ทดสอบใน Node
   ส่วนล่าง: UI ในเบราว์เซอร์ (ทำงานเมื่อพบ #drApp)
   ความเป็นส่วนตัว: ข้อความความฝันประมวลผลในเครื่องเท่านั้น ไม่บันทึก ไม่ส่งออก (AI ได้รับเฉพาะรายการสัญลักษณ์ที่พบ)
   ไม่มีเลขเด็ด/เลขนำโชค — ตามความเชื่อ (โปรดใช้วิจารณญาณ) */
(function (root) {
  "use strict";
  var KB = root.DREAM_KB || (typeof require === "function" ? require("./dream-kb.js") : null);
  var FK = root.FortuneKit || (typeof require === "function" ? require("./fortune-kit.js") : null);
  var BY = {}; KB.SYMBOLS.forEach(function (s) { BY[s.id] = s; });
  // คำค้นทั้งหมด เรียงยาวก่อน เพื่อให้ "งูเห่า" ชนะ "งู" และ "เครื่องบิน" ชนะ "บินได้"
  var ALIASES = [];
  KB.SYMBOLS.forEach(function (s) { s.al.forEach(function (a) { ALIASES.push({ a: a.normalize("NFC"), id: s.id }); }); });
  ALIASES.sort(function (x, y) { return y.a.length - x.a.length; });

  function normalize(t) { return String(t || "").normalize("NFC").replace(/\s+/g, "").toLowerCase(); }
  /** หาสัญลักษณ์ในข้อความ → [{id, alias, at}] ตามลำดับที่ปรากฏ ไม่ซ้ำ สูงสุด max (ค่าเริ่ม 8) */
  function detect(text, max) {
    var s = normalize(text).slice(0, 600), used = new Array(s.length), found = {}, out = [];
    ALIASES.forEach(function (x) {
      var from = 0, i;
      while ((i = s.indexOf(x.a, from)) >= 0) {
        var free = true;
        for (var k = i; k < i + x.a.length; k++) if (used[k]) { free = false; break; }
        if (free) {
          for (var k2 = i; k2 < i + x.a.length; k2++) used[k2] = true;
          if (!found[x.id]) { found[x.id] = 1; out.push({ id: x.id, alias: x.a, at: i }); }
        }
        from = i + x.a.length;
      }
    });
    out.sort(function (a, b) { return a.at - b.at; });
    return out.slice(0, max || 8);
  }
  var SACRED = ["monk", "buddha", "temple", "naga", "merit", "ancestor", "candle"];
  /** ประเภทฝัน 4 แบบตามตำราไทย (ฉบับตีความตามความเชื่อ) */
  function dreamType(ids, mood, time) {
    if (ids.some(function (id) { return SACRED.indexOf(id) >= 0; })) return "thep";
    if (time === "dawn" && ["happy", "excited", "calm"].indexOf(mood) >= 0) return "bupphanimit";
    if (time === "early" && !mood) return "that";
    if (["anxious", "confused", "sad"].indexOf(mood) >= 0 || time === "late" || time === "nap") return "jit";
    if (time === "early") return "that";
    return time === "dawn" ? "bupphanimit" : "jit";
  }
  /** ธีมเด่น (ธีมที่ปรากฏ ≥ 2 สัญลักษณ์) */
  function dominantTheme(ids) {
    var c = {}; ids.forEach(function (id) { var t = BY[id] && BY[id].theme; if (t) c[t] = (c[t] || 0) + 1; });
    var top = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; })[0];
    return top && c[top] >= 2 ? top : null;
  }
  /** ความหมายของช่วงเวลาที่เข้ากับประเภทฝัน (ty = KB.TYPES[...]) */
  function timeMeaning(ty, time) {
    var TI = KB.TIMES[time]; if (!TI) return "";
    return ty && ty.omen === false && TI.r ? TI.r : TI.o;
  }
  /* ฝันที่ตำราไม่ถือเป็นลาง (จิตนิวรณ์/ธาตุกำเริบ) ต้องไม่มีถ้อยคำทำนายล่วงหน้า:
     ความหมายที่มีคำว่า ลาง/สัญญาณ/นิมิต/จะมี…เข้ามา ถูกแทนด้วยความหมายแบบ "ภาพสะท้อนใจ" ของธีมเดียวกัน */
  var OMEN_WORDS = /ลาง|สัญญาณ|นิมิต|บอกเหตุ|เห็นผล|โชคลาภ|โชคดี|ไหลมา|เข้ามา|เนื้อคู่|จะได้|จะมี|จะงอกเงย|กำลังจะ|อาจมี|มีโอกาส|มีแนวโน้ม|บารมี|ข่าวดี|อุปถัมภ์|คุ้มครอง/;
  function thaiList(a) { return a.length <= 1 ? (a[0] || "") : a.slice(0, -1).join(" ") + " และ" + a[a.length - 1]; }
  /** ประโยคกลางของธีม → กรอบระดับธีม: "ภาพฝันในธีมอิสระและความหวัง มักอ่านว่า…" */
  function themeLine(T, t) { return "ภาพฝันในธีม" + T.th + " มักอ่านว่า" + String(t).replace(/^ตามความเชื่อ\s*/, ""); }
  function buildFacts(ids, mood, time, topic, opts) {
    opts = opts || {};
    var r = opts.rng || FK.rngFor(["dream", ids, mood, time, topic]), pk = FK.pickR, items = [], M = KB.MOODS[mood], boost = M ? M.w : 0;
    var valid = ids.filter(function (id) { return BY[id]; }).slice(0, 8);
    var tyKey = dreamType(valid, mood, time), ty = KB.TYPES[tyKey], TI = KB.TIMES[time], omen = ty.omen !== false;
    var clean = function (arr) { return arr.filter(function (t) { return t && (omen || !OMEN_WORDS.test(t)); }); };
    valid.forEach(function (id, i) {
      var s = BY[id], T = KB.THEMES[s.theme], x = s.x, R = T.r || {};
      var m;
      if (omen) {
        // รอบ 11: สัญลักษณ์ที่ยังไม่มีความหมายเฉพาะ ใช้ประโยคของธีมโดยบอกชัดว่าเป็นความหมายระดับธีม (ไม่ใช่ของสัญลักษณ์นี้โดยตรง)
        var th = function (arr) { return arr.map(function (t) { return themeLine(T, t); }); };
        m = {
          overview: [s.o, pk(r, T.o)],
          love: x.l ? [x.l, themeLine(T, pk(r, T.l))] : th(T.l),
          work: x.w ? [x.w, themeLine(T, pk(r, T.w))] : th(T.w),
          money: x.m ? [x.m, themeLine(T, pk(r, T.m))] : th(T.m),
          advice: x.a ? [x.a].concat(T.a) : T.a.slice()
        };
      } else {
        // ความหมายดั้งเดิมยังบอกได้ว่า "ตำราโยงภาพนี้กับเรื่องอะไร" แต่ไม่อ้างว่าเป็นลางของฝันครั้งนี้
        var ov = OMEN_WORDS.test(s.o) ? "ฝันเห็น" + s.th + " ตำราดั้งเดิมโยงเข้ากับเรื่อง" + T.th + " ในฝันแบบนี้จึงอ่านได้ว่าใจกำลังให้ความสำคัญกับเรื่อง" + T.th : s.o;
        m = {
          overview: clean([ov, pk(r, R.o || T.o)]),
          love: clean([x.l, R.l]), work: clean([x.w, R.w]), money: clean([x.m, R.m]),
          advice: clean([x.a].concat(T.a))
        };
        Object.keys(m).forEach(function (k) { if (!m[k].length) delete m[k]; });
      }
      items.push({ id: "sym." + id, group: "สัญลักษณ์ในฝัน", label: "ฝันเห็น" + s.th, short: s.th + "ในฝัน", evidence: "หมวด" + KB.CATS[s.cat] + " · ธีม" + T.th,
        strength: Math.min(1, (i === 0 ? 0.92 : 0.84 - i * 0.04) + boost), tags: Object.keys(m), meanings: m,
        focus: ["overview", "advice"].concat((KB.THEME_FOCUS && KB.THEME_FOCUS[s.theme]) || []), theme: s.theme });
    });
    var dom = dominantTheme(valid);
    if (dom) {
      var D = KB.THEMES[dom], dm = { overview: omen ? D.o.slice() : (D.r ? D.r.o.slice() : clean(D.o)), advice: clean(D.a.slice()) };
      items.push({ id: "theme." + dom, group: "ธีมเด่นของฝัน", label: "ธีม" + D.th, short: "ธีม" + D.th, strength: 0.8, tags: ["overview", "advice"], meanings: dm, focus: ["overview", "advice"].concat((KB.THEME_FOCUS && KB.THEME_FOCUS[dom]) || []), theme: dom });
    }
    // ความรู้สึกในฝันเป็นส่วนหนึ่งของการอ่านฝัน (ไม่ใช่ "บุคลิก") — วางในภาพรวม ใช้ประโยคตามคลังโดยตรง
    if (M) items.push({ id: "mood." + mood, zk: "mood." + mood, group: "ความรู้สึกในฝัน", label: "ความรู้สึก" + M.th, short: "ความรู้สึกในฝัน", strength: 0.62, tags: ["overview"], meanings: { overview: [M.o] }, plain: true });
    // ประเภทฝันกำหนดวิธีอ่านทั้งหมด จึงขึ้นก่อนในภาพรวม (ความหมายของช่วงเวลาต้องเข้ากับประเภทฝัน)
    // ภาพรวมอธิบายประเภทฝัน; หัวข้อจังหวะเวลาพูดเฉพาะช่วงเวลาที่ฝัน (ไม่ทวนคำอธิบายประเภทซ้ำ)
    var tm = { overview: ["ตามตำราไทย ฝันครั้งนี้เข้าลักษณะ" + ty.th + " " + (ty.d || "")], timing: TI ? [timeMeaning(ty, time)] : [] };
    if (!TI) delete tm.timing;
    // gists: the same type line in summary length (the KB definition d with the type name, whole; longest first), so the
    // summary's overview bullet keeps "not an omen" when the full overview line is over the summary's 140 characters
    var gists = ty.d ? ["ฝันแบบ" + ty.th + " " + ty.d, ty.th + " " + ty.d] : [];
    items.push({ id: "type", zk: ["type." + tyKey].concat(TI ? ["time." + time] : []), group: "ประเภทฝัน", label: "ฝันแบบ" + ty.th, short: "ฝันแบบ" + ty.th,
      strength: 0.95, tags: Object.keys(tm), meanings: tm, plain: true, omen: omen, gists: gists, timingFull: [ty.o].concat(TI ? [timeMeaning(ty, time)] : []) });
    var names = valid.slice(0, 3).map(function (id) { return BY[id].th; });
    return { domain: "dream", topic: topic || "overall", subject: {}, headline: names.length ? "ฝันเห็น" + thaiList(names) : "", items: items,
      register: omen ? "omen" : "reflect" };
  }
  /** ค้นสัญลักษณ์ตามชื่อ/คำค้น (สำหรับช่องค้นหา) */
  function search(q, cat) {
    var n = normalize(q);
    return KB.SYMBOLS.filter(function (s) { return (!cat || s.cat === cat) && (!n || s.al.some(function (a) { return a.indexOf(n) >= 0 || n.indexOf(a) >= 0; }) || s.th.indexOf(n) >= 0); });
  }
  var DR = { normalize: normalize, detect: detect, dreamType: dreamType, timeMeaning: timeMeaning, dominantTheme: dominantTheme, buildFacts: buildFacts, themeLine: themeLine, search: search, BY: BY };
  if (typeof module !== "undefined" && module.exports) module.exports = DR;
  root.Dream = DR;
})(typeof window !== "undefined" ? window : globalThis);

/* ================================ UI ================================ */
if (typeof window !== "undefined" && typeof document !== "undefined" && document.getElementById("drApp")) (function () {
  "use strict";
  var DR = window.Dream, KB = window.DREAM_KB, FK = window.FortuneKit, $ = FK.$, esc = FK.esc;
  var st = { detected: [], manual: [], removed: {}, cat: "", ids: [] };
  var POPULAR = ["snake", "teeth", "elephant", "flood", "fly", "wedding", "chased", "fall", "gold", "monk", "fish", "ex"];
  /* i18n: ภาษาไทยอยู่ในโค้ด ภาษาจีนอยู่ใน i18n/zh-fortune-dream.js (ข้อความ UI + คำค้นภาษาจีน) และ i18n/zh-kb-dream.js (ชื่อ/ความหมายสัญลักษณ์) */
  var T = function (k, th, v) { return window.LQI18N ? window.LQI18N.tf(k, th, v) : th.replace(/\{(\w+)\}/g, function (m, x) { return v && v[x] != null ? v[x] : m; }); };
  var isZh = function () { return !!(window.LQI18N && window.LQI18N.lang === "zh"); };
  var isEn = function () { return !!(window.LQI18N && window.LQI18N.lang === "en"); };
  // อังกฤษ: ความหมาย (o/t/a) จาก i18n/en-kb-dream.js; ชื่อ (n) ยังผ่านตัวแปลชื่อของ en-rt-fortune.js เหมือนเดิม
  var zk = function (key, field, th) {
    var en = isEn() && field !== "n";
    if (!isZh() && !en) return th;
    var D = en ? window.FORTUNE_EN && window.FORTUNE_EN.dream : window.FORTUNE_ZH && window.FORTUNE_ZH.dream, it = D && D.items[key], v = it && it[field];
    if (v == null) return th;
    v = Array.isArray(v) ? v[0] : v;
    return en ? String(v).charAt(0).toUpperCase() + String(v).slice(1) : v;
  };
  var symName = function (id) { return zk("sym." + id, "n", DR.BY[id].th); };
  var themeName = function (t) { return T("dream.theme." + t, KB.THEMES[t].th); };
  var catName = function (c) { return T("dream.cat." + c, KB.CATS[c]); };
  var typeName = function (k) { return zk("type." + k, "n", KB.TYPES[k].th); };
  /* คำค้นภาษาจีน (ชื่อจากคลัง zh-kb + คำพ้องใน DREAM_ZH_AL) เรียงยาวก่อน */
  var zhAliases = null;
  function zhAl() {
    if (zhAliases) return zhAliases;
    var AL = window.DREAM_ZH_AL || {}, out = [];
    KB.SYMBOLS.forEach(function (s) {
      var seen = {};
      [zk("sym." + s.id, "n", "")].concat(String(AL[s.id] || "").split("|")).forEach(function (a) { if (a && !/[฀-๿]/.test(a) && !seen[a]) { seen[a] = 1; out.push({ a: a, id: s.id }); } });
    });
    out.sort(function (x, y) { return y.a.length - x.a.length; });
    if (out.length && isZh()) zhAliases = out;
    return out;
  }
  /** หาสัญลักษณ์จากข้อความภาษาจีน (คู่กับ DR.detect ที่อ่านภาษาไทย) */
  function detectZh(text) {
    var s = String(text || "").replace(/\s+/g, "").toLowerCase().slice(0, 600);
    if (!/[一-鿿]/.test(s)) return [];
    var used = new Array(s.length), found = {}, out = [];
    zhAl().forEach(function (x) {
      var from = 0, i;
      while ((i = s.indexOf(x.a, from)) >= 0) {
        var free = true, k;
        for (k = i; k < i + x.a.length; k++) if (used[k]) { free = false; break; }
        if (free) { for (k = i; k < i + x.a.length; k++) used[k] = true; if (!found[x.id]) { found[x.id] = 1; out.push({ id: x.id, alias: x.a, at: i }); } }
        from = i + x.a.length;
      }
    });
    return out.sort(function (a, b) { return a.at - b.at; });
  }
  function detectAll(text) {
    var a = DR.detect(text), seen = {};
    a.forEach(function (d) { seen[d.id] = 1; });
    detectZh(text).forEach(function (d) { if (!seen[d.id]) { seen[d.id] = 1; a.push(d); } });
    return a.slice(0, 8);
  }
  function searchList(q, cat) {
    var base = DR.search(q, cat), n = String(q || "").replace(/\s+/g, "").toLowerCase();
    if (!n || !/[一-鿿]/.test(n)) return base;
    var hit = {};
    zhAl().forEach(function (x) { if (x.a.indexOf(n) >= 0 || n.indexOf(x.a) >= 0) hit[x.id] = 1; });
    return KB.SYMBOLS.filter(function (s) { return (!cat || s.cat === cat) && (hit[s.id] || base.indexOf(s) >= 0); });
  }

  function renderStatic() {
    var mv = document.querySelector('input[name="drMood"]:checked'), tv = document.querySelector('input[name="drTime"]:checked');
    mv = mv && mv.value; tv = tv && tv.value;
    $("#drMoods").innerHTML = Object.keys(KB.MOODS).map(function (k) { return '<label class="fk-opt"><input type="radio" name="drMood" value="' + k + '"' + (k === mv ? " checked" : "") + "><b>" + esc(T("dream.mood." + k, KB.MOODS[k].th)) + "</b></label>"; }).join("");
    $("#drTimes").innerHTML = Object.keys(KB.TIMES).map(function (k) { var th = KB.TIMES[k].th; return '<label class="fk-opt"><input type="radio" name="drTime" value="' + k + '"' + (k === tv ? " checked" : "") + "><b>" + esc(T("dream.time." + k, th.split(" (")[0])) + "</b><small>" + esc(T("dream.timeRange." + k, (th.split(" (")[1] || "").replace(")", ""))) + "</small></label>"; }).join("");
    $("#drPopular").innerHTML = POPULAR.map(function (id) { var s = DR.BY[id]; return '<button type="button" class="dr-pop" data-id="' + id + '"><span aria-hidden="true">' + s.ic + "</span> " + esc(symName(id)) + "</button>"; }).join("");
    $("#drCats").innerHTML = '<button type="button" class="dr-cat" data-c="" aria-pressed="' + String(!st.cat) + '">' + esc(T("dream.catAll", "ทั้งหมด")) + "</button>" + Object.keys(KB.CATS).map(function (k) { return '<button type="button" class="dr-cat" data-c="' + k + '" aria-pressed="' + String(st.cat === k) + '">' + esc(catName(k)) + "</button>"; }).join("");
  }
  renderStatic();

  function selected() {
    var ids = st.detected.map(function (d) { return d.id; }).filter(function (id) { return !st.removed[id]; });
    st.manual.forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
    return ids.slice(0, 8);
  }
  function renderSel() {
    var ids = st.ids = selected();
    $("#drSel").innerHTML = ids.length ? ids.map(function (id) { var s = DR.BY[id], nm = symName(id); return '<li><span aria-hidden="true">' + s.ic + "</span> " + esc(nm) + ' <button type="button" class="dr-x" data-id="' + id + '" aria-label="' + esc(T("dream.remove", "เอา {n} ออก", { n: nm })) + '">×</button></li>'; }).join("") : '<li class="muted dr-empty">' + esc(T("dream.selEmpty", "ยังไม่มีสัญลักษณ์ — พิมพ์เล่าความฝัน หรือแตะเลือกด้านล่าง")) + "</li>";
    $("#drGo").disabled = !ids.length;
    document.querySelectorAll(".dr-sym,.dr-pop").forEach(function (b) { b.setAttribute("aria-pressed", String(ids.indexOf(b.dataset.id) >= 0)); });
  }
  function renderList() {
    var list = searchList($("#drSearch").value, st.cat);
    $("#drList").innerHTML = list.length ? list.map(function (s) { return '<button type="button" class="dr-sym" data-id="' + s.id + '" aria-pressed="false"><span aria-hidden="true">' + s.ic + "</span>" + esc(symName(s.id)) + "</button>"; }).join("") : '<p class="muted">' + esc(T("dream.notFound", "ไม่พบสัญลักษณ์ ลองคำอื่น")) + "</p>";
    renderSel();
  }
  var detT;
  $("#drText").addEventListener("input", function () {
    clearTimeout(detT);
    // ตาข่ายความปลอดภัยทำงานตั้งแต่ตอนพิมพ์ (ปุ่มทำนายปิดอยู่ถ้ายังไม่พบสัญลักษณ์ จึงรอกดปุ่มไม่ได้)
    detT = setTimeout(function () { st.detected = detectAll($("#drText").value); renderSel(); supportFor($("#drText").value, true); }, 200);
  });
  function toggle(id) {
    var ids = selected(), i = st.manual.indexOf(id);
    if (ids.indexOf(id) >= 0) { if (i >= 0) st.manual.splice(i, 1); st.removed[id] = true; }
    else { delete st.removed[id]; if (i < 0) st.manual.push(id); }
    renderSel();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".dr-sym,.dr-pop"); if (b) { toggle(b.dataset.id); return; }
    var x = e.target.closest(".dr-x"); if (x) { toggle(x.dataset.id); return; }
    var c = e.target.closest(".dr-cat"); if (c) { st.cat = c.dataset.c; document.querySelectorAll(".dr-cat").forEach(function (y) { y.setAttribute("aria-pressed", String(y === c)); }); renderList(); }
  });
  $("#drSearch").addEventListener("input", function () { if (supportFor(this.value, true)) return; renderList(); }); // crisis net first (hotfix 2026-11-16)
  renderList();

  var stats = FK.statsPanel({
    box: "drStats", toggle: "drStatsOn", clear: "drStatsClear", key: "dm-stats", prefKey: "dm-prefs",
    render: function (s) { return '<p class="fk-small">' + esc(T("dream.statSym", "ฝันยอดนิยม")) + "</p>" + FK.bars(s.sym, s.total, function (k) { return DR.BY[k] ? symName(k) : k; }, 6) + '<p class="fk-small">' + esc(T("dream.statMood", "ความรู้สึกในฝัน")) + "</p>" + FK.bars(s.mood, s.total, function (k) { return KB.MOODS[k] ? T("dream.mood." + k, KB.MOODS[k].th) : k; }, 3); }
  });

  $("#drForm").addEventListener("submit", function (e) {
    e.preventDefault();
    // ตาข่ายความปลอดภัย: ข้อความเรื่องทำร้ายตัวเอง/ถูกทำร้าย → การ์ดช่วยเหลือ (1323 และลิงก์ช่องทางให้คำปรึกษา) แทนคำทำนาย
    if (supportFor($("#drText").value)) return;
    st.detected = detectAll($("#drText").value);
    var ids = selected(); if (!ids.length) { $("#drMsg").textContent = T("dream.errNone", "เลือกหรือพิมพ์สิ่งที่เห็นในฝันอย่างน้อย 1 อย่าง"); return; }
    $("#drMsg").textContent = "";
    var moodEl = document.querySelector('input[name="drMood"]:checked'), timeEl = document.querySelector('input[name="drTime"]:checked');
    show(ids, moodEl ? moodEl.value : "", timeEl ? timeEl.value : "");
  });
  var FA = window.FortuneAI || null;
  var faReady = /** @type {any} */ (window).LQFortuneAIReady;
  // S2: fortune-ai.js may arrive after DOMContentLoaded (fortune-read.js gate); once it ran, the check runs again on what is typed
  if (!FA && faReady) faReady(function () { FA = window.FortuneAI || null; var t = /** @type {HTMLTextAreaElement|null} */ (document.getElementById("drText")); if (t && t.value) supportFor(t.value, true); });
  /** text มีสัญญาณวิกฤต → แสดงการ์ดช่วยเหลือ ซ่อนคำทำนาย และคืน true (ไม่เก็บข้อความ ไม่นับสถิติ)
      typing = เรียกระหว่างพิมพ์: แสดงการ์ดโดยไม่ย้ายโฟกัสออกจากช่องพิมพ์ */
  function supportFor(text, typing) {
    var box = document.getElementById("drSupport");
    var hit = !!(FA && FA.crisis && (FA.crisis.check(text) || FA.crisis.check(FA.crisis.fields()) || (FA.crisis.active && FA.crisis.active()))); // every field (hotfix 2026-11-16)
    if (hit) FA.crisis.setActive(); // crisis v3 (owner decision 2026-11-17): the flag is set and the reading goes on (gentle; closing line with 1323 at its end)
    else if (!FA) { // fortune-ai.js not there yet (or failed): the parser-run crisis net (fortune-crisis.js) checks the same fields (Fable, integ-fp2)
      var C = /** @type {any} */ (window).LQFortuneCrisis;
      if (C && C.check && (C.check(text) || (C.fields && C.check(C.fields(document))) || (C.active && C.active(document)))) { if (C.setActive) C.setActive(document); else document.documentElement.setAttribute("data-lq-crisis", "1"); }
    }
    st.support = false; if (box) { box.hidden = true; box.textContent = ""; } return false;
  }
  /** quiet = วาดใหม่ตอนเปลี่ยนภาษา (ไม่นับสถิติ ไม่ย้ายโฟกัส) */
  function show(ids, mood, time, quiet) {
    st.res = { ids: ids, mood: mood, time: time };
    if (!quiet && window.LQSnap) window.LQSnap(); // a new reading's own data for print / share; the language re-draw keeps it (relock18)
    var tk = DR.dreamType(ids, mood, time), ty = KB.TYPES[tk], dom = DR.dominantTheme(ids);
    $("#drResult").hidden = false;
    $("#drCards").innerHTML = ids.map(function (id) { var s = DR.BY[id]; return '<article class="dr-card"><span class="dr-ic" aria-hidden="true">' + s.ic + "</span><div><h3>" + esc(T("dream.cardH", "ฝันเห็น{n}", { n: symName(id) })) + '</h3><p class="dr-theme">' + esc(T("dream.cardTheme", "ธีม{t} · {c}", { t: themeName(s.theme), c: catName(s.cat) })) + "</p><p>" + esc(zk("sym." + id, "o", s.o)) + "</p></div></article>"; }).join("");
    var tmText = KB.TIMES[time] ? (isZh() || isEn() ? zk("time." + time, "t", DR.timeMeaning(ty, time)) : DR.timeMeaning(ty, time)) : "";
    $("#drType").innerHTML = "<b>" + esc(T("dream.typeLbl", "ประเภทฝัน: {t}", { t: typeName(tk) })) + "</b> — " + esc(zk("type." + tk, "o", ty.o)) + (dom ? "<br><b>" + esc(T("dream.domLbl", "ธีมเด่น:")) + "</b> " + esc(themeName(dom)) : "") + (tmText ? '<br><span class="fk-small">' + esc(tmText) + "</span>" : "");
    var tp = quiet ? ((FK.readings.drRd || {}).topic || "overall") : "overall";
    $("#drReadWrap").innerHTML = FK.readingBlock("drRd", T("dream.rdTitle", "คำทำนายฝัน"), true, tp);
    FK.bindReading("drRd", "dream", function (topic, r) { return DR.buildFacts(ids, mood, time, topic, { rng: r }); }, { withTopics: true, topic: tp });
    if (quiet) return;
    stats.add({ sym: ids, mood: mood, theme: dom || DR.BY[ids[0]].theme });
    $("#drResTitle").focus(); kiosk.touch();
  }
  function reset() {
    if (window.LQSnapReset) window.LQSnapReset(); // next person (relock18)
    st.detected = []; st.manual = []; st.removed = {}; st.res = null; st.support = false;
    var sb = document.getElementById("drSupport"); if (sb) { sb.hidden = true; sb.textContent = ""; }
    $("#drText").value = ""; $("#drForm").reset(); $("#drResult").hidden = true; $("#drCardImg").hidden = true; renderList();
  }
  $("#drAgain").addEventListener("click", function () { FK.dropTick(); reset(); $("#drForm").scrollIntoView({ block: "start" }); });
  // #drShare / #drPrint: the shared share and print of fortune-share.js (owner order 2026-11-16); the dream symbols are the card's art
  if (window.LQShareArt) window.LQShareArt("#drResult", function (c, x, y, w, h) {
        var R = st.res; if (!R) return;
        var syms = R.ids.map(function (id) { return DR.BY[id]; });
        c.textAlign = "center"; c.textBaseline = "middle";
        c.beginPath(); c.arc(x + w / 2, y + h / 2, h / 2 - 6, 0, Math.PI * 2); c.fillStyle = "rgba(255,255,255,.07)"; c.fill();
        // พระจันทร์เสี้ยวและเมฆ วาดเอง
        c.beginPath(); c.arc(x + w / 2 + 150, y + 70, 46, 0, Math.PI * 2); c.fillStyle = "#fde68a"; c.fill();
        c.beginPath(); c.arc(x + w / 2 + 170, y + 58, 42, 0, Math.PI * 2); c.fillStyle = "#1e2a5a"; c.fill();
        var em = syms.slice(0, 3).map(function (s) { return s.ic; }), n = em.length;
        c.font = (n > 1 ? 120 : 190) + "px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
        em.forEach(function (e, i) { c.fillText(e, x + w / 2 + (i - (n - 1) / 2) * 170, y + h / 2 + 10); });
  });

  var kiosk = FK.kiosk({ toggle: "drKiosk", exit: "drKioskExit", idle: "drIdle", busy: function () { return !$("#drResult").hidden || !!$("#drText").value || selected().length > 0; }, reset: reset });
  // citation list: back office / docs only (owner order 2026-11-12, tools/fortune-sources.mjs)
  // เปลี่ยนภาษา: วาดตัวเลือก ชิป รายการ สถิติ และผลลัพธ์ใหม่ (คำทำนายเรียบเรียงใหม่จาก facts เดิม)
  window.addEventListener("lq-lang", function (e) {
    if (e && e.detail && e.detail.init && !isZh()) return;
    zhAliases = null;
    if ($("#drText").value) st.detected = detectAll($("#drText").value);
    renderStatic(); renderList(); stats.render(); $("#drMsg").textContent = "";
    if (st.res && !$("#drResult").hidden) show(st.res.ids, st.res.mood, st.res.time, true);
    if (st.support) supportFor($("#drText").value);
  });
  window.__dr = { state: st, show: show, reset: reset, supportFor: supportFor };
})();
