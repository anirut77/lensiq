# Gap paragraphs: Gate, Crowd, OMR (2026-12-06, branch period-gate-1206)

Owner inbox entry 86 items 4 and 5 (and entry 17 rule 3): before any code, the gap to the pass mark split into
(a) points code can earn with synthetic or public data and (b) points capped until pilots, hardware or the owner.
Scores are the sheet scores in `docs/acceptance/SCORES.md` unless a later measured result is named. E = estimate from
reading code and tests, not re-measured in this pass. Nothing here changes a sheet, a target or a weight.

## Gate (`docs/acceptance/gate.md`), pass mark 85

Sheet score 65 (2026-11-21); the entry-17 paragraph (outbox 2026-11-24 06:19) re-read it as about 62.5 and listed
(a) = +12.5: F7 numbers-only / legacy plates +2.5, E crash guard on `gate.html` and "camera with no frames" +2.8,
L3 output language +2.7, P4 main flow at 360 / 430 px +2, S2 read time +2.5. Branch `gate-85` (on main since
`1c2d7355`, Fable pass) carries F7, E2, E3, L3 and P4, each with a locked test (`gate-85-plate.test.js`,
`gate-85-states.e2e.mjs`, `gate-85-out.e2e.mjs`; lock `gate-85`). **What is left of (a) is S2 only (+2.5)**: first
paint and first control pass, the read does not (parking 2,928 ms, village 6,320 ms against 2,000 ms; Fable,
2026-12-03). 87 % of that time is ONNX WASM (YuNet 5 runs per press, OCR twice); the only code-only ways down trade
accuracy (run YuNet only when the plain finder fails: true plate in top-3 drops from 4/6 to 2/6) or change the model
(int8: accuracy re-measure). Entry 81: keep accuracy, do not trade, until the owner chooses. **So no Gate point is
earnable by code in this pass without the owner's word.** (b), capped: A1 15 (car-park + village pilot, >= 200 reads),
A2 8 (owner / factory plate photos, today 78 % taps on the public set against <= 10 %), P5 2 (owner phone run).
Path A (camera events, branch `gate-camera-1206`) earns no sheet point by itself: the sheet measures the browser
reader; it waits on the owner items (a)-(c) of entry 85. Path B (browser plate detector) waits for the factory photos.
Ceiling with code only: about 75 (E), as written on 2026-11-24.

## Crowd (`docs/acceptance/crowd.md`), pass mark 85

Sheet score 58 (2026-11-21): F 17.5/20 (must-do 6, collapse warning without the "expected crowd" setting, missing),
A1-A3 0/22 (the reference is an AI count, not two human counters), A4 0/6 (dense-scene warning), A5 0/2 (field),
P 6/10, L 8, S 3.5/7, E 6.4/8, X 7, G 10. Branch `crowd-warning-1204` (on main) added the "counting failed" warning
(5 failed frames in a row: "—", never 0, role=alert); the sheet score predates it and was not re-scored.
**(a) code + synthetic / public data, at most about +9 (E):**
- E "camera with no frames" (about +1.6, if it is the E item still missing): today a track that ends stops the tick
  (`lensiq-zonecam.js` runs only while `camera.active`), so no failure is counted and the tile freezes on the last
  number (review gap 3 of `crowd-warning-1204`). Code fix + e2e with the fake camera frozen. Small.
- P4 (+2): the main flow (start, count, zone, export) at 360 px and at 430 px in Chrome; `crowd.e2e.mjs` checks the
  demo at 320 / 360 / 390 only. Test-first, then fix whatever it finds. Small.
- F6 + A4 (+2.5 + up to 6): an automatic dense-scene warning that works without the operator's expected-crowd
  number. The person detector's count falls towards 0-2 in dense crowds instead of rising (measured,
  `docs/CROWD-ACCURACY.md`), so a signal independent of the detector is needed (texture / edge density, or tiled
  head detection; branch `crowd-tiling-eval` has a 65-image synthetic ladder and harness, unmerged). A4 needs a locked
  dense / sparse set: synthetic renders may or may not be accepted by the reviewer for a target written for clips.
  This is research-sized (several commits), not one commit.
- S2 timing on the docs/SPEED.md profile (part of S 3.5/7): measurable by code under the load guard.
**(b) capped:** A1-A3 22 (two people count the locked clips), A5 2 (1-2 event sites), S real mid-range phone
>= 2 counts / s, P5 2 (owner phone run). **Code alone cannot reach 85:** 58 + about 9 = about 67 (E), the
2026-11-21 ceiling of 70 stands. Not started in this pass (stop point: after the OMR G test); next: E no-frames, then P4.

## OMR (`docs/acceptance/omr.md`), pass mark 85, stays OFF for customers (`nav.js` VISIBILITY omr:false)

Sheet: non-accuracy part 40 / 60 measured (F 20, P 4.8/8, L 4.7/7, S 2.5/5, E 4/6, X 4/4, G 0/10); A1-A10 (40)
"pending measurement". Since then branch `omr-baseline` (unmerged; field set locked, `evals-locks/omr.sha256` on that
branch, 96 synthetic sheets in 8 conditions) measured the reader once (`~/Desktop/LENSIQ-review/omr/BASELINE-TH.md`):
clean, double, erasure, skew, shadow 100 % per mark; light marks 2.55 % of target bubbles read (259 flagged, 0 silent);
outside 70.65 %; angled photos 4/12 sheets read and **29 silent wrong marks** (A9 "no guessing" gate fails).
**(a) code + synthetic data:**
- G (10): the sheet gives 0 only because no test hooks the network during a scan. A test that records every request
  from the first scan to the graded result and expects none (omr.html opened directly; the page stays off in the menu)
  earns it if the page already makes none. Test-only. Small.
- A1-A9 (31 of the 40): bring `omr-baseline`'s locked set and harness to main (no product change), then fix the reader
  for light marks, marks outside the bubble and angled photos (zero silent wrong first: A9 6 is a gate). Reader work is
  several commits with a re-measure on the locked set after each; the shadow / angled categories exist in the set.
- E (2 more of 6: no frames, wrong sheet format / markers not found per item), P4 (360 / 430 main flow), S2 read
  <= 3 s: test-first, small to medium.
**(b) capped:** A10 5 (>= 300 real filled sheets from a school, with written permission), P5 (owner phone run).
**Reachable with code:** 40 + 10 (G) + up to 31 (A1-A9 if the reader fixes land) + about 4 = about 85 (E); without
the reader fixes about 54. OMR stays off whatever the score: switching it on is the owner's word.
This pass does G (the network-hook test) only; the reader work is the next OMR step.
