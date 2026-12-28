/* lensiq-pay-unlock.js — the unlock check ONLY (go-live T2, owner entry 204; g1c split). Loaded by pay/index.html (before lensiq-pay.js,
 * which re-exports it) and, with LENSIQ_FORTUNE_PAID on, by the lensiq-config.js loader on the reading pages. It holds no page text,
 * no amount, no ID and no PIN: only the switch read and the on-device unlock store (localStorage "lq-pay-unlock" with an expiry, and the
 * 16-character flags of used slips in "lq-pay-used"). No network call, no upload. Switch: LENSIQ_PAY_ON === true (lensiq-pay-config.js).
 * Browser: window.LQPayUnlock (and window.LQPay when lensiq-pay.js is not on the page) · Node: module.exports.
 *   enabled(win) / slipUnlockOn(win)   LENSIQ_PAY_ON === true / LENSIQ_PAY_SLIP_UNLOCK !== false
 *   makeStore({storage, now, hours, on, slip}) -> {isUnlocked, unlock, slipUnlock, revoke, expiresAt, methodOf}
 *   isUnlocked(id) / unlock(id, method, opt) / slipUnlock(id, hash)   the same on this page's localStorage and switches
 * Booth (golive G3, 2026-12-25; tests/unit/golive-g3-1225.test.js): on a shared device (the FortuneAI.sharedDevice() rule) an unlock
 * ends with the customer, not after 24 h: idleMs after the last use on ANY booth tab (reading or pay tab; the time is kept in
 * "lq-pay-seen", written only while something is unlocked), at the next load or touch after that, or at once when the person
 * presses "again / next person" or leaves kiosk mode. "lq-pay-used" stays: one slip = one unlock on this device (entry 202). A
 * personal device keeps its unlock for LENSIQ_PAY_UNLOCK_HOURS; there nothing here writes, removes or sets a timer.
 *   atBooth(win) / boothIdleMs(win)    the shared-device rule / LENSIQ_BOOTH_IDLE_MS (same rule as lensiq-booth-idle.js, 60 s)
 *   makeBooth({storage, now, idle, on}) -> {touch, check, end}, each true when it ended an unlock · endCustomer()   end it now
 *   window event "lq-pay-cleared"      an unlock was ended on this page (pay.js draws the start again) */
(function (root, factory) {
  const m = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = m;
  else { const g = /** @type {any} */ (root); g.LQPayUnlock = m; if (!g.LQPay) g.LQPay = m; }
})(typeof self !== "undefined" ? self : this, function (/** @type {any} */ root) {
  "use strict";
  const KEY = "lq-pay-unlock";
  const USED_KEY = "lq-pay-used";
  const SEEN_KEY = "lq-pay-seen";
  /** which readings a bought package was used on (owner entry 214: single-topic = its one reading, bundle-3 / tourist = up to three) */
  const PICKS_KEY = "lq-pay-picks";
  const PICK_LIMIT = /** @type {Record<string, number>} */ ({ "single-topic": 1, "bundle-3": 3, tourist: 3 });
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
    /** the picks of one package, valid only for the unlock they were made under (a new purchase starts again) @param {string} plan @returns {string[]} */
    function picksOf(plan) {
      if (!PICK_LIMIT[plan] || !isUnlocked(plan)) return [];
      try {
        const v = JSON.parse(storage.getItem(PICKS_KEY) || "null"), e = v && v[plan];
        return e && e.at === read()[plan].at && Array.isArray(e.ids) ? e.ids.filter((/** @type {any} */ x) => typeof x === "string" && /^[a-z0-9]{1,20}$/.test(x)).slice(0, PICK_LIMIT[plan]) : [];
      } catch (e) { return []; }
    }
    /** how many readings this package can still open @param {string} plan */
    function picksLeft(plan) { return PICK_LIMIT[plan] && isUnlocked(plan) ? PICK_LIMIT[plan] - picksOf(plan).length : 0; }
    /** use the package on one reading page @param {string} plan @param {any} page @returns {"ok"|"dup"|"full"|"locked"|"bad"|"fail"} */
    function pick(plan, page) {
      if (!PICK_LIMIT[plan] || typeof page !== "string" || !/^[a-z0-9]{1,20}$/.test(page)) return "bad";
      if (!isUnlocked(plan) || !storage) return "locked";
      const ids = picksOf(plan);
      if (ids.indexOf(page) >= 0) return "dup";
      if (ids.length >= PICK_LIMIT[plan]) return "full";
      try {
        const all = JSON.parse(storage.getItem(PICKS_KEY) || "null") || {};
        all[plan] = { at: read()[plan].at, ids: ids.concat(page) };
        storage.setItem(PICKS_KEY, JSON.stringify(all)); return "ok";
      } catch (e) { return "fail"; }
    }
    /** is this reading page open through a package? @param {any} page */
    function isPicked(page) { return Object.keys(PICK_LIMIT).some(k => picksOf(k).indexOf(page) >= 0); }
    return { isUnlocked, unlock, slipUnlock, revoke, expiresAt, methodOf, picksOf, picksLeft, pick, isPicked };
  }
  function pageStore() {
    const g = /** @type {any} */ (root || {});
    let st = null; try { st = g.localStorage || null; } catch (e) { st = null; }
    return makeStore({ storage: st, hours: g.LENSIQ_PAY_UNLOCK_HOURS, on: () => enabled(g), slip: () => slipUnlockOn(g) });
  }

  /* ---------------- booth: the unlock ends with the customer ---------------- */
  const BOOTH = /[?&](?:kiosk|booth)(?:[=&#]|$)/;
  /** the same rule as FortuneAI.sharedDevice() (unknown = shared) @param {any} w */
  function atBooth(w) {
    try {
      const b = w.document && w.document.body;
      return w.LENSIQ_SHARED_DEVICE === true || BOOTH.test(String((w.location && w.location.search) || "")) || /(?:^|\s)[a-z]{2}-kiosk(?:\s|$)/.test(String((b && b.className) || ""));
    } catch (e) { return true; }
  }
  /** @param {any} w */
  function boothIdleMs(w) { const v = Number(w.LENSIQ_BOOTH_IDLE_MS); return isFinite(v) && v >= 2000 ? v : 60000; }
  /** @param {{storage: any, now?: () => number, idle: () => number, on: () => boolean}} o */
  function makeBooth(o) {
    const st = o.storage, now = o.now || Date.now;
    const raw = () => { try { return st ? st.getItem(KEY) : null; } catch (e) { return null; } };
    /** last use on any booth tab: the last touch, or the unlock itself @param {string} v */
    function last(v) {
      let t = 0;
      try { t = Number(st.getItem(SEEN_KEY)) || 0; } catch (e) { /* none */ }
      try { for (const e of Object.values(JSON.parse(v))) if (e && typeof e.at === "number" && e.at > t) t = e.at; } catch (e) { /* unreadable = old */ }
      return t;
    }
    function end() {
      if (!o.on() || raw() === null) return false;
      try { st.removeItem(KEY); st.removeItem(SEEN_KEY); st.removeItem(PICKS_KEY); return true; } catch (e) { return false; }
    }
    // Math.abs: a clock that was set back must not keep an unlock
    function check() { const v = o.on() ? raw() : null; return v !== null && Math.abs(now() - last(v)) >= o.idle() ? end() : false; }
    function touch() {
      if (check()) return true;
      if (o.on() && raw() !== null) try { st.setItem(SEEN_KEY, String(now())); } catch (e) { /* the unlock then ends earlier */ }
      return false;
    }
    return { touch, check, end };
  }
  /** wire it to this page @param {any} w @returns {{check: () => void, end: () => void}} */
  function startBooth(w) {
    let st = null; try { st = w.localStorage || null; } catch (e) { st = null; }
    const on = () => enabled(w) && atBooth(w);
    const B = makeBooth({ storage: st, idle: () => boothIdleMs(w), on });
    const tell = (/** @type {boolean} */ ended) => { if (ended) try { w.dispatchEvent(new w.Event("lq-pay-cleared")); } catch (e) { /* no events */ } };
    const check = () => tell(B.check()), end = () => tell(B.end());
    let used = 0, timer = 0;
    // every page calls FortuneAI.clearSharedTick() when a reading ends: right after a person's own touch it is "again / next person" or the
    // kiosk button; without one it is the page's idle reset, and then only check() decides (the customer may be at the pay tab)
    function hook() {
      const F = w.FortuneAI, f = F && F.clearSharedTick;
      if (typeof f !== "function" || f.lqPay) return;
      const g = function () { const r = f.apply(F, arguments); if (Date.now() - used < 1500) end(); return r; };
      g.lqPay = true; F.clearSharedTick = g;
    }
    function arm() { if (on() && !timer) timer = w.setInterval(check, 1000); }
    const onUse = (/** @type {any} */ e) => { if (!e || !e.isTrusted || !on()) return; used = Date.now(); arm(); hook(); tell(B.touch()); };
    for (const ev of ["pointerdown", "keydown", "wheel", "touchstart", "input"]) w.document.addEventListener(ev, onUse, { passive: true, capture: true });
    // tarot and the four lifecal pages: their "next person" button does not drop the consent tick, so hook() does not see it
    w.document.addEventListener("click", (/** @type {any} */ e) => { if (e.isTrusted && e.target && e.target.closest && e.target.closest("#trAgain, #lcAgain")) end(); }, true);
    for (const ev of ["focus", "pageshow"]) w.addEventListener(ev, check);
    arm(); check();
    // booth language switch (B1): its own small file, only here (booth + pay switch on); the pay page is one folder down
    if (on()) try {
      const s = w.document.createElement("script"); s.src = (/\/pay\//.test(String(w.location.pathname)) ? "../" : "") + "booth-lang.js?v=1";
      w.document.head.appendChild(s);
    } catch (e) { /* no switcher */ }
    return { check, end };
  }
  const booth = root && root.document && typeof root.addEventListener === "function" ? startBooth(root) : null;
  /** the customer is done (a booth's end / next-person action); nothing on a personal device */
  const endCustomer = () => { if (booth) booth.end(); };

  /** @param {string} readingId */
  const isUnlocked = readingId => { if (booth) booth.check(); return pageStore().isUnlocked(readingId); };
  /** @param {string} readingId @param {string} method @param {{slipHash?: string}} [opt] */
  const unlock = (readingId, method, opt) => pageStore().unlock(readingId, method, opt);
  /** @param {string} readingId @param {string} hash */
  const slipUnlock = (readingId, hash) => pageStore().slipUnlock(readingId, hash);
  /** @param {string} plan @param {string} page */
  const pick = (plan, page) => pageStore().pick(plan, page);
  /** @param {string} plan */
  const picksLeft = plan => pageStore().picksLeft(plan);
  /** @param {string} page */
  const isPicked = page => { if (booth) booth.check(); return pageStore().isPicked(page); };

  return { KEY, USED_KEY, PICKS_KEY, PICK_LIMIT, pick, picksLeft, isPicked, enabled, slipUnlockOn, makeStore, isUnlocked, unlock, slipUnlock, atBooth, boothIdleMs, makeBooth, endCustomer };
});
