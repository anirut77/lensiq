# Gate path B: browser plate reader, measurement plan (owner inbox entry 82)

Status 2026-12-06, branch `gate-browser-reader-1206` (base `origin/main` ade16a4f). **Nothing in the product changed. No model
file was downloaded or committed. No browser or ONNX benchmark was run**: free disk was 2.6 to 3.0 GB (guard: 5 GB), so the
run stops at the machine guard. Design background: `docs/GATE-PLATE-PATHS.md` section B (branch `plate-paths-1206`); time
breakdown: `docs/SPEED.md` "Gate S2 read time" (branch `gate-s2-1205`).

## 1. Licence first (LICENSES/TIERS.md section B5, read at primary sources 2026-12-06)

| Candidate | Role | Tier | Verdict |
|---|---|---|---|
| fast-plate-ocr `cct-xs-v2-global`, `cct-s-v2-global` (C34) | recogniser | **2-U** | Code MIT; no weight licence stated; training data not documented ("220k global plates", "65+ countries", sources not named). Measured outside the repo only; never committed |
| open-image-models YOLOv9 plate detectors (C35) | detector | **3** | GPL-3.0 lineage (YOLOv9), data undocumented. Not run |
| RF-DETR Nano COCO (C36) | detector | **2-NC** | Apache-2.0, but COCO-trained and not a plate detector; 120 MB. Not run |
| Own YOLOX-Nano plate detector, from scratch (C37) | detector | **1** | The only tier-1 replacement for the 5 LPD-YuNet runs. Not trained (waits for the owner's factory photos) |

No pretrained tier-1 plate detector exists to download. Only C37 can replace the YuNet step in a customer build.

## 2. Thai plates and the global model, without fine-tuning (from the published config, not a run)

The published plate config of both v2 global models has the alphabet `0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_`. It is Latin only,
so the model **cannot output a Thai consonant**. On the locked public set (labels v3), all 22 plates in the exact-read score
(sure + standard) contain Thai consonants, so **the exact-read ceiling of the global model is 0 / 22 (held-out 0 / 10, dev 0 / 12)**.
Today's pipeline reads 7 / 22 exactly on the same set (`docs/GATE.md`, labels v3). Only 5 of the 32 labelled plates
(numbers-only or legacy) are reachable at all. The author's validation file reports Thailand plate accuracy 0.9966 (xs) and
0.9933 (s). Those numbers come from the author's own labels, which must be transliterated or digits only, so they cannot be
compared with ours. What the run can still measure is **digits exact** (the plate's digits, read right), which is reported
apart and never counted as a plate read. Source of the ceiling: the label sheet and the published config
(`tools/gate-reader-b.mjs exactCeiling`).

Conclusion: without Thai training, the global model can only read the digits. The MIT architecture can be trained on our own
Thai plates with a Thai alphabet. That training waits for the owner's photos.

## 3. Measurement (ready; `tools/gate-reader-b.mjs`, tests `tests/unit/gate-reader-b.test.js`)

The harness and its test are locked before any run (phase `gate-reader-b`, `evals-locks/gate-reader-b.sha256`), together with
a copy of the public set's label sheet v3.

1. `node tools/gate-reader-b.mjs plan` prints the verdicts, the download plan (8,606,522 bytes plus two configs of 1,725 bytes each; cap 100 MiB) and the machine guard.
2. The machine guard runs before `fetch` and `run`. It refuses with exit 75 when free disk is under 5 GB, the 1-minute load is
   10 or more, or another heavy job holds a load-guard slot. Unknown readings never pass.
3. `fetch` downloads only measurable candidates into `~/LENSIQ-field/evals/gate-reader-b/models/`, outside the repo. It checks
   the published byte size and prints sha256. Lock the files (`node tools/eval-guard.mjs lock gate-reader-b models/... `) before `run`.
4. `run --split heldout --ocr fpo-cct-xs-v2,fpo-cct-s-v2 [--s2]` asserts the locks and holds a load-guard slot. On every photo it
   runs:
   - Accuracy: today's pipeline goes through `tools/plate-field-eval.mjs` (`GateKit.autoReadFrame`, same metrics as `docs/GATE.md`).
     With `--det-model F --det-id own-yolox-nano-plate`, the candidate detector also runs with LPD-YuNet **not loaded** and the
     candidate as the proposal source, so it replaces the 5 YuNet runs. The classical finder and the guard stay.
   - OCR: on each labelled box, `LQPlate.readPlate` (PP-OCRv5, today) and each fast-plate-ocr model (128 x 64 RGB, uint8 NHWC,
     float32 fallback) are run and scored on exact, digits exact and reachable.
   - Time: per-photo and per-run ms under CDP CPU 4x, the S2 profile. `--s2` also runs the locked `tools/gate-s2.mjs` unchanged.
     That harness only times today's pipeline because it cannot select a candidate. A candidate's S2 time needs a product
     switch, which is a later, separate change.
5. Rule `gate-reader-b-v1` was fixed before measuring. Accuracy comes first: any extra false or wrong auto-read loses, then
   exact reads, then plate-is-top-box, then taps needed. Speed decides only when accuracy is equal, and a tie keeps today's
   pipeline. A winner that is not tier 1 is reported as "better, not shippable".

Results go to `~/LENSIQ-field/evals/gate-reader-b/results/b-<UTC>.json`, numbers only, with source labels.

## 4. Stop point (2026-12-06)

Done: licence verdicts (TIERS.md B5), the Thai ceiling from the published config, the harness and tests, and the locks.
Blocked by the machine guard (free disk under 5 GB; caches not cleared, as not approved): `fetch`, `run`, the S2 run.
Not possible yet: the detector replacement (C37 not trained, waits for photos) and any Thai fine-tune.
Next command once `df` shows at least 5 GB free: `node tools/gate-reader-b.mjs fetch`, lock, then
`node tools/gate-reader-b.mjs run --split heldout --ocr fpo-cct-xs-v2,fpo-cct-s-v2 --s2`.
