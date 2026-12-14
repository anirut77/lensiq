/* lensiq-ai-chat.js — client of the two AI chat rooms (owner entries 116 + 117, slot S9; Worker: backend/src/ai/chat.js).
 *
 * INERT WHILE THE SWITCH IS OFF. The switch is off in this file (ON = false) and can only be turned on by the owner with
 * window.LENSIQ_AI_CHAT = true (lensiq-config.js; not there today). Dev mode (?dev=1 / LQUX) does NOT turn it on: real AI
 * is owner-only. While off, ask() answers {ok:false, off:true, reason:"off"} at once and makes no request of any kind
 * (no fetch, no LQAI, no consent screen). No page loads this file yet.
 *
 *   LQAIChat.on()                     -> boolean   the client switch
 *   LQAIChat.ask(room, input)         -> Promise of one of
 *        {ok:false, off:true, reason:"off"}            switch off (nothing sent)
 *        {ok:false, crisis:true, panel:"crisis"}       crisis signal on the device or from the Worker: open the crisis panel
 *                                                      (fakjai/fakjai-ui.js); nothing was sent to a model
 *        {ok:true, reply, exercise}                    the room's answer (exercise: "breathing" | "thanks3" | "letgo" | null)
 *        {ok:false, fallback:true, reason, message}    anything else (consent refused, limit, budget, not configured …):
 *                                                      the page keeps its fixed listening lines
 *     room  "fortune" (POST /v1/ai/fortune_chat) | "fakjai" (POST /v1/ai/fakjai_chat)
 *     input {lang?: "th"|"en"|"zh", messages: [{role: "user"|"assistant", text}], reading?: string (fortune only)}
 *   The crisis check runs HERE first (the site's crisis net window.LQCrisisNet, fortune-crisis-net.js); without the net
 *   the ฝากใจ room sends nothing (fail closed). The Worker checks again before any provider is chosen.
 *   Sending goes through LQAI.run (lensiq-ai.js: consent screen naming the real provider, Turnstile, tester code).
 * Tests: tests/unit/ai-chat-client.test.js.
 */
(function (root) {
  "use strict";
  /** @type {any} */
  var W = root;
  /** the client switch: OFF (owner-only) */
  var ON = false;
  var ROUTES = { fortune: "fortune_chat", fakjai: "fakjai_chat" };

  function on() { return ON === true || W.LENSIQ_AI_CHAT === true; }

  /** user-written strings of an input @param {any} input @returns {string[]} */
  function userTexts(input) {
    var out = /** @type {string[]} */ ([]);
    var ms = input && Array.isArray(input.messages) ? input.messages : [];
    for (var i = 0; i < ms.length; i++) if (ms[i] && ms[i].role !== "assistant" && typeof ms[i].text === "string") out.push(ms[i].text);
    if (input && typeof input.reading === "string") out.push(input.reading);
    return out;
  }

  /** @param {string} room @param {any} input */
  function ask(room, input) {
    if (!on()) return Promise.resolve({ ok: false, off: true, reason: "off" });
    var feature = Object.prototype.hasOwnProperty.call(ROUTES, room) ? /** @type {any} */ (ROUTES)[room] : null;
    if (!feature) return Promise.resolve({ ok: false, fallback: true, reason: "bad_request" });
    var net = W.LQCrisisNet;
    if (!net || typeof net.check !== "function") {
      if (room === "fakjai") return Promise.resolve({ ok: false, fallback: true, reason: "crisis_net_missing" });
    } else if (userTexts(input).some(function (t) { return !!net.check(t); })) {
      return Promise.resolve({ ok: false, crisis: true, panel: "crisis" });
    }
    // S20 / S20-A: the venting room's own AI consent gate (fakjai/fakjai-ai-stub.js aiAllowed: closed until the owner approves
    // a new AI consent text). FAIL-CLOSED: no gate loaded, a broken gate, a throwing gate or any answer but ok === true sends nothing.
    if (room === "fakjai") {
      var FJ = W.LQFakjaiAI, g = null;
      if (FJ && typeof FJ.aiAllowed === "function") {
        try { var st = null; try { st = W.localStorage; } catch (e) { st = null; } g = FJ.aiAllowed(st); } catch (e) { g = null; }
      }
      if (!g || g.ok !== true) return Promise.resolve({ ok: false, fallback: true, reason: (g && typeof g.reason === "string") ? g.reason : "consent_text_unset" });
    }
    var AI = W.LQAI;
    if (!AI || typeof AI.run !== "function") return Promise.resolve({ ok: false, fallback: true, reason: "disabled" });
    return Promise.resolve(AI.run(feature, input)).then(function (/** @type {any} */ r) {
      if (r && r.ok && r.json && typeof r.json.reply === "string") return { ok: true, reply: r.json.reply, exercise: r.json.exercise || null };
      if (r && r.reason === "crisis") return { ok: false, crisis: true, panel: "crisis" };
      return { ok: false, fallback: true, reason: (r && r.reason) || "provider_error", message: (r && r.message) || "" };
    });
  }

  var api = { on: on, ask: ask, ROUTES: ROUTES };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else W.LQAIChat = api;
})(typeof window !== "undefined" ? window : globalThis);
