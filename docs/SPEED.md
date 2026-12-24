# Page speed on a mid-range phone (speed pass, owner order 2026-11-14 C)

**Source of every number here: synthetic, emulated mid-range phone** (headless Chrome on the shared Mac, CDP throttling).
No number here is from a real phone. Real-phone checks stay in [`docs/owner-checklists/`](owner-checklists/README.md).

Locked test set: `evals-locks/speed.sha256` (copy of `~/LENSIQ-field/evals/speed/locked.sha256`), written before any
product change of this pass (entry 1: tests + tool; entry 2: budgets from the measured baseline).

## Profile

`tools/perf-measure.mjs` (locked), one Chrome, pages one after the other:

| Setting | Value |
|---|---|
| CPU | `Emulation.setCPUThrottlingRate` 4 (4x slower than the host CPU) |
| Network | Chrome DevTools "Fast 3G": 1.44 Mbit/s down (180,000 B/s), 675 kbit/s up (84,375 B/s), 562.5 ms round trip |
| Screen | 390 x 844 CSS px, DPR 1, mobile, touch |
| Cache | cold: own browser context per run, HTTP cache off, service workers bypassed |
| Action | none: what is fetched is fetched before the user opens a camera or does anything |
| Runs | 3 per page, median reported; a run is cut at 60 s ("> 60") |

Measured per run: bytes transferred (sum of `encodedDataLength`), requests, first contentful paint (paint timing), load
event, TTI (approximation: end of the last long task of 50 ms or more, once 5 s passed without one; never earlier than FCP
or DOMContentLoaded), JS heap in use at the end (`Performance.getMetrics` `JSHeapUsedSize`), and every model-like request.
Bytes and requests are also measured without throttling (they do not depend on the profile or the machine load).

**Machine load.** The Mac is shared with other teams. Coordinator order 2026-11-14: timings only while the 1-minute load
average is below 20; the load average is recorded after each page. A first throttled baseline taken at load 30 to 460
was discarded (kept as `baseline/throttled.DISCARDED-load-over-20.*` in the field folder, not used anywhere).

## Pages that downloaded models before the camera opened (baseline origin/main 4413bc3)

Found by the unthrottled pass (every root page, no user action) and confirmed by the locked test
`tests/e2e/speed-models.e2e.mjs`, which fails on the baseline for exactly these 5 pages and passes after the change
(82 / 82 checks, 2026-11-14):

| Page | Fetched at page load, before any camera | Now |
|---|---|---|
| studio | MODNet (25 MB) + Selfie Multiclass + face-api detector / landmarks + both WASM runtimes (45.2 MB in all) | on camera open or the first photo; the status lines say "loads when you open the camera or choose a photo"; the first photo waits for them with a busy line |
| booth | face-api detector, landmarks, recognition + TF.js WASM (7.3 MB) | on the first camera start ("เริ่มกล้อง") |
| palm | hand detector + landmarks + TF.js WASM (4.4 MB) | on camera open or photo upload |
| faceread | face-api detector + landmarks + TF.js WASM (1.0 MB) | on camera open or photo upload |
| checkout | MobileNetV2 + TF.js WASM (14.2 MB), started before the page opened its camera | after the camera is open |

Pages that open the camera by themselves at load (attendance, customers, driver, photobooth) fetched their models in
parallel with the camera start. They now start the download only after the camera is open. On attendance, customers and
driver a refused or missing camera downloads nothing; photobooth still loads its models after a refused camera, because
photo upload needs them. Their bytes with an allowed camera are unchanged (the camera opens by itself).
**Decision for the owner (not changed here):** attendance is "PIN / QR by default, face optional", yet it opens the
camera and downloads 7.3 MB of face models on every visit; photobooth downloads 37 MB the same way. Making the camera
wait for a tap would cut that to zero for PIN / QR users, but it changes what users see, so it is left for the owner.

While the models download, every changed page shows a loading line (TH / EN / ZH): checked by the locked test
(network slowed to 1 MB/s, the page must show "กำลังโหลด" / "กำลังเตรียม" while the model requests run).

## Other changes (no feature removed)

- One `?v=` per file: 17 files (20 after merging main) were loaded with two different cache keys on different pages (for example
  `lensiq-camera.js` v2 / v4 / v5, `lensiq-detect.js` v2 / v4 / v5, `nav.js` v15 / v16, `styles.css` v12 / v13). A phone
  downloaded the same file twice when moving between pages, and the older key could serve a stale copy. Every page now
  uses the highest key; every changed file got a new key. `tools/cat-pages.mjs` follows (`solutions.css` v2,
  `styles.css` v13).
- Checked, nothing to fix: no library is loaded twice on any page (face-api.js bundles TF.js; the two exam pages load
  TF.js alone); images that are not visible at load are already `loading="lazy"` (tarot cards) or built on demand.
- Not done (bigger, not "safe"): camera pages still load face-api.js (1.3 MB) and the ONNX runtime as script tags before
  the camera opens, and every page loads its Chinese dictionaries even in Thai. Moving those behind the camera / the
  language switch is the next speed step (estimated 1.3 MB less on 20 camera pages; 50 to 250 KB less on most pages).

## Budgets (locked)

`tests/e2e/speed-budget.e2e.mjs`: every page, cold, no user action, unthrottled (bytes and requests do not depend on
the profile): bytes <= budget and requests <= budget. Budget = baseline x 1.10 (KB up to the next 10, requests up), from
`~/LENSIQ-field/evals/speed/baseline/bytes.json` (3 runs per page, identical to the KB). The 10 % covers text edits other
teams make in parallel. A budget may only be lowered. Lowered 2026-11-15 to lock in the measured gain: studio 2,550 KB, booth 2,260 KB,
palm 3,390 KB, faceread 3,650 KB (measured after-weight x 1.10, same rounding).

### Headroom warning (2026-11-16, branch fortune-top-compact)

Measured locally (headless Chrome, unthrottled, cold) after the fortune top compact work, the review-round-1 fixes and the
merge of main 7a51bcf (main itself added weight to the shared files):

| Page | Bytes | Budget | Headroom |
|---|---|---|---|
| fortune.html | 450,637 B (440 KB) | 440 KB (fails from 451,072 B) | about 0.4 KB |
| help.html | 409,131 B (400 KB) | 400 KB (fails from 410,112 B) | about 1.0 KB |

Every fortune page now carries `fortune-top.css` inline (about 2.3 KB) and nav.js carries the 1323 top-bar control (about
1.8 KB). To make room, the long header comment of nav.js moved word for word to `docs/NAV.md`. The sticky read bar
(`fortune-readbar.js`, about 3.5 KB) is embedded in fortune-read.js and planner.js only, never in fortune.html or a shared file.
**Risk:** crisis-v2-live (not merged) and the crisis hotfix touch these pages and the shared crisis scripts; a few KB more on
fortune.html or in nav.js / styles.css / lensiq-config.js (loaded by every page) will fail the budget on fortune.html and
help.html first. Measure those two pages before merging any of those branches.

2026-11-17 (branch line-wrap, owner request on line breaks): nav.js gained the line-wrap pass (nowrap / inline-block pieces, Thai /
Chinese line ends), lensiq-i18n.js / lensiq-i18n-rt.js an unwrap step. To pay for it, nav.js and styles.css comments moved word for word
to `docs/NAV.md`: nav.js 58,289 B -> 60,957 B (+2668 B), styles.css 38,020 B -> 35,071 B (-2949 B), lensiq-i18n.js 20,500 B -> 20,590 B (+90 B) (net -191 B on every page).
Measured locally with speed-budget: fortune.html 440 KB (budget 440 KB), help.html 399 KB (budget 400 KB), all pages within budget.

## Before / after per page

Before = origin/main 4413bc3 (2026-11-14). After = speed-pass d78ba51 (includes the other teams' work merged from main
in parallel: consistency-pass, beauty-look, org-p1, stale-docs, pc-jk; a few KB on most pages come from them).

- **Bytes / requests** (all 73 pages): cold, no user action, unthrottled. Before: Mac, 3 runs, median
  (`baseline/bytes.json`, the 3 runs agreed to the KB). After: CI `ubuntu-latest` run 43611756050 (`speed-budget`
  output, `after-bytes-ci-43611756050.json`). `*` = the run was cut at 60 s (checkout: MobileNetV2 still downloading).
- **Model KB at load** = model files fetched before the camera opened in the baseline (0 after on every page: locked).
- **Timings** (FCP, load event, TTI, JS heap): the emulated mid-range phone profile above, 3 runs each side, median,
  interleaved before / after on the same page, each run kept only when the 1-minute load average stayed below 20 during
  it; "Load avg" = the highest load seen in the kept runs. "> 60" = the network was never idle for 2 s within 60 s.
  **Timed: 32 of 73 pages.** The other 41 were not timed: the shared Mac stayed at load 20 to 25 for the rest of the
  session (coordinator rule: no timings at load >= 20). `~/LENSIQ-field/evals/speed/timings.jsonl` holds every kept run;
  the driver resumes where it stopped. The first 21 rows were timed against an earlier after-snapshot (da4c3fd, before
  the consistency-pass merge); the code of those pages differs from d78ba51 only by the other teams' merges.

| Page | KB before → after | Requests | Model KB at load | FCP s | Load s | TTI s | JS heap MB | Load avg |
|---|---|---|---|---|---|---|---|---|
| about | 264 → 267 | 13 → 13 | 0 | 1.9 → 1.8 | 3.4 → 3.4 | 3.0 → 3.0 | 1.2 → 1.1 | ≤ 2.3 |
| account | 363 → 369 | 18 → 18 | 0 | 1.9 → 1.9 | 5.3 → 5.3 | 5.3 → 5.3 | 1.3 → 1.3 | ≤ 2.3 |
| admin | 629 → 631 | 15 → 15 | 0 | 1.3 → 1.3 | 11.6 → 11.6 | 11.6 → 11.6 | 1.3 → 1.3 | ≤ 2.5 |
| afterhours | 1850 → 1854 | 27 → 27 | 0 | 1.9 → 1.9 | 19.1 → 19.1 | 19.0 → 19.1 | 3.6 → 3.6 | ≤ 5.2 |
| astro | 1451 → 1457 | 33 → 33 | 0 | 1.9 → 1.9 | 17.1 → 17.1 | 17.1 → 17.1 | 2.6 → 2.6 | ≤ 5.1 |
| attendance | 9479 → 9482 | 42 → 42 | 7277 | 4.0 → 4.0 | 26.6 → 26.3 | > 60 → > 60 | 3.7 → 3.7 | ≤ 5.5 |
| bays | 1851 → 1854 | 27 → 27 | 0 | 2.0 → 1.9 | 19.0 → 19.2 | 19.0 → 19.2 | 3.6 → 3.6 | ≤ 4.9 |
| bazi | 1289 → 1295 | 32 → 32 | 0 | 2.0 → 2.0 | 16.0 → 16.0 | 16.0 → 16.0 | 2.4 → 2.4 | ≤ 4.2 |
| booth | 9322 → 2049 | 36 → 29 | 7277 | 2.0 → 2.4 | 21.3 → 21.6 | > 60 → > 60 | 3.5 → 3.2 | ≤ 5.0 |
| camera-notice | 349 → 352 | 18 → 18 | 0 | 1.9 → 1.9 | 4.1 → 4.0 | 4.1 → 4.0 | 1.3 → 1.3 | ≤ 4.1 |
| cameras | 420 → 423 | 19 → 19 | 0 | 1.8 → 1.9 | 6.0 → 6.0 | 5.9 → 6.0 | 1.9 → 1.9 | ≤ 5.9 |
| case-review | 372 → 375 | 18 → 18 | 0 | 1.9 → 2.0 | 5.3 → 5.4 | 5.3 → 5.4 | 1.5 → 1.5 | ≤ 8.8 |
| cat-education | 312 → 316 | 18 → 18 | 0 | 2.0 → 2.1 | 3.9 → 3.9 | 3.9 → 3.9 | 1.2 → 1.2 | ≤ 8.8 |
| cat-fortune | 329 → 332 | 18 → 18 | 0 | 2.1 → 2.1 | 4.0 → 4.0 | 3.9 → 4.0 | 1.2 → 1.2 | ≤ 11.7 |
| cat-health | 298 → 301 | 17 → 17 | 0 | 2.1 → 2.2 | 3.9 → 4.0 | 3.8 → 3.9 | 1.2 → 1.2 | ≤ 10.1 |
| cat-hr | 311 → 314 | 18 → 18 | 0 | 2.2 → 2.1 | 4.1 → 3.9 | 4.0 → 3.9 | 1.2 → 1.2 | ≤ 10.7 |
| cat-marketing | 327 → 330 | 18 → 18 | 0 | 2.1 → 2.0 | 3.9 → 3.9 | 3.9 → 3.9 | 1.2 → 1.2 | ≤ 9.6 |
| cat-security | 315 → 318 | 18 → 18 | 0 | 2.2 → 2.1 | 4.0 → 4.0 | 4.0 → 4.0 | 1.2 → 1.2 | ≤ 8.5 |
| cat-studio | 309 → 312 | 18 → 18 | 0 | 2.2 → 2.2 | 4.0 → 4.0 | 4.0 → 4.0 | 1.2 → 1.2 | ≤ 10.8 |
| checkout | 15902 → 15490* | 26 → 25 | 14183 | 2.4 → 2.5 | 15.1 → 15.2 | > 60 → > 60 | 3.4 → 3.4 | ≤ 9.8 |
| converter | 1354 → 1357 | 21 → 21 | 0 | 2.0 → 2.1 | 13.2 → 13.3 | 13.2 → 13.3 | 2.9 → 2.9 | ≤ 7.4 |
| creative-suite | 314 → 317 | 18 → 18 | 0 | 2.0 → 2.0 | 4.5 → 4.5 | 4.5 → 4.5 | 1.2 → 1.2 | ≤ 7.9 |
| creative | 1744 → 1747 | 20 → 20 | 0 | 2.1 → 2.0 | 15.2 → 15.1 | 15.2 → 15.1 | 3.6 → 3.6 | ≤ 7.5 |
| crowd | 2049 → 2052 | 37 → 37 | 0 | 4.1 → 4.1 | 24.9 → 24.8 | > 60 → > 60 | 3.2 → 3.2 | ≤ 9.0 |
| customers | 9309 → 9312 | 38 → 38 | 7277 | 2.3 → 2.2 | 21.0 → 20.8 | > 60 → > 60 | 3.4 → 3.4 | ≤ 9.8 |
| dream | 1263 → 1269 | 31 → 31 | 0 | 2.5 → 2.0 | 15.3 → 15.1 | 15.3 → 15.1 | 2.7 → 2.7 | ≤ 8.9 |
| driver | 2989 → 2992 | 34 → 34 | 964 | 2.3 → 2.4 | 20.6 → 20.7 | > 60 → > 60 | 3.4 → 3.4 | ≤ 19.0 |
| exam-dashboard | 514 → 517 | 25 → 25 | 0 | 4.3 → 4.3 | 11.2 → 11.4 | 11.2 → 11.4 | 1.5 → 1.5 | ≤ 19.4 |
| exam-hall | 1964 → 1967 | 31 → 31 | 0 | 2.3 → 2.3 | 22.9 → 22.4 | > 60 → > 60 | 2.6 → 2.6 | ≤ 19.9 |
| exam-lab | 1967 → 1970 | 32 → 32 | 0 | 4.2 → 4.3 | 24.1 → 24.1 | > 60 → > 60 | 2.6 → 2.6 | ≤ 18.5 |
| exam | 408 → 411 | 20 → 20 | 0 | not timed |  |  |  |  |
| faceread | 4147 → 3311 | 42 → 42 | 964 | 2.3 → 2.3 | 29.6 → 33.1 | > 60 → > 60 | 4.4 → 4.2 | ≤ 19.9 |
| fengshui | 1250 → 1256 | 32 → 32 | 0 | not timed |  |  |  |  |
| fortune | 394 → 400 | 21 → 21 | 0 | not timed |  |  |  |  |
| gate-notice | 286 → 286 | 16 → 16 | 0 | not timed |  |  |  |  |
| gate | 294 → 294 | 15 → 15 | 0 | not timed |  |  |  |  |
| help | 358 → 361 | 19 → 19 | 0 | not timed |  |  |  |  |
| horoscope | 1419 → 1425 | 29 → 29 | 0 | not timed |  |  |  |  |
| hr | 318 → 321 | 18 → 18 | 0 | not timed |  |  |  |  |
| iching | 1212 → 1218 | 31 → 31 | 0 | not timed |  |  |  |  |
| index | 427 → 430 | 22 → 22 | 0 | not timed |  |  |  |  |
| insights | 910 → 913 | 23 → 23 | 0 | not timed |  |  |  |  |
| interview | 1837 → 1839 | 20 → 20 | 0 | not timed |  |  |  |  |
| lek7 | 1288 → 1294 | 32 → 32 | 0 | not timed |  |  |  |  |
| lifegraph | 1289 → 1295 | 32 → 32 | 0 | not timed |  |  |  |  |
| luckycolor | 499 → 503 | 26 → 26 | 0 | not timed |  |  |  |  |
| medicine | 1267 → 1291 | 37 → 37 | 0 | not timed |  |  |  |  |
| neuro | 1810 → 1813 | 27 → 27 | 0 | not timed |  |  |  |  |
| numbers | 1185 → 1191 | 30 → 30 | 0 | not timed |  |  |  |  |
| nutrition | 496 → 499 | 23 → 23 | 0 | not timed |  |  |  |  |
| omr | 435 → 438 | 21 → 21 | 0 | not timed |  |  |  |  |
| palm | 7523 → 3077 | 42 → 37 | 4452 | 2.1 → 2.3 | 28.6 → 28.8 | > 60 → > 60 | 5.3 → 4 | ≤ 19.4 |
| parking | 868 → 871 | 32 → 32 | 0 | not timed |  |  |  |  |
| photobooth | 39545 → 39548 | 39 → 39 | 37229 | not timed |  |  |  |  |
| planner | 706 → 711 | 25 → 25 | 0 | not timed |  |  |  |  |
| pricing | 361 → 364 | 19 → 19 | 0 | not timed |  |  |  |  |
| privacy | 392 → 395 | 17 → 17 | 0 | not timed |  |  |  |  |
| qc | 717 → 720 | 25 → 25 | 0 | not timed |  |  |  |  |
| queue | 1851 → 1854 | 27 → 27 | 0 | not timed |  |  |  |  |
| report | 1334 → 1340 | 29 → 29 | 0 | not timed |  |  |  |  |
| retail | 308 → 310 | 17 → 17 | 0 | not timed |  |  |  |  |
| signage | 2105 → 2108 | 31 → 31 | 0 | not timed |  |  |  |  |
| solutions | 442 → 445 | 18 → 18 | 0 | not timed |  |  |  |  |
| store | 2153 → 2156 | 29 → 29 | 0 | not timed |  |  |  |  |
| studio | 47568 → 2315 | 38 → 29 | 45235 | not timed |  |  |  |  |
| tables | 1853 → 1856 | 27 → 27 | 0 | not timed |  |  |  |  |
| taksa | 1288 → 1294 | 32 → 32 | 0 | not timed |  |  |  |  |
| tarot | 1469 → 1475 | 31 → 31 | 0 | not timed |  |  |  |  |
| teamface | 2392 → 2396 | 22 → 22 | 0 | not timed |  |  |  |  |
| terms | 366 → 369 | 17 → 17 | 0 | not timed |  |  |  |  |
| tryon | 567 → 570 | 19 → 19 | 0 | not timed |  |  |  |  |
| village | 865 → 868 | 32 → 32 | 0 | not timed |  |  |  |  |
| zodiac | 1299 → 1305 | 32 → 32 | 0 | not timed |  |  |  |  |

### Reading

- The win is on the pages that downloaded models at load: studio 47.6 MB -> 2.3 MB (-95 %), booth 9.3 -> 2.0 MB,
  palm 7.5 -> 3.1 MB, faceread 4.1 -> 3.3 MB (faceread gained 5 look scripts from beauty-look in parallel). On Fast 3G
  that is roughly 250 s (studio), 40 s (booth) and 25 s (palm) of download a visitor no longer pays before using the page.
- The load event and FCP do not change on those pages (the models were fetched after load); what changes is the data
  used, the JS heap (booth 3.5 -> 3.2 MB, palm 5.3 -> 4.0 MB) and the time until the network is idle.
  Exception: faceread's load event moved from 29.6 to 33.1 s; that page gained 5 look-suggestion scripts (beauty-look,
  merged from main in parallel), not from this pass. Studio and photobooth were not timed (load >= 20).
- Pages that open the camera by themselves (attendance, customers, driver, photobooth, checkout) are unchanged with an
  allowed camera; with a refused camera attendance, customers, driver and checkout download no model (photobooth still
  does, for photo upload).
- Every other page: within run-to-run noise (FCP +-0.5 s at load 15 to 20; bytes +-1 %).
- Heaviest pages left: photobooth 39.5 MB and attendance / customers 9.5 MB (auto camera), checkout 15.5 MB (auto
  camera), then the camera pages that load face-api.js before the camera (about 1.8 MB each, load event 19 to 25 s on
  Fast 3G).



## Exam lab S2 (acceptance sheet, 2026-11-19, branch examlab-90)

Harness `tools/exam-s2.mjs` (locked in `evals-locks/examlab-90.sha256` before measuring; profile above; 3 cold runs per
page, median; a run with a 1-minute load average >= 20 does not count). Source: synthetic, emulated mid-range phone.
Run at ccebfdb9 (lock e9bbac78), result `~/LENSIQ-field/evals/examlab-90/results/s2-2026-11-18T16-55-41-146Z.json`.

| Page | FCP ms (target <= 3000) | First usable control ms (<= 8000) | Camera ready ms (<= 15000) | Counted runs | Result |
|---|---|---|---|---|---|
| exam | 2652–2688 | 5308–5420 | – | 0 of 3 (load 20.3–21.9) | not counted (busy machine) |
| exam-lab | 4560 | 23435 | 140 (fake camera; on-device models not ready within 90 s) | 2 of 3 | FAIL |
| exam-dashboard | 4544 | 11490 | – | 3 of 3 | FAIL |

Causes seen in the page source (not yet measured one by one): exam-lab and the dashboard load `lensiq-demo.js`,
`lensiq-demo-data.js` and `i18n/zh-demo.js` in `<head>` (pages with them have FCP about 4 s, pages without about 2 s in
the table above); exam-lab loads TF.js (`vendor/tfjs/*`, about 1.5 MB) synchronously before `exam-lab.js`, so the
consent button is wired only after TF.js arrives. Next step (needs its own measured round): load the demo data and its
dictionary after `<main>`, and TF.js only after consent.

## Exam lab S2 fix (2026-11-20, branch examlab-s2)

Cause, from the page source and the measured times: the CSP `<meta>` turns off Chrome's preload scanner, so each page script
was fetched only when the parser reached it, one 562 ms round trip after another (exam-lab had 22 scripts, the dashboard 15;
the same cause attendance.html fixed on 2026-11-18), and exam-lab also fetched TF.js (1.25 MB uncompressed, used only after
the camera starts) before `exam-lab.js` could wire the consent button.

Fix (pure performance, same visible output): `<link rel="preload" as="script">` for every page script and the two files
nav.js adds, in `<head>`, same URLs as the script tags; exam-lab.html no longer has TF.js script tags: `exam-lab.js`
(`loadTf()`, `?v=11`) loads `vendor/tfjs/tf.es2017.min.js` then `tf-backend-wasm.es2017.min.js` when the camera starts.
Guards locked before the change: `tests/unit/exam-s2-load.test.js`, `tests/unit/exam-face.test.js`
(`evals-locks/examlab-s2.sha256`, `examlab-s2__relock1.sha256`).

Harness `tools/exam-s2.mjs` unchanged (lock `evals-locks/examlab-90.sha256`), 3 cold runs per page, median, all runs
counted. Source: **synthetic**, emulated mid-range phone (headless Chrome, CPU 4x, Fast 3G, 390 x 844), never a real phone.

| Page | Before FCP / control ms (main 299370b8) | After FCP / control ms (examlab-s2) | Target | Result |
|---|---|---|---|---|
| exam | 2652 / 5292 | 2592 / 5239 | 3000 / 8000 | pass (unchanged page) |
| exam-lab | 4624 / 23555, camera 165 | 2396 / 5820, camera 141 | 3000 / 8000, camera 15000 | FAIL -> pass |
| exam-dashboard | 4648 / 11507 | 2376 / 4745 | 3000 / 8000 | FAIL -> pass |

Results: before `~/LENSIQ-field/evals/examlab-90/results/s2-2026-11-20T15-46-56-893Z.json` (1-minute load 6.4 to 12.2,
another job started; under the 20 cut), after `s2-2026-11-20T15-37-10-095Z.json` (load 2.0 to 5.6). Camera ready is
measured with the fake camera; "checks ready" (models loaded) stays null within 90 s on this profile before and after
(headless Chrome has no WebGL, so the face engine reports itself off on both). Unthrottled check: TF.js is not
requested before the form is sent; after it, TF.js, its wasm backend and COCO-SSD load and the backend is wasm, the same
end state as main. A2 harness re-run on the branch (TF.js now loaded through `loadTf`): identical result, 24 / 81.

## Exam hall S2 (2026-12-25, branch integ-exam-s71-1225)

Same causes and first fix as exam-lab above: every page script is preloaded, except
`lensiq-config.js` (the last script; locked tests pin its site-wide count). The two TF.js tags stay (locked in
`exam-face.test.js`) but are deferred; `exam-hall.js` (`tfReady()`) waits for them when the camera opens and loads a failed file again.
Harness `tools/exam-hall-s2.mjs` and tests locked first (`evals-locks/exam-hall-s2-1225.sha256`); 3 cold runs, median, all counted.
Source: **synthetic**, emulated mid-range phone, never a real phone. The page stays switched off for customers.

| exam-hall | FCP ms (<= 3000) | First control ms (<= 8000) | Camera ms (<= 15000) | Load average | Result |
|---|---|---|---|---|---|
| main 2e6cd963 | 3532 | 22792 | 184 | 4.6-7.5 | FAIL |
| this branch | 2604 | 6419 | 150 | 5.9-8.4 | pass |

Camera ready uses the fake camera. The detector was not ready within the 120 s cap in any run, before or after: this fix brings
the controls forward, not the first detection. Results: `~/LENSIQ-field/evals/exam-hall-s2-1225/results/`.

### Comment moved out of lensiq-luckycolor.js (2026-11-18, branch fortune-pet, page weight)

luckycolor.html measured 551 KB against its 550 KB budget in CI run 44245545701 (the fortune-pet menu entry, the line-wrap fix and
main's crisis-sales menu code in nav.js, plus the menu strings). The budget was not raised: the header comment of
lensiq-luckycolor.js moved here word for word (3,273 B -> one pointer line). No code changed.

```text
/* lensiq-luckycolor.js — LQLucky: pure logic for the lucky-colour outfit mirror (luckycolor.html).
 * Browser: window.LQLucky · Node: module.exports. No DOM, no network, no storage: numbers and colour names only.
 *
 * Tradition (สีมงคลประจำวัน, ทักษาจร): today's weekday planet starts the Taksa wheel at "บริวาร" and walks the Taksa
 * order (อาทิตย์ จันทร์ อังคาร พุธ เสาร์ พฤหัสบดี ราหู ศุกร์) — the same rule as horoscope.js taksa(). Each bhumi (ภูมิ)
 * then names the planet whose colour supports one area of life today:
 *   work (การงาน) = เดช (+ อุตสาหะ) · money (โชคลาภ) = ศรี (+ มูละ) · love (เสน่ห์ ความรัก) = ศรี (+ อายุ)
 *   support (ผู้ใหญ่อุปถัมภ์) = มนตรี (+ บริวาร)
 * POSITIVE FRAMING ONLY: the result never says "avoid" / "bad luck" and never names กาลกิณี. A colour that is not one of
 * today's supporting colours (or a neutral such as white / brown) is "a good base" with a suggested accent colour.
 *
 * API
 *   PLANETS[0..7]            {key, hexes} 0 Sun … 6 Sat, 7 Rahu (เทา)
 *   FAMILIES                 {key: {hex, planet|null}} colour families the classifier returns
 *   BHUMI                    bhumi keys in wheel order
 *   GOALS                    {work|money|love|support: {primary, secondary}} (bhumi keys)
 *   taksa(planet) -> {bhumi: planet}       bhumiOf(dayPlanet, planet) -> bhumi key | null
 *   dayPlanet(date) -> 0..6 (calendar weekday; the wearing tradition follows the calendar day)
 *   rgbToHsl(r, g, b) -> [h 0..360, s 0..1, l 0..1]     classify(r, g, b) -> family key
 *   familiesOf(planet) -> family keys                    recommend(dayPlanet, goal) -> {primary:{bhumi, planet, families}, secondary:{…}}
 *   faceBoxFromProb(prob, S, {cls=3, thr=.5, minPx}) -> {x0,y0,x1,y1} (mask px) | null
 *   clothesMaskFromProb(prob, S, {thr=.5, face}) -> {mask:Uint8Array(S*S), w:S, h:S, face, n, noFace}
 *     prob = softmax CHW from PBHQ.multiclassParse (0 bg, 1 hair, 2 body-skin, 3 face-skin, 4 clothes, 5 others);
 *     keeps clothes pixels strictly BELOW the face box (a hat or a collar above the chin is not "the outfit").
 *   personMask(alpha, w, h, {thr=.5, headFrac=.24}) -> same shape (fallback: MediaPipe person mask minus the head band)
 *   guideMask(w, h) -> same shape (last fallback: a fixed box over the chest, the user frames the shirt)
 *   dominantColors(rgba, w, h, mask, {step=1, minShare=.04}) -> {n, list:[{family, share, rgb:[r,g,b]}]} (share desc)
 *     the mask (any size) is mapped onto the pixel grid by normalised coordinates
 *   smooth(prev, next, a=.5) -> blended list (EMA of shares, to stop flicker between frames)
 *   evaluate(list, dayPlanet, goal) -> {level 0..3, family, planet, bhumi|null, accent:[family], support:[{family, bhumi}]}
 *     3 = matches today's main colour for the goal · 2 = today's second colour for the goal ·
 *     1 = supports another area today (bhumi named) · 0 = a good neutral base, add an accent (no negative wording)
 */
```

### Comments moved out of lensiq-config.js (2026-11-19, branch help-budget, page weight)

help.html measured 400 KB (409,768 B) against its 400 KB budget on main 3781bb58, so any growth in a shared file failed
the speed budget (planner-defects ac25bfe4 and pet-zodiac-cards 101acb60: 401 KB; seller-settings 5173311b: admin.html
707 KB > 700 KB). The budgets were not raised: the long comments of lensiq-config.js (26,457 B -> 12,410 B) moved word
for word to docs/CONFIG-NOTES.md, one summary line kept per setting. No code changed (identical JavaScript tokens,
checked with acorn). lensiq-config.js?v=24 on every page. Source: synthetic, headless Chrome, local, no throttling.

## Palm S2 (branch palm-90, 2026-11-23; acceptance fortune-pages row S)

Harness `tools/fortune-s2.mjs` (unchanged, locked in `fortune-90`), `--pages=palm`, docs/SPEED.md profile, source: synthetic.

| State | FCP (ms) | First usable control (ms) | Camera ready (ms) | Load avg | Result file (`~/LENSIQ-field/evals/fortune-90/results/`) |
|---|---|---|---|---|---|
| main 5dcda908 | 2740 | 30837 | 126 | 1.2-1.9 | s2-2026-11-23T12-02-31-635Z.json |
| preloads + 3 lazy files | 2728 | 8204 (5 runs) | 127 | 2.8-3.9 | s2-2026-11-23T12-56-17-540Z.json |
| + Merit / report fetched after DOMContentLoaded (nav.js) | 2740 | 7766 | 123 | 2.5-2.8 | s2-2026-11-23T13-01-20-257Z.json |

Cause: the CSP `<meta>` turns off Chrome's preload scanner, so scripts were fetched one by one, and the parser waited for
face-api.js (1.3 MB), fortune-ai.js (0.58 MB) and palm-kb.js (0.39 MB). Margin to 8 s is small (about 0.2 s): measured at a
load average above about 8 the control time goes over 8 s. The page is bandwidth-bound on Fast 3G (about 0.85 MB before
the first control works: page scripts, the Chinese dictionaries and the crisis scripts, which stay parser-run).

## Palm S2: palm.js split (branch fortune-s2-palm-1205, 2026-12-04; owner entry 74 item 3)

Harness `tools/fortune-s2.mjs` (locked, `fortune-90`), `--pages=palm`, median of 3 cold runs, load average under 10; source:
synthetic, emulated mid-range phone. Guard: `tests/unit/palm-s2-split.test.js` (locked `palm-s2-split` before the change).

- The photo-analysis half of PalmCore (image filters, line tracing, line classes, reading, FortuneAI facts, mounts, two-hand
  comparison; 49 KB) moved unchanged from palm.js to palm-analysis.js. palm.html has no tag for it: palm.js fetches it by the
  literal URL `palm-analysis.js?v=1` in deps() after DOMContentLoaded (with palm-kb.js and fortune-ai.js), so the crisis price
  scan's page-script walk still reads it. Node `require("palm.js")` attaches it; PalmCore's API and outputs are unchanged.
- palm.js 184 KB -> 138 KB, under the 1500-code-line default (its SIZE_CAPS entry deleted). Script tags and crisis order unchanged.
- Result a35f5661: first usable control 7,729 / 7,653 / 7,666 ms, median **7,666 ms** (target 8,000; before: 7,980-8,028);
  FCP median 2,748 ms (target 3,000); camera ready 128 ms. Load 6.9-9.0. File: s2-2026-12-04T13-10-03-061Z.json.
- S1 (unthrottled, 3 runs): palm.html 1,933 KB / 39 requests against 3,390 KB / 41 (≥ 2 % headroom kept). Budgets unchanged.

## Fortune text pages S2 + S1 headroom (branch fortune-s2-1206, 2026-12-07; owner inbox 86 item 1)

Harness `tools/fortune-s2.mjs` (locked, `fortune-90`), median of 3 cold runs per page, load average 1.7-5.8, behind
`tools/load-guard.mjs`; S1 = the `speed-budget.e2e.mjs` call (`measureOnce`, unthrottled), 3 runs. Source: synthetic, emulated
mid-range phone (headless Chrome). Local server note: macOS resets connections past `python3 -m http.server`'s listen backlog of 5
when ~20 preloaded scripts start at once (the preload commits did this locally; CI on Linux did not); the numbers below were taken
with the same server and a backlog of 128 (a PATH wrapper for the measurement only; no repo file changed). Since tools-serve-1208 (2026-12-09)
the harnesses themselves serve with `tests/e2e/serve.py` (backlog 128) through `tools/serve-py.mjs`; no wrapper is needed.

1. `fortune-ai.js` comments moved word for word to docs/FORTUNE-AI-NOTES.md (581,169 -> 439,122 bytes; same syntax tree).
2. Preloads in `<head>` on the 13 text pages (same method as the hub, 2bdd1f4a).
3. On 11 pages `fortune-ai.js` becomes a gated lazy tag: fetched after DOMContentLoaded; reading actions taken before it ran are
   held and replayed (fortune-read.js gate). numbers and dream keep it parser-run (they pass with 1 + 2).

| Page | S2 control ms: ade16a4f | preloads b50c0976 | gate d72d6ad3 | S1 KB ade16a4f -> d72d6ad3 (budget, headroom) |
|---|---|---|---|---|
| horoscope | 18,406 | 9,108 | 6,757 | 1,545 -> 1,411 (1,570, 10.1 %) |
| bazi | 18,137 | 8,260 | 5,894 | 1,392 -> 1,258 (1,420, 11.4 %) |
| taksa | 17,529 | 8,214 | 5,783 | 1,383 -> 1,249 (1,420, 12.0 %) |
| lek7 | 18,272 | 8,610 | 6,174 | 1,414 -> 1,280 (1,420, 9.9 %) |
| lifegraph | 17,625 | 8,196 | 5,828 | 1,384 -> 1,250 (1,420, 12.0 %) |
| report | 18,749 | 8,747 | 6,301 | 1,412 -> 1,279 (1,470, 13.0 %) |
| iching | 17,199 | 7,918 | 5,582 | 1,336 -> 1,202 (1,340, 10.3 %) |
| fengshui | 17,913 | 8,175 | 5,747 | 1,360 -> 1,226 (1,380, 11.2 %) |
| zodiac | 18,301 | 8,406 | 5,991 | 1,427 -> 1,294 (1,430, 9.5 %) |
| astro | 20,364 | 9,359 | 6,926 | 1,593 -> 1,460 (1,600, 8.8 %) |
| tarot | 16,891 | 8,877 | 6,425 | 1,491 -> 1,357 (1,620, 16.2 %) |
| numbers | 15,615 | 7,602 | 7,626 | 1,272 -> 1,138 (1,310, 13.1 %) |
| dream | 16,531 | 7,772 | 7,752 | 1,299 -> 1,165 (1,390, 16.2 %) |

FCP: 2,640-2,704 ms before, 2,316-2,428 ms after (target 3,000). Requests unchanged. Budgets unchanged. Result files:
~/LENSIQ-field/evals/fortune-90/results/s2-2026-12-07T03-*.json; logs ~/LENSIQ-field/work/fortune-s2-1206/log2-{before,preload,gate}.txt.

## S1 headroom for gate-notice / admin / tryon / petread (branch health-1207, 2026-12-07; owner entry 93 item 1)

Budgets in `tests/e2e/speed-budget.e2e.mjs` unchanged. Measured with the S1 harness (`tools/perf-measure.mjs` measureOnce, cold,
unthrottled, cache disabled; synthetic, local headless Chrome, 2026-12-07):

| Page | Before (main 25a45bb9) | After | Budget | Headroom after |
|---|---|---|---|---|
| gate-notice.html | 318 KB, 18 req | 308 KB, 18 req | 320 KB, 18 req | 3.8 % |
| admin.html | 690 KB, 17 req | 594 KB, 17 req | 700 KB, 17 req | 15.1 % |
| tryon.html | 619 KB, 21 req | 521 KB, 21 req | 630 KB, 21 req | 17.3 % |
| petread.html | 1,084 KB, 31 req | 1,026 KB, 29 req | 1,250 KB, 31 req | 2 requests |

How: the comments of `studio-core.js`, `lensiq-busy.js`, `lensiq-i18n.js`, `i18n/zh-common.js` and `lensiq-tryon-core.js` moved
word for word to `docs/STUDIO-CORE-NOTES.md`, `docs/BUSY-NOTES.md`, `docs/I18N-JS-NOTES.md`, `docs/ZH-COMMON-NOTES.md` and
`docs/TRYON-CORE-NOTES.md` (JSDoc type comments and tool directives stay; same syntax tree as main, locked test
`tests/unit/headroom-1207.test.js`). petread.html: the preloads of the two files nav.js injects moved above the nav.js tag, so they
are no longer fetched twice (locked guard 1 of `tests/unit/petread-s2-load.test.js`, relock1). Write new notes for those five
files in their notes file, not in the script.

## S1 headroom for gate-notice.html (branch headroom-gate-1208, 2026-12-09; slot S4)

Budgets in `tests/e2e/speed-budget.e2e.mjs` unchanged. Measured with the S1 harness (`tools/perf-measure.mjs --fast`, cold, cache disabled,
synthetic, local headless Chrome):

| Page | Before (main 9c85623a) | After | Budget | Headroom after |
|---|---|---|---|---|
| gate-notice.html | 308 KB, 18 req | 300 KB, 17 req | 320 KB, 18 req | 6.3 % bytes, 1 spare request |
| gate.html | 307 KB, 17 req | 307 KB, 17 req (not changed) | 330 KB, 17 req | 7.0 % bytes, no spare request |

How: `gate-notice.html` no longer requests `gate.css` (10 KB, 114 rules for the whole Gate kit); the 29 rules its elements can match
(the poster, notice and print rules, found by selector against the page) are inline, copied verbatim from `gate.css`, in the same place of
the head (same method as parking.html / village.html). `gate.css` is unchanged and still the file for the other pages. Locked tests:
`tests/unit/gate-notice-headroom.test.js` (no gate.css request, every inline rule is a verbatim rule of gate.css, script tags and ?v as on
main) and `tests/e2e/gate-notice-snapshot.e2e.mjs` (a runtime A/B in the same browser, relock5: the page as served and the same page with the original
`<link href=gate.css>` put back render the same text, box and computed style of every element at 390 / 1024 px and in both print states;
negative control included; the stored-hash baseline of relock2-4 was recorded on one Mac and did not match the Linux CI runner).

gate.html: no spare request is possible without changing a locked test. It loads styles.css, lensiq-busy.js, nav.js, i18n/zh-gate.js,
lensiq-config.js and lensiq-crashguard.js (all pinned per page by locked tests: every page loads lensiq-busy.js, gate.html loads a
lensiq-config.js switch (a5-defects) and the crash guard (acceptance sheet E)); its other requests are nav.js's own (i18n files, 7 font files).
