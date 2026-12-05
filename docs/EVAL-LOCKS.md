# Eval locks: locked sets persist

Owner rule 2026-11-13, written after a locked test set was lost twice.

## The rule

1. Every fixed test or eval set is written to `~/LENSIQ-field/evals/<phase>/` before anything is measured. A set that
   lives only in an agent session, a temp folder, a scratchpad or a worktree does not count.
2. Its sha256 is committed in the repo, in `evals-locks/<phase>.sha256`, before anything is measured.
3. Every measuring harness calls `tools/eval-guard.mjs` first. The guard refuses to measure unless each input file is
   under `~/LENSIQ-field/evals/<phase>/` (symlinks resolved), its sha256 is in `evals-locks/<phase>.sha256` as
   committed at `HEAD` (the guard reads the file with `git show HEAD:`, not from the working tree), and that file has no
   uncommitted change.

`<phase>` is the folder name under `~/LENSIQ-field/evals`, in lowercase. Nested folders use `a__b`, so
`evals/nutrition/v5` is `nutrition__v5`. `.` and `..` segments are refused.

Lock lines: only lines that start with a sha256 followed by a space count, as `<sha256>  <path>`. Comment lines, a
`LOCK <sha256>` prefix, `x#<sha256>` and a second hash on the same line do not count.

## Commands

```sh
# lock: appends a "# locked <UTC>" comment line and one "<sha256>  <path>" line per file (no trailing comment) to
# evals-locks/<phase>.sha256 first, then ~/LENSIQ-field/evals/<phase>/locked.sha256 (append-only); fails loudly if
# either write fails; then prints the git command
node tools/eval-guard.mjs lock <phase> <files...>
git add evals-locks/<phase>.sha256 && git commit -m "evals-locks: lock <phase>"

# check: exit 0 = every file is locked and committed; exit 1 = refused, with every reason on stderr
node tools/eval-guard.mjs check <phase> <files...>

# import: copy the lock files kept next to the sets into evals-locks/ (idempotent, append-only), then commit
node tools/eval-locks-import.mjs
```

`tools/eval-locks-import.mjs` never changes or removes a line already in the repo. When a field lock file was rewritten
in place, the old repo lines stay, the new lines are appended, and the phase is listed as a finding. It also lists
locked files that no longer exist and files changed after locking. It fixes nothing.

Files are absolute or relative to `~/LENSIQ-field/evals/<phase>/`. To fix a set after locking, write a new phase
folder (for example `nutrition/v6`) and lock it. Don't edit a locked file. A new hash line is appended only for a
documented re-lock made before any measurement.

In code: `import { assertLocked, phaseOf } from "./eval-guard.mjs"`, then call
`assertLocked(phaseOf(dir), ["set.json", ...])` before reading or scoring the set. It throws an error that names every
missing item. The `root` and `repo` options work only under `node --test`.
`tests/unit/eval-guard.test.js` scans every `.mjs` / `.js` file under `tools/` and fails, with the fix in its message,
if a file that refers to the evals folder does not import the guard and call `assertLocked`. Tools that only write
there, or that read the measurement-only vendor files, are listed in the test with the reason and a pinned count of
references.

## Repo files must equal their latest lock (owner decision 85 ก, 2026-11-17)

`node tools/eval-guard.mjs repo` (a blocking CI step after the unit tests) compares every repo file named in any
`evals-locks/*.sha256` with its locked hash. It reads only `evals-locks/` and the repo, so it runs on CI without
`~/LENSIQ-field`. `assertLocked` runs the same check for the repo files locked in its phase.

- Repo path: a relative path whose first folder is a folder at the repo root (`tests/…`, `tools/…`, `docs/…`), or any
  line marked `# repo file`. Bare names (`README.md`), phase sub-folders (`relock/x.mjs`) and absolute paths are the
  copies under `~/LENSIQ-field` and are checked by `check` only.
- Latest lock: within a lock file the last line for a path wins. Across lock files, a hash is superseded when another
  lock file holds the same hash for the path and a later line after it. Two lock files whose latest lines still
  disagree are a conflict: append the right hash, with the reason, to the lock file that is out of date.
- A locked file that is no longer in the repo fails unless a lock file retires it after its last hash line:
  `# retired <path> reason: <why>`. A retired file that is still in the repo fails too.
- A file locked on main before its code is merged from a feature branch may carry, after its last hash line,
  `# pending <path> branch: <branch> reason: <why>`. The guard accepts it ONLY while the file is absent from the repo;
  once the file exists it must equal its latest lock, as without the marker (`tests/unit/eval-guard-pending.test.js`).
- Never append a hash only to make the check pass: a re-lock is documented (what changed, why, stricter or not) and made
  before measuring. Tests: `tests/unit/eval-guard-repo.test.js` (locked in `evals-locks/eval-guard.sha256`).

## Harnesses wired (2026-11-13)

| Harness | Phase | Files checked |
|---|---|---|
| `tools/nut-eval.mjs` | from `--set` (`nutrition`, `nutrition__v2`…`v5`) | `set.json` and `score.mjs` before the set is read, then every image it reads |
| `tools/exam-hall-detector-eval.mjs --run / --from` | `hall-detector` | `manifest.jsonl` (see the open item below) |
| `tools/pc-advert-eval.mjs --fresh` | from the folder (`adverts__fresh`, `adverts__fresh2`) | `blind-input.jsonl`, `labels-A.jsonl`, `labels-B.jsonl` |
| `tools/pc-advert-eval.mjs` dev mode, when `--data` is in the evals folder | from the folder | `set.jsonl`, `split.json` |

`tools/nut-eval.mjs` also checks the set's own `locked.sha256` (`tools/lib/nut-lock.mjs`), where anything after ` #` is a
comment.

Open item: the hall-detector images (`images/*.jpg`) are locked only as one aggregate hash (323 files concatenated in
name order), and they were deleted after the 2026-11-11 run. The guard checks `manifest.jsonl`, which names every image,
but not the image bytes. A new `--run` needs the images downloaded again, plus a per-file lock with
`eval-guard.mjs lock hall-detector images/...` before measuring.

Listed in the test as not reading a set: `tools/exam-hall-face-eval.mjs` reads only the measurement-only vendor
files, and pins their sha256. Its image set is outside `evals/`. `tools/pc-evidence-testset.mjs --eval` appends a dev
log line to `evals/p7`. `tools/pc-refimg.mjs synthetic` writes its results to `evals/p9`.

The older harnesses whose sets live outside `evals/` are not wired either: `pc-*-eval` (`~/LENSIQ-field/product-check`),
`plate-*-eval` (`~/LENSIQ-field/plates`), `exam-face-eval` (`~/LENSIQ-field/exam-faces`) and `crowd-eval`
(`docs/crowd-count`). Moving those sets into `evals/` is an owner decision.

## Reviewers and harnesses outside the repo

Agents that write a harness or scorer in `~/LENSIQ-field/evals/<phase>/` (for example an independent reviewer's
`harness.mjs`) must run the guard before measuring and paste its full output into their report:

```sh
node "<repo>/tools/eval-guard.mjs" check <phase> <every input file>
```

If the guard does not print `eval-guard OK`, there is no measurement. Report the refusal instead.

## live-scan baseline (owner decision 89, 2026-11-17)

- **No prior copy existed.** `tests/unit/pc-live.test.js` was locked as `691dd37a` on 2026-11-12, then wrapped (change 2 in
  `evals-locks/live-scan.sha256`) to `7746decb` with no review or owner record; `691dd37a` was never committed or kept, so
  nothing exists to compare. Owner decision 89 accepts `7746decb` as the baseline. The bytes are unchanged since `dbb38f6f`.
  Lock line, field copy `pc-live.test.7746decb.js` and field lock `locked-2026-11-17-baseline.sha256` (new files;
  `locked.sha256` not modified): commit `08388c9c`. `node tools/eval-guard.mjs repo`: 0 mismatches (was 1).
- **Release criteria** (written in `docs/product-check/LIVE-SCAN-RESULTS.md`; there is no separate "release criteria"
  document) mapped to the live-scan set: `pc-live.test.js` (unit), `backend-pc-auto.test.js` (A1-A7),
  `product-check-live.e2e.mjs` (e2e 1-10), and the checks added on this branch (`pc-live-release.test.js` R1-R7).

| # | Criterion | Source (LIVE-SCAN-RESULTS.md) | Check | Status |
|---|---|---|---|---|
| 1 | Live scan by default: camera stays open, framing guide, short live hints, no shutter | :57-58, :103 | pc-live frame checks; e2e 1 | existed |
| 2 | At most 4 frames analysed per second, on a <= 320 px copy in memory | :61, :102 | pc-live "battery" (<= 5); e2e 1 (<= 5.2) | **added R1** (<= 4) |
| 3 | Auto-capture after 3 steady good frames; a steady blurred view after 8 | :59, :102 | pc-live auto-capture (2-6 frames) | **added R2** |
| 4 | At most 3 readings of one side, then stop | :59, :102 | pc-live (2-6); e2e 2 (<= 6) | **added R3** |
| 5 | Readings merged by vote per line | :59 | pc-live merge; e2e 2 | existed |
| 6 | Another object (under half the lines in common) starts over; earlier barcodes dropped | :77 (fix 1) | e2e 2 only via a blank frame in between | **added R4**; it failed on the product: fixed `dc936566` |
| 7 | Checklist barcode / registration number / ingredients | :60 | pc-live checklist; e2e 1 | existed |
| 8 | Hidden page: no analysis, camera released | :61 | e2e 3 | existed |
| 9 | "Take this picture" kept; live scan can be switched off | :62 | e2e 1 (fallback only) | **added R5** (default on, switch works) |
| 10 | Official lookup by itself only with the online opt-in, once per product, derived facts only | :37, :63 | e2e 4 | existed |
| 11 | No automatic sending: the live scan never sends to AI | :28, :361 | e2e 4, 5 | existed |
| 12 | One-tap: testers only, one consent with "remember my choice" | :29, :362-363 | e2e 5; A1 | existed |
| 13 | One-tap only when every filter passes (aiGate, guard, possible name, autoBlock, own unedited OCR, face check ran and found none, page visible) | :30, :363-366 | pc-live auto-send decision + real guard; e2e 6 | existed |
| 14 | A filter miss: reason shown, usual preview, nothing before "Send this text" | :31, :366 | e2e 6 | existed |
| 15 | Text sent is shown; both withdraw buttons clear consent and one-tap at once | :32, :368 | e2e 5, 7 | existed |
| 16 | Text only; no automatic image; a photo only after "Use this picture" | :33, :166, :368 | e2e 8; A7; `pc-ondevice.test.js` | existed |
| 17 | Public users: preview and confirm every time | :35 | e2e 4 | existed |
| 18 | **Owner decision 96 = ก (2026-11-18)**: one round per tap, at most three calls (pc_fields, pc_claims, pc_translate), the user taps every time (replaces "one AI call per product"; per-product dedupe applied only to the removed automatic path) | :66, :163, §17 | `pc-live-tap.test.js` T1 (at most 3 requests, each feature once, no loop) and T2 (nothing without a tap); e2e 5 ("one tap = one round": pc_fields 1 + pc_claims 1) | **added T1, T2** |
| 19 | Worker: `auto` boolean, tester + valid code, Product Check features only, auto filter | :34, :173-176, :369 | A1-A5 | existed |
| 20 | Worker one-tap allowance 6 a minute, 150 a day | :69, :177 | A6 (allows 12 / 300; day limit never reached) | **added R6** (<= 6, <= 150, request 151 refused) |
| 21 | Auto flag, tester code and facts never reach the provider | :177 | A7 | existed |
| 22 | Documented refusal codes show their own notice in TH / EN / ZH (incl. `ai_off_personal_data`, `ai_off_auto_filter`) | :36, :355-357 | e2e 8 (four codes, Thai) | **added R7** |
| 23 | A note to a person stops one-tap | :403 | `pc-guard-onetap-notes.test.js` (in no lock) | existed; **joined the set** unchanged |
| 24 | Japanese / Korean script never one-tap; preview always open; Worker refuses unpreviewed JA / KO text (`ai_off_jako_preview`), a JA / KO photo (`ai_off_jako_photo`) and auto requests even when previewed | `PC-JK-RESULTS.md`:27-31 | `pc-jako-policy.test.js` (in no lock) | existed; **joined the set** unchanged |
| 28 | One-tap allowance given back when a request is refused before a provider call | :177 | A3 (fails when the refund is removed) | existed |
| 29 | A changed provider chain turns one-tap off | :159-160, :364 | `lensiq-ai.test.js` (`LQAI.rememberedConsent`; outside the live-scan set) | existed |
| 30 | "Turn the pack" hint after a side read with nothing on the checklist | `PC-JK-RESULTS.md` §5 | `pc-live-turn.test.js` (in no lock) | existed; not locked |
| 31 | Monthly budget cap per Product Check feature: always set; over the cap refused before any provider call | owner decision 96; `backend/src/ai/gateway.js` (reserveBudget) | `pc-live-tap.test.js` T3 (gateway-wide budget tests in `backend-ai-gateway.test.js` are in no lock) | **added T3** |
| 25 | EN / ZH complete, 360 px without horizontal scroll, controls >= 44 px | :109 | e2e 10 | existed |
| 26 | Personal data to AI 0 on P7 / P7b | :71 | `live-leak-score.mjs` (locked measurement) | existed |
| 27 | First on-device result <= 1 s; AI fields <= 3 s | :139-147 | `live-measure.mjs` (measurement outside the repo, not a pass/fail test) | **no check added**: needs a real phone; a CI timing test would not be deterministic. Still open (4x proxy misses both for OCR / AI) |

- Locks: R1-R7 and the two joining files locked BEFORE the first run (commit `1ff1bd46`, field lock
  `locked-2026-11-17-release-criteria.sha256`). First run: R4 failed on the product (fixed, test unchanged); R5 and R6 failed
  on test setup (a regex against a JSDoc cast; a 2023 clock that made the gateway answer `not_configured`). Re-lock (2),
  setup only, no assertion loosened: commit `686e0bfe`, field lock `locked-2026-11-17-release-criteria-r2.sha256`.
- Owner decision 96 = ก (2026-11-18): `tests/unit/pc-live-tap.test.js` T1-T3 locked before the first run (commit `8f9e9c07`,
  field lock `locked-2026-11-18-tap-rule.sha256`). First run: T1, T2 pass; T3 failed on test setup (a 0.05 USD cap is not
  reached in 60 taps at 700 micro-USD each). Re-lock (2), cap 0.01 USD, no assertion changed: commit `896606c8`, field lock
  `locked-2026-11-18-tap-rule-r2.sha256`. The 6 / minute and 150 / day caps stay locked in A6 and R6.

Reviewer verified (independent, 2026-11-18): the release criteria were rebuilt from LIVE-SCAN-RESULTS.md and PC-JK-RESULTS.md, and every one maps to a check. No criterion lacks a check. Row 18 means "one round per tap" (pc_fields + pc_claims; per-product dedupe applies only to the removed automatic path). Already checked but not listed: allowance refund (A3), provider-chain change ends one-tap (lensiq-ai.test.js), JA/KO Worker rules (pc-jako-policy). The product was mutated in a scratch copy for 11 key mutations: auto photo (A7), 150/day (R6, twice), already-sent and consent (pc-live), tester gate (A1), JA/KO preview, Worker previewed and auto previewed (pc-jako-policy), scene cut (R4), fps (R1), note-to-person (onetap-notes); a twelfth, the allowance refund, was also caught (A3). Every one made a test fail. The test file was committed in the same commit as each lock line (cc638713 in 1ff1bd46, 0dfbb137 in 686e0bfe). Field lock files are new only (locked.sha256 untouched since Nov 12), and eval-guard repo shows 0 mismatches (244 files). Re-lock 2 changes are setup-only: R5 EQUAL, R6 EQUAL. The sameObject fix is a strict subset of the old match, so it only adds fresh readings; the e2e merge check is green. Unit pc/eval-guard/backend-pc 326/326; CI unit 2402/2402 and live e2e 10/10. Item 27 (timing) remains open pending a real phone.

Decision-96 tests T1–T3 (8f9e9c07, 896606c8) reviewed separately — see REVIEW.md addendum.

## Ledger lines land with the lock (owner decision 110 ก condition 4, 2026-11-18)

Three re-locks had no repo ledger line (2026-11-18): `lock` wrote only the copy name (`relock-8/tests/e2e/…`,
`relock1/cat-pages.test.js`), and a re-lock in `promo-basics.sha256` did not replace the older hash in the other lock
files. They were fixed by three late entries (owner decision 110 ก, below). The cause is fixed in `tools/eval-guard.mjs`:

- `lock <phase> <file>[=<repo path>|=-]` writes, in the same block of `evals-locks/<phase>.sha256`, one
  `<sha256>  <repo path>  # repo file (same commit as lock <UTC>; field: ~/LENSIQ-field/evals/<phase>/<rel>)` line for every
  field file whose repo copy it finds (a trailing part of its path, or the same unversioned name for code / JSON files under
  `tests/`, `tools/`, `docs/` or in the ledger; `a.test.r2.js` → `a.test.js`), or that is named after `=`. `=-` records
  `# field only <rel>`. It refuses and writes nothing when the repo copy differs, so the repo file is copied first and the
  lock, the field record and the ledger line go into one commit. Other lock files whose latest hash for that repo path is
  older get the same repo line appended (no cross-file conflict left behind).
- `repo` fails, for lock blocks stamped `# locked <UTC>` at or after `LEDGER_FROM` (2026-11-18T02:26:42Z): L1 a field lock
  whose file has a repo copy without a same-hash repo ledger line (or `# field only`); L2 a `# repo file` line without its
  field copy (a same-hash field line in that lock file, or a `field:` reference). On every line, a `field:` reference must
  name a hash line of `evals-locks/<phase>.sha256`, and a `late entry` line must carry one.
- `repo --field` (local only; CI has no `~/LENSIQ-field`) also checks on disk that every such field copy exists with that
  hash and is listed in its phase's `locked.sha256`. `repo --history` lists L1 gaps in blocks stamped before
  `LEDGER_FROM` (57 on 2026-11-18; reported, not failed: fixing them needs late entries, an owner decision).
- Tests: `tests/unit/eval-guard-ledger.test.js` (locked in `evals-locks/eval-guard.sha256` before the change), with negative
  controls: a field lock without its ledger line fails; a ledger line without its field copy fails; a late entry without a
  valid `field:` reference fails; `--field` fails on a missing, changed or unlisted field copy.

Late entries 2026-11-18 (owner decision 110 ก; additions only, each checked against the file and the field record):

| File | sha256 | Original re-lock | Commit | Field record | Appended to |
|---|---|---|---|---|---|
| `tests/e2e/line-wrap-exceptions.json` | 5515fb3d | line-wrap relock-8, 2026-11-17T20:54:01Z (`line-wrap.sha256:49`) | 9cc74c28 | `~/LENSIQ-field/evals/line-wrap/relock-8/…`, `locked.sha256:27` | `line-wrap.sha256` |
| `tests/unit/cat-pages.test.js` | fc67978e | promo-basics RE-LOCK 1, 2026-11-17T17:50:04Z (`promo-basics.sha256:12,15`) | 20526484 | `~/LENSIQ-field/evals/promo-basics/relock1/cat-pages.test.js`, `locked.sha256:5` | `fortune-no-demo.sha256` |
| `tests/unit/fortune-no-demo.test.js` | 047f5a00 | promo-basics RE-LOCK 1, 2026-11-17T17:50:04Z (`promo-basics.sha256:13,16`) | 20526484 | `~/LENSIQ-field/evals/promo-basics/relock1/fortune-no-demo.test.js`, `locked.sha256:6` | `fortune-no-demo.sha256` |

`fortune-no-demo.sha256` held the older hashes of both files, so the new line there supersedes the older entries in
`crisis-v3.sha256` and `crisis-rules-1323.sha256` too. After: `eval-guard repo` 0 mismatches.

## `lock` never overwrites or loses a field copy (inbox entry 31 item 2, 2026-12-03)

Why: on 2026-11-23/24 faceread-90 and fortune-90 field copies were re-locked in place (`cp tools/x.mjs <phase>/` then
`lock`), and one locked copy was moved away, although the relockN/ rule (incident 153) already forbade it. `lock` hashed
whatever was on disk, so nothing stopped it. Since branch `eval-guard-no-overwrite`, `lock` refuses, writing nothing:

- **N1 changed in place**: a file whose path the phase already recorded with a different LATEST hash: any unmarked line
  of `evals-locks/<phase>.sha256` or of the field `locked.sha256`, and in the field `locked.sha256` also lines marked
  `# repo file` (that record describes field files). The message names the next free folder in the style of the latest
  one (`relock-3/` -> `relock-4/`, `relock2/` -> `relock3/`; `relock-223`-style decision folders are not counted). Put
  the new version there and lock that path; restore lost bytes from git into `restored-<commit>/`.
- **N3 missing**: any lock of a phase while a path on an unmarked line of either record is missing on disk. `# retired`
  does not excuse a field copy: field copies are never moved or deleted. Lines marked `# repo file` name repo files and
  are not looked for on disk.
- **The only excuses for a missing path** (every unmarked line for that path must qualify, and its first folder must be
  a folder at the repo root, e.g. `tests/`, `tools/`):
  - (a) the repo file at that path exists now with exactly the recorded hash;
  - (b) the same lock block of the same record has a twin: another unmarked, non-repo path with the same hash whose
    file is on disk with that hash (the bytes are kept in the field under that name; eval-guard `locked.sha256` lines
    7-8: `tests/unit/eval-guard.test.js` + `eval-guard.test.v2.js`);
  - (c) legacy line (block stamped before `LEDGER_FROM` 2026-11-18T02:26:42Z, or unstamped) whose path and hash the
    phase's repo ledger marks `# repo file` (old field records copied repo lines without the mark);
  - (d) legacy line and the phase folder has no folder named like the path's first folder (old imported ledgers listed
    repo files unmarked; no field copy ever sat under `<phase>/tests/`, e.g. tryon-mvp).
  Since `LEDGER_FROM`, `lock` writes field lines only into the field record, so a newer unmarked line is a field copy;
  (c) and (d) never apply to it. Repo bytes with a DIFFERENT hash never excuse anything. Known limit of (a): a deleted
  field copy whose exact bytes are still the repo file is accepted (the bytes are not lost; restore them into the
  field from the repo or git).
- Same bytes at the same path, and new paths, lock as before. Nothing that was refused before is accepted now.

Phases still refused by N3 on 2026-12-03 (read-only replay; restoring them is an owner decision): faceread-90
(`tests/report-late.e2e.mjs`, moved 2026-11-23), attendance-face (4 model files under `models-dl/`), fortune-honest
(3 legacy lines written with the phase name in the path), hall-detector (legacy glob line `images/*.jpg`), nutrition and
nutrition__v2..v5 (legacy image lines, 141-349 each), palm__owner-photos (7 owner photos not on disk).

## `repo --field` accepts a restored copy with the exact hash (owner-channel entry 42, pin-5, 2026-12-03)

Why: field copies overwritten in place keep their ledger lines (append-only), and their original bytes were restored from
git into `restored-<commit>/` folders, so `repo --field` reported "differs on disk" for them for good. Since pin-5, a
ledger line whose field path DIFFERS on disk is satisfied by `<phase folder>/restored-<x>/<same file name>` whose sha256
EQUALS the ledger hash, and only then:

- the copy is a regular file (not a symlink) directly inside a real folder named `restored-*` that sits directly in the
  SAME phase folder, with exactly the same file name (case included) as the ledger path's last part;
- still reported: no restored copy, a different hash, a same-hash copy anywhere else (`relockN/`, `relock-N/`, other
  folders, deeper folders, another phase), a copy under another file name;
- not excused: a field path MISSING on disk, and the `locked.sha256` listing of the ledger hash;
- `lock` is unchanged (it still refuses a file changed in place, restored copy or not).

Test locked first: `tests/unit/eval-guard-restored.test.js` (17 tests; 12 pass / 5 fail on the pin-4 guard, 17 / 17
after). Locked 2026-12-03T03:57:24Z as `~/LENSIQ-field/evals/eval-guard/pin-5/` (`eval-guard.mjs` 551fae2c,
`eval-guard-restored.test.js` d3a89277); pin-4 files untouched.

Real field (`node tools/eval-guard.mjs repo --field`): before 15 "differs on disk" lines, after 0. Cleared: faceread-90
lines 3, 8, 15, 19, 25, 35 and fortune-90 line 11 (restored 2026-12-03, entry 36), and also the 8 older lines examlab-90
6, 7, 8, 12, 16, pii-guard 2, seller-settings 3, 4. Those 8 were expected to stay reported on the belief that they had no
restored copy; that was wrong: restored copies with the exact recorded hash already existed (restored 2026-11-19/21,
recorded as field lines in their lock files: examlab-90 lines 26-30, pii-guard line 15, seller-settings lines 99-100), so
the rule clears them.

### pin-6: the current bytes must be a later lock of the same path (Fable review of pin-5, 2026-12-03)

pin-5 was not stricter-or-equal: it never looked at the bytes now at the field path, so it also excused (1) never-locked
bytes at the field path, (2) bytes recorded on no ledger line, and (3) a field path rolled back to OLD while the latest
line says NEW, whenever `restored-*/` held the line's hash. Since pin-6 a line whose field path differs on disk is
excused only when BOTH hold:

- `<phase folder>/restored-*/<same file name>` holds the line's hash (pin-5 conditions unchanged), and
- the bytes now at the field path are recorded for that SAME path on a LATER line of the SAME lock file
  (`evals-locks/<phase>.sha256`). (Corrected by pin-7 below: "a later line" was any later line, a `# repo file` line
  included, and an older hash that recurs later hid a rollback, so "the path was re-locked after the line" did not hold
  in every case pin-6 excused.)

pin-6 excuses a subset of what pin-5 excused, but not a subset of what pin-4 reported (see pin-7). Test locked first: `tests/unit/eval-guard-restored-current.test.js`
(10 tests; 4 pass / 6 fail on pin-5, 10 / 10 after; the 17 pin-5 tests still pass). Locked 2026-12-03T04:23:30Z as
`~/LENSIQ-field/evals/eval-guard/pin-6/` (`eval-guard.mjs` 5433a758, `eval-guard-restored-current.test.js` c2e2307c);
pin-4 and pin-5 files untouched. Real field: still 15 cleared, 0 remain (every one of the 15 lines has a later line for
its path whose hash is the bytes now on disk).

Omissions and limits, stated plainly:

- The restored copy is still matched by file NAME, not by the path's relative name: the real copies are flat
  (`fortune-90/restored-faca24d9/fortune-cut-check.mjs` for `v2/fortune-cut-check.mjs`; examlab-90
  `restored-4aac0db4/exam-states.e2e.mjs` for `tests/e2e/exam-states.e2e.mjs`), and matching the relative path would
  report them again. A copy for `a/x.mjs` can therefore count for `b/x.mjs` of the same phase, but only with exactly the
  line's hash (the bytes are kept either way) and only when `b/x.mjs` was re-locked later to its current bytes.
- The 8 restored copies of 2026-12-03 (faceread-90 x7, including `restored-f667c880/report-late.e2e.mjs`, and
  fortune-90 x1) are recorded only in the docs late entries of commit aa4d3217 (section "Incident 2026-11-23 to
  2026-11-24" below), not as lock lines in `evals-locks/faceread-90.sha256` / `fortune-90.sha256` or in the field
  `locked.sha256`, unlike the older 8 (recorded 2026-11-21 as field lines plus `# field only`). A read-only replay of
  `lock`'s no-overwrite check on 2026-12-03 finds no N1/N3 refusal for them, so they can be locked through the guard
  (`<file>=-`, field only) as a separate owner decision; pin-6 does not depend on it.

### pin-7: the current bytes must be the LATEST unmarked lock of the path (Fable re-review of pin-6, 2026-12-03)

pin-6 still excused two cases pin-4 reports: (H1) a later `# repo file` line whose repo path equals the field path
(examlab-90 line 39 `tests/e2e/exam-widths.e2e.mjs # repo file (... field: .../relock-223/...)`, also line 44) counted
as a re-lock of the field copy, so overwriting the field copy with the repo bytes and putting the old bytes in
`restored-*/` was clean; (H2) OLD, NEW, OLD, NEW with OLD on disk and NEW restored was clean because a later OLD line
existed. Since pin-7 a line whose field path differs on disk is excused only when ALL hold:

- `<phase folder>/restored-*/<same file name>` holds the line's hash (pin-5 conditions unchanged);
- the bytes on disk equal the hash of the LATEST UNMARKED line (not `# repo file`) for that path in the same lock file
  (`evals-locks/<phase>.sha256`), i.e. the current field lock of the path; and
- that latest line comes after a line for the path with the hash being excused.

pin-7 excuses a subset of what pin-6 excused. Every case it excuses is a field path whose current bytes are the hash of
its latest line not marked `# repo file` (exact marker), that line coming after the excused line, with the excused
bytes kept in `restored-*/`; pin-4 reported these only
because the overwritten older line never goes away (append-only). Test locked first:
`tests/unit/eval-guard-restored-latest.test.js` (6 tests: H1, H2, the examlab-90 shape and controls; 4 pass / 2 fail on
pin-6, 6 / 6 after; the 17 pin-5 and 10 pin-6 tests still pass). Locked 2026-12-03T04:41:53Z as
`~/LENSIQ-field/evals/eval-guard/pin-7/` (`eval-guard.mjs` 12062904, `eval-guard-restored-latest.test.js` 4c2021d0);
pin-4, pin-5 and pin-6 files untouched. Real field: still 15 cleared, 0 remain; the excusing line of each is the last
unmarked line for its path (examlab-90 lines 20, 21, 17; faceread-90 lines 18, 41, 38; fortune-90 line 17; pii-guard
line 5; seller-settings lines 21, 15).

Residuals (Fable re-review of pin-7, 2026-12-03). Each needs only lines ADDED to a lock file (no edit of an existing
line), and not every one is a hand edit: F3 needs one honest-looking late-entry line, after which nothing is edited, and
the old pre-pin-4 copies of `tools/eval-guard.mjs` in other worktrees (and `eval-locks-import`) can write the F4 line or
an in-place re-lock themselves, since they never ran the N1 check. The current `lock` never writes such a line. Closed by
pin-8 and the CI check below:

- Hand-appended later line with the overwritten bytes plus the old bytes in `restored-*/`: excused. For a plain field
  path the line must go into BOTH `evals-locks/<phase>.sha256` and the field `locked.sha256` (the listing check). For a
  mirrored path under a folder named like a repo root folder (e.g. `<phase>/tests/e2e/x.mjs`), editing the REPO lock
  file alone suffices (F2).
- F1 marker spelling: only the exact `# repo file` marker counts as marked. A hand-written repo lock line with a variant
  (`# Repo file`, `# repo-file`, or a bare `(field: …)` without the marker) counts as an unmarked line and so can revive
  H1.
- F3 legacy shape: a repo listing in a block stamped before `LEDGER_FROM` (unmarked repo path, written by old imports)
  counts as an unmarked line for that path.
- F4 marked self-reference placed last: a hand-written `# repo file` line for the path whose `field:` names the path
  itself, appended as the last line.

Recorded follow-up, pin-8: done, see the next section.

### pin-8 and the CI check: only verified lines excuse; lock files change by clean appends only (2026-12-03)

`tools/eval-guard.mjs` (pin-8, branch `eval-guard-pin8`):

- The "latest" line that may excuse a differing field line (pin-7) counts only if `repo --field` itself verifies that
  line as a lock of its own path: unmarked, no `field:` reference, not a late entry, stamped at or after `LEDGER_FROM`
  (so no pre-`LEDGER_FROM` repo listing), and its hash listed for the path in the field `locked.sha256`. This closes F1
  (variant markers), F2 (a line added to the repo lock only is not listed in the field record) and F3 (legacy lines).
- `repo` (with or without `--field`) reports a hash line that carries `field:` without the exact `# repo file` marker.
- A `field:` reference must name an UNMARKED hash line of `evals-locks/<phase>.sha256`; a `# repo file` line cannot be
  its own field copy (F4). No line on main was affected.
- The header comment of `tools/eval-guard.mjs` describes the pin-8 rule. `lock` is unchanged.

Test locked first: `tests/unit/eval-guard-restored-eligible.test.js` (8 tests; 3 pass / 5 fail on pin-7, 8 / 8 after;
the pin-4..7 tests all still pass). Real field: still 15 cleared, 0 remain (each of the 15 excusing lines is verified:
examlab-90 lines 20, 21, 17; faceread-90 lines 18, 41, 38; fortune-90 line 17; pii-guard line 5; seller-settings lines
21, 15).

CI (`tools/eval-locks-diff-check.mjs`, a step of the `pii` job, which has the full history): compares
`evals-locks/*.sha256` of the merge base with main (workflow_dispatch, pull request; on main itself the parent commit)
or of the pushed range with HEAD, and fails when

1. an existing line is edited or removed (byte for byte, comments included) or a lock file is deleted;
2. an added unmarked hash line names a path whose previous latest unmarked hash in that lock file differs (N1 enforced
   in CI, for stale-branch tools and `eval-locks-import`). A `# repo file` line never changes a path's latest unmarked
   hash. History is not re-judged, but only in a lock file ABSENT from the base (pin-9): there, lines under a
   `# locked <UTC>` header stamped before 2026-11-20 (the relockN/ rule, decision 153 ก) are accepted, because re-applied
   branches carry old blocks (fortune-print's `print-report.sha256` and `fortune-share-print.sha256` are new on that
   branch and hold the in-place re-locks of 2026-11-16/17). In a lock file of the base every added line is judged,
   whatever its header says (pin-8 also accepted a back-dated header appended to an existing file: Fable blocker on
   eef69aed), and since pin-10 it is parsed as the guard parses it (at d9adad29 a final added line ending CR LF was
   not read as a hash line, so checks 2-4 skipped it: Fable blocker on d9adad29);
3. an added hash line carries `field:` without the exact `# repo file` marker;
4. an added `# repo file` line whose `field:` names its own path (same phase) with a hash that is not that path's
   latest unmarked hash;
5. (pin-10) an added line holds CR, a tab, another control character (NUL, VT, FF, ESC, ...), DEL, a byte-order mark or
   a Unicode line separator (U+0085, U+2028, U+2029): lock files are plain LF text, and the check fails closed wherever
   the guard could read a line differently. No lock file on main or on `origin/fortune-print` holds one.

Checked clean on 2026-12-03: main (parent commit), main since 21c6bb0a and since the pin-4 lock (the pin-4..7 chain),
and `origin/fortune-print` against its merge base (its relock4 lines included). Test locked first:
`tests/unit/eval-locks-diff-check.test.js` (9 tests). Locked 2026-12-03T08:48:26Z as
`~/LENSIQ-field/evals/eval-guard/pin-8/` (`eval-guard.mjs` 4376962d, `eval-guard-restored-eligible.test.js` 0976dd5b,
`eval-locks-diff-check.mjs` 87048d22, `eval-locks-diff-check.test.js` 9060be31); pin-4..7 files untouched.

pin-9 (2026-12-03, Fable ruling on eef69aed): the history exception above was limited to lock files absent from the base
(it also applied to existing files at eef69aed, so CI check 2 could be bypassed there); lock file names are read with
`git ls-tree -z`. Test locked first: `tests/unit/eval-locks-diff-check-history.test.js` (5 tests; 2 pass / 3 fail on
eef69aed; the marked-line case catches a tool that lets `# repo file` lines reset the latest hash). Locked
2026-12-03T09:12:50Z as `~/LENSIQ-field/evals/eval-guard/pin-9/` (`eval-locks-diff-check.mjs` ba5967be,
`eval-locks-diff-check-history.test.js` 3245426f); `tools/eval-guard.mjs` is unchanged since pin-8; pin-4..8 files
untouched. Still clean: `origin/fortune-print` against 21c6bb0a, 21c6bb0a..eef69aed, de1d0298..eef69aed.

pin-10 (2026-12-03, Fable verdict on d9adad29): lock lines are parsed as the guard parses them and check 5 was added.
Test locked first: `tests/unit/eval-locks-diff-check-chars.test.js` (6 tests; 2 pass / 4 fail on d9adad29: CR LF in the
rule 2, 3 and 4 forms, CR-only, tab, NUL, VT, FF, DEL, BOM, NEL, LS, PS, ESC). Locked 2026-12-03T10:03:56Z as
`~/LENSIQ-field/evals/eval-guard/pin-10/` (`eval-locks-diff-check.mjs` aa08e21d, `eval-locks-diff-check-chars.test.js`
66b59327); `tools/eval-guard.mjs` unchanged since pin-8; pin-4..9 files untouched. Still clean: `origin/fortune-print`
against 21c6bb0a, origin/main~1..origin/main, origin/main..d9adad29, 21c6bb0a..d9adad29. Probed and parsed alike by the
guard and the check (no fail-closed needed): trailing spaces, non-breaking spaces as separators, non-ASCII text.

Remaining residuals of the CI check, stated plainly:

- A block with a back-dated `# locked` header (before 2026-11-20) in a lock file that is NEW in the checked range is
  taken as history by check 2, including a file added benignly in one commit and given a back-dated block in a later
  commit of the same range (the range diff sees one new file). It is visible in `git diff` and review.
- A force-push to main whose old tip is gone leaves no usable "before": the step then checks only HEAD~1..HEAD.
- Up to eef69aed, lock file names with non-ASCII characters were skipped in `--head` mode (git quotes them); since
  pin-9 they are read NUL-separated. All 158 current names are ASCII.
- The guard alone (`repo --field`) still accepts an in-place line written to BOTH records with the old bytes in
  `restored-*/`; only CI check 2 stops it (in an existing lock file), which is why the check must parse lock files
  exactly as the guard does (pin-10).
- Path spelling variants (e.g. `./x.mjs`, `x.mjs ` with a trailing space) are normalised alike by both; other spellings
  of the same file (case, `a//x.mjs`) are a new path to CI check 2 and pass it; per the Fable review the guard catches
  them (the old path's line still differs on disk). Not separately probed in pin-10.
- Push-range bypass: on a push to main the base is `github.event.before` (`.github/workflows/ci.yml` line 167), so a
  first push that edits a lock line turns CI red, and a second push that appends anything is checked only against the
  first and turns green, leaving the edit on main. Only the red run of the first push records it.
- The workflow and the tool run from the checked commit's own tree: a pull request or branch that deletes the step
  (ci.yml lines 158-172), adds `continue-on-error` or edits `tools/eval-locks-diff-check.mjs` passes its own run; the
  `eval-guard repo` step (ci.yml line 60) can be removed the same way. Such a change is visible only in review.
- Nothing on GitHub enforces the check: main is not a protected branch and the repo has no rulesets (checked
  2026-12-06 with `gh api`); the only workflow that waits on CI is pages-lfs (deploy runs only after a green CI on
  main), which does not stop a merge. The check is advisory until the owner turns on a required status check for
  main. That is a repo setting only the owner may change.

## Lock records reconciled 2026-11-18

Merge of main 8a0f5c7d into eval-guard-repo (commit a7552075; conflicts in `fortune-honest.sha256` and `merit.sha256`
resolved append-only: this branch's lines, then main's). `eval-guard repo` then showed 8 mismatches; coordinator option ข
(2026-11-18): reconcile each with evidence. Lines appended only; no test file changed.

| # | File | Mismatch | Evidence | Bytes vs old lock | Action |
|---|---|---|---|---|---|
| 1 | `tests/e2e/crisis-net-hotfix-e.e2e.mjs` | `crisis-net-hotfix.sha256` latest f312ef6b vs `crisis-v3.sha256:141` / `crisis-net-hotfix-r2.sha256:16` 1363d3d1 (= file) | v2 f312ef6b commit e4c15069; relock-merge 11621c93 commit 58c9a850 (`crisis-v3.sha256:96-105`, CRISIS-V3-RELOCKS.md row 95, owner decision 2026-11-17 crisis v3); relock-fix-2 1363d3d1 commit 44f8d16f (`crisis-v3.sha256:138-141`, row 137, test fault). Field copies: `crisis-net-hotfix-r2/crisis-net-hotfix-e.v2.e2e.mjs`, `crisis-v3/relock-merge/`, `crisis-v3/relock-fix-2/` | WEAKER in letter vs f312ef6b, by owner decision (E2 / E4 card and no-shuffle become the v3 crisis state with no card; E5 accepts the top-bar tel:1323 when no reading is shown); "no daily / siamsee / share" and the 44 px tel:1323 kept | re-lock line in `crisis-net-hotfix.sha256` pointing to `crisis-v3.sha256:141` |
| 2 | `tests/e2e/crisis-net-hotfix-inventory.json` | latest lock 074e8b3d, file f3c0caaa, no repo record | changed in commit 4fbec46c (crisis escape guard findings); `git show 4fbec46c`: 79 lines added, 0 removed (compat inputs `#cpNick0` … with `covered_by`); parent bytes = field copy `crisis-net-hotfix-r2/crisis-net-hotfix-inventory.json` (074e8b3d); new bytes locked as field copy `crisis-escape-guard/crisis-net-hotfix-inventory.v4.json` (`crisis-escape-guard.sha256:9`, 2026-11-17T03:33:13Z) | STRICTER (rows added only) | "late record" re-lock line in `crisis-net-hotfix.sha256` |
| 3-6 | `tests/e2e/crisis-v3-pre.e2e.mjs`, `-pre-en`, `-pre-zh`, `tests/unit/crisis-v3-pre.test.js` | locked (`crisis-v3.sha256:114-120`), not in the repo | deleted in f45b9aa7, owner decision 84 = ก (option ข pre-line and `LENSIQ_CRISIS_PRELINE` removed; CRISIS-V3-RELOCKS.md:144). Successors, all present and locked: `crisis-v3-a/b/c/d.e2e.mjs`, `crisis-v3.test.js` U3 / U4 (`crisis-v3.sha256`), `crisis-rules-1323*.e2e.mjs` / `crisis-rules-1323.test.js` / `-g.test.js` (`crisis-rules-1323.sha256`) | n/a (removed feature; rule d "closing line only at the end" stays asserted) | `# retired` lines in `crisis-v3.sha256` |
| 7 | `tests/unit/crisis-v3-r2.test.js` | locked (`crisis-v3.sha256:165`), not in the repo | renamed in 08ec51f6 to `tests/unit/crisis-net-fallback.test.js`, same bytes 1c430554 (`crisis-v3.sha256:170-171`, CRISIS-V3-RELOCKS.md:169) | EQUAL (same bytes) | `# retired` line in `crisis-v3.sha256` |
| 8 | `tests/unit/face-capture-r2.test.js` | locked (`face-capture.sha256:25`), not in the repo | renamed in 9f255cdb to `tests/unit/face-capture-stability.test.js`, same bytes 7edcbeb9 (`face-capture.sha256:30-32`) | EQUAL (same bytes) | `# retired` line in `face-capture.sha256` |

After: `node tools/eval-guard.mjs repo` OK, 0 mismatches (293 locked repo files, 12 retired, 2 pending).

## Known issues in locked files

Locked files are not edited. Known problems are recorded here and fixed in the next set.

- `fortune-honest__fresh-2026-11-14c`: 14c analyze.mjs crashes on rule-f fails without `where`; review 4 used a
  null-safe copy differing in two lines; fixed in 14d. (`fortune-honest__fresh-2026-11-14d/analyze.mjs` shows such a
  fail as `flow`; the pass logic is unchanged.)

## ภาษาไทย

กฎของเจ้าของ (13 พ.ย. 2026): ชุดทดสอบหรือชุดวัดผลที่ล็อกแล้วทุกชุดต้องเก็บไว้ที่ `~/LENSIQ-field/evals/<phase>/`
และต้อง commit ค่า sha256 ของทุกไฟล์ไว้ใน repo ที่ `evals-locks/<phase>.sha256` ก่อนวัดผลครั้งแรก เครื่องมือวัดผลทุกตัวจะเรียก
`tools/eval-guard.mjs` ก่อน ถ้าไฟล์ไม่อยู่ในโฟลเดอร์นั้น ถ้า hash ไม่ตรงกับที่ commit ไว้ หรือถ้าไฟล์ล็อกยังไม่ได้ commit
เครื่องมือจะไม่วัดผล ชุดที่อยู่แค่ในเซสชันของ agent หรือในโฟลเดอร์ชั่วคราวไม่นับเป็นชุดที่ล็อกแล้ว
ใช้คำสั่ง `node tools/eval-guard.mjs lock <phase> <ไฟล์>` เพื่อล็อก แล้ว commit ไฟล์ใน `evals-locks/` และใช้คำสั่ง
`node tools/eval-guard.mjs check <phase> <ไฟล์>` เพื่อตรวจ ผู้ตรวจอิสระที่เขียน harness ไว้นอก repo ต้องรัน check ก่อนวัดผล
และแนบผลลัพธ์ทั้งหมดไว้ในรายงาน
ชื่อ phase ต้องเป็นตัวพิมพ์เล็ก คำสั่ง `node tools/eval-locks-import.mjs` คัดลอกไฟล์ล็อกที่อยู่ข้างชุดข้อมูลเข้ามาใน `evals-locks/`
โดยเพิ่มบรรทัดต่อท้ายเท่านั้น ไม่แก้หรือลบบรรทัดเดิม และรายงานไฟล์ที่หายไปหรือไฟล์ล็อกที่ถูกเขียนทับ
- `fortune-paid` (2026-11-15): locked before `fortune-paid.js` existed (unit 0/1). The e2e file was re-locked once after its
  first run, test-setup fixes only (readings without in-depth text have nothing to sell, so they now must show no paid block and
  no price, with a coverage minimum instead; tab-free pages added; crisis groups found by element; the off snapshot waits for
  the page's own Thai line breaking). The reason is written in `evals-locks/fortune-paid.sha256`. Unit file unchanged.
- `fortune-paid` re-lock (2) (2026-11-15): after the independent review of ed6a0a6 (NOT OK, F1 belief remedies paid-only,
  F2 flying stars 2/5 and avoid-warnings paid-only), two NEW files were locked before the fix
  (`tests/unit/fortune-paid-guidance.test.js`, `tests/e2e/fortune-paid-guidance.e2e.mjs`). Before the fix: unit 2 pass / 3
  fail (306 + 133 readings). Earlier locked files unchanged.
- `fortune-paid` re-lock (3) (2026-11-15): round-2 review of ce6dc1c NOT OK (guidance still paid outside known wordings). New
  file `tests/unit/fortune-paid-provenance.test.js` locked before the fix: the gate is provenance (guidance fields of the facts,
  caution-marked paragraphs, restraining / caution items), not word lists. Before the fix: 2 pass / 2 fail (645 readings).
- `fortune-paid` re-locks (4)–(6) (2026-11-15): (4) plan / conversion / funnel tests locked before the build (owner order
  2026-11-15 (2)); (5) recommended-sources tests, reason "owner decision 2026-11-15 replaces Remedies and merit"
  (decision 46 ก; no earlier assertion encoded the old rule, every hard-limit test kept); (6) plan e2e test-setup fix after its
  first run (the ladder is checked only on readings with offers; no offers = no panel and no price, now asserted).
- `fortune-paid` re-lock (7) (2026-11-15): round-3 review of 826bbd9 NOT OK. New `tests/unit/fortune-paid-negstate.test.js`
  locked before the tags; the plan unit / e2e tests changed by the coordinator's round-3 order (199 row only with monthly
  content; made-for headline only in Thai, never on astro / bazi). Reason in `evals-locks/fortune-paid.sha256`.
- `fortune-paid-fresh-2026-11-16` / `-16b` (2026-11-16): fresh synthetic sets for the two fortune-paid leak counts
  (`tools/fortune-paid-leaks.mjs`). Set (a) was measured once before any change (A 261 readings / 281 parts, B 7 / 7) but its
  Thai detector matched ท้อ inside สะท้อน (181 parts) and ลังเล inside อย่าลังเล; set (b) has new inputs and only those two
  patterns fixed. Set (b): before A 85 / 86, B 12 / 12; after A 0 / 0, B 0 / 0 (2,700 readings). `fortune-paid` re-locks
  (8)–(9): affiliate label test; the seller-link global became `LQ_FORTUNE_SELLER_LINKS` (it collided with the back
  office citation list `LQ_FORTUNE_SOURCES`).
- `fortune-paid-review-2026-11-16` (2026-11-16): the independent reviewer's fresh set (1,260 readings), imported by copying
  its `locked.sha256` as is (`tools/eval-locks-import.mjs` stopped on an unrelated missing file in `pc-f/review`). Re-measure
  only; never tuned against. The builder's 0 / 0 on `fortune-paid-fresh-2026-11-16b` came after tuning on that set and is not
  an independent number. `fortune-paid` re-lock (10): review D1–D3 and the switch-off identity test, before the fix.
- `planner-occasions` (2026-11-18): locked before the occasions build on planner.html (unit O1–O6, e2e G1–G5, regression
  snapshot of move / shop / work from origin/main b2a6e76). Re-lock (1), before any measurement of the build: the ไหว้ครู
  sources say Thursday only, so for an owner whose kalakini day is Thursday the planner lists no day; O6 asserts exactly that
  for a one-weekday rule on the owner's kalakini day and "some days" everywhere else. Nothing else changed.
- `fortune-cards` (2026-11-18, branch `fortune-cards-clean`, base b2a6e76): owner order 2026-11-18 (fortune cards clean, disclaimer
  once). New `tests/unit/fortune-cards.test.js` and `tests/e2e/fortune-cards.e2e.mjs` locked before the change (unit 2/8, e2e 2/5 before).
  Re-lock (relock-1) of `cat-pages.test.js`, `categories.e2e.mjs` and `fortune-live.test.js`, reason "owner decision 2026-11-18: fortune
  cards carry no accuracy field; business products unchanged": only category 6 may have no accuracy line; every other page and card
  keeps the at-least-one-line-with-source rule; the fortune claim key `cat.c.fortune` and the index per-card disclaimer are no longer
  required. Pointer lines appended to `evals-locks/fortune-no-demo.sha256` and `evals-locks/fortune-live.sha256`.
  Re-lock 2 (same reason, found by the full unit suite after the build): `tests/unit/fortune-sources.test.js` required the
  "where the numbers come from" section on `cat-fortune.html`; now all six non-fortune category pages must keep it and
  `cat-fortune.html` must not have it.
  Re-lock 3 (test-setup only, after the first e2e run on the build): `fortune-cards.e2e.mjs` scrolls cards into view with
  behavior "instant" (the site's smooth scrolling made the test read a card's position mid-scroll). No assertion changed.
- `planner-occasions-labels` (2026-11-19, branch `planner-occasions`): owner decisions 114–117. Locked before the build: unit C1–C5
  (`tests/unit/planner-occasions-labels.test.js`: every occasion and rule has a source class text / modern in the code and in
  `docs/planner-occasion-sources.json`; the classification; the label in TH / EN / ZH; no tradition wording on modern items, with the
  Thai `evenMonth` reason of move declared as frozen by the locked planner-occasions O5 snapshot until the move / shop / work work; source
  notes stay internal) and e2e V1–V4 (`tests/e2e/planner-occasions-labels.e2e.mjs`: label visible and whole at 360 px, TH / EN / ZH).
  Re-lock 2 (2026-11-19, stricter, independent review round 1 of f31a9d24): C4 has no evenMonth exception, also checks every
  `pl.b.*` basis string in TH / EN / ZH and the label after the even-month sentence, and forbids the teachers'-day framing on modern
  items; the e2e runs on a fixed clock (2026-11-19) with start month 2027-5 required. Same review: `planner-occasions` re-lock 2 changes
  only `TH.evenMonth` in `planner-regression-3.json` (all 114 day snapshots byte-identical, equal strictness) and puts G4 of
  `planner-occasions.e2e.mjs` on the same fixed clock and month (stricter).

- `seller-settings` (2026-11-18): owner order "needed for selling" (seller details page + quotation / invoice / receipt).
  Three files locked before `backend/src/seller.js`, `backend/src/price-list.js`, migration `0021_seller.sql` and
  `admin-seller.js` existed: `tests/unit/backend-seller.test.js` (S1–S11), `tests/integration/backend-seller-workerd.test.mjs`
  (workerd + real D1) and `tests/e2e/admin-seller.e2e.mjs` (real browser, Chrome print-to-PDF read back with pdf.js).
  Before the build: unit 0 pass / 11 fail, integration 0 / 1. Synthetic values only.
- `seller-settings` re-lock A1 (2026-11-18): `tests/integration/backend-seller-workerd.test.mjs`, test setup only: the
  installed Miniflare 5.x rejects `handleRuntimeStdio`; workerd's console is captured through `handleStructuredLogs`
  (a canary `console.log` was confirmed captured). No assertion changed; reason in `evals-locks/seller-settings.sha256`.
- `seller-settings` re-lock A2 (2026-11-18): `tests/e2e/admin-seller.e2e.mjs`, test setup only: pdf.js returns Thai
  above / below marks from Chrome's PDF as U+0000, so the Thai phrase is compared without those marks on both sides. The
  other failure of that run (320 px overflow) was fixed in the product. Reason in `evals-locks/seller-settings.sha256`.
- `seller-settings` re-lock (3) (2026-11-18): independent review of 13cf281 NOT OK (issued documents not fully frozen; list
  query count over the Free-plan limit; logo copied per document; minor items). New files `tests/unit/backend-seller-r1.test.js`
  (R1–R8) and `tests/integration/backend-seller-workerd-r1.test.mjs` (log-sink canary) locked before the fixes: unit 0 / 8.
- `seller-settings` re-lock (4) (2026-11-18): round-2 review OK on 69d36fe with low items; `tests/unit/backend-seller-r2.test.js`
  (H1 health probe, U2 unavailable-line note, V3 VAT fixed at 7 %) locked before the fixes. Earlier files unchanged.
- `seller-settings` rename (2026-11-18, file names only, bytes identical): `tests/unit/backend-seller-r1.test.js` is now
  `tests/unit/backend-seller-frozen-docs.test.js` and `tests/unit/backend-seller-r2.test.js` is now
  `tests/unit/backend-seller-health.test.js` (`tests/unit/unit-index.test.js`: no round-named unit files). The header line
  inside each file still names the old file (content unchanged). Lock lines for the new paths: owner, OWNER-LINES-MORNING.md.

### Incident 2026-11-18: seller-settings field copies overwritten in place (recorded 2026-11-19, owner decision 131 ก)

On 2026-11-18 the seller team overwrote two field copies in ~/LENSIQ-field/evals/seller-settings/ in place (rule: never modify existing field files): admin-seller.e2e.mjs (locked 56641e63248214c9e9da98127e56f30d9f59d1e92200f27d19eb08e3905ed859, now d925c82e3d65c07096d572dc768df6e7f9cf1591588b12ed72488ae18aa64182) and backend-seller-workerd.test.mjs (locked 19ba8bf4082ccdb088123a85c29bc6a4dae38aa8c447c942a79e25765b5d2775, now 2e462d60ee01710e3268d3e2a9df600922ada6ffb99913cec1c00f2c17f4e1a7). The original bytes were restored from git 88f09055 into the new folder ~/LENSIQ-field/evals/seller-settings/restored-88f09055/ by the owner on 2026-11-19; the overwritten files were left as they are. Lock lines are unchanged.

### Incident 2026-11-19: fortune-paid field copy overwritten in place (recorded by the owner, decision 153 ก)

late entry 2026-11-19 (owner): during re-lock (13) of tests/e2e/fortune-paid-sources.e2e.mjs the team overwrote the existing field copy (locked 4ef87073b12e2918a66490e097ebaa92055eda49885cf367ff4231c7112d2eaa, now 45ce35812bebe486ee1cd5a76bcfc00821e5ee788a0616ce9f3a596ef23455e4) and hand-appended a reason line to the field locked.sha256, and ran tests with LQ_DISK_GUARD=off below 5 GB; original bytes restored from git 3781bb58; field: ~/LENSIQ-field/evals/fortune-paid/restored-3781bb58/fortune-paid-sources.e2e.mjs. Rule since: re-locks use a new relockN/ subfolder; the disk guard is never switched off.

### Incident 2026-11-19: pii-guard field copy overwritten in place (recorded by the owner, decision 176 ก)

late entry 2026-11-20 (owner): pii-guard re-lock A1 (2026-11-19T02:40:01Z) overwrote the field copy locked 2026-11-19T02:36:05Z (667606de4b747a42f2c51c8e82a2a3f8ca4abc792106b5753563329cc0ece984) in place, before the relockN/ rule; original bytes restored from git ca74f60b; field: ~/LENSIQ-field/evals/pii-guard/restored-ca74f60b/pii-guard.test.js

### lowered floor, owner decision 188

Phase `fortune-caution` (item 177), approved by number by the owner on 2026-11-20 (decision 188 ก). Four count floors were lowered:

| Floor | Test file | Before | After | Relock that made the change |
|---|---|---|---|---|
| registry rules | `tests/unit/fortune-caution-rules.test.js` | 30 | 20 | relock3 |
| caution items checked (T3) | `tests/unit/fortune-caution-rules.test.js` | 150 | 120 | relock3 |
| rule texts scanned (T6) | `tests/unit/fortune-caution-limits.test.js` | 240 | 170 | relock4 |
| luck lines (T19) | `tests/unit/fortune-caution-limits.test.js` | 30 | 24 | relock4 |

Reviewer's written reason, word for word: "this is honest. These floors only guard against scanning nothing, and the drops follow
removals the owner's rules required. It is not a content loosening. It is still a lowered assertion."

Pending (owner decision 189 ข): relock3 limited the e2e console-error checks of the fortune-caution e2e files to script exceptions
and errors naming a fortune-caution file, because fortune-ai.js calls /api/fortune/status (404 on the local test server). Once branch
`api-status-guard` (decision 190: the call only when LENSIQ_API_BASE is set) is on main, main is merged into `fortune-cautions` and
the console checks go back to the whole page in a new relockN/ folder, noted "stricter: restores whole-page console errors (owner 189 ข)".
Done 2026-11-21 (branch `console-189b`, base main c346449f): relock11/ restores the unfiltered `pg.consoleErrors` check in
`fortune-caution.e2e.mjs`, `fortune-caution-horoscope.e2e.mjs` and `fortune-caution-bazi-astro.e2e.mjs` (NOTE.txt in the field folder).

Relock 9 (2026-11-20, independent review at 51ffb7ac), stricter: narrows relock 6. relock 6 had changed the "never a single day" check in
`tests/unit/fortune-caution-rules.test.js` from `m && …` to `!m || …`, which accepted "no section" on every page and was covered by no owner
decision. Relock 9 accepts "no section" only on a page with no overall rule (astro) and requires the section, without a period part,
everywhere else. The same relock makes the live-pack draft check use synthetic register copies (never vacuous) and adds: a rule with no text
never ranks as live. Relock 10 locks the register with the reviewer's 11 wording fixes (REGISTER-REVIEW-1.md); every entry stays draft.

`faceread-90` relock3 (2026-12-03, branch `rr-diagnose`, base main f83c41c7), test defect, product unchanged:
`tests/e2e/report-refresh.e2e.mjs` (field: ~/LENSIQ-field/evals/faceread-90/relock3/, NOTE.txt). relock2 detected the "tell it
another way" re-render, and "the earlier reading is gone", by the first 50 chars of the first paragraph, and after the nickname change
required "Nok" in the TH reading. Both depend on the month-keyed wording seed (faceread.js:1206, fortune-ai.js:1295 periodKey "m"): the
face opener has 2 options, so in 2026-12 TH / EN press 0 and 1 open alike (CI red on every branch from 2026-12-01), and the TH name is
drawn per slot with p 0.55, so in 9 of the months 2027-01..10 TH never says "Nok". relock3: re-render = mutation + not busy + full
paragraph list changed; every paragraph of the earlier reading that is no longer on screen (at least one) must be gone from the dialog
(superset of relock2's check), also after the nickname change (added); the dialog holds "Nok" exactly when the screen does. The must-fix
check (dialog holds the reading on screen, one button, source "local") is unchanged. Evidence: passes TH / EN / ZH today and with the
browser date forced to the 15th of each month 2026-11..2027-10 (36 / 36); on the pre-fix product (de13c27f, parent of the fix ff176a9a)
it fails TH / EN / ZH today and in every one of those months (39 / 39 fail; in 4 EN months the new "earlier reading gone" check is the
one that catches it).

### Incident 2026-11-14 to 2026-11-18: 80 field copies overwritten in place across 17 phases (recorded 2026-11-21, owner decision 208 ก; entered by the owner's assistant on the owner's instruction, per Entry 2 of OWNER-INBOX-2026-11-21)

late entry 2026-11-21 (owner): examlab-90 re-locks of 2026-11-18T16:31-16:33Z overwrote 5 field copies in place, before the relockN/ rule (7cb2630b, e6c08d8b, 2e5dcbf7, d533420c, b7de7edd); original bytes restored from git 4aac0db4, 117af2ac, c23b5c29; field: ~/LENSIQ-field/evals/examlab-90/restored-4aac0db4/exam-states.e2e.mjs, ~/LENSIQ-field/evals/examlab-90/restored-4aac0db4/exam-pages-webkit.e2e.mjs, ~/LENSIQ-field/evals/examlab-90/restored-4aac0db4/exam-widths.e2e.mjs, ~/LENSIQ-field/evals/examlab-90/restored-117af2ac/exam-states.e2e.mjs, ~/LENSIQ-field/evals/examlab-90/restored-c23b5c29/exam-pages-webkit.e2e.mjs
late entry 2026-11-21 (owner): buttons re-locks of 2026-11-15T03:09Z-2026-11-15T03:22Z overwrote 4 field copies in place, before the relockN/ rule (71abcffc, b0a330dc, d8067353, 8cd3e824); original bytes restored from git 6857e9e9; field: ~/LENSIQ-field/evals/buttons/restored-6857e9e9/buttons-busy-discover.mjs, ~/LENSIQ-field/evals/buttons/restored-6857e9e9/buttons-busy-list.json, ~/LENSIQ-field/evals/buttons/restored-6857e9e9/buttons-kit.mjs, ~/LENSIQ-field/evals/buttons/restored-6857e9e9/buttons-probe.mjs
late entry 2026-11-21 (owner): consistency re-locks of 2026-11-14T13:29Z overwrote 1 field copy in place, before the relockN/ rule (7d1b8575); original bytes restored from git c61b03e9; field: ~/LENSIQ-field/evals/consistency/restored-c61b03e9/consistency-buttons-max.json
late entry 2026-11-21 (owner): face-capture re-locks of 2026-11-16T15:13Z-2026-11-16T18:10Z overwrote 5 field copies in place, before the relockN/ rule (1261423b, 4314bb7d, dfd77e8b, b39bf516, 26873784); original bytes restored from git f11fe9ae, a45730ba, e21fcea3; field: ~/LENSIQ-field/evals/face-capture/restored-f11fe9ae/face-capture.e2e.mjs, ~/LENSIQ-field/evals/face-capture/restored-a45730ba/face-model.js, ~/LENSIQ-field/evals/face-capture/restored-f11fe9ae/make-set.mjs, ~/LENSIQ-field/evals/face-capture/restored-f11fe9ae/face-capture.test.js, ~/LENSIQ-field/evals/face-capture/restored-e21fcea3/face-capture.test.js
late entry 2026-11-21 (owner): fortune-compat re-locks of 2026-11-16T05:46Z-2026-11-17T01:10Z overwrote 5 field copies in place, before the relockN/ rule (806567cf, 8da9074a, 226ace47, 58dc9cde, 031a8691); original bytes restored from git ffd62e1f, ee578c08, 7baba303, 28c75843; field: ~/LENSIQ-field/evals/fortune-compat/restored-ffd62e1f/fortune-compat.test.js, ~/LENSIQ-field/evals/fortune-compat/restored-ee578c08/fortune-compat.test.js, ~/LENSIQ-field/evals/fortune-compat/restored-7baba303/fortune-compat-2.test.js, ~/LENSIQ-field/evals/fortune-compat/restored-7baba303/fortune-compat.test.js, ~/LENSIQ-field/evals/fortune-compat/restored-28c75843/fortune-compat.test.js
late entry 2026-11-21 (owner): fortune-layout re-locks of 2026-11-14T16:26Z-2026-11-15T02:37Z overwrote 8 field copies in place, before the relockN/ rule (c6cb0dd7, fa0d7a40, a167d048, 9916298f, 9071ba81, f82efb35, 7772f6a2, 65f5c74d); original bytes restored from git c30426f6, 9aa5685b, abf54d84, 72d181fd, 40e7d205, 6c8425dd; field: ~/LENSIQ-field/evals/fortune-layout/restored-c30426f6/fortune-layout.e2e.mjs, ~/LENSIQ-field/evals/fortune-layout/restored-c30426f6/fortune-layout.test.js, ~/LENSIQ-field/evals/fortune-layout/restored-9aa5685b/fortune-layout.e2e.mjs, ~/LENSIQ-field/evals/fortune-layout/restored-abf54d84/fortune-layout.e2e.mjs, ~/LENSIQ-field/evals/fortune-layout/restored-abf54d84/fortune-layout.test.js, ~/LENSIQ-field/evals/fortune-layout/restored-72d181fd/fortune-layout.e2e.mjs, ~/LENSIQ-field/evals/fortune-layout/restored-40e7d205/fortune-layout.e2e.mjs, ~/LENSIQ-field/evals/fortune-layout/restored-6c8425dd/fortune-layout.e2e.mjs
late entry 2026-11-21 (owner): fortune-layout__caution re-locks of 2026-11-14T18:58Z-2026-11-15T09:46Z overwrote 6 field copies in place, before the relockN/ rule (99d745a6, d2db6f25, 864baeaf, 06ff44d4, 84d6abdb, 5f7b58e8); original bytes restored from git 40e7d205, e316a52c, 0903403c, fdfc6cbd, 776fa982, 66e48cd9; field: ~/LENSIQ-field/evals/fortune-layout/caution/restored-40e7d205/fortune-layout-caution.test.js, ~/LENSIQ-field/evals/fortune-layout/caution/restored-e316a52c/fortune-layout-caution.test.js, ~/LENSIQ-field/evals/fortune-layout/caution/restored-0903403c/fortune-layout-caution.test.js, ~/LENSIQ-field/evals/fortune-layout/caution/restored-fdfc6cbd/fortune-layout-caution.test.js, ~/LENSIQ-field/evals/fortune-layout/caution/restored-776fa982/fortune-layout-caution.test.js, ~/LENSIQ-field/evals/fortune-layout/caution/restored-66e48cd9/fortune-layout-caution.test.js
late entry 2026-11-21 (owner): fortune-live re-locks of 2026-11-15T15:43Z-2026-11-16T03:05Z overwrote 3 field copies in place, before the relockN/ rule (a4b03b33, f970688f, 5522ff47); original bytes restored from git 2280cad4, 697083d7; field: ~/LENSIQ-field/evals/fortune-live/restored-2280cad4/fortune-live.e2e.mjs, ~/LENSIQ-field/evals/fortune-live/restored-2280cad4/fortune-live.test.js, ~/LENSIQ-field/evals/fortune-live/restored-697083d7/fortune-live.e2e.mjs
late entry 2026-11-21 (owner): fortune-paid re-locks of 2026-11-15T03:41Z-2026-11-15T20:57Z overwrote 14 field copies in place, before the relockN/ rule (01a48fc0, 74d050c8, 11b13253, c5908cef, d92ec55c, c4762a5a, 01644f57, 28124be0, 10b6138a, 98def0a1, 59a89b48, 0da6463c, 22118496, a28c7d8e); original bytes restored from git 78576c2c, 934d708c, 601fa508, e3af3e4f, 4cdba4be, 0e83a23b, 45a2a183, 48f88eaa, c8772951, 09d5362b; field: ~/LENSIQ-field/evals/fortune-paid/restored-78576c2c/fortune-paid.e2e.mjs, ~/LENSIQ-field/evals/fortune-paid/restored-78576c2c/fortune-paid.test.js, ~/LENSIQ-field/evals/fortune-paid/restored-934d708c/fortune-paid.e2e.mjs, ~/LENSIQ-field/evals/fortune-paid/restored-601fa508/fortune-paid-plan.e2e.mjs, ~/LENSIQ-field/evals/fortune-paid/restored-601fa508/fortune-paid-plan.test.js, ~/LENSIQ-field/evals/fortune-paid/restored-e3af3e4f/fortune-paid-sources.e2e.mjs, ~/LENSIQ-field/evals/fortune-paid/restored-4cdba4be/fortune-paid-plan.e2e.mjs, ~/LENSIQ-field/evals/fortune-paid/restored-0e83a23b/fortune-paid-plan.e2e.mjs, ~/LENSIQ-field/evals/fortune-paid/restored-0e83a23b/fortune-paid-plan.test.js, ~/LENSIQ-field/evals/fortune-paid/restored-45a2a183/fortune-paid-affiliate.test.js, ~/LENSIQ-field/evals/fortune-paid/restored-48f88eaa/fortune-paid-sources.e2e.mjs, ~/LENSIQ-field/evals/fortune-paid/restored-c8772951/fortune-paid-plan.e2e.mjs, ~/LENSIQ-field/evals/fortune-paid/restored-c8772951/fortune-paid.e2e.mjs, ~/LENSIQ-field/evals/fortune-paid/restored-09d5362b/fortune-paid-plan.e2e.mjs
late entry 2026-11-21 (owner): fortune-top-compact re-locks of 2026-11-16T03:58Z-2026-11-16T18:13Z overwrote 3 field copies in place, before the relockN/ rule (488bf890, c71c8be5, cecad9b4); original bytes restored from git 1e74ce66, d5397bb4, 3476fdb1; field: ~/LENSIQ-field/evals/fortune-top-compact/restored-1e74ce66/fortune-top-compact.e2e.mjs, ~/LENSIQ-field/evals/fortune-top-compact/restored-d5397bb4/fortune-top-compact-3.e2e.mjs, ~/LENSIQ-field/evals/fortune-top-compact/restored-3476fdb1/fortune-top-compact-4.e2e.mjs
late entry 2026-11-21 (owner): iphone-webkit re-locks of 2026-11-15T19:22Z-2026-11-16T08:16Z overwrote 9 field copies in place, before the relockN/ rule (c70944ce, 9cc94de8, 5fb7fc35, a459ad64, eced08e5, 2ff37eac, e645ba15, 16b1b698, 2c9d69cd); original bytes restored from git f5baa83d, bc9e45a7, 729db143, 30033792, cb672a19, 95b10c87, fd56415a, fd9c5f93, 6dfaff47; field: ~/LENSIQ-field/evals/iphone-webkit/restored-f5baa83d/iphone-pages-webkit.e2e.mjs, ~/LENSIQ-field/evals/iphone-webkit/restored-bc9e45a7/iphone-pages-webkit.e2e.mjs, ~/LENSIQ-field/evals/iphone-webkit/restored-729db143/iphone-pages-webkit.e2e.mjs, ~/LENSIQ-field/evals/iphone-webkit/restored-30033792/iphone-pages-webkit.e2e.mjs, ~/LENSIQ-field/evals/iphone-webkit/restored-cb672a19/iphone-pages-webkit.e2e.mjs, ~/LENSIQ-field/evals/iphone-webkit/restored-95b10c87/iphone-pages-webkit.e2e.mjs, ~/LENSIQ-field/evals/iphone-webkit/restored-fd56415a/iphone-pages-webkit.e2e.mjs, ~/LENSIQ-field/evals/iphone-webkit/restored-fd9c5f93/iphone-pages-webkit.e2e.mjs, ~/LENSIQ-field/evals/iphone-webkit/restored-6dfaff47/iphone-pages-webkit.e2e.mjs
late entry 2026-11-21 (owner): merit-import re-locks of 2026-11-15T16:09Z overwrote 1 field copy in place, before the relockN/ rule (ac20fbf5); original bytes restored from git 72489d57; field: ~/LENSIQ-field/evals/merit-import/restored-72489d57/merit-import.test.js
late entry 2026-11-21 (owner): merit-places re-locks of 2026-11-14T15:48Z overwrote 1 field copy in place, before the relockN/ rule (d1ff3e71); original bytes restored from git ba7d9676; field: ~/LENSIQ-field/evals/merit-places/restored-ba7d9676/backend-merit-places.test.js
late entry 2026-11-21 (owner): pc-f re-locks of 2026-11-13T16:53Z-2026-11-13T17:33Z overwrote 2 field copies in place, before the relockN/ rule (898cf1fb, a5a02ca8); original bytes restored from git dca90e17, ccd8ec0d; field: ~/LENSIQ-field/evals/pc-f/restored-dca90e17/pc-guard-complexity.test.js, ~/LENSIQ-field/evals/pc-f/restored-ccd8ec0d/pc-guard-complexity.test.js
late entry 2026-11-21 (owner): speed re-locks of 2026-11-14T12:52Z-2026-11-14T18:08Z overwrote 3 field copies in place, before the relockN/ rule (a1edfd5f, e351ddd8, f56fd716); original bytes restored from git 4b127f52, c0e8b0cf, da4c3fd2; field: ~/LENSIQ-field/evals/speed/restored-4b127f52/speed-budget.e2e.mjs, ~/LENSIQ-field/evals/speed/restored-c0e8b0cf/speed-budget.e2e.mjs, ~/LENSIQ-field/evals/speed/restored-da4c3fd2/perf-measure.mjs
late entry 2026-11-21 (owner): walk-fix re-locks of 2026-11-14T13:23Z-2026-11-14T17:10Z overwrote 8 field copies in place, before the relockN/ rule (a02856c2, 320122eb, ccb4ac36, 182a334b, 1ac9acb8, b95e28a0, 12718471, 29f11e9a); original bytes restored from git 27a31fd2, 4d914dc1, 234492dd, c8d6ff52, 2aa3eba8, e979e15c, 033289aa; field: ~/LENSIQ-field/evals/walk-fix/restored-27a31fd2/walkfix.e2e.mjs, ~/LENSIQ-field/evals/walk-fix/restored-27a31fd2/walkfix.test.js, ~/LENSIQ-field/evals/walk-fix/restored-4d914dc1/walkfix.test.js, ~/LENSIQ-field/evals/walk-fix/restored-234492dd/walkfix.test.js, ~/LENSIQ-field/evals/walk-fix/restored-c8d6ff52/walkfix.test.js, ~/LENSIQ-field/evals/walk-fix/restored-2aa3eba8/walkfix.test.js, ~/LENSIQ-field/evals/walk-fix/restored-e979e15c/walkfix-n.test.js, ~/LENSIQ-field/evals/walk-fix/restored-033289aa/walkfix-n.test.js
late entry 2026-11-21 (owner): walk-fix-2 re-locks of 2026-11-16T00:17Z-2026-11-16T02:44Z overwrote 2 field copies in place, before the relockN/ rule (68050f98, 5d89140d); original bytes restored from git 3fb5c720, 0bc0f3d8; field: ~/LENSIQ-field/evals/walk-fix-2/restored-3fb5c720/walkfix2-webkit.e2e.mjs, ~/LENSIQ-field/evals/walk-fix-2/restored-0bc0f3d8/walkfix2-webkit.e2e.mjs
late entry 2026-11-21 (owner): crisis-net-hotfix-review field copies of review-harness.mjs locked 2026-11-16T10:20:55Z-15:45:09Z (fa38ada9, 9d66db4e, 36c45906, dd31b325, 5bfed428) were overwritten in place by later re-locks before the relockN/ rule; never committed to git, no source found; lost for good (decision 211 ก)
late entry 2026-11-21 (owner): faceread-ios field copies locked 2026-11-15T02:44:23Z (tests/e2e/faceread-webkit.e2e.mjs 6de2af49, tests/e2e/synth-face-cam.js 18bb3865) were overwritten in place 32 s later for line wrapping only, before any commit; no source found; lost for good (decision 211 ก)
late entry 2026-11-21 (owner): gist-fix field copy of tests/unit/fortune-gist.test.js locked 2026-11-17T05:40:08Z (f658c5e3) was overwritten in place 44 s later for line wrapping only, before any commit; no source found; lost for good (decision 211 ก)

### Incident 2026-11-23 to 2026-11-24: faceread-90 (7 paths) and fortune-90 v2 (1 path) overwritten in place after the relockN/ rule (recorded 2026-12-03; restores run by the owner's assistant under entry 37 after sha256 checks; see OWNER-INBOX-2026-11-21 entries 30-31, 36)

late entry 2026-12-03 (owner): faceread-90 re-locks of 2026-11-23T15:59Z-2026-11-23T21:38Z overwrote 6 field copies in place and moved 1, after the relockN/ rule (ee1d8642, da6c6051, 0a38a627, 63c32dea, 0b09d666, 4269d9ca; tests/report-late.e2e.mjs f84be473 moved to the phase root); original bytes restored from git d4797ecc, d7f0066e, b73d624a, 60f6d641, e86f7865, 7e240818, f667c880; field: ~/LENSIQ-field/evals/faceread-90/restored-d4797ecc/faceread-consistency-eval.mjs, ~/LENSIQ-field/evals/faceread-90/restored-d7f0066e/faceread-consistency-eval.mjs, ~/LENSIQ-field/evals/faceread-90/restored-b73d624a/faceread-consistency-eval.mjs, ~/LENSIQ-field/evals/faceread-90/restored-60f6d641/faceread-calibrate-mp.mjs, ~/LENSIQ-field/evals/faceread-90/restored-e86f7865/faceread-calibrate-mp.mjs, ~/LENSIQ-field/evals/faceread-90/restored-7e240818/report-refresh.e2e.mjs, ~/LENSIQ-field/evals/faceread-90/restored-f667c880/report-late.e2e.mjs
late entry 2026-12-03 (owner): fortune-90 v2 field copy v2/fortune-cut-check.mjs locked 2026-11-23T02:01:41Z (2cb6f1ae) was overwritten in place 11 s later, after the relockN/ rule, before any commit; no git blob; original bytes rebuilt from git faca24d9 by reversing the one logged sed (sha256 checked equal); field: ~/LENSIQ-field/evals/fortune-90/restored-faca24d9/fortune-cut-check.mjs

fortune-period relock1 (2026-12-03, branch fortune-period-fix, OWNER-INBOX-2026-11-21 entry 27 items 1-3 / entry 28, under the
owner's entries 20 and 22 item 4; locked before the product commit): INVERSION of the "base reading stays the same" machinery line
(tests/unit/fortune-period.test.js (iv), tests/unit/fortune-period-2.test.js (iv), tests/e2e/fortune-period.e2e.mjs check 2: the
line must now be absent) plus STRICTER checks (no Chinese characters in the Thai body, facts in the method line, horoscope titled
as the Chinese-element view) and the new tests/unit/fortune-period-4.test.js (reader's voice, school honesty, shorter method line,
draft phrase tables). No threshold, hard-limit, crisis or determinism assertion relaxed. Field:
~/LENSIQ-field/evals/fortune-period/relock1/ (NOTE.txt); earlier copies untouched.
