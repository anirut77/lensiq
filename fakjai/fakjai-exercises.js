/* fakjai/fakjai-exercises.js — ฝากใจ 1-3 minute activities (CONCEPT-TH.md step 4): breathing, three thanks, letting go.
 * Data + the breathing plan (pure). What a person writes in "three thanks" or "letting go" is never stored or sent: the UI
 * keeps it in the text box only and clears it when the activity ends. DRAFT text: docs/UX-TEXT-DRAFTS-S8.md. */
(function (root) {
  "use strict";
  /** id, length in seconds (60-180), and i18n keys (fakjai-i18n.js) */
  const EXERCISES = [
    { id: "breathe", seconds: 60, title: "ex.breathe.t", intro: "ex.breathe.i" },
    { id: "thanks", seconds: 120, title: "ex.thanks.t", intro: "ex.thanks.i" },
    { id: "letgo", seconds: 120, title: "ex.letgo.t", intro: "ex.letgo.i" },
  ];
  /** one breath: in 4 s, out 6 s (a slow, even rhythm; no breath holding) */
  const BREATH = [{ phase: "in", s: 4 }, { phase: "out", s: 6 }];
  /** the breathing phases for about `seconds` (whole breaths, at least one, at most 180 s)
   *  @param {number} [seconds] @returns {{phase: string, s: number}[]} */
  function breathPlan(seconds) {
    const want = Math.min(180, Math.max(10, Number(seconds) || 60));
    const per = BREATH.reduce((a, b) => a + b.s, 0);
    const n = Math.max(1, Math.round(want / per));
    const out = [];
    for (let i = 0; i < n; i++) for (const b of BREATH) out.push({ phase: b.phase, s: b.s });
    return out;
  }
  /** total seconds of a plan @param {{s: number}[]} plan */
  const total = plan => plan.reduce((a, b) => a + b.s, 0);

  const api = { EXERCISES, BREATH, breathPlan, total };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else /** @type {any} */ (root).LQFakjaiExercises = api;
})(typeof window !== "undefined" ? window : globalThis);
