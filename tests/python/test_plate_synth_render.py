"""tests/python/test_plate_synth_render.py — tools/plate_synth_render.py, the Pillow renderer of the LOCAL synthetic Thai
plate generator (builder S12, owner inbox entry 121, 2026-12-13; specs come from tools/plate-synth.mjs, its test is
tests/unit/plate-synth.test.js). Locked BEFORE the renderer exists (evals-locks/plate-synth-1213.sha256).
Synthetic plates are for training / robustness only; accuracy is measured only on the owner's real photos.
Needs Pillow (requirements.txt); skipped when it is missing."""
import hashlib
import importlib.util
import os
import tempfile
import unittest

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(REPO, "tools", "plate_synth_render.py")
try:
    import PIL  # noqa: F401
    HAVE_PIL = True
except ImportError:
    HAVE_PIL = False


def load():
    spec = importlib.util.spec_from_file_location("plate_synth_render", SRC)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def base(**kw):
    s = {
        "i": 0, "file": "syn-000000.png", "seed": 424242, "style": "private_car", "kind": "car", "category": "white",
        "bg": "#fbfbf7", "fg": "#111111", "plate": "1กข 2345", "key": "1กข2345", "line1": "1กข 2345", "line2": "กรุงเทพมหานคร",
        "line3": "", "province": "bangkok", "frame": [640, 360], "scene": None, "sceneFile": None,
        "plainBg": {"ground": "#4b5263", "body": "#b9bec6", "bodyBox": [140, 120, 500, 330]},
        "plateSize": [340, 150], "quad": [[220, 200], [420, 200], [420, 288], [220, 288]], "box": [220, 200, 420, 288],
        "aug": {"angle": None, "perspective": None, "blur": None, "night": None, "rain": None, "glare": None, "dirt": None, "lowres": None},
        "synthetic": True, "version": "plate-synth-v1",
    }
    s.update(kw)
    return s


def rgb(hexs):
    return tuple(int(hexs[i:i + 2], 16) for i in (1, 3, 5))


def near(a, b, tol):
    return all(abs(x - y) <= tol for x, y in zip(a, b))


@unittest.skipUnless(HAVE_PIL, "Pillow not installed")
class PlateSynthRenderTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.R = load()

    def test_api_and_note(self):
        for k in ("render_one", "render_all", "perspective_coeffs", "plate_canvas", "font_for"):
            self.assertTrue(callable(getattr(self.R, k)), k)
        self.assertIn("real photos", self.R.SYNTHETIC_NOTE)
        src = open(SRC, encoding="utf-8").read()
        for bad in ("http://", "https://", "urllib", "requests", "socket"):
            self.assertNotIn(bad, src)

    def test_homography_maps_quad_to_plate(self):
        quad = [[100, 50], [300, 70], [290, 160], [110, 150]]
        w, h = 340, 150
        c = self.R.perspective_coeffs(quad, w, h)
        a, b, cc, d, e, f, g, hh = c
        for (x, y), (u, v) in zip(quad, [(0, 0), (w, 0), (w, h), (0, h)]):
            den = g * x + hh * y + 1
            self.assertAlmostEqual((a * x + b * y + cc) / den, u, places=3)
            self.assertAlmostEqual((d * x + e * y + f) / den, v, places=3)

    def test_fonts_from_repo_with_digit_fallback(self):
        thai = self.R.font_for("ก", 40, REPO)
        digit = self.R.font_for("2", 40, REPO)
        self.assertIn(os.path.join("vendor", "fonts", "prompt"), thai.path)
        self.assertTrue(thai.path.endswith("-thai.woff2"))
        self.assertTrue(digit.path.endswith("-latin.woff2"))

    def test_size_determinism_and_colours(self):
        s = base()
        a = self.R.render_one(s, REPO)
        b = self.R.render_one(s, REPO)
        self.assertEqual(a.size, (640, 360))
        self.assertEqual(a.mode, "RGB")
        self.assertEqual(hashlib.sha256(a.tobytes()).hexdigest(), hashlib.sha256(b.tobytes()).hexdigest())
        # inside the plate, left margin at mid height = plate background; outside = scene
        self.assertTrue(near(a.getpixel((232, 244)), rgb("#fbfbf7"), 40), a.getpixel((232, 244)))
        self.assertTrue(near(a.getpixel((20, 20)), rgb("#4b5263"), 40), a.getpixel((20, 20)))
        # some text ink of the foreground colour inside the plate
        crop = a.crop((220, 200, 420, 288)).getdata()
        self.assertTrue(sum(1 for p in crop if near(p, rgb("#111111"), 60)) > 300)
        t = self.R.render_one(base(style="taxi", category="yellow", bg="#f5c400", fg="#111111"), REPO)
        self.assertTrue(near(t.getpixel((232, 244)), rgb("#f5c400"), 40), t.getpixel((232, 244)))

    def test_moto_three_lines(self):
        s = base(style="moto", kind="moto", category="moto", plate="1กข 123", key="1กข123", line1="1กข", line3="123",
                 plateSize=[172, 122], quad=[[260, 180], [380, 180], [380, 265], [260, 265]], box=[260, 180, 380, 265])
        im = self.R.render_one(s, REPO)
        self.assertEqual(im.size, (640, 360))
        cv = self.R.plate_canvas(s, REPO)
        self.assertAlmostEqual(cv.size[0] / cv.size[1], 172 / 122, places=1)

    def test_augmentations_change_the_image(self):
        clean = self.R.render_one(base(), REPO)
        bright = sum(clean.convert("L").getdata())
        augs = {
            "blur": {"sigma": 2.0}, "night": {"scene": 0.25, "plate": 0.7}, "rain": {"n": 150, "angle": 10, "len": 15, "alpha": 0.4},
            "glare": {"u": 0.5, "v": 0.4, "r": 0.3, "strength": 0.8}, "dirt": {"n": 20, "alpha": 0.4}, "lowres": {"factor": 0.3},
        }
        for k, v in augs.items():
            aug = dict(base()["aug"])
            aug[k] = v
            im = self.R.render_one(base(aug=aug), REPO)
            self.assertNotEqual(im.tobytes(), clean.tobytes(), k)
            if k == "night":
                self.assertLess(sum(im.convert("L").getdata()), bright * 0.6)
        all_on = dict(base()["aug"])
        all_on.update(augs)
        a = self.R.render_one(base(aug=all_on), REPO)
        b = self.R.render_one(base(aug=all_on), REPO)
        self.assertEqual(a.tobytes(), b.tobytes(), "deterministic with every augmentation")

    def test_render_all_writes_photos(self):
        import json
        with tempfile.TemporaryDirectory() as d:
            specs = [base(), base(i=1, file="syn-000001.png", seed=7)]
            sf = os.path.join(d, "specs.json")
            with open(sf, "w", encoding="utf-8") as fh:
                json.dump(specs, fh, ensure_ascii=False)
            n = self.R.render_all(sf, d, REPO)
            self.assertEqual(n, 2)
            self.assertEqual(sorted(os.listdir(os.path.join(d, "photos"))), ["syn-000000.png", "syn-000001.png"])


if __name__ == "__main__":
    unittest.main()
