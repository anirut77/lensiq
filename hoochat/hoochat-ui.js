/* hoochat/hoochat-ui.js — the screen of "คุยกับหมอฮู้" (owner entry 135, ux/CHAT-SPEC-TH.md sections 1, 2, 5). Loaded only when the module
 * is on (hoochat-config.js). Text through textContent only (no HTML from any answer). Phone width first, keyboard operable, no
 * animation. Answer layout (section 2): category label -> one-line title -> one bold key sentence -> 2-3 short paragraphs ->
 * "ลองทำ" -> a short closing line; under it "ข้อมูลที่ใช้: เกิด … (แก้ไข)" and 2-3 follow-up buttons. The cost of a question is shown
 * before sending (a count of questions only: no prices). The help panel uses the site's one help-line component. The speaker
 * label is "หมอฮู้ตอบ" (entry 136 honesty floor: no claim that every reply is live AI). */
(function (root) {
  "use strict";
  var d = root.document;
  var app = d && d.getElementById("hcApp");
  if (!app || !root.LQHooCore) return;
  var I = root.LQHooI18n, H = root.LQHelpline;
  var q = String(root.location && root.location.search || "");
  var lm = /[?&]lang=(th|en|zh)\b/.exec(q);
  var lang = lm ? lm[1] : (function () { try { var l = root.localStorage.getItem("lq-lang"); return I.LANGS.indexOf(l) >= 0 ? l : "th"; } catch (e) { return "th"; } })();
  var store = root.LQHooStore.create();
  var core = null, editing = false;

  var el = function (tag, cls, text) { var e = d.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var T = function (k, v) { return I.t(k, lang, v); };
  var todayIso = function () { return root.LQHooCore.localIso(Date.now()); };

  function newCore() { core = root.LQHooCore.create({ lang: lang, dev: root.LQHooDev === true, store: store }); }

  function header() {
    var h = el("header", "hc-head");
    var img = el("img", "hc-mascot"); img.src = "../art/brand/mor-hoo-64.png"; img.alt = ""; img.width = 48; img.height = 48;
    var box = el("div", "hc-head-t");
    box.appendChild(el("h1", null, T("title")));
    box.appendChild(el("p", "hc-sub", T("sub")));
    var langs = el("div", "hc-langs"); langs.setAttribute("role", "group"); langs.setAttribute("aria-label", T("lang"));
    ["th", "en", "zh"].forEach(function (l) {
      var b = el("button", "hc-lang", l === "th" ? "ไทย" : l === "en" ? "EN" : "中文"); b.type = "button";
      b.setAttribute("aria-pressed", String(l === lang));
      b.addEventListener("click", function () { lang = l; render(); });
      langs.appendChild(b);
    });
    h.appendChild(img); h.appendChild(box); h.appendChild(langs);
    return h;
  }

  function profileForm(p) {
    var f = el("section", "hc-card hc-profile"); f.setAttribute("aria-labelledby", "hcPh");
    var hh = el("h2", null, T("p.h")); hh.id = "hcPh"; f.appendChild(hh);
    f.appendChild(el("p", "hc-small", T("p.why")));
    var pad = function (n) { return String(n).padStart(2, "0"); };
    var lab = function (t, input) { var l = el("label", "hc-field"); l.appendChild(el("span", null, t)); l.appendChild(input); return l; };
    var date = el("input"); date.type = "date"; date.required = true; date.min = "1900-01-01"; date.max = "2100-12-31";
    if (p) date.value = p.y + "-" + pad(p.m) + "-" + pad(p.d);
    var time = el("input"); time.type = "time"; if (p && p.h != null) time.value = pad(p.h) + ":" + pad(p.mi);
    var noTime = el("input"); noTime.type = "checkbox"; noTime.checked = !!(p && p.h == null);
    f.appendChild(lab(T("p.date"), date)); f.appendChild(lab(T("p.time"), time));
    var nl = el("label", "hc-check"); nl.appendChild(noTime); nl.appendChild(el("span", null, T("p.timeNo"))); f.appendChild(nl);
    var fs = el("fieldset", "hc-mem"); fs.appendChild(el("legend", null, T("p.mem")));
    var mk = function (val, text, checked) {
      var r = el("input"); r.type = "radio"; r.name = "hcMem"; r.value = val; r.checked = checked;
      var l = el("label", "hc-check"); l.appendChild(r); l.appendChild(el("span", null, text)); fs.appendChild(l); return r;
    };
    mk("tab", T("p.tab"), !(p && p.remember));
    var dev = mk("dev", T("p.dev"), !!(p && p.remember));
    f.appendChild(fs);
    var agree = el("input"); agree.type = "checkbox"; agree.checked = !!p;
    var al = el("label", "hc-check"); al.appendChild(agree); al.appendChild(el("span", null, T("p.agree"))); f.appendChild(al);
    var err = el("p", "hc-err"); err.setAttribute("role", "alert");
    var save = el("button", "hc-btn", T("p.save")); save.type = "button";
    save.addEventListener("click", function () {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.value), t = /^(\d{2}):(\d{2})$/.exec(time.value);
      var prof = m ? { y: +m[1], m: +m[2], d: +m[3], h: !noTime.checked && t ? +t[1] : null, mi: !noTime.checked && t ? +t[2] : null } : null;
      var ok = prof && store.setProfile(prof, { consent: agree.checked, remember: dev.checked, today: todayIso() });
      if (!ok) { err.textContent = T("p.bad"); return; }
      editing = false; render();
    });
    f.appendChild(save); f.appendChild(err);
    return f;
  }

  function answerCard(r) {
    var L = r.layout, c = el("article", "hc-ans");
    if (L.cat) c.appendChild(el("span", "hc-cat", L.cat));
    if (L.title) c.appendChild(el("h3", "hc-title", L.title));
    if (L.key) { var k = el("p", "hc-key"); k.appendChild(el("strong", null, L.key)); c.appendChild(k); }
    L.paras.forEach(function (p) { c.appendChild(el("p", null, p)); });
    if (L.tryThis) { var t = el("p", "hc-try"); t.appendChild(el("b", null, T("a.try") + ": ")); t.appendChild(d.createTextNode(L.tryThis)); c.appendChild(t); }
    if (L.end) c.appendChild(el("p", "hc-end", L.end));
    if (L.note) c.appendChild(el("p", "hc-note", L.note));
    if (r.refundNote) c.appendChild(el("p", "hc-small", r.refundNote));
    if (r.used) {
      var u = el("p", "hc-used", r.used + " ");
      var e = el("button", "hc-link", "(" + T("a.edit") + ")"); e.type = "button";
      e.addEventListener("click", function () { editing = true; render(); });
      u.appendChild(e); c.appendChild(u);
    }
    if (r.chips && r.chips.length) {
      var g = el("div", "hc-chips"); g.setAttribute("role", "group"); g.setAttribute("aria-label", T("a.chips"));
      r.chips.forEach(function (ch) { var b = el("button", "hc-chip", ch.label); b.type = "button"; b.addEventListener("click", function () { send(ch.q, ch.key); }); g.appendChild(b); });
      c.appendChild(g);
    }
    if (r.panel) c.appendChild(helpPanel(false));
    return c;
  }

  function helpPanel(crisis) {
    var p = el("section", "hc-help"); p.setAttribute("role", crisis ? "alert" : "region");
    p.appendChild(el("h3", null, T("cr.h")));
    if (crisis) p.appendChild(el("p", null, T("cr.p")));
    if (H) ["1323", "1669"].forEach(function (id) { try { p.appendChild(H.el(d, id, { lang: lang })); } catch (e) { /* component missing */ } });
    p.appendChild(el("p", "hc-small", T("cr.room")));
    return p;
  }

  var log = null, input = null, quoteLine = null;
  function addMsg(who, node) {
    var row = el("div", "hc-msg hc-" + who);
    row.appendChild(el("span", "hc-who", who === "u" ? T("c.you") : T("c.bot")));
    row.appendChild(node);
    log.appendChild(row);
    try { row.scrollIntoView({ block: "nearest" }); } catch (e) { /* old browser */ }
  }
  function updateQuote() { var v = input.value.trim(); quoteLine.textContent = v ? core.quote(v).label : ""; }
  /** @param {string} text @param {string} [chip] the chip tapped (sets the intent on the device, entry 136) */
  function send(text, chip) {
    var t = String(text || "").trim();
    if (!t) return;
    input.value = ""; updateQuote();
    addMsg("u", el("p", null, t));
    var chat = store.getChat(); chat.msgs.push({ r: "u", t: t }); store.saveChat(chat);
    core.ask(t, chip ? { chip: chip } : undefined).then(function (r) {
      if (r.type === "crisis") { addMsg("b", helpPanel(true)); return; }
      if (r.type === "blocked") { addMsg("b", el("p", "hc-small", r.message || "")); if (r.why === "need-profile") { editing = true; render(); } return; }
      addMsg("b", answerCard(r));
      var c2 = store.getChat(); c2.msgs.push({ r: "b", t: [r.layout.title, r.layout.key].filter(Boolean).join(" · ") }); store.saveChat(c2);
    });
  }

  function render() {
    newCore();
    d.documentElement.lang = lang;
    d.title = T("title");
    while (app.firstChild) app.removeChild(app.firstChild);
    app.appendChild(header());
    if (core.provider().id !== "ai") app.appendChild(el("p", "hc-mock", T("mock")));
    var p = store.getProfile();
    if (!p || editing) app.appendChild(profileForm(p));
    log = el("section", "hc-log"); log.setAttribute("aria-live", "polite"); log.setAttribute("aria-label", T("title"));
    app.appendChild(log);
    var form = el("div", "hc-compose");
    input = el("textarea", "hc-input"); input.rows = 2; input.maxLength = 500; input.placeholder = T("c.ph"); input.setAttribute("aria-label", T("c.ph"));
    quoteLine = el("p", "hc-quote"); quoteLine.setAttribute("aria-live", "polite");
    var b = el("button", "hc-btn", T("c.send")); b.type = "button";
    b.addEventListener("click", function () { send(input.value); });
    input.addEventListener("input", updateQuote);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); } });
    form.appendChild(input); form.appendChild(quoteLine); form.appendChild(b);
    app.appendChild(form);
    var data = el("details", "hc-data"); data.appendChild(el("summary", null, T("d.h")));
    data.appendChild(el("p", "hc-small", T("d.p")));
    var del = el("button", "hc-btn hc-btn-2", T("d.del")); del.type = "button";
    var done = el("p", "hc-small"); done.setAttribute("role", "status");
    del.addEventListener("click", function () { store.deleteAll(); editing = false; render(); var s = app.querySelector(".hc-data"); if (s) { s.open = true; s.appendChild(el("p", "hc-small", T("d.done"))); } });
    data.appendChild(del); data.appendChild(done);
    app.appendChild(data);
    app.hidden = false;
  }
  render();
})(typeof window !== "undefined" ? window : globalThis);
