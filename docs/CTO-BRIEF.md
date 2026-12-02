# LENSIQ — CTO brief

As of 2026-11-09 (round 16 complete). Round 15 shipped in two commits: Gate `70508bc` (CI green on Linux, live) and crowd/docs `41dc0b7`. Round 16 shipped as: customer switch `d039058`; Gate plate check + field tools `d049dfd`; claims, crowd test, org design, pilot kits `34e14b3`; Wilson rule `77b555a`; multi-line CSP `7c47eba`; then the category packaging and the pricing draft after the owner approved them on 2026-11-09. Accuracy sources are labelled synthetic, public dataset or field.
**Round 17 = Product Check + AI Gateway, in progress: P0–P7 done; face blur built; P8 waiting on the owner's OpenRouter credit** (design approved 2026-11-09; §5 "Round 17", legal list §8).
Org accounts P1–P3 follow after Product Check is complete.
**2026-11-18 Seller details page + quotation / invoice / receipt (branch `seller-settings`, not merged / not deployed):** admin tab "ข้อมูลกิจการ" (owner only, read included; change = 2-step verification + password + 6-digit code in the request; tax ID / bank number / phone masked; audit = who / when / which fields, no values; values only in D1, never in logs, analytics, AI or the repo). Documents are print-ready A4 HTML from the Worker, saved as PDF by the browser; each shows the TH / EN / ZH "ยังไม่ได้กรอกข้อมูลกิจการ" block until the details are complete, and cannot be issued before. Prices only from the approved list (`backend/src/price-list.js`, checked against `docs/PRICING-RESEARCH.md` §3), excl. 7 % VAT; VAT line only for a VAT-registered seller; no tax invoice. Numbers `<prefix>-QT|IV|RC-000001` from a D1 sequence inside the issuing batch: unique, gap-free, never reused. Migration `0021_seller.sql` (apply FIRST, then the Worker). Fixed set `evals-locks/seller-settings.sha256` (unit 11, workerd 1, e2e 6 incl. Chrome print-to-PDF read back with pdf.js). Logo in D1 (no R2 binding). Independent review round 1 NOT OK on 13cf281 (issued lines not frozen; list over the Free-plan 50-query limit; logo copied per document; 5 low items): all fixed with new locked tests R1–R8 + a workerd log canary; VAT accepted only at 7 %. Round 2: OK (low items fixed: health probe, unavailable-line note, VAT field fixed at 7). Follow-up open (LAUNCH-READINESS C-seller): `golive.js` and `receipt.js` still read the `SELLER_*` Worker vars; point them at the D1 profile so there is one source, and never put real seller values in `wrangler.toml`.
**2026-11-15 LINE lead alert is never silent (branch `lead-notify-health`, not merged / not deployed):** each quote request records its LINE result (sent / skipped + secret name and reason / failed + LINE status / capped; migration `0020_lead_notify.sql`, no personal data, never a value); admin status line under the inbox + "not sent to LINE" row badge (TH/EN/ZH); `secrets:setup` refuses a malformed LINE value with the reason. Fixed set `evals-locks/lead-notify.sha256`. Deploy: migration `0020_lead_notify.sql` FIRST, then the Worker deploy (new code without 0020 = inbox 500). Review round 1: a token pasted with a line break is refused (bracketed paste + Enter window, entry minimum 100 characters); capped and never-recorded leads are flagged too.
Round 17 P5 "AI Gateway core" (`13814a8`, independent review fixes applied): every cloud AI call goes through `backend/src/ai/` (`POST /v1/ai/:feature`; fortune moved onto it as `fortune_reword` with its existing tests unchanged), with a provider allowlist, a monthly budget reserved per call, the §10.3 fallback policy, JSON-schema checks, content-free logs, an admin "AI Gateway" tab and the consent helper `lensiq-ai.js`. Only the Anthropic adapter exists; the others are P6. See `docs/AI-GATEWAY.md`.
Sources: the repo, `ACCURACY.md`, `LICENSES/THIRD_PARTY.md`, `docs/*.md` and the GitHub Actions history. Anything that cannot be found there is marked "unknown" or "not measured".


## Palm to 90 (owner inbox entry 18, 2026-11-23, branch `palm-90`, not merged)

- Palm is scored on `docs/acceptance/fortune-pages.md` (row palm), not on line-finding accuracy, so the 30-person pilot photos
  add no points there. Code alone reaches about 87 (S2); the rest needs the practitioner review (Q3 5), the owner's phone run
  (P5 2) and the owner's approval of the print / share samples (X 6, built on branches `print-report` / `fortune-share-print`).
- S2 (first usable control <= 8 s on the docs/SPEED.md profile): the CSP <meta> turns off Chrome's preload scanner, so palm's
  scripts came one by one, and the parser also waited for face-api.js (1.3 MB), fortune-ai.js (0.58 MB) and palm-kb.js
  (0.39 MB). Now every parser-run body script is preloaded before `<main>`, and the three big files are
  `<script type="text/lq-lazy">` tags that palm.js loads itself (reading files right after DOMContentLoaded, face-api.js on the
  first camera start or photo). Crisis scripts keep their order and stay parser-run. Locked set `evals-locks/palm-90.sha256`
  (plan + `tests/unit/palm-s2-load.test.js` + `tests/e2e/palm-s2-lazy.e2e.mjs`, relock1 stricter). Source: synthetic.
- Known limit: Merit and the "report this reading" button wrap FortuneAI by polling for 15 s; on a link slower than about
  60 KB/s fortune-ai.js may arrive later and those two extras would not attach on palm (the reading itself is unaffected).

## Palm: trace a low-confidence line (owner inbox entry 24 item C, branch `palm-24c` on top of `palm-90`, not merged)

- Line editor on the live palm page: when the chosen main line (life / head / heart) was found "not clear" or with confidence
  below `PalmCore.TRACE_LOW` = 0.5 (PROVISIONAL, no field data), a button "ลากตามเส้นนี้" / "Trace this line" / "沿这条线描"
  (EN / ZH drafts for the owner) lets the user draw that one line with a finger; `PalmCore.snapTrace` moves the stroke onto
  crease evidence within 0.03 palm width (the existing `traceAlong`) and keeps it as drawn where the photo shows none. The
  stroke stays on the device. Synthetic numbers: a stroke 2-8 px beside a drawn crease ends 0.00-0.16 px from it; no crease =
  unchanged. Locked: `tests/unit/palm-trace-snap.test.js`, `tests/e2e/palm-trace-c.e2e.mjs` (relock c2 stricter).
- Items A (own U-Net), B (burst capture) and D (minor lines) are not built: A and D need traced pilot hands; see the outbox.

## Fortune text pages to 90 (owner inbox entry 18, 2026-11-23, branch `fortune-90`, not merged)

- Q2 cut summary text: locked set `~/LENSIQ-field/evals/fortune-90/q2-profiles.json` (480 synthetic profiles, 16 domains ×
  TH/EN/ZH × gentle/straight = 2,790 readings), harness `tools/fortune-cut-check.mjs` (v2 lock), CI copy
  `tests/unit/fortune-cut-strict.test.js`. Before 442 cut bullets of 8,160 (5.4 %; Thai: 226 of 930 readings, 24 %);
  after 0 of 8,204. Source: synthetic. `gist()` no longer shortens a line; it uses the next whole candidate.
- E: `lensiq-crashguard.js` is copied into `fortune-read.js` (no extra request) and loaded by `fortune.html`;
  `tests/e2e/fortune-states.e2e.mjs` checks crash guard, bad input (TH/EN/ZH message, nothing busy) and fresh-load states.
- L: `fortune-zh.e2e.mjs` now also covers luckycolor, bazi, taksa, lek7, lifegraph and report.
- Not done here: depth (Q1, branch `fortune-depth`, 20 conflicts with main), print/share (X, branch `print-report`,
  owner approves the sample PDFs), practitioner review (Q3), owner phone run (P5).

## Acceptance sheets "Define 90" (owner standing order 2026-11-18, branch `acceptance-sheets`)

17 product sheets in `docs/acceptance/`, locked before scoring (`evals-locks/acceptance.sha256`, 2026-11-18T16:16:40Z,
commit `a87ca898`). Round-1 scores from existing results only, no product above 90 yet; Exam lab (max 86, pilot),
planner (88, practitioner), studio, nutrition, crowd, gate, exam hall, try-on, personal colour and look need outside
inputs to reach 90. Product Check is capped at 50 by the measured pc-jk privacy miss (29 values on explicit send).
OMR pending its locked set. Table and Wave 1: `docs/acceptance/SCORES.md`.

## Fortune theme "ราตรีคราม" (owner approval 2026-11-17; go-live approved 2026-11-18, decisions 92–94: merge when CI is green)

- Go-live conditions built on branch `fortune-theme`: switch back `window.LENSIQ_FORTUNE_THEME = "classic"` in `lensiq-config.js`
  (previous look exactly, no code revert); Vessavana hidden (`hidden: true`, data and art kept for the expert pack); deity names
  hidden on the site (`NAMES_ON_SITE = false`); reading pages night band + light paper with WCAG AA text; crisis v3 checked on the
  themed pages in both modes. Locked set `fortune-theme-golive` (source: synthetic, headless Chrome). Details: docs/FORTUNE-THEME.md.

- Theme only in the fortune section (fortune pages + cat-fortune): night menu pages with gold line-art cards, night band on
  reading pages, Prompt in two weights (`fortune-theme.css`, scoped to `html.lq-ft`). Details: docs/FORTUNE-THEME.md.
- Entry screen with 7 own-drawn deities (Hindu / Brahmin / Chinese folk, no Buddhist figure): all names and blessings ship
  "pending Merit review", so nothing shows on the live site until approved; never in crisis / calm.
- Every fortune page is lighter than before (synthetic, headless Chrome): fortune.html 440 -> 408 KB, 24 -> 23 requests;
  reading pages -60 to -72 KB and -3 to -4 requests (no Inter, no Prompt 600 / 700). Budgets unchanged.

## Fortune cards clean (owner order 2026-11-18, branch `fortune-cards-clean`, waiting for CI and the coordinator's merge)

- Fortune cards (cat-fortune) show only the name, one short line and a small illustration; the whole card is one link. Removed
  wherever fortune is listed (cat-fortune, index, solutions, menu): "ความแม่นยำที่วัดได้", "ไม่มีตัวเลขความแม่นยำ", per-card
  disclaimers, filter / banned-topic wording (TH / EN / ZH, keys included). The disclaimer shows once, small, at the top of cat-fortune.
- Business categories unchanged: tests/unit/fortune-cards.test.js pins a fingerprint of every non-fortune accuracy line and source.
  Only category 6 may carry no accuracy field (cat-pages / categories / fortune-live / fortune-sources re-locked with that reason).
- Future rule recorded in docs/PENDING-DECISIONS.md: reading ratings stay in the back office, never shown as an accuracy figure.

## Pet face reading (owner order 2026-11-16 part B, branch `fortune-pet`; go-live approved: owner decision 100 = ก, 2026-11-18)

`petread.html` (dogs and cats): photo or camera on the device, the shipped YOLOX-Nano (Apache-2.0, no new model) pre-fills species
and a coat hint, the owner confirms the traits; reading (personality, likes, bond, lucky colour and day by Taksa, owner-pet
compatibility through the `LQCompat.pair(owner, pet, {mode: "owner-pet"})` interface with a local stub until part A lands) in the
grouped fortune layout; free share card on a canvas (photo off by default, persons pixelated, nothing uploaded). Detector on the
locked Oxford-IIIT Pet set (public dataset, 296 images): pet found 95.3 %, species 89.5 % (target 90 %: missed), head inside the
box 97.9 %. Research, licences and numbers: `docs/PET-READING-RESEARCH.md`, `docs/PET-READING-SOURCES.md`. Owner decision 100
(2026-11-18): live in category 6 (CLAUDE.md table, cat-fortune listing, fortune menu; TH / EN / ZH; no fortune-hub card, so the
locked hub test keeps 14 cards), merged to main only after CI is green on the branch.

## Fortune label and about block deleted (owner order 2026-11-17 night item 2, corrected by owner decision 2026-11-18; branch `fortune-credits`)

Fix to what is live, no new feature: delete, do not move. Every fortune page (category 6 + compat, 19 pages) loses the
reading-source label ("เรียบเรียงในเครื่อง · สำนวนใหม่ทุกครั้ง" and variants, TH / EN / ZH; the AI label stays when the writing
assistant is used) and the whole "เกี่ยวกับคำอ่านนี้" block (tarot image credit + vendor path, palm model note, principles
paragraph, calculation notes); astro's principles paragraph too. No help section, no credits page, no new links: the rules
stay enforced in code and tests, only not displayed. Licence audit of every asset the fortune pages load: no licence requires
a visible attribution (MIT / Apache-2.0 / OFL notices ship with the files and in `LICENSES/THIRD-PARTY-NOTICES.txt`; the tarot
art is public domain), so no credits page. Fixed set `fortune-credits__v2` (v1 superseded, ledger in its lock file).

## Planner defects from a Samsung phone (owner report 2026-11-18, branch `planner-defects`, not merged)

Locked first (`evals-locks/planner-defects.sha256`; source: synthetic, headless Chrome, 360 / 375 / 393 / 412 / 430 px × TH / EN / ZH).
(a) lone ")" in the planner's add-person part: already fixed by line-wrap on main (test passes on main; fails 5× in TH on the
pre-line-wrap base). (b) cut `<select>` text: 35 of 229 page × language checks failed on main (19 pages); fix = select right
padding 4 px (styles.css), planner start month one column under 480 px, small per-page CSS (admin language, horoscope date row),
and `nav.js` `selFull()`: a select whose chosen text still does not fit shows the full text on a small line under it (no wording
changed). (c) see-through sticky read bar: 32 of 52 failed on main (alpha 0.96 on 11 of 17 pages); bar now solid white.
Open for the owner: long descriptive option labels (booth mode, studio cover, crowd tiles, zodiac year EN ...) still need the
caption line on phones; shorter wording is a separate decision.
**2026-11-16 fortune share & print (branch `fortune-share-print`, not merged / not deployed):** one shared module (`fortune-share.js`, fetched by a 2 KB loader in fortune-notice.js only after first use or a rendered reading, so no speed budget changes; + `fortune-share-card.js`) gives every fortune result (18 pages, TH / EN / ZH) a device-drawn overview card (photo and birth data off by default, share sheet / LINE text+link / Facebook link / save image, zero network requests) and a print view (groups expanded, disclaimer on every page, labelled swatches); none in crisis or calm. Tests locked in `evals-locks/fortune-share-print.sha256`; `docs/FORTUNE-SHARE-PRINT.md`.

**2026-11-16 print layout (branch `print-report` on top of fortune-share-print, not merged / not deployed; owner approves PDF samples first):** print now produces a paper report from one renderer (`fortune-print.js` + `.css`, lazy-loaded with the card code): running header (LENSIQ mark, title, name only when the person opts in, date), sections with headings that never end a page, two columns for short lists, labelled icons / swatches for black-and-white, footer with the disclaimer and page X / Y; A4 / A5 portrait and an 80 mm receipt style; refused in crisis. `LQPrint.render(model, {size, paid})` is the same call the paid PDF will use. Also owner decision 76 (option ก): palm drawing and birth-derived sign / animal art off on the share card by default, own switch. Tests locked in `evals-locks/print-report.sha256`; `docs/FORTUNE-PRINT-REPORT.md`.

## Crisis v3 (owner decision 2026-11-17; decision 84 = ก; branch `crisis-v3-2`, waiting for the independent reviewer)

With the crisis flag set the reading goes on in full structure, gently, never straight; no card and nothing that says the person
was flagged; no prices, paid parts, plans, seller links, share or print, lucky colours or booth counter; at the end only one warm
line, one tel:1323 button (≥ 44 px) and the small "ช่องทางให้คำปรึกษา" link; no statistics; nothing typed is shown back. Covers
every fortune page incl. compat (live) and the report dialog; a stand-in keeps the rules when fortune-crisis.js fails to load.
Option ข (a 1323 line before the reading for an explicit plan) was built, previewed and removed after the owner chose ก.
Ledger of every re-locked assertion: `docs/CRISIS-V3-RELOCKS.md`. Source of all numbers: synthetic, headless Chrome.

## Crisis one-number rules (owner decision 2026-11-16, branch `crisis-rules-1323`, waiting for independent review)

Every fortune page shows one number, 1323. The crisis card is short: title, 2–3 warm lines ("อ่านเพิ่มเติม" folds the rest),
free comforting guidance, the "โทร 1323" button, then one small link to the new platform page `counselling.html`, which lists
1323, 1669, 191, 1300 and Samaritans (one row each, call button, verified hours; crisis net loaded; not in the menus). The
calm-state line is 1323 plus the link, after the reading, never sticky. Rule-6 switch: `window.LENSIQ_HELP_STICKY` in
`lensiq-config.js` (shipped on, decision 75 ก: the 1323 icon inside the sticky bar, with the confirmation dialog that also links the counselling page). Fixed set `crisis-rules-1323` (locked first; source:
synthetic, headless Chrome). Wording added to L63 for the mental-health professional. Details: `docs/CRISIS-RESOURCES.md`.
## Fortune top compact (owner order 2026-11-16 from a real iPhone 16 Pro + decision 69 ค, branch `fortune-top-compact`, waiting for review)

- Help control: the 1323 button moves into the sticky top bar on every fortune page (phone icon + "1323", aria-label "อยากมีคนรับฟัง โทร 1323" TH / EN / ZH, 44 px); the first tap opens a small confirmation (call + close), the call is one more tap; the in-content blue button is gone (still in the HTML for no-JS). Crisis card unchanged (direct tap-to-call). Below 480 px the language switch shows one control on fortune pages so the bar fits at 360 px. Hook for crisis v2: `#lqHelpTop`, `window.LQHelpTop` (`docs/CRISIS-RESOURCES.md`). L63 asks whether the confirmation adds harmful friction.
- Top of every fortune page compact on a phone: descriptions rewritten for the user (1–2 lines, TH / EN / ZH, no booth / event / campaign wording; that wording moved to `solutions.html` card sol-e3 with the 68 / 21 point and share-card facts), disclaimer one small line under the title with "อ่านเพิ่มเติม" as a text link (hub: the note moved from the page end; report: a line added under the title), category label hidden on phones, idle camera preview shorter on faceread / palm. Main action on the first screen at 360–430 px for all 19 pages. Tests: `tests/{unit,e2e}/fortune-top-compact.*` (locked; re-locked fortune-live H2 and fortune-helpline top words).
- Review round 1 (NOT OK on 08c7b6f, fixed): on the 14 reading pages with a form the page's own read button (marked `data-lq-read`) is copied into a sticky bar at the bottom while it is below the screen (`fortune-readbar.js`, embedded into fortune-read.js and planner.js; hidden when the real button or a reading is on screen and in the crisis state); English descriptions at most 2 lines at every width; Tab walks the compact language switch. Tests: `tests/e2e/fortune-top-compact-3.e2e.mjs` (locked).
## Fortune: no "Demo" tag (owner order 2026-11-17, branch `fortune-no-demo`)

- The status chip สาธิต / Demo / 演示 is gone from `cat-fortune.html` (every tool card, the status legend and the tool count:
  "19 เครื่องมือ" / "19 tools" / "19 个工具" with compat), from the fortune count on `index.html`, and from the three fortune cards on
  `solutions.html` (sol-e3 fortune, sol-e8 planner, sol-e9 luckycolor). The fortune pages themselves never had a chip; compat (live with decision 73) gets no chip either.
  Generated by `tools/cat-pages.mjs` from `noStatusTag` on category 6 in `tools/cat-data.cjs`; the pages keep status "demo"
  in `docs/PAGE-STATUS.md` (marked "no tag shown on the site"). Accuracy and notice lines unchanged; other categories
  unchanged (teamface, signage, neuro keep their demo chip). Tests locked first: `evals-locks/fortune-no-demo.sha256`
  (new unit + e2e; re-locks of walkfix W-012, cat-pages "status tag" and categories e2e "status tag", fortune only).
## Crisis-card incident 2026-11-16: closed, with a guard (2026-11-17, branch `incident-note`)

- Leak: the help card replaced only the reading text; maps, score rings, a letter strip echoing the typed name, boards, daily
  readings and the report button stayed beside it, and the report-dialog note was unchecked. Live exposure (Bangkok time):
  faceread / palm / tarot / iching board from 2026-11-08 06:55, numbers from 2026-11-12 08:49, report note from 2026-11-07 22:53,
  all until the fix went live 2026-11-17 09:52 (main 02fdd69). Nothing left the device. Found by independent reviewers, not by
  users. Full record: `docs/INCIDENT-2026-11-16-CRISIS-LEAK.md`.
- Guard (locked set `crisis-escape-guard`, `evals-locks/crisis-escape-guard.sha256`): pages are discovered by script, so a new
  fortune page, a new free-text input (incl. JS-created dialogs) or a new result element that the takeover does not hide fails a
  test without anyone adding it to a list first. Static half `tests/unit/crisis-escape-guard.test.js`; browser half
  `tests/e2e/crisis-escape-guard-{report,field}.e2e.mjs` (normal reading, collect every element the reading produced, trigger the
  crisis, all must be hidden except the help card). Crisis v3 re-targets one predicate (ALLOWED in the kit).
- The guard found two gaps on its first run: fengshui result areas were not takeover roots (the report-dialog note shows the card
  there since 09:52 today, with the fengshui reading still beside it), and compat's 4 free-text boxes were not in the input
  inventory (compat itself was covered by its own locked test). Both fixed on `incident-note`; numbers in the incident record.

## Fortune layout item 5 test (2026-11-17, branch `layout-item5`)

- The locked item-5 check failed on some dates on main and every branch (horoscope "today" tab closed but counted as folded).
  Re-locked stricter: every tab opened in turn, every caution checked while shown (details in `docs/FORTUNE-LAYOUT.md`).
  Possible over-flagging of cautions on the today tab (17 Nov: all 6 paragraphs, including a neutral opener) is noted for
  the fortune team; no product change.

## Compatibility ดวงสมพงษ์ (owner order 2026-11-16 A; go-live approved by owner decision 73, branch `compat-staging`)

- New page `compat.html` (go-live, owner decision 73: listed in category 6, the menu and the fortune hub love goals; removed from UNLINKED; unit link test re-locked (5)): two people or a group of 3–8; Thai (birth-day pairs, year animals, Phrommachat year elements), BaZi (Day Masters, stem combinations, branch relations), Vedic Ashtakoota (sidereal Moon, Lahiri; out of 30 without Gana, owner decision 72) and Western synastry, computed on the device; 7 categories with what fits, what needs care and how to adjust; agreement view per method and category; SVG wheel; group map and roles; consent statement before anyone else's data (L72); work-use line in group mode (L73).
- Library: astronomy-engine 2.1.19 (MIT) vendored for the western planets, loaded on demand; aryaminus/astro and astroceleste-engine checked and not used (`docs/COMPAT-SOURCES.md`). The site's own Moon is within 0.72′ of astronomy-engine (synthetic comparison, 1900–2100).
- Owner-pet interface for the pet page: `LQCompat.pair(owner, pet, {mode: "owner-pet", lang})` -> `{mode, source, title, lines}` (birth dates only). First screen at 393 px: title, one-line disclaimer, the consent tick and a sticky "ดูความเข้ากัน" button.
- Paid parts behind `LENSIQ_FORTUNE_PAID` (off): free = overview + 2 categories, every caution free with its step. Locked tests: `evals-locks/fortune-compat.sha256`.

## Fortune go-live (owner order 2026-11-15, branch `fortune-live` = fortune-a + main)

- Final disclaimer "เป็นหลักโหราศาสตร์ ซึ่งเป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณ" (TH / EN / ZH) on every fortune page and the fortune category; no idle "ready, the model loads when …" status on faceread, palm, booth or studio; help line in one place per fortune page (one small "อยากมีคนรับฟัง 1323" tap-to-call button near the top, the only number in the normal state (decision 54 ข; 1669 and the rest on the crisis card), crisis card unchanged). Tests: `tests/{unit,e2e}/fortune-live.*` (locked).
- Review round 1: no idle "ready (backend …)" status site-wide (customers, driver, neuro, booth, checkout, exam lab / hall, attendance; readiness is `#engine[data-state=ready][data-backend]` for tests); team face-reading menu entry says "not an assessment" instead of "for entertainment"; help.html EN / ZH fortune answer on the final wording; the lek7 table scrolls inside its own box at 320 px. Open owner decision: on a calm page after a reading the help line shows 3 times (top button, line under the reading, sticky dock); unchanged, crisis-net behaviour. Tests: `tests/{unit,e2e}/fortune-live-2.*` (locked).
## Fortune paid depth (owner order 2026-11-15, branch `fortune-paid`, design only, OFF)

- `fortune-paid.js` behind `window.LENSIQ_FORTUNE_PAID` (default false; nav.js loads it only when true). Free = overview of every
  group + every caution + all guidance; paid = folded in-depth text; one offer per group (49) and a page panel (99 / 199 when monthly
  parts exist / Plus 149). Crisis or calm: nothing paid. No payment connected. Design `docs/FORTUNE-PAID-DESIGN.md`, legal L65,
  decision change in `docs/PENDING-DECISIONS.md`. Locked tests `evals-locks/fortune-paid.sha256` (unit 14/14, e2e 4/4 locally).
- 2026-11-15 (2) + decision 46 ก: goal plan (`LENSIQ_FORTUNE_PLAN`), recommended sources (`LENSIQ_FORTUNE_SOURCES`), price ladder,
  pre-payment preview, made-for line, share card, funnel (consent analytics only); all off. Design §10.

## Fortune Part A (owner order 2026-11-14, branch `fortune-a`, waiting for owner approval before merge)

- A1: "for entertainment" removed from the 18 fortune pages (TH / EN / ZH); the owner's one-line notice replaces it
  (`fortune.disc.line`); legal item L64. Platform pages (home body text, `cat-fortune.html`, solutions, terms, sales docs)
  still say "for entertainment" and wait for the owner.
- A2 / A3: `fortune-read.js` regroups every reading (short headings, main point first, short paragraphs, "read more"
  buttons, in-page menu on long readings). The words never change (tested on 1,000+ paragraphs, TH / EN / ZH, straight and
  gentle); caution paragraphs are always shown.
- A4: own inline-SVG icons (MIT) and colour swatches with the real colour and a text label; hidden in the crisis state.
- A5: notices are one line, the rest behind "read more"; the help line and the crisis card are never folded.
- Tests: `tests/unit/fortune-layout.test.js`, `tests/e2e/fortune-layout.e2e.mjs` (locked, `evals-locks/fortune-layout.sha256`).

## Owner decisions 2026-11-13

- **Payment:** bank transfer only for now (no PromptPay QR, no card, no Opn); prices exclude 7 % VAT.
- **Receipts:** the owner issues receipts from the template; the system does not number them yet.
- **Accountant:** questions on the numbering series (one series `LQ-YYYYMM-000001` shared with the system, or a separate series for transfers) and on tax invoices (VAT status, full vs abbreviated, s.86/4 fields, timing) are in `docs/sales/ACCOUNTANT-QUESTIONS-TH.md`.
- **After the accountant confirms:** switch to system numbering `LQ-YYYYMM-000001`.
- **Price labels (OP-10, option B, decided 2026-11-13):** every document shows both price levels, clearly labelled, excl. 7 % VAT: the "pilot price" (ราคานำร่อง, the approved list, used now) and the "regular price after the pilot thresholds are met" (ราคาปกติหลังผ่านเกณฑ์นำร่อง, the after-pilot column of `docs/PRICING-RESEARCH.md` §3: Gate 990-1,490, Attendance 29, Crowd 990, Exam 15-30 / 990-1,490 / 30,000-120,000). Quotations charge the pilot price and show the regular price beside it. No number changed. Still open: the contract wording on when a site has "passed" the thresholds and who decides. Live pages follow in a separate stream.
- **Free tiers (option B):** Fortune and general tools stay free (signed-out users keep the full fortune reading); the four business products get a limited free tier and need a licence beyond it.
- **Gate:** 30-day trial, 1 lane, 100 plates per day. **Attendance:** free up to 5 people. **Exam:** free up to 5 candidates per session. **Crowd:** free 2 hours per device per day.
- **Approved prices (excl. 7 % VAT):** Gate 490-790 THB per lane per month; Attendance 19 THB per person per month (minimum 190); Exam 10 THB per candidate (minimum 300 per session) or 990 THB per room per month; Crowd 590 THB per device per day.
- **Not enforced yet:** the limits are not enforced in the product (membership and billing are built later); sales documents say they apply from a date to be announced, and the owner enforces them by contract.
- **Honest note:** a limit that runs on the user's device can be bypassed by someone who edits the code; the contract is what binds.
- **Grace period:** limits start 30 days after the announcement; the announcement is made at least 30 days ahead; customers can always export their data.
- **Offline licence:** a licence works offline for 14 days (planned, not built).
- **Organisation accounts (lite), planned, not built:** organisation name, billing details, admins and staff, invitations; no syncing of the customer's people data.
  - **P1 built 2026-11-14 on branch `org-p1`, OFF (not merged until CI is green, not deployed):** two off switches (Worker `ORG_ACCOUNTS`, page `LENSIQ_ORG_ACCOUNTS`), both off = no UI and every organisation route 404; organisation export for admins, always available (suspended, closed, any licence). Turning it on needs the owner's approval. PDPA §I4.
- **Plans in the database:** only Gate, Attendance, Exam (lab room) and Crowd report get back-office order plans; no online purchase.
- **Stream G built (2026-11-13, branch `accounts-g`, not merged / not deployed):** LINE Login next to Google (off until the owner sets
  the LINE channel id and secret), organisation account lite with invitations and an audit log, back-office licence orders
  (plans without prices), the 14-day offline licence window, free-tier counting on the device (not enforced), and the
  free-tier wording + 30-day notice on pricing, home and the four product pages (TH / EN / ZH). Migration 0018 (`0018_accounts.sql`).
- **Privacy contact:** a separate privacy-contact (DPO) e-mail will be added, the owner will send the address; until then documents show LINE @632yliiw (legal item L61).
- **Legal list:** L57 text approved to list as drafted (`docs/product-check/LIVE-SCAN-RESULTS.md` §7); new L60 (Claude Haiku via Google Vertex for the live label scan), L61 (privacy contact), L62 (free-tier limits).

## 1. System map

**Status legend:**
- **demo:** works end to end on the public site with demo or synthetic data, but has never run at a customer site.
- **experimental:** works, but has a known accuracy gap or is labelled preliminary.
- **scaffold:** code and tests exist, but it is not deployed.

No module is production-ready. None has completed a field pilot, and the backend has never been deployed.

| Module | What it does | Status | Main files |
|---|---|---|---|
| Exam (lab, dashboard; hall = experimental) | Flags objective proctoring signals: face count, head turn, objects, frozen feed, browser events. Evidence clips are opt-in, encrypted and auto-deleted. No emotion inference. | demo | `exam*.html`, `exam-lab.js`, `exam-hall.js`, `exam-dashboard.js`, `lensiq-exam.js`, `lensiq-exam-clip.js`, `docs/EXAM.md` |
| Gate: parking / village | Thai plate reader (finder + PP-OCRv5 Thai). A guard confirms every read. Parking fees, PromptPay QR, visitor passes. | experimental (synthetic accuracy only) | `gate*.html`, `parking.*`, `village.*`, `gate-kit.js`, `gate-rules.js`, `lensiq-plate.js`, `lensiq-promptpay.js`, `docs/GATE.md` |
| Crowd | Counts people in view and in a drawn zone. Density heatmap, peak hours, entry/exit line, marketing CSV. | experimental (accuracy preliminary; human count pending) | `crowd.*`, `lensiq-crowd.js`, `lensiq-zonecam.js`, `docs/CROWD-ACCURACY.md` |
| Medicine checker | OCR of label and registration-number candidates, Pillbox imprint candidates (US, 2020), opt-in openFDA/RxNav text lookups, verbatim sourced text only. Not a definitive pill ID. | experimental | `medicine.*`, `lensiq-med.js`, `vendor/pillbox/`, `backend/src/med.js`, `docs/MEDICINE.md` |
| Case review | Structured notes and timeline for HR/incident cases. No truthfulness or lie judgement. | demo | `case-review.*`, `lensiq-case.js` |
| Answer-sheet grader (OMR) | Printable MCQ sheets, camera scan, bubble detection, item analysis, CSV. | demo | `omr.*`, `lensiq-omr.js` |
| HR attendance | Face, PIN or QR time clock. Shifts, OT, leave, monthly summary. Readiness matrix in docs. | demo | `attendance*.js`, `lensiq-timeclock.js`, `lensiq-facevault.js`, `docs/ATTENDANCE-READINESS.md` |
| HR interview kit, team icebreaker | Candidate-first interview metrics; face-based team game. | demo | `interview*`, `hr.html`, `teamface.*` |
| Fortune suite (≈15 pages) | Face/palm reading, horoscope, tarot, I Ching, BaZi, Taksa, Lek7, numbers, feng shui, dream, zodiac, life graph. Local composer with an optional AI rewording. Hard-ban safety filter and crisis net. | demo (entertainment) | `fortune-ai.js`, `fortune-kit.js`, `*-kb.js`, page files |
| Auspicious-date planner | Good-day suggestions with an ICS export. | demo | `planner.*`, `lensiq-planner.js` |
| Lucky-colour mirror | Camera reads the dominant clothing colour and compares it with the Thai day colours. | demo | `luckycolor.*`, `lensiq-luckycolor.js` |
| Studio | Portrait outfit change (MediaPipe multiclass parser + MODNet). | demo | `studio*.js`, `studio-qa.js` |
| Photo booth / booth | ID photo with outfit; event booth with visitor count (count-only by default). | demo | `photobooth*.js`, `booth.*` |
| Store / insights / customers | People detection (YOLOX-Nano), tracking, line counts, dashboard statistics, opt-in returning-customer recognition. | demo | `store.js`, `lensiq-detect.js`, `lensiq-track.js`, `insights-*.js`, `customers.*` |
| Signage, neuro, creative | Audience estimates (age/gender opt-in), expression demo, predicted-attention map. | demo (licence flags F5) | `signage.*`, `neuro.*`, `creative*` |
| Cameras: QC, driver, checkout | Bottle inspection, eye-closure alert, barcode checkout. | demo (synthetic or public benchmarks) | `qc.js`, `driver.js`, `checkout.js` |
| Zone quick wins | Queue, tables, after-hours, bays. | demo | `queue.js`, `tables.js`, `afterhours.js`, `bays.js`, `lensiq-zones.js` |
| Converter | PDF → DOCX (browser pdf.js/docx, or server MIT engine). | demo | `converter.*`, `pdfconvert.py` |
| Solutions catalogue, one-pagers | Sector catalogue and sales sheets. | content | `solutions.*`, `docs/ONE-PAGER-*.md` |
| Members, pricing, checkout, admin | Google sign-in, freemium tiers, Opn payments, receipts and refunds, admin. All off by default. | scaffold | `account.*`, `pricing.*`, `admin.*`, `lensiq-member.js`, `backend/src/*` |
| Backend API | Cloudflare Worker + D1: fortune AI relay, analytics allowlist, billing, members, leads, retention crons, `/api/med/*`. | scaffold, never deployed | `backend/src/worker.js`, `backend/migrations/0001–0009` |
| LAN server | Optional Flask server: numbers-only hub, PDF convert, opt-in AI and try-on relays. | demo | `server.py`, `tryon.py` |

### Architecture

| Layer | What it uses |
|---|---|
| Frontend | Static multi-page site. Vanilla HTML/CSS and classic-script JS, no build step or framework. TH by default, plus EN/ZH dictionaries (`i18n/`). CSP meta on every page; service worker caches `vendor/`. |
| Hosting | GitHub Pages, deployed by Actions only after CI is green. `tools/build-site.mjs` publishes an allowlist of tracked files (no `tests/`, no `docs/`). |
| Backend | Cloudflare Worker (`lensiq-api`) with a D1 database and two crons. Written but not deployed. The optional Flask `server.py` serves LAN use. |
| Database | D1 (SQLite) for members, billing, leads and analytics aggregates. On the device: localStorage, sessionStorage and IndexedDB. |
| Auth | Google sign-in for members (off by default) and Cloudflare Turnstile on AI and checkout. No staff or organisation accounts. |
| Payments | Bank transfer only for now (owner decision 2026-11-13); the Opn (Omise) checkout scaffold is on hold, with Opn KYC pending. Gate (the car-park feature for the customer's own customers) uses a static PromptPay QR, with no automatic payment confirmation. |
| Model runtimes | All vision runs in the browser. onnxruntime-web 1.20.1 (WASM) runs YOLOX, MODNet, multiclass, PP-OCR and LPD-YuNet. TF.js 4.7 (inside face-api.js) runs the face and hand models. MediaPipe Tasks handles the selfie segmenter and hand landmarker. No GPU server. |

## 2. AI/CV models in use

| Model | Task | Size | Licence | Source | Runs | Measured accuracy |
|---|---|---|---|---|---|---|
| YOLOX-Nano 416 | person detection | 3.7 MB | Apache-2.0 | github.com/Megvii-BaseDetection/YOLOX | browser, ORT WASM | AP@0.5: 88.6% PETS09 (795 frames), 85.9% TUD, 24.4/39.0/65.0% MOT17-02/04/09 (held out) |
| COCO-SSD lite | person fallback | 18 MB | Apache-2.0 | tfjs-models coco-ssd | browser, TF.js | AP@0.5 69.1% PETS / 81.4% TUD |
| face-api tiny detector + 68 landmarks | face find and landmarks | 0.19 + 0.35 MB | MIT weights (training data academic) | vladmandic/face-api | browser, TF.js | not measured separately |
| face-api recognition (dlib ResNet) | 1:1 and 1:N face match | 6.1 MB | MIT port / CC0 weights (training data research) | as above | browser | TAR 86.5% at FAR 0.09% (thr 0.55). 1:N with 100 enrolled: 85.1% recognised, 0.79% strangers accepted (ACCURACY §2) |
| face-api age/gender | signage estimate (opt-in, **research demo only** since R16) | 0.42 MB | MIT weights; **UTKFace non-commercial** | as above | browser | ACCURACY §3 |
| face-api expression | neuro/booth/signage/photobooth (**research demo only** since R16) | 0.32 MB | MIT weights; data licence unclear | as above | browser | ACCURACY §6 |
| MediaPipe Hands (TF.js) + hand_landmarker | palm, kiosk | 3.9 + 7.5 MB | Apache-2.0 | google-ai-edge/mediapipe | browser | ACCURACY §4 |
| Selfie segmenter | booth background | 0.24 MB | Apache-2.0 | MediaPipe | browser | not measured |
| Selfie Multiclass 256 | studio parsing | 7.8 MB | Apache-2.0 | MediaPipe | browser, ORT | ACCURACY §11 |
| MODNet | matting | 25 MB | Apache-2.0 (earlier releases CC BY-NC-SA; shipped file is byte-identical to Xenova/modnet `onnx/model.onnx`, published Feb 2024, after the Jan 2022 switch to Apache-2.0; training-data question in `docs/LICENCE-REQUESTS.md` letter L) | ZHKKKe/MODNet via Xenova | browser, ORT | ACCURACY §11 |
| MobileNetV2 | checkout embedding, re-ID | 13 MB | Apache-2.0 (ImageNet) | tfjs-models | browser | not measured (§9) |
| PP-OCRv5 Thai rec (mobile) | plate and label text | 7.5 MB | Apache-2.0 | PaddleOCR | browser, ORT | Plates (synthetic, held out): exact read in 1 frame 81/140 (58%), unchanged by the R16 plate check. **Public photos (R16, 51 Wikimedia Commons photos, labels v3 confirmed by the owner 2026-11-12):** exact automatic read 7/22 (32%; 7/26 = 27% counting the 4 photos with unsure letters as misses); motorcycle plates 0/6; 4/15 exact even when the guard taps the plate. **Field:** not measured |
| LPD-YuNet (R15) | plate proposal assist | 4.1 MB | Apache-2.0 | OpenCV Zoo | browser, ORT | **Synthetic:** finder + LPD-YuNet found 136/140 plates on the held-out seed, 18–20 of 20 in each colour, motorcycle and night category. **Public photos (R16, 51 photos, labels v3 2026-11-12):** the top box is the plate on 14/32 (44%; 13/32 on labels v1). The top box scored high enough to start an auto-read on 18 of 19 plate-less photos; the R16 plate check (`LQPlate.plateGuard`) is what stops them: photos without a plate read automatically 3/19 → 0/19 (held-out 1/8 → 0/8 after w30 moved to dev; 95% interval 0–17% for 0/19, 0–32% for 0/8). **Field:** not measured. |
| Driver eye classifier (ours) | eye closed/open | < 2 KB | MIT; trained on ODC-BY data | `driver.js` | browser | ACCURACY §5 |
| Creative attention (ours) | saliency | < 1 KB | MIT | `creative-core.js` | browser | NSS 1.59 held out, MIT1003 (ACCURACY §10) |
| Claude API (optional) | rewording fortune facts | — | Anthropic commercial terms | — | server relay, consent required | not applicable |

### Licence flags that block or cloud commercial sale

- **Blocked:**
  - `faceparse-bisenet-r18-q8.onnx` (CelebAMask-HQ, non-commercial). It is git-ignored, refused by the build and off by default.
  - Open virtual try-on weights (CC BY-NC-SA). Try-on is off unless the operator attests to a commercial licence.
  - YOLOv9 weights from open-image-models (GPL-derived). Benchmark use only; never shipped. In R16 the `yolo-v9-t-384-license-plates-end2end.onnx` model (github.com/ankandrew/open-image-models; code MIT, weights licence not stated, YOLOv9 reference code GPL-3.0) was run offline, outside the repo, **only to draw candidate boxes for labelling** the real-photo set (`docs/GATE.md` §3c). Nothing from it is in the repo (`git ls-files` checked). **Owner decision 2026-11-10: not used anywhere, not even for local demos (L41); the 51-photo boxes are re-checked without it before the Thai YOLOX-nano model is measured.**
- **Unresolved, needs a legal opinion:**
  - The face-api models (F5/F6), whose training data is academic. Age/gender is trained on UTKFace, which is non-commercial.
  - These models are core to attendance, customers, booth and exam.
  - **R16:** customer mode is now the default on every host (public site included): age/gender and expression are never
    loaded unless a device switches on the labelled "Research demo" toggle; `LENSIQ_RESEARCH_DEMO = false` locks it off
    for a customer install. Detector, landmarks and recognition still run and still need the opinion.
    Open: `?faceparse=1` (BiSeNet test link in `studio.js` / `photobooth-hq.js`) is not under the lock yet; the model file
    is not in git, so the public site cannot load it.
- **Opt-in copyleft:** PyMuPDF (AGPL) and pdf2docx (GPL). Neither is installed by default.

## 3. Quality status

### Tests

| Type | Count |
|---|---|
| Unit (node:test) | 1,121 tests, all passing (R16 working tree; backend subset 135/135). R17 P5 working tree on top of P3 (`7a39bc3`): 1,223 tests, all passing (backend subset 187/187; 58 new P5 tests incl. 11 for the independent-review fixes). |
| e2e (headless Chrome) | 437 tests, all passing (macOS, on the Gate-only commit). CI on Linux passed for `70508bc`. |
| Integration | 1 file |
| Python unittest | 4 files |
| Gates | lint, typecheck, CSP, ZH/EN coverage, site check, and a mobile audit at 320/360/390 px |
| Real-phone quality (stream B, 2026-11-13) | WebKit iPhone-width flows (14), crash guard (unit 10 + e2e 5, TH/EN/ZH), memory budget per camera page (9 pages, 60 s, synthetic headless Chrome). Details and numbers: `docs/PHONE-QUALITY.md`. Real-phone checks: `docs/owner-checklists/` |
| Real-device result (field, owner-run, 2026-11-17) | New face capture on `faceread.html`: all 10 tester steps passed on a real iPhone 16 Pro (iOS 27.0.1, Safari) and a real Samsung S23 Ultra (Chrome). Pass / fail only, no distances or timings recorded. Source: owner test 2026-11-17. Log: `docs/PHONE-QUALITY.md` section 5 |
| Page speed (speed pass, 2026-11-14) | No model file before the camera opens on any page (locked e2e, 73 pages); page-weight budget per page from the measured baseline (bytes, requests); before/after on an emulated mid-range phone (CPU 4x + Fast 3G, synthetic). Details and numbers: `docs/SPEED.md` |

### CI

| Commit | CI result | Notes |
|---|---|---|
| `70508bc` | green | Last green commit. Round 15 Gate is live on Pages. Earlier green: `aaad9bf`. |
| `7fcbbd2` | red | Medicine OCR misread on Linux, which has no Arial. |
| `8b9d6aa` | red, 1/431 | Same cause as `f478547`. |
| `f478547` | red, 2/432 | On Linux the auto-detected box for "1กข 2345" cut off the leading "1". **Fixed in `70508bc`:** the box grows to the plate edge, and a "1" read as ไ/ใ, a skipped character, or ink left of the first character makes the reader ask the guard. CI passed on Linux. |

### Known bugs and limitations, ranked by risk to a paying customer

1. **No field accuracy for anything sold as a measurement:**
   - Plates are tested on synthetic scenes plus 51 public real photos (R16). Owner phone photos and a real gate: not measured.
   - Crowd counts run low on public street clips. Error is 26–59% across the whole frame. R16 test: a 640 input or 4×3 tiles cut the whole-frame error to about 7–33% on the four sparse/medium clips, but cost fps and add a few over-counts; not shipped (`docs/CROWD-ACCURACY.md` "Round 16"). In the near zone of one clip it is 1.2 people (31%). A crowd of about 300 counts 1–2 people. These figures are **preliminary**: the reference counts were made by an AI, and the human count is pending. A new "expected crowd" setting shows a warning when the count collapses.
   - Face accuracy comes from public photos. It is lower for Asian faces (about 66–76%, per the attendance readiness doc).
2. **Plate reading on real photos is weak** (R16, 51 public photos, labels v3 confirmed by the owner 2026-11-12: top box on the plate 14/32 = 44%, exact automatic read 7/22 = 32%, or 7/26 = 27% counting the 4 unsure-letter photos as misses; motorcycle plates 0/6). The R16 plate check stops non-plate boxes from being auto-read (0/19 photos without a plate, held-out 0/8, 95% interval up to 32% on the held-out half alone). The OCR, not the finder, is now the main limit. The guard confirms every read, and a tap is the fallback.
3. **The face-model licence is unresolved** (F5/F6). This could force a model swap in attendance, customers and exam.
4. **The backend has never been deployed**, so billing, members, the Thai FDA lookup and the exam relay are untested against real Cloudflare and Opn. Opn KYC is pending.
5. **All data lives in one browser per device.** There is no multi-site sync, no organisation accounts and no backup. Clearing the browser loses records.
6. **Medicine checker:**
   - No text detector.
   - No barcode reading on iOS Safari.
   - Pillbox covers US products only and is frozen in 2020.
   - Thai FDA data needs the Worker.
7. **e-Tax invoice is not built**, and gate payments are not confirmed automatically.

8. **Fortune crisis protection (2026-11-12):** keyword detection will never be complete, so every fortune page and every
   reading now shows a calm help line (1323 free 24 h, 1669 medical emergency) in the HTML, TH/EN/ZH, verified from
   official sources in `docs/CRISIS-RESOURCES.md`. Once the support card shows, that page stays in a crisis state: no
   further reading, remedy, lucky item, recommendation, lead form, share card or hook (member, future merit / straight
   mode) until reload. Remaining risks: the card and line wording still await a Thai mental-health professional (L-M14);
   1669 hours/cost and Samaritans' languages are not claimed because they could not be read on the official pages.
   Tap-to-call (owner order 2026-11-14 Part B, branch `helpline-b`, not merged): every help number is one shared
   component (`lensiq-helpline.js`): a one-row tap-to-call button (≥ 44 px) with the owner's warm 1323 wording, large
   selectable number on computers; numbers and hours re-checked on the official pages 2026-11-14 and daily by the
   "Help line re-check" workflow (outside the CI gate). 1669 hours remain unverified (not on niems.go.th). Wording: L63.
   Thai sara am (branch `thai-sara-am-safety`, 2026-11-14, not merged): ำ arriving decomposed (nikhahit + sara aa, from
   NFKC / PDF / OCR / some keyboards), with the tone mark after it, or with zero-width characters, slipped past the crisis
   net, the medicine self-harm check, the Product Check privacy guard (home addresses on live-scan text) and the fortune
   filter. All of them now match on one canonical copy (`lensiq-thai-canon.js`); locked tests
   `evals-locks/thai-sara-am.sha256` (synthetic, the review's examples in every shape): 14/20 failed on main, 20/20 pass.

### CI-only or loosened tests

- The CI-only relaxation of the medicine test (`aaad9bf`) was reverted to strict in `8b9d6aa`.
- The only CI branch left is Chrome sandbox flags (`tests/e2e/cdp.mjs`).
- CI runs e2e with `--retry=1`: one retry per failing file.
- The colour-plate e2e tests still use a tapped box. Auto-detect is now measured separately with `tools/plate-det-eval.mjs` and tested in `tests/e2e/gate-detect.e2e.mjs`, which allows the measured baseline minus 2 scenes, under the same rule on CI and locally.

## 4. Data and privacy

| Module | Personal data | Stored | Leaves the device |
|---|---|---|---|
| Attendance, customers, booth (recognition mode), teamface | Face descriptors (128-D), names or codes, punch times | IndexedDB, AES-GCM-256 encrypted with a non-extractable key (`LQVault`), with retention expiry. No face images stored. | No |
| Exam | Signal flags. Video clips only when opted in. | Clips encrypted in IndexedDB and auto-deleted. Flags kept locally. | No (relay designed, needs the Worker) |
| Gate | Plate text, times, fees, visitor names | localStorage/IndexedDB with retention and an audit log. No vehicle photos stored. | No (R16 org-accounts design would sync plates centrally — design only, `docs/ORG-ACCOUNTS-DESIGN.md`) |
| Crowd, store, queue and other zone pages, signage | Counts only. Frames stay in memory. | Local, or numbers-only through the LAN hub | Aggregate numbers only, when the hub is configured |
| Medicine | Label text typed or OCR'd | Not stored | Text only, to openFDA/RxNav/Thai FDA, after opt-in |
| Fortune | Birth data, question text | Local | Derived facts only, to Claude, when there is a server key and the user consents |
| Fortune crisis state (2026-11-12) | None: a page-level flag on the open page only (`<html data-lq-crisis>`), set when the support card shows | Not stored (gone on reload); the existing `lq-support-n` counter is unchanged | No |
| Studio / try-on | Portrait | Not stored | Photo goes to Replicate only if try-on is enabled (off by default) |
| Members / billing | Google ID, email, plan, payment reference | D1 (not deployed) | To Google and Opn |

- **Notices and consent screens that exist:**
  - `privacy.html` and `terms.html` (TH/EN/ZH), `camera-notice.html`, `gate-notice.html`;
  - exam clip consent and attendance enrolment consent;
  - the model-download notice;
  - DPIA material in `docs/pdpa/`, and counsel notes in `docs/PDPA-NOTES-FOR-COUNSEL.md`, which cover every product.
- **Legal review:** a lawyer review is planned before sale and has not happened.

## 5. Backlog (deferred, with reasons)

**Nutrition MVP (branch `nutrition-mvp`, 2026-11-13; label mode only)**
- Built: `nutrition.html` (category 5), `lensiq-nut.js` (parser, conversions, amount-eaten calculation, allergen words),
  `lensiq-nut-ui.js`, TH / EN / ZH. On the device only: no AI, no food database, no backend, nothing stored except the
  "hide calories" setting.
- Measured (synthetic only, `docs/nutrition/NUTRITION-ACCURACY.md`): parser 100 % on ideal text; on-device images 82.2 %
  exact. **Safety target missed:** silent wrong values 3.0 % [2.0–4.3] pooled, all on 4° tilted pictures (22.6 %);
  this was round 1. Round 5 (v5) met every target; independent review 2026-11-13 OK (synthetic, re-measured on the
  reviewer's own set); merged as experimental under the standing order (`docs/nutrition/NUTRITION-ACCURACY.md` "Status").
- Not built (owner decision needed): back-office basics (design N3 / N4) and USDA FDC data, which only the photo mode
  uses; the AI step `nut_label`; the barcode / Open Food Facts cross-check; the Product Check link; the food log; photo mode.
- Real-label accuracy needs the owner's 200 label photos (design §11).


**Gate**
- Real-site plate accuracy (≥100 vehicles): needs a field pilot.
- Trained Thai YOLOX-nano detector: no torch here, and the Roboflow downloads are blocked. Colab notebook and dataset list are R15 deliverables.
- Automatic PromptPay confirmation: needs a bank or Opn integration.
- Enforcing the free 30-day trial in code (today the 30 days are text only): deferred by the owner (2026-11-09) to the org-accounts and billing work, where a `gate_trial` plan with a start date can be checked on the server.
- Positioning until a Thai-trained plate detector exists: "assisted reading, the guard taps to confirm" on gate / parking / village and the one-pager, with the real-photo numbers (public dataset) beside it (owner decision 2026-11-09).

**Crowd**
- Human ground-truth count: needs two people for 1–2 hours.
- Tiled "far/dense" mode and a density-map model: need shared-code changes and a model with a clean licence. R16 measured resolution / tiling (not shipped; needs owner approval and a real-phone fps check) and listed density models with code / weights / data licences (`docs/CROWD-DENSITY-MODELS.md`); none added.

**Medicine**
- PP-OCRv5 text detector: not vendored yet.
- zxing barcode fallback for iOS: not vendored yet.
- Pharmacist-curated Thai monographs: needs a pharmacist.
- Thai FDA official API or bulk data, and a TMT licence: need permission.

**Exam**
- Blurring other seats in hall clips: costs too much fps on phones.
- Cloud upload of clips: deliberately not built.

**Attendance**
- Employee register and payroll: out of scope (HRIS).
- Field face accuracy: needs a pilot.

**Billing**
- e-Tax invoice: not built.
- Deploy and KYC: owner action.

**Face models**
- Commercial licence or legal opinion: owner and counsel.

**Booth and checkout**
- Accuracy not benchmarked: no ground-truth video, and no per-shop SKU data.

**Device adapters (heart-rate, serial, webhook)**
- Design only (`docs/DEVICE-ADAPTERS.md`).

**Round 16, owner decisions and what is still open**
- Page-status table (`docs/PAGE-STATUS.md`): approved as proposed on 2026-11-09; the category packaging is published.
- Price levels (`docs/PRICING-RESEARCH.md`, open questions 1–6): **approved 2026-11-09** (not on sale yet); on 2026-11-13 (OP-10, option B) the owner decided
  that both levels stay and are labelled "pilot price" and "regular price after the pilot thresholds are met" everywhere (see "Owner decisions 2026-11-13").
  Decided 2026-11-09: B2B prices are quoted excluding VAT ("excl. 7% VAT" on every price, now also on the live
  gate.html and exam.html in TH / EN / ZH and in BILLING-PLAN §4.1); the Gate free tier is a free 30-day trial (live
  text updated; no trial timer is enforced in code); Gate pilot targets are judged on the Wilson 95 % lower bound with
  the plain average beside it. Still open: the self-serve checkout plans on pricing.html (Plus, Creator, Business, and
  the Fortune / Retail one-pagers) stay VAT-inclusive because that is the amount actually charged; changing them
  changes what customers pay and needs a separate owner decision and a plans migration.
- `?faceparse=1` lock patch: not applied (owner decision 2026-11-09), because it would change behaviour.
- CSP `<meta>` line width on new pages: decided 2026-11-09, `tools/csp-meta.mjs` writes the policy across several
  lines on every page; no format-check exemption.
- Org accounts (item 4): approve the design and the PDPA impact before any code; counsel reviews §9–10.
- `?faceparse=1` lock (patch prepared).

**Owner and outside actions**
- Lawyer review, Cloudflare deploy, Opn KYC, field pilots, native-speaker review.

**Round 17: Product Check + AI Gateway (`docs/PRODUCT-CHECK-DESIGN.md`)**
- Design approved by the owner on 2026-11-09: "we are not charging yet, so build everything fully now for testing; legal
  review happens before we start charging". All phases P0–P9 are built to completion, each with a fixed test set, an
  independent reviewer and real numbers. Org accounts P1–P3 follow after Product Check is complete.
- Owner decisions (design §15): PC-D1 image-mode exception to "derived facts only" approved for Product Check only;
  PC-D2 all AI providers enabled in every build (Chinese providers and OpenRouter included), admin can switch any off,
  consent names the provider and processing country, eval covers all providers; PC-D9 image mode after one consent per
  user with "remember my choice" and withdraw at any time, text only stays a choice and the fallback, crop only, face
  blocks the upload; PC-D3 to PC-D8 and PC-D10 as recommended. Food rules move to the 2569 notice in P1. Thai FDA web
  service used for testing now; permission letter drafted.
- P0 done (docs only): decisions recorded, `docs/legal/FDA-PERMISSION-REQUEST-TH.md` and
  `docs/legal/WHO-PERMISSION-REQUEST.md` drafted, counsel notes in `docs/PDPA-NOTES-FOR-COUNSEL.md` F1, legal-review
  running list in §8 below.
- P1 done (`51788d7`): rule list updated to the 2569 notice (`docs/product-check/RULES.md`, 49 rules); 534 label texts
  (two AI labellers, kappa 0.915, 59 disagreements pending pharmacist); public photo set 281 images (Open Food Facts,
  local only; 66 images with any part of a person removed by hand). Source: public dataset.
- P3 done: `lensiq-claims.js` rule engine, tuned on dev only; held-out (264 texts, public dataset, AI labels):
  precision 91.9 %, recall **65.5 % (target 80 %, not met)**, 3.3 false flags per 100 compliant texts (target ≤ 5, met).
  Independent reviewer reproduced every number. Recall options for the owner: the opt-in LLM classifier (§5.2, P7)
  and/or a larger labelled set with a new unseen split; pharmacist adjudication still pending.
- P5 done (`13814a8`): AI Gateway core, see `docs/AI-GATEWAY.md`. Reviewer re-measured unit 1,212 / backend 176 and
  found 9 issues (budget overshoot on settle, fortune retries, consent text for every provider, lint guard on SDK
  imports, …); all fixed with tests (unit 1,223, backend 187). Only the Anthropic adapter so far (others in P6).
- P2 done: "Product check" tab in `medicine.html` (on-device OCR PP-OCRv5, barcode, registration-number formats,
  quality hints, face check), `docs/product-check/P2-RESULTS.md`. Synthetic labels 94.9 % character accuracy (rotated
  set tuned on itself, optimistic; held-out rotated 97.7 %, easier labels); public photo set (281, Open Food Facts):
  brand/name token found 47.0 %. Face check at 0.3 + tiles flags 60.4 % of clean packs; owner decision 2026-11-10:
  **blur detected faces before any upload instead of blocking**, setting chosen from measured readability and missed
  real faces (built next). Vietnamese tone marks: known limit, AI step handles them for now. Not measured on a phone yet.
- P7 done: `pc_fields`, `pc_claims`, `pc_translate` through the gateway (off, budget 0 on a new install); one consent
  screen naming provider, model and country per feature; text only by default, photo mode after one consent with
  "remember", faces blurred and previewed every time; mandatory preview of the exact text before any send; AI receives
  only text that came from OCR of the label (owner decision (b), client-enforced); dispensing labels never go to AI
  (default "off"); maker phones and e-mails kept. Patient-name guard, independent fresh sets (synthetic): v1 60.6 %,
  v2 78.8 %, v3 76.0 %, v4 73.2 %, **v5 62.0 % [52.2–70.9]** (latest, harder non-Thai formats); target 99 % not met,
  so the safeguard is layered (`docs/product-check/P7-RESULTS.md` §3.2c lists the gaps). P8 tools ready; OpenRouter
  403 "key limit" now raises an owner alert instead of reading as a content refusal.
- P7 product-label evidence filter, **measured independently; owner decision ก (2026-11-10)**: keep the filter, add
  on-screen guidance when a capture is refused for lack of evidence (photograph the side with the registration number
  or the ingredients list, or scan the barcode), fix the misclassified cases, commit with AI off and budget 0.
  Official figures (independent agent, locked synthetic set sha256 `470d3e7b…`, scored once): personal-data items
  reaching the AI **0/260** in text and in image mode (languages measured, synthetic: Thai 78, English 79, Chinese 63, Japanese 28, Korean 12 items; not a claim for Japanese / Korean names without a cue word, which still reach the AI on the JA / KO hold-outs, `docs/product-check/PC-JK-RESULTS.md`) (target 0: met); real product labels refused **69/360 = 19.2 %**
  (target < 5 %: **not met**): clean 12.5 %, low-quality OCR 22.5 %, Thai 25.0 %, foreign 16.7 %, with barcode /
  registration facts 5.0 %, without 28.2 %, front panel 38.9 %, short capture 28.9 %, long 7.8 %, back 1.1 %. 61 of
  the 69 had no evidence (front panels, 2–4 lines); 8 were misclassified and are fixed. After the fixes, on the same
  **spent** set (not an independent figure): 0/260 and 61/360 = 16.9 %. Product Check AI therefore needs the side of
  the pack with the registration number, the ingredients or the barcode; it is not sold as "works on any photo".
  Option ข is not built (own commit, new locked set). Details: `docs/product-check/P7-RESULTS.md` §3.7.
- Stream F (branch `pc-f`, 2026-11-13, not merged): Japanese / Korean name guard (fresh independent hold-out, synthetic:
  values to AI text 13 → 7, image 13 → 6, one-tap 2 → 2; cued recall 0.15 → 0.83; target 0 / 0.90 **missed, owner decision**),
  P9 recall 0.741 → 0.907 / precision 0.971 on a fresh independent hold-out (targets met; card figure unchanged pending the
  owner), live-scan progressive checklist (latency not measured: loaded machine), adverts scoped-AI plan (no spend).
  `docs/product-check/PC-F-RESULTS.md`, `ADVERT-AI-SCOPED-EVAL.md`.
- Stream F2 (branch `pc-f2`, not merged): guard now linear time (8,000-character phone line: minutes → ~0.05 s, same answers;
  locked relative test); latency harness wait bug fixed and re-locked (not run: machine loaded); names without a field word on a
  fresh independent hold-out 3 (synthetic): leaks to AI text 61 → 55, image 57 → 50, one-tap 48 → 26; target 0 still missed,
  bare names on packs need a non-rule control (owner decision 1). `PC-F-RESULTS.md` §7.
- P7 product-label evidence filter (owner decision 2026-11-10, option 1), the rule and its dev figures:
  One decision for text and image mode (`LQPCGuard.aiGate`): AI only when the capture shows product-label evidence (a
  registration-number shape, a decoded barcode, or two label cue types), no personal-document sign and is not a
  dispensing label; otherwise no consent screen, no request, a TH / EN / ZH message, on-device results stay. The Worker
  repeats the text check. Dev numbers only (synthetic, tuned on): non-product documents refused 174/174, dispensing
  labels 42/42 (Taiwan clinic and Shanghai outpatient added), product labels refused 14/335 = 4.2 % (low-quality OCR
  5.2 %). Rule: `docs/product-check/P7-RESULTS.md` §3.4; the independent measurement is in the item above.
- P7 follow-ups (owner decisions 2026-11-10; not committed): (1) the secrets test scans git-tracked files only and
  asserts that `backend/.dev.vars` is git-ignored; (2) eval bypass for local evaluation only: with `AI_EVAL_LOCAL=1`,
  a localhost request URL (local `wrangler dev`) and a localhost Origin the Worker skips the product-label filter (never the name guard or the dispensing refusal),
  with tests proving it cannot be on in a deployed Worker (`docs/AI-GATEWAY.md` §10a); (3) advert impact measured, not
  built (source: public dataset, AI-labelled): 6.1 % of the P3 held-out claim texts pass the filter (16/264) and 2.1 %
  of the violating ones (3/141), so adverts get the on-device rules only (held-out recall 65.9 % on the refused texts,
  target 80 %). AI recall on full labels is not measured (needs a full-label set and a paid run). Proposal for an
  "advert" capture type, design only: `docs/product-check/ADVERT-CAPTURE-PROPOSAL.md`.
- Exam face engine switched to MediaPipe Face Landmarker (Apache-2.0, facial-movement model removed from the bundle),
  owner decision 2026-11-10; face-api.js stays in the repo behind the research-demo switch and is never loaded by a
  customer Exam build (e2e-checked). Held-out (public dataset Open Images V7 + synthetic; `docs/exam/FACE-ENGINE-RESULTS.md`):
  one face 22/26 both, low light 61.5 → 76.9 %, mask 53.8 → 65.4 %, no false face 0/37 both, count 67.1 → 70.3 %,
  about 4.5x faster. Head turn: synthetic renders only (favour the new engine) — not a claim until measured on real
  video in the pilot. Face signals switch off only when the detector really cannot run (some browsers without GL);
  the pilot checks it on each lab computer. Independent review (2 parts) passed; face images deleted after the eval.
  L23: Exam resolved; Attendance, customers and booth still open (`docs/ATTENDANCE-READINESS.md` Part B).
- Exam follow-ups (owner decision 2026-11-10; `docs/exam/FACE-ENGINE-RESULTS.md` §6 – §7; public dataset Open Images V7,
  not exam footage). **Hall mode is marked "experimental, not on sale yet"** on the page, landing page, category page,
  catalogue, one-pagers and sales packages (TH / EN / ZH); lab mode stays pilot-ready. Small faces (24 – 48 px) in a
  1,280 × 720 view, held-out n = 195: current engine 0 %; full-range detector whole frame 14.4 %; full-range on 3 × 3
  tiles 62.6 % but 0.40 false boxes per frame and 2.2 fps on an emulated mid-range laptop (M1 throttled 4×; 4.8 fps
  unthrottled). Against the fixed rule (≤ 0.05 false positives per frame and ≥ 5 fps): the Face Landmarker variants
  pass both limits **but find 0 % of these faces**; every option that finds small faces fails the false-positive limit
  and the tiled ones also the fps limit. The rule's pick (numFaces 8 @0.5) came from an fps tie-break inside the timing
  noise and is the current engine, so the issue is not fixed, nothing new is switched on, and no page loads the
  full-range model. Lab "more than one person": a person count
  from the COCO-SSD inference the page already runs, used only while a face is seen: held-out recall 9.6 % → 28.8 %
  (n = 52), false alarms 0 / 17; the invigilator-facing pages (landing claim list, dashboard), the one-pagers and the pilot kit state 28.8 % (15 / 52)
  and that the signal is an aid, not complete detection; the candidate notice says what is checked and carries no rate;
  ≥ 90 % stays as the bar for ever claiming "detects a second person" (the pilot reports the measured rate); hall text
  says "the number of cameras depends on room size (see guide)" instead of "1 – 3 devices" (owner decisions 2026-11-10). Owner decisions 2026-11-10: the 15.5 MiB of measurement-only vendor files (second
  MediaPipe bundle 1.2.2 + full-range model, both Apache-2.0) are **out of the repo**, in
  `~/LENSIQ-field/evals/exam-followups/vendor/` (sha256 and licences in §7.3; the eval tool takes `--vendor` /
  `LQ_EXAM_EVAL_VENDOR`); the pilot kit leads with Mode B and accepts that Mode B has no live view on another machine;
  the hall "count faces (experimental)" option stays with its label. Hall camera placement guide (face ≥ 48 px wide;
  **a calculation, not a measurement**) is in `docs/EXAM.md`; the owner tests it with a 4K webcam in a real room. The
  hall setup check is built (separate commit): `exam-hall.html` asks the camera for 3,840 × 2,160 → 1,920 × 1,080 →
  1,280 × 720, shows the size received, and before monitoring shows each measured face's width in px, the smallest one,
  a warning under 48 px and "N people seen, M faces measured" (never OK with no face, more people than faces, or before the people count exists; the check measures at most 16
  faces at a time and says so; a 47.9 px face reads 47 px and warns; a chosen camera is tried at all three sizes before
  another camera; no clip is recorded where no ≤ 1,280 px copy can be made; a warning when saved seats were drawn on
  another frame shape; raising the face limit from 8 to 16 cost no time and found no more faces in a synthetic 4K test); loop
  speed on the development machine, headless: 4.95 → 4.95 loops per second at 4K, tiles 3.71 → 3.70, tiles + clip
  inconclusive (machine under other load); table in `docs/EXAM.md`; field: not measured. Process limits of this round (held-out tables printed on every
  run, order not provable from git) are stated in §7.
- P4 done: official lookups through the Worker (Thai FDA web service, testing only; openFDA, DailyMed, RxNav, HSA;
  Safety Gate and RASFF testing only, off in customer builds), on-device TMT 2563 (CC BY) + NLEM 2567 + curated Thai
  alert list + Health Canada recalls, all as small sharded static files (free Workers plan); risk-signal card with the P3
  over-claim signals; one batch request per tap, sent only after the tap with a notice naming every source and country.
  Numbers (`docs/product-check/P4-RESULTS.md`): TMT held-out OCR 92.7 % hit / 1.3 % wrong (public + synthetic), not-found
  0/45, live sources 25/25, source down 8/8 "could not check"; non-drug texts matched to a brand 6.5 % (target ≤ 5 %,
  **not met**). Heap on an emulated mid-range phone 34 MB → 1.2 MB. Independent review split by source (5 parts): first
  pass found 1 blocker (HTTP 200 error page read as "not in register"), fixed; second pass all 5 parts pass, 17
  should-fixes applied. Open: NLEM Gazette cross-check (L32), ≥ 75 warned-product photos for the key safety metric.
- P6 done (`5021a1d`): adapters for Gemini, OpenAI, Qwen, DeepSeek, z.ai, Kimi, OpenRouter (plain REST, mocked tests);
  reviewer re-measured, 8 findings fixed. Gemini held out of every Product Check default chain pending the 18+ question.
- Face check "block" → "blur" (owner decision 2026-11-10): every detected face is blurred (irreversible pixelation) before
  any upload; the user sees the blurred preview and confirms; a detector that cannot run means text only. Setting picked
  by a fixed rule (label readable ≥ 90 % on dev, then fewest missed faces): BlazeFace 3×3 tiles, 0.5, pad 0.15. Public
  datasets (Open Images V7 faces CC BY 2.0; Open Food Facts packs): fresh unseen set label readable 90.1 % [82.7–94.5],
  real faces left unblurred 34.7 % [29.3–40.5] (faces < 40 px mostly missed; close-ups 7 / 25 missed). Reviewer found
  the earlier held-out numbers optimistic; fresh numbers are the ones to quote. YuNet rejected (WIDER FACE training data
  is CC BY-NC-ND). Fresh face images deleted 2026-11-10 06:09 after the eval (manifest kept). `docs/product-check/FACE-BLUR-RESULTS.md`.
- Hosting decision (owner, 2026-11-10): no Cloudflare Workers Paid plan yet. Large lookup data (Health Canada drug
  file, TMT index) is pre-processed offline into small sharded files loaded on demand, so the free plan works. Workers
  Paid (~USD 5/month) is turned on at launch, for org accounts and backups.
- `docs/LICENCE-REQUESTS.md` (2026-11-10): 18 licence-limited items, 15 draft letters (A–P, K withdrawn) for the owner
  to send; top 3: face-api.js author (Exam, Attendance), dlib recognition data (Attendance), THIS/TMT. Nothing sent.
- New feature designs approved 2026-11-10 (`docs/NUTRITION-DESIGN.md`, `TRYON-DESIGN.md`, `MERIT-DESIGN.md`,
  `STYLE-DESIGN.md`): MVP first, built after Product Check and LICENCE-REQUESTS, in the order Nutrition, Try-On, Merit,
  Style, then org accounts P1–P3. Back-office phase 1 uses the platform admin login (BO-1). Thai plate model (YOLOX-nano)
  is integrated as soon as the owner delivers the ONNX file; YOLOv9 not used (L41).
- Drug data (owner request 2026-11-10): `docs/product-check/DRUG-DATA-SOURCES.md` (24 sources). TMT 2563 snapshot on
  data.go.th is CC BY and is used; the current TMT release (this.or.th, catalogue label "Open Data Common", login) has
  no stated licence, so it stays out until THIS gives written permission (L29). Letter to the UBU Faculty of
  Pharmaceutical Sciences drafted: `docs/legal/UBU-PHARMACY-COLLAB-TH.md` (not sent).

## 6. Delivery facts

| Round | Commit | Main outcome |
|---|---|---|
| 0 | `67d0fbe`–`4c842a4` | Initial CV platform, face reading, fortune suite |
| 1–2 | `7239e4e`–`afd677c` | Fortune AI layer, multi-camera, studio editor, PDPA fixes |
| 3 | `f862def` | Commercial studio parser, camera benchmarks, TH/ZH i18n, CSP, CI |
| 4 | `5e9526f` | YOLOX-Nano detector, measured accuracy, self-hosted fonts |
| 5 | `b68d97b` | Calibrated face matching, QC robustness, driver eye classifier |
| 6 | `6360fe2` | Grounded AI fortune, studio fixes |
| 7 | `4031ce4` | Nav and English, Creative Lab, HR interview kit, Cloudflare backend scaffold |
| 8 | `0448e6f` | Backend hardening, interview metrics |
| 9 | `e770bc2` | Google member sign-in, freemium, on-site accuracy checks |
| 10 | `b8956a6` | Billing, Thai pricing, receipts and refunds, 4-product split |
| 11 | `6fe450a` | Atomic fulfilment, re-auth, crisis card |
| 12 | `8d2ebdc` | Fortune harsh-content filter, subscription race fixes |
| 13 | `551a989` | Exam, HR attendance, Gate (plates + PromptPay), sector catalogue |
| 14 | `7fcbbd2` | Crowd, exam clip, case review, medicine, OMR, planner, lucky colour |
| 14 fixes | `aaad9bf`, `8b9d6aa`, `f478547` | Strict OCR tests, leading-digit safety net, field-pilot kit |
| 15 | `70508bc`, `41dc0b7` | Gate: plate finder for every colour, motorcycles and night, plus the leading-digit fix. Crowd: dense-crowd warning, preliminary error on 6 public clips, and a human counting sheet. Credits file, Colab training notebook, dataset list. |
| 16 | `d039058` … `7c47eba` + packaging + pricing | Customer mode by default + research-demo toggle; Gate plate check (0/19 plate-less photos auto-read on 51 public photos) and owner photo tool; claims with n and source everywhere; crowd resolution/tiling test; org-accounts design; pilot kits; Wilson rule; multi-line CSP; 7 category pages + page-status table; pricing draft and four one-pagers (excl. VAT). |
| 17 (in progress) | `6634a7d` (design) + P0 docs | Product Check + AI Gateway design approved 2026-11-09 (PC-D1–D10 recorded); Thai FDA and WHO permission requests drafted; legal-review running list (§8). P1–P9 to follow. |

**Size**
- 64 HTML pages and 36 commits.
- About 105,800 lines of first-party JS/MJS, excluding `vendor/` and tests; this includes the i18n dictionaries.
- About 42,400 lines of tests.
- Shipped models total about 120 MB.

**Largest files (lines)**
- `fortune-ai.js` 4,331
- `faceread-kb.js` 2,933
- `palm-kb.js` 2,381
- `studio-core.js` 2,237
- `palm.js` 1,993
- `i18n/en-rt-fortune.js` 1,991
- `store.js` 1,847
- `faceread.js` 1,704
- `qc.js` 1,676

### Admin first-run setup and custom-domain readiness (2026-11-11)

- Built: first-time setup on the admin page (setup code, user name, password, then 2-step verification with a QR
  code drawn on the device, then ten one-time recovery codes); sign-in with a 6-digit code or a recovery code; plain
  Thai / English / Chinese messages for every refusal; session mode chosen automatically (developer override behind
  a flag); recovery codes in the backend (migration 0011, hashes only). Docs: `docs/DEPLOY.md` (last section).
- Tests (source: synthetic, local): 12 backend tests for setup refusals and recovery codes (backend 282 / 282); 7 fixed checks of the
  owner screens and the custom-domain configuration; a browser test of the whole flow against the real Worker code
  on an in-memory database (7 checks, phone widths 320 / 360 / 390, English and Chinese).
- Independent security review before deploy: no way round the second step found; three should-fix items fixed with
  tests (2-step never left on without codes when the table is missing and `/health/deep` reports it; one code signs
  in once also over the sign-in write ceiling; no dead end when the QR step fails). Open note: recovery codes are
  stored as plain SHA-256 of 50 random bits (see `docs/DEPLOY.md`).
- Custom domain: prepared as a configuration change, not done. Steps for a subdomain of an existing domain and for
  a new domain are in `docs/CUSTOM-DOMAIN.md`. DNS, domains and GitHub Pages settings are the owner's steps.
- Deferred: the tabs inside the back office (AI settings, AI Gateway provider table, billing, members) still show
  installer wording in five places (for example the command that sets a provider key) and are Thai only apart from
  the AI Gateway tab. They are replaced by the admin-panel key management that is next in the queue.

### Admin key management (2026-11-11)

- Built: AI provider keys set, replaced, tested and removed from the admin panel; write-only (last 4 only);
  envelope-encrypted under `SECRETS_KEK`; panel key before the Worker secret; password + fresh 6-digit code per change;
  audit with provider and last 4; spend per provider; TH / EN / ZH; phone widths. Installer wording removed from the
  back-office tabs. Details: `docs/AI-GATEWAY.md` §3c.
- Tests (synthetic, local): fixed set K1–K10 (11 tests), 3 wording / text checks, 4 browser checks.

## 7. Top 5 recommendations for sellability

1. **Run one paid-shaped field pilot per lead product, with human ground truth** (Gate at one car park, Attendance at one office, Crowd at one event). Use the existing `docs/FIELD-PILOT.md` kit. Every accuracy claim is currently synthetic or comes from public datasets; real numbers are the main thing a buyer will ask for. **Effort: M.**
2. **Resolve the face-model licence (F5/F6).** Get a legal opinion now, and in parallel price a commercially licensed face SDK as a drop-in behind the existing `LQVault` and matcher interface. It is a single dependency that four products rely on. **Effort: M** (opinion S, swap M–L).
3. **Deploy the backend to a staging Cloudflare account and finish Opn KYC.** Without that, nothing can be sold online, and medicine (Thai FDA) and exam relay stay partial. **Effort: S–M.**
4. **Add organisation accounts with sync and backup** (R16: design and PDPA impact written, `docs/ORG-ACCOUNTS-DESIGN.md`; waiting for approval) for business products (attendance, gate, exam), replacing the one-browser-per-device data model. B2B buyers expect multi-device access, admin roles and data export. **Effort: L.**
5. **Organise by category.** Owner decision 2026-11-08, replacing "lead products plus add-ons": seven work categories, listed in `CLAUDE.md`. Every page stays and every category keeps being developed. Each category gets a landing page showing status and measured accuracy with its source. Exam, Gate and Crowd come first for pilots and sales materials. Age/gender and expression are off by default in customer builds. **Effort: S–M** (R16: customer mode done; category pages and status table prepared, waiting for approval).

## 8. Legal review before charging (running list)

Owner rule (2026-11-09): LENSIQ is not charging yet, so features are built fully for testing; **every item below must be
reviewed by counsel (or answered by the data owner) before charging starts.** Items are added each round and never
removed; a closed item keeps its row with the answer and date. Not legal advice. Detail for counsel:
`docs/PDPA-NOTES-FOR-COUNSEL.md` (F1 for Product Check), `docs/LEGAL-REVIEW-PACK.md`.

| # | Item | Why | Where in code / docs | Status | Added |
|---|---|---|---|---|---|
| L1 | Anthropic API terms | Commercial use, 30-day retention, processing in the US / global routing (no Asia option); DPA needed? Already used by fortune | `backend/src/fortune.js`; AI Gateway adapter (P5); design §11 | open | 2026-11-09 |
| L2 | Google Gemini API terms | **Paid tier only**: the free tier may train on inputs and is not allowed; users 18+; no data residency | `backend/src/ai/adapters/gemini.js` (P6; free-tier key refused, admin note); `docs/AI-GATEWAY.md` §3, §3b; design §10.2, §11 | open | 2026-11-09 |
| L3 | OpenAI API terms | Up to 30 days of abuse logs; storage-only residency, processing elsewhere | `backend/src/ai/adapters/openai.js` (P6); `docs/AI-GATEWAY.md` §3b; design §11 | open | 2026-11-09 |
| L4 | Alibaba Model Studio (Qwen) terms | "International" deployment scope not defined; retention period not stated; Thailand sign-up not verified | `backend/src/ai/adapters/dashscope.js` (P6; Singapore workspace endpoint); `docs/AI-GATEWAY.md` §3a, §3b; design §11 | open | 2026-11-09 |
| L5 | DeepSeek terms | Privacy policy: data **stored in the PRC and may be used for training**; API terms silent; PRC law. Enabled now by owner decision PC-D2; highest PDPA risk | `backend/src/ai/adapters/deepseek.js` (P6; consent text in `adapters/index.js`); `docs/AI-GATEWAY.md` §3b; design §10.2, §11; counsel notes F1 | open | 2026-11-09 |
| L6 | z.ai (Zhipu) terms | DPA says content is not stored; Singapore; Thailand sign-up and token pricing not verified | `backend/src/ai/adapters/zai.js` (P6); `docs/AI-GATEWAY.md` §3b; design §11 | open | 2026-11-09 |
| L7 | Kimi (Moonshot) terms | Processing region and prices not verified; zero-retention only on an enterprise option | `backend/src/ai/adapters/kimi.js` (P6; price unverified, conservative budget); `docs/AI-GATEWAY.md` §3b; design §11 | open | 2026-11-09 |
| L8 | OpenRouter terms | Adds a **second processor** between LENSIQ and the model provider; `zdr:true` and `data_collection:"deny"` forced, routed provider varies | `backend/src/ai/adapters/openrouter.js` (P6; forced zdr / deny / max_price); `docs/AI-GATEWAY.md` §3, §3b; design §10.3, §11 | open | 2026-11-09 |
| L9 | Cross-border processing (US, Singapore, China) | Product crops and OCR text leave Thailand; PDPA s.28–29 mechanism per country; is consent naming provider and country enough? | design §8.2, §10.6, §11; counsel notes F1 | open | 2026-11-09 |
| L10 | Image-mode exception to "only derived facts are sent" (PC-D1) | A product crop is more than a derived fact: hand in frame, prescription label with a patient name | design §8.2; face gate and patient-name guard (P7) | open | 2026-11-09 |
| L11 | AI consent texts TH / EN / ZH incl. "remember my choice" and withdraw (PC-D9) | Consent must be specific and as easy to withdraw as to give (s.19); remembered consent must not cover a provider or country not shown | design §8.2, §10.6; `medicine.html`, `i18n/en-med.js`, `i18n/zh-med.js`; `docs/pdpa/consent-texts.md` (P7) | open | 2026-11-09 |
| L12 | Privacy notice and terms: AI providers as recipients | `privacy.html` / `terms.html` must list the AI providers, countries and retention once Product Check is public | `privacy.html`, `terms.html` (TH / EN / ZH) | open | 2026-11-09 |
| L13 | Thai FDA web-service reuse (`WS_LICENSE_SEARCH`) | No licence stated ("License not specified"); used for testing now by owner decision; written permission needed before charging; natural-person licensee names / addresses dropped | `backend/src/med.js` (P4); design §4.1; **letter drafted** `docs/legal/FDA-PERMISSION-REQUEST-TH.md` (not sent) | open (letter drafted) | 2026-11-09 |
| L14 | WHO Medical Product Alerts (and WHO INN / ATC) | CC BY-NC-SA 3.0 IGO: commercial use needs permission; INN and ATC have their own terms | design §4.5; **email drafted** `docs/legal/WHO-PERMISSION-REQUEST.md` (not sent) | open (email drafted) | 2026-11-09 |
| L15 | Share-alike data: ChEMBL (CC BY-SA 3.0), Open Food Facts / Open Beauty Facts (ODbL, CC BY-SA images) (PC-D10) | Share-alike on derived data; kept in a separate cache, never merged or shipped in `vendor/`; confirm this is enough | design §4.5, §7 | open | 2026-11-09 |
| L16 | EU Safety Gate licence | CC0 1.0 reported by a secondary source only; confirm on data.europa.eu. Also RASFF registration, MHRA OGL per item, HSA / Singapore Open Data Licence attribution, openFDA / Health Canada no-endorsement wording | design §4.2–4.4, §4.6 | open | 2026-11-09 |
| L17 | Over-claim flag wording and defamation risk for brands | Do the food / cosmetic / supplement advert rules apply to packs and online listings? Wording "risk signal under <rule>" must not defame a legitimate brand | `lensiq-claims.js` (P3); design §5, §14 PR3 | open | 2026-11-09 |
| L18 | Curated Thai alert list from FDA press releases | Fact-only table built by hand from press releases; no copying of text or images; copyright in facts | `vendor/pc-alerts/th.json` (P4); design §6.2 | open | 2026-11-09 |
| L19 | Reference-image library copyright | Embeddings from LENSIQ's own photos of retail packs (Thai Copyright Act s.32–33); manufacturer licences preferred; no third-party images collected before the answer (PC-D7) | design §6.3; tooling in P9 | open | 2026-11-09 |
| L20 | Sourcing photos of illegal / warned products for the test set | Buying or photographing listed products lawfully (≥ 75 needed for the 5 % bound) | design §9.1, §13 | open | 2026-11-09 |
| L21 | Medical-device software classification of Product Check | Does reading labels and checking registrations make LENSIQ medical-device software under Thai law or the EU MDR? | design §15 Q8; `docs/MEDICINE.md` "Regulatory positioning" | open | 2026-11-09 |
| L22 | Organisation accounts: 16 counsel questions | LENSIQ becomes a processor (s.40) and transfers data abroad once sync is on; DPA template; DPIA R38–R47 | `docs/ORG-ACCOUNTS-DESIGN.md` §9–10; counsel notes E3 | open | 2026-11-09 (raised R16) |
| L23 | Face model licences F5 / F6 | face-api age/gender trained on UTKFace (non-commercial), expression data licence unclear; detector, landmarks and recognition also need an opinion. Exam is out of scope since 2026-11-10 (MediaPipe Face Landmarker + COCO-SSD, Apache-2.0; face-api.js only in the research demo) | §2 above; §5 "L23: Exam resolved"; `LICENSES/THIRD_PARTY.md`; `docs/LEGAL-REVIEW-PACK.md` §4 | resolved for Exam (2026-11-10); open for Attendance face mode, Customers, Booth and the other pages that load face-api.js; also open: the age/gender and expression weight files are still shipped (locked off) in a customer bundle (`docs/LEGAL-PACKET.md` §9.1) | 2026-11-09 (raised earlier) |
| L24 | Gate signage and privacy notice | Sign wording, legal basis (s.24(5) / s.24(3)) and retention for plates; owner photos of public streets for testing | `gate-notice.html`; `docs/GATE.md` §5; counsel notes B3, E2 | open | 2026-11-09 (raised R13–R16) |
| L25 | Pricing terms and VAT | B2B prices excl. 7 % VAT vs VAT-inclusive self-serve plans; Gate 30-day trial wording (not enforced in code); refund and contract terms | `docs/PRICING-RESEARCH.md`, `docs/BILLING-PLAN.md` §4.1, `pricing.html`, `terms.html`; `docs/LEGAL-REVIEW-PACK.md` §3.2–3.5 | open | 2026-11-09 (raised R16) |
| L26 | Public procurement fit | Specific-method threshold, VAT inside the threshold, multi-year contracts, no splitting, e-GP / SME registration | `docs/SALES-PACKAGES.md` A.5, C1–C3 | open | 2026-11-09 |
| L27 | TOR wording vendor-neutral | The Thai / English TOR text must not lock in a brand | `docs/SALES-PACKAGES.md` A.6, C4 | open | 2026-11-09 |
| L28 | Partner agreement | Reseller vs agent, VAT on the revenue share, withholding tax, liability, DPA with partners | `docs/SALES-PACKAGES.md` B, C5–C6 | open | 2026-11-09 |
| L29 | TMT / TTMT current release files (THIS / สมสท.) | No licence on the pages; "สงวนลิขสิทธิ์" footer; login; HSRI catalogue label "Open Data Common" undefined. Written permission for commercial use and redistribution of derived tables needed before charging; is TMT a s.7(5) state compilation? Checked 2026-11-10 on data.go.th: the newest release (2568) is catalogued as "Open Data Common", not CC BY, so the 2563 CC BY snapshot stays in use until permission; | `docs/product-check/DRUG-DATA-SOURCES.md` S1, S3 | open | 2026-11-10 |
| L30 | TMT 2020-02-17 snapshot under CC BY | CC BY version not stated on data.go.th; does CC BY on the old release cover our derived table, and may it be mixed with later (unlicensed) releases? Six-year-old data shown to users needs a "data as of" label | S2 | open | 2026-11-10 |
| L31 | data.go.th "Open Data Common" and "License not specified" datasets (Thai FDA licensee lists, DTAM herbal codes and herbal NLEM structure) | The label has no definition in any Thai CKAN licence list; ask DGA / the data owner what it permits | S14, S16 | open | 2026-11-10 |
| L32 | NLEM via the Royal Gazette and the MIT thai-nlem-api CSV | Confirm s.7(3) / s.7(5) covers our own table of the announcement; the CSV's origin is not stated, so verify against the Gazette | S4, S5 | open | 2026-11-10 |
| L33 | RxNav: no RxClass without UMLS; DailyMed label text | RxClass carries SNOMED CT; DailyMed text belongs to labellers, so store derived facts and link out only | S8–S11 | open | 2026-11-10 |
| L34 | Thai traditional medicine knowledge (national formulas, Positive List) | DTAM CSVs are CC BY-NC; national formulas are protected under the TTM Knowledge Protection Act B.E. 2542; may we show formula names or herbal Positive List facts rebuilt from MoPH announcements? | S17, S18 | open | 2026-11-10 |
| L35 | Thai Herbal Pharmacopoeia (DMSc) | Copyright notice; no reuse licence; ask DMSc before using monograph content | S19 | open | 2026-11-10 |
| L36 | University herbal databases and the UBU collaboration | No open licence; a collaboration agreement (data rights, credit, publication, no personal data) is needed before using any faculty data or pharmacist labels commercially | S20; `docs/legal/UBU-PHARMACY-COLLAB-TH.md` (not sent) | open (letter drafted) | 2026-11-10 |
| L37 | icdevelop/thai-pharma-kb | HAI-DEF terms applied to a dataset (pass-on restrictions, Notice file); TMT rights not cleared; `ingredient_kb.jsonl` is AI-generated. Not used: record the decision | S12, S13 | closed: not used (2026-11-10) | 2026-11-10 |
| L38 | DrugBank and WHO ATC/DDD | Non-commercial / no commercial copying; not used. If ever needed: DrugBank commercial licence, WHO CC permission | S21, S22 | open (not used) | 2026-11-10 |
| L39 | Face-blur image mode safeguard | The on-device detector leaves about a third of real faces unblurred (mostly small ones, some close-ups); a picture with a missed face can be sent after the user sees the blurred preview and presses "Use this picture". Is preview + confirmation adequate (s.6 personal data), or should image mode default to a smaller crop / text only? | `lensiq-pc*.js` `prepareUpload`; `docs/product-check/FACE-BLUR-RESULTS.md` | open | 2026-11-10 |
| L40 | Public face images used for measurement only | Open Images V7 (images CC BY 2.0 per image, boxes CC BY 4.0), stored outside the repo, never shipped or used for training; fresh set deleted after the eval, builder set kept pending the owner. Confirm local evaluation use and attribution are sufficient | `~/LENSIQ-field/face-blur/` (manifest + CREDITS.tsv); FACE-BLUR-RESULTS §6.1 | open | 2026-11-10 |
| L41 | open-image-models YOLOv9 plate detector | **Decided 2026-11-10: not used, not even for local sales demos.** Weights carry no licence (maintainer defers to WongKinYiu/yolov9, GPL-3.0); that training code descends from Ultralytics YOLOv5 (AGPL-3.0 since 2023-04-14); ~11–15k training images scraped from the web without licence or consent. Delivered detector: Thai-trained YOLOX-nano (Apache-2.0) | `docs/GATE.md` §3b/§3c; `tools/train-plate-detector.ipynb` | closed: not used (2026-11-10) | 2026-11-10 |
| L42 | Merit service: Direct Sales and Direct Marketing Act | **Must answer before charging.** Is "merit on your behalf" sold online direct marketing (registration with สคบ., capital, deposit, 7-day cancellation)? | `docs/MERIT-DESIGN.md` §6, §13 | open (must answer before charging) | 2026-11-10 |
| L43 | Merit service: Fundraising Control Act B.E. 2487 (and Sangha orders) | **Must answer before charging.** Donations go straight to the temple's e-Donation QR (owner decision); confirm LENSIQ's booking of offerings is not fundraising | `docs/MERIT-DESIGN.md` §6, §13 | open (must answer before charging) | 2026-11-10 |
| L44 | Remedies and merit wording (consumer protection) | Every service, advert and recommendation text reviewed against Thai consumer-protection and advertising law before launch; never sell an outcome (CLAUDE.md rule 2026-11-10; replaced 2026-11-15 by "Remedies, merit and paid fortune content": paid depth, timing and goal plans allowed behind off switches, no result promised) | `docs/MERIT-DESIGN.md`; fortune pages | open | 2026-11-10 |
| L45 | Try-On cloud mode sends a customer photo (TO-D3) | Exception to "only derived facts are sent", approved 2026-11-10: after consent, only to providers whose terms say they neither keep nor train on the image; retention terms recorded per provider; only garment cut-outs stored (TO-D7) | `docs/TRYON-DESIGN.md` | open | 2026-11-10 |
| L46 | Product Check patient-name guard limits | Rule guard recall 62–76 % on independent synthetic sets (Japanese / Korean after stream F: 83 % of cued values, 7 of 291 values still reach the AI in text mode on a synthetic hold-out); text that is on the label (OCR) and not caught can be sent after the mandatory preview; non-Thai IDs/phones and CJK names without 姓名 weakest; provenance, photo gate and dispensing check enforced in the browser (the Worker cannot see the label) | `lensiq-pc-guard.js`, `lensiq-pc-ai.js`; `docs/product-check/P7-RESULTS.md` §3 | open | 2026-11-10 |
| L47 | Translating printed dosing lines (`pc_translate`) | Is translating the label's own dosing text "dosing advice" under the medicine-page rule? Shown as "translated from the label, not advice, ask a pharmacist" | `backend/src/ai/pc-features.js`; P9 travel mode | open | 2026-11-10 |
| L48 | Lawful basis for real customers: cross-border AI (Product Check) | **Must answer before any real customer uses it.** For the closed tester group the owner accepted consent as the basis (decision D3, 2026-11-10). Open for customers: is per-send consent enough for sending label text / a product photo outside Thailand (PDPA s.28), or is another basis, an adequacy finding or contract clauses needed; what the consent text must say; minors. | `lensiq-ai.js` consent; `docs/DEPLOY.md`; `docs/PDPA-NOTES-FOR-COUNSEL.md` F1 (g) | open (counsel) | 2026-11-10 |
| L49 | Tester-group privacy wording | Draft shown to testers in the tester card of `medicine.html` and in `privacy.html` section 5 (TH / EN / ZH; `lensiq-tester.js` `priv`, `brief`), owner decision D4: "only after your consent, label text (and the blurred product photo in photo mode) is sent through Cloudflare and OpenRouter to Google Cloud Vertex AI or Microsoft Azure, outside Thailand; they keep no content; LENSIQ stores no label text or image". Counsel to confirm or correct the wording, including "keep no content" (zero-retention routes) and that no statement is made about the model makers. | `lensiq-tester.js`; `privacy.html` section 5 | open (counsel) | 2026-11-10 |
| L50 | Processors accepted for the test phase | Accepted by the owner for the closed test only (decision D1, 2026-11-10): Cloudflare (API host, database, Turnstile), OpenRouter (router, second processor), Google Cloud Vertex AI (serves the Claude models), Microsoft Azure (serves the GPT models). Routes are pinned and zero-retention is forced; the country is not fixed (global, US or Europe). Before customers: processor agreements / terms of each, the sub-processor chain, and whether the model makers receive anything on these routes (not stated by the router). The testing-only lookup sources (L13, L16) are limited to tester-code holders (decision D2). | `backend/src/ai/adapters/openrouter.js` ROUTES; `backend/wrangler.toml [env.test]`; `docs/DEPLOY.md` | open (counsel + owner) | 2026-11-10 |
| L51 | Admin recovery codes: slow, salted hash (**must fix before launch**, owner 2026-11-11) | Today the ten one-time recovery codes of the owner sign-in are stored as plain SHA-256 of 50 random bits (`backend/src/auth.js`, migration 0011). Before any real customer or organisation account uses the back office: store them with a slow, salted hash (per-code salt, PBKDF2 or a hash keyed with `SECRETS_KEK`) and re-issue existing codes. Online guessing is already limited (5 failures per 15 minutes) and the password is needed as well; this closes the case of a leaked database. | `backend/src/auth.js`, migration `0013_recovery_slow_hash.sql`, `tests/unit/backend-recovery-slow.test.js` | **done 2026-11-11**: deployed (Worker `cbd74330`, migration 0013); the owner issued a new set at 16:44 UTC, and a read-only check of D1 `lensiq-test` shows 10 unused codes, all salted (2,000 rounds), 0 old-format codes: per code a random row id, a random 16-byte salt and PBKDF2-SHA256 (2,000 rounds) of HMAC(key derived from SECRETS_KEK, code). A database copy alone is useless; with the database and the KEK each guess still costs 2,000 rounds per stored code. CPU: ~5.5 ms for a claim (10 rows) and for issuing 10 codes, next to ~12 ms for the password (Free plan limit 10 ms nominal). Old-format codes work until the new set is issued; the tab asks for it. Rotating SECRETS_KEK makes every new-format code invalid: issue a new set after a rotation. Independent review 2026-11-11: no blocker; its two should-fix points (deploy order, PBKDF2 bypass by a keyed lookup) were fixed | 2026-11-11 |
| L52 | Product Check: decide the public capture rule (**must decide before launch**, owner 2026-11-11) | Every user, testers included, needs product-label evidence (registration number, barcode or two label cue types) before AI runs. A tester-only "relaxed capture" (AI on captures without evidence) was measured before building (synthetic, spent sets, dev figures): p7 set 10/10 borderline documents allowed (4 dispensing labels, 6 personal notes; names or phones in the text of 8); p7b set 54 personal documents allowed, 72 personal items in the text. **Owner decision 2026-11-11: option 1, not built.** Instead: capture guidance (start on the side with ingredients, registration number or barcode). The public rule stays strict until a measured rule meets 0 leaks on a fresh independent set and counsel agrees. | `docs/product-check/P7-RESULTS.md` §3.8; `~/LENSIQ-field/evals/relaxed/` | decided for the test phase; open for launch | 2026-11-11 |
| L53 | Fresh advert / claim texts used for measurement only | 402 texts quoted from public pages (US FDA warning letters, UK ASA rulings, Thai Anti-Fake News Center, Thai and Chinese press, NIH DSLD, openFDA, makers' product pages) to measure the on-device advert rules. **Owner decision 2026-11-11:** internal measurement only; kept outside the repo (`~/LENSIQ-field/product-check/texts-fresh/`), never redistributed, never used for training; source and licence recorded per row. Counsel to confirm that quoting for internal evaluation is fair use / permitted under Thai copyright law (s.32/s.33). | `~/LENSIQ-field/product-check/texts-fresh/README.md`; `docs/product-check/TEST-SETS.md` §4 | open (counsel) | 2026-11-11 |
| L54 | Crisis handling passes an independent review on a fresh set (**must fix before launch**, owner 2026-11-12) | Incident 2026-11-12 (`docs/INCIDENT-2026-11-12-CRISIS-NET.md`): the fortune crisis net missed common phrasings since 2026-11-08. Fixed in three rounds; each round must pass an independent review on inputs never seen before, with straight mode on; a Thai mental-health professional reviews patterns, card and soft step | `fortune-crisis.js`, `fortune-ai.js`, crisis tests | open | 2026-11-12 |
| L55 | Help-line numbers re-verified every 6 months (**must fix before launch**, owner 2026-11-12) | Numbers and hours on the support card and the always-visible help line are verified from official sources (`docs/CRISIS-RESOURCES.md`, with URL and date); re-verify at least every 6 months and after any change notice | `docs/CRISIS-RESOURCES.md` | open | 2026-11-12 |
| L56 | Straight mode: adult confirmation method (legal list, owner 2026-11-12) | "Read it straight" plain negative readings are offered only after a self-declared "I am 18 or older" checkbox stored on the device; counsel to confirm whether this is adequate (consumer protection, minors) | `fortune-straight.js`, fortune pages | open | 2026-11-12 |
| L57 | Product Check: testers send to AI with one tap, no preview (legal list, owner 2026-11-12) | Testers (valid tester code) who consented once with "remember my choice" send a capture's TEXT to AI with one tap on "ask AI", without the per-send preview; the text that was sent and a stop/withdraw control are shown; the Worker enforces tester-only; every privacy filter stays (product-label evidence, not dispensing / personal document, name guard, no face). No automatic sending; images only after an explicit tap. The public keeps preview-and-confirm. Counsel: is consent once + visible record adequate for cross-border processing (L48)? | `lensiq-pc-*.js`, `backend/src/ai/*`, `docs/product-check/LIVE-SCAN-RESULTS.md` | open (owner approved 2026-11-13 listing the drafted text of `docs/product-check/LIVE-SCAN-RESULTS.md` §7 as drafted; with counsel) | 2026-11-12 |
| L58 | Health Canada Drug Product Database (P9 travel mode) | Source added for Canadian DIN lookups (only the DIN is sent, via the Worker); licence Open Government Licence – Canada, attribution shown on the card and recorded in credits. Confirmed by the owner 2026-11-12 | `backend/src/pc.js`, `docs/product-check/P9-RESULTS.md`, `docs/CREDITS-MEDIA.md` | confirmed | 2026-11-12 |
| L59 | Crisis state remembered for 24 hours? (legal list, owner 2026-11-12) | Today the fortune pages remember that the support card was shown only for the browser session (sessionStorage flag, no timestamp, no text), so remedies, paid entries and readings stay hidden across pages in the same visit. Keeping it for 24 hours would store a sensitive-health-related signal on the device: counsel to advise (PDPA s.26) before any longer persistence | `fortune-crisis.js`, `docs/PDPA-NOTES-FOR-COUNSEL.md` | open | 2026-11-12 |
| L60 | Claude Haiku via Google Vertex for the live label scan (legal list, owner 2026-11-13) | Google's terms forbid use on sites likely used by people under 18 and as a substitute for medical advice. Current approach: adult testers only (closed tester group); counsel reviews before any public use. Related: L48, L50, L57 | `backend/src/ai/*`, `docs/product-check/LIVE-SCAN-RESULTS.md`, `docs/LEGAL-PACKET.md` §3.11 (sub-section "ช่องทางอื่นที่ประเมินแล้ว": other routes (Anthropic direct, Bedrock, Azure, OpenRouter, OpenAI) read on 2026-11-13, not legal advice, nothing changed) | open | 2026-11-13 |
| L61 | Privacy contact: separate DPO e-mail pending (owner 2026-11-13) | A separate privacy-contact (DPO) e-mail will be added; the owner will send the address. Until then documents show LINE @632yliiw and the placeholder `[อีเมลติดต่อเรื่องข้อมูลส่วนบุคคล — เจ้าของจะแจ้ง]`. Counsel: whether LENSIQ needs a DPO under s.41 (see LRP-P8, ORG-Q3) | `lensiq-config.js` `LENSIQ_SELLER`, `docs/legal/customer/*`, `docs/LEGAL-PACKET.md` §1.19 | open | 2026-11-13 |
| L62 | Free-tier limits and the change from "free, every feature" (owner 2026-11-13) | Fortune and general tools stay free; Gate 30-day trial (1 lane, 100 plates per day), Attendance free up to 5 people, Exam free up to 5 candidates per session, Crowd free 2 hours per device per day, licence beyond. Not enforced in the product; limits apply from a date announced at least 30 days ahead and start 30 days after the announcement; enforced by contract; customers can always export their data; a licence works offline for 14 days (planned). Counsel: notice period, consumer-protection angle (existing users who had every feature free), contract wording, honest note that a limit on the user's device can be bypassed. Related: L25 | `docs/PRICING-RESEARCH.md`, `docs/BILLING-PLAN.md` §4.1, `docs/legal/customer/TERMS-OF-SERVICE-B2B.md` 8.6, `docs/sales/*`, `docs/LEGAL-PACKET.md` §4.7 | open | 2026-11-13 |
| L64 | Fortune notice without "for entertainment" (owner order 2026-11-14 A1) | Every fortune page now shows one line instead of "for entertainment": "เนื้อหานี้พัฒนาขึ้นจากองค์ความรู้ด้านโหราศาสตร์ เป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณและอ่านอย่างมีสติ เราไม่รับรองความถูกต้องของคำทำนาย" (EN / ZH translations); the longer caveats sit behind "read more"; share images use a short form. Question for counsel: is this enough without "for entertainment" (consumer protection, advertising, straight mode)? Platform pages (home, cat-fortune, solutions, terms, sales docs) still say "for entertainment" pending the owner. | Open, answer before launch. `docs/LEGAL-PACKET.md` §6.10 |
| L65 | Charging for fortune depth (owner order 2026-11-15, design only, off) | Free = overview of every group, every caution and all belief guidance; paid = in-depth text (49 one group / 99 full / 199 full + monthly / Plus 149 per month). Questions: may we charge for readings; refund terms when depth opens at once; is the notice without "for entertainment" enough when charging. Changes decision 15 (fortune free), see `docs/PENDING-DECISIONS.md`. Added 2026-11-15 after decision 46 ก: selling a personalised goal plan, outside seller links (affiliate disclosure), guest PromptPay and the LINE OA free group. | Open, answer before selling. `docs/LEGAL-PACKET.md` §6.11 |
| L74 | Patents / freedom to operate, palm module test tools (draft for legal review, not legal advice; owner decision 175 ก, 2026-11-20) | Does Tencent US12657949B2 (active to about 2044; claim 1: generating palmprint samples from positioning points placed by a principal-line distribution rule plus a curvature control point; read) cover our synthetic palm test generators, `tests/fixtures/palm-v2/synth-hand.js` and `tests/fixtures/palm-v3/synth-real.js`? Neither file is on main today (`synth-hand.js` is on `palm-v2`, merged into integration branch `batch-2` and reaching main with it; `synth-real.js` is on the unmerged local branch `palm-lines-v3`). Does running them in GitHub Actions CI on US servers count as "use" in the US (our inference, unverified)? What freedom-to-operate review is needed for Thailand and the target markets before sale? Generators are test tools only, not shipped; tests keep running pending counsel; no synthetic-trained model is built until cleared. Other techniques checked by our team (web, Google Patents; not legal advice): MFRAT and wide line detector, no patent found (inferred, low risk); competitive code US20050281438A1 abandoned and WO2005124662A1 lapsed (read); PolyU US7496214B2 expired 2024-03-17 (read); Samsung palm-reading US20050025364A1 abandoned (read); Jilin CN103198304B active to 2033, China only, different method (read) | `docs/LEGAL-PACKET.md` §16 | open | 2026-11-20 |
| L75 | Incident 174: images derived from the owner's own palm photos opened in an agent session (draft for legal review, not legal advice; owner decision 174 ก, 2026-11-20) | About 26 derived images (thumbnails, contrast crops, overlays) of the owner's own palm photos were opened in a session, which sends them to the model provider. No original photo copied, uploaded, committed or modified; no other person involved. New rule: no pilot participant photo, nor anything derived from it, is opened in a session or sent to any model or service (numbers only; owner photos too). Questions: any record or notice needed under PDPA when the photos were the owner's own? Does the pilot consent form need a clause stating this rule? | `docs/LEGAL-PACKET.md` 17.1, `docs/PDPA-NOTES-FOR-COUNSEL.md` (Incident 174) | open, draft for legal review | 2026-11-20 |
| L76 | Fortune "what to be careful about" section (draft for legal review, not legal advice; owner decision 177, 2026-11-20) | User presses a button and accepts a disclaimer ("This section is this system's prediction according to the beliefs of this discipline. It does not decide what is right or wrong, true or untrue. Please use your own judgement."), then sees be-careful items incl. broad health (body areas) and accident or travel wording over month ranges, never one day, plus guidance (mindfulness, ordinary merit and donation, respect for parents, own religion). Questions: is the health and accident wording acceptable under Thai consumer-protection, advertising and medical-claims rules? Is the acceptance click a valid disclaimer and what must it say? PDPA: if the acceptance or any choice is stored (as built on draft branch `fortune-cautions`, off and not on main: per browser tab only, sessionStorage; nothing sent), is it personal data and what notice is needed? | `docs/LEGAL-PACKET.md` 17.2, `docs/FORTUNE-HONEST-READINGS.md`, `privacy.html` | open, draft for legal review; answer before the section is shown to real users | 2026-11-20 |
| L77 | Language of quotations, invoices and receipts (draft for legal review, not legal advice; owner decision 199 ข, 2026-11-20) | Is a quotation / invoice / receipt printed in Thai + English (Thai first, English beside or under each heading) acceptable under the Revenue Code, including if it later has to serve as a tax invoice (s.86/4 and the Revenue Department notice on the language and currency of tax invoices)? When the Thai and English texts differ, which language governs, and must the document say "the Thai text governs"? Is a Thai-only document fine, and does adding English or Chinese change its legal effect? Issued documents keep the language of the day they were issued; another language means voiding and issuing a new number: acceptable? Built: the seller default (Thai + English when not set; Thai only / Thai + English / Thai + English + Chinese in the seller tab) behind the Worker switch `SELLER_DOC_LANG`, off; documents stay Thai + English + Chinese until the owner switches it on; no per-document choice yet | `docs/LEGAL-PACKET.md` 7.4, `backend/src/seller.js` | open, draft for legal review; answer before selling with these documents | 2026-11-21 |

### Stream H (2026-11-13): Gate training path, Exam hall seat-watch kit, hall placement check
- Gate: owner-photo training path (`docs/PLATE-TRAINING.md`): local labeller (127.0.0.1, BlazeFace face-box proposals +
  mandatory human "checked"; export blurs irreversibly, drops EXIF), locked split `plate-split-v1` (plate-group union,
  70/15/15), boxes-only training files, local YOLOX-nano training (Apache-2.0, pinned 0.3.0, not vendored; CPU / MPS),
  locked comparison `plate-compare-v1` vs the shipped detector on the field test split. No model trained (no photos).
  Owner 2026-11-13: Mac-only training, overnight, refused automatically when the machine is busy; no Colab for owner photos;
  basis B (vehicle owners who agree) for a ~170-photo first batch at the owner's factory (dev only), basis A (site-owner
  permission + PDPA sign + no people) for the main set after counsel (PDPA notes J(c)). Per-type results under 20 test photos
  are UNMEASURED. Measured: nothing (smoke runs only).
- Exam hall mock session: variant B with 8 adult volunteers; no date until counsel clears the consent form.
- Exam hall: `tools/hall-seatwatch-score.mjs` (locked rule `seatwatch-score-v1`), `tools/hall-seatwatch-replay.mjs`
  (consented recordings only), Thai steps `docs/pilot/SEATWATCH-SCORING-TH.md`; on-page camera placement check
  (`LQExam.hallPlacement`, TH / EN / ZH; minimum person height per detector from the public-dataset numbers: COCO-SSD 288 px,
  tiles / YOLOX 144 px) and seat-layout export. Hall mode stays experimental; field: not measured.
- Locks: `evals-locks/gate-hall-h.sha256` (tests committed before product code).

### Buyer walkthrough fixes (2026-11-14, branch `walk-fix`)
- 27 of 38 walkthrough defects fixed on `walk-fix` (W-001 verified working on the built site) (product pages get quote / demo buttons, Attendance presented as the PIN / QR
  time clock, Gate and Crowd numbers aligned with `docs/accuracy-figures.json`, one status vocabulary in the solutions catalogue,
  lab-only Exam demo, customer onboarding guides in TH / EN / ZH). Owner items listed in `docs/LAUNCH-READINESS.md` §9.
- Verified W-001: the built site (`tools/build-site.mjs`) posts the quote form to `<api>/v1/leads` with a Turnstile token; the
  reviewer had served the raw repo.

### Second customer walk-through fixes (2026-11-16, branch `walk-fix-2`)
- The PIN / QR time clock opens with the camera off (the camera and face models start only when face is chosen), every camera
  page has a camera-off control that ends all tracks, PIN / QR cards link to the time clock, Help shows the quote LINE OA and a
  per-product getting-started section, Thai sentences no longer run together, Crowd uses one status word, OMR states its status
  and has a sample-sheet demo, the Gate sign exists in Chinese; tests locked first (`evals-locks/walk-fix-2.sha256`).

### Stream JK (2026-11-14): Japanese / Korean text never goes to AI by itself; claim wording; "turn the pack" hint

Owner decisions 2026-11-14 (1, 2, 3, 4), branch `pc-jk`. Text with Japanese / Korean script is never sent automatically
(tester one-tap refused, reason `jako`), never as a photo when the device OCR shows the script, and only after an always-open
preview; the Worker refuses unpreviewed (`ai_off_jako_preview`), photo (`ai_off_jako_photo`) and auto requests; fortune
drops JA / KO strings on the page and in the Worker. Fresh locked hold-out 4 (synthetic, scored once): values reaching the AI
without the user's own send 23 → 0, photo 33 → 0, explicit send if the user removes nothing 42 → 29 (target 0 missed), recall
0.624 → 0.714, product false removals 9 → 10 / 110. Open: photo of a JA / KO label read by an OCR model without that script
(only with `imageModeAllowed` on, default off) — owner decision. Every "0 personal data reached AI" claim names its languages.
Live scan: a side read with nothing on the checklist says "turn the pack". `docs/product-check/PC-JK-RESULTS.md`.

### Live scan baseline and scene cut (2026-11-17, branch `eval-guard-repo`, owner decision 89)

`tests/unit/pc-live.test.js` at `7746decb` accepted as the live-scan baseline (no earlier locked copy existed). The 27 written
release criteria in `docs/product-check/LIVE-SCAN-RESULTS.md` are mapped to checks in `docs/EVAL-LOCKS.md`; 7 had none and got
one (`tests/unit/pc-live-release.test.js` R1-R7, locked before the first run). R4 found a product gap: the content-based
scene cut (`LQPCLive.sameObject`) counted two different Thai drug labels as one object, because lines that share field words
("เลขทะเบียน", "ส่วนประกอบ:") reached the merge's 0.6 similarity (2 of 4 lines), so two products' readings could be merged.
Fix (`dc936566`): for the scene cut a line matches only at similarity >= 0.8 (`CFG.sameSim`) AND with its digits differing
by at most one (an OCR slip; another registration number, strength or date never matches). Safe direction: more fresh
readings, never more merging. Source: synthetic texts. Still open: latency targets need a real phone (§3 of the results).

### Merit import safety (2026-11-15, branch `merit-import-safe`)

`tools/merit-import-guard.mjs` (`npm run merit:import:drafts` / `merit:import:places`) is the step before the admin-page import: it prints batch id, item count and sha256, refuses a file of the wrong kind or batch id, a re-confirmed batch (unless `--idempotent-confirmed`), changed content under a known batch id, and the second batch of the same 35 places; the owner types the batch id to confirm. It imports nothing and writes only `~/LENSIQ-field/merit/import-ledger.json`. `tools/merit-places-notes.mjs` builds the complete replacement batch `places-2026-11-14-notes` (reviewer warnings per verification level in the back-office `uncertain` note) without touching the original. Locked tests `tests/unit/merit-import.test.js` (`evals-locks/merit-import.sha256`). The guard is a local safety net: the Worker still has no rule against two place batches with the same `draft_id`s (open item, would need a backend change and deploy).

Second round (same day, after the independent review of `cebd048`): the real write path is now protected too. `importItems` (POST /merit/import, dry run included) refuses a file as a whole with 409 `draft_ids_exist` when any of its `draft_id`s already exists in `merit_items`, whatever the batch id (message names the count and the existing batch id; the admin page shows it in TH/EN/ZH); the admin dry run shows the batch id and the file kind (places / drafts) first; the local guard also refuses `draft_ids_overlap` and `same_content_other_batch` (a renamed copy) against the ledger. Needs a Worker deploy by the coordinator. Locked set: `tests/unit/merit-import-2.test.js` (red 7 of 7 on cebd048); `merit-import.test.js` G9 fixture re-locked with its own draft_ids (reason in `evals-locks/merit-import.sha256`).

## Decision 223 (2026-11-22, branch accuracy-removal-223): no research-style accuracy blocks on customer pages

Customer pages, cards, menus and buyer documents show two plain lines per product (what it is for, main limit), a
short badge (none / รุ่นทดลอง / เร็ว ๆ นี้; hall "รุ่นทดลอง ยังไม่เปิดขาย") and the result line "โปรดตรวจสอบอีกครั้ง
ผลอาจคลาดเคลื่อนได้". Every figure, legend and status reason moved verbatim to docs/tech-sheets/ (18 products, TH + EN)
and the admin "ผลการวัด" tab (generated by tools/tech-sheets.mjs from the base snapshot). Locked contract:
tests/unit/accuracy-removal-223.test.js; re-locks: docs/RELOCK-223.md. Demo-only pages (signage, neuro, teamface,
customers) are hidden from listings in the customer build and still open by direct link.

## Decision 226 (2026-11-22, same branch): no status labels for customers; one visibility list

Replaces the badge part of 223. Customer pages, menus, category pages, solutions and buyer documents carry no status label
or status filter (TH / EN / ZH). One list in nav.js (`var VISIBILITY`, product -> on / off; parts of a page through `PARTS`)
decides what customers see: off = exam-hall, signage, neuro, teamface, customers and the Product Check tab of
medicine.html (coordinator decision on owner entry 13, reversible by the owner). An off product is absent from menus,
listings, insights modules, the sitemap and the buyer documents (rows removed); its direct URL shows only "ระบบนี้ยังไม่เปิด
ให้บริการ · This service is not available yet. · 此服务尚未开放。" with a home link and opens no camera. Status labels and
the on / off state are in the back office (admin status / visibility table). Step 2 (an owner-only back-office switch with
a change log) is a separate proposal (accuracy-removal/STEP2-ADMIN-SWITCH-PLAN-TH.md). Speed: the home / about
dictionaries moved to i18n/{zh,en}-home.js so nav.js growth stays within the locked page budgets. Locks: docs/RELOCK-223.md.

## Fortune print / share up to main (owner inbox 2026-11-21 entry 26 item 1, branch `fortune-print`, not merged)

print-report (share card, A4 / A5 / 80 mm paper report) merged onto merge-fortune-90b; photo on paper OFF by default; samples
(Thai, A4 + 80 mm, horoscope / palm / face, synthetic) in `~/Desktop/LENSIQ-review/fortune/print-samples/` for the owner's look.
