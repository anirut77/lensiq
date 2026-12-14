# lensiq-busy.js: notes

The comments of `lensiq-busy.js` moved here word for word (same method as tools/move-comments.mjs; JSDoc type comments and tool
directives stay in the file) so that every page that loads the file carries 3867 bytes less (docs/SPEED.md, S1 headroom,
owner entry 93). No code changed: the file parses to the same syntax tree before and after (acorn, positions dropped; checked
before writing and by tests/unit/headroom-1207.test.js). Each note gives its line in the file before the move and the code it
describes (the code on the same line, or the next code line). New notes for the file go here too.

## L1: `(function (root) {`

```js
/* lensiq-busy.js — LQBusy: tap feedback, busy state and double-tap protection for every button (owner report 2026-11-14,
 * iPhone Safari: "I cannot tell whether a tap registered, and repeated taps highlight the text inside the button").
 * Loaded in <head> of every page before nav.js and the page scripts. Plain script, no dependencies; Node: module.exports.
 * The look is in styles.css (admin.css for the owner console): no text selection, no callout and no double-tap zoom on
 * buttons, a pressed (:active) state and a busy ([aria-busy=true]) state.
 *
 *   LQBusy.wrap(fn)        -> click (or form submit) listener: while the promise fn returns is pending, the button
 *                             (event.currentTarget; for a form: the submitter) carries aria-busy="true", every further
 *                             click on it is dropped and the listener does not run again (a second submit is cancelled);
 *                             restored when the work ends or fails (the error is passed on). A listener that returns no
 *                             promise is just called.
 *   LQBusy.run(btn, fn)    -> the same around any work: Promise of fn's result, or undefined when btn is already busy
 *   LQBusy.isBusy(btn)     -> boolean
 * Global, for every button (button, [role=button], .btn, input buttons):
 *   - a click on a busy button (or inside one) is dropped in the capture phase, before any page listener runs;
 *   - double-tap guard: a second REAL tap (event.isTrusted) on the same action button within GUARD_MS is dropped.
 *     Toggles are left alone (a second tap on a tab, chip, menu or switch is a deliberate undo): .tab, .chip,
 *     [role=tab|switch|checkbox|radio|menuitem*], aria-expanded / aria-pressed / aria-selected. Never guarded: tel: links
 *     and the help-line call buttons (.lq-call-btn), [data-lq-repeat] (steppers), form fields.
 *     Form submit buttons are left to the form (its code, or LQBusy.wrap on the submit listener), so a quick retry
 *     after an error message is not dropped. The window runs from the moment the page handled the previous tap to
 *     GUARD_MS later, and is compared with the moment the new tap was made (event.timeStamp).
 *   - camera starts: when getUserMedia is called within CAM_MS of a real tap on a button, that button is busy until the
 *     browser answers (permission prompt, camera warm-up), so a second tap cannot open a second camera.
 *   - iOS Safari only shows :active when a touchstart listener exists: one passive no-op listener is added.
 * Nothing here stores or sends anything. */
```

## L34: `var NO_TIME_GUARD = "[type=submit], button:not([type])";`

```js
// form submit buttons: the form's own code (or LQBusy.wrap on the submit listener) guards a second submit; a time guard
```

## L35: `var NO_TIME_GUARD = "[type=submit], button:not([type])";`

```js
// would drop a quick, deliberate retry after an error message
```

## L52: `var pending = typeof WeakSet === "function" ? new WeakSet() : null;`

```js
// owners (button or form) whose work is running
```

## L64: `function busyEl(ev) {`

```js
// the button that shows the busy state: the clicked element itself, or for a form's submit event the submitter
```

## L90: `for (var p = t; p && p.nodeType === 1; p = p.parentElement) {`

```js
// a busy button: drop the click before any page listener sees it
```

## L98: `var now = clock(), made = typeof ev.timeStamp === "number" && ev.timeStamp > 0 && HR ? ev.timeStamp `

```js
// window: from the moment the result of the previous tap could be SEEN (handled, then painted) until GUARD_MS
```

## L99: `var now = clock(), made = typeof ev.timeStamp === "number" && ev.timeStamp > 0 && HR ? ev.timeStamp `

```js
// later, compared with the moment the new tap was MADE (event.timeStamp). A tap made while the page was still busy
```

## L100: `var now = clock(), made = typeof ev.timeStamp === "number" && ev.timeStamp > 0 && HR ? ev.timeStamp `

```js
// with the previous one (frozen main thread, nothing changed on screen yet) is a repeat, however late it is
```

## L101: `var now = clock(), made = typeof ev.timeStamp === "number" && ev.timeStamp > 0 && HR ? ev.timeStamp `

```js
// handled; a page that paints nothing still frees the button HOLD_MS after the previous tap was handled.
```

## L107: `root.addEventListener("click", function (ev) {`

```js
// end of the tap's handling: after every page listener of this click has run (window, bubble phase; a listener that
```

## L108: `root.addEventListener("click", function (ev) {`

```js
// stops propagation leaves the capture-phase time), then once more after the next paint
```

## L117: `document.addEventListener("touchstart", function () {}, { passive: true });`

```js
// iOS Safari applies :active only when the page listens for touchstart
```

## L119: `var lastTap = null, lastTapAt = 0;`

```js
// camera starts: a camera request that follows a real tap on a button (within CAM_MS) marks that button busy until
```

## L120: `var lastTap = null, lastTapAt = 0;`

```js
// the browser answers (permission prompt, camera warm-up), so a second tap cannot open a second camera
```

## S25 (2026-12-14): `var STALL_MS = 150, beat = 0, …` / `pulse` / `watch` and `if (rec && rec.shown) { var m = … }`

```js
// WebKit stamps a tap that was queued while the main thread was blocked with its DELIVERY time, not the time it was made
// (Chrome stamps the time it was made). So on a page that stalls right after the first tap was shown, a second tap made
// ~120 ms after the first arrived with made - shown >= GUARD_MS and ran twice (CI flake buttons-webkit-2 medicine.html,
// run 49240870032; reproduced 5/5 in Playwright WebKit with a 600 ms stall). After each shown tap a 50 ms beat runs for
// GUARD_MS; a beat more than STALL_MS late marks a stall [gapA, gapB]. A tap that arrives while the beat is overdue (the
// page is still blocked) counts as made at the last beat; a tap stamped within 50 ms after a stall the beat saw counts as
// made when the stall began. Only ever moves "made" EARLIER and never before the shown time, so the window never grows
// for a page that is not blocked. Locked: tests/unit/ux-s25-1214.test.js (evals-locks/ux-s25-1214.sha256).
```

## S25-A (2026-12-14, Fable review): `if (rec && rec.shown && now - made < 30) {`

```js
// The stall rule only replaces the tap time when event.timeStamp looks like a DELIVERY stamp (WebKit: within 30 ms of
// the moment this listener runs). A stamp clearly older than now is the true time the tap was made (Chrome) and is
// trusted, so a deliberate tap made after the window but delivered late by a stall still runs (stall 300 -> 520 ms, tap at
// 480 ms; stall 300 -> 2300 ms, tap at 1800 ms; stall 390 -> 1000 ms, tap at 900 ms). Locked: tests/unit/ux-s25b-1214.test.js.
// Known residual (Fable): a TRUE stamp that is within 30 ms of delivery cannot be told from a WebKit delivery stamp, so
// inside the window such a tap is treated as made at the start of the stall and dropped. Two shapes:
//   1. a true (Chrome) tap made in the LAST 30 ms of a stall and delivered before the overdue timers: stall 300 -> 520 ms,
//      tap made at 500 ms, delivered at 520 ms -> counted as made at the last beat before the stall (~300 ms) and dropped;
//      the same tap made at 489 ms (31 ms before delivery) runs; delivered after the overdue timers it also runs.
//   2. a true tap made up to ~50 ms AFTER a stall the beat saw and delivered within 30 ms: stall 300 -> 520 ms, tap made
//      at 540 ms, delivered at 545 ms -> counted as made at the start of the stall and dropped.
// Both only happen inside GUARD_MS after a shown tap and right at a stall; the user taps again. (Simulated in the
// fake page of tests/unit/ux-s25b-1214.test.js, 2026-12-14; not asserted.)
```
