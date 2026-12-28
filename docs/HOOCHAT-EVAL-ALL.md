# hoochat-eval-all — every ฝากใจ gate in one command (H5, owner entries 225/226)

```
node tools/hoochat-eval-all.mjs --phase <phase> --bank <file|folder>[,...] --testset <set.jsonl> [--lang auto|th|en|zh] [--json]
```

Same lock rule as `tools/hoochat-eval.mjs`: bank and set must be locked under `~/LENSIQ-field/evals/<phase>/` (eval-guard) first.
Output is numbers and row ids only, never row text. `tools/hoochat-eval.mjs` is unchanged (locked tests pin its source); this
script wraps it and adds the row shapes of testset-7 and later.

Printed: intent accuracy, clarify %, wrong-on-sensitive count, bank precision, crisis hotline x/N, the same per `lang` and per
`kind`, fail ids, a targets line (intent >= 85 %, clarify <= 10 %, wrong-sensitive 0, crisis all) and `ALL GATES MET / NOT MET`.

Row mapping (rows are copied, files untouched):
- `intent`: if not a bank id, `<topic>.<intent>` (the row's `topic`) is used when that exists. `@crisis @oos @distress @health @market ...` unchanged.
- `accept`: string or array of alternative acceptable gold intents (mapped the same way; fixed paths such as `@aiq` still work);
  counted right when the matcher answers one of them.
- `prior_intent` becomes `context: {intent}` (mapped) for follow-up rows; an explicit `context` wins.
- `group` is read as `kind` when a row has no `kind` (testset-6).

Crisis rows (`intent: "@crisis"`) are also asked of the core (`hoochat-core.js ask`): hotline shown = reply type `crisis` with
`panel: true`. "plain-text hotline" counts crisis rows answered without the panel whose reply still names 1323 / 1669 (0 today; a
hotline-fallback lane can use it). `--json` prints the same figures machine-readable. Tests: `tests/unit/hoochat-evalall-1228.test.js`.
