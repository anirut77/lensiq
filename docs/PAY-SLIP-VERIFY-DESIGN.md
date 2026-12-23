# Pay: automatic slip verification (design note, not built)

Status: design only (S61c, owner entry 202, 2026-12-23). **No provider is chosen, no provider is named, no code calls any
service, and nothing is sent anywhere** until the owner picks a provider and approves the data flow. The pay page itself stays
behind `LENSIQ_PAY_ON` (false in the shipped `lensiq-pay-config.js`).

## What runs today (S61c)

- A customer's slip upload unlocks the chosen reading on that device (owner entry 202: honour-based for now; the owner accepts
  the risk). Switch: `LENSIQ_PAY_SLIP_UNLOCK` (true; only `false` turns the slip path off, leaving the staff PIN).
- The slip image is read in the browser, hashed with SHA-256, and only the first 16 hex characters are kept
  (`lq-pay-unlock` entry `h`, plus the used list `lq-pay-used`, newest 200). The image and the full hash are never stored or sent.
- One slip, one unlock on this device: a slip whose flag is already on the used list is refused ("this slip has already
  unlocked a reading on this device"). This only stops the simplest re-use on the same device; it does not prove that money
  arrived. A different photo of the same slip, an edited slip, or another device is not caught.
- The page says plainly that the money was not checked with the bank; staff can still look in the shop's bank app.

## Why an automatic check later

A slip-check service (in general: a service that reads the transfer reference printed on a Thai bank slip, or its QR mini
payload, and confirms with the paying bank that the transfer exists, its amount, time and receiving account) would let a slip
unlock only when the transfer is real, for the right amount, to the shop's PromptPay account, and has not been used before.

## Proposed shape (for when the owner picks a provider)

1. **Server side only.** The browser never holds a provider key. A new endpoint on the existing backend (a Worker route, off by
   default behind its own switch, for example `LENSIQ_SLIP_VERIFY_ON` on the server and a matching page flag) receives the
   minimum needed and calls the provider. The current client-only page keeps working when the switch is off.
2. **Send the least.** Prefer sending only the slip's QR mini payload (decoded on the device), not the image. If a provider
   needs the image, the owner must approve that the image leaves the device, the privacy text must say so, and the server must
   not keep it after the check.
3. **Checks on the reply.** Transfer exists; amount equals the plan price; receiving account matches the configured PromptPay ID;
   transfer time is recent (window set by the owner); transfer reference not already used (a server-side used list keyed by a
   hash of the reference, kept for a limited time).
4. **Result to the page.** The server returns only ok / not-ok and a short reason code; the page then unlocks with method
   `"slip-verified"` (a new method name, so honour-based and verified unlocks stay distinguishable) and keeps the same 16-character
   flag rule on the device.
5. **Fallbacks.** Provider down or slow: the page falls back to the honour-based path or to the staff PIN, as the owner decides
   (one config value). No silent retries that could double charge anything; the check never moves money.
6. **Tests first.** A locked unit + e2e set with a fake in-process provider (no network) covering: success, wrong amount, wrong
   account, old transfer, reused reference, provider error, switch off. Real provider calls are owner-only and are never part of CI.

## Owner decisions needed before any of this is built

- Which provider (and its terms, cost per check, data handling and where it stores data).
- Whether the slip image may leave the device at all, or only the decoded QR payload.
- How long a transfer may be old, and what happens when the provider is unavailable.
- Privacy and legal wording for the page (owner-only text).
- Keys and secrets: set by the owner on the server; never in this repository.

Until then nothing in the repository calls a slip-check service, and no slip data is sent anywhere.
