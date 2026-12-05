# Fortune paper report (print layout)

Owner order 2026-11-16 (testers, item B): "The printed result looks like the screen pasted onto paper. Redesign it as a report
made for paper." Branch `print-report` (built on `fortune-share-print` + main). Not merged and not deployed: the owner approves
the PDF samples first (`~/Desktop/LENSIQ-review/print/`).

## What changed

The print button (and the browser's own print menu) on every fortune result now prints a **paper report**, not the screen.
It is a separate document built for paper by one renderer, `fortune-print.js` + `fortune-print.css`:

- **Header on every page:** the LENSIQ mark, the report title (page name), the person's name only if they typed one **and**
  ticked "include my name and what I entered" (off on every page load and after each print), and the date.
- **First page:** a title block (title, "รายงานคำทำนาย / Reading report / 解读报告", date).
- **Sections:** clear headings; all groups expanded (folded parts, closed tabs, `<details>`); a closed tab's name becomes its
  section heading (e.g. horoscope: ภาพรวม, โหราไทย, ปาจื้อ, …). Short lists (lucky items, numbers) in two columns.
- **Black and white:** every colour swatch is an outlined chip plus its colour name; every advice icon has a word next to it
  (สีมงคล, การบูชา, การเคารพ, ทิศมงคล); caution paragraphs have a dashed rule; headings a solid bar.
- **Footer on every page:** the disclaimer line and the page link; "หน้า X / Y" (Page X / Y, 第 X / Y 页) in the bottom-right page
  margin (CSS `@page` margin box; Chrome / Edge print it, Safari leaves the number out but keeps header and footer).
- **Page breaks:** a heading always stays with its first paragraph / list / table (`.lqp-lead`, `break-inside: avoid`;
  headings `break-after: avoid`); a heading with nothing under it is dropped; list items and table rows never split; table
  column heads repeat on the next page.
- **Sizes:** A4 and A5 portrait from the same rules (the print dialog's paper decides; narrow paper switches to the A5 rules:
  smaller type, one column unless items are very short). 80 mm receipt (`size: "80mm"`, future kiosk) is its own style: one
  long page whose height follows the content, one column, nothing wider than the roll.
- **Never on paper:** buttons, menus, banners, help controls (help bar, camera help, help-line buttons), forms, the in-page
  menu, the AI-consent box, the camera photo.
- **Crisis:** no print button while the crisis flag, the calm session or distress words are on the page; `LQShare.print()`,
  `LQPrint.print()`, `LQPrint.mount()` refuse; a model marked crisis renders nothing.
- **Privacy default:** with "include" off, names, birth data and anything typed (question, phone number) are taken out of every
  printed text with the share card's own rule (`LQShare.scrub`). Generic dates are not removed (planner dates must stay).

## One renderer for print and the paid PDF

```js
LQPrint.render(model, { size: "A4" | "A5" | "80mm" | "auto", paid: false })   // -> HTML string, pure (runs in Node)
LQPrint.fromDom(resultElement, { lang, page, include, personal })              // -> model, from a result on screen
LQPrint.mount(model, opts) / LQPrint.print({ size, include })                  // browser: #lqPrint + print dialog
```

The model is plain data: `{ page, lang, title, date, name?, birth?, link, sections: [{ level, heading, blocks }] }` with blocks
`p` (text, caution), `list` (items with label / text / swatches), `table` (caption, rows of cells), `figure` (data: image or
site file), `advice` (icons, swatches, belief note). The paid report later builds the model **straight from its composer** (no
screen DOM), calls `LQPrint.render(model, { size: "A4", paid: true })` (adds the "รายงานฉบับเต็ม / Full report" label and a
`lqp--paid` class, nothing else), and prints it to PDF the same way (browser print / `page.pdf()` on a server is not planned:
on-device by default). The paid switches stay off (CLAUDE.md "Remedies, merit and paid fortune content" c).

## Loading and speed

`fortune-share.js` fetches `fortune-print.js` and `fortune-print.css` together with the card code, once a result is on screen
and the page has been used (never in the first page load). No speed budget changed. If someone prints before the files arrived,
the print button waits for them; the browser's own print menu at that moment falls back to the old screen-copy view.

## Thai PDF text

As decided on the share-print branch: Thai uses the device Thai UI font stack (Tahoma, Leelawadee UI, Thonburi, Noto Sans Thai,
Loma, Garuda) with ligatures off, so the PDF text can be copied and searched; tests compare PDF text after NFKC with Thai
vowel / tone marks and spaces removed (Chrome may emit marks in another order and maps some CJK characters to Kangxi radicals).

## Tests (locked before measuring: `evals-locks/print-report.sha256`)

- `tests/unit/fortune-print.test.js` (pure, P1–P9): lazy loading, header, headings, footer + page numbers, no controls, break
  rules, swatch / icon labels, A4 / A5 / 80 mm, crisis, paid flag, labels TH / EN / ZH, escaping.
- `tests/e2e/fortune-print-report-{th,en,zh}.e2e.mjs` (+ kit): 5 pages (horoscope, tarot, faceread, bazi, numbers) × TH / EN /
  ZH × A4 / A5 through the real print button and Chrome's PDF, read back with pdf.js (R1–R4); 80 mm without overflow (R5);
  black-and-white labels (R6, lucky-colour page added in TH so swatches are always checked); crisis (R7).
- The share-print tests (`fortune-share-print-*`) still apply unchanged.

## Also on this branch: owner decision 76 (option ก)

On the share card, the palm line drawing (palm) and the sign / animal art from birth data (astro, zodiac) are off by default,
each behind its own switch in the dialog ("ใส่ภาพลายเส้นมือของฉันในการ์ด", "ใส่ภาพราศีจากวันเกิดของฉันในการ์ด",
"ใส่ภาพนักษัตรของฉันในการ์ด"), off every time the dialog opens. Tests appended to `tests/unit/fortune-share-print.test.js`
and `tests/e2e/fortune-share-art-optin.e2e.mjs` (locked, `evals-locks/fortune-share-print.sha256`).

## Layout lessons (measured on this branch)

- The frame is a table so the header and footer repeat on every page; inside its cell Chrome splits a heading from its text
  unless the heading + first block is a `display: flow-root` box (reproduced: numbers ZH A4, 1 in 10 runs stranded, 0 in 15
  after). `table-layout: fixed` on the frame also breaks this, so the frame stays auto and nothing inside may force it wider
  than the paper (long colour labels wrap, two-column items shrink, table cells wrap).
- PDF text read back: Chrome writes the lowest code point that shares a glyph in the font. With the CI font (Noto Sans CJK
  SC, fonts-noto-cjk 20240730) 页 -> U+2EDA, 巳 -> U+2E92, 食 -> U+2EDD, 风 -> U+2EDB, en dash U+2013 -> U+2012, 户 U+6237 ->
  U+6236. The paper shows the right characters; copied text from such a PDF can carry these twins.
  Evidence: `~/LENSIQ-field/evals/print-report/relock-evidence-codepoints.log`, `ci-font-readback-evidence.log`.

## Re-lock ledger

### Decision 91 (2026-11-17, option ก): P5 of the photo test counts real network traffic

Test: `tests/e2e/fortune-print-photo.e2e.mjs` (old locked bytes sha256 `07689f4d…` stay in
`~/LENSIQ-field/evals/print-report/fortune-print-photo.e2e.mjs` and in git at `b16a06d0`; new bytes locked as
`fortune-print-photo.e2e.v2.mjs`, sha256 `5078990a…`, `evals-locks/print-report.sha256`).

- **Old rule.** P5 failed on every `Network.requestWillBeSent` event of the page from the print tap to the end of
  `Page.printToPDF`, whatever the scheme: http, https and also `data:` and `blob:`. The printed figure is a `data:image/jpeg`
  drawn in the page, so P5 failed on the figure itself (CI 44043483183, e2e shard 3/3; locally faceread and palm A4). WebSocket
  traffic never produced that event, so ws / wss were not seen at all.
- **New rule** (all must hold, faceread and palm, A4 and A5):
  - P5a: no http / https / ws / wss request, no `navigator.sendBeacon` call and no form submission from the print tap to the
    PDF. CDP request events plus hooks in the page (WebSocket and its `send`, `sendBeacon`, submit event, `form.submit()`,
    fetch and XHR bodies).
  - P5b: from page load to the PDF, no request of those kinds carries the image: no URL or body containing `data:image`, a
    `blob:` URL or a 64-character piece of the printed figure's base64 data, and no binary body (Blob, File, ArrayBuffer,
    typed array, FormData with a file) of 1 KB or more.
  - P5c: the print view holds no remote image. Every image URL in the document under print media (img src / currentSrc /
    srcset, `<source>`, SVG `<image>`, video poster, `input[type=image]`, computed background-image, list-style-image,
    border-image-source, mask-image and content of each element and its ::before / ::after) is `data:` or `blob:`, or a
    same-origin file that exists in the repo (a shipped static asset). The figure's image (the user's photo) must itself be
    `data:` or `blob:`; a same-origin URL is not accepted for it.
- **Why it is not weaker.** The only thing no longer counted is a `data:` / `blob:` URL, which is read inside the browser and
  is not sent anywhere. Every http(s) request the old rule caught is still caught; ws / wss, beacons and form posts are newly
  caught; the image check now covers the whole session, not only the print window; a remote image served from cache (no
  request) is refused by P5c. Negative controls, one leak injected after the print tap each (beacon, fetch carrying the
  image, 5 KB blob body, remote `<img>`, CSS `url()` to a non-existent same-origin path, WebSocket, form post, the photo from
  a same-origin URL): every one fails P5; clean run passes
  (`~/LENSIQ-field/evals/print-report/decision91-negative-control.log`).
- Product unchanged: the report already keeps the photo on the device; the old check was wrong about `data:`.

## Known limits

- Page numbers need CSS margin boxes (Chrome / Edge 131+). Safari / iPhone print has no page numbers.
- The browser decides the paper; "auto" follows the print dialog. A kiosk must set its printer to 80 mm roll.
- Charts drawn on a canvas are printed as pictures (no text inside them for search).

## 2026-11-24: brought up to main (branch `fortune-print`, base `merge-fortune-90b`), photo OFF by default

- print-report merged onto the current base (conflicts were cache-bust numbers, the iching day tab and one palm line).
- "ใส่รูปถ่ายในรายงาน / Include my photo in the report / 在报告中放入我的照片" now starts unticked (acceptance sheet
  `docs/acceptance/faceread.md` row X "photo off by default"); unticked = the marks on a neutral outline. Locked first:
  phase `fortune-print` (`tests/unit/fortune-print-defaults.test.js` D1-D5; `fortune-print-photo.e2e.mjs` P4 re-lock, stricter).
- Samples for the owner: `~/Desktop/LENSIQ-review/fortune/print-samples/` (`node tools/print-samples.mjs <dir> --fortune`).
- Re-lock `fortune-print` relock1 (test faults after the merge, locked before the re-run; reviewer to confirm): R4 page-number
  filter only drops the page-number line (stricter; numbers ZH pairs like "24/42" were skipped); colour test tarot seed 12 -> 7
  (equal; the new wording gives no advice icon on seed 12). Notes: `~/LENSIQ-field/evals/fortune-print/relock1-NOTE.txt`.

## 2026-12-03: owner inbox entry 27 items 5-7 (merged with main f83c41c7 first)

Locked first: phase `fortune-print` relock2 (`~/LENSIQ-field/evals/fortune-print/relock2/`, NOTE.txt; new tests only, nothing
replaced): `tests/unit/fortune-print-entry27.test.js` (E5-E7b) and `tests/e2e/fortune-print-entry27.e2e.mjs` (Q5-Q7b).

- **Item 5, birth date.** With "ใส่ชื่อและข้อมูลที่กรอก" off, the share card's scrub took out the month name and the year one by
  one, so the date printed broken ("เกิดวันพุธที่ 15 พ.ศ. (ไม่ระบุเวลา)"). `LQPrint.scrubText()` now takes out a whole date phrase
  (TH / EN / ZH, numeric, era + year) when it holds a birth value, then runs the card's scrub, then tidies any leftover era word,
  day number or 年 / 月 / 日 shell. Off: no part of the date ("เกิดวันพุธ (ไม่ระบุเวลา)"); on: the full date, unchanged. Dates
  that are not birth data (planner ranges, today) stay.
- **Item 6, footer.** No web address on paper (the sample showed `http://127.0.0.1:…`): the footer prints the disclaimer line and
  "สร้างจาก LENSIQ · <date>" only, in the report and in the fallback print view. The share card keeps its link (not paper).
- **Item 7, repeated heading.** A heading equal to the one right above it is printed once; a tab name (horoscope "ภาพรวม") that a
  group inside the same tab repeats ("ภาพรวม" of the detailed reading) is not printed. Every heading the locked R2 check reads
  from the screen is still on paper.
- **80 mm receipt.** `LQPrint.print({ size: "80mm" })` now prints a short receipt (`LQPrint.receipt(model)`): the face / palm
  figure (photo OFF by default, so the neutral drawing), the reading's own short summary ("สรุปสั้น"), three key lines (first
  sentence of the next three groups), the plan ("แผนปรับดวง 3 ข้อ", at most three steps, its colour / icon advice), the line
  "ฉบับย่อ · ฉบับเต็มพิมพ์ได้บนกระดาษ A4" and the disclaimer footer. `{ full: true }` prints the whole reading as before.
- **A4 2-3 page default ("ฉบับย่อ"): not built in this round** (hours first, entry 27). It changes what the locked print checks
  read by default (print-report R2 "every heading on paper", fortune-print-photo P1 "every visible text on paper", share-print S5),
  so it needs a reviewed re-lock of three e2e kits plus their e2e runs; estimate in the round report.

## 2026-12-03: reviewer verdicts A-C on 2680633d (D on hold)

Locked first: phase `fortune-print` relock3 (`~/LENSIQ-field/evals/fortune-print/relock3/`, NOTE.txt).

- **A, colour K2 tarot.** The tarot wording is seeded by the Thai month as well as by Math.random, so seed 7 gave an advice icon
  in November and none in December. The test keeps TAROT_SEED = 7 and runs the tarot page at a fixed clock
  (2026-11-24T08:00+07:00, `new Date()` / `Date.now()` shifted by a constant); every K check is unchanged and unconditional.
- **B, face reading share.** `tests/e2e/faceread-share.e2e.mjs` now checks the shared dialog (it replaced the page's own card):
  S1-S4 as before plus S5 (crisis state: no share or print control; share() / print() refuse). Two visible changes follow:
  sharing takes one more tap and the photo choice is no longer remembered.
- **C, sign range on paper.** With "include" off the ZH paper printed "水象 · 大约日期 –": the sign's fixed date range
  ("7月15日 – 8月15日") was cut because its day equals the birth day. `scrubText()` now keeps a date range with no year whole
  (TH / EN / ZH; –, —, -, ~, 至); the birth date itself still goes whole. Scripts: fortune-share.js v8, fortune-read.js v32,
  fortune-notice.js v9.
- **D, entry27 Q5 relock: on hold** (owner, through the coordinator). `fortune-print-entry27.e2e.mjs` stays as locked in relock2
  and stays red on 2 checks.

## 2026-12-03: reviewer re-review N1-N5 of 60f8ea31 (scrubText, include off)

Written first: `tests/unit/fortune-print-signrange3.test.js` N1-N5 (5 of 5 failed on 60f8ea31; G1-G8 untouched). Commit
`7f597ed6`; fortune-share.js v10, fortune-read.js v34, fortune-notice.js v11.

- **N1 (privacy).** Only own values that themselves hold a date range are scrubbed before the date rules. A typed month or a
  name that is a piece of the birth date ("สิงหาคม", "August", "April", "สิงหา") broke "คุณเกิด 15 สิงหาคม 2533" into
  "คุณเกิด 15"; now the whole date phrase goes first.
- **N2.** A range with a year is cut only when it holds the birth year (BE or CE). The period label
  ("ช่วงนี้: 7 พ.ย. – 7 ธ.ค. 2569", "This period: 7 Nov – 7 Dec 2026", "近期：2026年11月7日 – 12月7日") stays whole.
- **N3-N5.** Range ends split on any hyphen; a birth word (เกิด / born / birth / 出生 / 生日) in the same clause before a
  no-year range cancels the sign / period label keep ("ราศีเกิด", "Birth sign", "出生星座" are not birth words); the birth
  date may be ISO 1990-08-15; a dotted time ("10.30") is never a day-month.

## 2026-12-03: entry27 Q5 relock4 (owner channel entry 39 item 1; owner approval entry 42, reviewer still to confirm)

Phase `fortune-print` relock4 (`~/LENSIQ-field/evals/fortune-print/relock4/`, NOTE.txt with the before / after list), commit
`d4049134`, checked after the merge of main 21c6bb0a with the new guard (pin-4: no N1 / N3 problem). Q5 include OFF now sets
aside, as exact strings right after their labels, today's date in the page header / title block / footer (read from the
printed DOM and checked to be today), the sign's fixed range beside "ช่วงโดยประมาณ" / "approx. dates" / "大约日期", the today
line and two fixed ZH calendar facts; every relock2 pattern runs unchanged on the rest. Stricter: EN "Aug" and an EN era word
without its year (pre-fix EN printed "15 Aug BE" and passed relock2), frame checks, and the same check at a fixed clock on
15 August. Proof after the lock: 54 / 54 pass (the file + the 15th of every month 2026-01..12, TH / EN / ZH); on the pre-fix
tree 74408b50 all 42 Q5 include-OFF checks fail on a birth-date piece (TH era word, EN "Aug", ZH "8月" / 年月日 shell).
Finding (not changed, equal): relock2's "ที่ 15" check runs on text with Thai vowel / tone marks removed, where "ที่" is "ท",
so it can never match; the TH pre-fix leak is caught by the era-word check.

## A4 short print ("ฉบับย่อ", entry 39 item 3): Design A (Fable review of 5a4d3e44), no relock

First round (5a4d3e44) stopped before building: making the short version the default print would have changed what the locked
R2 / P1 / S5 / entry27 checks read. Design A avoids that:

- The page's print button (`[data-lq-sp="print"]`, `#hsPrint` / `#plPrint` / `#frPrint`) still prints the FULL report, as before; its
  label now says so: "พิมพ์ฉบับเต็ม" / "Print full report" / "打印完整版" (i18n key `fortune.common.printFull`).
- A new, visually primary control `[data-lq-sp="print-short"]` ("พิมพ์ฉบับย่อ (A4 1-2 หน้า)" / "Print short version (A4, 1-2 pages)" /
  "打印简版（A4，1-2 页）"), on horoscope, palm and face reading only (page map `shortPrint`), sits right before it.
  It prints `LQPrint.shortA4(model)`: the figure (photo OFF by default), the summary, the main reading (first paragraph of up to five
  groups, cut at a sentence end), the 3-step plan with its colour / icon advice, the belief notice (the disclaimer line, also in every
  page footer) and the line "ฉบับย่อ · ฉบับเต็มมีครบทุกหัวข้อ เลือกพิมพ์ได้จากหน้าผลลัพธ์". Every sentence is the reading's own.
- Same privacy, footer and crisis rules as the full report: "include" OFF by default, no web address, brand + date on every page; in
  the crisis / calm state the control is hidden (the generic `[data-lq-sp]` rule), removed by sync(), and both `LQShare.print({ short:
  true })` and `LQPrint.print({ short: true })` refuse.
- Ctrl+P / the browser's print menu prints what it printed before: the full report (beforeprint builds the default report).
- Tests written first: `tests/unit/fortune-print-short.test.js` A1-A4 and `tests/e2e/fortune-print-short.e2e.mjs` H1-H8 (horoscope /
  palm / face reading × TH / EN / ZH: <= 3 A4 pages; summary, main reading, plan, belief notice, full-version line; Q5-style
  privacy; no address, brand + date; neutral figure; zero requests; no control text, labelled swatches; full still longer; crisis
  hides and refuses). Pre-build: 27 of 36 failed (H8 passes trivially when the control does not exist); after: 36 / 36.
- Locked sets untouched (R2, P1, S5, entry27 relock4 bytes unchanged). The layout / compact-bar e2e sets were run before and after.
- `tests/e2e/shard-weights.json`: fortune-print-short 74 s, LOCAL measurement (refresh from CI).
- Samples: `node tools/print-samples.mjs <dir> --fortune` now also writes 7-9 `*-A4-short-TH.pdf`.

## 2026-12-03: signrange5 (Fable K1-K4), honest label, owner inbox entry 47 (short A4 samples)

- scrubText over-cut (include off), test first in `tests/unit/fortune-print-signrange5.test.js`: a bare date piece ("7日", "8月",
  "May") or a one-character name no longer marks a kept sign range / period label as typed; a typed year within one of this year
  (CE / BE) no longer drops the period label. F1-F3 hold (K5). Left on the safe side: "คนเกิดวันศุกร์ ช่วงนี้: 7 พ.ย. – 7 ธ.ค. 2569" is cut.
- The short control says "1-2 หน้า" / "1-2 pages" / "1-2 页" (what the samples print).
- Entry 47 items 1, 2, 4, test first in `tests/unit/fortune-print-short-sentences.test.js` (B1-B4) and
  `tests/e2e/fortune-print-short-sentences.e2e.mjs` (S1-S3; horoscope / palm / face reading × TH / EN / ZH; a new file, the locked
  probes untouched):
  - a printed paragraph is a whole paragraph / list item of the reading, that unit without its lead-in clause ("… ดังนี้ ", "… as
    follows: ", "…如下："), or its start up to a sentence mark (. ! ? 。！？); never "…". Thai has no mark between sentences (a space
    also parts phrases), so a Thai unit over the limit is skipped for the next unit, and a group with none fitting is left out. The
    80 mm receipt keeps its own cut (locked entry27 E7b / Q7b).
  - a unit that is only a lead-in (ends in ดังนี้ / ต่อไปนี้ / ":" / a last phrase "สำหรับ…" / a bare connective; EN "as follows", ":",
    "and / but / with / or"; ZH "如下", "以下", "：") is skipped.
  - the belief notice prints once per page (the footer); the closing "หมายเหตุ" section keeps only the full-version line. The full
    report was checked: its notice is only the footer (once per page).
- Entry 47 item 3 (palm / face notice "เป็นหลักตำราลายมือ" / "เป็นหลักตำราโหงวเฮ้ง"): NOT done, stopped. Locked tests pin the exact
  astrology notice on the palm and face reading pages: `tests/unit/fortune-live.test.js` item 2 ("the disclaimer on every fortune
  page is exactly …", PAGES includes faceread and palm; locks fortune-live / fortune-cards / crisis-v3 / crisis-rules-1323),
  `tests/unit/fortune-layout.test.js` and `tests/e2e/fortune-layout.e2e.mjs` (fortune-layout), `tests/e2e/fortune-print-entry27.e2e.mjs`
  Q7b (palm / face 80 mm: "disclaimer missing" unless LINE.th; fortune-print relock4), and the print / share kits
  (print-report, fortune-share-print). Changing the text needs an owner-approved relock of those sets.
- Entry 47 item 5 ("ธาตุน้ำ · 69%" in words): NOT done. It is not a one-file change: the figure headline comes from palm.js
  (`head: ["plElName", "plElPct", "plElShape"]`), and words like "ธาตุน้ำเด่น เสริมด้วยไฟ" need new EN / ZH strings in the palm i18n
  files; the screen also shows the percentages (element bars, second element). No locked test was found pinning "69%" itself.
- Entry 47 item 6: `tools/print-samples.mjs --fortune` sets the four palm lines to the page's own line templates, slightly bent
  (synthetic test lines; synthetic camera, no photo, no person) for the palm samples only; their file names end in "-sample-lines".
- Follow-up (same day, after the fefc531d samples): the screen itself folds a long paragraph into parts at a space
  (fortune-read.js plan(): the overview cut and split()), and the print read each part as a paragraph, so a whole "part" still ended
  mid-sentence ("… คนมือธาตุน้ำมีจินตนาการสูง ชอบเพลง", "… เกิดวันพุธ ราศีกรกฎ"). fortune-read.js now marks each part with
  `data-lq-para` (its paragraph number); fromDom keeps it as a non-enumerable mark (the model's fields and the full report are
  unchanged), and the short version joins consecutive parts again (across a part's advice box) before choosing (unit B5, failed
  first). The browser check S1 now also reads the screen's paragraphs whole and fails on a part (8 of 9 failed on the previous print
  code; 9 / 9 after). The summary's key points (`.fa-summary li`) are whole elements of their own and are accepted as they are.
  fortune-print-short H7 now reads each option label whole (a Thai label is wrapped word by word in spans; the single word
  "ข้อมูล" in a reading was taken for the label).

## 2026-12-03: Fable review of 83beb7c9 (G1-G7), test first

All new tests failed on 83beb7c9 first (unit: signrange6 P1, P2, P5, P6; short-sentences B6, B7; short-groups S4, S5; browser:
fortune-print-short-sentences S4 / S5).
- G1 (privacy): fortune-share.js personalOf also returns `partner`: the partner's date as one pair ("20 กันยายน 2535", per form
  prefix hsP / rpB). scrubText treats its words and year like the birth date's, and a range with the partner's day-month at an end
  goes whole, labelled or not; the partner's year cuts a range also when it is this year or next (CE / BE): privacy wins over
  keeping a range. K1-K4 hold (P4). `tests/unit/fortune-print-signrange6.test.js` P1-P6.
- G2: a dot after an abbreviation or in a number is not a sentence end: in Thai text a dot ends a sentence only after a Latin word
  ("พ.ศ.", "ก.ค.", "10.30 น." never); in English not after a short abbreviation (No., Dr., vs., a.m., month / day names), a single
  letter, or before a small letter / digit. With no real end in the limit the unit is skipped (B6).
- G3: the main reading is taken only from the reading's own paragraphs when the page marks them (the fold's `data-lq-para`): no
  disclaimer, pointer to the beliefs picker or page note fills a slot; caution parts are skipped; a group with nothing left is
  left out. The summary's sentence is taken out of a main unit only where it stands on the unit's sentence boundaries (at its
  start or end; in EN / ZH also between sentence marks); a unit holding it inside a sentence ("前者显示，<summary>。") is skipped. Why the face sample showed it: that reading has no work / money groups, and its "สิ่งที่ควรทำ" group is caution parts
  plus a separate disclaimer paragraph, so the disclaimer and the next (non-reading) groups filled the slots (S4-S6).
- G4: lead-in endings also "ได้แก่", "เช่น", "including", "include(s)", "such as", "for example", "包括", "例如", "比如" (B7).
- G6: "Sep" / "September" are one month for the partner pair; a name "April Smith" goes while "Aries (Mar 21 – Apr 19)" stays (P5).
- G7: the parts of a folded paragraph are joined from the raw screen text and then cleaned once (`LQPrint.partsWhole`, used by
  fromDom for the first part; a date cut across two parts is found; P6).
- G5 (one-character names): not changed, reported. The share card's scrub (fortune-share.js patternsOf) skips values under two
  characters, so a one-character name ("明", "A") is not taken out of the text, on the card or on paper; K3 only stopped it from
  marking a range. Taking out one character everywhere would cut ordinary words ("明白"); a whole-word rule for such names needs a
  decision (the same scrub serves the share card).

## 2026-12-03: Fable review of 75677701 (H1, H2, G2 minor), test first

All tests in `tests/unit/fortune-print-signrange7.test.js` except H1f (a guard that sign ranges stay) failed on 75677701 first (8 of 9).
- H1 (privacy): with birth data off, the person's and the partner's day-month went only as "d month – d month" or with the full
  month word / the year; "Partner born 5 Sep", "Sep 5–9", "5 Sep to 9 Sep", "คู่ของคุณเกิด 5 ก.ย.", "5 - 9 ก.ย.", "5 ก.ย. ถึง 9 ก.ย.",
  "5/9 – 9/9", "9 月 5 号" printed, and a two-digit day left a shell ("คู่ของคุณ: - 25 ก.ย.", "Partner Sep", "伴侣 日至25日").
  scrubText now finds each day-month form whole (single date, one month for both days, "to" / "ถึง" / "至", numeric d/m; TH / EN /
  ZH, abbreviated or full month, with or without a year) and takes out the whole form when it holds the person's or the partner's
  day-month. A range with only the person's own day-month at an end and a sign / period label beside it stays (as before); the
  partner's always goes. The page's partner line ("(วันเสาร์ · 5 ก.ย. 2535)", horoscope.js compatWho) loses its date, its "·" and
  the partner's weekday, not "(วันเสาร์ ·)". K1-K4 and signrange2-6 still pass.
- H2 (claim rule): a birth or partner month "May" took every "may" out ("You may find luck" -> "You find luck"). An English month
  word now goes only as a date: beside a day or a year, after "in / of / during / since / until / from / born", or capitalised
  ("May" not as a sentence's first word: "May you find peace" is the verb). A typed month word (partner's month select) is no
  longer taken out as a plain word everywhere; "born in May," prints as "born,". A name is still taken out as typed.
- G2 (minor): "Mt.", "Rd.", "Ave.", "Ltd." (also "Co.", "Inc.") are not sentence ends; lead-in endings also "ประกอบด้วย", "อาทิ",
  "ดังนี้ครับ / ค่ะ", "namely", "e.g.", "i.e.", "详见下文", "分别是 / 分别为", "比如说".
- Known gaps (not changed): item 5, paragraph consistency: with the element balance in words on the card, the horoscope reading
  paragraph still shows "ธาตุน้ำ 94%". The share card's own scrub (fortune-share.js cardModel) still takes "may" out when the birth
  or partner month is "May" (the card, not the paper; the same rule would fix it there).

## 2026-12-04: owner inbox entry 63 item 2, "change the design, not the filter" (include OFF prints, does not clean)

Tests written first: `tests/unit/fortune-print-nousertext.test.js` U1-U6 (7 of 7 failed on 80d9a7f3) and
`tests/e2e/fortune-print-nousertext.e2e.mjs` N1-N5 (horoscope TH / EN / ZH, birth 15 May 2533, name, typed name-number text, partner
name + 5 Sep 2535; short A4, full A4, 80 mm receipt, ON). On 80d9a7f3 the e2e file failed 4 of 13 (N2 TH / EN / ZH: no neutral line,
the typed text was cleaned out instead; N4); N1 / N3 / N5 passed there (the old scrub already took those values out). After: 13 / 13.
`tests/e2e/shard-weights.json`: fortune-print-nousertext 30 s, LOCAL measurement (refresh from CI).
- With "include personal details" OFF the print path no longer cleans free text. fromDom reads every text through
  `LQPrint.paperText`: (a) a sentence holding the person's or the partner's date (day-month in any form, birth / partner year BE or
  CE, birth time, an age, a birth word with the birth month) is not printed at all (EN / ZH: that sentence; Thai has no sentence mark:
  the whole text); nothing is cut out of it, so no shell and no partner weekday is left; (b) a text holding anything typed (question,
  names, partner names, notes, a phone number) is not printed, and the neutral line `LQPrint.NEUTRAL` is printed in its place
  ("(ข้อมูลที่คุณกรอกไม่ถูกพิมพ์เพื่อความเป็นส่วนตัว)" / "(What you entered is not printed, for your privacy.)" /
  "（为保护隐私，你输入的内容不会打印。）"; a heading, label, caption or colour name holding typed text is left out); (c) no month-word
  filter runs over generated sentences ("You may find luck this month. It may rain." stays with a May birth month). A folded
  paragraph is judged whole. The short A4 and the 80 mm receipt are built from that model (E7b receipt rules unchanged).
- Sign ranges beside their label, the period label and other dates still print (U4). ON prints everything as before; scrubText()
  stays (share card rules, the locked signrange / entry27 E5 sets, and the ON path's call, which returns the text unchanged).
- No locked or repo test was changed or loosened: signrange1-7 test scrubText() itself, which is unchanged.
- Scripts: fortune-share.js v17 (fortune-print.js loads with its version), fortune-read.js v41, fortune-notice.js v18.
- Follow-up (same day, after the 7134cace samples): a fact (dt / dd, a label + value card, a list item with a bold label) whose value
  is not printed is left out whole, never its label alone (the 7134cace horoscope sample printed "แบบไทย" and "แบบจีน (ตรุษจีน)"
  with no value under "ปีนักษัตร": the value held the birth year's change-of-year date).
- What changes on paper with the default settings (Thai samples, same day, old vs new print code): only the full A4 horoscope.
  The cleaned birth line "เกิดวันพุธ (ไม่ระบุเวลา)" (the weekday line below it stays), the zodiac-year facts that held the birth
  year's dates, the year pillar's Lichun line and the life-path "วิธีคิด" line (it printed with its digits cut out) are no longer
  printed; the page breaks after them move up by those lines. The 80 mm receipts, the short A4 versions and palm / face reading
  are unchanged.

## 2026-12-04: coordinator gaps 7a / 7b (include OFF), test first

- 7a: `tests/unit/fortune-print-nousertext.test.js` U7 (failed first: 11 of 14 sentences printed) and e2e N1-N3 pieces. A sentence
  echoing a number taken from the birth / partner date is not printed: the day of month ("จากวันที่ 15 ลดเหลือหลักเดียว", "day 15",
  "the 15th", "15日" / "15号"; a day followed by a month, or after 月, is left to the day-month rules), a calculation line holding the
  date's day or month ("→", "=", "+"), an age worked out from the birth / partner year (this year minus it, or one less). Derived
  results that do not give the date back ("เลขวันเกิด 6") still print; an angle ("15°") is not the day.
- Paper vs the old code (Thai samples, same day): only the full A4 horoscope; besides the lines listed above, the line
  "จากวันที่ 15 ลดเหลือหลักเดียว (ยกเว้น 11, 22)" under "เลขวันเกิด" is no longer printed.
- 7b: the fallback print view (fortune-share.js buildPrint, the browser's print menu before fortune-print.js has loaded) copied the
  screen with no filtering. e2e N6 (fortune-print.js blocked) failed first in TH / EN / ZH (name, partner name, years, dates on
  paper). With include OFF it now prints only the header, the footer and a privacy notice ("เพื่อความเป็นส่วนตัว หน้านี้ยังไม่พิมพ์
  ผลลัพธ์ระหว่างเตรียมรายงาน กรุณากดปุ่มพิมพ์ในหน้าผลลัพธ์อีกครั้ง" / EN / ZH); ON: the screen copy as before (N7).
- Scripts: fortune-share.js v18 (fortune-print.js follows it), fortune-read.js v42, fortune-notice.js v19 (the numbers the coordinator set
  so they match the notice-school branch on merge).

## 2026-12-04: Fable review of aaa96d61 (NO): typed text left out by structure, not by pattern

Tests first: unit U8 / U9 (failed on aaa96d61) and e2e N8 (numbers page TH: phone / plate / house / account / name) and N9 (horoscope
numerology tab with a Thai name; EN with a 1-character name): 6 of 7 failed on aaa96d61 (N8 name passed).
- Source marking: an element that shows what the person typed, or values made from it, carries `data-lq-typed`; with include OFF
  fromDom leaves it out whole and prints the neutral line once in its place (dedup). Marked: horoscope `#hsResSub` (name + birth line),
  `#hsNameOut` (name-number letters), `#hsCompat` (partner block); numbers `#nmResNum` (the typed number / name), the `#nmStrip`
  block (digits / letters with values), `#nmPairsBlock`, `#nmPatBlock`, `#nmKala`, `#nmGoals`. The numbers reading `#nmNarr` is
  `data-lq-typed="numbers"`: its texts holding a digit (pairs with positions, sums) print as the neutral line; texts without a
  digit and every heading print as they are.
- Second layer (paperText) on normalised text: NFKC, zero-width characters removed, whitespace collapsed, case-insensitive. Values:
  `personal().free` (fortune-share.js: every text field outside the date fields and every name, any length). A number matches as its
  digits with any separator; Thai / Chinese / mixed values also with spaces removed (plate "1กข 2345"); a value over 12 characters
  also by its first 12 (a clipped nickname); a 1-character value only as a word.
- Not done (Fable "low"): synthetic forms '9/5', "'92", '92年', '九月五日', 'วัย 36' / '虚岁37', '7:30' vs '07:30', 'Your day number is
  15'.
- Scripts: fortune-share.js v19 (fortune-print.js follows it), fortune-read.js v43, fortune-notice.js v20, horoscope.js v29.

## 2026-12-04: integ-print-1205 (main 97239324 + fortune-print 92d6f2c8), entry 73 derived chart values, Fable "low" forms

Tests first (relock6, locked before the change; unit D2 / D3 / D5 / D6 failed on the merge d73e776c, D1 / D4 passed).
- With include OFF the paper keeps the weekday of birth, the zodiac sign, the Chinese animal year and the element, and leaves out what
  together can rebuild the birth date. Structural: the page marks those values `data-lq-derived`; fromDom leaves a marked element out
  silently (no neutral line), a DL value with its label, a table cell alone. Marked: horoscope sign degree, lagna fact card and lagna
  row (value, degree, coordinates line), the BaZi day and hour pillar cells and the pillar line, the zi-hour note, the birth year's
  Lunar New Year / month-5 / Lichun dates and the Sun longitude at birth ("142.13°"); astro the degree on each big card and the whole
  ascendant card; bazi / lek7 / lifegraph / taksa (lifecal-ui) the day and hour pillar columns and the true-solar-time line; compat a
  synastry line with an orb in degrees. Text second layer: a text stating the lagna / ascendant sign is not printed.
- Interpretation recorded: the Day Master (element + yin / yang + stem) counts as "element" and stays; generic angles (315°, palm and
  face angles) stay; today's date, the report date and the sign's fixed range stay (locked tests). No page offers an OFF mode on
  screen, so the screen is unchanged.
- Fable "low" forms now left out with OFF: '9/5' (month/day of the person or partner), "'92" / '92年', Chinese-numeral dates
  ('九月五日'), 'วัย N' / '周岁N' / '虚岁N+1', '7:30' vs '07:30' either way, 'day number is 15'.
- Scripts: fortune-share.js v20 (fortune-print.js follows it), fortune-notice.js v21 and fortune-read.js v44 (they load fortune-share.js
  by its version), horoscope.js v31, astro.js v17, lifecal-ui.js v10, compat-ui.js v4.

## 2026-12-04: relock10, Fable review of eab2c92d (NO)

Tests first: tests/unit/fortune-print-gaps10.test.js, tests/e2e/fortune-print-gaps10.e2e.mjs (~/LENSIQ-field/evals/fortune-print/relock10/).
With "include personal details" OFF:
- G1: a 1-character name is also found where the Thai reading writes it after คุณ / น้อง / พี่ ("คุณ明"; not before a Thai mark, so
  "คุณค่า" stays); paper (offFacts) and share card (fortune-share.js patternsOf).
- G2: a name typed with < > { } is also matched without them (the form palm.js / faceread.js / fortune-ai.js write).
- G3: a text holding the person's (or partner's) BaZi day or hour pillar (worked out in fortune-print.js from the birth date and time:
  Julian day number, 五鼠遁, neighbours near a day / hour boundary), three or more pillars in a row, or an exact age ("อายุ 43",
  "ตอน 43 ปี", "43岁", "age 43"; only when the page holds a birth date) is not printed. The luck-pillar table (lifecal-ui.js) and the
  report's BaZi headline (report.js) are marked data-lq-derived. The life-graph age list counts as exact ages (owner call open).
  Kept: Day Master, month / year pillar, today's and this month's pillar, the animal year, element, weekday, sign.
- G4: numbers: the score breakdown and the sum (numbers.html) are data-lq-typed="numbers"; a list label holding a digit inside the
  numbers reading ("คู่ 11") is left out (the reading headings stay); the numbers share card leaves out lines holding a number.
- G5: report "จัดทำสำหรับ <name>" is data-lq-typed (a name cleared from the field after the report is made is not printed).
- Orb: a bracketed whole-number degree of 10 or less ("(2°)", compat.js's rounded synastry orb) is not printed; "(120°)" stays.
- Scripts: fortune-share.js v21 (fortune-print.js follows it), fortune-notice.js v22, fortune-read.js v45, lifecal-ui.js v11, report.js v20.
- relock11 (same 17 checks in fortune-print-gaps10.e2e.mjs): E4's TH animal-year keep asked for "มะเมีย", which the bazi page never
  prints (not even with ON); now the year pillar 庚午 must be on the full OFF paper (ZH keeps "马"), plus any animal-year word the ON
  paper holds. Samples: tools/print-samples.mjs --fortune adds bazi, life graph and report A4.
- relock11 TH E4, why: on bazi.html the Thai animal-year names (ANIMALS_TH, "มะเมีย") exist only in lifecal-ui.js's เลข 7 ตัว
  renderer (lek7 page); the bazi renderer shows the year as the pillar 庚午 in Chinese characters, so "มะเมีย" is on neither the screen
  nor the ON paper (checked: ON A4 text holds no มะเมีย / ม้า). TH checks that replaced it, both on the full OFF A4: (a) "庚午" present;
  (b) for each of "มะเมีย", "ปีม้า", "午马", "午馬", "马年", "馬年": if the ON A4 holds it, the OFF A4 holds it too. Unchanged TH checks:
  no 庚辰 / 3-pillar run / exact age on A4, short, 80 mm; "เจ้าชะตา" on A4; ON prints 庚辰.
- relock12 / 13: the merit "chosen for your result" line on numbers.html (lensiq-merit.js) is data-lq-derived ("digit sum 14" from the
  typed number); the palm v2 title nickname (palm-v2-ui.js) is in a span data-lq-typed="name"; fortune-print.js reads headings and
  fortune-share.js the card gist without [data-lq-typed] parts with OFF. relock13 moves gaps12 P1's version check to the file that
  really loads palm-v2-ui.js (palm-switch-loader.js) plus palm.html's loader reference (stricter).
  Scripts: lensiq-merit.js v5 (nav.js v45), palm-v2-ui.js v6 (palm-switch-loader.js v4), fortune-share.js v22, fortune-notice.js v23,
  fortune-read.js v46.

## 2026-12-05: relock14, Fable review of f9cb2704 (NO)
- B1 typecheck: fortune-print.js 15 -> 0 and fortune-share.js 4 -> 0 errors (JSDoc types only: DAY_MONTH tuple type, fromDom options,
  the CSS link element, the receipt fit hook, the colour table, the include label); TYPECHECK_MAX unchanged.
- B2 share card: personal details off and a birth date known: a line holding a BaZi pillar is left out of the card; api.model reads
  the dialog's include object by .birth (an object was always truthy, so the relock12 gist rule never ran from the dialog).
- B3 / B4 dayMonth() reads the month words the selects write: EN "Month 5" (bazi / lifegraph / lek7 / taksa), ZH "五月" ... "十二月"
  (report); the person's day / hour pillar is then worked out and kept off paper in every language ("日柱庚辰", "Luck pillar 庚辰").
- B5 a paragraph the "read more" fold cuts mid-sentence (EN / ZH) prints as one paragraph ("a good chance of going smoothly today.");
  the locked N4 failed whenever the cut fell inside a sentence (date-driven wording, e.g. around midnight). Thai is cut at a space and
  stays as two paragraphs.
- Scripts: fortune-share.js v24 (fortune-print.js follows it), fortune-notice.js v25, fortune-read.js v48. The card keeps the line and takes the pillars out of it (the locked S2 needs the overview on the card).
- relock15: the question iching.js / tarot.js show back ("คำถาม: <q>…</q>") is in a span data-lq-typed="question": with personal
  details off it is on no paper and not on the card, also after the field is cleared (it used to print from the screen line).
  dream does not show the typed text back (checked). Scripts: iching.js v21, tarot.js v23.

## 2026-12-05: owner decision needed, relock17 vs relock18 (Fable review of df19b9a6, NO)

The coordinator asked to restore `tests/unit/fortune-print-gaps17.test.js` byte for byte to its relock17 lock (a596ee41) and to make
both relock17 and relock18 pass. They cannot both pass: two locked tests assert opposite things about the same source line and
the same function, so the code cannot satisfy both. Locked tests were not edited. This needs an owner decision.

The three pairs of opposite asserts (relock17 `relock17/fortune-print-gaps17.test.js` a596ee41, test "N1 one central reset";
relock18 `relock18/fortune-print-gaps18.test.js` 73f64aa5, test "S1 / S2 fortune-share.js: explicit snapshot, explicit reset, the
render observer only when there is none"):

1. fortune-kit.js `K.dropTick`
   - relock17: `assert.match(d[0], /resetSnapshot\(\)/, "K.dropTick resets the share snapshot");` and
     `assert.match(d[0], /LQShareSnap0 = null/, "K.dropTick drops the loader's copy");`
   - relock18: `assert.ok(k && !/Snap|snapshot/i.test(k[0]), "K.dropTick (also the kiosk switch) does not touch the snapshot (G4)");`
2. fortune-share.js `watchResults`: a submit listener
   - relock17: `assert.match(w, /addEventListener\("submit"/, "a form sent arms a new reading");`
   - relock18: `assert.doesNotMatch(sec, /armed|addEventListener\("(?:submit|click|pointerdown)"|visibilitychange/, "no arming, no event heuristics");`
3. fortune-share.js `watchResults`: no result on screen
   - relock17: `assert.match(w, /!anyResult\(\)[^\n]*resetSnapshot\(\)/, "no result on screen drops the snapshot");`
   - relock18: `assert.doesNotMatch(w, /resetSnapshot\(\)/, "nothing on screen drops the snapshot by itself");`

relock18 was written on the coordinator's round-8 instruction (Fable NO on 2a72c751: "K.dropTick / kiosk toggle must not drop the
snapshot", "no arming heuristics"); relock17 on the round-7 instruction. The coordinator offered to fix relock18 by a relock19
copy; changing a locked test's asserts was not done here without the owner (the same rule as for relock17).

A design that satisfies relock17 and Fable's G1-G5 / X1-X5 exists (in the working tree of integ-print-1205, not committed):
K.dropTick drops the snapshot again and a reading still on screen after it is taken off the screen with print / share off until
the next reading; the kiosk switch clears only the consent tick (the reading stays); a submit arms a replace only on pages without
build hooks; no result on screen drops the snapshot and parks it for that same reading (restored when it is shown again); ON shows
the names / birth the reading uses (X3); hooks added for X1 (report language), X2 (fengshui kua / again / language), X5 (horoscope
after show(), tarot again / back, planner). It fails relock18's three asserts above (and relock18 e2e G4 "dropTick keeps the
reading", G5 where a re-told face / palm reading does not hold the new nickname in its text).

Owner choices: (a) relock18's three asserts (and its e2e G4 dropTick / G5) are superseded by a relock19 copy in the relock17
direction (the working-tree design is then committed with relock19 tests for X1-X5), or (b) relock17 N1's three asserts are
superseded in the relock18 direction (as committed in c8900489 / df19b9a6), with X1-X5 fixed on that design.

## 2026-12-05: relock19, option (a) (coordinator), branch work only

Not to merge until the owner rules on relock11 TH and on relock17 vs relock18. relock17 is kept intact: the repo
`tests/unit/fortune-print-gaps17.test.js` is back to a596ee41, made the latest lock of its path again by
`relock19/fortune-print-gaps17.test.js` (same bytes as relock17's copy, locked with `tools/eval-guard.mjs lock`).

Design (fortune-share.js, fortune-kit.js, the pages): the page takes the snapshot when it builds a reading and again when it
re-composes one from its data (face / palm re-told, report language, fengshui kua / again / language); ON prints the names / birth
that reading uses (X3), OFF keeps every value one reading used. K.dropTick (consent withdrawal, relock17 N1) drops the snapshot; the
reading it belonged to, if still on screen, is taken off and print / share stay off until the next reading (W). The kiosk switch
clears only the consent tick (G4). A submit arms a replace only on pages without build hooks (G3); no result on screen drops the
snapshot and parks it for that same reading only (G1). Horoscope snapshots after show() (X5); tarot again / back and planner again
reset it.

New relock19 tests: gaps19 unit 3 (X3, X1/X2/X5 hooks, W) and e2e 16 (X1 x3, X2 x2, X3 x6, X5 x4, W x1); on df19b9a6 unit 0/3,
e2e 5/16.

Not done: superseding relock18 (`tests/unit/fortune-print-gaps18.test.js` 73f64aa5, `tests/e2e/fortune-print-gaps18.e2e.mjs`
2f8e120b). Editing those locked repo files was refused by this session's permission system (twice); it needs the owner. Until then
they fail where they contradict relock17 / X3: unit S1/S2 (fortune-share asserts), S1/S2 pages (horoscope LQSnap position), S3
(loader LQSnapHooked); e2e G4 dropTick x2 and G5 palm TH (24 of 26 checks pass... see the run log). Planned relock19 mapping of the
relock18 output checks (each kept or stricter): G1 x4, G2 x9, G3 x3, G4 kiosk x5 unchanged; G4 dropTick x2 -> W (off screen, no
paper, not allowed, B = fresh page); G5 x3 -> the re-told nickname on ON and never the old one, OFF neither, a condition wait (X4);
plus X3 x6 (gaps19).

## 2026-12-05: print round 10 (owner inbox entry 76, items 1-3), branch work only

Tests first: relock20 (`~/LENSIQ-field/evals/fortune-print/relock20/`, NOTE.txt with the full before / after mapping), locked
in 74924ec7 before any measurement. No code change this round; relock1-19 field folders untouched; no locked file edited.

- Item 1, relock19 supersedes relock18 (option (a)). The eval-guard supersede form: `evals-locks/fortune-print.sha256` gets a
  ledger line ("relock19 supersedes relock18" and why) and `# retired` lines for `tests/unit/fortune-print-gaps18.test.js`
  (73f64aa5) and `tests/e2e/fortune-print-gaps18.e2e.mjs` (2f8e120b), which are removed from the repo in the same commit; their
  relock18 copies stay in the field folder. Every relock18 check that does not contradict relock17 N1 / relock19 X3 is carried
  into `tests/unit/fortune-print-gaps20.test.js` (5 tests; 0/5 on 2a72c751, 5/5 here) and `tests/e2e/fortune-print-gaps20.e2e.mjs`
  (26 checks, 26/26 here): G1-G3 and G4 kiosk unchanged; G4 dropTick x2 -> W (zodiac ZH, lifegraph TH: the reading leaves the
  screen, no paper, not allowed, personal() empty of A, then B = a fresh page); G5 x3 -> re-told nickname with a condition wait
  (old nickname on no paper / card at all, ON holds the new one / none). Harness fix: both pages of a pair start at the same
  clock minute (relock18 G2 report/zh failed on correct output across a minute boundary, "22:59" / "23:00"; seen this round).
- Item 2, relock11 TH E4 under the Q5 standard: `tests/e2e/fortune-print-bazi-year.e2e.mjs`, bazi TH / EN / ZH x the 15th of every
  month of 2026 (36 checks): OFF papers / card hold no 庚辰 / pillar run / exact age; ON prints 庚午 and 庚辰; the full OFF paper
  keeps 庚午, the Day Master label and every animal-year word ON prints. Pre-fix eab2c92d: 0/36 (OFF papers print 庚辰);
  here: 36/36. Found: relock11's unconditional ZH "马" keep is met only by unrelated text (the word "马上" in a sentence picked by
  the month) and fails on correct output on 6 of the 12 clocks; in the new file it is conditional like TH. gaps10 E4 ZH is left as
  locked: open gap, it fails on correct output from 2027-02-01 (Fable review of round 10; corrects "after 2027-02-04 (Goat year)"
  written here first, also in relock20/NOTE.txt, which is locked and stays as written); needs a relock decision before then.
- Item 3, leak sweep: 16 pages with input (horoscope, zodiac, astro, bazi, taksa, lek7, lifegraph, fengshui, numbers, iching,
  tarot, dream, planner, report, faceread, palm) x TH / EN / ZH x (A's reading; then the fields changed to B and the language
  switched): OFF A4 / short / 80 mm and the OFF card hold no name, birth year (BE / CE), time, phone or typed question of A or B:
  96/96 clean (fortune and luckycolor take no personal input). No new leak, so no scope cut: print and share stay on every page.
  The sweep probe is not a locked test (copy and log in the relock20 folder). Its limit: on 2a72c751 the same probe is also
  clean (16/16, report / face / palm / fengshui TH+EN), so it catches typed values reaching paper, not the snapshot-order cases
  that gaps17-20 lock; those locked files are the control for that class.
- Round 10 checks on aa3a4cbe (local): eslint 0 errors; eval-guard check fortune-print (relock19 / 20) OK, repo and repo --field
  OK (592 locked, 31 retired); mode-check OK; pii-scan tracked / range clean; typecheck report 596 (max 607); `npm run typecheck`
  was red on 7782b868 (palm.js passes LQSnap({ again }), the Window type allowed only { add }): types/lensiq-globals.d.ts fixed,
  green. Unit 3527/3528 (the one: load-guard "under 50 ms on an idle machine" at load ~75; 21/21 when re-run). e2e fortune-print*,
  fortune-share*, speed-budget: 798 passed, 3 failed: fortune-print-report-en tarot/en A4 / A5 "control text on paper: Home"
  (random spread wording matched the nav word; 20/20 on re-run, open flake), fortune-share-print-webkit (playwright not installed
  locally; runs on the CI macOS shard). Samples: ~/Desktop/LENSIQ-review/fortune/print-samples/2026-12-06-aa3a4cbe/ (14 PDFs,
  no 2533 / 1990 / 07:30 / 庚辰 in their text).
