/* fakjai/fakjai-chat.js — ฝากใจ conversation logic (pure): one person's message -> the stage, the reply line and the panel.
 *   crisis signal (site crisis net) -> stage "crisis" (or "imminent"), the crisis panel opens INSIDE the conversation and
 *   stays for the rest of the conversation; the chat never stops and the input stays open (CONCEPT-TH.md).
 *   medicine / treatment question -> stage "meds"; a goodbye or thanks -> "close"; otherwise the listening rhythm.
 *   stage "step" offers the 1-3 minute activities. Replies are fixed lines (fakjai-lines.js); fakjai-ai-stub.js wraps this.
 * No DOM, no storage, no network. Tests: tests/unit/fakjai-logic.test.js. */
(function (root) {
  "use strict";
  const isNode = typeof module !== "undefined" && module.exports && typeof require === "function";
  /** @returns {any} */ const Crisis = () => (isNode ? require("./fakjai-crisis.js") : /** @type {any} */ (root).LQFakjaiCrisis);
  /** @returns {any} */ const Lines = () => (isNode ? require("./fakjai-lines.js") : /** @type {any} */ (root).LQFakjaiLines);
  /** the listening rhythm by the person's message count (1-based): reflect, ask, reflect, view, step, then again */
  const RHYTHM = ["reflect", "ask", "reflect", "view", "step"];
  /** @param {number} n */
  const stageFor = n => RHYTHM[(Math.max(1, Math.floor(Number(n) || 1)) - 1) % RHYTHM.length];
  /** one fixed line of a stage, in turn order @param {string} stage @param {string} [lang] @param {number} [turn] */
  const line = (stage, lang, turn) => { const list = Lines().get(lang, stage); return list[Math.abs(Math.floor(Number(turn) || 0)) % list.length]; };
  const CLOSE = {
    th: /^(?:ขอบคุณ(?:นะ|มาก|ค่ะ|ครับ)?|ไปก่อนนะ|ไปก่อน|บาย|แค่นี้(?:ก่อน)?(?:นะ)?|ราตรีสวัสดิ์)[\s!.ๆ]*$/,
    en: /^(?:thanks?(?: you)?(?: so much)?|bye|goodbye|good night|that'?s all(?: for now)?)[\s!.]*$/i,
    zh: /^(?:谢谢(?:你)?|再见|拜拜|晚安|先这样)[\s!。！]*$/,
  };
  /** @param {any} text */
  const isClose = text => { const t = String(text || "").trim(); return CLOSE.th.test(t) || CLOSE.en.test(t) || CLOSE.zh.test(t); };

  /** a fresh conversation state @param {{turn?: number, crisis?: boolean}} [s] */
  const create = s => ({ turn: Math.max(0, Number(s && s.turn) || 0), crisis: !!(s && s.crisis), cn: Math.max(0, Number(s && s.cn) || 0) });
  /** the next turn. state is updated in place and also returned.
   *  (cn = crisis replies so far: the first one always asks warmly whether the person is safe now)
   *  @param {{turn: number, crisis: boolean, cn: number}} state @param {string} text @param {string} [lang]
   *  @returns {{stage: string, reply: string, panel: string|null, crisis: boolean, imminent: boolean, offerExercises: boolean, state: any}} */
  function next(state, text, lang) {
    const st = state || create();
    const r = Crisis().route(text, { inCrisis: st.crisis });
    st.turn += 1;
    if (r.crisis) st.crisis = true;
    let stage;
    if (r.imminent) stage = "imminent";
    else if (r.crisis) stage = "crisis";
    else if (r.meds) stage = "meds";
    else if (isClose(text)) stage = "close";
    else stage = stageFor(st.turn);
    // in the crisis state the gentle rhythm keeps listening, but never offers activities instead of the help lines
    if (st.crisis && stage === "step") stage = "ask";
    if (stage === "crisis") st.cn = (Number(st.cn) || 0) + 1;
    const reply = line(stage, lang, stage === "crisis" ? st.cn - 1 : st.turn);
    return { stage, reply, panel: st.crisis ? "crisis" : null, crisis: st.crisis, imminent: r.imminent, offerExercises: stage === "step", state: st };
  }

  const api = { create, next, isClose, CLOSE, RHYTHM, stageFor, line };
  if (isNode) module.exports = api; else /** @type {any} */ (root).LQFakjaiChat = api;
})(typeof window !== "undefined" ? window : globalThis);
