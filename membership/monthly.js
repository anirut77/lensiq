/* membership/monthly.js — monthly member: who may open a paid reading, as pure functions. SWITCHED OFF (switch LENSIQ_MEMBER_ON,
 * default false), loaded by no page, not published. Design: docs/MEMBER-MONTHLY.md. Locked test: tests/unit/member-monthly-1227.test.js.
 * Browser: window.LQMemberMonthly · Node: module.exports. No network, no storage, no clock of its own (the caller passes `now`),
 * no price (monthlyPrice reads the owner values through lensiq-rates.js), no page text. All times are milliseconds.
 * Record: {from, until, cancelled, pastDue}, the paid period; active iff from <= now < until. */
(function (root, factory) {
  const m = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = m;
  else /** @type {any} */ (root).LQMemberMonthly = m;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const SWITCH = "LENSIQ_MEMBER_ON";
  const DAY = 86400000, BKK = 7 * 3600000;
  const MAX_TERM_DAYS = 400;
  const MAX_SPAN = 3660 * DAY; // sanity bound on one record (a chain of renewals can be long)
  /** @typedef {{from: number, until: number, cancelled: boolean, pastDue: boolean}} Rec */

  /** only a literal true turns it on @param {any} w */
  const enabled = w => !!w && w[SWITCH] === true;
  /** @param {any} v */
  const timeOk = v => typeof v === "number" && Number.isFinite(v) && v > 0;
  /** a usable record or null @param {any} r @returns {Rec|null} */
  function normalise(r) {
    if (!r || typeof r !== "object" || !timeOk(r.from) || !timeOk(r.until) || r.until <= r.from || r.until - r.from > MAX_SPAN) return null;
    if (typeof r.cancelled !== "boolean" || typeof r.pastDue !== "boolean") return null;
    return { from: r.from, until: r.until, cancelled: r.cancelled, pastDue: r.pastDue };
  }
  /** state of a record at `now`. active is true for active / cancelled / past_due inside the period, never at or after until
   *  @param {any} r @param {any} now */
  function entitlement(r, now) {
    const c = normalise(r);
    if (!c || !timeOk(now)) return { state: "none", active: false, until: null };
    if (now < c.from) return { state: "scheduled", active: false, until: c.until };
    if (now >= c.until) return { state: "expired", active: false, until: c.until };
    return { state: c.cancelled ? "cancelled" : c.pastDue ? "past_due" : "active", active: true, until: c.until };
  }
  /** whole days left, rounded up, while active; else 0 @param {any} r @param {any} now */
  function daysLeft(r, now) {
    const e = entitlement(r, now);
    return e.active ? Math.ceil((/** @type {number} */ (e.until) - now) / DAY) : 0;
  }
  /** n calendar months later in Asia/Bangkok (UTC+7, no daylight saving); a day that does not exist is clamped to the last day of
   *  that month; the time of day is kept. null for a bad time or n outside 1..12 @param {any} ms @param {any} n */
  function addMonths(ms, n) {
    if (!timeOk(ms) || !Number.isInteger(n) || n < 1 || n > 12) return null;
    const d = new Date(ms + BKK);
    const y = d.getUTCFullYear(), mo = d.getUTCMonth() + n, day = d.getUTCDate();
    const last = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
    const t = Date.UTC(y, mo, Math.min(day, last), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds());
    return t - BKK;
  }
  /** a first period paid at `paidAt` @param {any} paidAt @param {any} [months] @returns {Rec|null} */
  function joinTerm(paidAt, months) {
    const until = addMonths(paidAt, months == null ? 1 : months);
    return until === null ? null : { from: paidAt, until, cancelled: false, pastDue: false };
  }
  /** the record after a paid renewal: before the end it continues from until (no gap, no overlap), after the end a new period
   *  starts when it was paid. A cancelled record is never renewed. At most about a year paid ahead.
   *  @param {any} r @param {any} paidAt @param {any} [months] @returns {Rec|null} */
  function renewTerm(r, paidAt, months) {
    const c = normalise(r);
    if (!c || !timeOk(paidAt) || c.cancelled) return null;
    const m = months == null ? 1 : months;
    if (paidAt < c.until) {
      const until = addMonths(c.until, m);
      return until === null || until - paidAt > MAX_TERM_DAYS * DAY ? null : { from: c.from, until, cancelled: false, pastDue: false };
    }
    return joinTerm(paidAt, m);
  }
  /** `win` and `q` are as in canOpen @param {any} q */
  function memberCovers(q) {
    return enabled(q.win) && q.booth !== true && entitlement(q.rec, q.now).active && typeof q.rid === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/.test(q.rid);
  }
  /** may this paid reading be opened? {ok, via}: via is free / crisis / unlock / member / null. With the switch OFF the member
   *  path does not exist. @param {{win?: any, now?: any, rec?: any, rid?: any, paid?: any, unlocked?: any, crisis?: any, booth?: any}} q */
  function canOpen(q) {
    q = q || {};
    if (q.paid === false) return { ok: true, via: "free" };
    if (q.crisis === true) return { ok: true, via: "crisis" };
    if (q.unlocked === true) return { ok: true, via: "unlock" };
    if (memberCovers(q)) return { ok: true, via: "member" };
    return { ok: false, via: null };
  }
  /** is a bundle-3 / tourist / single-topic pick spent on this reading? Not while a membership covers it; every other case is
   *  as before @param {any} q */
  function consumesPick(q) {
    q = q || {};
    if (q.paid === false || q.crisis === true) return true;
    return !memberCovers(q);
  }
  /** the Worker's subscriptions row (seconds) -> a record (ms); only a monthly period of a plan the owner named counts
   *  @param {any} row @param {any} planIds @returns {Rec|null} */
  function fromSubscriptionRow(row, planIds) {
    if (!row || typeof row !== "object" || !Array.isArray(planIds) || planIds.indexOf(row.plan_id) < 0 || row.period !== "month") return null;
    if (["active", "cancelled", "past_due"].indexOf(row.status) < 0) return null;
    const s = row.current_period_start, e = row.current_period_end;
    if (!Number.isInteger(s) || !Number.isInteger(e)) return null;
    return normalise({ from: s * 1000, until: e * 1000, cancelled: row.status === "cancelled", pastDue: row.status === "past_due" });
  }
  /** what a page may show; off = nothing @param {any} win @param {any} r @param {any} now */
  function snapshot(win, r, now) {
    if (!enabled(win)) return { on: false, state: "off", active: false, until: null, daysLeft: 0, renews: false };
    const e = entitlement(r, now);
    return { on: true, state: e.state, active: e.active, until: e.until, daysLeft: daysLeft(r, now), renews: e.state === "active" || e.state === "past_due" };
  }
  /** the monthly price from the owner values only: a number when the table key is enabled AND the owner gave a usable amount, else
   *  null ("price not set") @param {any} rates lensiq-rates.js @param {any} win */
  function monthlyPrice(rates, win) {
    if (!rates || !rates.PACKAGES || !rates.PACKAGES.membership || rates.PACKAGES.membership.enabled !== true || typeof rates.price !== "function") return null;
    const p = rates.price("membership", win);
    return typeof p === "number" && Number.isFinite(p) && p > 0 ? p : null;
  }
  return { SWITCH, MAX_TERM_DAYS, enabled, normalise, entitlement, daysLeft, addMonths, joinTerm, renewTerm, canOpen, consumesPick, fromSubscriptionRow, snapshot, monthlyPrice };
});
