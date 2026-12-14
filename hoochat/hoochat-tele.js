/* hoochat/hoochat-tele.js — the OPTIONAL privacy-first log for growing the v2 bank later (owner entry 146 item 4).
 *   TELE_ON = false: nothing is logged, nothing is written (the default; the owner turns it on, as with the module switch).
 *   On: one line per matched question, ON THIS DEVICE ONLY (localStorage "hc-tele", the last MAX lines): {d (the day), topic,
 *   intent, matched (true / false), band (high / mid / low / context / chip)}. Only id-like values are kept, so no message text
 *   can slip in through a field. The message text itself is kept ONLY when the person opted in ("hc-tele-text" = "1"; no screen
 *   offers that yet: the wording is an owner decision). Nothing is ever sent: no network code here, and the page's CSP has
 *   connect-src 'none'. deleteAll() (hoochat-store.js) removes both keys with every other hc-* key.
 * Tests: tests/unit/hoochat-s28b-1214.test.js (P1). */
(function (root) {
  "use strict";
  var TELE_ON = false;
  var KEY = "hc-tele", OPT = "hc-tele-text", MAX = 500, TEXT_MAX = 300;
  var BANDS = ["high", "mid", "low", "context", "chip", "none"];
  var idOf = function (v) { var s = String(v == null ? "" : v).toLowerCase(); return /^[a-z0-9@][a-z0-9_.@-]{0,47}$/.test(s) ? s : "?"; };
  var dayOf = function (ms) { var d = new Date(ms); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

  /** @param {{local?: any, on?: boolean, now?: () => number}} [o] */
  function create(o) {
    o = o || {};
    var local = "local" in o ? o.local : (function () { try { return root.localStorage; } catch (e) { return null; } })();
    var now = o.now || function () { return Date.now(); };
    var isOn = function () { return (o.on === true || TELE_ON === true) && !!local; };
    var read = function () { try { var v = JSON.parse(local.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
    var textOk = function () { try { return local.getItem(OPT) === "1"; } catch (e) { return false; } };
    return {
      on: isOn,
      /** @param {{topic?: any, intent?: any, matched?: any, band?: any}} ev @param {string} [text] kept only after the opt-in */
      log: function (ev, text) {
        if (!isOn() || !ev) return false;
        var line = { d: dayOf(now()), topic: idOf(ev.topic), intent: idOf(ev.intent), matched: ev.matched === true, band: BANDS.indexOf(ev.band) >= 0 ? ev.band : "none" };
        if (typeof text === "string" && text && textOk()) /** @type {any} */ (line).text = text.slice(0, TEXT_MAX);
        var all = read(); all.push(line);
        try { local.setItem(KEY, JSON.stringify(all.slice(-MAX))); return true; } catch (e) { return false; }
      },
      list: function () { return isOn() ? read() : []; },
      /** the person's own choice to include message text (no screen offers it yet) @param {boolean} yes */
      setTextOptIn: function (yes) { try { if (yes === true) local.setItem(OPT, "1"); else local.removeItem(OPT); } catch (e) { /* blocked */ } },
      clear: function () { try { local.removeItem(KEY); local.removeItem(OPT); } catch (e) { /* blocked */ } }
    };
  }

  var api = { TELE_ON: TELE_ON, KEY: KEY, OPT: OPT, MAX: MAX, create: create };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LQHooTele = api;
})(typeof window !== "undefined" ? window : globalThis);
