/* hoochat/hoochat-credit.js — credits of "คุยกับหมอฮู้" (owner entry 135, ux/CHAT-SPEC-TH.md section 5), DISPLAY ONLY.
 * The owner has not set any price: nothing here shows, stores or knows a price or a currency, and there is no way to buy
 * credits (the screen says "เร็วๆ นี้"). What it does:
 *   - the first chart question of each day (device-local date) is FREE;
 *   - knowledge / belief / market / health / distress questions are never charged; a crisis never reaches this file;
 *   - the cost is shown BEFORE sending ("คำถามนี้ฟรี" / "คำถามนี้ใช้ 1 เครดิต" / "ไม่หักเครดิต");
 *   - nothing is used until an answer has come through: a failed answer (safe fallback) uses neither the free question nor a
 *     credit (the spec's automatic refund);
 *   - the balance is 0 (no credit system yet): once today's free question is used, a further chart question is not sent.
 *   - dev mode (?dev=1) never charges, so the owner can try the screen.
 * The free-question marker is a convenience on the device only; real enforcement belongs on the server when the owner sets
 * prices (PARKED item). Tests: tests/unit/hoochat-flow.test.js. */
(function (root) {
  "use strict";
  /** @param {{store: any, dev?: boolean, balance?: () => number}} o */
  function create(o) {
    var store = o.store, dev = o.dev === true;
    var balance = typeof o.balance === "function" ? o.balance : function () { return 0; };
    /**
     * The cost of a question before it is sent. cls from hoochat-topic.js classify().
     * @param {{kind: string, charge: boolean}} cls @param {string} today YYYY-MM-DD (device-local)
     * @returns {{cost: number, why: string, blocked: boolean, key: string}}
     */
    function quote(cls, today) {
      if (!cls || cls.charge !== true) return { cost: 0, why: "offtopic", blocked: false, key: "q.off" };
      if (dev) return { cost: 0, why: "dev", blocked: false, key: "q.dev" };
      if (!store.getDay(today).free) return { cost: 0, why: "free", blocked: false, key: "q.free" };
      var b = +balance() || 0;
      if (b >= 1) return { cost: 1, why: "credit", blocked: false, key: "q.credit" };
      return { cost: 1, why: "none", blocked: true, key: "q.none" };
    }
    /** after the answer: only a real answer (ok) uses the free question; a credit would be used here once a credit system exists
     *  @param {{why: string}} q @param {string} today @param {boolean} ok @returns {{used: boolean, refunded: boolean}} */
    function settle(q, today, ok) {
      if (!q) return { used: false, refunded: false };
      if (!ok) return { used: false, refunded: q.why === "free" || q.why === "credit" };
      if (q.why === "free") { store.useFree(today); return { used: true, refunded: false }; }
      return { used: q.why === "credit", refunded: false };
    }
    return { quote: quote, settle: settle, balance: balance };
  }

  var api = { create: create };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LQHooCredit = api;
})(typeof window !== "undefined" ? window : globalThis);
