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
  /** S20 (Codex security/fakjai.md, owner inbox 137): the consent screen today says messages never leave the device. No AI
   *  connection is possible until the OWNER has approved a new, separate, unticked AI consent text (what is sent, the
   *  actual provider and processing location, how to opt out) and the privacy-notice entry, and records that text's
   *  version id here. null = no approved text: every AI connection is refused. The text itself is owner-only. */
  const AI_CONSENT_VERSION = null;
  /** the user's own AI consent on this device: localStorage {v: <approved version>, ai: true}; an fj-* key, so the
   *  module's "ลบข้อมูลของฉัน" (fakjai-store.js deleteAll) removes it */
  const AI_CONSENT_KEY = "fj-ai-consent";
  const VERSION_RE = /^[A-Za-z0-9._-]{1,40}$/;
  /** may an AI connection be made? {ok:false, reason:"consent_text_unset"} while no approved text version exists;
   *  {ok:false, reason:"consent_missing"} without the user's consent to exactly that version; {ok:true, version} otherwise.
   *  `version` defaults to AI_CONSENT_VERSION (the parameter exists for the tests only).
   *  @param {any} [storage] @param {any} [version] */
  function aiAllowed(storage, version = AI_CONSENT_VERSION) {
    if (typeof version !== "string" || !VERSION_RE.test(version)) return { ok: false, reason: "consent_text_unset" };
    let rec = null;
    try { rec = storage ? JSON.parse(storage.getItem(AI_CONSENT_KEY)) : null; } catch (e) { rec = null; }
    if (!rec || typeof rec !== "object" || rec.v !== version || rec.ai !== true) return { ok: false, reason: "consent_missing" };
    return { ok: true, version };
  }
  /** a real connection is refused: the consent gate first, then (always, in this stub) the owner's approval of cost and data handling
   *  @param {any} [storage] */
  const connect = storage => {
    const g = aiAllowed(storage);
    if (!g.ok) return { ok: false, reason: g.reason };
    return { ok: false, reason: "not connected: needs the owner's approval (cost and data handling)" };
  };

  const api = { ENABLED, PROVIDER, AI_CONSENT_VERSION, AI_CONSENT_KEY, aiAllowed, replySync, reply, connect };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else /** @type {any} */ (root).LQFakjaiAI = api;
})(typeof window !== "undefined" ? window : globalThis);
