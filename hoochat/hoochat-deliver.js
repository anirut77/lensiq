/* hoochat/hoochat-deliver.js — human-like delivery of a หมอฮู้ reply (owner entry 146 item 3), for bank, v2, mock AND AI replies alike.
 *   typing line "หมอฮู้กำลังดูดวง…" 600-1000 ms (the owner's 0.6-1.2 s, cut at 1 s so the first text is visible within ~1 s);
 *   the reply split into bubbles; each bubble types out at 35-45 characters per second (a character = a Thai consonant with its
 *   marks and sara am, so a mark is never shown alone); 400-800 ms between bubbles (the typing line shows again in the pause);
 *   the whole reply capped at 7 s (then the rest at once); a tap shows everything; prefers-reduced-motion = everything at once.
 * plan() and frame() are PURE (randomness injected: o.rand); player() drives frames with an injected clock {now, setTimeout,
 * clearTimeout}, so the unit tests are deterministic. No DOM here (hoochat-ui.js draws the frames), no network.
 * Tests: tests/unit/hoochat-s28b-1214.test.js (D1-D3). */
(function (root) {
  "use strict";
  var TIMING = { typing: [600, 1000], cps: [35, 45], gap: [400, 800], cap: 7000, tick: 40 };
  /** Thai marks that belong to the character before them (above / below vowels, tone marks, sara am) */
  var JOIN = /[\u0E31\u0E33-\u0E3A\u0E47-\u0E4E\u0300-\u036F\uFE0F\u200D]/;

  /** the visible characters of a text: a base character with its marks; surrogate pairs kept whole @param {any} s @returns {string[]} */
  function clusters(s) {
    var out = [], t = String(s == null ? "" : s);
    for (var i = 0; i < t.length;) {
      var cp = t.codePointAt(i), ch = String.fromCodePoint(/** @type {number} */ (cp));
      i += ch.length;
      if (out.length && JOIN.test(ch)) out[out.length - 1] += ch; else out.push(ch);
    }
    return out;
  }

  /**
   * The bubbles of an answer layout. A v2 answer brings its own bubbles (+ ask-back); any other layout (bank row, mock, AI, fixed)
   * becomes: key sentence, each paragraph, "ลองทำ: …", the closing line. The title and category stay as the card's header.
   * @param {any} L the layout (hoochat-core.js parseLayout, or a v2 layout with bubbles) @param {{tryLabel?: string}} [o]
   * @returns {{text: string, kind: string, chips?: string[]}[]}
   */
  function splitBubbles(L, o) {
    if (!L || typeof L !== "object") return [];
    var out = [];
    var add = function (/** @type {any} */ t, /** @type {string} */ kind) { var s = String(t == null ? "" : t).trim(); if (s) out.push({ text: s, kind: kind }); };
    if (Array.isArray(L.bubbles) && L.bubbles.length) L.bubbles.forEach(function (b) { add(b, "text"); });
    else {
      add(L.key, "key");
      (L.paras || []).forEach(function (p) { add(p, "text"); });
      if (L.tryThis) add((o && o.tryLabel ? o.tryLabel + ": " : "") + L.tryThis, "try");
      add(L.end, "end");
    }
    if (L.ask && typeof L.ask.q === "string" && L.ask.q.trim()) out.push({ text: L.ask.q.trim(), kind: "ask", chips: (L.ask.chips || []).slice(0, 3) });
    return out;
  }

  var span = function (r, a) { return Math.round(a[0] + Math.min(0.999999, Math.max(0, r)) * (a[1] - a[0])); };
  /**
   * The timeline of a reply (ms from the moment it arrives). Pure: the same bubbles and the same rand give the same plan.
   * @param {{text: string}[]} bubbles @param {{rand?: () => number, reduced?: boolean}} [o]
   * @returns {{typing: number, items: {start: number, end: number, n: number, cps: number}[], total: number, capAt: number, reduced: boolean}}
   */
  function plan(bubbles, o) {
    o = o || {};
    var rand = typeof o.rand === "function" ? o.rand : Math.random;
    var B = Array.isArray(bubbles) ? bubbles : [];
    if (o.reduced === true || !B.length) {
      return { typing: 0, items: B.map(function (b) { return { start: 0, end: 0, n: clusters(b.text).length, cps: 0 }; }), total: 0, capAt: 0, reduced: true };
    }
    var t = span(rand(), TIMING.typing), typing = t, items = [];
    B.forEach(function (b, i) {
      if (i) t += span(rand(), TIMING.gap);
      var n = clusters(b.text).length, cps = TIMING.cps[0] + Math.round(Math.min(0.999999, Math.max(0, rand())) * (TIMING.cps[1] - TIMING.cps[0]));
      var start = t, end = start + Math.round(n / cps * 1000);
      items.push({ start: start, end: end, n: n, cps: cps });
      t = end;
    });
    return { typing: typing, items: items, total: t, capAt: Math.min(t, TIMING.cap), reduced: false };
  }

  /**
   * What shows at time t: the typing line, the number of characters of each bubble, done. o.all = the person tapped.
   * @param {ReturnType<typeof plan>} p @param {number} t @param {{all?: boolean}} [o]
   * @returns {{typing: boolean, shown: number[], done: boolean}}
   */
  function frame(p, t, o) {
    if ((o && o.all) || p.reduced || t >= p.capAt) return { typing: false, shown: p.items.map(function (it) { return it.n; }), done: true };
    var shown = p.items.map(function (it) {
      if (t < it.start) return 0;
      if (t >= it.end) return it.n;
      return Math.min(it.n, Math.max(1, Math.floor((t - it.start) * it.cps / 1000)));
    });
    var typing = p.items.some(function (it) { return t < it.start; }) && !p.items.some(function (it) { return t >= it.start && t < it.end; });
    return { typing: typing, shown: shown, done: false };
  }

  /**
   * Drive the frames of one reply. onFrame gets every frame (the last one has done: true); skip() shows everything at once;
   * stop() ends without a last frame. done resolves when the reply is fully shown or stopped.
   * @param {{bubbles: {text: string}[], plan: ReturnType<typeof plan>, clock?: any, onFrame: (f: any) => void}} o
   */
  function player(o) {
    var C = o.clock || { now: function () { return Date.now(); }, setTimeout: function (f, ms) { return setTimeout(f, ms); }, clearTimeout: function (id) { clearTimeout(id); } };
    var t0 = C.now(), timer = null, over = false, resolve = function () { /* set below */ };
    var done = new Promise(function (r) { resolve = r; });
    var end = function () { over = true; if (timer != null) C.clearTimeout(timer); timer = null; resolve(); };
    var step = function (all) {
      if (over) return;
      var f = frame(o.plan, C.now() - t0, { all: all === true });
      o.onFrame(f);
      if (f.done) { end(); return; }
      timer = C.setTimeout(function () { timer = null; step(false); }, TIMING.tick);
    };
    step(false);
    return { skip: function () { if (!over) step(true); }, stop: end, done: done, isDone: function () { return over; } };
  }

  var api = { TIMING: TIMING, clusters: clusters, splitBubbles: splitBubbles, plan: plan, frame: frame, player: player };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LQHooDeliver = api;
})(typeof window !== "undefined" ? window : globalThis);
