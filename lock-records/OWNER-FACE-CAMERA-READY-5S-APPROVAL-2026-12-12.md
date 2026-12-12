# Owner approval: face page camera ready D2 limit 4.0 s -> 5.0 s (2026-12-12)

Owner entry 108 (07:27, 2026-12-12), item 2, in the owner's own words (OWNER-INBOX-2026-11-21.md):

> 2. **54 Face camera-ready — approved:** the team's own new check D2 (tools/faceread-s2c-check.mjs) may be set to ≤ 5.0 s instead of ≤ 4.0 s (owner-approved relock, recorded the usual way); merge face6 after CI + Fable.

## What changed

- `tools/faceread-s2c-check.mjs`: `T.camera` 4000 -> 5000 ms (check D2, the median camera ready of the locked harness
  tools/faceread-s2.mjs, phase faceread-s2-1206). The D2 comment line notes the change.
- Locked as phase `faceread-s2b-1207__relock2` (evals-locks/faceread-s2b-1207__relock2.sha256, field copy
  `~/LENSIQ-field/evals/faceread-s2b-1207/relock2/`). The earlier lock `faceread-s2b-1207__split1` is untouched (append-only).

## What did not change

- D1 (median first control <= 7,700 ms, >= 3 counted runs) and D3 (a reading shown in every counted run).
- tools/faceread-s2b-check.mjs (C1 control <= 8,000 ms, C2 camera <= 15,000 ms, C3 reading shown), tools/faceread-s2.mjs (the
  locked harness) and tests/e2e/faceread-s2b-split.e2e.mjs.
- No other test, budget or ceiling.

## Why (parked 54)

face6-1208 a0efb2e7 (two-phase load) measured a median camera ready of 4,343 ms on the locked harness (from 7.5 s on main): D2 at
4,000 ms failed by 0.34 s while D1 and D3 passed.
