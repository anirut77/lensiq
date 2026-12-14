/* fakjai/fakjai-ui.js — ฝากใจ screens (loaded only when the module switch is on or in dev mode; fakjai-config.js decides).
 *   1 main consent (13+, what happens to the text, no ads, delete any time) -> 2 optional stats consent (separate, unticked)
 *   -> 3 the chat shell. The crisis panel (1323 / 1669 call buttons from the site's lensiq-helpline.js) opens INSIDE the
 *   conversation, stays while the conversation lasts, and never closes the chat or the input. Short activities and
 *   "my data" (delete everything of this room on this device; stop the stats) are panels of the same page.
 * S16 (owner decision 132-8): the conversation is kept for THIS TAB ONLY unless the person ticks "จำบทสนทนาไว้คุยต่อ"
 *   (this device only, fakjai-store.js; never a crisis conversation); "ลบประวัติทั้งหมด" wipes every fj-* key and the screen
 *   in one tap (the same reach as "ลบข้อมูลของฉัน"), then the consent screen.
 * Text only through textContent and createElement. No network code: replies come from fakjai-ai-stub.js (fixed lines). */
(function (root) {
  "use strict";
  const d = root.document;
  const W = /** @type {any} */ (root);
  const app = d && d.getElementById("fjApp");
  if (!d || !app || !W.LQFakjaiI18n || !W.LQFakjaiStore || !W.LQFakjaiChat || !W.LQFakjaiAI) return;
  const I = W.LQFakjaiI18n, Store = W.LQFakjaiStore.create(), Chat = W.LQFakjaiChat, Stats = W.LQFakjaiStats, Crisis = W.LQFakjaiCrisis;
  const Lines = W.LQFakjaiLines, Ex = W.LQFakjaiExercises, H = W.LQHelpline, AI = W.LQFakjaiAI;
  const qs = /[?&]lang=(th|en|zh)\b/.exec(root.location.search);
  let lang = qs ? qs[1] : "th";
  /** @param {string} k @param {Record<string, any>} [v] */
  const T = (k, v) => I.t(lang, k, v);
  const reduced = () => { try { return root.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

  let chat = Store.getChat();
  let state = Chat.create(chat);
  let view = Store.getConsent() ? "chat" : "consent";
  let flash = "";
  let lastStage = chat.msgs.length ? chat.msgs[chat.msgs.length - 1].s : "";
  const draft = { age: false, agree: false, stats: false, ageBand: "unspecified", gender: "unspecified", confirm: false };
  /** @type {any} */ let timer = null;

  /** @param {string} tag @param {Record<string, any>} [a] @param {any[]|string} [kids] @returns {any} */
  function h(tag, a, kids) {
    const e = d.createElement(tag);
    for (const k in a || {}) {
      const v = /** @type {any} */ (a)[k];
      if (v == null || v === false) continue;
      if (k === "text") e.textContent = v;
      else if (k === "on") for (const ev in v) e.addEventListener(ev, v[ev]);
      else if (k === "class") e.className = v;
      else if (k in e && typeof v !== "string") /** @type {any} */ (e)[k] = v;
      else e.setAttribute(k, v === true ? "" : String(v));
    }
    for (const c of typeof kids === "string" ? [kids] : kids || []) if (c) e.appendChild(typeof c === "string" ? d.createTextNode(c) : c);
    return e;
  }
  const stopTimer = () => { if (timer) { clearTimeout(timer); timer = null; } };
  /** @param {string} v */
  const go = v => { stopTimer(); view = v; render(true); };

  function header() {
    const langs = h("div", { class: "fj-lang", role: "group", "aria-label": T("lang") },
      [["th", "ไทย"], ["en", "EN"], ["zh", "中文"]].map(([l, txt]) => h("button", {
        type: "button", lang: l, "aria-pressed": String(l === lang), text: txt,
        on: { click: () => { lang = l; render(false); } },
      })));
    return h("header", { class: "fj-top" }, [h("div", {}, [h("p", { class: "fj-title", text: T("title") }), h("p", { class: "fj-sub", text: T("sub") })]), langs]);
  }
  /** @param {string} key */
  const heading = key => h("h1", { class: "fj-h", tabindex: "-1", text: T(key) });

  function consentView() {
    const box = h("section", { class: "fj-card", "aria-labelledby": "fjH" });
    const hd = heading("c.h"); hd.id = "fjH"; box.appendChild(hd);
    if (flash) box.appendChild(h("p", { class: "fj-flash", role: "status", text: flash }));
    box.appendChild(h("ul", { class: "fj-list" }, ["c.p1", "c.p2", "c.p3", "c.p4", "c.p5"].map(k => h("li", { text: T(k) }))));
    box.appendChild(h("p", { class: "fj-care", text: T("c.u18") }));
    const next = h("button", { type: "button", class: "fj-primary", text: T("c.start"), disabled: !(draft.age && draft.agree), on: { click: () => { flash = ""; go("stats"); } } });
    /** @param {"age"|"agree"} k @param {string} label */
    const tick = (k, label) => h("label", { class: "fj-check" }, [
      h("input", { type: "checkbox", checked: draft[k], on: { change: (/** @type {any} */ e) => { draft[k] = e.target.checked; next.disabled = !(draft.age && draft.agree); } } }),
      h("span", { text: label }),
    ]);
    box.appendChild(tick("age", T("c.age")));
    box.appendChild(tick("agree", T("c.agree")));
    box.appendChild(next);
    return box;
  }
  function statsView() {
    const box = h("section", { class: "fj-card", "aria-labelledby": "fjH" });
    const hd = heading("s.h"); hd.id = "fjH"; box.appendChild(hd);
    ["s.p1", "s.p2", "s.p3"].forEach(k => box.appendChild(h("p", { text: T(k) })));
    /** @param {string} id @param {string} label @param {string[]} vals @param {string} pre @param {"ageBand"|"gender"} key */
    const sel = (id, label, vals, pre, key) => h("label", { class: "fj-field", for: id }, [h("span", { text: label }),
      h("select", { id, disabled: !draft.stats, on: { change: (/** @type {any} */ e) => { draft[key] = e.target.value; } } },
        vals.map(v => h("option", { value: v, selected: draft[key] === v, text: T(pre + v) })))]);
    const age = sel("fjAge", T("s.age"), Stats.AGE_BANDS, "age.", "ageBand");
    const gen = sel("fjGender", T("s.gender"), Stats.GENDERS, "g.", "gender");
    box.appendChild(h("label", { class: "fj-check" }, [
      h("input", { type: "checkbox", id: "fjStats", checked: draft.stats, on: { change: (/** @type {any} */ e) => {
        draft.stats = e.target.checked; age.querySelector("select").disabled = gen.querySelector("select").disabled = !draft.stats;
      } } }),
      h("span", { text: T("s.check") }),
    ]));
    box.appendChild(age); box.appendChild(gen);
    box.appendChild(h("button", { type: "button", class: "fj-primary", text: T("s.next"), on: { click: () => {
      Store.setConsent({ main: true, stats: draft.stats, ageBand: draft.ageBand, gender: draft.gender });
      go("chat");
    } } }));
    return box;
  }
  /** the help lines, from the site's one help-line component; 1669 with this room's words (no illness wording) */
  function crisisPanel() {
    const box = h("aside", { class: "fj-crisis", role: "region", "aria-label": T("cr.h") }, [h("p", { class: "fj-crisis-h", text: T("cr.h") }), h("p", { class: "fj-crisis-p", text: T("cr.p") })]);
    if (H && typeof H.el === "function") {
      box.appendChild(H.el(d, "1323", { lang }));
      const e = H.el(d, "1669", { lang, compact: true });
      const t = e.querySelector(".lq-call-t"), a = e.querySelector("a");
      if (t) t.textContent = T("cr.1669");
      if (a) a.setAttribute("aria-label", T("cr.1669btn"));
      box.appendChild(e);
    } else {
      box.appendChild(h("a", { class: "fj-tel", href: "tel:1323", text: "1323" }));
      box.appendChild(h("a", { class: "fj-tel", href: "tel:1669", text: "1669" }));
    }
    return box;
  }
  /** @param {string} r @param {string} t */
  const bubble = (r, t) => h("div", { class: "fj-msg fj-" + (r === "u" ? "u" : "b") }, [
    h("span", { class: "fj-who" }, [r === "u" ? null : h("span", { class: "fj-av", "aria-hidden": "true" }), r === "u" ? T("ch.you") : T("ch.bot")]),
    h("p", { text: t })]);
  function exChips() {
    return h("div", { class: "fj-chips" }, Ex.EXERCISES.map((/** @type {any} */ x) => h("button", { type: "button", class: "fj-chip", text: T(x.title),
      on: { click: () => { go("ex"); const el = d.getElementById("fjEx-" + x.id); if (el) el.scrollIntoView({ block: "start" }); } } })));
  }
  /** one person's message -> the reply; a stats record only with the stats consent (ids and bands only) @param {string} text */
  async function send(text) {
    const t = String(text || "").trim();
    if (!t) return;
    // the connector checks for a crisis on the device first (fakjai-ai-stub.js; the S9 client keeps the same shape)
    const res = await AI.reply(t, { state, lang });
    chat.msgs.push({ r: "u", t, s: "" }, { r: "b", t: res.text, s: res.stage });
    chat.turn = state.turn; chat.crisis = state.crisis; chat.cn = state.cn; lastStage = res.stage;
    Store.saveChat(chat);
    const c = Store.getConsent();
    if (c && c.stats) {
      const rec = Stats.makeRecord({ texts: chat.msgs.filter((/** @type {any} */ m) => m.r === "u").map((/** @type {any} */ m) => m.t), ageBand: c.ageBand, gender: c.gender, crisis: state.crisis });
      if (rec) Store.putStatsRecord(chat.cid, rec);
    }
  }
  /** everything of this room on this device and on the screen (both buttons); then the consent screen @param {string} msg */
  function wipe(msg) {
    Store.deleteAll();
    chat = Store.getChat(); state = Chat.create(); lastStage = "";
    Object.assign(draft, { age: false, agree: false, stats: false, ageBand: "unspecified", gender: "unspecified", confirm: false });
    flash = msg; go("consent");
  }
  /** the history choice: the toggle (tab only by default), what it means now, and the one-tap delete */
  function historyBox() {
    const keep = Store.getKeep();
    const cb = h("input", { type: "checkbox", id: "fjKeep", checked: keep, on: { change: (/** @type {any} */ e) => {
      Store.setKeep(!!e.target.checked, chat); render(false);
      const n = d.getElementById("fjKeep"); if (n) n.focus();
    } } });
    return h("div", { class: "fj-hist" }, [
      h("div", { class: "fj-tools" }, [
        h("label", { class: "fj-check", for: "fjKeep" }, [cb, h("span", { text: T("h.keep") })]),
        h("button", { type: "button", class: "fj-danger", text: T("h.del"), on: { click: () => wipe(T("h.done")) } }),
      ]),
      h("p", { class: "fj-note", role: "status", text: T(!keep ? "h.off" : W.LQFakjaiStore.isCrisis(chat) ? "h.cr" : "h.on") }),
    ]);
  }
  function chatView() {
    const box = h("section", { class: "fj-chat", "aria-labelledby": "fjH" });
    const hd = heading("title"); hd.id = "fjH"; hd.classList.add("fj-vh"); box.appendChild(hd);
    box.appendChild(h("p", { class: "fj-note", text: T("ch.note") }));
    box.appendChild(h("div", { class: "fj-tools" }, [
      h("button", { type: "button", class: "fj-ghost", text: T("ch.ex"), on: { click: () => go("ex") } }),
      h("button", { type: "button", class: "fj-ghost", text: T("ch.data"), on: { click: () => { draft.confirm = false; go("data"); } } }),
    ]));
    box.appendChild(historyBox());
    const log = h("div", { class: "fj-log", id: "fjLog", role: "log", "aria-live": "polite", "aria-label": T("ch.log") });
    log.appendChild(bubble("b", Lines.get(lang, "greet")[0]));
    chat.msgs.forEach((/** @type {any} */ m) => log.appendChild(bubble(m.r, m.t)));
    if (lastStage === "step" && !state.crisis) log.appendChild(exChips());
    box.appendChild(log);
    // the crisis net missing (a script failed to load): the help lines are shown all the time instead
    if (state.crisis || !(Crisis && Crisis.ready())) box.appendChild(crisisPanel());
    const ta = h("textarea", { id: "fjIn", rows: "2", maxlength: "2000", placeholder: T("ch.ph"), "aria-label": T("ch.ph"), autocomplete: "off" });
    const form = h("form", { class: "fj-compose", novalidate: true, on: { submit: (/** @type {any} */ e) => {
      e.preventDefault(); const v = ta.value; ta.value = "";
      send(v).then(() => { render(false); const n = d.getElementById("fjIn"); if (n) n.focus(); });
    } } }, [ta, h("button", { type: "submit", class: "fj-primary", text: T("ch.send") })]);
    ta.addEventListener("keydown", (/** @type {any} */ e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
    box.appendChild(form);
    return box;
  }
  /** text written in an activity is never kept, but it is still checked by the crisis net @param {string} text */
  function safety(text) {
    if (!Crisis || !Crisis.route(text, { inCrisis: state.crisis }).crisis) return false;
    send(text).then(() => go("chat")); return true;
  }
  function exView() {
    const box = h("section", { class: "fj-card", "aria-labelledby": "fjH" });
    const hd = heading("ex.h"); hd.id = "fjH"; box.appendChild(hd);
    box.appendChild(h("button", { type: "button", class: "fj-ghost", text: T("ex.close"), on: { click: () => go("chat") } }));
    for (const x of Ex.EXERCISES) {
      const card = h("article", { class: "fj-ex", id: "fjEx-" + x.id }, [h("h2", { text: T(x.title) }),
        h("p", { class: "fj-min", text: T("ex.min", { n: Math.round(x.seconds / 60) }) }), h("p", { text: T(x.intro) })]);
      const out = h("p", { class: "fj-done", role: "status" });
      if (x.id === "breathe") {
        const ring = h("div", { class: "fj-breath", "aria-hidden": "true" });
        const lab = h("p", { class: "fj-phase", "aria-live": "polite" });
        const btn = h("button", { type: "button", class: "fj-primary", text: T("ex.start") });
        btn.addEventListener("click", () => {
          if (timer) { stopTimer(); ring.className = "fj-breath"; lab.textContent = ""; btn.textContent = T("ex.start"); return; }
          const plan = Ex.breathPlan(x.seconds); let i = 0, left = 0;
          btn.textContent = T("ex.stop"); out.textContent = "";
          const tick = () => {
            if (left <= 0) {
              if (i >= plan.length) { stopTimer(); ring.className = "fj-breath"; lab.textContent = ""; btn.textContent = T("ex.start"); out.textContent = T("ex.done"); return; }
              left = plan[i].s; ring.className = "fj-breath fj-" + plan[i].phase + (reduced() ? "" : " fj-anim"); i++;
            }
            lab.textContent = T(ring.className.includes("fj-in") ? "ex.in" : "ex.out") + " " + left;
            left--; timer = setTimeout(tick, 1000);
          };
          tick();
        });
        card.appendChild(ring); card.appendChild(lab); card.appendChild(btn);
      } else if (x.id === "thanks") {
        const ins = [1, 2, 3].map(n => h("input", { type: "text", maxlength: "200", autocomplete: "off", "aria-label": T("ex.thanks.n", { n }), placeholder: T("ex.thanks.n", { n }) }));
        ins.forEach(i => card.appendChild(i));
        card.appendChild(h("button", { type: "button", class: "fj-primary", text: T("ex.finish"), on: { click: () => {
          const all = ins.map(i => i.value).join("\n"); ins.forEach(i => { i.value = ""; });
          if (!safety(all)) out.textContent = T("ex.done");
        } } }));
      } else {
        const ta = h("textarea", { rows: "3", maxlength: "1000", autocomplete: "off", "aria-label": T("ex.letgo.ph"), placeholder: T("ex.letgo.ph") });
        card.appendChild(ta);
        card.appendChild(h("button", { type: "button", class: "fj-primary", text: T("ex.letgo.btn"), on: { click: () => {
          const v = ta.value;
          const clear = () => { ta.value = ""; ta.classList.remove("fj-fade"); if (!safety(v)) out.textContent = T("ex.letgo.done"); };
          if (reduced()) clear(); else { ta.classList.add("fj-fade"); setTimeout(clear, 900); }
        } } }));
      }
      card.appendChild(out);
      box.appendChild(card);
    }
    return box;
  }
  function dataView() {
    const box = h("section", { class: "fj-card", "aria-labelledby": "fjH" });
    const hd = heading("d.h"); hd.id = "fjH"; box.appendChild(hd);
    box.appendChild(h("p", { text: T(Store.getKeep() ? "d.pKeep" : "d.p") }));
    if (flash) box.appendChild(h("p", { class: "fj-flash", role: "status", text: flash }));
    if (!draft.confirm) box.appendChild(h("button", { type: "button", class: "fj-danger", text: T("d.del"), on: { click: () => { draft.confirm = true; flash = ""; render(true); } } }));
    else {
      box.appendChild(h("p", { class: "fj-q", text: T("d.q") }));
      box.appendChild(h("div", { class: "fj-tools" }, [
        h("button", { type: "button", class: "fj-danger", text: T("d.yes"), on: { click: () => wipe(T("d.done")) } }),
        h("button", { type: "button", class: "fj-ghost", text: T("d.no"), on: { click: () => { draft.confirm = false; render(true); } } }),
      ]));
    }
    const c = Store.getConsent();
    if (c && c.stats && !draft.confirm) {
      box.appendChild(h("button", { type: "button", class: "fj-ghost", text: T("d.stOff"), on: { click: () => { Store.withdrawStats(); flash = T("d.stOffDone"); render(true); } } }));
    }
    box.appendChild(h("button", { type: "button", class: "fj-ghost", text: T("d.back"), on: { click: () => { flash = ""; go("chat"); } } }));
    return box;
  }
  /** @param {boolean} moveFocus */
  function render(moveFocus) {
    d.documentElement.lang = lang;
    d.title = T("title");
    const keep = /** @type {any} */ (d.getElementById("fjIn"));
    const typed = keep ? keep.value : "";
    app.textContent = "";
    app.appendChild(header());
    const v = { consent: consentView, stats: statsView, chat: chatView, ex: exView, data: dataView }[view] || consentView;
    app.appendChild(v());
    app.hidden = false;
    const n = /** @type {any} */ (d.getElementById("fjIn"));
    if (n && typed) n.value = typed;
    const log = d.getElementById("fjLog");
    if (log) log.scrollTop = log.scrollHeight;
    if (moveFocus) { const f = d.getElementById("fjH"); if (f) f.focus({ preventScroll: false }); }
  }
  render(false);
})(typeof window !== "undefined" ? window : globalThis);
