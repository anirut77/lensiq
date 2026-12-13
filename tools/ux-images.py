#!/usr/bin/env python3
"""tools/ux-images.py — repeatable image pipeline of the UX round (owner entries 114-117, slot S7).

Turns the owner's full-size originals into small page files: AVIF + WebP, plus a PNG fallback (transparent images, never
above 192 px) or a JPEG fallback (opaque images such as backgrounds). Originals are only read, never copied into the repo:
no full-size file ever reaches a page. Output is deterministic for the same input and Pillow version, so a re-run after a
new file lands changes only that file's outputs.

Two sources:
  images-in  ~/Desktop/LENSIQ-review/ux/images-in/<CODE>.png  (codes P01..V08 of ux/IMAGE-PROMPTS-TH.md) -> art/ux/<code>-<size>.*
  brand      ~/Desktop/LENSIQ-review/brand/ (jarn-hoo-*.png = the mascot หมอฮู้, fakduang-icon-{night,cream}-*.png = app icon)
             -> art/brand/mor-hoo-* and art/brand/fakduang-icon-{night,cream}-*  (64 / 192 / 512)

Usage (from the repo root; needs Pillow >= 11 with AVIF, e.g. `python3 -m pip install --user "pillow>=11.3"`):
  python3 tools/ux-images.py                      # every code found in images-in/ (skips T00-T21 unless --allow-tarot)
  python3 tools/ux-images.py --only P01,V01       # just these codes
  python3 tools/ux-images.py --brand              # rebuild art/brand/ from brand/
  python3 tools/ux-images.py --report             # write nothing: list codes present / missing and the planned files
  options: --src DIR  --brand-src DIR  --out-root DIR (default: this repo)  --allow-tarot
After a run: add the new code to POSES in lensiq-ux-brand.js if a page should use it, check the byte table it prints
(tests/unit/ux-s7-brand-1213.test.js caps art/brand/), and commit art/ux/ or art/brand/ with the table in the message.
Docs: docs/UX-TEXT-DRAFTS-S7.md ("Image pipeline").
"""
import argparse
import os
import re
import sys

try:
    from PIL import Image, features
except ImportError:  # pragma: no cover
    sys.exit("ux-images: Pillow is missing (python3 -m pip install --user 'pillow>=11.3')")

HOME = os.path.expanduser("~")
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(HOME, "Desktop", "LENSIQ-review", "ux", "images-in")
BRAND_SRC = os.path.join(HOME, "Desktop", "LENSIQ-review", "brand")
PNG_MAX = 192  # a PNG fallback is never larger than this (px)

# code family -> (sizes in px of the longest side, what it is). Square transparent art gets 64/192/512; diagrams and
# backgrounds keep their aspect ratio and get width steps. "opaque" families use a JPEG fallback instead of PNG.
FAMILIES = {
    "P": ([64, 192, 512], "หมอฮู้ poses (P01-P14)", False),
    "S": ([64, 192, 512], "science page icons (S01-S18)", False),
    "Z": ([64, 192], "12 zodiac animals (Z01-Z12)", False),
    "R": ([64, 192], "12 western signs (R01-R12)", False),
    "V": ([64, 192, 512], "พี่ฮู้ / ฝากใจ (V01-V08)", False),
    "D": ([480, 960], "face / palm diagrams (D01-D04; labels are drawn by the page)", False),
    "K": ([540, 1080], "kiosk / onboarding / print header (K01-K05)", True),
    "B": ([540, 1080], "backgrounds, share-card back, card back (B01-B04)", True),
    "T": ([375, 750], "own major arcana (T00-T21) — ONLY when the owner approves (--allow-tarot)", True),
}
OPAQUE_CODES = {"V06"}  # the ฝากใจ background is opaque although V is a transparent family
EXPECTED = (["P%02d" % i for i in range(1, 15)] + ["D%02d" % i for i in range(1, 5)] + ["B%02d" % i for i in range(1, 5)]
            + ["S%02d" % i for i in range(1, 19)] + ["Z%02d" % i for i in range(1, 13)] + ["R%02d" % i for i in range(1, 13)]
            + ["K%02d" % i for i in range(1, 6)] + ["V%02d" % i for i in range(1, 9)] + ["T%02d" % i for i in range(0, 22)])


def encode(im, out_base, opaque, png_ok, written):
    """AVIF + WebP (+ PNG <= 192 px when transparent, or JPEG when opaque)."""
    if opaque:
        im = im.convert("RGB")
    im.save(out_base + ".webp", "WEBP", quality=80, method=6, **({} if opaque else {"alpha_quality": 80}))
    im.save(out_base + ".avif", "AVIF", quality=55, speed=4)
    written += [out_base + ".webp", out_base + ".avif"]
    if opaque:
        im.save(out_base + ".jpg", "JPEG", quality=78, optimize=True, progressive=True)
        written.append(out_base + ".jpg")
    elif png_ok:
        q = im.quantize(colors=128 if max(im.size) > 64 else 96, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
        q.save(out_base + ".png", "PNG", optimize=True)
        written.append(out_base + ".png")


def scaled(im, longest):
    w, h = im.size
    if max(w, h) <= longest:
        return im.copy()
    k = longest / float(max(w, h))
    return im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)


def do_code(code, path, out_root, written):
    fam = FAMILIES[code[0]]
    sizes, _, opaque = fam
    opaque = opaque or code in OPAQUE_CODES
    im = Image.open(path)
    im = im.convert("RGB" if opaque else "RGBA")
    out_dir = os.path.join(out_root, "art", "ux")
    os.makedirs(out_dir, exist_ok=True)
    for n in sizes:
        encode(scaled(im, n), os.path.join(out_dir, "%s-%d" % (code.lower(), n)), opaque, n <= PNG_MAX, written)


def do_brand(src, out_root, written):
    out_dir = os.path.join(out_root, "art", "brand")
    os.makedirs(out_dir, exist_ok=True)
    jobs = [("mor-hoo-%d" % n, "jarn-hoo-%d.png" % n, n) for n in (64, 192, 512)]
    for v in ("night", "cream"):
        # the owner ships no 64 px icon: it is made from the 512 one
        jobs += [("fakduang-icon-%s-%d" % (v, n), "fakduang-icon-%s-%d.png" % (v, 512 if n == 64 else n), n) for n in (64, 192, 512)]
    for name, f, n in jobs:
        im = Image.open(os.path.join(src, f)).convert("RGBA")
        if im.size != (n, n):
            im = im.resize((n, n), Image.LANCZOS)
        encode(im, os.path.join(out_dir, name), False, n <= PNG_MAX, written)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--src", default=SRC)
    ap.add_argument("--brand-src", default=BRAND_SRC)
    ap.add_argument("--out-root", default=REPO)
    ap.add_argument("--only", default="")
    ap.add_argument("--brand", action="store_true")
    ap.add_argument("--report", action="store_true")
    ap.add_argument("--allow-tarot", action="store_true")
    a = ap.parse_args()
    if not (features.check("webp") and features.check("avif")):
        sys.exit("ux-images: this Pillow has no WebP / AVIF encoder (need Pillow >= 11 with libavif)")
    written = []
    if a.brand:
        if not a.report:
            do_brand(a.brand_src, a.out_root, written)
    else:
        found = sorted(f[:-4].upper() for f in os.listdir(a.src) if re.fullmatch(r"[A-Za-z]\d{2}\.png", f)) if os.path.isdir(a.src) else []
        only = {c.strip().upper() for c in a.only.split(",") if c.strip()}
        todo = [c for c in found if (not only or c in only) and c[0] in FAMILIES and (c[0] != "T" or a.allow_tarot)]
        missing = [c for c in EXPECTED if c not in found]
        print("present: %s" % (" ".join(found) or "-"))
        print("missing (%d): %s" % (len(missing), " ".join(missing)))
        skipped = [c for c in found if c not in todo]
        if skipped:
            print("skipped: %s" % " ".join(skipped))
        if a.report:
            for c in todo:
                print("would make art/ux/%s-{%s}" % (c.lower(), ",".join(str(n) for n in FAMILIES[c[0]][0])))
            return
        for c in todo:
            do_code(c, os.path.join(a.src, c + ".png"), a.out_root, written)
    total = 0
    for p in written:
        n = os.path.getsize(p)
        total += n
        print("%8d  %s" % (n, os.path.relpath(p, a.out_root)))
    print("%8d  total (%d files)" % (total, len(written)))


if __name__ == "__main__":
    main()
