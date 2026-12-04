# PDPA notes for counsel — all LENSIQ products

For the owner's lawyer (pre-sale review). Compiled from the source code and the per-feature notes, 2026-11-08 (round 14; section E added 2026-11-09, round 16; section F added 2026-11-09, round 17).
**Not legal advice.** Each section says what the feature does, which personal data it touches, where the data lives,
whether anything leaves the device, and the questions we need counsel to answer. The detailed records stay where they
were: [`docs/pdpa/DPIA.md`](pdpa/DPIA.md) (risk assessment), [`docs/pdpa/ROPA.md`](pdpa/ROPA.md) (s.39 record),
[`docs/pdpa/data-map.md`](pdpa/data-map.md) (flows per module), [`docs/pdpa/retention-table.md`](pdpa/retention-table.md),
[`docs/pdpa/consent-texts.md`](pdpa/consent-texts.md) and the public drafts `privacy.html` / `terms.html` (TH / EN / ZH,
same anchors in each language).

**Common ground for every product.** Pages run in the visitor's or the business customer's browser. Camera frames are
analysed in memory and dropped; no page uploads images except `/api/tryon` after per-person consent (off by default).
Storage is the browser of the device running the page (localStorage / IndexedDB, per origin); LENSIQ receives none of it
unless the optional backend is deployed (members, billing, analytics, medicine text proxy). No emotion inference, no lie or
deception detection and no automated decision about a person is built into any new feature; a person decides every flag.
In most deployments the **business customer is the controller** for camera data and LENSIQ provides software; LENSIQ is a
controller only for its own website, member accounts, billing and the optional backend.

## Contents

- **A. Products before round 13** — A1 retail analytics · A2 booth, photo booth and studio · A3 workplace (training
  check-in, interviews, team activity, driver, QC) · A4 fortune pages and the writing assistant · A5 members, billing,
  analytics and the backend · A6 utilities (PDF converter, demo form, combined dashboard)
- **B. Round 13** — B1 LENSIQ Exam · B2 employee time attendance · B3 LENSIQ Gate (parking, village) · B4 zone quick wins
  (queue, tables, after hours, bays) and the solutions catalogue
- **C. Round 14** — C1 crowd counting & density · C2 exam evidence clip · C3 case review · C4 medicine checker ·
  C5 answer-sheet grader (OMR) · C6 auspicious-date planner · C7 lucky-colour mirror · C8 device adapters (design only)
- **E. Round 16** — E1 customer mode and the research-demo toggle · E2 Gate plate check and the owner photo set ·
  E3 organisation accounts (design only — the main PDPA change)
- **F. Round 17** — F1 Product Check + AI Gateway (design approved; cloud AI providers, image mode, cross-border
  processing, Thai FDA data) · F2 AI Gateway core as built in P5 (consent screen, remembered consent, image mode, logs)
- **I. Accounts groundwork (2026-11-13)** — I1 LINE Login · I2 organisation account lite (no customer people data) ·
  I3 free-tier counting on the device
- **D. Questions that cut across products**
- **H. Camera pages: device-only technical keys** — `lq-heavy` (crash guard, sessionStorage) and `lq-camcap` (localStorage)

---

## A. Products before round 13

### A1. Retail analytics — `store.html`, `insights.html`, `customers.html`, `checkout.html`, `signage.html`, `neuro.html`, `creative.html`

- **Store analytics / signage**: anonymous person boxes, line crossings, zones, dwell, heat map; only numbers stored
  (`st-*`, `sg-stats`). Signage age/gender estimates only when the setting is on (sign B on `camera-notice.html`).
  Optional store re-ID keeps a MobileNet appearance vector in memory only, short window, off by default.
- **Customer recognition** (`customers.html`): face matching of **enrolled, consenting members** only — biometric data,
  s.26 explicit consent (form F). Descriptor encrypted on the device (`lqv-cx-faces`); name, phone, consent time in
  `cx-members`.
- **Neuromarketing** (`neuro.html`): expression time series of a participant who consented to an ad test; stored as
  numbers under a label. Counsel: confirm that expression measurement of a consenting test participant is acceptable and
  that it must stay out of workplace / education use (it is not offered there).
- **Checkout / creative**: products and artwork, not people.
- **Combined dashboard** (`insights.html`): its backup export JSON contains every module key, including member names,
  phones and attendance names (not encrypted face data). Treat the file as personal data.
- Questions: lawful basis for anonymous counting (legitimate interest s.24(5) with a posted sign) · whether a balancing
  test document is needed per store · sign A wording.

### A2. Booth, photo booth and studio — `booth.html`, `photobooth.html`, `studio.html`

- **Booth analytics**: face detection plus a same-day 128-D descriptor to avoid double counting repeat visitors (session
  only; an encrypted same-day copy only if "remember" is on; purged at the day change). Counsel: is a same-day
  descriptor without identity "biometric data" under s.26 (DPIA §5)?
- **Photo booth / studio**: segmentation in memory; guest photos are never stored (download or print only); operator
  templates in IndexedDB. **AI try-on** (off by default) sends the person photo and garment image to Replicate (USA) only
  after per-person consent and a model-licence attestation (`docs/TRYON-LICENSING.md`).

### A3. Workplace — `attendance.html` (training check-in), `interview.html`, `teamface.html`, `driver.html`, `qc.html`

- **Training check-in**: face matching of enrolled people, explicit consent (form G), encrypted descriptors, selectable
  retention, QR alternative.
- **Structured interviews**: interviewer-typed scores and evidence, memory only. Optional candidate-facing presentation
  observations (off by default, candidate consents, never used for scoring, hidden in EU mode). Counsel: consent in a
  hiring context may not be free (DPIA §12, L12).
- **Team activity** (`teamface.html`): entertainment only, never for hiring or evaluation; nothing stored.
- **Driver drowsiness / QC**: event logs with no images (driver); product images and reject thumbnails (QC) that may
  catch a worker by accident — staff acknowledgement form H.

### A4. Fortune pages and the writing assistant — `fortune.html` and the 15 reading pages

- Rule-based readings on the device; face / palm landmarks in memory only. The optional writing assistant sends
  **derived facts** (element, card names, zodiac …) and an optional nickname to Anthropic (USA) after consent
  (`fa-consent`); no photo, birth date or contact. Crisis net and harsh-wording filter; "for entertainment and culture".
- The faceread lead form (off by default, needs a tick) stores a nickname + contact locally.
- **Help line and crisis state (2026-11-12).** Every fortune page shows a help line (1323 / 1669; sources in
  `docs/CRISIS-RESOURCES.md`) that needs no detection and processes nothing. When the support card is shown, the page
  sets a flag on the open document only (`<html data-lq-crisis>`): it is not written to storage, not sent anywhere and is
  gone on reload. While it is set, remedies, lucky items, recommendations, the lead form and share cards are hidden. The
  merit design's 24-hour `lq-crisis-at` flag (stored on the device) is NOT built (the Merit MVP follows the shared state); if it is, it would store the fact that
  a crisis card was shown on this device and needs counsel's view (sensitive data, PDPA s.26) before it ships.

### A5. Members, billing, analytics and the backend — `account.html`, `pricing.html`, `backend/`

- Sign in with Google (no avatar, no access token), sessions, saved readings, quota ledger; PromptPay payments through
  Opn; optional transactional e-mail; opt-in page analytics (`lq-analytics`, page ids only). Erasure and export on the
  account page (with a fresh Google confirmation). Retention per table in `retention-table.md`; cross-border transfers in
  DPIA §11 / §14 (Cloudflare, Google, Opn, e-mail provider).

### A6. Utilities — `converter.html`, demo request form, `server.py` hub

- PDF converter: the uploaded PDF is processed in a temp directory and deleted after the response.
- Demo form (`index.html`): kept in `lq-leads` on the visitor's device in demo mode; not sent anywhere until a lead
  backend is configured.
- LAN hub (`server.py`): numeric daily packs from store nodes, 62 days.

---

## B. Round 13

### B1. LENSIQ Exam — `exam.html`, `exam-lab.html`, `exam-hall.html`, `exam-dashboard.html` (detail: `docs/EXAM.md`)

- **What it does**: tells invigilators which seat to look at (face not visible, several faces, phone or object, seat
  empty / extra person, leaving the exam screen). **Signals only**: no emotion analysis, no suspicion ranking, nothing
  decided automatically; the invigilator records the check result by name.
- **Data**: an event log (time, seat, signal type, outcome, invigilator name) on the institution's devices; the candidate
  page keeps the candidate's own log with no score. No images by default (see C2 for the optional evidence clip).
  Pages exchange only allowlisted JSON fields (`exam-link.js`).
- **Added 2026-11-10 (for counsel)**: (1) the candidate page now also **counts people** in the frame (boxes from the
  object detector already running for phones and books; a count only, boxes are dropped, nothing new is stored or sent
  beyond the number in the "more than one person" event). The candidate notice now says "several faces or another person
  in view" in TH / EN / ZH. Question: a neighbour at the next desk can be in the frame and be counted; is the room notice
  enough for them? (2) The camera-hall page has an optional, off-by-default "count faces (experimental)" setting: face
  boxes drawn and counted on that device only, no event, nothing sent, no identity. (3) A full-range face detector was
  only measured, not shipped; its model card lists "counting the number of people in a crowd" and "any form of
  surveillance" as out of scope (not a licence term, Apache-2.0). If it is ever proposed for the hall, counsel and the
  owner should decide first whether an exam hall is "surveillance" in that sense. (4) Owner decisions the same day: the
  candidate notice on `exam-lab.html` states what is checked ("several faces or another person in view"); the measured
  rate of that signal (28.8 %, 15 / 52, public dataset; an aid, not complete detection) was moved out of the candidate
  notice to the invigilator-facing pages (landing claim list, dashboard) and the sales documents; the measurement-only detector files are kept outside the
  repo and are not shipped; `docs/EXAM.md` has a hall camera placement guide (a calculation only) that would need more
  cameras or 4K cameras so that each face is at least 48 px wide. (5) Hall setup check (2026-11-10, separate commit):
  `exam-hall.html` now asks the camera for its highest size (3,840 × 2,160, then 1,920 × 1,080, then 1,280 × 720) and,
  before monitoring only, shows a box and a width in px per detected face plus counts ("N people seen, M faces
  measured"). What changes: the frames held in memory on the device are larger. What does not change: frames are
  processed on the device and never stored or sent; the check stores nothing and sends no event; no identity and no
  expression output; an evidence clip (opt-in) is recorded from a copy at most 1,280 px wide, so kept clips are
  no more detailed than before; on a browser that cannot make such a copy no clip is recorded at all and the page
  says so (the camera's full-size picture is never recorded). The page now also stores, next to the saved seat areas
  on the device, one number per room and camera: the picture's width / height (`lq-exam-seats-ar`), used only to warn
  that seat areas may have shifted; it is not personal data and is never sent. Question for counsel: do higher-resolution views of every candidate's face, still
  processed on the device with no image stored or sent, change the DPIA or the notice for the hall mode?
- **Notice and consent**: printable notice + consent template on `exam.html#notice`; declining never opens the camera
  and must not cost the right to sit the exam; access and complaint route through the institution's DPO.
- **Questions**: lawful basis for public institutions (public task s.24(4)) vs. private ones (consent / contract);
  candidates who are minors; retention (template says "no more than 90 days or as the institution's rules say"); EU AI
  Act Annex III 3(d) high-risk obligations if sold into the EU (human oversight, logging, accuracy evaluation).

### B2. Employee time attendance — `attendance.html?mode=employee` (detail: `docs/ATTENDANCE-READINESS.md`)

- Shifts, lateness, OT, breaks, leave, monthly summary and payroll CSV; PIN (salted hash) and QR badge punches as
  alternatives to the face with no employment detriment; append-only manager corrections with a hash chain.
- Time records are kept at least 2 years (Labour Protection Act s.114) **separately** from face retention; face data can be
  withdrawn and erased while time records stay.
- **Questions**: wording of the employee notice; that biometric consent in employment is free when the PIN/QR alternative
  exists; works-rules wording for grace minutes and OT rounding; the face-model licence (research-only training data).

### B3. LENSIQ Gate — `gate.html`, `parking.html`, `village.html`, `gate-notice.html` (detail: `docs/GATE.md` §5)

- Thai plates read on the device (PaddleOCR, Apache-2.0); a guard confirms every read; auto-open is off by default.
- **Plates linked to a person are personal data.** The operator acknowledges the notice before the camera starts; sign +
  privacy-notice template on `gate-notice.html`; plate crops off by default (7–30 days when on), logs 90 days by default,
  receipts 5 years; deny-list entries need a recorded reason. No face recognition, no behaviour inference.
- **Questions**: legitimate interest s.24(5) vs. contract s.24(3) for car parks and juristic persons; visitor passes
  (visitor names / phone numbers typed by guards); the 2026 PDPC draft guideline on CCTV and housing estates once final.

### B4. Zone quick wins — `queue.html`, `tables.html`, `afterhours.html`, `bays.html`; catalogue `solutions.html`

- Anonymous boxes only, numbers stored (`lqq-*`, `lqt-*`, `lqa-*`, `lqb-*`, `lqz-cam-*`); every alert is "for a person to
  check" with a real/false tally. After-hours alerts may concern staff → staff notice (form H). Bays reads no plates.
- The catalogue lists what is available, in pilot or coming soon, with a privacy note per card and a "we will not build"
  list (emotion/attention scoring, public biometric ID, drowning, forklift).

---

## C. Round 14

The per-feature notes below were written by the builders from the code and are reproduced as written (headings shifted
one level). The integration facts that apply to all of them: each page is listed in the menu, in the analytics page list
(page views only, opt-in), in `privacy.html` §4 / §6 / §7 / §9 (`#p4-r14`, `#p6-med`, `#p7-r14`, `#p9-r14`) and, where
relevant, in `terms.html` (`#t3-r14`, `#t5-r14`, `#t11-med`) and `camera-notice.html` (`#n-new`).

### C1. Crowd counting & density (`crowd.html`, round 14 / S1-A)

*Source: [`docs/pdpa-notes/S1-A-crowd.md`](pdpa-notes/S1-A-crowd.md).*

For the owner's counsel (pre-sale review). Compiled from the source code (2026-11-08). *Not legal advice.*
The integrator may append this section to `docs/PDPA-NOTES-FOR-COUNSEL.md` and add a row to `docs/pdpa/data-map.md`.

#### What the page does

Counts people in the camera view and in zones the operator draws, for events, booths and shopfronts:
people in view, density heatmap and time series, peak hours, entry/exit line counter, time spent per zone,
visitors per hour (approximate), conversion against numbers the operator types in (purchases / sign-ups), and an
optional shopfront funnel (walked past → stopped → entered). It also exports a CSV, a printable daily summary, and an
optional numbers-only JSON pack in the existing `lensiq-agg` format for `store.html`'s multi-device hub (a file download, not a network call).

#### Data flow

| Step | Detail |
|---|---|
| Source | One camera (`getUserMedia`), or the demo mode with synthetic boxes and no camera. |
| Processing (on device) | YOLOX-Nano / COCO-SSD person boxes (`lensiq-detect.js`), anonymous per-session track ids (`lensiq-track.js`), zone maths (`lensiq-zones.js`), line crossing / grid / aggregates (`lensiq-crowd.js`). Frames are analysed in memory and dropped. No face detection, recognition, descriptor, re-identification, age, gender or emotion inference. |
| Stored on device (`localStorage`, prefix `lqcr-`) | Zone shapes and roles, max-people and area per zone, counting line, settings (incl. an optional spot/event name), notice acknowledgement time, the alert list (time, zone, text, staff check), and per-day numbers: peak, in/out, 24-hour series (average, peak, in, out, approximate visitors), per-minute average/max, a 24×14 grid of person-seconds, per-zone visits/dwell/peak, operator-entered outcome numbers, funnel counts. **No images, no boxes, no track ids are persisted.** |
| Leaves the device? | **No.** No network request is made by the page code (unit test asserts no fetch / XHR / beacon / WebSocket / image encoding). CSV, printed summary and JSON pack are created only when the operator presses the button, and contain numbers and zone/spot names only. |
| Retention | Storage cap (functional, not a policy choice): on page load and at day rollover, past day records lose their per-minute series (only today's chart uses it) and only the newest 60 day records are kept (`LQCrowd.DAY_KEEP`); older ones are deleted. Otherwise until the operator presses "Delete all statistics" (per-day records + alert list) or clears the browser. Zone shapes and settings stay until removed. Counsel may want a shorter default (change `DAY_KEEP`). If browser storage is full the page says so instead of silently failing. |
| Demo mode | Simulated numbers are kept in memory only: they never enter the real day record, the alert list (a separate `lqcr-demo-log`, deleted when the demo stops) or the counting line, the CSV is marked "simulated data", and the JSON pack is not exported while the demo runs. |

#### Why we think the risk is low (for counsel to confirm)

- The page processes images of people (personal data under PDPA s.6 as far as a person could be identified in the live
  frame) but only in volatile memory, to produce aggregate counts that do not identify anyone.
- No biometric data (PDPA s.26) is created: no face template, no re-identification vector.
- Track ids are random per session and reset on reload; "visitors per hour" is explicitly labelled approximate.
- A notice gate requires the operator to confirm a camera notice is posted before the camera can start (`camera-notice.html`, sign A),
  and the page shows a printable notice text. Alerts ("zone at its maximum") are worded as a prompt for staff to look; a person decides.

#### Open questions for counsel

1. Is the posted notice + legitimate interest (crowd safety / staffing) a sufficient lawful basis for anonymous counting at events and shopfronts, or should events also mention it in ticket terms?
2. Should the conversion feature carry wording that the typed-in sales figures must be totals only (never per-customer)? The UI already says it does not know who bought.
3. Default retention for the per-day numeric records (currently the newest 60 days, past days without the per-minute series).
4. Whether the optional spot/event name in exports needs any guidance (it is free text typed by the operator).

#### Deferred

- A user-facing retention setting for `lqcr-day-*` (the 60-day cap is a storage safeguard; the policy default needs a product / counsel decision).
- Multi-camera on one device (use one device per spot and the `lensiq-agg` pack instead).

### C2. S1-B LENSIQ Exam evidence clip (for counsel, not legal advice)

*Source: [`docs/pdpa-notes/S1-B-exam-clip.md`](pdpa-notes/S1-B-exam-clip.md).*

Feature: optional 10-second video clip around an exam flag, kept on the camera device (candidate's lab computer in
Mode B, the room camera laptop/phone in Mode A). Design reference: docs/EXAM.md "Evidence clip".

#### What is processed

| Item | Detail |
|---|---|
| Data | Video frames (no audio) of the candidate (Mode B) or of a row of seats (Mode A, may show several candidates and invigilators). Clip metadata: time, room code, seat number, signal type (e.g. "phone may be in view"), how it was kept, expiry date. No name, no student ID beyond the seat number typed for the exam, no face descriptor, no identification. |
| When | Only when the institution switches clips on for that exam (default OFF). While on, the last ~10 s are held in browser memory only and overwritten continuously. A clip is written to storage only when (a) an invigilator taps "Keep clip" on a flag (named, logged), or (b) the institution enabled auto-keep. Un-kept clips are dropped from memory after 10 minutes. |
| Where | The browser of the camera device only (IndexedDB), encrypted with AES-GCM 256 (LQVault, non-extractable key in the same browser). Never uploaded; the dashboard receives only a JSON status ("pending", "kept", "deleted"). A person may explicitly "save as file" to hand a clip to the exam committee — that copy is then outside LENSIQ's control. |
| Retention | Auto-delete after 1 / 7 / 14 (default) / 30 / 90 days, chosen per exam; manual delete per clip or all; delete also destroys the key. |
| Not done | No audio, no continuous recording, no emotion / expression / lie analysis, no face recognition, no automated decision; the clip is evidence for a human review, not a verdict. |

#### Points for counsel

1. **Lawful basis.** Exam video of identifiable students is personal data (s.6). It is not biometric data under s.26 as
   long as no face template / identification is derived (none is). Likely basis: legitimate interest / public task of
   the institution for exam integrity (s.24(5)/(4)) with the in-page notice; the lab page also asks for consent and the
   consent text names the clip. Please confirm whether consent should be the basis (then a real alternative for those
   who decline is needed — the lab page already offers "decline / ask for an alternative" without opening the camera)
   or a notice suffices. Minors: institutions with under-20 candidates may need guardian consent (s.20).
2. **Notice text** (TH / EN / ZH in i18n/*-exam.js, keys `exam.lab.n2c`, `exam.lab.n5c`, `exam.lab.n5a`,
   `exam.lab.consentClip`, `exam.hall.clipWarn`): please review wording, the retention statement and the access /
   complaint route (existing line n4 points to the DPO). The printable room notice on exam.html does not mention clips
   yet (integrator item) — Mode A rooms need it.
3. **Third parties in hall clips.** A Mode A clip can show neighbouring candidates and staff. Blurring other seats is
   deferred. Data minimisation argument today: 10 s only, kept only on a named human action, short retention.
4. **Shared lab computers.** In Mode B the clip sits encrypted on the lab computer the candidate used. The kept-clip
   list (play / save as file / delete) is behind an invigilator PIN set on the device before clips can record;
   candidates (including the next candidate on that computer) see only the number of clips. The PIN is a UI gate, not
   encryption: someone with devtools or who clears the browser's site data could still remove local data. Counsel may
   still want a policy line (kiosk profile, collect-and-delete procedure, who holds the PIN).
4a. **Retention enforcement.** Expired clips are deleted when any exam page is opened on the device, every minute
   while a camera page is open, and can never be played after their date. If the device is never used again for an
   exam, the encrypted record and its key stay until the browser data is cleared — a device-handover / decommission
   step ("delete all clips") belongs in the institution's procedure.
5. **Data subject rights.** Access: the candidate's own event log marks "clip stored on this device"; a copy can be
   produced with "save as file". Erasure: delete on the device (key destroyed). Record of processing / DPIA:
   docs/pdpa/ROPA.md and DPIA.md need an "exam evidence clip" row (integrator / owner).
6. **Security (s.37(1)).** AES-GCM with a non-extractable WebCrypto key; no plaintext fallback (recording is not even
   started when the browser cannot encrypt); per-clip key deleted on delete; max 60 clips per device.
7. **EU AI Act (if sold in the EU).** Exam proctoring is high-risk (Annex III 3(d)); the clip supports human
   oversight and logging. No emotion inference (Art 5(1)(f)) — enforced by tests/unit/exam-clip.test.js.

### C3. S1-C Case review tool (`case-review.html`)

*Source: [`docs/pdpa-notes/S1-C-case-review.md`](pdpa-notes/S1-C-case-review.md).*

For the owner's counsel (pre-sale review). Draft by the builder; not legal advice.

#### What the feature does
A reviewer opens video clips from local files, adds timestamp tags and notes, changes the case status
(open / in review / closed) and exports an audit log (CSV / JSON) or a printable case summary. Every action is
written to an append-only audit log with the reviewer's name, the time (UTC) and a SHA-256 hash chained to the
previous entry, so editing or removing an entry on the device can be detected ("check integrity").

**Not lie / deception detection.** The page does no automated analysis of the video at all: no face detection or
recognition, no emotion inference, no voice / stress / credibility analysis, no AI model is loaded. A banner says
"this tool does not judge whether anyone is telling the truth or lying"; the tag types are limited to observable
facts (event seen, speech / key statement, document / object shown, person enters / leaves frame, picture / sound
unclear, needs a second reviewer, other). Unit tests assert that no camera, AI or network API is used and that no
emotion / deception vocabulary appears in tag types, actions or statuses.

#### Personal data involved
| Data | Where | Default | Retention |
|---|---|---|---|
| Video clips (may show identifiable people, possibly employees / customers) | read from a local file into memory (object URL) | **not stored**; gone when the page closes | n/a |
| Stored copy of a clip | IndexedDB `lensiq-case`, AES-GCM 256, non-extractable key in the same browser | **off**; only when the reviewer taps "store encrypted on this device" per clip (logged); only a file whose fingerprint matches the original can be stored | auto-deleted after 7 / 30 (default) / 90 / 180 / 365 days, **checked when case-review.html is opened** (so the copy is removed on the first visit after expiry, not at the exact moment); logged as `clip.purge` in the case log, or in the device ledger when the case log cannot take the entry; "delete stored copy" any time |
| Clip metadata: file name, size, duration, SHA-256 fingerprint | localStorage `lqcase-cases` | yes | until the case is deleted |
| Case title, reference no., tags, notes, status, reviewer names, audit log | localStorage `lqcase-cases` (plain text, not encrypted) | yes | until the case is deleted or "delete all" |
| Device ledger: case deletions (case id, who, when, entry count, last hash; no title / notes), retention-setting changes (who, from, to), purges that could not be written to a case log (case id, clip id) | localStorage `lqcase-ledger` | on those events | until "delete all" |
| Reviewer name (self-declared, no authentication) | localStorage `lqcase-reviewer` | yes | until "delete all" |

Nothing leaves the device: no upload, no server call, no analytics events are sent by this page's own scripts
(the shared nav / analytics opt-in of the site applies as on every page). Exports are files the reviewer saves
deliberately; they contain no video.

#### Points for counsel
1. **Purpose / lawful basis** — typically HR investigations, incident review, security. The controller is the
   customer organisation; LENSIQ provides software running on the customer's device (processor-like role, but no
   data reaches LENSIQ). Basis is likely legitimate interest (s.24(5)) or legal obligation; employees / visitors
   should be informed by the organisation's CCTV / investigation notice (page shows a reminder).
2. **Sensitive data (s.26)** — notes are free text and could contain health, criminal or other sensitive data. The
   UI warns "do not enter more sensitive data than needed". Consider whether the contract / guide should require it.
3. **Notes are not encrypted at rest** (only stored clips are). Mitigation today: device-local, screen-lock advice,
   delete case / delete all. Deferred option: encrypt case logs with the same IndexedDB key (see below).
4. **Reviewer identity is self-declared** — the audit log proves the record was not altered after the fact on that
   device, not who the person really was. Should be stated in customer docs; the page says so.
5. **Hash chain limits** — the chain is an unkeyed SHA-256 chain. It detects edits made *outside* the page (a
   hand-edited localStorage value, a doctored JSON export) but it is **tamper-evident, not tamper-proof**:
   - anyone with access to the device / browser dev tools can rewrite an entry and recompute every hash after it
     (the hashing code is public and in the page); the rebuilt chain then checks as consistent;
   - truncating the newest entries is not detectable from the log alone;
   - someone with device access can delete the whole case (the deletion ledger records it, but the ledger is on the
     same device and has the same limits).
   The real anchor is the **last hash on a printed summary or an export kept elsewhere** (with someone other than the
   reviewer). The UI therefore says "hash chain consistent / no edits made outside this page were found — compare the
   last hash with a printed or exported copy", not "cannot be edited". Customer docs for HR / disciplinary use must
   say the same. A device-bound HMAC key was considered and not used: it would not stop someone using the page itself,
   and it would stop exports from verifying on another reviewer's device.
6. **Data-subject rights** — access: export JSON / CSV / printed summary; erasure: delete case (clips + log) with a
   minimal ledger entry kept (justify as accountability record, or allow "delete all"); objection: organisational.
7. **Retention** — stored clips auto-delete (default 30 days), on the next visit to the page after expiry (a static
   site has no background job). Changing the period needs a reviewer name and is written to the device ledger; a
   shorter period that would delete stored clips immediately must be chosen twice. Case logs have no automatic
   retention; consider a default retention period for closed cases in a later round.
9. **File identity** — a clip's SHA-256 fingerprint is computed in memory (limit 1 GB on desktop, 256 MB on phones /
   low-memory devices). Re-opening a file records `match: true` (same file), `false` (different file) or `null` (could
   not be verified, e.g. too large). Tags and notes made while a non-matching or unverified file is open record that
   file's fingerprint (`loaded`) and show a warning in the page, CSV detail and printed summary.
10. **Separate clip vault (deviation from the round spec, needs sign-off)** — the spec says "IndexedDB + LQVault". The
   case clips use the same scheme (AES-GCM 256, non-extractable WebCrypto key in IndexedDB) but their own key store
   (`lensiq-case`), so that "delete all face data" on face pages does not lock case clips and vice versa. Consequence
   for privacy text: **deleting face data does not delete case clips**; they are deleted with "delete stored copy",
   "delete this case", "delete all case-review data" or retention. privacy.html must say this.
8. **Exports** leave the tool's control once saved; customer policy should cover where exported files are kept.

#### Deferred (and why)
- Encrypting case logs / notes at rest: needs a migration path and a fallback for non-secure contexts; kept out of
  this round to avoid blocking use on http:// installs. The clip vault already uses a separate key store from
  LQVault so "delete all face data" elsewhere does not lock case clips (and vice versa).
- Multi-device / shared review: handled by JSON export -> import (chain re-verified on import); no server sync.
- Automatic retention for closed cases (see point 7).

### C4. Medicine checker (`medicine.html`, round 14 / S1-D)

*Source: [`docs/pdpa-notes/S1-D-medicine.md`](pdpa-notes/S1-D-medicine.md).*

For the owner's counsel (pre-sale review). Compiled from the source code (2026-11-08). *Not legal advice.*
The integrator may append this section to `docs/PDPA-NOTES-FOR-COUNSEL.md` and add a row to `docs/pdpa/data-map.md`.

#### What the page does

A drug-information reference / label reader. The user types, scans (barcode) or OCRs (crop box, on device) a Thai drug
registration number, a Thai food / supplement number, a barcode, a US NDC code or a drug name, and sees verbatim label
text with its source; or enters what a loose pill looks like (imprint, colour, shape, size, score) and sees **candidate**
US products from the public-domain NLM Pillbox data (at least 3 or none; never one answer). No diagnosis, no dose
calculation, no recommendation, no image-based pill identification.

#### Why this is sensitive

What medicine a person looks up, and a photo of a pill bottle or prescription label, can reveal **health data**
(PDPA s.26 sensitive data) — of the user or of a family member / patient. The design therefore keeps images on the
device and makes every outward step an explicit opt-in.

#### Data flow

| Step | Detail |
|---|---|
| Camera / photo | `getUserMedia` (rear camera) or a file the user picks. Frames and the photo are drawn to an in-memory canvas only; the crop is passed to the on-device OCR model (PP-OCRv5 Thai, ONNX Runtime Web WASM) or to the browser's `BarcodeDetector`. Never encoded, stored or uploaded (unit test asserts no `toDataURL` / `toBlob` / `FormData` / `readAsDataURL` in the page). "Close camera / clear photo" stops the stream and wipes the canvas; leaving the tab or page does the same. The on-screen hint asks users not to capture faces or patient names. |
| OCR result | Placed in the text box for the user to read and correct; nothing is looked up automatically. |
| Offline (default) | Code parsing (registration / food / barcode / NDC) and the loose-pill candidate search run on the device. The Pillbox file is fetched from this site (`vendor/pillbox/`) — a static file, no query is sent. |
| Online lookups (opt-in, default OFF, toggle at the top of the page) | **Text only.** openFDA `drug/label` and RxNav `approximateTerm` (US government services) receive the drug name / NDC / set id; Thai FDA receives the registration number or name **through the LENSIQ Worker** (`backend/src/med.js`, `/api/med/*`). Requests are GET, `credentials: "omit"`, `referrerPolicy: "no-referrer"`. When the page CSP does not list the US hosts (current default), openFDA / RxNav also go through the Worker. |
| Worker (`/api/med/*`, not deployed by default) | Forwards only the cleaned query text; sends no client headers, cookies or address upstream. Keeps no IP: the shared rate limit uses the existing day-salted HMAC caller pseudonym (`store.js`, deleted by the daily cron). Upstream answers are cached at the edge for 24 h keyed by a SHA-256 hash of route + normalised query (no user identifier; the query text is not in the cache key, though the cached upstream answer naturally describes the drug). Logs carry route, row count, cache hit and timing only — never the query or IP (unit-tested). Can be switched off with `MED_ENABLED=false`. |
| Stored on the device | `lq-med-cfg` (pharmacist-mode and history toggles). The online-lookup consent is kept in `sessionStorage` only (`lq-med-online`), so it resets when the tab/browser session ends and must be given again. **Only if the user switches on "Keep a lookup history"**: `lq-med-history` (up to 200 entries: time, kind, query text, names found) and `lq-med-codes` (barcode → registration number the user chose to remember). Delete button + CSV export in the History tab; switching history off offers to delete it. |
| Third parties | api.fda.gov (U.S. FDA), rxnav.nlm.nih.gov (U.S. NLM), porta.fda.moph.go.th (Thai FDA). The US services are outside Thailand: a cross-border transfer of the query text (PDPA s.28). It carries no identifier of the user, but a query can still be health-related. |

#### Why we think the risk is manageable (for counsel to confirm)

- Default is fully on-device; nothing leaves without a visible, unticked-by-default opt-in that states "text only, never images".
- No account, no identifier is attached to a lookup; the Worker keeps no IP and logs no query text.
- Emergency / self-harm wording is never written to the history, even with history on.
- History is opt-in, local only, deletable, and the setting text warns that a medicine history is health data and not to enable it on a shared device.
- Images of people are never needed; the page asks users not to capture faces or patient names.

#### Open questions for counsel

1. Is the opt-in toggle (with its text) sufficient explicit consent under s.26 for sending a drug name to the Worker and to US services, given no identifier travels with it? The toggle now resets every session (sessionStorage) pending this answer.
2. Cross-border transfer (s.28) of the query text to openFDA / RxNav: is the "no identifier" design enough, or should the UI state the destination country more prominently?
3. Pharmacy / clinic use (pharmacist mode with history on): the pharmacy becomes a controller of patient-related lookups — does it need its own notice / ROPA entry template?
4. Edge cache of upstream answers (24 h, key now SHA-256 of the query): acceptable for 24 h, or should it be shorter? To be mentioned in privacy.html (integrator).
5. Regulatory (not PDPA, flagged for the same review): Drug Act B.E. 2510 s.88 (advertising) and the Medical Device Act (SaMD) positioning as a "drug-information reference / label reader" — see `docs/MEDICINE.md` §Regulatory.

#### Deferred

- Text-detection model (crop box is manual), zxing fallback for browsers without `BarcodeDetector` (iOS Safari): see `docs/MEDICINE.md`.
- Default retention for the opt-in history (currently 200 entries, kept until deleted).

### C5. S2-E1 MCQ answer-sheet grader (`omr.html`)

*Source: [`docs/pdpa-notes/S2-E1-omr.md`](pdpa-notes/S2-E1-omr.md).*

For the owner's counsel (pre-sale review). Draft by the builder; not legal advice.

#### What the feature does
A teacher creates an exam (20 / 40 / 60 / 100 questions, 4 or 5 choices, optional student-number bubbles), prints
an A4 answer sheet, enters the answer key, and scans filled sheets with a phone camera (or chooses photos from the
device). The page finds the four black corner squares, straightens the picture (perspective correction) and measures
how dark each bubble is. It shows a score, flags questions with several or faint marks, lets the teacher correct any
bubble, and gives item analysis (difficulty, discrimination, KR-20) and CSV exports.

**No AI and no faces.** Reading is plain arithmetic on pixel brightness in `lensiq-omr.js`; no model is loaded, no
face detection or recognition, no emotion / behaviour / attention analysis. A unit test asserts that the page code
uses no AI / face / network APIs and that no image is written to storage. The camera is pointed at paper; if a person
appears in the frame nothing about them is processed or kept.

#### Personal data involved
| Data | Where | Default | Retention |
|---|---|---|---|
| Camera frames / chosen photos of answer sheets | memory only, read and dropped | never stored, never uploaded | n/a |
| Straightened gray picture of each scanned sheet (for the review screen) | memory only (JS Map) | not stored | gone when the page is closed / reloaded |
| Exam title, answer key | localStorage `lqomr-v1` | yes | until "delete exam" / "delete all" |
| Per sheet: answers read, flags, student number (as bubbled; teacher can edit), optional name typed by the teacher, scan time, which answers were corrected by hand, score | localStorage `lqomr-v1` (plain text) | yes | until the teacher deletes the sheet, the exam, or all data |
| CSV exports (scores, item analysis) | files the teacher saves deliberately | on tap | outside LENSIQ's control |

Nothing leaves the device: no upload, no server call, no analytics events from this page's own scripts (the site's
shared nav / analytics opt-in applies as on every page).

#### Points for counsel
1. **Controller / purpose** — the school (or teacher) is the controller; purpose is assessment. LENSIQ provides
   software running on the teacher's device and receives no data. Basis is likely the school's public task /
   contract (s.24(3)/(4)) or legitimate interest (s.24(5)); counsel to confirm for private tutoring schools.
2. **Minors (s.20)** — most data subjects are minors. Design minimises data: student number by default, the name
   field is optional and typed by the teacher, no images kept, no faces processed. The page tells teachers to delete
   data once scores are entered into the school system. Consider whether consent of parents is ever needed (likely
   not for routine assessment by the school, but counsel to confirm).
3. **Accuracy / human decision** — scores are computed automatically from marks; the teacher reviews flagged sheets
   (several marks, faint marks, unreadable or duplicate student number, unknown sheet format) and confirms. Item
   analysis hints ("check the key") are suggestions only; the key is never changed automatically. Is a disclaimer in
   the terms needed that final grades are the teacher's responsibility?
4. **Storage not encrypted** — scores and student numbers in localStorage are plain text on the teacher's device.
   Mitigation today: device-local, delete buttons, screen-lock advice. Deferred option: encrypt with the LQVault key
   used elsewhere.
5. **Shared devices** — a school tablet shared between teachers would expose other teachers' exams. Deferred option:
   per-teacher PIN / profiles.
6. **Exports** — CSV files contain student numbers, names (if typed) and scores; once saved they are the school's
   responsibility (formula-injection safe, UTF-8 BOM).

#### Deferred (not built in this round)
- Encrypted-at-rest storage of scores; per-teacher profiles.
- Multiple exam versions (form A / B) on one key; negative marking.
- Reading a handwritten name (OCR) — deliberately not done (more personal data, needs a model).

### C6. Auspicious-date planner (`planner.html`, round 14 / S2-E2)

*Source: [`docs/pdpa-notes/S2-E2-planner.md`](pdpa-notes/S2-E2-planner.md).*

For the owner's counsel (pre-sale review). Compiled from the source code (2026-11-08). *Not legal advice.*
The integrator may append this section to `docs/PDPA-NOTES-FOR-COUNSEL.md` and add a row to `docs/pdpa/data-map.md`.

#### What the page does

Lists good candidate days for moving into a new home, opening a shop or starting new work over 1–3 months. Each day
shows its basis: weekday and day colour, approximate Thai lunar day/month (waxing moon, even lunar month for moving
house), the owners' birth weekday (Thai taksa position of that weekday) and, optionally, their zodiac year against the
day's Chinese-calendar animal. The user can tick days and save them as an `.ics` calendar file, or print the list.
Good days only: no day is labelled bad and no warning is shown; no lucky numbers; no paid remedies; no camera.

#### Data flow

| Step | Detail |
|---|---|
| Input | Event type, month range; per owner (max 2, optional): birth weekday, zodiac year; optional birth date used only to work out the weekday; optional planned time for the calendar file. |
| Processing (on device) | `lensiq-planner.js` on top of `horoscope.js` (astronomical new/full moon, Thai lunar month, taksa, Chinese day pillar). Pure JavaScript in the page. |
| Stored on device | **Nothing.** No `localStorage` / `sessionStorage` / IndexedDB / cookies (unit test scans the code; e2e checks storage after a run). Inputs vanish when the page is closed. |
| Leaves the device? | **No.** No network request is made by the page code (unit test; e2e asserts only same-origin page files are fetched). The `.ics` file is generated in the browser and handed to the user as a download; it contains the chosen dates, the reasons text (which mentions the owner's birth *weekday* and zodiac animal, not the birth date) and a disclaimer. |
| Analytics | The page has no analytics call of its own. If the integrator adds it to `ANALYTICS_PAGES`, only the existing page-view counter applies (no form values). |

#### Assessment (for counsel to confirm)

- A birth date is personal data (PDPA s.6) but is not sensitive data (s.26). Here it is processed transiently in the
  user's own browser for the user's own purpose and never collected by LENSIQ, so LENSIQ is arguably not a data
  controller for it. A second owner's birth weekday may be entered by the user on that person's behalf; the same
  transient, on-device handling applies.
- Consumer protection / fortune wording: the page states "for cultural planning, not a guarantee; traditions differ —
  ask a monk or astrologer you trust", and that lunar days are approximate (±1 day vs the official Thai calendar).
  Fortune hard bans (no death / illness / accident / disaster / infidelity, no lottery numbers, no paid remedies) are
  enforced by a unit test that runs every reason string (TH/EN/ZH) through `FortuneAI.safety.isSafe`.
- Retention: none. Exported `.ics` files are under the user's control.

### C7. Lucky-colour outfit mirror (`luckycolor.html`, round 14 / S2-E3)

*Source: [`docs/pdpa-notes/S2-E3-luckycolor.md`](pdpa-notes/S2-E3-luckycolor.md).*

For the owner's counsel (pre-sale review). Compiled from the source code (2026-11-08). *Not legal advice.*
The integrator may append this section to `docs/PDPA-NOTES-FOR-COUNSEL.md` and add a row to `docs/pdpa/data-map.md`.

#### What the page does

A "mirror" for the Thai custom of wearing the lucky colour of the day (สีมงคลประจำวัน, Taksa of the day). The visitor
picks a goal (work, money, love, support from mentors) and a day (today by default). With the camera on, the page
separates the clothing below the face, finds the outfit's main colours (for example "red 82 %, white 18 %") and says, in
positive terms only, how that colour relates to the day's colours for the chosen goal. It also shows the day's colours and
a week table without the camera. It is for entertainment, based on traditional belief, and says so.

#### Data flow

| Step | Detail |
|---|---|
| Source | The device's own camera (`getUserMedia`, front camera), started only when the visitor presses "Turn on camera". |
| Processing (on device) | Each ~0.5 s a frame is drawn to an in-memory 320 px canvas. MediaPipe Selfie Multiclass (Apache-2.0, already vendored: `vendor/models/selfie-multiclass-256-f16.onnx`, run by onnxruntime-web) labels hair / skin / face skin / clothes; the clothes pixels **below the face-skin box** are kept and their colours counted into 13 colour names (`lensiq-luckycolor.js`). Fallbacks: the vendored MediaPipe selfie segmenter (person mask minus the head band) or a fixed box on screen. The face box is a bounding rectangle used only to cut the head off the clothing mask: no face detection model, landmarks, recognition, descriptor, age, gender, emotion, body-shape or attractiveness inference. |
| Stored on device (`localStorage`) | `lqlc-prefs` = `{v, goal, day}` (for example `{"v":1,"goal":"money","day":"auto"}`). Nothing else: no image, no colour history, no result log. A "Clear remembered settings" button removes it. |
| Leaves the device? | **No.** The page code makes no network request (unit test asserts no fetch / XHR / beacon / WebSocket / image encoding / MediaRecorder / IndexedDB; the e2e test asserts no `/api/` call). Model and runtime files are static files of the site itself. |
| Retention | Frames: only in memory while the camera runs, overwritten every analysis, dropped when the camera stops or the page closes. Preferences: until cleared. |

#### Why we think the risk is low (for counsel to confirm)

- The live frame shows the visitor (personal data under PDPA s.6), but it is the visitor's own device, started by the
  visitor, processed in volatile memory only, with no recording and no transfer.
- No biometric data (PDPA s.26) is created or kept: the face-skin box is a rectangle in a mask, not a template, and is not stored.
- Results are colour names and percentages; wording is positive only (no "avoid", no misfortune, the กาลกิณี bhumi is never named),
  consistent with the fortune pages' principles (no fear selling, nothing sold to "fix" luck).

#### Kiosk / event use (if a business runs it on a shared screen)

The same page could run on a booth tablet. Then the business is the controller for the live view: a camera notice
(`camera-notice.html`) should be posted near the screen. The page itself still records and sends nothing. A notice gate
like the zone pages' was not added because the default use is a person's own phone; counsel may want one for kiosk mode.

#### Open questions for counsel

1. Is a notice gate needed when the page is run as a kiosk at an event (see above), or is a posted sign enough?
2. Any consumer-protection wording needed for a belief-based entertainment feature beyond the disclaimer shown at the top?

#### Deferred

- Analysing a photo from the gallery (file input) instead of the live camera — not built, to keep the "no image" story simple.
- A shareable result card (would create an image of the person; deliberately not built).


### C8. Device adapters — design only (`docs/DEVICE-ADAPTERS.md`, round 14 / S2-D)

No code ships. The design describes one interface for future external devices (heart-rate strap over Web Bluetooth,
serial / USB sensors, webhooks) with per-device consent, on-device processing and storage, and a **hard prohibition**:
physiological signals (heart rate, RR intervals, skin conductance, breathing, temperature) will never be used for lie,
deception, truthfulness, stress-as-guilt, emotion or mood inference in any product, mode or export (exam, case review,
HR, interviews, fortune). Counsel: heart-rate and similar readings are **health data** (sensitive, s.26) the moment they
are linked to a person; review the consent design before any adapter is built.

---

## E. Round 16

### E1. Customer mode by default and the "Research demo" toggle (`lensiq-config.js`, `lensiq-research.js`)

- Every host, including the public GitHub Pages site, now runs in **customer mode**: the age/gender (UTKFace-trained) and
  face-expression models are never loaded, so signage records no age/gender, smile or valence; booth and photobooth run
  without expression; neuro opens and explains but does not open the camera. Less processing than before: no new data.
- A per-device toggle, **off by default**, brings the two research-licence models back on that device only. It stores the
  word on/off in `localStorage` (`lq-research-demo`; listed in `privacy.html` §9, TH/EN/ZH). An installer locks it off
  with `LENSIQ_RESEARCH_DEMO = false`; the go-live checklist reports the profile as done only with that lock.
- Face detection, landmarks and recognition are unchanged and still depend on the F5/F6 licence opinion.
- **For counsel:** confirm that a demo device with the toggle on (staff demonstrations only) needs no extra notice beyond
  the existing camera notice, and that the licence label wording ("research-licence models, not for commercial use") is
  adequate. Not legal advice.

### E2. Gate plate check and the owner photo set (`docs/GATE.md` §3c)

- The plate check only reduces automatic reads of non-plate text (signs, boards); it adds no data. A guard still confirms
  every read.
- The owner's ~100 phone photos for testing stay **outside the repository** (default `~/LENSIQ-field/plates/`;
  `field-data/` is git-ignored); the tool refuses a filled-in label sheet inside the repo. Photos of public streets may
  show people and other vehicles' plates: **for counsel**, confirm the owner may photograph plates in public for internal
  testing, and how long the photos and sheet may be kept (we propose: delete after the pilot report).
- Public benchmark photos (Wikimedia Commons, CC BY / BY-SA / PD) are used for measurement only, never shipped
  (`docs/CREDITS-MEDIA.md` §2b).

### E3. Organisation accounts — design only (`docs/ORG-ACCOUNTS-DESIGN.md` §9–10)

- **The main change if built:** once Exam, Gate or Attendance data syncs to the Cloudflare backend, LENSIQ stops being a
  software supplier with no access and becomes a **processor (s.40)** for each customer: a data processing agreement is
  needed before sync is switched on. Every synced record is a **cross-border transfer** (s.28–29): D1 offers only an
  `apac` location hint, no Thai jurisdiction.
- Default design: face descriptors, exam clips, plate crops, frames, PIN hashes, QR tokens, the barrier relay token and
  visitor names stay on the device; only the org owner can switch sync on. DPIA delta R38–R47 (10 risks, all medium
  before measures, low after — depending on counsel's answers). The 16 questions for counsel are in §10 of the design.
- Nothing is built; the owner approves the design and counsel reviews §9–10 first.

## F. Round 17

### F1. Product Check + AI Gateway (`medicine.html` new tab; design: `docs/PRODUCT-CHECK-DESIGN.md`)

**Status.** The owner approved the design on 2026-11-09 and it is being built (P0–P9) **for testing; LENSIQ is not
charging yet.** Counsel reviews this section, and the running list in `docs/CTO-BRIEF.md` §8, **before charging starts.**
Not legal advice.

#### What the feature does

- The user points the camera at a medicine, supplement, cosmetic or food pack (any country). On the device: image quality
  check, product crop, barcode / QR / GS1 reading, OCR, registration-number parsing and a rule-based over-claim check.
- The card lists **risk signals and how to verify them**: never "genuine" or "fake", never dosing advice, always
  "Not a definitive identification. Confirm with a pharmacist" with the 1669 / 1367 lines.
- Optional official lookups go through the LENSIQ Worker as **text only** (registration number or name): Thai FDA web
  service, openFDA, Health Canada, Singapore HSA, EU Safety Gate, RASFF and others (design §4).
- Optional cloud AI (structured fields, claim classifier, translation) goes through the **AI Gateway** (design §10).

#### What changed on approval (owner decisions, design §15)

- **PC-D1:** image mode (a product crop) is approved as an explicit exception to the "only derived facts are sent" rule,
  for Product Check only.
- **PC-D2:** **every AI provider is enabled in every build**: Anthropic (US / global routing), Google Gemini (paid tier
  only; no residency), OpenAI (processing outside Thailand), Alibaba Model Studio (Singapore), **DeepSeek (China; its
  privacy policy says data is stored in the PRC and may be used for training)**, z.ai (Singapore), Kimi (region not
  verified) and OpenRouter (a second processor that routes to another provider). The admin can switch any provider off.
- **PC-D9:** image mode is allowed after **one consent per user**, with an unticked "remember my choice" option that the
  user can withdraw at any time; text only stays a choice and is the fallback; product crop only; the upload is blocked
  if a face is detected (the detector fails closed); a pharmacy dispensing label (patient name, HN) is blacked out
  before upload.
- **Owner rule kept:** the consent screen always names the provider actually used and the country where the data is
  processed, because the site is public. A remembered consent does not cover a provider or country not shown; the
  screen appears again.
- **Thai FDA data:** the web service is used for testing now; a permission letter to the Thai FDA is drafted
  (`docs/legal/FDA-PERMISSION-REQUEST-TH.md`, not sent). WHO alerts: email drafted (`docs/legal/WHO-PERMISSION-REQUEST.md`).

#### Personal data involved

- **Product crop (image mode):** may show a hand, or a prescription label with a patient's name; the face gate and the
  patient-name blackout reduce this, and their miss rate is measured before any claim (design §9).
- **OCR text (text mode):** label text; a medicine query can reveal health information about the user (as for C4).
- **Remembered consent:** a local flag in the browser (or on a member account when signed in); a consent flag travels
  with each call.
- **Gateway logs:** no images, text, prompts, IPs, user ids or emails (design §10.5). Nothing is stored on the server by
  default; local history is opt-in.
- **Thai FDA responses:** some licensees are natural persons; their names and addresses are dropped before the reply.

#### Questions for counsel

From the design (§15):

1. Do the food, cosmetic and supplement advertising rules apply to packs and online listings, so that LENSIQ may label
   wording as a "risk signal under <rule>"? What wording keeps LENSIQ out of defamation risk for brands?
2. Commercial reuse of the Thai FDA SOAP data (no licence stated), and dropping natural-person licensee names. Please
   review the draft letter `docs/legal/FDA-PERMISSION-REQUEST-TH.md` before it is sent.
3. A curated, fact-only list built from Thai FDA press releases: allowed?
4. Product crop images sent to a provider abroad: mechanism under PDPA s.28–29; a hand in frame; prescription labels.
5. DeepSeek and the other Chinese providers: acceptable at all, and on what terms? (They are enabled now for testing.)
6. Embeddings from LENSIQ's own photos of packs (Thai Copyright Act s.32–33).
7. Obtaining photos of illegal products for the test set lawfully.
8. Does Product Check make LENSIQ a medical-device software provider under Thai law or the EU MDR?

Added on approval (all providers enabled, remembered consent):

9. **Providers:** for each enabled provider (Anthropic, Google paid tier, OpenAI, Alibaba, DeepSeek, z.ai, Kimi,
   OpenRouter), are its API terms acceptable for a commercial Thai service, which need a DPA or extra clauses, and is the
   Google free tier correctly excluded? Is OpenRouter, as a second processor, acceptable, and must the routed provider
   also be named?
10. **Cross-border processing:** product crops and OCR text may be processed in the **US, Singapore or China**
    depending on the provider. Which s.28–29 mechanism applies to each destination? Is explicit consent naming the
    provider and the country enough for a public consumer site, and does health-related label text need s.26 explicit
    consent?
11. **Remember-my-choice consent:** is one consent per user with "remember my choice" (unticked by default) valid under
    s.19 (freely given, specific, informed, as easy to withdraw as to give)? Is the withdraw control on every result
    card and in settings enough? Must consent be asked again after a set period?
12. **Consent texts:** please review the TH / EN / ZH texts of the AI consent screen (provider, country, what is sent,
    retention line, remember / withdraw) once drafted in P7 (`docs/pdpa/consent-texts.md`).
13. **Privacy notice:** the AI providers become recipients; confirm the wording to add to `privacy.html` / `terms.html`.

### F2. AI Gateway core as built (phase P5; `docs/AI-GATEWAY.md`)

- **What changed:** every cloud AI call (today only the fortune writing assistant) now goes through one gateway on the
  Worker. Nothing new is sent: fortune still sends the same derived facts. The browser never talks to a provider.
- **Defaults:** a new install has AI switched off globally and a budget of 0 for every new feature, so nothing runs
  until the owner sets it. Every provider is on in the allowlist by default (owner decision PC-D2, 2026-11-09), including
  the Chinese providers and OpenRouter, but only Anthropic has an adapter in this phase; the others are never called
  until P6 and can be switched off by the admin.
- **Consent screen** (`lensiq-ai.js`, not used by any page yet): before anything is sent it names the provider and model
  actually used, the processing country (e.g. "USA / Anthropic's global routing", "Singapore", "People's Republic of
  China"), the providers it may fall back to, what is sent, that LENSIQ stores nothing, and the provider's retention in
  one line. The gateway never uses a provider the user was not shown.
- **Remembered consent:** the user may tick "remember my choice"; the choice (provider ids, mode, time) is stored on the
  device only (`localStorage` "lq-ai-consent") and can be withdrawn with a visible button. A changed provider list asks
  again. **For counsel:** is a remembered consent valid consent for cross-border transfer under s.28–29 for later
  requests, or must it be asked every session / every request? Is the one-line retention text enough?
- **Every provider in the chain** (review fix): the consent screen shows the retention / training note of every provider
  that may receive the data, not only the first — e.g. DeepSeek "stored in China and may be used for training" — and,
  next to "remember my choice", how to withdraw (the "withdraw consent" button under the result or in settings), in
  TH / EN / ZH. **For counsel:** is listing each fallback provider's country and retention on one screen enough
  information for a valid consent to all of them, or must a fallback to a provider in another country (e.g. China) ask
  again at the moment it would be used?
- **Image mode** (PC-D1 / PC-D9): text only is the default and the fallback; an image may be sent only when the admin
  allows it for that feature and the user chooses it on the consent screen. **For counsel:** the questions in
  `docs/PRODUCT-CHECK-DESIGN.md` §15 (hand in frame, prescription labels, transfer mechanism) apply before P7 ships.
- **Logs:** one line per attempt with counts, model, cost and timing only — never text, images, prompts, IPs, user ids or
  e-mails. Monthly aggregates are counts only.
- **Keys:** Worker secrets only. The older AES-GCM key stored in D1 from the admin page is kept but switched off by
  default (PC-D4). Not legal advice.

### F3. Provider adapters as built (phase P6, 2026-11-10; `docs/AI-GATEWAY.md` §3, §3b)

- **What changed:** Gemini, OpenAI, Alibaba (Qwen, Singapore), DeepSeek, z.ai, Kimi and OpenRouter can now be called
  (all on in the allowlist, PC-D2). Nothing runs on a new install: AI is off and every feature budget is 0. Default
  chains for the Product Check features use only Anthropic, OpenAI, Google (paid tier) and Alibaba, whose API terms say
  API data is not used for training; DeepSeek, Kimi, z.ai and OpenRouter run only if the owner adds them. Pending the
  18+ question below, Google is held out of all three Product Check default chains (label reading, over-claim check,
  translation); the admin can still add it.
- **Terms re-read 2026-11-10** (links in `docs/AI-GATEWAY.md` §3b) — points for counsel:
  - **Google Gemini:** paid tier only (the unpaid tier uses content to improve products, with human review); the
    terms also require users to be **18+** and forbid apps "likely to be accessed by" people under 18. A public site
    cannot check age: is Gemini usable on the public medicine page at all?
  - **DeepSeek:** privacy policy says data is stored in the PRC and used to train models; it also says developers are
    the controller for end-user data of their apps. Consent text: "Data is stored in the People's Republic of China and
    may be used for training".
  - **Kimi:** servers in Singapore; its policy allows using user content to optimise models and does not exclude API
    use. Consent text now says so.
  - **z.ai:** API DPA says content is not stored, processed in Singapore; training on API content is not stated.
  - **Alibaba:** "never use your data for model training"; retention period and the "International" scope still not
    stated. The Singapore endpoint now needs a workspace id (`DASHSCOPE_WORKSPACE_ID`).
  - **OpenRouter:** a second processor; zero retention and "deny data collection" are forced on every call; OpenRouter
    keeps request metadata (not content) by default; the result card names the provider it routed to. **For counsel:**
    is naming "OpenRouter, then the routed provider's country" enough when the routed provider (and its country) is only
    known after the call?
  - **OpenAI:** the docs do not state a default processing country; no residency option is used.

---

## D. Questions that cut across products

1. **Who is the controller?** For camera features run by a business customer on its own devices, we assume the customer
   is the controller and LENSIQ supplies software (no access to the data). Confirm, and whether a DPA (s.40) is still
   needed when LENSIQ never receives the data.
2. **Anonymous counting** (store, crowd, zone pages, bays, booth counts): is a posted sign + legitimate-interest
   assessment enough, and does the PDPC's 2026 draft CCTV guideline (when final) change the sign wording or retention?
3. **Face detection without identity** (exam, lucky-colour mirror, booth counting): confirm it is not "biometric data"
   under s.26 as long as no template is kept or matched (booth's same-day descriptor is the borderline case).
4. **Minors** (exam, OMR, school use of crowd counting, check-in): when parental consent is required, and whether the
   school's public task covers routine assessment.
5. **Health context** (medicine checker, clinic uses in the catalogue, future device adapters): medicine queries can reveal
   health information; the text proxy logs no query or IP and caches by hash for 24 h — is that acceptable, and is the
   session-only opt-in enough for the US transfer (s.28/29)?
6. **Evidence and logs** (exam clips, case review, time-attendance corrections): the hash chains are tamper-evident, not
   tamper-proof; how should the terms describe their evidential value?
7. **Retention defaults still open**: crowd day records (60-day storage cap is not a policy), case-review logs, OMR data,
   medicine history — counsel to recommend defaults.
8. **Shared devices**: kept exam clips are behind an invigilator PIN, but someone with browser devtools or "clear site
   data" can still delete local data; confirm the notice wording.

### F4. Product Check face blur (2026-11-10)

Product Check image mode now blurs every detected face before upload instead of blocking (owner decision). On a fresh
public held-out set the on-device detector left 34.7 % of real faces unblurred, mostly faces under 40 px, and 7 of 25
close-ups (`docs/product-check/FACE-BLUR-RESULTS.md`). A picture with a missed face can therefore be sent after the user
has seen the blurred preview and pressed "Use this picture"; if the detector cannot run, no picture is sent (text only).
Question for counsel: is preview plus user confirmation an adequate safeguard for an image that may still show an
identifiable person (s.6), or should image mode use a stricter default (smaller crop, or text only)? (CTO-BRIEF L39, L40.)

### F5. Exam face engine switch: face-api.js → MediaPipe Face Landmarker (2026-11-10)

Owner decision: the Exam lab page now finds faces, counts them and estimates head pose with Google's MediaPipe Face
Landmarker (Apache-2.0; `docs/exam/FACE-ENGINE-RESULTS.md`). **Data flows are unchanged**: frames are analysed in the
candidate's browser, nothing but the allowlisted JSON events leaves the page, nothing is stored. The landmarks (478
points) exist only in memory for the current frame; no face template, no descriptor and no identity is computed, and
the facial-movement score model shipped in Google's bundle was removed from the vendored file, so no expression output
exists (CLAUDE.md: no emotion inference in Exam). face-api.js remains only behind the research-demo switch. New: when a
device cannot run the detector (seen on a browser with WebGL disabled) the face signals are switched off and the candidate and the invigilator are told ("fix setup");
the old engine kept working there. Questions for counsel: (1) does the s.26 analysis in B1 (detection and head pose
without identification is not biometric data) still hold for a dense 3-D landmark mesh that is never stored? (2) Google's
model card lists "human life-critical decisions" as out of scope; Exam flags go to a named invigilator who decides —
please confirm this is an adequate human-oversight statement for the notice.

### F6. Product Check AI integration (P7, 2026-11-10)

(a) One consent screen names provider, model and processing country per feature and every provider's retention;
"remember my choice" is stored per browser, tied to the providers shown, and cleared by a visible withdraw; a new
provider or country asks again. (b) Before any send, an on-device guard removes names, patient numbers, phones, Thai
IDs, e-mails, birth dates and patient addresses and shows the user what was removed; the exact text is shown and must
be confirmed; only words that came from OCR of the label can be sent (typed additions are dropped). (c) Dispensing /
prescription labels are never sent to AI by default. (d) A photo is sent only after an explicit choice and a confirmed
blurred preview. Residual risks for counsel: personal data printed on a non-dispensing label that the guard misses
(independent recall 62–76 %), foreign ID/phone formats, and that provenance and the photo gate are browser-enforced.
(CTO-BRIEF L46, L47.)

(e) Product-label evidence filter (owner decision 2026-11-10; measured once by an independent agent on a locked synthetic
set: 0 of 260 personal-data items reached the AI in text mode or in image mode (languages measured, synthetic: Thai 78, English 79, Chinese 63, Japanese 28, Korean 12 items; not a claim for Japanese / Korean names without a cue word, which still reach the AI on the JA / KO hold-outs, `docs/product-check/PC-JK-RESULTS.md`); 19.2 % of real product labels were
refused, see `docs/product-check/P7-RESULTS.md` §3.7). When a capture is refused for lack of product evidence the page
suggests photographing the side with the registration number or the ingredients, or scanning the barcode; a capture
refused as a personal document or as a dispensing label gets no such suggestion. Changes after the measurement (not
independently measured): a maker-printed responsible-pharmacist line next to a maker block no longer makes a pack a
"dispensing label" (the person's name is still removed from the text and the photo is still blocked); a bare name-like
line no longer makes a text with the full structure of a pack a "dispensing label". AI is offered for
a capture only when it shows evidence of being a product label and no sign of a personal document (parcel label, order,
receipt, medical certificate, appointment slip, letter); otherwise nothing is asked or sent. The decision runs on the
device and is repeated by the server on the text. New data flow to note: the product barcode numbers decoded on the
device (GTIN; product identifiers, not personal data) are sent to our server with the text as evidence; they are not
passed to the AI provider, and the preview says so. Residual risks for counsel: the filter is rule-based (dev figures
only so far); an informal note written with label words can pass; in image mode without text the server cannot repeat
the check.

(f) Proposal only, nothing built (2026-11-10): an "advert" capture type for the AI claims check (social posts, leaflets,
shop pages). Adverts carry third-party personal data that labels do not: commenters' and sellers' names, profile
photos, phone numbers and LINE IDs, chat screenshots. The proposal (`docs/product-check/ADVERT-CAPTURE-PROPOSAL.md`)
lists what would never be sent, a crop-to-advert step, and an on-device-only alternative. Questions for counsel before
any build: lawful basis for processing third parties' data found in a screenshot the user took; whether an individual
seller's name or shop handle is personal data here; defamation exposure when a "risk signal" is shown about a named
seller; wording of the separate consent.

(g) Closed tester phase prepared (2026-11-10; nothing deployed yet; runbook `docs/DEPLOY.md`). Scope: `medicine.html`
only; every other page keeps no API. Who can reach what: without a tester code the AI step does not exist on the page
and the Worker refuses every AI request; the Thai FDA web service, EU Safety Gate and RASFF are called for tester-code
holders only (owner decision D2). Processors accepted by the owner for this phase (D1): Cloudflare (API host, D1
database, Turnstile), OpenRouter (second processor), Google Cloud Vertex AI and Microsoft Azure (serving providers,
pinned; zero-retention routes forced; processing outside Thailand, country not fixed: global, US or Europe). Basis used
for testers (D3): consent per send, or remembered for exactly the processors shown; withdrawable. Photo mode is on for
testers: faces blurred on the device, the blurred preview shown before every send, the product-label filter active.
Texts shown to testers (D4, draft): the tester card on `medicine.html?tester=1` and `privacy.html` section 5, TH / EN /
ZH. What is stored: no label text, no image, no result; per-day salted caller hashes for rate limits; counters; the
tester code only as a Worker secret (in the browser: sessionStorage, for the session). Logs: fixed fields only (test
"logs" in `tests/unit/backend-deploy-gate.test.js`); Cloudflare's own invocation log records method and URL, so nothing
personal is ever put in a URL. Switches: `npm run backend:off` (everything), admin global AI switch, tester-code
rotation. Questions for counsel: L48 (lawful basis for real customers), L49 (this wording), L50 (processor terms and
whether the model makers receive data on these routes, which the router does not state).

### F6a. Product Check: Japanese / Korean text (stream JK, owner decision 2026-11-14)

Text with Japanese or Korean script is never sent to an AI provider automatically (tester one-tap refused), never as a photo
when the on-device reading shows that script, and only after the user's own "Send this text" on a preview that is always open;
the Worker refuses the request otherwise. Fortune readings drop such strings (a nickname in kana / hangul). Reason: names
without a field word on Japanese / Korean packs are not found reliably (synthetic hold-out 4: 29 of 213 values would still be
in the text if the user removes nothing). Counsel question: is the preview plus the user's own send an adequate safeguard for
the remaining names, or should Japanese / Korean labels be text-only with the name lines removed by the user every time?
Known limit: a photo of a Japanese / Korean label read by an OCR model without that script is not detected (photo mode is off
by default). `docs/product-check/PC-JK-RESULTS.md`.

### F7. Quote-request inbox and privacy text; form switched ON by the owner (2026-11-12; `docs/LEADS-DESIGN.md` §8)

Built: the admin "Quote requests" inbox (list with summary fields only; view one; status new / contacted / closed; delete
one with re-auth; CSV export with re-auth; every action audited with the request id or a count, never personal data) and
the privacy text for the quote form in `privacy.html` (`#p-quote`, `#en-p-quote`, `#zh-p-quote`), hidden while
`window.LENSIQ_LEADS_FORM` is false (as shipped). The same text is in `docs/LEADS-DESIGN.md` §8.2 for review. Nothing is
collected yet: the page sends nothing while the switch is off, and the test deployment keeps `/v1/leads` closed.
Owner input the same day: quote contact = the brand LINE Official Account "LENSIQ", `@632yliiw` (`LENSIQ_SELLER.quote_line`, shown only while the form is on)
and an optional LINE push to the owner (secrets the owner enters; the message holds only the request number and time).
Questions for counsel before the form is switched on: (a) the wording in §8.2 in all three languages; (b) the lawful basis
stated ("steps at your request before a contract" plus the consent tick); (c) whether visitors who choose to contact us on
LINE need a further notice about LINE as a separate service; (d) whether 180 days from receipt is right, or handled
requests should be deleted sooner; (e) the CSV export (personal data leaves the system on the owner's device).
Update the same afternoon (owner decision): the form is ON. The privacy section is public in all three languages; the
fields are cut to name, organisation, e-mail or phone (one is enough), product of interest and message (the package
field is gone); Turnstile fail closed, 5 per caller per hour, 50 a day; an unread count in the back office
(`viewed_at`, migration 0014, no personal data). The PDPA e-mail is still empty, so the deletion channel shown is the
LINE OA @632yliiw. Counsel's review of §8.2 is still needed before paid sales.
Added after the security review (2026-11-12, N3), question for counsel: (f) to check the Turnstile token, the Worker
sends Cloudflare's siteverify the token and the visitor's IP address (`remoteip`, `backend/src/turnstile.js`); the IP is
not stored by LENSIQ, but it does reach Cloudflare Turnstile as a processor. (g) The test deployment has Workers
observability on with `head_sampling_rate = 0.5` (`[env.test.observability]` in `backend/wrangler.toml`), so about half of
all requests, including `/v1/leads`, are logged by Cloudflare with request metadata (for example time, path, status,
country and possibly the IP address in Cloudflare's own request fields), even though our own log lines hold no personal
data and never the form fields. Do the privacy text in §8.2 and the processor list need to name these two flows, and is a
shorter Cloudflare log retention or a lower sampling rate needed for the quote form?
Update 2026-11-15 (owner order "LINE lead notification is never silent"; migration `0020_lead_notify.sql`): each request row
now also records the result of its one LINE alert to the owner: `notify_state` (sent / skipped / failed / capped),
`notify_detail` (a short code: the LINE HTTP status, the daily cap, or the NAME of a missing or malformed Worker secret with
a reason such as "missing" or "starts_with_at") and `notify_at` (time). No personal data is added: no name, contact,
message, IP or secret value; the codes are about our own configuration, not the requester. The columns are deleted with
the request (180-day purge or the owner's delete) and are not in the CSV export. The admin page shows one status line and a
"not sent to LINE" badge per affected request, behind the owner sign-in. No question for counsel beyond (a)-(g).

## Fortune "read it straight" option (Part C, owner order 2026-11-12) — APPROVED; currently OFF

Approved and switched on 2026-11-12, then switched OFF again the same night after the fresh independent crisis review failed
(`docs/INCIDENT-2026-11-12-STRAIGHT-OFF.md`); today `window.LENSIQ_FORTUNE_STRAIGHT = false`. The owner pre-approved switching it
back on only after a new fresh-set review shows 0 crisis inputs reaching a straight reading or remedy without the help line in
view (2026-11-13). When on (docs/FORTUNE-HONEST-READINGS.md; rule text in CLAUDE.md), the reader
ticks "I am 18 or older" (self-declared; no ID check) and may choose plainer wording. The choice `{ adult, straight }` is stored
only in the browser (`localStorage["lq-fortune-straight"]`), is never sent to a server and holds no personal data. Questions for
counsel: is a self-declared age checkbox enough for adult-only wording in an entertainment service, and does the existing fortune
disclaimer cover plainly negative readings (they remain without death, terminal-illness or dated-accident predictions, without
instructions about medication, investments or relationships, and never tied to a paid service)?

### F8. Product Check travel mode and reference-image tooling (P9, 2026-11-11)

(a) Travel mode runs on the device: INN names, country of origin and the coverage message are worked out from the label
text already on the page; nothing new is sent. After the existing "check official sources" tap, two more derived facts
may go to our Worker: an INN found on a foreign label (to RxNav, as P4 already did for TMT ingredients) and a Canadian DIN
(to the Health Canada Drug Product Database). Neither is personal data. (b) The Thai-equivalents list is off by default
(`LENSIQ_PC_THAI_EQUIV`) while the Thai FDA register permission is pending (L13); when switched on it comes from the
TMT 2020 table on the device and is labelled a list, not a recommendation. (c) AI translations of dosing and warning
lines are shown beside the original and labelled "translated from the label, not advice, ask a pharmacist" (L47 still
open). (d) The reference-image tooling stores embeddings only, never a photo, and refuses own retail-pack photos until
counsel answers L19; no library exists. Embeddings of packaging carry no personal data, but a photo of a pack may show a
person (hand, face on the artwork): the owner's photo protocol keeps such photos out of the reference set, and user
contributions are refused in this tooling (org-accounts PDPA work first).

## G. Merit (2026-11-12)

### G1. Belief guidance and the switched-off "merit on your behalf" interest form (Merit MVP; `docs/MERIT-RESULTS.md`)

(a) **Free guidance (built, on by default).** Under a fortune reading the page shows admin-managed guidance: places to
pray, what to offer and how, ชง customs and lucky items. The reader picks a tradition (Thai Buddhist, Chinese folk,
Hindu / Brahman, none, or "don't show"). **Religious or philosophical belief is sensitive data (PDPA s.26).** Design
choice so that we do not collect it: the choice is stored only in the reader's browser (`localStorage`
"lq-merit-tradition"); the page downloads every published item (`GET /v1/merit/guidance`, no query, no cookie, no
member token) and filters and matches on the device; the reading result never leaves the device for this feature. The
Worker therefore never learns the tradition or the reading. Residual point for counsel: the Worker's normal request
log (method, URL, Cloudflare metadata) shows that a device opened a fortune page and fetched the guidance list; it
carries nothing about belief.
Test-site note (prepared, not yet applied; `tools/merit-enable-guidance-route.mjs`): applying it sets `LENSIQ_API_BASE` on the
14 merit pages of the closed test site, so each page load also makes one empty `GET <api>/api/fortune/status` (the page's AI
availability probe; default browser fetch: no cross-origin cookies, origin-only referrer). The Worker answers 404 `route_off`
(that route is not public in the test deployment), so no AI is offered. Like the guidance request it shows the caller's IP to
the Worker host and carries no reading, tradition or other user data. Test site only.

(b) **Admin content.** Items have no field for a person, contact, price or shop link; a place name and an area
(province) only. An admin save is refused when the automated wording check (TH / EN / ZH, `lensiq-merit-lint.js`) finds
what looks like a phone number (9 or more digits in a run, Thai digits included), an e-mail address, an @handle or LINE ID,
a link or web address, or markup; the page applies the same check again and hides any item that fails. This is a pattern
filter, not a guarantee: a name or a contact written out in words can still pass, so content review stays human.
The audit log records each create (item id, type, tradition), edit (item id, changed field names, status), hide / show
and delete (item id); no item text. Delete needs the admin password again (or a re-confirmation made in the last
5 minutes).

(c) **Interest form (built, OFF; must stay off until CTO-BRIEF L42 / L43 and this note are answered).** Two switches
must both be on: the Worker variable `MERIT_INTEREST_FORM = "on"` (shipped "off") and
`window.LENSIQ_MERIT_INTEREST_FORM = true` on the page (shipped false). The form is never shown while the crisis net
is active (shared fortune crisis state, session only). What it would collect: name or nickname, one contact (LINE ID, phone or
e-mail), the guidance item chosen, a preferred date window (at most 60 days), plus the page language and the consent
version. The server refuses any other field (birth date, address, photo, note and so on). No IP address or user agent
is stored with a request; the rate limit counts per caller under a hash salted per day (salts deleted the next day,
counters after one day). Retention: deleted by the daily maintenance job once older than `MERIT_INTEREST_DAYS` (90; the
notice shows the configured number); the admin can erase one at any time (re-auth; the audit row holds the request id
only).
**Sensitive-data point:** the chosen item (for example a shrine with a Tai Sui hall) can reveal a religious belief, so
the form asks for explicit consent that says so (TH / EN / ZH text `f.consent` in `lensiq-merit-core.js`, consent
version "m1"). The form states that booking is not open and no payment is taken.
Questions for counsel: (1) is explicit consent the right basis for the implied-belief data, and is the wording enough;
(2) is 90 days a reasonable retention for an interest list while no service exists; (3) does `privacy.html` need a
merit paragraph before the form is switched on (not added yet because the form is off; owner decision); (4) crisis
wording typed into the name or contact field is refused on the device and again on the server (the same check as the
fortune pages, imported from `fortune-ai.js`); the text is never stored and the server writes only a log line without
the text: confirm this is adequate.

(d) **Crisis net.** Whenever a support card (1323 / 1669 / 191 / 1300) appears on any fortune page, all merit content
and any paid offer are hidden while the shared fortune crisis state lasts (owner decision 2026-11-12: browser session
only, no timestamp; 24-hour persistence waits for counsel, L59). Merit itself stores nothing about a crisis; the form
re-checks the shared state when it is submitted.

### G2. Merit reviewer accounts and review history (owner decision 2026-11-12; `docs/MERIT-RESULTS.md` §8)

(a) **Staff data held.** For each content reviewer (at most 10): a username chosen by the owner, a password hash
(PBKDF2), an encrypted 2-step secret, status, created / updated / last sign-in times and failure counters
(`admin_reviewers`). No e-mail, phone, ID number or photo is collected. Sessions and trusted-device rows link to the
reviewer id; the audit log records the reviewer id with each action (`reviewer:<id>`), ids and field names only.

(b) **Review history.** `merit_revisions` keeps, per guidance item, who (owner or the reviewer's username at the time),
when, which fields changed, review decisions and the reviewer's comment text. It is kept after a reviewer account is
deleted, as the record of who approved what. Retention is not limited yet. Questions for counsel: is keeping a former
reviewer's username in the content history for as long as the content exists acceptable (legitimate interest:
accountability for published belief guidance), and should a reviewer contract / notice say so.

(c) **Reviewer notes from the drafts file** (`review_meta`: draft id, discipline names, source links, "uncertain" notes)
are internal working notes about content, not personal data, and are never served to users.

## H. Camera pages: device-only technical keys (stream B, 2026-11-13)

Two technical keys written by the shared camera code on the user's own device. Neither holds personal data, an image or
an identifier; nothing is sent anywhere. `privacy.html` is not changed yet (owner decision pending).

| Key | Where | Content | When written / removed | Pages |
|---|---|---|---|---|
| `lq-heavy` | `sessionStorage` (this tab only; gone when the tab closes) | the single value `"1"` | set while a camera stream is live (crash guard, `lensiq-crashguard.js`); removed when the camera stops, pauses or is lost, when the page is left normally, and on the next load after a crash (read once, then deleted) | the 24 camera pages that load the crash guard; NOT interview, qc, store, teamface (they promise that nothing is stored) |
| `lq-camcap` | `localStorage` (this browser; note: not sessionStorage) | `{v:1, maxLive, at}`: how many cameras this device could run at once, and when that was learned | written only when a multi-camera page proves the device cannot open one more camera; expires after 7 days; the camera "reset" deletes it | multi-camera pages (camera hub of `lensiq-camera.js`) |

Question for counsel: do these purely technical keys need to be named in the privacy notice (storage section), or is a
general sentence ("the site keeps technical settings on your device") enough?

## I. Accounts and billing groundwork (stream G, owner decisions 2026-11-13; branch `accounts-g`)

Built, **off until the owner switches it on**, not deployed. Detail: `docs/BACKEND.md` "Stream G". Migration
`0018_accounts.sql`. Not legal advice; questions for counsel at the end of each part.

### I1. LINE Login next to Google sign-in

(a) **Data held.** For a member who signs in with LINE: the LINE user id (`U` + 32 hex, the provider's stable id, kept
only to recognise the sign-in), the LINE display name (first 40 characters, used as the account name when there is no
Google name), link time and last LINE sign-in time (`user_identities`). LINE Login is used with scope `openid profile`
only: **no e-mail is requested**, no profile picture, no LINE access or refresh token is stored (they are discarded as
soon as the ID token is verified), and the "friend of the official account" status LINE may report is not read or
stored. A sign-in flow row (hashes of the state and the browser binding, the PKCE verifier and the nonce) lives at most
10 minutes and is deleted when used or by the daily purge.

(b) **Basis and rights.** Same as the Google member account (contract, s.24(3)); consent to the terms / privacy notice
is taken before the first sign-in. Export lists the linked methods and their dates (never the provider ids); erasure
deletes the LINE link with the account; the quota tombstone for a LINE account uses a daily-salted HMAC of the LINE id
(as for Google). LINE Corporation / LY Corporation is the controller of the LINE account itself; LENSIQ receives the id
token over TLS from LINE's token endpoint. Cross-border: LINE's servers (Japan / Thailand / other) and Cloudflare.

(c) **Questions for counsel.** (1) Does the privacy notice need to name LINE (LY Corporation) as a separate source of
personal data and describe the friend-add option shown on LINE's consent page? (2) Is the display name from LINE
"personal data collected from another source" needing notice under s.25? (3) For a LINE-only account there is no
e-mail: is the in-account notice (and LINE OA message, once used) enough for renewal / change notices?

(d) **Unlinking Google (decision 2026-11-14, security review L6).** When a member removes Google from an account that
also has LINE, the Google account id **and the e-mail that came from Google** are removed from the account; the account
then has no e-mail. Receipts already issued keep their own buyer fields (tax records). Linking or unlinking a sign-in
method always needs a fresh confirmation with the account's current method.

### I2. Organisation account (lite)

(a) **Data held** (Cloudflare D1, outside Thailand): organisation name; billing details (name on documents, 13-digit tax
id, address, branch, e-mail for quotations and receipts — personal data when the customer is a natural person or sole
proprietor); membership rows (which LENSIQ member is admin / staff / owner, since when); invitation rows (SHA-256 of the
link token, role, expiry, and — only when the admin binds the invitation to an e-mail — an HMAC of that e-mail, never the
address); a per-organisation audit log (time, action, field names; people only as a pseudonymous ref = SHA-256 of
"org-actor|" + member id); licence orders (plan, quantity, dates, quotation / transfer reference, quoted amount, note)
entered by the LENSIQ owner. **No data about the customer's own people** (employees, residents, plates, candidates,
attendance, exam events) is collected: the design's sync part (`docs/ORG-ACCOUNTS-DESIGN.md` §5–9) is not built, and the
API refuses unknown fields.

(b) **Who sees what.** Organisation admins see members' display names and account e-mails (LINE-only members have none)
— a member is told this on the invitation screen before accepting. Staff see only the organisation name and their role.
The LENSIQ owner (back office) sees organisation name, billing details, member display names and roles (not e-mails),
licences and the audit log. Role changes, removals and ownership transfer need a fresh Google / LINE confirmation.

(c) **Roles under PDPA.** For this lite version LENSIQ is the **controller** of the account data (it is our customer /
billing relationship, s.24(3) contract; tax records s.24(6)), not a processor of the customer's people data (none is
held). The billing details are kept with the organisation; licence orders are accounting records (keep ≥ 5 years with
payments). When a member erases their account, their membership is removed and the organisation's log keeps only the
pseudonymous ref plus a "member.erased" entry; an organisation whose owner erased their account is flagged "needs an
owner" and the LENSIQ owner can issue a new owner invitation.

(d) **Questions for counsel.** (1) Is showing a member's account e-mail to the organisation's admins acceptable on the
basis of the invitation notice, or should it be opt-in? (2) Retention of billing details and licence orders after an
organisation closes (proposal: with the accounting records, ≥ 5 years; the rest deleted 30 days after closing — closing
does not delete anything yet). (3) Does an e-mail-bound invitation (HMAC only) still count as processing the invitee's
e-mail (we compute the HMAC from the address the admin types)? (4) Contract wording: the organisation account does not
store the customer's people data; if sync is added later, a DPA is required (design §9).

### I3. Free-tier counting on the device

Counts only numbers per product (Gate plate reads per Bangkok day and trial start date, Attendance active staff count,
Exam candidates on the dashboard, Crowd running seconds per day) in the browser's localStorage (`lq-ft-*`). No plate,
name or other personal data, nothing sent to LENSIQ, nothing enforced (`FREE_TIER_ENFORCE = false`). Legal item L62
(free-tier limits) covers the announcement (≥ 30 days ahead, start 30 days after) and the "export is always available"
promise. Question for counsel: wording of the announcement and whether the contract (not the device) is the binding
limit, as the CTO brief notes.

### I4. Organisation accounts phase 1 (org-p1, 2026-11-14): off switches and the organisation export

(a) **Off by default, nothing new collected.** Phase 1 adds no table and no column (migration 0018 is unchanged). Two
switches, both shipped off: the Worker var `ORG_ACCOUNTS` (only `"on"` switches it on) and `window.LENSIQ_ORG_ACCOUNTS`
in `lensiq-config.js` (only `true`). While either is off, the pages show no organisation section or invitation card and
send no organisation request (an invitation link's token is neither read nor kept), and every organisation route on the
Worker answers 404 `org_accounts_off` before any session or database lookup. Turning them on is the owner's decision.

(b) **Organisation export** (`GET|POST /api/orgs/:id/export`, admins only, fresh Google / LINE confirmation): a JSON file
`lensiq-org-<id>.json` (format `lensiq-org-export` v1) with the organisation name and status, billing details, members
(display name, account e-mail, role, owner flag, status, join date), open invitations (role, e-mail-bound yes / no, dates;
never the link, its hash or the e-mail HMAC), licence status (plan, quantity, dates, status; never the quotation reference,
amount or note) and the full organisation audit log with its hash chain (pseudonymous refs only), plus a TH / EN / ZH
readme saying what is and is not inside and how to verify the chain. It is **always available** (owner decision
2026-11-13 "export always"): also while the organisation is suspended or closed and whatever the licence state (a closed
organisation stays listed for its admins as "export only"); at most 30 exports per person per organisation per hour
(abuse cap). **Exception:** while the Worker switch `ORG_ACCOUNTS` is off, the export is unreachable as well, like every
other organisation route; whether it should stay reachable when the switch is turned off after real organisations exist
is an open owner decision. Every export is logged in the organisation audit log (`org.exported`,
counts only). The file is generated on request and not stored on the server; once downloaded it is on the admin's device.

(c) **Questions for counsel.** (1) The export puts members' account e-mails in a file the admin keeps; is the invitation
notice ("admins see your display name and e-mail") enough, or must the notice mention the export? (2) Should a closed
organisation's export stay available indefinitely, or only for a window after closing (the design proposes 30 days;
phase 1 has no closing date, so it stays available until the rows are deleted)? (3) Wording for "export always" in the
contract / terms when an organisation is suspended for non-payment. Affected documents: `terms.html` / `privacy.html`
(organisation account wording, not yet changed: nothing is visible while the switches are off), the DPA template only if
sync is ever added.

## J. Stream H (2026-11-13): plate training photos and seat-watch recordings (was "H" on branch gate-hall-h; renamed at the merge with main, where "H" is the camera-pages section)

(a) **Owner photos of vehicles to train the plate detector** (`docs/PLATE-TRAINING.md`): taken at sites with the site
owner's written permission and the PDPA camera sign posted; faces and other personal text blurred and checked by a person
before training; training files hold boxes only (no plate text); plate text kept only in the held-out evaluation labels;
originals deleted within 30 days of export (proposal); everything on the owner's computer. Questions: legal basis for
using plate images to train a model that is sold (legitimate interest?), whether the sign is enough notice, the retention
period, and whether the trained weights carry any obligation. Uploading these photos to Google Colab is **not done at all** (owner decision 2026-11-13: training on the owner's Mac only).

(b) **Replay of a consented seat-watch recording** (`tools/hall-seatwatch-replay.mjs`): only when every person in the
room ticked consent option B; frames are extracted to a temporary folder and deleted at the end of the run; the output is
an event log (seat numbers, times, signal names). Same retention as the consent form (proposal ≤ 14 days for the video).

(c) **Basis for the plate photos: whose agreement (owner decision 2026-11-13).** Per-driver consent for ~600 vehicles is not
workable. Two bases, one per photo batch, recorded in the batch's `CONSENT.md` (no names in the training folder):
- **A — site-owner permission + notice + no people:** the site owner's written permission; the PDPA camera notice sign
  (`gate-notice.html`) at the entrance for the whole shoot; no people photographed (any caught are blurred and checked by a
  person); legal basis legitimate interest (s. 24(5)). Scales to the main set (~735 photos, several sites).
- **B — only vehicles whose owner agreed:** the vehicle owner (or regular driver) agrees before the photo, e.g. staff at the
  owner's factory; basis consent (s. 19); paper agreement sheets kept in the office; withdrawal = delete that vehicle's
  photos; staff must be free to refuse. Small (tens of vehicles).
- **Recommendation:** B for the first factory batch now (~170 photos, dev only); A for the main set once counsel confirms.
- **Questions for counsel:** (1) Is legitimate interest a valid basis for photographing parked vehicles' plates (no people)
  at a third-party site, with the site owner's written permission and a PDPA sign, to train a detector that LENSIQ sells?
  What must the legitimate-interest assessment contain? (2) Is the sign enough notice, or must the sign / a QR privacy
  notice name the training purpose and the retention? (3) Under B, is an employee's agreement "freely given" when the
  employer asks; what wording and withdrawal process are needed? (4) Does the trained model (weights) carry any obligation
  once the photos are deleted? (5) Is a 30-day retention of originals (then only blurred photos until the model card is
  done) acceptable? Affected documents: `docs/PLATE-TRAINING.md` §2.1, the `CONSENT.md` template (`tools/plate-train-prep.mjs`),
  `gate-notice.html` wording.
(d) Colab / any cloud training for these photos: not used (owner decision 2026-11-13: Mac only).

## K. Beauty & Image (2026-11-13; `docs/BEAUTY-IMAGE-DESIGN.md`, branch beauty-look; was "H" on the branch, renamed at the merge with main)

### K1. Look suggestions and live preview on faceread

(a) **Live preview** (`lensiq-look-preview.js`): face landmarks are computed in the browser frame by frame to place lip
colour, eyeliner and brow drawings; nothing is stored, uploaded or exported, no save button, the camera stops when the
dialog closes. Question: are transient landmarks "biometric data" (s.26) when nothing leaves the device (same question as
STYLE-DESIGN L-S1)?

(b) **Adults only** by self-confirmation (the straight-mode 18+ checkbox). A teenager can tick it; say so in the terms?

(c) **Cosmetics Act B.E. 2558**: suggestions are generic styling, never a product, brand, price or link. Salon mode (later)
shows the salon's own catalogue names labelled as the salon's text; may a salon name its semi-permanent method there?

(d) **Volunteer set** for field numbers: `docs/LOOK-VOLUNTEER-PROTOCOL.md` (Thai consent form, draft for legal review).

## L2. Fortune share and print (owner order 2026-11-16; branch `fortune-share-print`, `docs/FORTUNE-SHARE-PRINT.md`)

(a) **User-initiated, nothing uploaded.** The result card is drawn in the browser and only leaves the device when the user
taps the phone's share sheet, LINE, Facebook or save. LENSIQ receives nothing. LINE gets the card text and page link (no
image); Facebook gets the page link only. Question: is LENSIQ a controller or processor for what the user chooses to post
(we think neither, as no data reaches us); should the terms say the user is responsible for what they share?

(b) **Defaults off.** The person's photo (face / palm pages) and birth date, age and name are off each time the dialog opens;
typed text (question, dream, phone, account) is never on the card. Is an explicit tap on "include my photo" enough consent
for a face photo the user posts themselves (s.26 biometric question as in K1)?

(d) **Paper report (branch `print-report`, `docs/FORTUNE-PRINT-REPORT.md`).** The printed report leaves out names, birth data and anything typed unless the person ticks "include my name and what I entered" next to the print button (off on every page load and after each print). Share card (owner decision 76): the palm line drawing and the sign / animal art made from birth data are off by default with their own switch. Question: is the same opt-in enough when the paid PDF report (later) prints the name the person entered for that report?

(c) **Print / PDF** stays on the device (browser print dialog). The camera photo is not printed. Nothing to add for counsel
unless a kiosk prints for walk-in customers at an event (then the operator holds the paper: retention note in the pilot kit?).
## Crisis help is never counted (owner decision 77 ก, 2026-11-16)

No record of who opens crisis help. The opt-in usage analytics (`lensiq-analytics.js`) never counts the counselling page
(`counselling.html`, "ช่องทางให้คำปรึกษา") and sends nothing while a page is in the crisis or calm state or shows the crisis
card: events queued before the card are dropped, events after it are not recorded, and the page is not loaded with analytics
at all (`lensiq-config.js`). The Worker rejects the page name (not on `ANALYTICS_PAGES`). Tests:
`tests/unit/crisis-no-analytics.test.js`. Question for counsel: none expected; recorded so the privacy notice can say it.

## L. Compatibility (ดวงสมพงษ์, `compat.html`, 2026-11-16, branch fortune-compat; legal packet §15, L72–L73)

(a) **Other people's birth data.** The user enters birth dates (optionally a time and a nickname) of a partner, family member,
friend or co-worker. Before the second person's fields can be filled the user ticks: "I have informed the person(s) whose
birth details I am entering, and I am responsible for the data I enter" (TH / EN / ZH). Without the tick nothing is computed.
Question: is "informed" enough, or should it say "has agreed"? Does the personal / household exemption (s.4(1)) cover the
user, and what is our position as the tool provider?

(b) **Processing.** Everything runs in the browser (compat.js). Nothing is stored (no localStorage / sessionStorage /
cookies; checked by the locked e2e test N1), nothing is sent, no AI. The planet calculator is a static same-origin file. No
share card or PDF is built on this branch; the share / print hook (`data-lq-shareable`) marks only the overview, and the
share work (branch fortune-share-print) must keep names and birth dates off the card unless the user types them in.

(c) **Belief data (s.26)?** A compatibility reading of a named person may be "belief" data; same question as legal packet
6.4 for saved readings. Here nothing is saved.

(d) **Group and work use.** Group mode shows a one-line notice that the result is not for hiring, promotion, pay or
dismissal (L73). Roles are written as strengths; group mode shows no numeric scores.

## Pet face reading (`petread.html`, branch `fortune-pet`, 2026-11-16, not live)

Data: a photo of a pet (file or camera), the pet's traits, an optional pet name and birth date, and an optional owner birth date
(used only for the compatibility line). Everything stays in the browser's memory; nothing is stored or sent; the share card is
saved locally or handed to the phone's share sheet by the user. A person who appears in the photo is detected only as a box
(YOLOX "person"): the reading ignores them, the page says so, and on the card every person region outside the pet box is
pixelated (the photo is refused when a person covers more than half of the pet). No face recognition, no biometric template.
Questions: (a) is the person-box step (detection without identification, never stored) processing of personal data under
PDPA s. 6, and does the on-screen notice suffice? (b) the card includes the pet photo only when the user ticks it (off by
default); is a reminder not to share photos showing other people enough?

## Seller details page ("ข้อมูลกิจการ") and quotation / invoice / receipt documents (2026-11-18, branch `seller-settings`)

Owner order 2026-11-18 ("needed for selling"). Migration `0021_seller.sql`, `backend/src/seller.js`, `admin-seller.js`.

(a) **What is stored.** One row `seller_profile`: the seller's business or legal name, tax ID, branch, address, VAT status
and rate, bank name / account name / account number for transfers, contact phone, e-mail and LINE, the document number
prefix and an optional logo (PNG / JPEG / WebP, at most 200 kB, base64 in D1: this Cloudflare account has no R2 binding).
If the seller is a sole trader, name, tax ID (= national ID number for an individual), address, phone and bank account
are personal data of the owner. Documents (`seller_docs`) also store the **buyer's** name, address, tax ID and branch as
typed by the owner, a frozen copy of the seller details and of the lines at the time each document is issued, and the
logo printed on it (stored once per distinct image in `seller_logos`, referenced by its hash; review round 1).

(b) **Where it is kept and who sees it.** In the Worker's D1 database only. Never in the repository (public), never in a
log line, an audit row, analytics or an outbound request, never sent to AI (tested with marker values in every sink:
`tests/unit/backend-seller.test.js` S5, `tests/integration/backend-seller-workerd.test.mjs`). Only the owner account can
read or change it (merit reviewer and try-on accounts get 403; no credential = 403). Tax ID, bank account number and phone
are shown masked (last 4 digits) in the settings view; the full values appear only in the documents themselves, which must
carry them. Every change needs the owner's password + a 6-digit code in that request; the audit log records who, when and
which fields, never a value.

(c) **Questions for counsel.**
1. Buyer data in `seller_docs`: business contact data of a customer organisation (and of individuals when the buyer is a
   person). Lawful basis = contract / legal obligation (Revenue Code record keeping)? Retention: the Revenue Code asks for
   5 years for tax documents (`docs/LEGAL-REVIEW-PACK.md` §3.5 R5); no automatic deletion is built. Confirm the period
   and whether the privacy notice must mention it.
2. Issued documents keep a frozen copy of the seller details (needed so an old document is not silently changed). Is that
   acceptable for a sole trader's own data, and for how long?
3. Is the document number series (prefix + type + 6 digits, per type, never reset or reused; void keeps the number)
   acceptable to the accountant for quotations, invoices and receipts? Tax invoices are NOT produced (R1–R2, OP-02/03 open):
   the documents never say "ใบกำกับภาษี".
4. Backups / exports of D1 contain these values in plain text (Cloudflare encrypts D1 at rest). Should the bank account
   number be encrypted with the existing key-encryption key as well?

## Owner location in a public commit (decision 111, 2026-11-19)

What happened: on 2026-11-18 a commit pushed to the public repository (`8e44c420`, branch `seller-settings`) included
`.wrangler/cache/cf.json`, a cache file that the local Worker test tool writes by itself. It held the owner's approximate
device location (coordinates, postcode, city, region), the network provider and TLS fingerprint values. It held no IP
address and no credential. The branch was amended 28 seconds later and the commit is on no branch, tag or PR. No fork
exists, but GitHub still serves the commit by its SHA until GitHub Support purges it. The owner sends that request.
Only the owner's own data was involved; no customer or user data. A scan of the full history (all refs) found no other
real personal data. Synthetic test data and public organisation contacts are listed in `tools/pii-allow.json`.
Prevention: `tools/pii-scan.mjs` blocks in CI (tracked files and the added lines of every pushed commit), `.wrangler/` is
ignored, and an optional pre-commit hook is available (`git config core.hooksPath tools/git-hooks`).
Question: (a) when the only data exposed is the owner's own (the owner is the controller), is any notification under PDPA s. 37(4)
needed, or is an internal record enough?

## Incident 174: images derived from the owner's own palm photos opened in an agent session (2026-11-20)

Draft for legal review, not legal advice. Legal packet item L75 (`docs/LEGAL-PACKET.md` section 17.1).

What happened: during palm line-finder development, an agent session opened about 26 images derived from the owner's own
palm photos (downscaled thumbnails, contrast-enhanced crops, overlays). Opening an image in a session sends it to the AI
model provider. That breached the owner's rule that nothing leaves the machine.
Scope: no original photo was copied, uploaded, committed or modified. No other person's photo was involved. The derived
images are kept on disk by owner decision; the path list is held outside the repo, in the owner's review folder.
New standing rule (owner decision 174 ก): no photo of a pilot participant, and nothing derived from one, is ever opened
in a session or sent to any model or service. Numbers only. This applies to the owner's photos too.
Prevention going forward: reference-line labelling will use a local tap-to-trace tool, operated by two labellers who cannot
see each other's work.
Questions: (a) given that the photos were the owner's own, does this need any record or notice under PDPA, or is an
internal record enough? (b) does the pilot consent form need a clause stating this rule?

## D-4: "my data on this device" save / load (owner decision D-4, 2026-11-19; branch `d3-d4`, not switched on)

Draft for legal review, not legal advice.

Why: what LENSIQ keeps in a browser belongs to the web address (`docs/PRODUCTION-MOVE-PLAN.md` §2.7). When the site moves
to its own domain, a person's settings would be lost. `lensiq-device-data.js` adds a section to `privacy.html` that saves
those settings to a file on the person's own device and loads such a file on the new address.

- **Switch:** `window.LENSIQ_DEVICE_EXPORT`, off unless exactly `true`; always off in a customer bundle (operator lock).
  While off, nothing is shown. The owner switches it on separately (one line in `lensiq-config.js`).
- **No processing by us:** the file is made and read in the browser. Nothing is sent to LENSIQ or anyone else; there is
  no server route for it. LENSIQ does not receive, see or keep the file.
- **What is in the file:** only an allow-list of the person's own data on that device: language, catalogue filter,
  nutrition display, Merit tradition choice, the 18+ "read it straight" confirmation, and, only if the person ticks the
  "records" box, the pet card collection. Never: images, face data, sign-in tokens, the tester code, consents,
  owner/admin keys, quote requests, the medicine look-up history, or business data about other people (Attendance, Exam,
  Gate, Crowd and similar stores).
- **Sensitive data (owner item 215, 2026-11-21):** the medicine look-up history (`lq-med-history`) can reveal health
  information (PDPA s.26). It is **excluded until counsel answers** question (b) below: it is not on the allow-list, is
  never written into a file, and a file that carries it is never loaded into the device (the key is listed as "not
  accepted"); the "records" group now names the pet card collection only. Tests: `tests/unit/device-data-d4.test.js`
  D12 and `tests/e2e/device-data-d4.e2e.mjs` (re-lock relock1, stricter). The file sits wherever the person saves it;
  the section tells them to keep it safe.
- **Age:** a file that carries an 18+ confirmation does not set it on the new address by itself. The person has to tick
  "I am 18 or older" again on that device.
- **Loading:** strict. Unknown keys are ignored and never written. One invalid value means the whole file is refused.
  Nothing changes until the person presses "Use this data".

Questions: (a) is a self-service export to the person's own device, with no transfer to us, enough for the data
portability right (s.31) for on-device data, or does the privacy notice need a sentence on it before it is switched on?
(b) should the medicine look-up history be left out of the file entirely rather than offered behind a box? Until
counsel answers, it is left out (owner item 215); putting it back needs counsel's answer and an owner order.

## Decision 223 (2026-11-22): accuracy figures leave the customer pages; terms clause 11 rewrite is a draft only

The customer pages no longer publish accuracy figures, source tags or status legends; each tool states what it is for
and its main limit in plain words, and every result shows "โปรดตรวจสอบอีกครั้ง ผลอาจคลาดเคลื่อนได้". The figures are in
the per-product technical sheets (docs/tech-sheets/), given to a buyer on request. terms.html clause 11 still says "เรา
เปิดเผยผลวัดบนชุดข้อมูลสาธารณะพร้อมข้อจำกัด" and clause 2 still mentions the "Beta" label; they are NOT changed on the
site until counsel has reviewed the draft in docs/legal/TERMS-CLAUSE-11-DRAFT-223.md (owner 223-6). The draft banner
"ฉบับร่าง — รอทนายความตรวจทาน" stays on terms, privacy, help and camera-notice.

Questions: (a) does removing published figures from the pages change any consumer-protection or advertising duty, and
is "ผลการทดสอบมีให้ตามคำขอ" (test results on request) enough? (b) can the current clause 11 stay live, word for word, until
the rewrite is approved, given the pages no longer show the figures it refers to? (c) research-licence labels stay
wherever that option is on (223-5); is the label wording sufficient while the face-api.js licence question is open?

## Decision 226 (2026-11-22): no status label for customers; products switched off are not shown

Owner decision 226: customer pages show no status label of any kind ("รุ่นทดลอง", "เร็ว ๆ นี้", "(นำร่อง)" and their EN / ZH
forms); readiness labels live in the back office, and the administrator switches each product on or off. A product switched
off is not listed, and its direct address shows only "ระบบนี้ยังไม่เปิดให้บริการ · This service is not available yet. ·
此服务尚未开放。" with a link to the home page.

privacy.html and camera-notice.html lost only the word "(นำร่อง)" / "(pilot)" / "（试点）" in their headings and in the
"new systems" lead-ins and storage-table label ("ระบบใหม่ (นำร่อง)" -> "ระบบใหม่", "New pilot systems" -> "New systems",
"新的试点系统" -> "新系统"). The meaning of every notice is unchanged: the same systems, the same data, the same signs,
retention and rights. No sentence about what is collected, why or for how long changed. The "ฉบับร่าง — รอทนายความตรวจทาน"
banner stays.

One more camera-notice.html edit of this round, in the "รอบ 14" / "Round 14" / "第 14 轮" list item: the sentence that said the
answer-sheet grader (omr.html) and the medicine checker (medicine.html) photograph paper or medicine boxes and need no sign was
split in two, one per tool, with the same meaning (both still need no sign; nothing added or removed). Thai: "ตรวจกระดาษคำตอบ
และ ตรวจข้อมูลยา ถ่ายกระดาษหรือกล่องยา ไม่ต้องใช้ป้าย" -> "ตรวจกระดาษคำตอบ ถ่ายกระดาษ ไม่ต้องใช้ป้าย · ตรวจข้อมูลยา ถ่ายกล่องยา
ไม่ต้องใช้ป้าย"; English: "... and the medicine checker photograph paper or boxes and need no sign" -> "... photographs paper
and needs no sign · the medicine checker photographs boxes and needs no sign"; Chinese: "答题卡批改和药品信息核对拍摄的是纸张或药盒，
无需告示" -> "答题卡批改拍摄的是纸张，无需告示 · 药品信息核对拍摄的是药盒，无需告示". Made in the decision 226 step 1 commit 2bc46c8f.
Question: (b) is the split wording an equally clear notice, or should the two tools stay in one sentence? Question: (a) does dropping "pilot" from the heading of a notice change how a data subject should read it
(e.g. expectations about a trial period), or is the notice still accurate as written?

One help.html edit of this round (commit 2229f1ea), in the shop-camera tips: the consent tip changed its example only, because
member recognition (customers) is switched off. The consent rule itself (explicit consent first, and a non-face alternative)
is byte-unchanged in all three languages. Thai: "ถ้าใช้ข้อมูลใบหน้า (จดจำสมาชิก เช็คชื่อ) ต้องขอความยินยอมโดยชัดแจ้งก่อน
และมีทางเลือกที่ไม่ใช้ใบหน้า" -> "ถ้าใช้ข้อมูลใบหน้า (เช่น เช็คชื่อ) ต้องขอความยินยอมโดยชัดแจ้งก่อน และมีทางเลือกที่ไม่ใช้ใบหน้า";
English: "If you use face data (member recognition, check-in), get explicit consent first and offer a non-face alternative."
-> "If you use face data (for example check-in), get explicit consent first and offer a non-face alternative."; Chinese:
"如使用人脸数据（会员识别、签到），须先取得明示同意，并提供不使用人脸的替代方式。" -> "如使用人脸数据（例如签到），须先取得明示同意，
并提供不使用人脸的替代方式。". The rule still applies to any face use; the example list is not a list of permitted uses.

## Exam consent notice: re-read prompt and hidden-until-script state (owner decisions 219 ก, 2026-11-21, and 225 ก, 2026-11-22)

- **Decision 219 ก (2026-11-21 23:39):** "Clear the consent tick and show "โปรดอ่านอีกครั้ง" when the notice changes; also
  hide both notice variants until the script has run."
- **Exam lab (`exam-lab.html`, `exam-lab.js`):** the notice has two variants, evidence clips off and evidence clips on
  (lead text, notice items and the consent sentence). In the HTML both variants are hidden; the page script shows the one
  that matches the clip setting. The script tracks the wording shown. While the candidate is still on the notice step, if
  the wording changes and the consent box is ticked, the tick is cleared and the text "ประกาศเปลี่ยนแล้ว
  โปรดอ่านอีกครั้งแล้วติ๊กยินยอมใหม่" (English and Chinese versions in the language files) is shown. This covers the first
  render after the page script loads (a tick given before the notice wording was set) and a change of the clip setting.
  A language switch alone is not a change of wording and keeps the tick. Once consent is given the clip setting is
  locked. The consent box has `autocomplete="off"`, so the browser does not restore an earlier tick.
- **Consent tick box hidden until the script has run (2026-11-22, follow-up promised with decision 225 ก):** the tick box
  and its sentence are hidden in the HTML and shown by the page script only after it has set the notice wording, so the
  box cannot be ticked before the notice text exists.
- **JavaScript off (exam lab):** the notice step and the candidate's own-log card are not shown, and a neutral line
  says the page needs JavaScript to show the notice and work, and asks the person to tell the invigilator (Thai, English,
  Chinese). It names no recording state. The tick box is hidden by the HTML itself as well.
- **Exam hall (`exam-hall.html`, `exam-hall.js`):** there is no consent tick on this page. Only the two lead variants
  (clips off / clips on) are hidden in the HTML until the page script shows the matching one; with JavaScript off a
  noscript line says the page needs JavaScript to work (Thai, English, Chinese).
- **Decision 225 ก (2026-11-22 05:34):** the owner approved the noscript wording as written.
- Tests: `tests/e2e/exam-consent-reread.e2e.mjs` (R1-R7, TH/EN/ZH), with `tests/e2e/exam-clip-notice.e2e.mjs`; lock
  `evals-locks/exam-consent-219.sha256` (first lock 2026-11-21, relock1 stricter and relock2 test fault on 2026-11-22).

## Re-lock 9 (2026-11-22, owner entry 16 "ready to sell", decision 226 "off = not shown"): omr and tryon switched off

- The answer-sheet grader (omr.html) and the try-on page (tryon.html) are switched off in the nav.js visibility list. Their
  direct URLs show only "ระบบนี้ยังไม่เปิดให้บริการ · This service is not available yet. · 此服务尚未开放。" and no camera is
  requested. Nothing is deleted; one value each switches them back on.
- camera-notice.html: the clause "the answer-sheet grader photographs paper and needs no sign" (TH / EN / ZH) is hidden with
  data-lq-off while omr is off, as for the clauses of other switched-off products (decision 226). No sign rule changed.
- privacy.html still describes the grader's data (student names and scores stay on the teacher's device): kept unchanged,
  because data already on a device is still covered and the privacy notice changes only with the owner and the lawyer.
- Writing-assistant consent on shared devices (owner inbox 37, answer 246 ก, 2026-12-03; AI still off for customers): in the
  kiosk / booth mode of a fortune page (or `?kiosk`, `?booth`, `LENSIQ_SHARED_DEVICE`) a tick covers one reading only, is kept in
  page memory and never written to the device; every new reading and every page load asks again, and a consent stored earlier
  on that device is ignored there. Personal devices keep the per-device `fa-consent` as before. privacy.html is unchanged (its
  `fa-consent` row describes personal devices); whether it should mention shared devices is for the owner and counsel.
