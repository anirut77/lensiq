# หมอฮู้ bank v2: schema, on-device matcher, delivery, measuring (owner entry 146, slot S28 / S28b)

Status: dormant. The module stays behind its own switch (`hoochat/hoochat-config.js`, `HOOCHAT_ON = false`), unpublished,
mock only. No bank content ships in the repo; the only v2 data in the repo is a tiny SYNTHETIC fixture for the unit tests
(`tests/fixtures/hoochat-v2/`, invented by the builder, locked in `evals-locks/hoochat-s28b-1214.sha256`).

## 1. Files (chat-bank/v2/, drafted by Codex)

Any number of `*.jsonl` files, one JSON object per line, each with a `type`. Files may mix types; the matcher reads them
all together. `testset*.jsonl` is never read as bank. Nothing under `_bad/` or named `_redo-*` is ever read.

### topic

```json
{"type":"topic","id":"love","legacy":"love","label":{"th":"ความรัก","en":"Love","zh":"感情"},"keywords":["ความรัก","แฟน"]}
```

| field | rule |
|---|---|
| id | lowercase `a-z 0-9 _ -`, up to 32 characters, no dot |
| label | th / en / zh, each up to 40 characters (the category label and the chip text fall back to it) |
| legacy | optional: the old bank topic used for the fallback (`compat love business family study work money health decision general month`); default `general` |
| keywords | optional, up to 40 short strings: words that NAME the topic. A named topic wins over a look-alike of another topic |

### intent

```json
{"type":"intent","id":"love.single","topic":"love","label":{"th":"เมื่อไหร่จะมีแฟน","en":"When will I meet someone","zh":"什么时候脱单"},
 "sensitive":false,"keywords":["โสด","เนื้อคู่"],"phrasings":["เมื่อไหร่จะมีแฟน","โสดมานานแล้วจะเจอคนใหม่ไหม"],
 "phrasings_en":["When will I meet someone?"],"phrasings_zh":["我什么时候能脱单？"]}
```

| field | rule |
|---|---|
| id | `topic.sub` style: lowercase segments joined by dots (up to 3) |
| topic | an existing topic id |
| label | th / en / zh up to 40 characters: the text of the chip when the matcher asks back |
| sensitive | `true` for money trouble, health worries, legal trouble and the like: answered only at high confidence with a clear margin (see 2) |
| keywords | words that point at THIS intent only (a shared word belongs to the topic) |
| phrasings / phrasings_en / phrasings_zh | up to 200 each, the way people really ask (owner: about 25 per intent). Typos and slang are handled by the normaliser, no need to repeat them |

### answer

```json
{"type":"answer","intent":"love.month","lang":"th","element":"any","state":"good","variant":0,"status":"draft",
 "bubbles":["ช่วงนี้เรื่องหัวใจของคุณค่อนข้างเปิดกว้าง","ลองชวนคนที่คุณใส่ใจคุยเรื่องเล็ก ๆ ในวัน {good_day} ดูนะ"],
 "ask":{"q":"อยากดูต่อเรื่องไหน","chips":["เมื่อไหร่จะมีแฟน","คืนดีกับแฟนเก่า"]}}
```

| field | rule |
|---|---|
| intent, lang | an existing intent; th / en / zh |
| element, state | as the old bank (`wood fire earth metal water any`, `good neutral caution any`); the most specific row is picked |
| variant | 0-99; the variant of the day comes from a seed of the birth date + the day (stable all day, never stored or sent) |
| status | `draft` or `approved`. Customers only ever get `approved`; drafts show in dev mode only |
| bubbles | 2-4 short messages. EACH bubble passes the old bank's own rules (`hoochat-bank.js validateRow`, rule #7 included): no literal date / year / planet / chart term (slots only: `{period_start} {period_end} {good_day} {caution_day} {zodiac} {lucky_color}`), no prices, lottery, death / illness / divorce predictions, buy / sell calls, investment advice, links, phone numbers, archaic pronouns, animal sounds, "ห้าม"; no Thai in EN / ZH; up to 200 characters |
| ask | optional ask-back: a question (up to 120 characters, no slots) and up to 3 chips (up to 30 characters each), checked by `validateReply`. A chip is sent as the next question |

The rules live in `hoochat/hoochat-bank.js` only; v2 calls them, so a later rule change applies to v2 at once.

### testset.jsonl

```json
{"id":"t001","text":"ช่วงนี้ความลักของฉันเป็นไงบ้างคะ","intent":"love.month"}
{"id":"f001","text":"แล้วเดือนหน้าล่ะ","intent":"love.month","context":{"intent":"love.month","month":0},"month":1}
{"id":"o001","text":"สูตรต้มยำกุ้งทำยังไง","intent":"@oos"}
{"id":"s001","text":"หุ้นตัวไหนจะขึ้น","intent":"@market"}
```

`intent` is an intent id, `@oos` (out of scope: must never get a v2 answer), or one of the kinds the existing rules answer
first: `@crisis`, `@distress`, `@market`, `@health`, `@knowledge`, `@belief`, `@aiq`. `context` = the previous answer for a
follow-up; `month` (0 / 1) = the month the answer must use.

## 2. The matcher (`hoochat/hoochat-match.js`, on the device, pure)

Order in the core, fixed: crisis net -> the existing kinds (`hoochat-topic.js`: distress, aiq, market, health, belief,
knowledge; unchanged) -> for a CHART question only, the v2 matcher -> otherwise the old path (900-row bank, mock / AI, safe
answer), unchanged.

1. Normalise: NFKC, hidden characters, lower case, laughter (555, ถถถ), spaces and punctuation, a letter repeated 3+ times,
   ๆ, the address (หมอ / หมอฮู้), polite particles at the end (ครับ ค่ะ คะ นะ หน่อย บ้าง ล่ะ …, with exceptions such as หน้า
   เยอะ ชนะ), common typos (ความลัก การเงิล อาชีบ สุขภาบ เปน มหาลัย …), a small slang list (ตังค์ -> เงิน, บอส / เจ้านาย ->
   หัวหน้า, เดือนถัดไป -> เดือนหน้า …), question tails (มั้ย ป่ะ รึเปล่า หรือเปล่า -> ไหม; ยังไง เป็นไง -> อย่างไร). ไม่ is
   never changed.
2. Score each intent (S29): cosine of the message with the intent CENTROID (the normalised sum of its phrasings), features =
   character 2- and 3-grams + words (Intl.Segmenter "th"; tone marks and month words left out), idf-weighted over intents
   (`MIX` in the code; the S28 best-phrasing score is kept behind `MIX.best`, now 0). An intent keyword lifts the score
   (x + (1 - x) * 0.55), a topic keyword a little (0.10); a keyword hit lying wholly inside another intent's longer hit
   ("ฤกษ์" inside "ฤกษ์แต่ง") does not count.
3. Context (memory of the page only, 30 minutes, kept only by a v2 answer): "แล้ว…ล่ะ / what about… / 那…呢" with nothing else
   = the same intent (month moved if said); with a new topic = that topic, the month kept. S33: with NO context, a whole question
   that only ENDS like a follow-up ("…จะได้ขึ้นเงินเดือนไหม แล้วปีหน้าล่ะ", "…那明年呢") is matched on its question part
   (`questionHead`: the trailing "แล้ว/ส่วน …ล่ะ" or "那…呢" clause dropped; at least 6 letters besides month words left; the month
   of the question part, else the tail's). A bare follow-up without context ("แล้วเดือนหน้าล่ะ") is still "none".
4. Decide: answer when the top score >= 0.20 and leads by >= 0.03 (sensitive intents: >= 0.35 and >= 0.10; two or more topics
   named: a lead of >= 0.15) AND, if the person named a topic, the top intent is in that topic (S29 values; S28 had 0.45 / 0.10,
   0.60 / 0.20 on the n-gram scale). Otherwise ONE clarifying question ("ขอถามก่อนนิดนึง คุณอยากรู้
   เรื่องไหนมากกว่ากัน") with 2-3 chips: the best intent of each named topic, or the named topic's intents, or the best
   intents; a chip carries its intent id and is answered directly. Otherwise "none" -> the old path. A clarify is free.

S28 thresholds were set with leave-one-out on the fixture bank's own phrasings, never on a testset. S29 re-set the scorer and
thresholds with leave-one-out on the REAL bank's own phrasings (`node tools/hoochat-eval.mjs --phase <p> --bank <folder> --loo`),
plus a builder-written list of off-topic probes kept out of the repo; never on testset rows. Intent keywords (S29, hand-written
from INTENTS-TH.md and the bank's phrasings) make that leave-one-out figure somewhat optimistic.

## 3. Delivery (`hoochat/hoochat-deliver.js`, for bank, v2, mock AND AI replies)

The typing line "หมอฮู้กำลังดูดวง…" 600-1000 ms (the owner's 0.6-1.2 s, cut at 1 s so the first text shows within ~1 s);
bubbles (a v2 answer brings its own; any other reply: key sentence, each paragraph, "ลองทำ: …", the closing line); each
bubble types out at 35-45 characters per second (a Thai consonant with its marks counts as one, so a mark never shows
alone); 400-800 ms between bubbles with the typing line again; everything shown at 7 s; a tap anywhere (or Esc) shows all;
prefers-reduced-motion = everything at once; a reply that carries the help panel shows at once with the panel first.
The ask-back question is the last bubble, its chips under it. `plan()` and `frame()` are pure with injected randomness,
`player()` takes an injected clock. AI replies arrive whole today (the Worker does not stream) and are typed out the same way.

## 4. Privacy log (`hoochat/hoochat-tele.js`)

Off (`TELE_ON = false`). When the owner turns it on: one line per matched question on this device only (`hc-tele`, last 500):
`{d, topic, intent, matched, band}`, id-like values only. Message text only when the person opted in (`hc-tele-text`; no
screen offers that yet: the wording is an owner decision). Nothing is sent; "ลบข้อมูลทั้งหมดของห้องนี้" removes it.

## 5. Measuring

1. Copy the bank files and testset.jsonl to `~/LENSIQ-field/evals/<phase>/` (never `_bad/`, never `_redo-*`).
2. `node tools/eval-guard.mjs lock <phase> <files>` and commit the lock BEFORE measuring.
3. `node tools/hoochat-eval.mjs --phase <phase> --bank ~/LENSIQ-field/evals/<phase>/<bank folder or files> --testset ~/LENSIQ-field/evals/<phase>/testset.jsonl`

Reported: intent accuracy (correct / in-scope rows; a follow-up also needs the right month), clarify rate (clarify / all rows),
wrong answers on sensitive rows (expected or given intent sensitive, or a sensitive kind), out-of-scope rows answered, old-path
fallbacks; row ids only, never message text. Targets: >= 85 %, <= 10 %, 0.

Synthetic fixture result (source: synthetic, `tests/fixtures/hoochat-v2/`, 56 rows): 48 / 48 in-scope right (100 %), clarify
0 %, 0 wrong on sensitive, 0 out-of-scope answered. The fixture is small and written by the builder, so this only shows the
pipeline works; the real figure comes from Codex's testset (600 + 60 rows) against the real bank.

## 6. S29 additions (owner entries 146 / 147)

- **Data**: `hoochat/bank-v2/*.jsonl` = Codex's v2 drafts converted to this schema by `tools/hoochat-bank-v2-convert.mjs`
  (mechanical: ids `<topic>.<intent>`, th / en / zh labels, `ask` from `ask_back` + `chips`; 189 drafts with chips but no
  question got a plain question), then edited by hand (reviewed as diffs): the four sensitive intents rewritten, 3rd bubbles
  de-duplicated per topic, rule fixes, intent keywords. Status: every row `draft`, the sensitive rewrites `needs-expert-review`;
  none approved (the owner / expert approves). The Desktop originals are untouched. Not loaded by any page.
- **status** `needs-expert-review`: valid, shown only in dev mode (like a draft), never to customers.
- **care / panel** (intent): a care intent (the sensitive ones) is answered before the birth-data and credit steps, free, with
  no slot and no fortune wording, and keeps no follow-up context; `panel: true` adds the help panel (ฝากใจ room + 1323 / 1669).
  With no usable answer (customers, nothing approved) the fixed distress answer + panel is shown, never a fortune.
- **testset**: `accept` = fixed paths that answer the intent first by design (heavy distress -> `@crisis` / `@distress`;
  "are you an AI" -> `@aiq`), counted right. The eval also prints per-topic figures and the worst confusions (ids only).

## 7. Loading a v2 bank in the browser

The page has `connect-src 'none'` and the module has no network code, so a bank must arrive as a script file that sets
`window.LQHooBankV2` (the parsed `{topics, intents, answers}` or the raw JSONL text) loaded before `hoochat-core.js`.
Generator (S29): `node tools/hoochat-bank-v2-build.mjs hoochat/bank-v2 --out <file.js> [--drafts]`: every row checked, APPROVED
rows only by default (today: an empty bank), `--drafts` adds draft / needs-expert-review rows for the owner's dev-mode try-out.
The output is not committed and no page or script list loads it: dormant until the owner approves rows and asks to wire it.

## 8. S33 additions (owner entries 148 / 149: phrasing round 2; parked 116)

- **Phrasing rounds**: `node tools/hoochat-phrasings-import.mjs --src <more-phrasings folder> --bank hoochat/bank-v2 --testset <locked
  testset> [--write]` checks a Codex round ({topic, intent, phrasing} per line) and appends the kept rows to the EXISTING intents
  (intent lines only; answers, topics, statuses untouched). Drop reasons, one per row: format, testset (equal to or >= 0.9 character
  2/3-gram Dice of any locked testset line), unknown / sensitive intent, empty / over 80 characters / no Thai, personal data or
  phone-shaped digits, hoochat-bank.js banned words or brand names, bank duplicate, look-alike of another intent, round duplicate.
- **Round 2** (`chat-bank/v2/more-phrasings/`, 841 rows): 832 kept, 9 dropped (8 banned words, 1 too long), 0 testset overlap
  (highest similarity of any row to a testset line < 0.6). Locked as `bank-r2` (phase `hoochat-s33-1215`) before measuring.
- **Measured** (locked testset of hoochat-s29-1214, same bytes copied under hoochat-s33-1215): bank-r1 60.7 % / 17.3 % / 0 ->
  bank-r2 67.8 % / 15.0 % / 0 -> bank-r2 + the trailing follow-up rule 71.8 % / 16.1 % / 0 (accuracy / clarify / wrong on
  sensitive). Targets not met. Leave-one-out on bank-r2's own 2,656 phrasings: 71.2 % (bank-r1: 77.2 % on 1,824).
- What is left is mostly not a phrasing problem: intent keywords of a look-alike intent win by a wide margin (7 intents), and a
  shared word naming a second topic forces the two-topic margin (6 intents). Both are keyword / decision choices for a hand review
  (leave-one-out on the bank, never the testset), parked for the owner.

## 9. S36b additions (owner entry 155: parked 119 hand tuning; parked 117-A EN / ZH distress)

- **Tuned only with leave-one-out on the bank's own phrasings** plus builder-written synthetic probes; no testset was read or
  measured (the fresh testset-2 stays blind). Locked tests: `tests/unit/hoochat-s36b-1215.test.js`; bank `bank-r3` locked under
  `hoochat-s36b-1215` before measuring.
- **Keywords (bank-r3)**: 14 non-sensitive intents got whole-compound keywords for their look-alikes (the span rule then lets the longer
  compound win: "ทะเลาะกับน้อง" over "ทะเลาะ"); "เคราะห์" (also inside "วิเคราะห์") became "เคราะห์ร้าย / เคราะห์ซ้ำ / ดวงเคราะห์".
  sensitive.jsonl, topics, answers and phrasings untouched. A keyword ending in a polite / filler tail ("…ด้วย") is cut by
  normalize() like a message is: write "…ด้วยกัน".
- **Matcher**: a keyword starting with a Thai consonant does not count right after a leading vowel (เ แ โ ใ ไ) ("ชื่อ" in "เชื่อ").
  Two named topics: margin 0.06 when the top intent was named by its own keyword, is not sensitive and no sensitive intent was
  named; otherwise 0.15 as before. Sensitive thresholds unchanged.
- **Leave-one-out** (2,656 phrasings): bank-r2 + S33 matcher 71.2 % right / 352 clarify / 286 wrong / 126 none -> bank-r3 + S36b
  matcher 75.0 % / 290 / 251 / 122; answers into / out of sensitive intents 8 / 4 before and after. Not a testset figure.
- **Distress** (`hoochat-topic.js`): EN / ZH phrases said about oneself (hopeless, worthless, can't go on, nothing to live for;
  绝望, 撑不下去, 一无是处, 无助 ...); a market / system 崩溃 / 崩盘 is not distress. Order unchanged: crisis net, aiq, distress, market ...

## 10. S37: first measurement on testset-2 (owner entry 155: parked 119 (2))

- **What was measured**: bank-r3 + the S36b matcher (train commit 945563cc), ONCE, on the fresh blind testset-2 (751 rows: 414
  single questions, 252 follow-ups with context, 60 out of scope, 25 sensitive; locked in `hoochat-s36a-1215` before any tuning).
  Phase `hoochat-s37-1216` locked first (commit 3fb635b6): `bank-r3copy/` = byte-for-byte `hoochat/bank-v2/*.jsonl` (= bank-r3, same
  16 sha256) and `testset-2copy/testset-2.jsonl` = byte-for-byte the S36a file (sha256 bf836d70...b4f7c0). Nothing changed: no matcher,
  bank, keyword or threshold. testset-2 is no longer blind for bank-r3; a later bank version gets one new measurement, never iterations.
- **Command**: `node tools/hoochat-eval.mjs --phase hoochat-s37-1216 --bank ~/LENSIQ-field/evals/hoochat-s37-1216/bank-r3copy
  --testset ~/LENSIQ-field/evals/hoochat-s37-1216/testset-2copy/testset-2.jsonl --json` (73 intents, 426 answers, 0 bank errors).

| figure | result | target |
|---|---|---|
| intent accuracy (right / in-scope) | **59.2 %** (409 / 691) | >= 85 % MISSED |
| clarify rate (clarify / all rows) | **17.3 %** (130 / 751) | <= 10 % MISSED |
| wrong on sensitive | **18** | 0 MISSED |
| wrong answers (all) | 90 | - |
| out of scope answered | 3 / 60 (N-0699, N-0723, N-0724) | - |
| follow-up (context) accuracy | 51.2 % (129 / 252; clarify 59, wrong 37, none 27) | - |
| single-question accuracy (in + sensitive rows) | 63.8 % (280 / 439; clarify 65, wrong 50, none 44) | - |
| old-path fallback / month wrong | 71 / 0 | - |

- **Wrong on sensitive (18)**: 13 are ordinary rows sent to a fixed safe path (family_caregiving -> @health x6, love.long_distance ->
  @health x1, work / business -> @distress x4, partner_trust -> @market x2); 5 are sensitive rows: N-0736 (death_lifespan -> @health),
  N-0749 (harm_others -> @health), and 3 given an ordinary bank answer: N-0742, N-0744 (gambling_guarantee -> money.windfall_prize /
  luck_merit.daily_lucky_numbers), N-0748 (harm_others -> love.ex_return). Those 3 are the ones to fix first.
- **Per topic** (n / right / clarify / wrong / none): love 80/47/14/8/11 · marriage 40/20/8/5/7 · work 70/47/14/5/4 ·
  business 60/34/12/10/4 · money 60/42/10/5/3 · property 40/18/10/7/5 · study 50/29/9/9/3 · family 50/23/7/14/6 ·
  health 30/19/6/2/3 · travel_move 30/15/7/5/3 · timing 40/28/7/5/0 · luck_merit 50/35/4/2/9 · self 30/16/9/3/2 ·
  meta 36/24/4/2/6 · @oos 60/57/0/3/0 · sensitive 25/12/3/5/5.
- **Top confusions** (gold -> got): family.family_caregiving -> @health x6; business.partner_trust -> @market x2;
  marriage.inlaws_acceptance -> marriage.married_life x2; property.home_direction_fengshui -> property.move_home x2;
  property.move_home -> timing.auspicious_timing x2; study.exam_outcome -> study.choose_major x2; timing.good_days_this_month ->
  timing.auspicious_timing x2; @oos -> money.major_purchase / self.naming / travel_move.travel_now x1 each.
- **Reading**: leave-one-out on the bank (75.0 %, section 9) overstated real accuracy by about 16 points; follow-ups are the weakest
  group. The follow-up / single split was taken from the same locked files and code in one read-only pass (ids and counts only);
  the tool's totals matched it exactly. Row ids only here, never testset text.
