// lensiq-busy.js: comments are in docs/BUSY-NOTES.md (moved word for word for page weight, S1; JSDoc types kept; no code changed)
(function (root) {
  "use strict";
  var GUARD_MS = 400, HOLD_MS = 1500, CAM_MS = 3000;
  var BTN = "button, [role=button], .btn, input[type=button], input[type=submit], input[type=reset]";
  var TOGGLE = ".tab, .chip, [role=tab], [role=switch], [role=checkbox], [role=radio], " +
    "[role=menuitem], [role=menuitemcheckbox], [role=menuitemradio], [aria-expanded], [aria-pressed], [aria-selected]";
  var NEVER = "a[href^='tel:'], .lq-call-btn, [data-lq-repeat]";
  var NO_TIME_GUARD = "[type=submit], button:not([type])";
  var busy = typeof WeakSet === "function" ? new WeakSet() : null;

  function isBusy(el) { return !!(el && busy && busy.has(el)); }
  function setBusy(el, on) {
    if (!el || !busy) return;
    if (on) {
      busy.add(el);
      el.__lqBusyPrev = el.getAttribute("aria-busy");
      el.setAttribute("aria-busy", "true");
    } else {
      busy.delete(el);
      if (el.__lqBusyPrev == null) el.removeAttribute("aria-busy"); else el.setAttribute("aria-busy", el.__lqBusyPrev);
      el.__lqBusyPrev = null;
    }
  }
  var pending = typeof WeakSet === "function" ? new WeakSet() : null;
  function run(el, fn, self, args, owner) {
    owner = owner || el;
    if (isBusy(el) || (owner && pending && pending.has(owner))) return undefined;
    var r = fn.apply(self, args || []);
    if (!r || typeof r.then !== "function") return r;
    if (owner && pending) pending.add(owner);
    setBusy(el, true);
    var done = function () { if (owner && pending) pending.delete(owner); setBusy(el, false); };
    r.then(done, done);
    return r;
  }
  function busyEl(ev) {
    var t = ev && ev.currentTarget && ev.currentTarget.nodeType === 1 ? ev.currentTarget : null;
    if (t && t.tagName === "FORM") return ev.submitter || t.querySelector("button[type=submit], input[type=submit], button:not([type])");
    return t;
  }
  function wrap(fn) {
    /** @this {any} @param {any} ev */
    return function (ev) {
      var owner = ev && ev.currentTarget && ev.currentTarget.nodeType === 1 ? ev.currentTarget : null;
      if (owner && pending && pending.has(owner)) { if (ev.preventDefault) ev.preventDefault(); return undefined; }
      return run(busyEl(ev), fn, this, arguments, owner);
    };
  }
  var api = { wrap: wrap, run: function (el, fn) { return run(el, fn, el, [], el); }, isBusy: isBusy, GUARD_MS: GUARD_MS };

  if (typeof document !== "undefined" && document.addEventListener) {
    var last = typeof WeakMap === "function" ? new WeakMap() : null;
    var HR = typeof performance !== "undefined" && typeof performance.now === "function";
    var clock = function () { return HR ? performance.now() : Date.now(); };
    /** the element a click landed on (a text node gives its parent) @param {any} x @returns {any} */
    var elOf = function (x) { return x && x.nodeType === 1 ? x : x && x.parentElement; };
    var closest = function (t, sel) { return t && t.closest ? t.closest(sel) : null; };
    var STALL_MS = 150, beat = 0, beatEnd = 0, beating = false, gapA = 0, gapB = -1e9;
    var pulse = function () {
      var t = clock();
      if (t - beat > STALL_MS) { gapA = beat; gapB = t; }
      beat = t;
      if (t < beatEnd) setTimeout(pulse, 50); else beating = false;
    };
    var watch = function () {
      beatEnd = Math.max(beatEnd, clock() + GUARD_MS);
      if (!beating) { beating = true; beat = clock(); setTimeout(pulse, 50); }
    };
    root.addEventListener("click", function (ev) {
      var t = elOf(ev.target);
      if (!t) return;
      for (var p = t; p && p.nodeType === 1; p = p.parentElement) {
        if (isBusy(p)) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
      }
      if (!ev.isTrusted || !last) return;
      var b = closest(t, BTN);
      if (!b || closest(t, NEVER) || b.matches(TOGGLE)) return;
      if (b.matches(NO_TIME_GUARD) && b.form) return;
      var now = clock(), made = typeof ev.timeStamp === "number" && ev.timeStamp > 0 && HR ? ev.timeStamp : now;
      var rec = last.get(b);
      if (rec && rec.shown && now - made < 30) {
        var m = now - beat > STALL_MS ? beat : made >= gapB && made - gapB < 50 ? gapA : made;
        if (m >= rec.t && m < made) made = m;
      }
      if (rec && ((!rec.shown && now - rec.t < HOLD_MS) || made - rec.t < GUARD_MS)) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
      last.set(b, { t: now, shown: false, tap: ev });
    }, true);
    root.addEventListener("click", function (ev) {
      if (!ev.isTrusted || !last) return;
      var b = closest(elOf(ev.target), BTN), rec = b && last.get(b);
      if (!rec || rec.tap !== ev) return;
      rec.tap = null; rec.t = clock();
      var shown = function () { rec.t = clock(); rec.shown = true; watch(); };
      if (typeof requestAnimationFrame === "function") requestAnimationFrame(function () { setTimeout(shown, 0); }); else shown();
    });
    document.addEventListener("touchstart", function () {}, { passive: true });
    var lastTap = null, lastTapAt = 0;
    root.addEventListener("click", function (ev) {
      if (!ev.isTrusted) return;
      var t = elOf(ev.target);
      var b = closest(t, BTN);
      if (b && !closest(t, NEVER)) { lastTap = b; lastTapAt = Date.now(); }
    }, true);
    var md = root.navigator && root.navigator.mediaDevices;
    if (md && typeof md.getUserMedia === "function") {
      var gum = md.getUserMedia;
      /** @param {MediaStreamConstraints} [c] */
      md.getUserMedia = function (c) {
        var p = gum.call(md, c);
        var b = lastTap;
        if (b && b.isConnected && Date.now() - lastTapAt < CAM_MS && !isBusy(b) && p && typeof p.then === "function") {
          lastTap = null;
          setBusy(b, true);
          var done = function () { setBusy(b, false); };
          p.then(done, done);
        }
        return p;
      };
    }
  }

  root.LQBusy = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
