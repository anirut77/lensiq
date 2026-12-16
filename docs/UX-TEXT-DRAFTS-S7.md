# UX text drafts — S7 brand layer (owner entries 114-117)

Consumer fortune brand **ฝากดวง** and mascot **หมอฮู้**, behind the ONE UX switch (`window.LQUX.on()`, owner entry 113).
All names below are DRAFTS for the owner / expert. EN and ZH hold no Thai. B2B products (OMR, exam, gate, crowd, …) keep
LENSIQ: the brand is applied only on pages with `<html class="lq-ft">`.

Every name lives in ONE place: `NAMES` at the top of `lensiq-ux-brand.js`. A rename is one change there; `TEXT` fills
`{brand}` / `{mascot}` from it, and the title rule (`brandTitle`) is built from it.

## Names (`NAMES`)

| id | TH | EN (draft) | ZH (draft) | note |
|---|---|---|---|---|
| `brand` | ฝากดวง | FakDuang | FakDuang | fortune pages only |
| `fakjai` | ฝากใจ | FakJai | FakJai | venting room (S8 module), working name |
| `mor-hoo` | หมอฮู้ | Master Hoo | 胡大师 | fortune mascot (entry 116/117: not "Doctor Hoo") |
| `p-hoo` | พี่ฮู้ | P'Hoo | 胡哥 | ฝากใจ mascot (same owl, hoodie, no glasses); art = หมอฮู้ files until V01 lands |

API: `LQBrand.name([lang])`, `LQBrand.name("fakjai", [lang])`, `LQBrand.mascotName([lang])`,
`LQBrand.mascotName("p-hoo" | "mor-hoo", [lang])`. `LQBrand.DRAFT = {th: false, en: true, zh: true}`.

## Words (`TEXT`)

| key | TH | EN | ZH | where |
|---|---|---|---|---|
| `logo.aria` | {brand} หน้าแรกดูดวง | {brand}, fortune home | {brand} 占卜首页 | header logo label (logo links to fortune.html when on) |
| `mascot.alt` | {mascot} ผู้ช่วยของ{brand} | {mascot}, the {brand} helper | {mascot}，{brand} 的小助手 | hub mascot figure label (other mascots are decorative, `aria-hidden`) |

Visible text added: the brand name in the header logo and in page titles ("… | ฝากดวง"), the mascot name under the hub
mascot, the brand name on the share card header. No new reading text: readings stay byte-identical. หมอฮู้ is not given a
speaking line yet (no place reads naturally without editing S1-S3 text); proposal for the expert: the S1 hub lead could become
"เลือกเรื่องที่อยากรู้ แล้วหมอฮู้จะแนะนำศาสตร์ที่เหมาะให้" (S1 owns that key `hub.lead`).

## Assets

`art/brand/` — made by `python3 tools/ux-images.py --brand` from `~/Desktop/LENSIQ-review/brand/` (byte-identical on re-run).
24 files, 209 949 bytes in the repo. PNG fallbacks only up to 192 px (no 512 / 1024 PNG, no transparent original).

| file | avif | webp | png |
|---|---|---|---|
| mor-hoo-64 | 2 249 | 2 636 | 2 212 |
| mor-hoo-192 | 7 256 | 9 416 | 9 610 |
| mor-hoo-512 | 19 237 | 32 550 | — |
| fakduang-icon-night-64 | 1 327 | 1 506 | 1 830 |
| fakduang-icon-night-192 | 5 022 | 6 880 | 7 494 |
| fakduang-icon-night-512 | 13 472 | 23 898 | — |
| fakduang-icon-cream-64 | 1 296 | 1 454 | 1 805 |
| fakduang-icon-cream-192 | 5 142 | 7 134 | 7 622 |
| fakduang-icon-cream-512 | 14 019 | 24 882 | — |

`art/ux/` — made by `python3 tools/ux-images.py` from `~/Desktop/LENSIQ-review/ux/images-in/`; `art/ux/manifest.json` lists
every code, its files and bytes. Now: P01 8 files 109 244 bytes; P02 8 files 114 035 bytes (offered in `POSES`; no page
uses them yet: wiring is S10's); 97 of 99 codes missing, 0 empty.

What a page asks for when the switch is ON (fortune.html, Chrome, 2x screen): favicon night-64.png 1 830 + logo
night-64.avif 1 327 + hub mor-hoo-192.avif 7 256 (+ the sheet mascot mor-hoo-64.avif 2 249 when a topic is opened) ≈ 10.4 KB;
the share card adds mor-hoo-192.webp 9 416 once a result is shared. Switch OFF: 0 requests, 0 bytes.
Print and kiosk use the cream icon (`<source media="print">`; kiosk = cream only, favicon too).

## Image pipeline (`tools/ux-images.py`) — owner entries 118-120 (direct files, no sprite sheets, no slicer)

1. The owner's generator (`ux/gen_codex.sh`, jobs in `ux/image-jobs.tsv`: code, WxH, transparent yes/no, prompt) writes
   `~/Desktop/LENSIQ-review/ux/images-in/<CODE>.png` (99 codes).
2. `python3 tools/ux-images.py --report` prints counts only: codes · present · unchanged · to encode · missing · empty.
3. `python3 tools/ux-images.py` encodes every new or changed code (source sha256 differs from the manifest, or an output is
   missing; `--force` = all; `--only P03,V01` = these) and rewrites `art/ux/manifest.json`. Originals are only read.
   Per code: AVIF + WebP at each step, plus a PNG fallback (transparent, steps <= 192 px) or a JPEG fallback (opaque).
   Steps (longest side): P / V / S 64 · 192 · 512; Z / R 64 · 192; D 480 · 960; B / K 540 · 1080; T 375 · 750.
   Names: P `mor-hoo-pNN`, V `p-hoo-vNN`, S `fakduang-sci-sNN`, D `fakduang-diagram-dNN`, B `fakduang-bg-bNN`,
   K `fakduang-kiosk-kNN`, Z `fakduang-zodiac-zNN`, R `fakduang-sign-rNN`, T `fakduang-tarot-tNN` (T: `"approved": false`,
   pages keep the current tarot art until the owner approves).
4. Manifest format (sorted keys, no timestamps):
   `{"format": 1, "dir": "art/ux/", "codes": {"P01": {"class": "P", "name": "mor-hoo-p01", "use": "...", "transparent": true,
   "approved": true, "src": {"sha256": "...", "px": [1024, 1024], "bytes": 1214544}, "files": [{"path":
   "art/ux/mor-hoo-p01-192.avif", "fmt": "avif", "size": 192, "px": [192, 192], "bytes": 8622}, ...], "bytes": 109244}},
   "missing": [...], "empty": [...], "total_bytes": 223279}`. Use: pick the smallest `size` >= 2 x CSS px; avif / webp as
   `<source>`, png / jpg as the `<img>` fallback.
5. Wire a code: add it to `POSES` in `lensiq-ux-brand.js` (`{name, sizes}` from the manifest) and use
   `LQBrand.poseSrc(code, size, fmt)`. พี่ฮู้: when V01 lands, point `ART["p-hoo"]` / the ฝากใจ module at `p-hoo-v01`.
6. Slot S10e (owner entry 125): own tarot cards arrive as 750x1250 or 971x1619 / 972x1619. `CARD_NORM = {"T": (750, 1250)}`
   normalizes every card to ONE 3:5 size: each step is the exact 3:5 box of 750x1250 (240 -> 144x240, 480 -> 288x480, the steps
   S10c set; the 375 / 750 above is history), resampled once from the original (LANCZOS, no crop, no bars; a card more than 3 %
   off 3:5 fails the check and keeps the vendor art). The manifest records `"norm": [750, 1250]` per card (a changed norm
   re-encodes). The AVIF re-compress rule (S10d: 240 <= 11 500, 480 <= 36 000 bytes; K3 worst draw <= 220 000) is unchanged.
   Image set 4 (`SKIP_PREFIXES`: AP LK FS EB SM DY BD, entries 126-127) is skipped by every reader until its own slot (S10f).
7. Slot S10f (owner entries 126-127): image set 4 (`ux/image-jobs-4.tsv`, 95 rows) is read with the other job lists;
   `SKIP_PREFIXES` is empty. Its classes have two letters (`klass()`: SM1 is siamsi, not science icon S; DY1 / BD1 are not D /
   B). Steps = 2x the CSS box of the placement (`PLACE4` in `lensiq-ux-art.js`): AP `lensiq-app-apNN` 64 · 128 (opaque, JPEG
   fallback); LK `lensiq-look-lkNN` 128 · 256; FS `fakduang-face-fsN` 160 · 320; EB `fakduang-brow-ebN` 128 · 256; SM
   `fakduang-siamsi-smN` 128 · 256 (SM1-SM3 transparent, PNG 128) and SM4 one 960 step (`CODE_STEPS`, stage background); DY
   `fakduang-deity-dyN` 160 · 320; BD `fakduang-buddha-bdN` 160 · 320. `tools/ux-image-status.py` wires them like the icons
   (`WIRE_CLASSES`); EB4 (thick brows) has no placement (`NO_PLACE`: faceread measures no brow thickness); AP06 fails by eye
   (`MANUAL`: a PDF-brand-like logo). Placements (switch ON only; lensiq-ux-art.js):
   - system pages: app icon in the first `h1`; cat-*.html `article.cat-tool .cat-top` gets the icon of the page it opens.
     A page without such a target gets nothing (no style, element or observer).
   - faceread: LK over the look-card SVG (SVG hidden only after the picture loaded; back on error / crisis / print); FS beside
     `#frElShape` (element from the `--el` colour = `FR_KB.elements[*].color`); EB in the brow row of `#frFeatures` (type by
     its `FR_KB.features.brow.cats[*].label`).
   - tarot.html#siamsee: SM4 stage background under a dark veil; SM1 before the draw, SM2 once `#ssFall` shows; SM3 heads the
     result.
   - horoscope: DY replaces `.hero-dot` (day from the hero `--c` = `HSKB.days[*].hex`); BD (owner entry 127, respectful
     placement only) floats beside the buddha / buddhaNote text in the Thai tab (`#pn-th dl.kv` dd): whole picture (contain),
     no radius, no overlay, never a background, never on the share card (horoscope.js / fortune-share-card.js untouched).
   Lock: `tests/unit/ux-s10f-art4-1213.test.js` (+ relock1 of ux-s10e-deck-1213 E4 / E6).
   Owner entry 133 (2026-12-14 08:50, "ไม่ต้องล็อค ทำเลย"): the owner APPROVED the S10e / S10f relock as Fable re-scoped it (S10e E4 deck-only; set 4 has its own 3.2 MB cap in S10f F7); no test logic changed (note: ~/LENSIQ-field/evals/ux-s10e-deck-1213/relock1/).
8. Slot S10g (owner entries 128-129, all four image sets final = 279 files): AP19 (neuro) landed and is wired; AP31 (tables)
   and BD8 (Pa Lelai, seated) are re-encoded from the redone originals (same names, same steps). Every other code that failed
   keeps the same original and still fails (cards T03 T08 T09 T20 T21 TP01 TP10 TP14 TS05: not 3:5; B01 V06 by eye; K05 EB2
   EB3 EB6 DY2 DY6 DY8 FS1 aspect; AP06 by eye), so the own deck stays 69/78. FS1 is not wired: the locked S10f F2 / F3
   allow no set-4 original more than 3 % off its ordered aspect, even letterboxed. `tools/ux-pages-codes.mjs` writes the Thai
   board table `~/Desktop/LENSIQ-review/ux/PAGES-USING-CODES-TH.md` (which page uses which code) from the real wiring
   (lensiq-ux-art.js tables + the page hooks in the HTML + the S1 / S2 / S3 page tables). Lock:
   `tests/unit/ux-s10g-art-1214.test.js` (relock1: test fault, S01 has no page placement).
- Slot S17 (owner entries 130 + 134, 2026-12-14): mascot animations. `--anim` encodes `ux/gif/<name>-f1..f6.png` (6 frames,
   512 px, 120 ms) into ONE animated WebP each, `art/ux/mor-hoo-anNN-128.webp` (128 px = 2 x the 56 px mascot box, lossy q50,
   finite loop count), class AN, and rewrites the ANIM block of `lensiq-ux-art.js` (byte-identical on re-run). AN02 cheer
   23 328 B (ritual step "open"), AN03 shuffle 23 622 B (ritual shuffle step, tarot / daily), AN04 think 25 366 B (ritual focus
   step, lek7 number steps), AN05 wave 23 978 B (hub hello, only with an explicit ?art=1: S7 X2 accepts no animation file on the default hub); 96 294 B in all (sources: GIF ~380-750 KB,
   WebP ~1-1.3 MB each). Not encoded: AN01 breathe (shows พี่ฮู้, the ฝากใจ mascot) and AN06 siamsi (the GIF decodes to black
   silhouettes). Played only while the state lasts (2.2-2.9 s, then the still), never with reduced motion, on a hidden tab, in
   crisis / calm / print; asked for only when the state starts; switch OFF = nothing. No new text. Lock:
   `tests/unit/ux-s17-anim-1214.test.js`; `ux-s10g-art-1214` relock2 (G4 cap excludes the AN family, capped by S17 A2).
- **Slot S34 (owner entries 151-152, 154-155; 2026-12-15): image set 5.** The redone originals of ux/images-in/ were measured
   (size, ratio of the ordered WxH, pixel checks, flat bands at the edges) and looked at by eye. Swapped in by
   `tools/ux-image-status.py --encode --wire` (11 codes, 794 015 B): cards T03 T09 T21 (full bleed, 3:5 -> own deck 72/78),
   B01 (ritual background: the owl small at the bottom, the middle empty; listed by `tools/ux-pages-codes.mjs` as the background
   of the ritual dialog on tarot / lek7 and of the daily ritual on the hub preview), AP06 (plain page + arrow, no logo;
   converter.html), FS1 (4:5), EB2 EB3 EB6 (4:3), DY2 DY6 (4:5, side bars cropped by the CTO). `lensiq-ux-art.js` bytes
   change, so MODULES names `lensiq-ux-art.js?v=4` (entry 132-5 / 133 relocks). Owner cap (entry 155): this set <= 800 KB,
   each card <= 175 KB (lock `tests/unit/ux-s34-1215.test.js` S6); `ux-s10g-art-1214` relock3 (G4) and `ux-s10e-deck-1213`
   relock12 (E6) leave these 11 codes out, same bounds. Held in `MANUAL` (ux-s34-1215 relock2): T08 T20 TP01 TP10 TP14 TS05
   DY8 — regenerated / re-cropped band-free (entry 156; re-measured: flat and edge-smear bands, cards <= 9 px, frames whole),
   but they need about 1 MB more than the 800 KB cap at normal quality (the 18 together: 1 833 690 B; still ~946 000 B at the
   lowest quality step), so they wait for the owner's cap decision (a letterbox check rejected the earlier files); V06 K05
   (pass, but no V / K page placement: design round).
- **Slot S34c (owner entry 157, parked 124 APPROVED; 2026-12-16): image set 5, the other 7.** T08 T20 TP01 TP10 TP14 TS05
   DY8 (the band-free files of entry 156, same originals as the ux-s34-1215 relock1 pins) swapped in behind the same OFF switch
   by `tools/ux-image-status.py --encode --wire` at normal quality (WebP 80, JPEG 78, AVIF ladder from 55), except TP14 one
   quality step down (`tools/ux-images.py` `Q_STEP`: WebP 75, JPEG 73, AVIF ladder from 50; manifest `"q_step": 1`) so the
   card stays <= 175 000 B. Re-measured before the swap (four edges, flat rows and edge smear): every card <= 10 px (T20 bottom
   8 flat, TS05 top 10 smear; the swapped T21 has 10), DY8 0 px; frames whole. Bytes: T08 152 669, T20 141 146, TP01 166 587,
   TP10 173 709, TP14 162 329 (178 193 at normal quality), TS05 145 465, DY8 81 906 = 1 023 811 B, under the owner's second
   cap for these 7 (entry 157, about 1.04 MB; fixed at 1 025 000 B in `tests/unit/ux-s34c-1216.test.js`). Own deck 78/78;
   DY8 = Wednesday night (Rahu) on horoscope.html. `lensiq-ux-art.js` bytes change, so MODULES names `lensiq-ux-art.js?v=5`
   (entry 132-5 / 133 relocks). `MANUAL` now holds only V06 K05 (no page placement; ux-s34-1215 relock3); `ux-s10g-art-1214` G4
   and `ux-s10e-deck-1213` E6 leave these 7 out too, same bounds (they carry their own cap).
`--brand` rebuilds `art/brand/` from `brand/` (byte-identical on re-run). Needs Pillow >= 11 with AVIF
(`python3 -m pip install --user "pillow>=11.3"`). No network.

## Integration points (no S1-S5 file edited; each hook runs only if the target exists)

| slot | target | S7 hook |
|---|---|---|
| S1 | `lensiq-ux.js` MODULES | ONE line: `"lensiq-ux-brand.js?v=1"` first in the list (loader only) |
| S1 | `#lqUxHub` (event `lqux:hub`) | figure `[data-lqb="hub"]` (mor-hoo, 56 px, name caption) floated right, first child of the hub |
| S1 | `#lqUxSheet h2` (event `lqux:sheet`) | `[data-lqb="sheet"]` 28 px at the end of the heading |
| S2 | `dialog.lqr` (ritual veil) | `[data-lqb="ritual"]` 56 px before the step heading (MutationObserver) |
| S3 | `.lqux-res .lqux-energy` | `[data-lqb="result"]` 44 px above "พลังของวันนี้" (re-added if S3 rebuilds the frame) |
| share | `window.LQShare.model` (fortune-share.js) | wrapped at run time: arms a one-shot hook on the next `HTMLCanvasElement.prototype.toBlob` of the 1080 x 1350 card that paints หมอฮู้ + brand over the LENSIQ mark (x 60-480, y 50-142); restored in the same task. fortune-share(-card).js bytes unchanged |
| others | `LQBrand.mount(el, kind)` | any slot can add หมอฮู้ itself |

Crisis / calm (`html[data-lq-crisis]`, `html[data-lq-calm]`): mascots hidden, share card not repainted. Print: mascots hidden.
