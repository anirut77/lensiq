# AI paid tier ("AI ขั้นสูง"): concept for every product

> Status: **design only, 2026-12-05.** Nothing here is built, switched on or called. No AI call was made to write it, no code
> was changed. Source: owner message 2026-12-05 22:57 (owner inbox entry 79). Every figure marked **(estimate)** is mine and
> unmeasured. Prices of AI models were **read from this repo** (`docs/AI-GATEWAY.md` §3b, read from the providers' official
> pages on 2026-11-10); I did **not** re-check the providers' pages today, so treat them as possibly out of date.
> Owner-facing summary in Thai: `~/Desktop/LENSIQ-review/ai-tier/CONCEPT-TH.md`.

## 1. Principle

1. Every product works **fully on the device, free**. That does not change.
2. "AI ขั้นสูง" is an **optional add-on per product**: off by default, switched on **per product by the owner**, never
   by a developer or a customer's admin alone.
3. When on, it sends **only what that product needs**, as text or derived facts wherever possible, to a **server-side**
   AI (key on the Worker, never in the browser) and returns a better result.
4. The on-device result is always the **fallback**: AI off, AI failed, timed out, over budget, refused by a guard, or the
   user said no. The page never shows an empty or broken state because AI is missing.
5. Standing rules still apply and are not relaxed by paying (`CLAUDE.md` "Standing rules"): no emotion or deception
   inference; a person confirms any decision about money, access or a person; no images of people stored or committed;
   nothing leaves the device without the user's opt-in; face images need explicit consent and lawyer review; minors need
   extra care; a lawyer reviews before sale (`docs/PDPA-NOTES-FOR-COUNSEL.md`).

## 2. One shared path (not one per product)

### 2.1 What exists today (read in the code)

| Piece | Where | State |
|---|---|---|
| Worker route `POST /v1/ai/<feature>` + `GET /v1/ai/providers?feature=` | `backend/src/index.js`, `backend/src/ai/gateway.js` | Built; **never deployed live** per `docs/AI-GATEWAY.md` header ("Nothing is deployed; no real API key was used") |
| Per-feature registry (id, schema, prompt builder, timeout, image allowed?) | `backend/src/ai/features.js` | **4 features only**: `fortune_reword` (legacy route `/api/fortune`), `pc_fields`, `pc_claims`, `pc_translate` (Product Check, text; image only for `pc_fields`) |
| Global switch + per-feature switch, off by default | `backend/src/ai/settings.js` (`enabled` false, `features.<id>.enabled` false) | Built |
| Per-feature monthly budget, **0 = nothing runs**; reserved in one SQL statement so it cannot be overshot | `ai/gateway.js`, `docs/AI-GATEWAY.md` §5 | Built (monthly only) |
| Per-user per-minute, per-user per-day, global per-minute limits | `ai/settings.js` (`perUserPerMinute`, `perUserDaily`, `globalPerMinute`) | Built |
| Consent dialog naming provider, model, processing country, retention (TH/EN/ZH), "remember" and "withdraw" | `lensiq-ai.js`, texts in `ai/adapters/index.js` | Built; Product Check (`lensiq-pc-ai.js`) is the first user. `medicine.html` loads `lensiq-ai.js` |
| Fortune consent step (tick box, remembered per device) | `fortune-ai.js` (`fa-consent`, `consentControl`), only derived "facts" sent (`factsForAI`) | Built; a **separate** consent UI from `lensiq-ai.js` |
| Key on the Worker only; 8 provider adapters; admin shows only "set / not set" | `ai/adapters/*`, `ai/keystore.js`, `docs/AI-GATEWAY.md` §3, §3c | Built; owner enters secrets |
| Fallback policy as data (budget, limit, timeout, bad output each have their own message) | `ai/fallback.js`, `docs/AI-GATEWAY.md` §4 | Built |
| Local fallback when AI is off | `fortune-ai.js` local composer (`docs/../AI-SETUP.md`: "free, always, used when AI fails") | Built for fortune; Product Check keeps its on-device results |
| Usage log, counts and cost only, no content (tests plant text/IP/id and check they are absent) | `ai.attempt` log line, `ai_usage_monthly` (migration 0010), admin `GET /admin/api/ai/usage` | Built |
| Kill switch | global `enabled` in the gateway; Worker env `SERVICE_OFF=1` answers 503 on every public route except `/health` (`backend/src/tester.js`) | Built (global; per feature via its own switch) |
| Admin changes need re-auth and are audited | `PUT /admin/api/ai/gateway` | Built |
| Local-only evaluation mode | `AI_EVAL_LOCAL` (`docs/AI-GATEWAY.md` §10a) | Built, but it is **not** a mock: it skips filters and echoes real cost on a laptop |
| `lensiq-report.js` | "Report a problem with this reading" button; no network, mailto / copy / local save only | It is a **feedback** tool for fortune pages, **not** a fallback path. The fallback is the local composer plus `ai/fallback.js`. (Stating this because the brief names it as a fallback.) |
| Local alternative server | `server.py` with `ANTHROPIC_API_KEY`; `LENSIQ_FORTUNE_DAILY_MAX` default 500 per day, `LENSIQ_FORTUNE_RPM` 10 (`AI-SETUP.md`) | Built, fortune only |

### 2.2 What is missing

1. **Features for the other products.** Only fortune and Product Check have a registry entry. Each new product needs: a
   feature id, a strict output schema, a short prompt, an input guard (what may be sent), tests. No new route is needed.
2. **A daily spend cap.** Budgets are monthly; per-user daily counts exist, but not "stop at X baht today". Needed
   as a safety net against a bug or abuse. (Today only `server.py` has a daily server-wide count.)
3. **A per-product "AI ขั้นสูง" switch in the admin** that the owner flips, with the customer-facing wording fixed.
   The feature switch exists; the owner-friendly view across all products does not.
4. **A mock provider selectable in test mode** (deterministic answers, zero cost) so e2e tests of every product's AI
   step run without a key. Unit tests already use fake adapters; a runtime mock for browser tests is not documented.
5. **One consent UI.** Fortune uses its own tick box; everything else uses `lensiq-ai.js`. Merge so every product shows
   the same dialog with **its own product text** (what is sent, what is not).
6. **Per-product consent and privacy text**, reviewed by a lawyer (open item F in `docs/PDPA-NOTES-FOR-COUNSEL.md`).
7. **Metering for sale**: counting uses per customer/organisation and a credits or bundle rule (billing groundwork is in
   `docs/BILLING-PLAN.md`; not read in detail for this note).
8. **Org-level off switch** so an institution (school, exam) can forbid AI for its whole site, since the data subjects
   are its students or staff.
9. A per-product **input guard** like `lensiq-pc-guard.js` (blocks names, ID numbers, health identifiers). Only Product
   Check has one.

## 3. Cost basis (how the numbers below were made)

- Model prices come from `docs/AI-GATEWAY.md` §3b and `backend/src/ai/adapters/prices.js` (USD per 1M tokens in / out),
  as read from the providers' official pages on **2026-11-10**: Anthropic Haiku 5.5 **0.10 / 0.50**, Sonnet 5.5
  **2 / 10**, Opus 5.5 4 / 20; Gemini 3.5 Flash-Lite 0.30 / 2.50. **Not re-verified on 2026-12-05.** Re-check before
  any price is quoted to a customer.
- Image input is budgeted at **1,600 tokens per image** (the gateway's own reservation rule, `docs/AI-GATEWAY.md` §5);
  real counts differ by provider.
- Exchange rate **35 THB per USD (assumption)**. Token counts per use are **estimates**, never measured.
- Cost per use = in × price_in + out × price_out. Costs are provider cost only: no VAT, no payment fees, no Worker cost.
- Two reference models: **Haiku 5.5** (cheap, short text jobs) and **Sonnet 5.5** (long, nuanced Thai text). The
  provider and model are the owner's choice (section 6). The shipped fortune default is `claude-opus-5-5`
  (`AI-SETUP.md`); at 4 / 20 it costs twice Sonnet.

Reference cost per use (estimate):

| Shape | Tokens in / out | Haiku 5.5 | Sonnet 5.5 |
|---|---|---|---|
| S: short text summary | 1,000 / 400 | USD 0.0003 (about 0.01 THB) | USD 0.006 (about 0.2 THB) |
| M: structured report from numbers | 3,000 / 1,500 | USD 0.0011 (0.04 THB) | USD 0.021 (0.7 THB) |
| L: long Thai reading | 3,500 / 2,000 | USD 0.0014 (0.05 THB) | USD 0.027 (0.9 THB) |
| I: one image + short text answer | 2,100 / 600 | USD 0.0005 (0.02 THB) | USD 0.010 (0.4 THB) |

## 4. Rules check used in the table

- **Text-only / derived facts** (counts, scores, birth data, label text): lowest risk. Still personal data if it names a
  person; names are stripped by a guard before sending.
- **Photo of a person, face or hand biometric**: needs explicit consent, lawyer review, adults only. Not offered until
  that review exists. Never pilot photos (field-pilot images stay out of any AI call and out of the repo).
- **Minors** (exam candidates, school sites): no image of a minor leaves the device; text about a minor only if the
  institution's lawyer-approved terms allow it.
- **Never, at any price:** emotion inference (Exam, HR, Education), lie or deception detection, scoring a person's
  character from a face, auto-deciding money/access/employment.
- Verdict words: **GOOD** = good candidate, text/derived facts only, build next; **LAWYER** = only after lawyer review of
  consent and privacy text; **NO** = not allowed.

## 5. Per-product table

Price suggestions are **proposals for the owner** (approved prices live in `docs/SALES-PACKAGES.md`; none are changed
here). Rule of thumb used: price per use at least 10 times the Sonnet cost, bundles in packs so a single abuse cannot
exceed the monthly cap.

| Product (page) | What AI adds | Exactly what leaves the device | Allowed under our rules? | Tokens / cost per use (estimate; Sonnet 5.5 unless noted) | Suggested price / bundle | Verdict |
|---|---|---|---|---|---|---|
| **Attendance** (`attendance.html`, `attendance-hr.js`) | Plain-language month summary: late patterns, OT, anomalies, payroll notes for the HR officer | Aggregated counts and dates per anonymous staff code. **No names, no faces, no PIN/QR values.** Face mode is optional and its images never go | Yes for aggregates. Face images: NO (explicit consent + lawyer first). Output must not rate a person's character | M: 3,000 / 1,500; USD 0.021 (0.7 THB) | Included in a monthly "AI report" add-on, about 49 THB/site/month for up to 30 reports (proposal) | GOOD |
| **Exam lab** (`exam-lab.html`) | Post-exam incident digest for the invigilator from event log (tab switches, timestamps, rule flags) | Event types, counts and times keyed to a candidate number. No screen capture, no camera frames, no names | Yes if not emotion/deception scoring and a human decides. Candidates may be minors: institution lawyer-approved terms required | M: USD 0.021 (0.7 THB) per exam session | Institution add-on, 500 to 1,500 THB/year (proposal) | LAWYER |
| **Exam hall** (`exam-hall.html`, experimental, not sold per `docs/SALES-PACKAGES.md`) | Summary of room-level flags from counts | Counts and time stamps only. Camera frames of candidates: never | Frames: NO (minors, biometric, proctoring is high-risk, `docs/PDPA-NOTES-FOR-COUNSEL.md` item 7). Counts only: yes after lawyer | S: USD 0.006 (0.2 THB) | Bundle with Exam lab, no separate price | LAWYER (and parked until the product is sold) |
| **Gate / plates** (`gate.html`, `lensiq-plate.js`) | (a) Daily/weekly traffic digest and unusual-visit summary. (b) AI read of a hard plate crop | (a) Counts and times; plate strings hashed or removed. (b) A cropped plate image | (a) Yes. (b) A plate is personal data; a person must confirm every read (`CLAUDE.md`); crop leaving the device needs the site's notice and lawyer review | (a) S: USD 0.006 (0.2 THB). (b) I: USD 0.010 (0.4 THB) | (a) Add-on 29 THB/lane/month (proposal) | (a) GOOD; (b) LAWYER |
| **Crowd** (`crowd.html`) | Narrative of an event: peaks, quiet hours, staffing advice | Zone counts per time slot. **No frames** | Counts: yes. Frames of people: NO for now (crowd is sparse-to-medium only, `docs/CROWD-ACCURACY.md`; many bystanders cannot consent) | M: USD 0.021 (0.7 THB) per event report | Included in event-day pack, or 99 THB per event report (proposal) | GOOD (counts only) |
| **OMR** (`omr.html`, `lensiq-omr.js`) | Item analysis and teaching feedback from scores; flag ambiguous marks for review | Per-question statistics, no student names. Not the sheet image (it carries names/IDs, possibly minors) | Statistics: yes. Sheet image: LAWYER (minors, ID data) | M: USD 0.021 (0.7 THB) per class set | Add-on 19 THB per class set or in a school bundle (proposal) | GOOD (stats) / LAWYER (image) |
| **Nutrition** (`nutrition.html`, `docs/NUTRITION-DESIGN.md`; Nutrition MVP parked) | Identify a dish and portion from a food photo; numbers still come from our database, never invented | A food photo, face-blur or crop first. Text description is the alternative | Photo of food: yes with opt-in; people in frame must be blurred. Health advice: NO | I: USD 0.010 (0.4 THB); Haiku USD 0.0005 | 5 THB per photo, packs of 20 for 79 THB (proposal) | GOOD (when the product is un-parked) |
| **Medicine** (`medicine.html`, `docs/MEDICINE.md`) | Read label fields, explain terms, translate foreign labels (exists as `pc_*`) | Only text from on-device OCR of the label (`docs/AI-GATEWAY.md` "Product Check decisions"); dispensing labels refused; patient-name guard on the server | Health data: only with lawyer. Dispensing / prescription labels: NO (already off: `dispensingAI: "off"`) | S: 1,000 / 400; USD 0.006 (0.2 THB) | Bundle with Product Check | LAWYER |
| **Product Check** (`lensiq-pc*.js`, `docs/PRODUCT-CHECK-DESIGN.md`) | Label fields, over-claim wording, translation | Label text; product crop only in image mode and only if the page is judged a product label (`LQPCGuard.aiGate`) | Built with guards. Measured on the locked set: personal-data items reaching AI 0/260; real labels wrongly refused 19.2 % (target 5 % not met, `docs/AI-GATEWAY.md`). Closed test, parked | S per call, three calls: USD 0.018 (0.6 THB) per full check | 5 to 9 THB per check, packs of 20 (proposal) | GOOD (text) / LAWYER (image); parked |
| **Fortune text pages** (`fortune.html`, `horoscope`, `tarot`, `iching`, `bazi`, `taksa`, `lek7`, `numbers`, `fengshui`, `dream`, `zodiac`, `astro`, `lifegraph`, `luckycolor`) | Reword the on-device reading into a more fluent, personal text; same facts, nothing invented | `factsForAI` output only: derived reading facts, capped in bytes (`fortune-ai.js`). Not the name, not a photo. Birth data is already reduced to facts | Yes, if the existing hard limits hold (no death/illness certainty, no stop-medication, crisis net first, no fear-selling). Output re-filtered on the device (`normalizeAI`) | L: 3,500 / 2,000; Sonnet USD 0.027 (0.9 THB); Haiku 0.05 THB; shipped default Opus ~USD 0.054 (1.9 THB) | 9 THB per deep reading, 10 for 79 THB (proposal, after the model is chosen) | GOOD (already built; needs owner switch) |
| **Palm** (`palm.html`) | Fluent text on the lines/shape found on the device | Derived line facts only (numbers). A hand photo is a biometric; not sent | Facts: yes. Hand photo: LAWYER. Palm v3 parked | L: USD 0.027 (0.9 THB) | Same as fortune | GOOD (facts) / LAWYER (photo) |
| **Face reading** (`faceread.html`) | Fluent text from facial feature measurements | Derived numbers/labels only. **Never the face image** | Face image: NO until explicit consent + lawyer. Must not become character or emotion scoring; belief label stays | L: USD 0.027 (0.9 THB) | Same as fortune | GOOD (facts) / NO (image) |
| **Pet** (pet pages, breed phase 2 parked) | Fluent description / care tips from detected traits; breed from a pet photo (research, data licence unanswered) | Traits as text; or a pet photo | Pet photo: low risk if no person in frame, owner consent. Breed data licence not answered (`PARKED-AFTER-LAUNCH-TH.md`) | I: USD 0.010 (0.4 THB) | 5 THB per pet read (proposal) | GOOD (text) / LAWYER (photo, after licence) |
| **Planner** (`planner.html`, `lensiq-planner.js`) | Explain auspicious dates in plain language for an event | Dates, event type, derived day ratings. No names | Yes | S: USD 0.006 (0.2 THB) | Free tier plus included in a fortune pack | GOOD |
| **Compat** (compat pages; compat v2 parked) | Fluent compatibility text for two people | Derived scores for two birth profiles. No names, no photos | Yes; relationship-ending advice is forbidden (hard limit 2). Two persons' data: the user has only their own consent | L: USD 0.027 (0.9 THB) | Same as fortune | GOOD |
| **HR / interview / case-review** (`hr.html`, `interview.html`, `case-review.html`) | Draft summaries of structured notes; question suggestions | Typed notes of the human interviewer, names removed. **No video, no voice, no face** | No emotion, no deception, no scoring of a person. A human confirms every employment decision. Applicants' data: lawyer first. (I read the product's rules, not the case-review code in detail) | M: USD 0.021 (0.7 THB) | Add-on 99 THB/month/seat (proposal) | LAWYER |
| **Retail / queue / tables / bays / signage / insights / others** (`retail.html`, `queue.js`, `insights*.js`, ...) | Plain-language daily brief from counts and trends | Aggregated counts only. No frames, no faces | Yes for counts. No customer scoring by face | M: USD 0.021 (0.7 THB) per brief; Haiku 0.04 THB | Included in the store plan add-on 49 THB/month (proposal) | GOOD (counts) |
| **Try-On / Studio / Photobooth** (not on the brief's list, noted for completeness) | Image generation | A person's photo already goes to Replicate (USA) in the existing opt-in AI try-on (`docs/PDPA-NOTES-FOR-COUNSEL.md`) | Person photo: LAWYER; already in the counsel list | not estimated | not proposed | LAWYER |

## 6. Decisions only the owner can make (nothing runs before these)

1. **Real AI calls**: turn the gateway on in a live Worker at all (today `enabled` is false, budget 0, never deployed).
2. **Data leaving the device**: for each product, approve exactly the "what leaves" column above (text/facts vs any image).
3. **Provider and model** per product (cheap Haiku-class vs Sonnet-class vs another provider; processing country matters
   for PDPA cross-border transfer; DeepSeek stores data in China and may train, per `docs/AI-GATEWAY.md` §3b).
4. **Prices and bundles** to customers (the column above is a proposal; approved prices are not changed here).
5. **Consent and privacy text** per product, reviewed by the lawyer, in TH/EN/ZH. Includes face/hand images, minors, health.
6. **Monthly spend cap** (per product and overall) and the **daily cap** once added. Budget 0 means nothing runs.
7. **Org-level rule**: whether an institution (school, exam) may switch AI on for its own site.
8. Which provider key to buy and who enters it (agents never see key values, `CLAUDE.md`).

## 7. Suggested build order (after the owner says yes; none started)

1. Daily cap + admin per-product switch view + mock provider (gaps 2, 3, 4).
2. Unify the consent dialog; per-product texts to the lawyer (gaps 5, 6).
3. Add features in this order of lowest risk: Planner, Compat, Retail/Insights brief, Attendance report, Crowd report,
   Gate digest, OMR statistics. Then the LAWYER rows.
4. Metering and bundles (gap 7) before any charge.

## 8. Open questions

- Which model is the default for fortune: shipped default is `claude-opus-5-5` (about twice the Sonnet cost); a
  Sonnet or Haiku default would cut cost 2 to 40 times but the Thai quality is **not measured** here.
- Prices in section 3 were not re-verified today.
- Token counts per use are estimates; measure on the owner's laptop with `AI_EVAL_LOCAL` before quoting a price.
- `docs/BILLING-PLAN.md` and `case-review.js` were not read in detail for this note.
