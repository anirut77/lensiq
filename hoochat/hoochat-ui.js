/* hoochat/hoochat-ui.js — the screen of "คุยกับหมอฮู้" (owner entry 135, ux/CHAT-SPEC-TH.md sections 1, 2, 5). Loaded only when the module
 * is on (hoochat-config.js). Text through textContent only (no HTML from any answer). Phone width first, keyboard operable, no
 * CSS animation (the typing out is timed text, hoochat-deliver.js). Answer layout (section 2): category label -> one-line title -> one bold key sentence -> 2-3 short paragraphs ->
 * "ลองทำ" -> a short closing line; under it "ข้อมูลที่ใช้: เกิด … (แก้ไข)" and 2-3 follow-up buttons. The cost of a question is shown
 * before sending (a count of questions only: no prices). The help panel uses the site's one help-line component. The speaker
 * label is "หมอฮู้ตอบ" (entry 136 honesty floor: no claim that every reply is live AI).
 * S28 (entry 146): every reply, bank / v2 / mock / AI / fixed / the clarifying question, reaches the screen through deliver(): the typing
 * line, then bubbles typed out (hoochat-deliver.js), a tap anywhere shows all, prefers-reduced-motion shows all at once; a reply with
 * the help panel shows at once with the panel first. Chips of a clarifying question carry the intent (the matcher answers it). */
(function (root) {
  "use strict";
  var d = root.document;
  var app = d && d.getElementById("hcApp");
  if (!app || !root.LQHooCore || !root.LQHooDeliver) return;
  var I = root.LQHooI18n, H = root.LQHelpline, D = root.LQHooDeliver;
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

  /** prefers-reduced-motion: every reply at once, no typing line */
  var reduced = function () { try { return !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };
  /** the reply being typed out (one at a time); a tap anywhere shows all of it */
  var playing = null;
  d.addEventListener("click", function () { if (playing) playing.skip(); }, true);
  d.addEventListener("keydown", function (e) { if (playing && e.key === "Escape") playing.skip(); });

  /** chips under a reply @param {{label: string, run: () => void}[]} list */
  function chipRow(list) {
    var g = el("div", "hc-chips"); g.setAttribute("role", "group"); g.setAttribute("aria-label", T("a.chips"));
    list.forEach(function (ch) { var b = el("button", "hc-chip", ch.label); b.type = "button"; b.addEventListener("click", function () { ch.run(); }); g.appendChild(b); });
    return g;
  }
  /**
   * The ONE way a reply reaches the screen (bank, v2, mock, AI, fixed text and the clarifying question alike): the typing line
   * "หมอฮู้กำลังดูดวง…", then the bubbles typed out (hoochat-deliver.js timing), then the notes, the data line and the chips.
   * A reply with the help panel shows at once (the panel first), and so does every reply under prefers-reduced-motion.
   * @param {any} r a result of core.ask() of type "answer" or "clarify"
   */
  function deliver(r) {
    if (playing) playing.skip();
    var row = el("div", "hc-msg hc-b"), c = el("article", "hc-ans");
    row.appendChild(el("span", "hc-who", T("c.bot"))); row.appendChild(c); row.title = T("t.all");
    var L = r.layout || {};
    if (L.cat) c.appendChild(el("span", "hc-cat", L.cat));
    if (L.title) c.appendChild(el("h3", "hc-title", L.title));
    if (r.panel) c.appendChild(helpPanel(false));
    var B = r.type === "clarify" ? [{ text: r.question, kind: "ask", chips: [] }] : D.splitBubbles(L, { tryLabel: T("a.try") });
    var parts = B.map(function (b) { return D.clusters(b.text); }), nodes = B.map(function () { return null; });
    var typing = el("p", "hc-typing", T("t.typing")); typing.setAttribute("aria-hidden", "true");
    row.setAttribute("aria-busy", "true");
    log.appendChild(row);
    var finish = function () {
      if (typing.parentNode) typing.parentNode.removeChild(typing);
      var ask = B.length && B[B.length - 1].kind === "ask" ? B[B.length - 1] : null;
      // S39: an intent chip is answered directly; a topic chip of the ask-back asks once more with that topic's intents
      if (r.type === "clarify") c.appendChild(chipRow(r.chips.map(function (x) { return { label: x.label, run: function () { send(x.label, x.intent ? { intent: x.intent } : { topic: x.topic }); } }; })));
      else if (ask && ask.chips && ask.chips.length) c.appendChild(chipRow(ask.chips.map(function (x) { return { label: x, run: function () { send(x); } }; })));
      if (L.note) c.appendChild(el("p", "hc-note", L.note));
      if (r.refundNote) c.appendChild(el("p", "hc-small", r.refundNote));
      if (r.used) {
        var u = el("p", "hc-used", r.used + " ");
        var e = el("button", "hc-link", "(" + T("a.edit") + ")"); e.type = "button";
        e.addEventListener("click", function () { editing = true; render(); });
        u.appendChild(e); c.appendChild(u);
      }
      if (r.chips && r.chips.length && r.type !== "clarify") c.appendChild(chipRow(r.chips.map(function (x) { return { label: x.label, run: function () { send(x.q, { chip: x.key }); } }; })));
      row.setAttribute("aria-busy", "false");
      try { row.scrollIntoView({ block: "nearest" }); } catch (e2) { /* old browser */ }
    };
    var pl = D.player({ bubbles: B, plan: D.plan(B, { reduced: reduced() || r.panel === true }), onFrame: function (f) {
      f.shown.forEach(function (n, i) {
        if (!n) return;
        if (!nodes[i]) {
          var k = B[i].kind;
          nodes[i] = el("p", "hc-bubble" + (k === "key" ? " hc-key" : k === "try" ? " hc-try" : k === "end" ? " hc-end" : k === "ask" ? " hc-ask" : ""));
          c.appendChild(nodes[i]);
          try { nodes[i].scrollIntoView({ block: "nearest" }); } catch (e3) { /* old browser */ }
        }
        var t = n >= parts[i].length ? B[i].text : parts[i].slice(0, n).join("");
        if (nodes[i].textContent !== t) nodes[i].textContent = t;
      });
      if (f.typing && !f.done) { if (typing.parentNode !== c) c.appendChild(typing); else if (c.lastChild !== typing) c.appendChild(typing); }
      else if (typing.parentNode) typing.parentNode.removeChild(typing);
      if (f.done) { playing = null; finish(); }
    } });
    playing = pl.isDone() ? null : pl; // reduced motion / help panel: already finished on the first frame
  }

  function helpPanel(crisis) {
    var p = el("section", "hc-help"); p.setAttribute("role", crisis ? "alert" : "region");
    p.appendChild(el("h3", null, T("cr.h")));
    if (crisis) p.appendChild(el("p", null, T("cr.p")));
    var drawn = 0;
    if (H) ["1323", "1669"].forEach(function (id) { try { p.appendChild(H.el(d, id, { lang: lang })); drawn++; } catch (e) { /* component missing */ } });
    // lane H1: if the help-line component did not load or failed, the numbers still show as plain text (never a panel without a number)
    if (drawn < 2) p.appendChild(el("p", "hc-plain", T("cr.plain")));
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
  /** @param {string} text @param {{chip?: string, intent?: string, topic?: string}} [opt] the chip tapped: an old chip key (entry 136), a v2 intent (entry 146) or an ask-back topic (S39) */
  function send(text, opt) {
    var t = String(text || "").trim();
    if (!t) return;
    input.value = ""; updateQuote();
    addMsg("u", el("p", null, t));
    var chat = store.getChat(); chat.msgs.push({ r: "u", t: t }); store.saveChat(chat);
    if (playing) playing.skip();
    core.ask(t, opt).then(function (r) {
      if (r.type === "crisis") { addMsg("b", helpPanel(true)); return; }
      if (r.type === "blocked") { addMsg("b", el("p", "hc-small", r.message || "")); if (r.why === "need-profile") { editing = true; render(); } return; }
      deliver(r);
      var said = r.type === "clarify" ? r.question : [r.layout.title, r.layout.key].filter(Boolean).join(" · ");
      var c2 = store.getChat(); c2.msgs.push({ r: "b", t: said }); store.saveChat(c2);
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
