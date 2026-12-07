# Gate plate reading: two paths (design only)

Status: design and research, 2026-12-06, branch `plate-paths-1206`. Source: owner inbox entry 81 and gate S2 notes
(`docs/SPEED.md` as changed by commit c2dc30ba on branch `gate-s2-1205`; that section is **not on main**, so S2
figures below cite that commit, not main's `docs/SPEED.md`). Thai summary for the owner: `gate/PLATE-PATHS-TH.md`. **Nothing here changes code,
vendored models or licence files. No hardware was bought, no model was downloaded, nothing was run.**

Hard rules for this document: no reverse engineering of any vendor software, firmware or models (Hikvision included); only
public documentation is cited; where a fact was not read at a primary source it says **UNVERIFIED**; prices are
**ESTIMATES**, not quotes; no personal data.

Source labels: **[READ: url]** = read on 2026-12-06 at that page. **[READ via search result: url]** = only the search engine's
snippet / summary of that page was read, not the page itself (weaker than READ; treat the detail as UNVERIFIED until the page is
opened). **[REPO: file]** = read in this repo. **[UNVERIFIED]** = forum, secondary page or memory.

## 0. Starting point

- Gate today runs fully in the browser; no frame, crop or log leaves the device (`docs/GATE.md` header) [REPO].
- Read time (S2): about 3 s at load under 4, 6 to 11 s at higher load; 87 % of main-thread time is ONNX Runtime WASM:
  LPD-YuNet 5 runs (whole frame + 4 tiles, about 55 %), then 2 OCR reads of 2 runs each (about 40 %). Live camera reads take
  5 frames, slower than the sample [REPO: `docs/SPEED.md` "Gate S2 read time", commit c2dc30ba on branch `gate-s2-1205`, not on main].
- Accuracy is not measured on a real site. First-box hit on public photos: 14 / 32 (44 %) [REPO: `docs/PLATE-TRAINING.md` section 1].
- Tier status of the shipped models [REPO: `LICENSES/TIERS.md`]: LPD-YuNet (M15) and PP-OCRv5 Thai (M13) are **tier 2-U**
  (code licence Apache-2.0, training data undocumented). Customer builds are tier 1 only (owner order 2026-11-18), so today's
  shipped Gate models are not tier 1 either; this matters for path B and C.
- Doc inconsistency found: `docs/GATE.md` called LPD-YuNet "Apache-2.0" in section 1 and "MIT" in one later line; the vendored
  `vendor/models/plate-det/README.txt` and LICENSE say Apache-2.0. Fixed 2026-12-07 (branch `health-1207`): the later line now says
  Apache-2.0.

## A. Camera integration path (camera reads, we decide)

Idea: customers already own, or buy, an ANPR camera. The camera's own processor reads the plate and pushes an event. Gate
pages stop doing computer vision and become the rules, log, fee and barrier layer. This is not our model running faster; it
is a different division of work.

### A1. What the vendors publish (public documentation only)

| Vendor | Event push | What public docs say | Status |
|---|---|---|---|
| Axis (License Plate Verifier ACAP, camera + app) | HTTP POST (JSON, multipart with JPG or Base64), TCP, FTP; VAPIX events `ALPV.*` | Fields `plateText`, `plateConfidence`, `carState` (new / update / lost), `carMoveDirection`, `plateCoordinates`, `imageArray`; list modes allow / block / custom; event buffer resends when the server is offline; credentials or Auth-Header supported [READ: https://developer.axis.com/vapix/applications/license-plate-verifier-api/ ; https://help.axis.com/en/axis-p1465-le-3]. VAPIX event-streaming over WebSocket exists [READ via search result: https://developer.axis.com/vapix/network-video/event-streaming-over-websocket/]. | Best documented. Thai plate support **UNVERIFIED** (not stated on the pages read). |
| Hikvision | "HTTP Listening" (camera posts to a URL; the ISAPI path `/ISAPI/Event/notification/httpHosts` is from forum posts, **UNVERIFIED**) | A Hikvision-hosted guide gives the menu path Configuration > Network > Advanced Settings > HTTP Listening, host, port (default 80), picture type [READ via search result: https://www.hikvision.com/content/dam/hikvision/uk/products/ip-/deepinview/anpr/ZatPark-Configuration-FAQ.pdf]. The full ISAPI developer guide is behind the Technology Partner Program portal: register, sign a Materials License Agreement, then download [READ via search result: https://tpp.hikvision.com/tpp/GettingStartedCenter]. | **Payload format is NOT public to us.** Forum reports disagree (XML, URL parameters, multipart); some models lack the menu or reject firmware. Everything about the payload is UNVERIFIED until we hold the official guide for the exact model. If we sign the partner agreement we must read its terms before using the guide. |
| Dahua | HTTP API with event subscription (`snapManager.cgi` / traffic events), newer ISAPI-style ANPR API | No official public page found by search; only third-party uploads and forum threads; forum reports of subscriptions failing on one model and firmware [UNVERIFIED]. | Treat as "needs the vendor manual for the exact model" (ask distributor). |
| Others (Uniview, TP-Link VIGI, Vaxtor, Plate Recognizer / Open ALPR on edge boxes) | HTTP webhook, MQTT, ONVIF events | TP-Link publishes an "alarm server" FAQ for VIGI cameras [READ via search result: https://www.tp-link.com/en/support/faq/4911/]; ONVIF is a public standard but plate text is vendor-specific metadata [UNVERIFIED]. | Not evaluated. |

Common pattern: the camera does a plain HTTP POST (or TCP) to a URL we give it. We design for that pattern and add one
adapter per vendor that maps the vendor's fields to one normalised event. We never inspect camera firmware or extract camera
models.

### A2. Event path

```
 ANPR camera --(LAN, HTTP POST / TCP)--> site receiver (small service on the kiosk or a LAN mini-PC)
        site receiver --(same origin: SSE / WebSocket)--> Gate page (parking / village) in the guard's browser
        Gate page: whitelist, deny list, fees, passes, audit log, relay request   (all as today, in IndexedDB)
        optional, opt-in only:  Gate page / receiver --(HTTPS)--> LENSIQ Worker
```

Why a site receiver and not camera -> Worker directly:
1. Many cameras post plain `http://` to an IP or LAN name; a Cloudflare Worker is HTTPS only (inferred; cameras' TLS support
   varies, UNVERIFIED per model). A LAN hop avoids sending plates over the internet at all.
2. Camera credentials, retry rules and clock differ per vendor; one adapter on the LAN keeps the Worker simple.
3. It keeps today's promise ("nothing leaves the device") true by default. The existing doc already requires a same-origin
   bridge for the relay for CSP / Local Network Access reasons (`docs/GATE.md` section 4); the receiver can be the same bridge.

Role of the Worker (all optional, off by default): licence / entitlement check for the paid Gate module, organisation
settings, pairing a site (a per-site secret used to sign receiver requests), multi-lane or multi-site sync of the whitelist,
and, only if the customer turns it on, a plate-event log relay (plate text + time + lane, no image). No crop or frame goes to
the Worker in any mode.

### A3. Normalised event (what the receiver hands to the page)

`{ id, source: "axis|hikvision|dahua|other", cameraId, laneId, at (camera time) , receivedAt (receiver time), plate (text as read),
province (if the camera gives it), direction: "in|out|unknown", conf (0..1 or null, vendor scale), state: "new|update|lost",
cropRef (optional, local only), raw: omitted by default }`

Mapping to our rules:
- `plate` + `province` go through the existing `LQPlate.parse` / `match` (look-alike distance, province conflict) and then
  `GateRules.decide` (deny, resident, pass, unknown) exactly as a guard-confirmed read does.
- Camera events are tagged `source = camera`, distinct from `system` (browser model) and `typed`. The audit chain records the
  source; the accuracy check (guard tick / cross) works unchanged, so we measure each camera on the customer's own gate.
- `update` events replace the earlier `new` for the same `id` (Axis sends corrections); the page acts on the last stable one,
  or on `new` only if the site chooses speed over correction.

### A4. Fail-safe rules

- No event, receiver down, camera offline, stale event (age over a site setting, default 10 s): the guard screen shows the
  state; manual read, typing and "open barrier (guard, no plate)" stay available and logged. Nothing blocks the guard.
- Auto-open stays **OFF by default** and requires the existing conditions (exact allow-listed resident plate, no province
  conflict, direction in, camera confidence at or above the site threshold). Vendor confidence scales differ and are not
  comparable to our `0.95` floor, so camera events never auto-open until the site has run the accuracy check on at least the
  pilot sample (`docs/pilot/PILOT-GATE.md` section 5) and the owner sets the threshold per camera. Until then every camera read
  waits for the guard's confirm ("assisted mode").
- Duplicates (same plate within N seconds, same lane) are collapsed; a replayed old event (clock skew, buffer resend) is dropped
  by `at` and `id`. Axis re-sends buffered events after an outage, so this is a real case.
- Authentication: a per-site token in the receiver's URL path plus the vendor's own basic / digest credentials where offered; the
  receiver accepts only the camera's LAN IP. Receiver rejects bodies over a size cap.
- The relay and any barrier command stay on the existing path (Shelly dry contact in parallel with the controller's button,
  controller safety loop untouched).

### A5. What data leaves where

| Data | Camera | LAN receiver | Guard browser | Worker |
|---|---|---|---|---|
| Video / frames | stay on camera (or the customer's NVR) | not received | not needed | no |
| Plate crop (JPG) | made by camera | optional, kept off by default | only if the site enables crops (existing 7 to 30 day retention) | never |
| Plate text, time, lane, confidence | made by camera | passes through, not stored | stored in IndexedDB log (90 days default) | only if the customer opts in to the log relay |
| Whitelist / rules | not needed (Axis can hold its own list; we do not depend on it) | no | yes | optional sync |

Plates linked to a person are personal data (PDPA); the sign, privacy notice and retention rules in `docs/GATE.md` section 5 and
`gate-notice.html` apply unchanged; counsel confirmation of the legal basis is still pending [REPO]. Some camera vendors keep
cloud or remote-management features; the customer must turn off any camera cloud upload we did not agree to. Camera
vendors' own data practices are outside our control and not assessed here.

### A6. What to buy to test (no purchase made; every price is an ESTIMATE, not a quote)

The goal is one camera per documented pattern, tested on a real Thai plate at a real lane.

| Class | Example models (from vendor pages) | Why | Rough price, THB (ESTIMATE, UNVERIFIED) |
|---|---|---|---|
| Axis ANPR kit (camera + License Plate Verifier licence) | AXIS P1465-LE-3 / P1485-LE / P3285-LVE LPV kits (https://help.axis.com/en/axis-p1465-le-3) | Best public documentation; push to our URL; allow-list built in | 40,000 to 90,000 |
| Hikvision ANPR entrance unit | DS-TCG405-E (https://www.hikvision.com/en/products/parking-management/vehicle-access-control-management/anpr-cameras/ds-tcg405-e); iDS-TCM403 family | Often seen in Thai car parks (**UNVERIFIED** impression, no market data read); prospects may already own one; needs ISAPI guide via partner programme | 15,000 to 45,000 |
| Dahua ITC ANPR | ITC413 / ITC431 family (https://www.dahuasecurity.com/au/products/intelligent-traffic/intelligent-traffic-products/itc/4mp/itc431-rw1f-l) | Second common brand; vendor manual needed | 15,000 to 45,000 |
| Also needed | PoE switch or injector, mini-PC or the existing kiosk, lens / mount, IR if not built in | | 3,000 to 12,000 |

Suggested first test (smallest spend): borrow or rent one camera a prospective customer already runs (Hikvision or Dahua) and
one Axis kit, rather than buying three. Whether each camera reads **Thai characters and provinces** is unknown from public
pages and is the first thing to test (ask the distributor for a demo unit and a Thai sample).

### A7. Effort (estimate) and unknowns

Receiver + normalised event + Gate page "camera" source + fail-safe + tests: about 25 to 40 h; each extra vendor adapter 6 to 12 h
once the payload is in hand. Unknown until tested: Thai plate accuracy per camera, province line reading, motorcycle plates,
night with IR, event latency, firmware quirks, Hikvision payload format.

## B. Open-source browser path (our own model, tier 1)

Aim: replace the five YuNet runs and four OCR runs per press with one detector run and one recogniser run, using only tier 1
models and data.

### B1. Licence check (primary sources read 2026-12-06)

| Item | Code licence | Weights / data status | Verdict |
|---|---|---|---|
| YOLOX (Megvii) | Apache-2.0 [READ: https://github.com/Megvii-BaseDetection/YOLOX]; Nano 0.91 M params, 1.08 GFLOPs at 416 | Official weights are COCO-trained (COCO images have non-commercial Flickr licences, `LICENSES/TIERS.md` M1). Tier 1 only if trained from scratch on our own data. | Candidate (primary) |
| NanoDet (RangiLyu) | Apache-2.0 [READ: https://github.com/RangiLyu/nanodet]; model 1.8 MB FP16; 10.23 ms on a phone-class ARM CPU with ncnn (their number, not ours) | Same COCO caveat | Candidate (alternate) |
| RT-DETR (lyuwenyu) | Apache-2.0 [READ: https://github.com/lyuwenyu/RT-DETR]; smallest R18 / v2-S: 20 M params, 60 GFLOPs; a community Android port reportedly ran about 615 ms per frame (**UNVERIFIED**, not read at a primary source) | COCO / Objects365 weights | Too heavy for browser WASM; skip |
| Ultralytics YOLOv8 and later | AGPL-3.0 | | **Not allowed** (owner rule) |
| open-image-models YOLOv9 plate | MIT repo, GPL lineage, undocumented data | | **Not allowed** (`docs/PLATE-DATASETS.md`) |
| fast-plate-ocr (ankandrew) | MIT [READ: https://github.com/ankandrew/fast-plate-ocr] | Pretrained "global" models (CCT-XS / CCT-S) cover 65+ countries per release notes [READ: .../releases]; **no statement of weight licence or training data.** Thailand is one of the 66 plate regions of the v2 config, but the alphabet is
Latin only (`0-9A-Z_`), so it cannot output a Thai consonant (details: `LICENSES/TIERS.md` C34, which supersedes the first read of
this row). | Code usable; pretrained weights are not tier 1 (data undocumented). Use the architecture and train our own. |
| PP-OCRv5 Thai rec (shipped) | Apache-2.0 | Training text sources not published (tier 2-U) | Already shipped; stays tier 2-U |
| LPD-YuNet (shipped) | Apache-2.0 (vendored files) | Chinese plates; dataset not named (tier 2-U) | Already shipped; stays tier 2-U |

Other detectors (RF-DETR, D-FINE, PP-YOLOE, YOLO-NAS and similar) were **not** checked at their sources; not recommended
without a read.

### B2. Proposed pipeline

1. One detector run per frame at fixed small input (YOLOX-Nano or NanoDet class, 320 to 416 px), replacing whole frame + 4 tiles.
2. Crop the plate, then one recogniser run over the whole plate (fast-plate-ocr style, CCT-XS) instead of key line + province line
   as separate PP-OCR calls, if the architecture can be trained for two Thai lines (unknown; needs a design spike). Keep the
   province pick-list and the guard confirm.
3. Keep voting but stop early when two frames agree (S2 note: live read currently always takes 5 frames).
4. Optional later: int8 quantisation (S2 item 3), Web Worker (S2 item 2; the harness cannot measure it honestly).

### B3. Thai characters and training data

- The shipped OCR is a general Thai text recogniser, not trained on plates [REPO]. fast-plate-ocr has no Thai statement, so Thai
  needs training or fine-tuning in either case. Alphabet to learn: 2 to 3 Thai consonants, digits, 77 provinces.
- Owner's own factory photos (about 170, once taken) are tier 1 data (own data, PDPA sign and consent). **170 photos is a
  pilot-size set, not product-size**: the earlier plan asked for about 735 images to get a testable split, with 60 plates in the
  test set [REPO: `docs/PLATE-TRAINING.md`]. With 170 photos only about 25 would be held out, so per-category accuracy claims
  are not possible. Use them mainly for evaluation and domain fine-tuning.
- Synthetic Thai plates (our own renderer with licensed fonts: the repo already draws demo plates with Prompt, OFL) are our
  own data and can supply OCR volume; realism gap is unknown until measured.
- Public sets: default **do not use**. Roboflow Thai sets stay excluded unless the owner checks, per set, the licence on the page
  and in the export, who owns the images, and consent (`docs/PLATE-DATASETS.md` section 2). CCPD (Chinese plates) has an MIT
  repository but image rights are unstated (tier 2-U). Any model trained from a COCO / ImageNet checkpoint is tier 2-NC and does
  not count.
- Consequence for tier 1: a from-scratch detector on about 170 photos will probably not reach usable recall. Unknown until a
  smoke run. If it fails, honest options are: (1) collect the originally planned 635+ plate photos, (2) owner-approved
  checkpoint of clearly licensed provenance, after counsel, (3) stay with a guard tap plus classical finder (today).

### B4. Hour estimates (ESTIMATES; all unknown until measured)

| Step | Hours |
|---|---|
| Label 170 photos (existing labeller), split, face blur | 6 to 10 |
| Detector train from scratch on Colab (owner-run), ONNX export, size check | 8 to 14 |
| Detector integration (`registerDetector`, single run, early stop), tests | 8 to 12 |
| Synthetic plate generator + recogniser training (fast-plate-ocr architecture), export | 20 to 35 |
| OCR integration, province line, tests | 10 to 16 |
| Measure on locked sets (accuracy and S2 time), write-up | 8 to 12 |
| Total | about 60 to 100 h, plus owner time for photos |

### B5. Speed expectation (what can and cannot be said)

From S2, at load under 4: about 3 s for 5 YuNet runs + 4 OCR runs, so roughly 0.3 s per ONNX run on the throttled test profile.
If the new detector costs about the same as one YuNet run and the recogniser one OCR run, one sample read would be about
0.6 to 1.0 s, against the 2 s target. **This is arithmetic from the old numbers, not a measurement.** YOLOX-Nano at 416 has
more compute than YuNet at 240 x 320 (not verified here), the recogniser is a new network, and a live read multiplies by frames.
Three things are unknown until measured on the locked harness (`tools/gate-s2.mjs`): per-run time of each new model on WASM,
detection recall on Thai plates, and plate-level accuracy. Under load the time scales about 3 x between load 4 and 8.

## C. Recommendation

1. **First paid Gate customers: path A (camera events), assisted mode.** Reasons: accuracy and speed come from the camera
   hardware at the lane; our value is the rules, passes, fees, log, PDPA kit and barrier; engineering is 25 to 40 h plus one
   test camera, against 60 to 100 h plus unproven tier 1 data for path B. Sell it as "works with your ANPR camera or a camera we
   specify", after a per-site accuracy check. Start with the best-documented pattern (Axis) and one camera the pilot customer
   already runs, to learn the Thai-plate reality early.
2. **Stays in the browser:** all decisions and storage (whitelist, deny list, passes, fees, reconciliation, audit), guard
   confirm and typing, manual open, accuracy check, PDPA screens, demo / free-tier reading with the phone camera, and the
   current finder + models as a fallback when no camera exists. Gate S2 stays: keep accuracy, do not trade for speed (inbox 81).
3. **Path B** is a smaller, later project for sites without an ANPR camera and for lowering the phone-reading time, started when the
   factory photos exist and counsel has settled the tier question; first step is a 1-week spike (detector from scratch on the
   170 photos, measure recall and per-run ms), not the full build.
4. **Owner decisions needed:** (a) approve a test-camera plan (borrow first, then at most one Axis kit); (b) whether to sign the
   Hikvision partner agreement for the ISAPI guide (read its terms first); (c) whether to ask counsel about a clearly licensed
   pretrained checkpoint; (d) done: the LPD-YuNet line in `docs/GATE.md` now says Apache-2.0 (2026-12-07).
5. **Not doing:** no reverse engineering of Hikvision software or firmware, no extraction or reuse of any vendor model (licence,
   trade-secret exposure, and their speed comes from the camera's own NPU which a browser cannot use).

## Unknowns, plainly

Thai plate and province accuracy of every camera; Hikvision and Dahua payload formats; whether cameras can post over HTTPS to a
Worker; camera prices (estimates only); per-run time and recall of the new browser models; whether 170 photos is enough for a
tier 1 detector; whether a two-line Thai plate suits the fast-plate-ocr architecture; legal basis under PDPA (counsel pending).
