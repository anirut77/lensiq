/* lensiq-pay-unlock.js — the unlock check ONLY (go-live T2, owner entry 204; g1c split). Loaded by pay/index.html (before lensiq-pay.js,
 * which re-exports it) and, with LENSIQ_FORTUNE_PAID on, by the lensiq-config.js loader on the reading pages. It holds no page text,
 * no amount, no ID and no PIN: only the switch read and the on-device unlock store (localStorage "lq-pay-unlock" with an expiry, and the
 * 16-character flags of used slips in "lq-pay-used"). No network call, no upload. Switch: LENSIQ_PAY_ON === true (lensiq-pay-config.js).
 * Browser: window.LQPayUnlock (and window.LQPay when lensiq-pay.js is not on the page) · Node: module.exports.
 *   enabled(win) / slipUnlockOn(win)   LENSIQ_PAY_ON === true / LENSIQ_PAY_SLIP_UNLOCK !== false
 *   makeStore({storage, now, hours, on, slip}) -> {isUnlocked, unlock, slipUnlock, revoke, expiresAt, methodOf}
 *   isUnlocked(id) / unlock(id, method, opt) / slipUnlock(id, hash)   the same on this page's localStorage and switches */
(function (root, factory) {
  const m = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = m;
  else { const g = /** @type {any} */ (root); g.LQPayUnlock = m; if (!g.LQPay) g.LQPay = m; }
})(typeof self !== "undefined" ? self : this, function (/** @type {any} */ root) {
  "use strict";
  const KEY = "lq-pay-unlock";
  const USED_KEY = "lq-pay-used";
  const USED_MAX = 200;
  const METHODS = ["slip", "staff"];

  /** @param {any} w */
  function enabled(w) { return !!w && w.LENSIQ_PAY_ON === true; }
  /** owner entry 202: a slip unlocks unless the owner sets LENSIQ_PAY_SLIP_UNLOCK = false @param {any} w */
  function slipUnlockOn(w) { return !!w && w.LENSIQ_PAY_SLIP_UNLOCK !== false; }
  /** 16-character lower-case flag of a sha-256 hex, or "" @param {any} h */
  const flagOf = h => (typeof h === "string" && /^[0-9a-f]{16,}$/i.test(h) ? h.slice(0, 16).toLowerCase() : "");
  const idOk = (/** @type {any} */ id) => typeof id === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/.test(id);
  const clampHours = (/** @type {any} */ h) => { const n = Number(h); return !(n > 0) || !Number.isFinite(n) ? 24 : Math.min(720, Math.max(1, n)); };

  /** @param {{storage?: any, now?: () => number, hours?: any, on?: () => boolean, slip?: () => boolean}} o */
  function makeStore(o) {
    const storage = o && o.storage, now = (o && o.now) || Date.now, on = (o && o.on) || (() => false), slipOn = (o && o.slip) || (() => true);
    const hours = () => clampHours(o && o.hours);
    function read() {
      try {
        const v = storage ? JSON.parse(storage.getItem(KEY) || "null") : null;
        return v && typeof v === "object" && !Array.isArray(v) ? v : {};
      } catch (e) { return {}; }
    }
    const live = (/** @type {any} */ e, /** @type {number} */ t) => !!e && typeof e === "object" && METHODS.indexOf(e.m) >= 0 && typeof e.exp === "number" && Number.isFinite(e.exp) && e.exp > t;
    function write(/** @type {any} */ map) { try { storage.setItem(KEY, JSON.stringify(map)); return true; } catch (e) { return false; } }
    /** used slip flags on this device (16-hex strings only); unreadable = empty @returns {string[]} */
    function readUsed() {
      try {
        const v = storage ? JSON.parse(storage.getItem(USED_KEY) || "[]") : [];
        return Array.isArray(v) ? v.filter(x => typeof x === "string" && /^[0-9a-f]{16}$/.test(x)) : [];
      } catch (e) { return []; }
    }
    function isUnlocked(/** @type {any} */ id) { return on() && idOk(id) && live(read()[id], now()); }
    function expiresAt(/** @type {any} */ id) { return isUnlocked(id) ? read()[id].exp : null; }
    function methodOf(/** @type {any} */ id) { return isUnlocked(id) ? read()[id].m : null; }
    /** @param {any} id @param {any} hash @returns {"ok"|"used"|"bad"|"off"|"fail"} */
    function slipUnlock(id, hash) {
      if (!on() || !slipOn()) return "off";
      const h = flagOf(hash);
      if (!idOk(id) || !h) return "bad";
      if (!storage) return "fail";
      const used = readUsed();
      if (used.indexOf(h) >= 0) return "used";
      const t = now(), cur = read(), map = /** @type {any} */ ({});
      for (const k of Object.keys(cur)) if (idOk(k) && live(cur[k], t)) map[k] = cur[k];
      for (const k of Object.keys(map)) if (map[k].h === h) return "used";
      used.push(h);
      try { storage.setItem(USED_KEY, JSON.stringify(used.slice(-USED_MAX))); } catch (e) { return "fail"; }
      map[id] = { m: "slip", at: t, exp: t + hours() * 3600 * 1000, h };
      return write(map) ? "ok" : "fail";
    }
    function unlock(/** @type {any} */ id, /** @type {any} */ method, /** @type {any} */ opt) {
      if (method === "slip") return slipUnlock(id, opt && opt.slipHash) === "ok";
      if (!on() || !storage || !idOk(id) || METHODS.indexOf(method) < 0) return false;
      const t = now(), cur = read(), map = /** @type {any} */ ({});
      for (const k of Object.keys(cur)) if (idOk(k) && live(cur[k], t)) map[k] = cur[k];
      map[id] = { m: method, at: t, exp: t + hours() * 3600 * 1000 };
      return write(map);
    }
    function revoke(/** @type {any} */ id) {
      if (!on() || !storage || !idOk(id)) return false;
      const map = read(); delete map[id]; return write(map);
    }
    return { isUnlocked, unlock, slipUnlock, revoke, expiresAt, methodOf };
  }
  function pageStore() {
    const g = /** @type {any} */ (root || {});
    let st = null; try { st = g.localStorage || null; } catch (e) { st = null; }
    return makeStore({ storage: st, hours: g.LENSIQ_PAY_UNLOCK_HOURS, on: () => enabled(g), slip: () => slipUnlockOn(g) });
  }
  /** @param {string} readingId */
  const isUnlocked = readingId => pageStore().isUnlocked(readingId);
  /** @param {string} readingId @param {string} method @param {{slipHash?: string}} [opt] */
  const unlock = (readingId, method, opt) => pageStore().unlock(readingId, method, opt);
  /** @param {string} readingId @param {string} hash */
  const slipUnlock = (readingId, hash) => pageStore().slipUnlock(readingId, hash);

  return { KEY, USED_KEY, enabled, slipUnlockOn, makeStore, isUnlocked, unlock, slipUnlock };
});
