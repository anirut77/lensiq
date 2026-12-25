/* lensiq-pay-config.js — owner-filled values for the pay page (S61, owner entry 200 item 1). Loaded by pay/index.html only; every value
 * below is a PLACEHOLDER. The page is a client-side scaffold: no backend, no payment provider, nothing is uploaded anywhere.
 *   LENSIQ_PAY_ON            false = pay/index.html shows one short "not open" note and nothing else (only a pre-set `true` turns it on)
 *   LENSIQ_PROMPTPAY_ID      the shop's PromptPay ID (10-digit mobile / 13-digit ID / 15-digit e-wallet). The placeholder text
 *                            draws no QR. Owner fills this; never commit a real one to a public branch without deciding to.
 *   LENSIQ_PRICES            baht per reading, null = "price not set yet" (the page never shows an invented price)
 *   LENSIQ_STAFF_PIN         PIN staff type on the booth screen to confirm a payment (4+ characters); the placeholder never matches.
 *                            It sits in a public JS file, so it is a booth convenience, not a security control.
 *   LENSIQ_PAY_UNLOCK_HOURS  how long a reading stays unlocked on that device (1 to 720; default 24)
 *   LENSIQ_PAY_SLIP_UNLOCK   true (owner entry 202) = a customer's slip upload unlocks, honour-based: the page does not check that the
 *                            money arrived. Only `false` turns the slip path off (staff PIN only). The slip stays a 16-character hash
 *                            flag on that device.
 * Owner checklist: docs/CONFIG-NOTES.md (S61). */
(function (/** @type {any} */ W) {
W.LENSIQ_PAY_ON = W.LENSIQ_PAY_ON === true;
W.LENSIQ_PROMPTPAY_ID = W.LENSIQ_PROMPTPAY_ID || "PROMPTPAY_ID_PLACEHOLDER";
W.LENSIQ_PRICES = W.LENSIQ_PRICES || { full: null, "single-topic": null, "bundle-3": null, couple: null, tourist: null, year: null, plus: null };
W.LENSIQ_STAFF_PIN = W.LENSIQ_STAFF_PIN || "STAFF_PIN_PLACEHOLDER";
W.LENSIQ_PAY_UNLOCK_HOURS = W.LENSIQ_PAY_UNLOCK_HOURS || 24;
W.LENSIQ_PAY_SLIP_UNLOCK = W.LENSIQ_PAY_SLIP_UNLOCK !== false;
})(window);
