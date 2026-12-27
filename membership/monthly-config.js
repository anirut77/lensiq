/* membership/monthly-config.js — the switch of the monthly member (lane V, docs/MEMBER-MONTHLY.md). OFF by default. No page loads
 * this file and tools/build-site.mjs does not publish this folder. Only a literal true turns it on, only the owner's written order
 * may change the default, and a value that is already set is never overridden. No price and no provider here. */
(function (/** @type {any} */ W) {
  "use strict";
  if (W.LENSIQ_MEMBER_ON == null) W.LENSIQ_MEMBER_ON = false;
})(window);
