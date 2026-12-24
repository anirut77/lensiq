/* membership/config.js — the switch of the membership + credit-pack skeleton (owner entries 206 / 211, docs/MEMBERSHIP-DESIGN.md).
 * OFF by default. No page loads this file and tools/build-site.mjs does not publish this folder. Only a literal true turns the
 * switch on, and only the owner's written order may change the default. Every value below is an owner decision: null = not decided. */
(function (/** @type {any} */ W) {
  "use strict";
  if (W.LENSIQ_MEMBERSHIP_ON == null) W.LENSIQ_MEMBERSHIP_ON = false;
  if (W.LENSIQ_MEMBERSHIP == null) W.LENSIQ_MEMBERSHIP = {
    provider: null,          // auto-charge provider
    monthlyPrice: null,      // the price itself belongs in lensiq-rates.js / the owner values, never in git
    creditPacks: null,       // which packs, and how many readings each holds
    creditExpiryDays: null,  // do unused credits expire?
    refundPolicy: null,      // lawyer
    termsUrl: null           // lawyer
  };
})(window);
