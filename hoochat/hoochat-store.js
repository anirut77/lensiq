/* hoochat/hoochat-store.js — storage of "คุยกับหมอฮู้", its OWN keys only (every key starts with "hc-"; never clear(), never another key).
 *   profile    birth date (+ time if known) and the consent date. The PERSON chooses (spec section 1, like ฝากใจ):
 *              "this tab only" (default) = sessionStorage hc-profile; "keep on this device" = localStorage hc-profile.
 *              Choosing one removes the copy in the other store. No name, no photo, no place is ever stored.
 *   day        localStorage hc-day {d, free}: whether today's free question was used (no text, no profile)
 *   chat       sessionStorage hc-chat: the conversation of THIS TAB only (default, owner entry 132 item 8).
 *              SEAM for slot S16 ("จำบทสนทนาไว้คุยต่อ" toggle, not built here): HISTORY_PERSIST is false and chatStore() is the
 *              one place that picks the store; S16 adds the explicit toggle and switches chatStore() to localStorage only when
 *              the person turns it on. Nothing in this module writes the conversation to localStorage.
 * deleteAll() removes every hc-* key from both stores ("ลบข้อมูลทั้งหมดของห้องนี้"). Nothing is sent anywhere.
 * Tests: tests/unit/hoochat-flow.test.js. */
(function (root) {
  "use strict";
  var PREFIX = "hc-";
  var KEYS = { profile: "hc-profile", day: "hc-day", chat: "hc-chat" };
  var HISTORY_PERSIST = false;
  var MAX_MSGS = 100;
  var FX = typeof module !== "undefined" && module.exports && typeof require === "function" ? require("./hoochat-facts.js") : null;
  var Facts = function () { return FX || root.LQHooFacts; };

  var get = function (s, k) { try { var v = s && s.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  var put = function (s, k, v) { try { if (s) s.setItem(k, JSON.stringify(v)); return !!s; } catch (e) { return false; } };
  var del = function (s, k) { try { if (s) s.removeItem(k); } catch (e) { /* storage blocked */ } };

  /** @param {{local?: any, session?: any}} [o] */
  function create(o) {
    var local = o && "local" in o ? o.local : (function () { try { return root.localStorage; } catch (e) { return null; } })();
    var session = o && "session" in o ? o.session : (function () { try { return root.sessionStorage; } catch (e) { return null; } })();

    /** the saved profile (this tab first, then this device) or null */
    function getProfile() {
      var p = get(session, KEYS.profile) || get(local, KEYS.profile);
      if (!p || p.v !== 1 || p.consent !== true) return null;
      var c = Facts().cleanProfile(p);
      return c ? { v: 1, y: c.y, m: c.m, d: c.d, h: c.h, mi: c.mi, consent: true, remember: !!p.remember, at: String(p.at || "") } : null;
    }
    /** save the profile where the person chose (remember: true = this device, false = this tab only). Needs consent.
     *  @param {any} p @param {{remember?: boolean, consent?: boolean, today?: string}} opt */
    function setProfile(p, opt) {
      var c = Facts().cleanProfile(p);
      if (!c || !opt || opt.consent !== true) return null;
      var remember = opt.remember === true;
      var v = { v: 1, y: c.y, m: c.m, d: c.d, h: c.h, mi: c.mi, consent: true, remember: remember, at: String(opt.today || "") };
      if (remember) { put(local, KEYS.profile, v); del(session, KEYS.profile); } else { put(session, KEYS.profile, v); del(local, KEYS.profile); }
      return v;
    }
    function clearProfile() { del(local, KEYS.profile); del(session, KEYS.profile); }
    /** today's free-question state @param {string} today */
    function getDay(today) { var d = get(local, KEYS.day); return d && d.d === today ? d : { d: today, free: false }; }
    /** @param {string} today */
    function useFree(today) { return put(local, KEYS.day, { d: today, free: true }); }
    /** the store of the conversation: this tab only (S16 adds the explicit "keep" toggle here) */
    function chatStore() { return session; }
    function getChat() { var c = get(chatStore(), KEYS.chat); return c && c.v === 1 && Array.isArray(c.msgs) ? c : { v: 1, msgs: [] }; }
    /** @param {{msgs: any[]}} chat */
    function saveChat(chat) {
      var msgs = (chat && chat.msgs || []).slice(-MAX_MSGS).map(function (m) { return { r: m.r === "u" ? "u" : "b", t: String(m.t || "") }; });
      return put(chatStore(), KEYS.chat, { v: 1, msgs: msgs });
    }
    /** every hc-* key in both stores; nothing else is touched */
    function deleteAll() {
      [local, session].forEach(function (s) {
        if (!s) return;
        var ks = [];
        try { for (var i = 0; i < s.length; i++) { var k = s.key(i); if (typeof k === "string" && k.indexOf(PREFIX) === 0) ks.push(k); } } catch (e) { /* blocked */ }
        Object.keys(KEYS).forEach(function (n) { if (ks.indexOf(KEYS[n]) < 0) ks.push(KEYS[n]); });
        ks.forEach(function (k) { del(s, k); });
      });
    }
    return { getProfile: getProfile, setProfile: setProfile, clearProfile: clearProfile, getDay: getDay, useFree: useFree, chatStore: chatStore,
      getChat: getChat, saveChat: saveChat, deleteAll: deleteAll };
  }

  var api = { PREFIX: PREFIX, KEYS: KEYS, HISTORY_PERSIST: HISTORY_PERSIST, create: create };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LQHooStore = api;
})(typeof window !== "undefined" ? window : globalThis);
