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
| `p-hoo` | พี่ฮู้ | Brother Hoo | 胡哥 | ฝากใจ mascot (same owl, hoodie, no glasses); art = หมอฮู้ files until V01 lands |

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

`art/ux/` — poses from `~/Desktop/LENSIQ-review/ux/images-in/` (`python3 tools/ux-images.py`). Now: P01 (welcome pose,
used by the hub mascot): p01-64 avif 2 425 / webp 2 782 / png 2 364; p01-192 avif 8 622 / webp 11 758 / png 11 292;
p01-512 avif 26 465 / webp 43 536 — 109 244 bytes.

What a page asks for when the switch is ON (fortune.html, Chrome, 2x screen): favicon night-64.png 1 830 + logo
night-64.avif 1 327 + hub P01-192.avif 8 622 (+ the sheet mascot mor-hoo-64.avif 2 249 when a topic is opened) ≈ 11.8 KB;
the share card adds mor-hoo-192.webp 9 416 once a result is shared. Switch OFF: 0 requests, 0 bytes.
Print and kiosk use the cream icon (`<source media="print">`; kiosk = cream only, favicon too).

## Image pipeline (`tools/ux-images.py`)

1. The owner drops `<CODE>.png` (codes P01…V08 of `ux/IMAGE-PROMPTS-TH.md`) into `~/Desktop/LENSIQ-review/ux/images-in/`.
2. `python3 tools/ux-images.py --report` lists present / missing codes and the files it would make (writes nothing).
3. `python3 tools/ux-images.py --only P02` (or no `--only` for everything) writes `art/ux/<code>-<size>.{avif,webp}` + a
   PNG fallback (transparent art, <= 192 px) or a JPEG fallback (opaque families B, K, T and V06). Sizes per family: P / S / V
   64 · 192 · 512; Z / R 64 · 192; D 480 · 960 wide; B / K 540 · 1080; T 375 · 750 (only with `--allow-tarot`, owner approval).
   It prints a byte table; put it in the commit message.
4. Wire it: add the code to `POSES` in `lensiq-ux-brand.js`; use `LQBrand.poseSrc(code, size, fmt)` in the slot that shows it. When V01 lands, set `ART["p-hoo"] = "p-hoo"` after making `art/brand/p-hoo-*` (or point
   พี่ฮู้ to the V01 pose).
Needs Pillow >= 11 with AVIF (`python3 -m pip install --user "pillow>=11.3"`). The script never copies an original.

## Integration points (no S1-S5 file edited; each hook runs only if the target exists)

| slot | target | S7 hook |
|---|---|---|
| S1 | `lensiq-ux.js` MODULES | ONE line: `"lensiq-ux-brand.js?v=1"` first in the list (loader only) |
| S1 | `#lqUxHub` (event `lqux:hub`) | figure `[data-lqb="hub"]` (P01, 56 px, name caption) floated right, first child of the hub |
| S1 | `#lqUxSheet h2` (event `lqux:sheet`) | `[data-lqb="sheet"]` 28 px at the end of the heading |
| S2 | `dialog.lqr` (ritual veil) | `[data-lqb="ritual"]` 56 px before the step heading (MutationObserver) |
| S3 | `.lqux-res .lqux-energy` | `[data-lqb="result"]` 44 px above "พลังของวันนี้" (re-added if S3 rebuilds the frame) |
| share | `window.LQShare.model` (fortune-share.js) | wrapped at run time: arms a one-shot hook on the next `HTMLCanvasElement.prototype.toBlob` of the 1080 x 1350 card that paints หมอฮู้ + brand over the LENSIQ mark (x 60-480, y 50-142); restored in the same task. fortune-share(-card).js bytes unchanged |
| others | `LQBrand.mount(el, kind)` | any slot can add หมอฮู้ itself |

Crisis / calm (`html[data-lq-crisis]`, `html[data-lq-calm]`): mascots hidden, share card not repainted. Print: mascots hidden.
