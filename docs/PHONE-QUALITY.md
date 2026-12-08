# Real-phone quality (stream B, 2026-11-13)

What is checked automatically about phones, the numbers, and what still needs a real phone in a hand.
Every number below states its source. **No number here is from a real phone** (the one real-device result is a pass/fail record in section 5, with no
measured numbers): they are synthetic, headless measurements (CI `ubuntu-latest` and a Mac). Field checks on real iPhones and Android phones are the owner checklists in
[`docs/owner-checklists/`](owner-checklists/README.md).

Page load speed and weight on an emulated mid-range phone: [`docs/SPEED.md`](SPEED.md) (speed pass 2026-11-14).

Locked test set: `evals-locks/phone-quality.sha256` (copy of `~/LENSIQ-field/evals/phone-quality/locked.sha256`),
written before any product change of this stream.

## 1. WebKit (iOS engine) flows at iPhone width

`tests/e2e/phone-webkit-a.e2e.mjs`, `tests/e2e/phone-webkit-b.e2e.mjs` (helpers `tests/e2e/phone-kit.mjs`). Playwright
1.64.1 WebKit, `devices["iPhone 13"]` (390 x 664 CSS px, touch, mobile Safari user agent), service workers blocked, the
fake camera of `tests/e2e/fake-cams.js` (canvas stream) and the localhost test seams for detections / plates / OCR.
Pass rule per flow: the page loads, the main action works, no page error, no crash event, no reload (one document load
per navigation and an in-page marker still present at the end), no horizontal overflow, and on camera flows the page
really used the test camera. The quote form is covered by `tests/e2e/lead-form-webkit.e2e.mjs` (team A1).

| Flow | Main action checked |
|---|---|
| Home | menu opens / closes by tap, contact section present |
| Tarot / Horoscope / Zodiac | a reading of at least 3 sections |
| Face reading | fake camera + scripted face -> reading |
| Exam lab | consent -> camera -> face -> calibration -> exam phase |
| Attendance (PIN / QR) | add employees, punch by PIN, punch by QR badge |
| Gate | landing links; parking: PDPA acknowledgement -> camera -> plate read -> entry confirmed |
| Crowd | notice -> camera -> 3 people counted |
| Product Check | live scan of a steady label -> Thai registration number |
| Nutrition | sample label card; camera opens |
| Studio | engine ready -> camera -> shoot -> portrait done |
| Photo booth | one photo -> result sheet |

Results: see section 4.

**iPhone coverage (2026-11-16, owner order night 2026-11-15 item 5):** `tests/e2e/iphone-pages-webkit.e2e.mjs` (locked,
`evals-locks/iphone-webkit.sha256`) opens every fortune page (19) and every camera page (30) on the same WebKit iPhone 13
profile in TH / EN / ZH: no page or console error, no horizontal scroll, main controls at least 44 px and not covered, one
reading per fortune page, the top 1323 tel link, camera refused -> a plain message in the page's language and nothing busy,
and fake camera start -> stop (or pagehide) leaves no live track. What only a real iPhone can confirm:
`docs/IPHONE-REAL-DEVICE-CHECKS.md`.

Finding while building the tests: WebKit can give the document a new `navigator.mediaDevices` object after init scripts
ran, so a test that patches `getUserMedia` silently tests WebKit's own mock camera instead. `phone-kit.mjs` pins the
object (`MD_SHIM`) and every camera flow asserts that the page opened the test camera.

## 2. Crash guard

`lensiq-crashguard.js`, loaded before `lensiq-camera.js` on 24 of the 28 camera pages. Not on interview, qc, store and teamface: they promise that nothing at all is stored (their locked privacy tests check that sessionStorage stays empty), so they keep that promise and get no restart note. iOS Safari
reloads a tab whose page was killed for memory; no `pagehide` runs then.

- While a camera stream is live, LQCam marks heavy work: sessionStorage `lq-heavy` = `"1"` (one boolean, nothing
  else is stored or sent). Stopping, pausing or losing the camera, or leaving the page normally (`pagehide`), clears it.
- A load that finds the marker is a restart after a crash: a short note (role=status, TH / EN / ZH, close button 44 px)
  "the page restarted; we switched to a lighter mode", and this load runs light: every LQCam camera is asked for at
  most 640 px wide (aspect kept, never raised). The marker is consumed, so the next normal load is clean.
  Pages can read `LQCrashGuard.lite` to choose a smaller model or a lower analysis rate (none does yet).
- Known edge case (`window.open`): browsers copy a tab's sessionStorage into a tab it opens with `window.open` /
  `target="_blank"` from the same origin. If a camera page opens another LENSIQ camera page in a new tab while its
  camera runs, the new tab starts with `lq-heavy` = "1" and shows the restart note once (and runs light for that load),
  although nothing crashed. Harmless (one note, lower camera resolution, nothing stored or sent); no camera page opens
  another camera page today. The crash-guard e2e test reproduces a restart the same way: it copies the dying page's sessionStorage into a new tab.
- Tests: `tests/unit/crashguard.test.js` (10 checks), `tests/e2e/crash-guard.e2e.mjs` (5 checks, TH / EN / ZH, the
  restart reproduced with the dying page's own sessionStorage).

## 3. Memory budget per camera page

`tests/e2e/phone-memory.e2e.mjs`: each camera page runs its main camera action for 60 s at 390 x 844 (mobile, touch)
in its own headless Chrome; sampled every 5 s: JS heap in use (CDP `Performance.getMetrics` `JSHeapUsedSize`) and the
renderer process's resident memory (CDP `SystemInfo.getProcessInfo` + `ps -o rss`; includes WebAssembly memory,
canvases and video frames). The check fails when a page's peak goes above its budget.

Budget rule: budget = the highest peak measured (CI or Mac) x 1.5, rounded up to the next 10 MB (heap: next 5 MB).

Measured peaks over 60 s, MB (source: synthetic, headless Chrome; "Mac" = local run 2026-11-13, "CI" = GitHub Actions
`ubuntu-latest`, run 43449439495). Renderer RSS = the largest renderer process (v2 of the procedure). With `?fakedet`
most pages skip their detector model, so these are camera + page + frame-loop figures; studio and photobooth load their
real segmentation models.

| Page | JS heap Mac | JS heap CI | Renderer RSS Mac | Renderer RSS CI | Budget heap | Budget RSS |
|---|---|---|---|---|---|---|
| exam-lab | 4.7 | 4.3 | 116.6 | 293.4 | 10 | 450 |
| attendance | 5.7 | 5.6 | 122.5 | 289.7 | 10 | 440 |
| parking | 2.6 | 2.6 | 136.6 | 281.0 | 5 | 430 |
| crowd | 5.1 | 5.5 | 172.7 | 235.1 | 10 | 360 |
| product-check (medicine.html) | 3.4 | 3.1 | 119.2 | 553.6 | 10 | 840 |
| nutrition | 2.0 | 2.1 | 108.1 | 203.2 | 5 | 310 |
| faceread | 5.5 | 5.0 | 154.7 | 513.8 | 10 | 780 |
| studio | 5.3 | 5.6 | 118.6 | 408.3 | 10 | 620 |
| photobooth | 4.7 | 4.8 | 187.5 | 873.1 | 10 | 1310 |

Reading: the JS heap is small everywhere (models and frames live outside it). Renderer memory on Linux is the
figure to watch: **photobooth (873 MB) and product check (554 MB) are the heaviest**; on an iPhone, Safari may kill a
tab well below 1 GB on older models, so these two pages are the first to check with the owner checklist (a reload or
the crash-guard note is the symptom). Mac figures are lower because macOS compresses memory. One run per platform:
the 1.5x headroom covers run-to-run noise; if CI flakes on a budget, the fix is in the page or a new measured
budget with a written reason, never a silent raise.

WebKit gives Playwright no memory figure, so iPhone memory is not measured automatically; the owner checklists ask
for reloads, the crash-guard note, heat and battery on a real iPhone instead.

## 4. Results (2026-11-13)

**Gate of record: CI run 43473246688 (2026-11-13), all jobs green.** WebKit runs on `macos-latest` (shard 4/4).

| Check | Mac (local, WebKit 26 / Chrome) | CI (run 43473246688) |
|---|---|---|
| WebKit, all WebKit files (phone flows A + B, quote form) | 31 / 31 | macOS shard 4/4: 31 / 31, no retry (143.9 s of tests, job 3 min 48 s) |
| WebKit flows part A (home + 4 fortune) | 5 / 5 | included above |
| WebKit flows part B (9 work flows) | 9 / 9 | included above (on Linux WebKit, earlier runs 43455270399 / 43464365351 got 6 / 9 and 7 / 9: no camera video there, hence the macOS shard) |
| Crash guard unit / e2e | 10 / 10, 5 / 5 | pass (Linux shard) |
| Camera with no frames (`camera-noframes.e2e.mjs`) | fails before the fix, passes after | pass (Linux shard) |
| Memory budgets | measured (table above) | all 9 within budget (Linux shard; earlier CI run: photobooth RSS 868 MB, product check 571 MB, faceread 525 MB) |

**Product finding 1 (fixed):** a camera that opens but never delivers a frame made `LQCam.start()` wait for ever on
`video.play()`. attendance.html then stayed on "opening the camera" and even the PIN / QR clock (which needs no camera)
never became ready. `lensiq-camera.js` now waits at most 4 s for the first frame and carries on; the page shows what it
can. Locked test: `tests/e2e/camera-noframes.e2e.mjs` (frozen fake camera).

**Test-environment finding (not a product bug):** Playwright's Linux WebKit never delivers frames from any
MediaStream (its own mock camera or a canvas stream) to a `<video>`, headless or headed under xvfb (diagnostic runs
43448812499, 43449439495, 43452863022, 43453981652 on the temporary branch `phone-quality-dbg`). On macOS WebKit the
same flows pass. Flows that need real frames (studio shoot, photobooth shoot) therefore need a macOS runner for the
WebKit files.

**CI layout since 2026-11-14 (coordinator decision, option 1; public repo, macOS runners cost nothing):** every WebKit
file (`*webkit*.e2e.mjs`: the phone flows and the quote-form files) runs in shard 4/4 on `macos-latest` (job
`e2e-webkit-mac`); the other files keep their 3 balanced Linux shards (`--shard=i/4 --mac-last`, same split as before).
The "every test file ran exactly once" job checks all 4 manifests. Same `--retry=1`, no skips. The Linux shards no
longer install WebKit. macOS is also the closer WebKit port to iOS Safari.

**CI e2e shards since 2026-12-08 (owner inbox 99 S3): 7 Linux Chrome shards + the macOS WebKit shard (8/8), every Linux
shard job at 50 min or less.** The split is made by `tools/e2e-shards.mjs` from `tests/e2e/shard-weights.json` (seconds
per file from CI logs; `base` = the site checks that run after the tests in shards 1-3). The 50-min rule is enforced in the
"Lint + unit" job by `tests/unit/e2e-shard-budget.test.js`: it reads the shard count from `.github/workflows/ci.yml` (the
Linux matrix, the `--shard=i/N` call and the WebKit job `N/N` must agree) and fails when a Linux e2e file has no measured
weight or a Linux shard is planned over 50 min. When it fails (new files, slower files):
1. take the e2e shard job logs of a recent green CI run: `gh run view <run id> --job <job id> --log > shard-<i>.log`, one
   file per e2e job (all Chrome shards and the WebKit shard);
2. `node tools/e2e-shards.mjs --weights-from shard-*.log > tests/e2e/shard-weights.json` (the longest value wins when a file
   is in several logs; files in no log keep their old value), and update the file's `note` with the run ids;
3. `node tools/e2e-shards.mjs --plan 8 --mac-last` and `--budget 8 --mac-last --max-min=50` (use the N from ci.yml);
4. if a shard is still over 50 min with fresh weights, the total test time no longer fits: add a Linux shard (ci.yml matrix,
   `--shard=i/N`, WebKit `N/N` and its manifest name, `base` in shard-weights.json, and a re-lock of
   `tests/unit/e2e-shards.test.js` / `e2e-shards-base.test.js` before the change). Never raise the 75-min job timeout or skip a
   file; the "every test file ran exactly once" job must keep seeing every shard.

Limits of the 50-min rule (Fable review of ci-budget-1208, 2026-12-09):
- It checks the PLAN (file weights + `base` seconds), not measured job time. A real job also has its setup (about 40-70 s)
  and run-to-run variance: on integ-ci2 the plan was 43.6 min and the slowest job took 44:51. Compare the plan with the real
  job times after a CI run, and refresh the weights when they drift apart.
- `tests/e2e/shard-weights.json` (weights and its `base` block) is in no lock file: the rule holds only while those numbers
  are honest CI measurements. Change them only with the tool from CI logs, and name the run ids in the `note`.
- A new CI step that runs after the tests in one shard (like the site checks in shards 1-3) must have its measured seconds
  added to that shard's entry in `base`; otherwise the plan under-counts that shard.
- How `--weights-from` merges: within one refresh the longest value wins when a file appears in several logs (a slow outlier
  run raises that file's weight); a file measured in the refresh REPLACES its old weight (it can go down); a file in none of
  the logs keeps its old weight, and a deleted file's entry stays in the JSON (it no longer counts in the plan but still
  counts in the median given to an unweighted file). Refresh from all shard logs of a recent green run, not from a few.

## 5. Real-device results (field, owner-run)

Source for everything in this section: **field (real phones, run by the owner)**. These are pass / fail records from the
owner's own phones, not measurements; no accuracy, distance or timing figures were recorded.

**2026-11-17: new face capture on `faceread.html` (live since 2026-11-17 12:01, main `94115ae`).** Tester steps:
`FACE-CAPTURE.md` section 9 (the same 10 steps as the owner's `TESTER-STEPS-TH.md`).

| Device | OS / browser | Steps | Result |
|---|---|---|---|
| iPhone 16 Pro | iOS 27.0.1, Safari | 10 of 10 | all passed |
| Samsung Galaxy S23 Ultra | Android, Chrome | 10 of 10 | all passed |

The 10 steps: (1) normal distance 30-40 cm, oval turns green, auto-capture; (2) too near; (3) too far; (4) head turn and
tilt; (5) light (backlight, dark room); (6) manual capture before green shows the "reading may be off" warning; (7) two
faces: no auto-capture; (8) rear camera: consent tick per person, unticking stops the camera; (9) the same person at 30
and 50 cm; (10) crisis card (1323) when the nickname field says a crisis phrase.

Not recorded by the owner (so still unmeasured on real phones): the distance at which the oval turned green, seconds to
green, how often green is never reached, false blur / glare on beauty-mode cameras, flicker at the far edge, and how close
the 30 cm and 50 cm readings were. Only "passed" is on record. Source: owner test 2026-11-17.

### Owner real-device test 2026-11-18 (iPhone 16 Pro, live site)

The 15-minute iPhone list from the 2026-11-18 08:00 board, run by the owner on the live site; all 6 items passed:
1. Tarot with a crisis phrase in the question: gentle reading, no share or print, one closing line with a working
   tel:1323 button at the end (crisis v3).
2. Dream in the same tab: still gentle, no prices or plans.
3. Fresh tab, normal tarot reading: lucky part and share present, no 1323 line.
4. Face reading: camera starts, or a plain stop message appears (no silent hang).
5. Fortune hub: compact top, sticky read bar, no sideways scroll.
6. Compatibility with two people in TH/EN/ZH: text complete.

Only "passed" is on record (no timings). Source: owner test 2026-11-18.

### Tester's Samsung Android phone, default browser (Samsung Internet), 2026-11-18

Planner (วางแผนฤกษ์มงคล) seen on a tester's Samsung Android phone in its default browser (Samsung Internet). Defects
reported: a lone closing bracket in the related-people section; the start-month select clipping the year
("พฤศจิกายน 256"); the sticky "หาวันดี" bar letting page text show through. Fixes are on branch planner-defects.

CI coverage: CI runs headless Chrome (Chromium) at phone widths and WebKit at iPhone width. Samsung Internet is
Chromium-based, so layout and script behaviour are close to the Chrome jobs, but it is NOT run in CI: its own UI
(toolbar height, text-size/zoom settings, forced dark mode, ad-blocking and its own font defaults) is not emulated.
Treat Samsung Internet as covered only by owner/tester phone checks. Source: tester report 2026-11-18.
