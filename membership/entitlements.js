/* membership/entitlements.js — what a person may open: free / package / membership / credits. SKELETON, SWITCHED OFF
 * (owner entries 206 / 211; docs/MEMBERSHIP-DESIGN.md §4). Loaded by no page, not published. Locked test:
 * tests/unit/membership-skel-1225.test.js. Browser: window.LQMembership · Node: module.exports.
 *
 * Pure logic: no network, no provider, no price, no page text. The store is an append-only log of operations on this device;
 * every state is computed by replaying it, so there is no balance field that can disagree with the operations.
 * The device is not a trusted place: a person can edit or clear localStorage, and two tabs are only guarded by compare-and-retry
 * (localStorage has no lock). Before real money, the backend must hold this log and this file becomes a cache of its answer.
 *
 * makeStore({storage, now, on, crisis, booth, trustedNow}) ->
 *   activate(op, from, until) · renew(op, until) · cancel(op) · pastDue(op)      membership (times in ms, given by the caller)
 *   addPackage(op, reading, until) · grant(op, n) · consume(op, reading) · refund(op, consumeOp)      refund = give the credit back
 *   snapshot() · canRead(reading, {paid}) · display() · syncClock() · requestPurchase(kind)
 * op = the caller's unique id of the operation: repeating it is safe ("duplicate"), reusing it for something else is refused.
 * Every change returns {ok, code}. */
(function (root, factory) {
  const m = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = m;
  else /** @type {any} */ (root).LQMembership = m;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const KEY = "lq-membership", SCHEMA = 1;
  const DAY = 86400000;
  const MAX_TERM = 400 * DAY;   // one paid term is at most about a year
  const MAX_GRANT = 1000, MAX_LOG = 5000, TRIES = 3;
  const SKEW = 5 * 60000;       // a clock this much behind the latest time seen is normal drift
  /** changes that stay possible while the crisis flag is set: they take nothing and sell nothing */
  const CRISIS_OK = ["renew", "cancel", "past_due", "refund"];

  /** @typedef {{ok: boolean, code: string}} Result */
  /** @typedef {{id: string, t: string, at: number, from?: number, until?: number, n?: number, rid?: string, of?: string}} Op */
  /** @typedef {{ops: Map<string, Op>, member: {from: number, until: number, cancelled: boolean, pastDue: boolean}|null, packages: Map<string, number>,
   *   credits: number, spent: Map<string, string>, refunded: Set<string>}} Model */

  /** only a literal true turns it on @param {any} w */
  const enabled = w => !!w && w.LENSIQ_MEMBERSHIP_ON === true;
  /** @param {any} v */
  const idOk = v => typeof v === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/.test(v);
  /** @param {any} v */
  const timeOk = v => typeof v === "number" && Number.isFinite(v) && v > 0;
  /** @param {string} code @returns {Result} */
  const res = code => ({ ok: code === "ok" || code === "duplicate", code });
  /** @returns {Model} */
  const blank = () => ({ ops: new Map(), member: null, packages: new Map(), credits: 0, spent: new Map(), refunded: new Set() });

  /** @param {Model} m @param {number} t */
  const memberLive = (m, t) => !!m.member && m.member.from <= t && t < m.member.until;
  /** what opens this paid reading at time t, or null @param {Model} m @param {any} rid @param {number} t */
  function coverage(m, rid, t) {
    if (memberLive(m, t)) return "membership";
    if ((m.packages.get(rid) || 0) > t) return "package";
    return m.spent.has(rid) ? "credit" : null;
  }
  /** @param {Op} a @param {Op} b the same operation, whenever it was sent */
  const sameOp = (a, b) => a.t === b.t && a.from === b.from && a.until === b.until && a.n === b.n && a.rid === b.rid && a.of === b.of;

  /** each kind checks its own rules, changes the model only when they hold, and returns a code
   *  @type {Record<string, (m: Model, o: any) => string>} */
  const APPLY = {
    activate(m, o) {
      if (!timeOk(o.from) || !timeOk(o.until) || o.until <= o.from || o.until <= o.at || o.until - o.from > MAX_TERM) return "bad";
      if (m.member && m.member.until > o.at && !m.member.cancelled) return "already_active";
      if (m.member && m.member.until > o.at && o.until < m.member.until) return "bad"; // rejoining never shortens paid time
      const from = m.member && m.member.until > o.at ? Math.min(m.member.from, o.from) : o.from;
      m.member = { from, until: o.until, cancelled: false, pastDue: false };
      return "ok";
    },
    renew(m, o) {
      if (!m.member || m.member.until <= o.at) return "no_membership";
      if (m.member.cancelled) return "cancelled";
      if (!timeOk(o.until) || o.until <= m.member.until || o.until - m.member.until > MAX_TERM) return "bad";
      m.member.until = o.until; m.member.pastDue = false;
      return "ok";
    },
    cancel(m, o) {
      if (!m.member || m.member.until <= o.at) return "no_membership";
      m.member.cancelled = true;
      return "ok";
    },
    past_due(m, o) {
      if (!m.member || m.member.until <= o.at) return "no_membership";
      m.member.pastDue = true;
      return "ok";
    },
    package(m, o) {
      if (!idOk(o.rid) || !timeOk(o.until) || o.until <= o.at || o.until - o.at > MAX_TERM) return "bad";
      m.packages.set(o.rid, Math.max(o.until, m.packages.get(o.rid) || 0));
      return "ok";
    },
    grant(m, o) {
      if (!Number.isInteger(o.n) || o.n < 1 || o.n > MAX_GRANT) return "bad";
      m.credits += o.n;
      return "ok";
    },
    consume(m, o) {
      if (!idOk(o.rid)) return "bad";
      if (coverage(m, o.rid, o.at)) return "covered"; // already open: nothing is charged
      if (m.credits < 1) return "no_credit";
      m.credits--; m.spent.set(o.rid, o.id);
      return "ok";
    },
    refund(m, o) {
      const c = m.ops.get(o.of);
      if (!c || c.t !== "consume") return "not_found";
      if (m.refunded.has(c.id)) return "already_refunded";
      m.refunded.add(c.id); m.credits++; m.spent.delete(/** @type {string} */ (c.rid));
      return "ok";
    }
  };
  /** @param {Model} m @param {any} o @returns {string} */
  function apply(m, o) {
    if (!o || typeof o !== "object" || !idOk(o.id) || !Object.prototype.hasOwnProperty.call(APPLY, o.t)) return "bad";
    if (!timeOk(o.at)) return "clock";
    const old = m.ops.get(o.id);
    if (old) return sameOp(old, o) ? "duplicate" : "id_conflict";
    const code = APPLY[o.t](m, o);
    if (code === "ok") m.ops.set(o.id, o);
    return code;
  }

  /** steps from an older schema to the next one (from version -> function); empty because 1 is the first
   *  @type {Record<number, (doc: any) => any>} */
  const MIGRATE = {};
  /** stored text -> the log and its model; anything not understood opens nothing @param {string|null} raw */
  function parse(raw) {
    const none = (/** @type {string} */ status) => ({ status, seen: 0, log: /** @type {Op[]} */ ([]), model: blank() });
    if (raw == null) return none("empty");
    let d; try { d = JSON.parse(raw); } catch (e) { return none("corrupt"); }
    if (!d || typeof d !== "object" || !Number.isInteger(d.v)) return none("corrupt");
    if (d.v > SCHEMA) return none("newer");
    while (d && d.v < SCHEMA) { const step = /** @type {((doc: any) => any)|undefined} */ (MIGRATE[/** @type {number} */ (d.v)]); if (!step) return none("corrupt"); d = step(d); }
    if (!d || !Array.isArray(d.log) || !timeOk(d.seen)) return none("corrupt");
    const model = blank();
    for (const o of d.log) if (apply(model, o) !== "ok") return none("corrupt");
    return { status: "ok", seen: d.seen, log: /** @type {Op[]} */ (d.log), model };
  }

  /** @param {{storage?: any, now?: () => any, on?: () => any, crisis?: () => any, booth?: () => any, trustedNow?: () => any}} opt */
  function makeStore(opt) {
    const o = opt || {}, storage = o.storage || null, now = o.now || Date.now;
    const on = () => !!o.on && o.on() === true;
    // an unreadable flag counts as set
    const flag = (/** @type {any} */ f) => { if (!f) return false; try { return f() !== false; } catch (e) { return true; } };
    const crisis = () => flag(o.crisis), booth = () => flag(o.booth);

    /** read, let change() edit the log, write only if nobody wrote in between
     *  @param {(s: ReturnType<typeof parse>) => {code: string, seen?: number}} change @returns {Result} */
    function commit(change) {
      if (!storage) return res("fail");
      try {
        for (let i = 0; i < TRIES; i++) {
          const raw = storage.getItem(KEY), s = parse(raw);
          if (s.status === "corrupt" || s.status === "newer") return res(s.status); // kept as it is, never overwritten
          const r = change(s);
          if (r.code !== "ok") return res(r.code);
          if (storage.getItem(KEY) !== raw) continue;
          const text = JSON.stringify({ v: SCHEMA, seen: r.seen, log: s.log });
          storage.setItem(KEY, text);
          return res(storage.getItem(KEY) === text ? "ok" : "fail");
        }
        return res("conflict");
      } catch (e) { return res("fail"); }
    }
    /** @param {string} t @param {any} id @param {any} fields @returns {Result} */
    function change(t, id, fields) {
      if (!on()) return res("off");
      if (booth()) return res("booth");
      if (CRISIS_OK.indexOf(t) < 0 && crisis()) return res("crisis");
      const wall = now();
      if (!timeOk(wall)) return res("clock");
      return commit(s => {
        const at = Math.max(wall, s.seen), op = Object.assign({ id, t, at }, fields), code = apply(s.model, op);
        if (code !== "ok") return { code };
        if (s.log.length >= MAX_LOG) return { code: "full" }; // dropping old ids would let them be replayed
        s.log.push(op);
        return { code, seen: at };
      });
    }

    /** the stored model with the time to judge it by: never earlier than the latest time seen; null = do not trust any time */
    function load() {
      if (!on() || booth()) return { status: "off", model: blank(), t: null, clock: "ok" };
      let s; try { if (!storage) throw new Error("no storage"); s = parse(storage.getItem(KEY)); }
      catch (e) { return { status: "unavailable", model: blank(), t: null, clock: "ok" }; }
      const wall = now();
      if (!timeOk(wall)) return { status: s.status, model: s.model, t: null, clock: "invalid" };
      // remember the later time, so that setting the clock back afterwards revives nothing
      if (s.status === "ok" && wall > s.seen) commit(c => ({ code: c.status === "ok" ? "ok" : "empty", seen: Math.max(wall, c.seen) }));
      return { status: s.status, model: s.model, t: Math.max(wall, s.seen), clock: wall < s.seen - SKEW ? "back" : "ok" };
    }
    function snapshot() {
      const { status, model, t, clock } = load(), m = model.member;
      const live = t !== null && memberLive(model, t), ended = t !== null && !!m && m.until <= t;
      const pack = t !== null && [...model.packages.values()].some(u => u > t);
      const membership = !m || t === null ? "none" : ended ? "expired" : m.cancelled ? "cancelled" : m.pastDue ? "past_due" : live ? "active" : "scheduled";
      return {
        on: on(), store: status, clock, credits: model.credits, membership,
        state: live ? "membership_active" : pack ? "package" : ended ? "membership_expired" : "free",
        until: m && t !== null ? m.until : null, renews: !!m && t !== null && !ended && !m.cancelled
      };
    }
    /** the free part is always open; in the crisis state nothing is locked (fortune-paid.js rule b) @param {any} rid @param {{paid: boolean}} q */
    function canRead(rid, q) {
      if (q && q.paid === false) return { ok: true, via: "free" };
      if (on() && crisis()) return { ok: true, via: "crisis" };
      const { model, t } = load(), via = idOk(rid) ? coverage(model, rid, t === null ? Infinity : t) : null;
      return { ok: !!via, via };
    }
    /** what a page may show. No offer: nothing has a price and no provider is connected (stub) */
    function display() {
      if (!on() || crisis()) return { badge: null, credits: null, offer: false };
      const s = snapshot();
      return { badge: s.state === "free" ? null : s.state, credits: s.credits, offer: false };
    }
    /** repair the latest time seen after the device clock was wrong; needs a trusted clock (the backend, later) @returns {Result} */
    function syncClock() {
      if (!on()) return res("off");
      if (!o.trustedNow) return res("not_connected");
      const t = o.trustedNow();
      return timeOk(t) ? commit(s => ({ code: s.status === "ok" ? "ok" : "empty", seen: t })) : res("clock");
    }
    /** STUB: no provider is connected and nothing has a price @param {any} [_kind] @returns {Result} */
    function requestPurchase(_kind) { return res(!on() ? "off" : crisis() ? "crisis" : "not_connected"); }

    return {
      snapshot, canRead, display, syncClock, requestPurchase,
      activate: (/** @type {any} */ op, /** @type {any} */ from, /** @type {any} */ until) => change("activate", op, { from, until }),
      renew: (/** @type {any} */ op, /** @type {any} */ until) => change("renew", op, { until }),
      cancel: (/** @type {any} */ op) => change("cancel", op, {}),
      pastDue: (/** @type {any} */ op) => change("past_due", op, {}),
      addPackage: (/** @type {any} */ op, /** @type {any} */ rid, /** @type {any} */ until) => change("package", op, { rid, until }),
      grant: (/** @type {any} */ op, /** @type {any} */ n) => change("grant", op, { n }),
      consume: (/** @type {any} */ op, /** @type {any} */ rid) => change("consume", op, { rid }),
      refund: (/** @type {any} */ op, /** @type {any} */ of) => change("refund", op, { of })
    };
  }
  return { KEY, SCHEMA, enabled, makeStore };
});
