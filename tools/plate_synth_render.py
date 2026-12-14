#!/usr/bin/env python3
"""tools/plate_synth_render.py — Pillow renderer of the LOCAL synthetic Thai licence-plate generator (owner inbox entry 121,
2026-12-13). Specs (exact text, colours, geometry, augmentation parameters) come from tools/plate-synth.mjs; this file only
draws them, deterministically (random.Random(spec seed), no other randomness).

SYNTHETIC PLATES ARE FOR TRAINING / ROBUSTNESS ONLY. Accuracy is measured ONLY on the owner's real photos (intake/plates);
a number measured on these images is never reported as product accuracy.

Local only: no network, no downloads. The plate font is TH Sarabun New (owner decision 132-6; SIPA licence, training-only
use, not redistributed): its file is given by path (--font) and is never in the repo. Without --font the CLI stops, unless
--font-fallback prompt asks for Prompt 600 (SIL OFL 1.1, vendor/fonts/prompt in the repo: Thai subset for Thai letters,
Latin subset for digits), an approximation of the real plate typeface. Library calls without a font keep using Prompt.

    python3 tools/plate_synth_render.py --specs OUT/specs.json --out OUT [--repo REPO] (--font PATH | --font-fallback prompt)
        -> OUT/photos/<file>.png
Tests: tests/python/test_plate_synth_render.py, tests/python/test_plate_synth_s26_1214.py.
"""
import argparse
import json
import math
import os
import random
import sys

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont

SYNTHETIC_NOTE = ("SYNTHETIC plate image, for training / robustness only. Accuracy is measured ONLY on the owner's real photos "
                  "(intake/plates); a number measured on synthetic images is never reported as product accuracy.")
REPO_DEFAULT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_THAI = os.path.join("vendor", "fonts", "prompt", "prompt-600-thai.woff2")
FONT_LATIN = os.path.join("vendor", "fonts", "prompt", "prompt-600-latin.woff2")
PX_PER_MM = {"car": 2.0, "moto": 3.0}
_fonts = {}


def hexrgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def is_thai(ch):
    return "฀" <= ch <= "๿"


def font_for(ch, size, repo=REPO_DEFAULT, font=None):
    """the plate font file (TH Sarabun New, by path) for every character when given; otherwise Prompt Thai subset for Thai
    characters, Prompt Latin subset for digits and anything else"""
    if font:
        key = (os.path.realpath(font), int(size))
        if key not in _fonts:
            _fonts[key] = ImageFont.truetype(font, int(size))
        return _fonts[key]
    rel = FONT_THAI if is_thai(ch) else FONT_LATIN
    key = (rel, int(size), repo)
    if key not in _fonts:
        _fonts[key] = ImageFont.truetype(os.path.join(repo, rel), int(size))
    return _fonts[key]


def runs(text):
    """split into runs that use one font (Thai marks stay with their base letter)"""
    out = []
    for ch in text:
        t = is_thai(ch)
        if out and out[-1][0] == t:
            out[-1][1] += ch
        else:
            out.append([t, ch])
    return [r[1] for r in out]


def text_mask(text, repo, size=160, font=None):
    """an L mask of the text ink, cropped to the ink (one run with the plate font, Thai / Latin runs with Prompt)"""
    parts = [(text, font_for(text[0], size, repo, font))] if font else [(r, font_for(r[0], size, repo)) for r in runs(text)]
    width = int(sum(f.getlength(r) for r, f in parts)) + size
    m = Image.new("L", (width, int(size * 1.8)), 0)
    d = ImageDraw.Draw(m)
    x = size // 2
    for r, f in parts:
        d.text((x, int(size * 0.3)), r, font=f, fill=255)
        x += f.getlength(r)
    bb = m.getbbox()
    return m.crop(bb) if bb else m


def draw_fit(canvas, text, box, color, repo, font=None):
    """the text ink scaled to the box height, condensed (never widened) to the box width, centred"""
    if not text:
        return
    x0, y0, x1, y1 = [int(round(v)) for v in box]
    bw, bh = x1 - x0, y1 - y0
    m = text_mask(text, repo, font=font)
    w = m.size[0] * bh / m.size[1]
    w = min(w, bw)
    m = m.resize((max(1, int(round(w))), bh), Image.LANCZOS)
    layer = Image.new("RGB", m.size, color)
    canvas.paste(layer, (x0 + (bw - m.size[0]) // 2, y0), m)


def graphic_background(w, h, g):
    """an abstract pastel background for auction plates (spec['graphic']: stops, angle, waves); not any real province design"""
    stops = [hexrgb(c) for c in g["stops"]]
    t = math.radians(float(g.get("angle", 0)))
    waves = int(g.get("waves", 3))
    ct, st = math.cos(t), math.sin(t)
    sw, sh = max(2, w // 4), max(2, h // 4)
    small = Image.new("RGB", (sw, sh))
    px = []
    for y in range(sh):
        for x in range(sw):
            u = ((x / (sw - 1) - 0.5) * ct + (y / (sh - 1) - 0.5) * st) + 0.5
            u += 0.06 * math.sin(2 * math.pi * waves * y / sh + 3 * u)
            u = min(1.0, max(0.0, u)) * (len(stops) - 1)
            i = min(len(stops) - 2, int(u))
            f = u - i
            a, b = stops[i], stops[i + 1]
            px.append(tuple(int(round(a[c] + (b[c] - a[c]) * f)) for c in range(3)))
    small.putdata(px)
    return small.resize((w, h), Image.BILINEAR)


def plate_canvas(spec, repo=REPO_DEFAULT, font=None):
    """the flat plate (RGB) at PX_PER_MM, with background (flat, or the auction graphic), border, text, dirt and glare"""
    kind = spec["kind"]
    mw, mh = spec["plateSize"]
    k = PX_PER_MM[kind]
    w, h = int(round(mw * k)), int(round(mh * k))
    bg, fg = hexrgb(spec["bg"]), hexrgb(spec["fg"])
    im = graphic_background(w, h, spec["graphic"]) if spec.get("graphic") else Image.new("RGB", (w, h), bg)
    d = ImageDraw.Draw(im)
    inset, thick = max(2, int(w * 0.015)), max(2, int(w * 0.008))
    d.rounded_rectangle([inset, inset, w - 1 - inset, h - 1 - inset], radius=int(h * 0.06), outline=fg, width=thick)
    if kind == "car":
        draw_fit(im, spec["line1"], (w * 0.09, h * 0.12, w * 0.91, h * 0.6), fg, repo, font)
        draw_fit(im, spec["line2"], (w * 0.18, h * 0.67, w * 0.82, h * 0.87), fg, repo, font)
    else:
        draw_fit(im, spec["line1"], (w * 0.16, h * 0.08, w * 0.84, h * 0.34), fg, repo, font)
        draw_fit(im, spec["line2"], (w * 0.1, h * 0.4, w * 0.9, h * 0.56), fg, repo, font)
        draw_fit(im, spec["line3"], (w * 0.14, h * 0.62, w * 0.86, h * 0.92), fg, repo, font)
    aug = spec.get("aug") or {}
    rng = random.Random(int(spec["seed"]) ^ 0x5EED)
    if aug.get("dirt"):
        a = aug["dirt"]
        ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        for _ in range(int(a["n"])):
            cx, cy, r = rng.uniform(0, w), rng.uniform(0, h), rng.uniform(0.02, 0.1) * w
            col = (int(rng.uniform(60, 110)), int(rng.uniform(45, 80)), int(rng.uniform(25, 50)), int(255 * a["alpha"] * rng.uniform(0.5, 1)))
            od.ellipse([cx - r, cy - r * rng.uniform(0.4, 1), cx + r, cy + r * rng.uniform(0.4, 1)], fill=col)
        ov = ov.filter(ImageFilter.GaussianBlur(max(1.0, w * 0.006)))
        im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
    if aug.get("glare"):
        a = aug["glare"]
        r = a["r"] * w
        m = Image.new("L", (w, h), 0)
        ImageDraw.Draw(m).ellipse([a["u"] * w - r, a["v"] * h - r * 0.6, a["u"] * w + r, a["v"] * h + r * 0.6], fill=int(255 * a["strength"]))
        m = m.filter(ImageFilter.GaussianBlur(r * 0.35))
        im = Image.composite(Image.new("RGB", (w, h), (255, 255, 250)), im, m)
    return im


def _solve(A, b):
    """Gaussian elimination with partial pivoting (8 x 8)"""
    n = len(b)
    M = [row[:] + [b[i]] for i, row in enumerate(A)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(M[r][c]))
        M[c], M[p] = M[p], M[c]
        if abs(M[c][c]) < 1e-12:
            raise ValueError("degenerate plate quad")
        for r in range(n):
            if r != c:
                f = M[r][c] / M[c][c]
                for j in range(c, n + 1):
                    M[r][j] -= f * M[c][j]
    return [M[i][n] / M[i][i] for i in range(n)]


def perspective_coeffs(quad, w, h):
    """Image.PERSPECTIVE coefficients mapping frame pixels to plate pixels: quad [TL, TR, BR, BL] -> the w x h plate"""
    A, b = [], []
    for (x, y), (u, v) in zip(quad, [(0, 0), (w, 0), (w, h), (0, h)]):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y])
        b.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y])
        b.append(v)
    return _solve(A, b)


def _noise(size, amp, rng):
    """deterministic grey noise around 128 (L), drawn at a quarter size and smoothed up"""
    W, H = size
    sw, sh = max(1, W // 4), max(1, H // 4)
    n = Image.new("L", (sw, sh))
    n.putdata([128 + int(rng.uniform(-amp, amp)) for _ in range(sw * sh)])
    return n.resize((W, H), Image.BILINEAR)


def background(spec, scenes=None):
    W, H = spec["frame"]
    rng = random.Random(int(spec["seed"]) ^ 0xB6)
    if spec.get("sceneFile"):
        cache = scenes if scenes is not None else {}
        f = spec["sceneFile"]
        if f not in cache:
            cache[f] = Image.open(f).convert("RGB")
        im = cache[f]
        return im.resize((W, H), Image.BILINEAR) if im.size != (W, H) else im.copy()
    pb = spec["plainBg"]
    im = Image.new("RGB", (W, H), hexrgb(pb["ground"]))
    d = ImageDraw.Draw(im)
    g = hexrgb(pb["ground"])
    for y in range(0, H, 4):  # light vertical gradient (sky / ground)
        k = 1.15 - 0.3 * y / H
        d.rectangle([0, y, W, y + 4], fill=tuple(min(255, int(c * k)) for c in g))
    body = hexrgb(pb["body"])
    x0, y0, x1, y1 = pb["bodyBox"]
    d.rounded_rectangle([x0, y0, x1, y1], radius=max(2, int((y1 - y0) * 0.12)), fill=body)
    bx0, by0, bx1, by1 = spec["box"]
    dark = tuple(int(c * 0.55) for c in body)
    d.rectangle([x0, min(y1, by1 + (by1 - by0) * 0.25), x1, min(y1, by1 + (by1 - by0) * 0.4)], fill=dark)  # bumper line
    d.rectangle([bx0 - 3, by0 - 3, bx1 + 3, by1 + 3], fill=dark)  # plate recess
    return ImageChops.add(im, Image.merge("RGB", [_noise((W, H), 14, rng)] * 3), 1.0, -128)


def render_one(spec, repo=REPO_DEFAULT, scenes=None, font=None):
    """one synthetic frame (RGB, spec['frame'] size); font = the plate font file (TH Sarabun New) or None (Prompt)"""
    W, H = spec["frame"]
    aug = spec.get("aug") or {}
    rng = random.Random(int(spec["seed"]))
    im = background(spec, scenes)
    plate = plate_canvas(spec, repo, font)
    if aug.get("night"):
        a = aug["night"]
        im = ImageEnhance.Brightness(im).enhance(a["scene"])
        im = Image.blend(im, Image.new("RGB", (W, H), (10, 16, 42)), 0.18)
        plate = ImageEnhance.Brightness(plate).enhance(a["plate"])
    pw, ph = plate.size
    warped = plate.convert("RGBA").transform((W, H), Image.PERSPECTIVE, perspective_coeffs(spec["quad"], pw, ph), Image.BICUBIC)
    im = Image.alpha_composite(im.convert("RGBA"), warped)
    if aug.get("rain"):
        a = aug["rain"]
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        t = math.radians(a["angle"])
        for _ in range(int(a["n"])):
            x, y, ln = rng.uniform(0, W), rng.uniform(0, H), a["len"] * rng.uniform(0.6, 1.4)
            od.line([x, y, x + ln * math.sin(t), y + ln * math.cos(t)], fill=(228, 232, 240, int(255 * a["alpha"])), width=max(1, W // 400))
        im = Image.alpha_composite(im, ov.filter(ImageFilter.GaussianBlur(0.6)))
        im = Image.blend(im, Image.new("RGBA", (W, H), (150, 155, 165, 255)), 0.08)  # wet haze: a little less contrast
    im = im.convert("RGB")
    im = ImageChops.add(im, Image.merge("RGB", [_noise((W, H), 12 if aug.get("night") else 5, rng)] * 3), 1.0, -128)
    if aug.get("blur"):
        im = im.filter(ImageFilter.GaussianBlur(aug["blur"]["sigma"]))
    if aug.get("lowres"):
        f = aug["lowres"]["factor"]
        im = im.resize((max(8, int(W * f)), max(8, int(H * f))), Image.BILINEAR).resize((W, H), Image.BILINEAR)
    return im


def render_all(spec_file, out, repo=REPO_DEFAULT, font=None):
    with open(spec_file, encoding="utf-8") as fh:
        specs = json.load(fh)
    d = os.path.join(out, "photos")
    os.makedirs(d, exist_ok=True)
    scenes = {}
    for s in specs:
        render_one(s, repo, scenes, font).save(os.path.join(d, s["file"]), "PNG")
    return len(specs)


def main(argv=None):
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("--specs", required=True)
    a.add_argument("--out", required=True)
    a.add_argument("--repo", default=REPO_DEFAULT)
    a.add_argument("--font", default="", help="TH Sarabun New font file (SIPA licence, training-only use, outside the repo)")
    a.add_argument("--font-fallback", default="", choices=["", "prompt"], help="render with the repo's OFL Prompt instead")
    o = a.parse_args(argv)
    if o.font and o.font_fallback:
        print("plate_synth_render: use --font PATH or --font-fallback prompt, not both", file=sys.stderr)
        return 2
    if not o.font and not o.font_fallback:
        print("plate_synth_render: no plate font: pass --font PATH to the TH Sarabun New file (owner decision 132-6; it is never "
              "downloaded and never in the repo), or --font-fallback prompt for the repo's OFL Prompt approximation", file=sys.stderr)
        return 2
    if o.font and not os.path.isfile(o.font):
        print(f"plate_synth_render: the plate font file {o.font} does not exist (TH Sarabun New is never downloaded here)", file=sys.stderr)
        return 2
    n = render_all(o.specs, o.out, o.repo, o.font or None)
    print(f"plate_synth_render: {n} images -> {os.path.join(o.out, 'photos')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
