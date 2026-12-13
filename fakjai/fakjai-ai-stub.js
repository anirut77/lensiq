/* fakjai/fakjai-ai-stub.js — ฝากใจ AI connector: a STUB (owner entry 115: no real AI call until the owner approves the cost
 * and the data handling). It never contacts any service: no provider, no key, no address and no network code at all.
 * Interface (agreed with slot S9, whose Worker client will replace this file's reply later):
 *   async reply(text, {state, lang}) -> {text, crisis, imminent, stage, source}
 * The crisis check runs HERE, on the device, before anything else (fakjai-chat.js -> the site's crisis net): a real
 * connector must keep that order, so crisis text never goes to a model. The stub answers with a fixed listening line.
 * Tests: tests/unit/fakjai-logic.test.js (never touches the network; replies only from the fixed set). */
(function (root) {
  "use strict";
  const CH = typeof module !== "undefined" && module.exports && typeof require === "function" ? require("./fakjai-chat.js") : null;
  /** @returns {any} */
  const Chat = () => CH || /** @type {any} */ (root).LQFakjaiChat;
  /** no AI is connected (owner approval needed) */
  const ENABLED = false;
  const PROVIDER = null;
  /** @param {string} text @param {{state?: any, lang?: string}} [o] */
  function replySync(text, o) {
    const state = (o && o.state) || Chat().create();
    const r = Chat().next(state, String(text == null ? "" : text), o && o.lang);
    return { text: r.reply, crisis: r.crisis, imminent: r.imminent, stage: r.stage, source: "fixed", offerExercises: r.offerExercises };
  }
  /** the connector shape: async reply(text) -> {text, crisis, ...}; still a fixed line, still on the device
   *  @param {string} text @param {{state?: any, lang?: string}} [o] */
  const reply = (text, o) => Promise.resolve(replySync(text, o));
  /** a real connection is refused: nothing to call until the owner approves */
  const connect = () => ({ ok: false, reason: "not connected: needs the owner's approval (cost and data handling)" });

  const api = { ENABLED, PROVIDER, replySync, reply, connect };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else /** @type {any} */ (root).LQFakjaiAI = api;
})(typeof window !== "undefined" ? window : globalThis);
