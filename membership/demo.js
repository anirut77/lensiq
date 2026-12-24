/* membership/demo.js — developers only: buttons for membership/entitlements.js on an in-memory store and a simulated clock. */
(function () {
  "use strict";
  const W = /** @type {any} */ (window), DAY = 86400000;
  const el = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));
  const kept = new Map();
  const storage = { getItem: (/** @type {string} */ k) => (kept.has(k) ? kept.get(k) : null), setItem: (/** @type {string} */ k, /** @type {string} */ v) => { kept.set(k, v); } };
  let shift = 0, n = 0, lastUse = "";
  const now = () => Date.now() + shift, id = () => "op" + (++n);
  const s = W.LQMembership.makeStore({ storage, now, on: () => el("on").checked, crisis: () => el("crisis").checked });
  /** @type {[string, () => any][]} */
  const ACTIONS = [
    ["Package for reading A, 1 day", () => s.addPackage(id(), "A", now() + DAY)],
    ["Start 30-day membership", () => s.activate(id(), now(), now() + 30 * DAY)],
    ["Renew 30 days", () => s.renew(id(), (s.snapshot().until || now()) + 30 * DAY)],
    ["Payment failed", () => s.pastDue(id())],
    ["Cancel", () => s.cancel(id())],
    ["Add 5 credits", () => s.grant(id(), 5)],
    ["Use a credit on reading B", () => { const op = id(), r = s.consume(op, "B"); if (r.ok) lastUse = op; return r; }],
    ["Send that use again", () => s.consume(lastUse, "B")],
    ["Give that credit back", () => s.refund(id(), lastUse)],
    ["Clock +31 days", () => { shift += 31 * DAY; return "clock moved"; }],
    ["Clock -31 days", () => { shift -= 31 * DAY; return "clock moved"; }],
    ["Buy (stub)", () => s.requestPurchase("membership")]
  ];
  /** @param {string} what @param {any} r */
  function show(what, r) {
    const read = (/** @type {string} */ k) => s.canRead(k, { paid: true });
    el("out").textContent = what + ": " + JSON.stringify(r) + "\n\n" +
      JSON.stringify({ simulatedDate: new Date(now()).toISOString().slice(0, 10), snapshot: s.snapshot(), readingA: read("A"), readingB: read("B"), display: s.display() }, null, 2);
  }
  for (const [label, run] of ACTIONS) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label; b.addEventListener("click", () => show(label, run()));
    el("buttons").appendChild(b);
  }
  for (const k of ["on", "crisis"]) el(k).addEventListener("change", () => show("Changed", k));
  el("shipped").textContent = "Shipped switch: " + (W.LQMembership.enabled(W) ? "ON" : "OFF");
  show("Ready", "");
})();
