/* fakjai/fakjai-store.js — ฝากใจ storage, its OWN keys only (owner entry 115: never shared with fortune data).
 * Every key starts with "fj-"; this file never reads, writes or removes any other key and never calls clear().
 *   localStorage   fj-consent  {v, main, stats, ageBand, gender, at}   (age band / gender kept only with the stats consent)
 *                  fj-stats    {<conversation id>: <schema record>}     (only with the stats consent; never raw text)
 *   sessionStorage fj-chat     {v, cid, turn, crisis, cn, msgs: [{r, t, s}]} (the conversation: this tab only, gone when it closes)
 * deleteAll() removes every fj-* key from both stores (the "ลบข้อมูลของฉัน" button). Withdrawing the stats consent removes
 * fj-stats. Nothing is sent anywhere. Tests: tests/unit/fakjai-logic.test.js (isolation, delete, consent). */
(function (root) {
  "use strict";
  const PREFIX = "fj-";
  const KEYS = Object.freeze({ consent: "fj-consent", stats: "fj-stats", chat: "fj-chat" });
  const MAX_MSGS = 200;
  const ST = typeof module !== "undefined" && module.exports && typeof require === "function" ? require("./fakjai-stats.js") : null;
  const Stats = () => ST || /** @type {any} */ (root).LQFakjaiStats;

  /** @param {any} s @param {string} k */
  const get = (s, k) => { try { const v = s && s.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  /** @param {any} s @param {string} k @param {any} v */
  const put = (s, k, v) => { try { if (s) s.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  /** @param {any} s @param {string} k */
  const del = (s, k) => { try { if (s) s.removeItem(k); } catch (e) { /* storage blocked */ } };
  /** a short random conversation id (local only; never part of a record) */
  const newCid = () => {
    try { const a = new Uint8Array(8); root.crypto.getRandomValues(a); return Array.from(a, b => b.toString(16).padStart(2, "0")).join(""); } catch (e) {
      return Math.random().toString(16).slice(2, 18);
    }
  };

  /** @param {{local?: any, session?: any}} [o] */
  function create(o) {
    const local = o && "local" in o ? o.local : (() => { try { return root.localStorage; } catch (e) { return null; } })();
    const session = o && "session" in o ? o.session : (() => { try { return root.sessionStorage; } catch (e) { return null; } })();

    function getConsent() {
      const c = get(local, KEYS.consent);
      return c && c.v === 1 && c.main === true ? c : null;
    }
    /** @param {{main: boolean, stats?: boolean, ageBand?: string, gender?: string, now?: Date}} c */
    function setConsent(c) {
      if (!c || c.main !== true) return null;
      const S = Stats(), stats = c.stats === true;
      const now = c.now instanceof Date ? c.now : new Date();
      const v = {
        v: 1, main: true, stats,
        ageBand: stats && S.AGE_BANDS.includes(c.ageBand) ? c.ageBand : "unspecified",
        gender: stats && S.GENDERS.includes(c.gender) ? c.gender : "unspecified",
        at: now.toISOString().slice(0, 10),
      };
      put(local, KEYS.consent, v);
      if (!stats) del(local, KEYS.stats);
      return v;
    }
    /** withdraw only the stats consent: its records go too */
    function withdrawStats() {
      const c = getConsent();
      del(local, KEYS.stats);
      if (c) put(local, KEYS.consent, Object.assign({}, c, { stats: false, ageBand: "unspecified", gender: "unspecified" }));
    }
    function getChat() {
      const c = get(session, KEYS.chat);
      if (c && c.v === 1 && Array.isArray(c.msgs)) return c;
      return { v: 1, cid: newCid(), turn: 0, crisis: false, cn: 0, msgs: [] };
    }
    /** @param {{cid: string, turn: number, crisis: boolean, cn?: number, msgs: any[]}} chat */
    function saveChat(chat) {
      const msgs = (chat.msgs || []).slice(-MAX_MSGS).map(m => ({ r: m.r === "u" ? "u" : "b", t: String(m.t || ""), s: m.s ? String(m.s) : "" }));
      return put(session, KEYS.chat, { v: 1, cid: String(chat.cid || newCid()), turn: Number(chat.turn) || 0, crisis: !!chat.crisis, cn: Number(chat.cn) || 0, msgs });
    }
    function getStats() {
      const S = Stats(), m = get(local, KEYS.stats);
      if (!m || typeof m !== "object" || Array.isArray(m)) return [];
      return Object.keys(m).map(k => m[k]).filter(S.validRecord);
    }
    /** keep one record per conversation, only with the stats consent and only a valid schema record
     *  @param {string} cid @param {any} rec */
    function putStatsRecord(cid, rec) {
      const c = getConsent(), S = Stats();
      if (!c || c.stats !== true || !S.validRecord(rec) || !/^[0-9a-z]{1,32}$/.test(String(cid))) return false;
      const m = get(local, KEYS.stats);
      const all = m && typeof m === "object" && !Array.isArray(m) ? m : {};
      all[String(cid)] = rec;
      return put(local, KEYS.stats, all);
    }
    /** every fj-* key in both stores; nothing else is touched */
    function deleteAll() {
      for (const s of [local, session]) {
        if (!s) continue;
        const ks = [];
        try { for (let i = 0; i < s.length; i++) { const k = s.key(i); if (typeof k === "string" && k.indexOf(PREFIX) === 0) ks.push(k); } } catch (e) { /* blocked */ }
        for (const k of Object.values(KEYS)) if (!ks.includes(k)) ks.push(k);
        ks.forEach(k => del(s, k));
      }
    }
    return { getConsent, setConsent, withdrawStats, getChat, saveChat, getStats, putStatsRecord, deleteAll };
  }

  const api = { PREFIX, KEYS, MAX_MSGS, create };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else /** @type {any} */ (root).LQFakjaiStore = api;
})(typeof window !== "undefined" ? window : globalThis);
