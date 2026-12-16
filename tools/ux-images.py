#!/usr/bin/env python3
"""tools/ux-images.py — repeatable image pipeline of the UX round (owner entries 114-120, slot S7).

Turns the owner's full-size originals into small page files: AVIF + WebP, plus a PNG fallback (transparent art, never above
192 px) or a JPEG fallback (opaque art: backgrounds, kiosk screens, tarot faces). Originals are only READ (size + hash +
pixels for encoding), never written, moved or copied into the repo: no full-size file reaches a page. No network.
Output is deterministic for the same input and Pillow version.

Sources
  images-in  ~/Desktop/LENSIQ-review/ux/images-in/<CODE>.png, the 99 codes of ux/image-jobs.tsv (code, WxH, transparent
             yes/no, prompt) -> art/ux/<name>-<size>.<fmt> + art/ux/manifest.json
  brand      ~/Desktop/LENSIQ-review/brand/ (jarn-hoo-*.png = mascot หมอฮู้, fakduang-icon-{night,cream}-*.png = app icon)
             -> art/brand/mor-hoo-* and art/brand/fakduang-icon-{night,cream}-* (64 / 192 / 512); --brand

Incremental: a code is re-encoded only when its source hash (sha256) differs from the manifest or one of its outputs is
missing (--force re-encodes all). A code whose file is missing or empty (0 bytes / unreadable) is counted, not guessed.

Names (art/ux/): P -> mor-hoo-pNN (หมอฮู้ poses) · V -> p-hoo-vNN (พี่ฮู้, ฝากใจ) · S -> fakduang-sci-sNN · D -> fakduang-diagram-dNN
· B -> fakduang-bg-bNN · K -> fakduang-kiosk-kNN · Z -> fakduang-zodiac-zNN · R -> fakduang-sign-rNN · T -> fakduang-tarot-tNN
· G -> lensiq-cat-gNN (B2B category heroes G05-G11, owner entry 124; slot S10d encodes them, no page asks for them yet)
(T = our own tarot faces: approved by the owner on 2026-12-13, entry 123; shown only behind the UX switch by lensiq-ux-deck.js,
slot S10c; steps 240 / 480 so a card on a phone asks for a small file; every card is normalized to ONE 3:5 size, 750x1250,
CARD_NORM, slot S10e: each step is its exact 3:5 box, 144x240 / 288x480, and the manifest records "norm": [750, 1250]).
Image set 4 (owner entries 126-127, ux/image-jobs-4.tsv; slot S10f) has two-letter classes (klass(): AP LK FS EB SM DY BD):
AP -> lensiq-app-apNN (app icons of the system pages) · LK -> lensiq-look-lkNN (illustrated look cards, the SVG stays as the
fallback) · FS -> fakduang-face-fsN (five-element face shapes) · EB -> fakduang-brow-ebN (brow types) · SM -> fakduang-siamsi-smN
(siamsi; SM4 = the stage background, one 960 step) · DY -> fakduang-deity-dyN (day deities, horoscope hero) · BD ->
fakduang-buddha-bdN (พระประจำวัน, owner entry 127: shown beside the buddha / buddhaNote text only; never on a share card or as a
background). SKIP_PREFIXES is empty since S10f (kept for a later set).

Mascot animations (owner entries 130 + 134, slot S17; --anim): ~/Desktop/LENSIQ-review/ux/gif/<name>-f1..f6.png (6 frames, 512 px,
120 ms) -> ONE animated WebP per animation, art/ux/mor-hoo-anNN-128.webp (128 px = 2 x the 56 px ritual / hub mascot box; lossy
q50, alpha q50, method 6; a FINITE loop count, ANIM_LOOP, so nothing loops forever on an idle kiosk screen), class AN, manifest
keys frames / frame_ms / loop, src.sha256 = sha256 of the six frame files concatenated in order. Animated WebP beat animated AVIF
and a CSS sprite at this size (measured), and plays in every supported browser (Safari 14+); the still pose already on the page
is the fallback (lensiq-ux-art.js hides it only once the animation has loaded). --anim also rewrites the ANIM block of
lensiq-ux-art.js. ANIM_SKIP: codes not encoded, with the reason.

Manifest art/ux/manifest.json (sorted keys, no timestamps; the contract for wiring, slot S10):
  { "format": 1, "dir": "art/ux/",
    "codes": { "P01": { "class": "P", "name": "mor-hoo-p01", "use": "mascot pose", "transparent": true, "approved": true,
                        "src": { "sha256": "<hex>", "px": [1024, 1024], "bytes": 1214544 },
                        "files": [ { "path": "art/ux/mor-hoo-p01-192.avif", "fmt": "avif", "size": 192, "px": [192, 192],
                                     "bytes": 8622 }, ... ],
                        "bytes": <sum of files> }, ... },
    "missing": ["P03", ...], "empty": [], "total_bytes": <sum> }
  "size" = the longest side step; pick the smallest file whose size >= 2 x CSS px; "avif" / "webp" in <source>, the png / jpg
  file as the <img> fallback.

Usage (repo root; Pillow >= 11 with AVIF: python3 -m pip install --user "pillow>=11.3")
  python3 tools/ux-images.py                 # scan images-in/, encode new / changed codes, rewrite the manifest
  python3 tools/ux-images.py --only P01,V01  # only these codes
  python3 tools/ux-images.py --report        # write nothing; counts of present / missing / empty / to do
  python3 tools/ux-images.py --brand         # rebuild art/brand/ from brand/ (byte-identical on re-run)
  python3 tools/ux-images.py --anim          # mascot animations from ux/gif/ (byte-identical on re-run) + ANIM block
  options: --src DIR --jobs TSV --brand-src DIR --anim-src DIR --out-root DIR --force
Docs: docs/UX-TEXT-DRAFTS-S7.md ("Image pipeline").
"""
import argparse
import hashlib
import json
import os
import re
import sys

try:
    from PIL import Image, features
except ImportError:  # pragma: no cover
    sys.exit("ux-images: Pillow is missing (python3 -m pip install --user 'pillow>=11.3')")

HOME = os.path.expanduser("~")
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REVIEW = os.path.join(HOME, "Desktop", "LENSIQ-review")
SRC = os.path.join(REVIEW, "ux", "images-in")
JOBS = os.path.join(REVIEW, "ux", "image-jobs.tsv")
# later job lists in the same folder (owner entry 124: own minor arcana TW / TC / TS / TP 01-14 + B2B heroes G05-G11)
JOBS_MORE = ["image-jobs-3.tsv", "image-jobs-4.tsv"]
CODE_RE = r"(?:T[WCSP]|AP|LK|[A-Z])\d{2}|(?:FS|EB|SM|DY|BD)\d"
# codes of a later image set that every reader of the job lists skips (S10e skipped set 4 here; slot S10f wires set 4, so the
# list is empty now; a later set may use it again)
SKIP_PREFIXES = ()
# image set 4 (owner entries 126-127, slot S10f): two-letter classes; every other class is the first letter of the code
SET4 = ("AP", "LK", "FS", "EB", "SM", "DY", "BD")
# ONE 3:5 size per own tarot card (slot S10e, owner entry 125): originals come as 750x1250 or 971x1619 / 972x1619. Every card
# that passed the 3:5 check (within 3 %) is normalized to the 750x1250 geometry: each web step is the exact 3:5 box of that size
# (240 -> 144x240, 480 -> 288x480), resampled ONCE from the original straight into the box (LANCZOS; a plain resize, never a crop
# and never bars, so the gold frame and the banner stay whole). Same pixels as "resize to 750x1250, then scale", with one
# resample instead of two (sharper; a card already exact keeps byte-identical files). 750x1250 = the ordered size
# (image-jobs-3.tsv) and the smallest original (no card is enlarged); 3:5 boxes of it are whole pixels at both steps.
CARD_NORM = {"T": (750, 1250)}


def skipped(code):
    """a code of a later image set (SKIP_PREFIXES): ignored here, handled by its own slot"""
    return bool(SKIP_PREFIXES) and code.startswith(SKIP_PREFIXES)


def klass(code):
    """class of a code: the two-letter prefix of image set 4 (SM1 is siamsi, not a science icon S) or of the mascot animations
    ("AN", slot S17), else the first letter"""
    return code[:2] if code[:2] in SET4 or code[:2] == "AN" else code[:1]


def job_files(path):
    """the job list plus the later lists next to it (only when it is the default image-jobs.tsv)"""
    out = [path]
    if os.path.basename(path) == "image-jobs.tsv":
        out += [os.path.join(os.path.dirname(path), n) for n in JOBS_MORE]
    return [f for f in out if os.path.isfile(f)]
BRAND_SRC = os.path.join(REVIEW, "brand")
# mascot animations (owner entries 130 + 134, slot S17): code -> source name in ux/gif/ (owner's order)
ANIM_SRC = os.path.join(REVIEW, "ux", "gif")
ANIM = {"AN01": "breathe", "AN02": "cheer", "AN03": "shuffle", "AN04": "think", "AN05": "wave", "AN06": "siamsi"}
ANIM_STEP = 128
ANIM_FRAMES = 6
ANIM_MS = 120
ANIM_LOOP = {"AN02": 3, "AN03": 4, "AN04": 4, "AN05": 3}
ANIM_USE = {"AN02": "mascot animation (หมอฮู้ cheer): ritual step IV open (ritual done)",
            "AN03": "mascot animation (หมอฮู้ shuffle): ritual shuffle step (tarot / daily card)",
            "AN04": "mascot animation (หมอฮู้ think): ritual focus step, lek7 number steps",
            "AN05": "mascot animation (หมอฮู้ wave): hub hello (fortune.html art preview)"}
# not encoded (decided by eye; a new export from the owner + a line removed here brings a code in)
ANIM_SKIP = {"AN01": "breathe shows พี่ฮู้ / P'Hoo (hoodie, no glasses), the ฝากใจ mascot; fortune pages show หมอฮู้ only (owner decision)",
             "AN06": "siamsi.gif decodes to black silhouettes in all 6 frames and has no frame PNGs (owner re-export needed)"}
PNG_MAX = 192  # a PNG fallback is never larger than this (px, longest side)
# AVIF byte targets per class and step (slot S10d): the tarot page can ask for ten small and two large faces at once (locked
# budget: ux-s10c-deck K3 <= 220 000 bytes with the card back), so a face whose AVIF is above its target is re-encoded at a
# lower quality (55 -> 50 -> 45 -> 40 -> 35, first that fits; deterministic). 26 576 (back) + 10 x 11 500 + 2 x 36 000 = 213 576.
AVIF_CAP = {"T": {240: 11500, 480: 36000}}
AVIF_Q = (55, 50, 45, 40, 35)
# quality steps (slot S34c, owner entry 157): step 0 = the normal quality of every code (WebP 80, JPEG 78, AVIF ladder from 55);
# step k lowers each format k places (WebP / JPEG by 5 per step, AVIF starts k places down AVIF_Q). Only the codes listed in
# Q_STEP leave step 0: TP14 one step down so the card stays <= 175 000 bytes (owner cap per card, entries 155 / 157). The step is
# recorded in the manifest ("q_step") and is part of the freshness check, so a changed step re-encodes the code.
WEBP_Q = (80, 75, 70, 65, 60)
JPEG_Q = (78, 73, 68, 63, 58)
Q_STEP = {"TP14": 1}

# class -> (name prefix, longest-side steps in px, use)
CLASSES = {
    "P": ("mor-hoo-p", [64, 192, 512], "mascot pose (หมอฮู้)"),
    "V": ("p-hoo-v", [64, 192, 512], "ฝากใจ art (พี่ฮู้)"),
    "S": ("fakduang-sci-s", [64, 192, 512], "science page icon"),
    "D": ("fakduang-diagram-d", [480, 960], "face / palm diagram (labels drawn by the page)"),
    "B": ("fakduang-bg-b", [540, 1080], "background / share-card back / card back"),
    "K": ("fakduang-kiosk-k", [540, 1080], "kiosk / onboarding / print header"),
    "Z": ("fakduang-zodiac-z", [64, 192], "zodiac animal"),
    "R": ("fakduang-sign-r", [64, 192], "western sign"),
    "T": ("fakduang-tarot-t", [240, 480], "own tarot face (owner entry 123: approved)"),
    "G": ("lensiq-cat-g", [540, 1080], "B2B category hero, cat-*.html (owner entry 124; encoded, no page placement yet)"),
    # image set 4 (slot S10f, owner entries 126-127): steps = 2x the CSS box of the placement (lensiq-ux-art.js PLACE4)
    "AP": ("lensiq-app-ap", [64, 128], "app icon of a system page (page title + cat-*.html card)"),
    "LK": ("lensiq-look-lk", [128, 256], "illustrated look card (lensiq-look-art.js SVG stays as the fallback)"),
    "FS": ("fakduang-face-fs", [160, 320], "five-element face shape (faceread)"),
    "EB": ("fakduang-brow-eb", [128, 256], "brow type (faceread)"),
    "SM": ("fakduang-siamsi-sm", [128, 256], "siamsi (tarot.html#siamsee)"),
    "DY": ("fakduang-deity-dy", [160, 320], "day deity (horoscope hero, replaces the letter dot)"),
    "BD": ("fakduang-buddha-bd", [160, 320], "พระประจำวัน (horoscope, beside the buddha / buddhaNote text only; owner entry 127)"),
}
# one code with its own steps: SM4 is the siamsi stage background (1080x1920 ordered): one 960 step (540x960) behind a dark veil
CODE_STEPS = {"SM4": [960]}
FALLBACK_CODES = (["P%02d" % i for i in range(1, 15)] + ["D%02d" % i for i in range(1, 5)] + ["S%02d" % i for i in range(1, 19)]
                  + ["B%02d" % i for i in range(1, 5)] + ["K%02d" % i for i in range(1, 6)] + ["V%02d" % i for i in range(1, 9)]
                  + ["Z%02d" % i for i in range(1, 13)] + ["R%02d" % i for i in range(1, 13)] + ["T%02d" % i for i in range(0, 22)])


def jobs(path):
    """code -> transparent (bool) from ux/image-jobs.tsv (code, WxH, yes/no, prompt); fallback list if absent"""
    out = {}
    for jf in job_files(path):
        with open(jf, encoding="utf-8") as f:
            for line in f:
                p = line.rstrip("\n").split("\t")
                if len(p) >= 3 and not skipped(p[0]) and re.fullmatch(CODE_RE, p[0]):
                    out.setdefault(p[0], p[2].strip().lower() == "yes")
    if not out:
        out = {c: c[0] not in "BKT" and c != "V06" for c in FALLBACK_CODES}
    return out


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def encode(im, out_base, opaque, png_ok, avif_cap=0, step=0):
    """AVIF + WebP (+ PNG <= 192 px when transparent, or JPEG when opaque) at quality step `step` (0 = normal); returns
    [(path, fmt)]"""
    if opaque:
        im = im.convert("RGB")
    im.save(out_base + ".webp", "WEBP", quality=WEBP_Q[step], method=6, **({} if opaque else {"alpha_quality": 80}))
    for q in AVIF_Q[step:]:
        im.save(out_base + ".avif", "AVIF", quality=q, speed=4)
        if not avif_cap or os.path.getsize(out_base + ".avif") <= avif_cap:
            break
    out = [(out_base + ".avif", "avif"), (out_base + ".webp", "webp")]
    if opaque:
        im.save(out_base + ".jpg", "JPEG", quality=JPEG_Q[step], optimize=True, progressive=True)
        out.append((out_base + ".jpg", "jpg"))
    elif png_ok:
        q = im.quantize(colors=128 if max(im.size) > 64 else 96, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
        q.save(out_base + ".png", "PNG", optimize=True)
        out.append((out_base + ".png", "png"))
    return out


def norm_box(code, im, longest):
    """the exact box of the class's one normalized size (CARD_NORM) at this step, or None for classes without one"""
    norm = CARD_NORM.get(klass(code))
    if not norm:
        return None
    w, h = im.size
    if abs((w / float(h)) / (norm[0] / float(norm[1])) - 1) > 0.03:
        raise ValueError("%s: %dx%d is not within 3 %% of %dx%d (would need a crop or bars)" % (code, w, h, norm[0], norm[1]))
    k = longest / float(max(norm))
    return (round(norm[0] * k), round(norm[1] * k))


def scaled(im, longest):
    w, h = im.size
    if max(w, h) <= longest:
        return im.copy()
    k = longest / float(max(w, h))
    return im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)


def plan(code, transparent, out_root):
    k = klass(code)
    prefix, steps, use = CLASSES[k]
    steps = CODE_STEPS.get(code, steps)
    name = prefix + code[len(k):].lower()
    files = []
    for n in steps:
        base = os.path.join("art", "ux", "%s-%d" % (name, n))
        fmts = ["avif", "webp"] + (["png"] if transparent and n <= PNG_MAX else [] if transparent else ["jpg"])
        files += [(base + "." + f, f, n) for f in fmts]
    return name, use, files


def do_code(code, path, transparent, out_root):
    name, use, files = plan(code, transparent, out_root)
    src_im = Image.open(path)
    src_px = list(src_im.size)
    im = src_im.convert("RGBA" if transparent else "RGB")
    os.makedirs(os.path.join(out_root, "art", "ux"), exist_ok=True)
    rows = []
    for n in sorted({f[2] for f in files}):
        box = norm_box(code, im, n)
        small = scaled(im, n) if box is None else im.copy() if im.size == box else im.resize(box, Image.LANCZOS)
        cap = AVIF_CAP.get(klass(code), {}).get(n, 0)
        for p, f in encode(small, os.path.join(out_root, "art", "ux", "%s-%d" % (name, n)), not transparent, n <= PNG_MAX, cap,
                           Q_STEP.get(code, 0)):
            rel = os.path.relpath(p, out_root).replace(os.sep, "/")
            rows.append({"path": rel, "fmt": f, "size": n, "px": list(small.size), "bytes": os.path.getsize(p)})
    return src_px, rows


def do_brand(src, out_root):
    out_dir = os.path.join(out_root, "art", "brand")
    os.makedirs(out_dir, exist_ok=True)
    jobs_ = [("mor-hoo-%d" % n, "jarn-hoo-%d.png" % n, n) for n in (64, 192, 512)]
    for v in ("night", "cream"):
        # the owner ships no 64 px icon: it is made from the 512 one
        jobs_ += [("fakduang-icon-%s-%d" % (v, n), "fakduang-icon-%s-%d.png" % (v, 512 if n == 64 else n), n) for n in (64, 192, 512)]
    written = []
    for name, f, n in jobs_:
        im = Image.open(os.path.join(src, f)).convert("RGBA")
        if im.size != (n, n):
            im = im.resize((n, n), Image.LANCZOS)
        written += [p for p, _ in encode(im, os.path.join(out_dir, name), False, n <= PNG_MAX)]
    total = 0
    for p in written:
        total += os.path.getsize(p)
        print("%8d  %s" % (os.path.getsize(p), os.path.relpath(p, out_root)))
    print("%8d  total (%d files)" % (total, len(written)))


def anim_block(man):
    """the ANIM table of lensiq-ux-art.js: code: [name, step, frames, frame ms, loops]"""
    rows = []
    for code in sorted(c for c in man["codes"] if klass(c) == "AN"):
        e = man["codes"][code]
        rows.append('    %s: ["%s", %d, %d, %d, %d]' % (code, e["name"], e["files"][0]["size"], e["frames"], e["frame_ms"], e["loop"]))
    return "  var ANIM = {\n" + ",\n".join(rows) + "\n  };\n"


def do_anim(src, out_root, force):
    """mascot animations: one animated WebP per code (deterministic), manifest entries, the ANIM block of lensiq-ux-art.js"""
    man_path = os.path.join(out_root, "art", "ux", "manifest.json")
    with open(man_path, encoding="utf-8") as f:
        man = json.load(f)
    os.makedirs(os.path.join(out_root, "art", "ux"), exist_ok=True)
    for code, name in sorted(ANIM.items()):
        if code in ANIM_SKIP:
            print("    skip  %s %s: %s" % (code, name, ANIM_SKIP[code]))
            continue
        paths = [os.path.join(src, "%s-f%d.png" % (name, i)) for i in range(1, ANIM_FRAMES + 1)]
        missing = [p for p in paths if not os.path.isfile(p) or os.path.getsize(p) == 0]
        if missing:
            print("    miss  %s %s: %s" % (code, name, ", ".join(os.path.basename(p) for p in missing)))
            continue
        h = hashlib.sha256()
        for p in paths:
            with open(p, "rb") as f:
                h.update(f.read())
        sha = h.hexdigest()
        rel = "art/ux/mor-hoo-%s-%d.webp" % (code.lower(), ANIM_STEP)
        out = os.path.join(out_root, rel)
        old = man["codes"].get(code)
        if (not force and old and old.get("src", {}).get("sha256") == sha and old.get("loop") == ANIM_LOOP[code]
                and os.path.isfile(out)):
            print("%8d  %s (unchanged)" % (old["bytes"], rel))
            continue
        ims = [Image.open(p) for p in paths]
        px = list(ims[0].size)
        fr = [im.convert("RGBA").resize((ANIM_STEP, ANIM_STEP), Image.LANCZOS) for im in ims]
        fr[0].save(out, "WEBP", save_all=True, append_images=fr[1:], duration=ANIM_MS, loop=ANIM_LOOP[code], quality=50,
                   alpha_quality=50, method=6, minimize_size=True)
        n = os.path.getsize(out)
        man["codes"][code] = {"class": "AN", "name": "mor-hoo-" + code.lower(), "use": ANIM_USE[code], "transparent": True,
                              "approved": True, "frames": ANIM_FRAMES, "frame_ms": ANIM_MS, "loop": ANIM_LOOP[code],
                              "src": {"sha256": sha, "px": px, "bytes": sum(os.path.getsize(p) for p in paths)},
                              "files": [{"path": rel, "fmt": "webp", "size": ANIM_STEP, "px": [ANIM_STEP, ANIM_STEP], "bytes": n}],
                              "bytes": n}
        print("%8d  %s" % (n, rel))
    man["total_bytes"] = sum(c["bytes"] for c in man["codes"].values())
    with open(man_path, "w", encoding="utf-8") as f:
        json.dump(man, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write("\n")
    art_js = os.path.join(out_root, "lensiq-ux-art.js")
    if os.path.isfile(art_js):
        with open(art_js, encoding="utf-8") as f:
            js = f.read()
        if "ANIM:BEGIN" not in js:
            sys.exit("ux-images: no ANIM block in lensiq-ux-art.js")
        new = re.sub(r"(/\* ANIM:BEGIN[^\n]*\n)[\s\S]*?(  /\* ANIM:END \*/)", lambda m: m.group(1) + anim_block(man) + m.group(2), js, count=1)
        if new != js:
            with open(art_js, "w", encoding="utf-8") as f:
                f.write(new)
    an = sum(c["bytes"] for k, c in man["codes"].items() if klass(k) == "AN")
    print("%8d  animations (AN) · %d total in manifest" % (an, man["total_bytes"]))


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--src", default=SRC)
    ap.add_argument("--jobs", default=JOBS)
    ap.add_argument("--brand-src", default=BRAND_SRC)
    ap.add_argument("--out-root", default=REPO)
    ap.add_argument("--only", default="")
    ap.add_argument("--brand", action="store_true")
    ap.add_argument("--anim", action="store_true")
    ap.add_argument("--anim-src", default=ANIM_SRC)
    ap.add_argument("--report", action="store_true")
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    if not (features.check("webp") and features.check("avif")):
        sys.exit("ux-images: this Pillow has no WebP / AVIF encoder (need Pillow >= 11 with libavif)")
    out_root = os.path.abspath(a.out_root)
    if os.path.abspath(a.src).startswith(out_root + os.sep) or out_root.startswith(os.path.abspath(a.src)):
        sys.exit("ux-images: the output folder must not be inside images-in/ (originals are never written)")
    if a.brand:
        if not a.report:
            do_brand(a.brand_src, out_root)
        return
    if a.anim:
        if not a.report:
            do_anim(a.anim_src, out_root, a.force)
        return

    J = jobs(a.jobs)
    man_path = os.path.join(out_root, "art", "ux", "manifest.json")
    man = {"format": 1, "dir": "art/ux/", "codes": {}}
    if os.path.isfile(man_path):
        with open(man_path, encoding="utf-8") as f:
            man["codes"] = json.load(f).get("codes", {})
    only = {c.strip().upper() for c in a.only.split(",") if c.strip()}
    missing, empty, todo, same = [], [], [], 0
    for code in sorted(J):
        if klass(code) not in CLASSES:
            continue
        p = os.path.join(a.src, code + ".png")
        if not os.path.isfile(p):
            missing.append(code)
            continue
        try:
            ok = os.path.getsize(p) > 0 and Image.open(p).size[0] > 0
        except Exception:  # unreadable = empty
            ok = False
        if not ok:
            empty.append(code)
            continue
        if only and code not in only:
            continue
        h = sha256(p)
        old = man["codes"].get(code)
        norm = list(CARD_NORM[klass(code)]) if klass(code) in CARD_NORM else None
        fresh = old and old.get("src", {}).get("sha256") == h and old.get("norm") == norm and \
            old.get("q_step", 0) == Q_STEP.get(code, 0) and all(os.path.isfile(os.path.join(out_root, x["path"])) for x in old.get("files", []))
        if fresh and not a.force:
            same += 1
            continue
        todo.append((code, p, h))
    print("codes %d · present %d · unchanged %d · to encode %d · missing %d · empty %d" % (
        len(J), len(J) - len(missing) - len(empty), same, len(todo), len(missing), len(empty)))
    if a.report:
        return
    for code, p, h in todo:
        transparent = J[code]
        name, use, _ = plan(code, transparent, out_root)
        src_px, rows = do_code(code, p, transparent, out_root)
        man["codes"][code] = {"class": klass(code), "name": name, "use": use, "transparent": transparent, "approved": True,
                              "src": {"sha256": h, "px": src_px, "bytes": os.path.getsize(p)},
                              "files": rows, "bytes": sum(r["bytes"] for r in rows)}
        if klass(code) in CARD_NORM:
            man["codes"][code]["norm"] = list(CARD_NORM[klass(code)])
        if Q_STEP.get(code, 0):
            man["codes"][code]["q_step"] = Q_STEP[code]
        print("%8d  %s (%d files)" % (man["codes"][code]["bytes"], name, len(rows)))
    man["missing"], man["empty"] = missing, empty
    man["total_bytes"] = sum(c["bytes"] for c in man["codes"].values())
    os.makedirs(os.path.dirname(man_path), exist_ok=True)
    with open(man_path, "w", encoding="utf-8") as f:
        json.dump(man, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write("\n")
    print("%8d  total in manifest (%d codes) -> %s" % (man["total_bytes"], len(man["codes"]), os.path.relpath(man_path, out_root)))


if __name__ == "__main__":
    main()
