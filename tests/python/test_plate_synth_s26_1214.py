"""tests/python/test_plate_synth_s26_1214.py — builder S26 (owner inbox entry 132 item 6, 2026-12-14; parked item 74):
tools/plate_synth_render.py renders with TH Sarabun New given by path (--font; SIPA licence, training-only use, never in the
repo) and draws the new, still UNCONFIRMED plate types (red / green / yellow backgrounds, auction graphic background).
Its CLI refuses to run without a plate font unless the in-repo Prompt fallback is asked for explicitly.
Locked BEFORE the code (evals-locks/plate-s26-1214.sha256). The real font is never needed: a stand-in font fixture is a copy
of the repo's OFL Prompt Thai subset in a temp folder. The earlier test_plate_synth_render.py stays as it is.
Synthetic plates are for training / robustness only; accuracy is measured only on the owner's real photos.
Needs Pillow (requirements.txt); skipped when it is missing."""
import contextlib
import importlib.util
import io
import json
import os
import shutil
import tempfile
import unittest

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(REPO, "tools", "plate_synth_render.py")
STANDIN_SRC = os.path.join(REPO, "vendor", "fonts", "prompt", "prompt-600-thai.woff2")
try:
    import PIL  # noqa: F401
    HAVE_PIL = True
except ImportError:
    HAVE_PIL = False


def load():
    spec = importlib.util.spec_from_file_location("plate_synth_render_s26", SRC)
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
class PlateSynthS26RenderTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.R = load()
        cls.dir = tempfile.mkdtemp(prefix="lq-plate-s26-py-")
        cls.font = os.path.join(cls.dir, "THSarabunNew Bold.ttf")
        shutil.copyfile(STANDIN_SRC, cls.font)

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.dir, ignore_errors=True)

    def test_font_by_path_for_every_character(self):
        for ch in ("ก", "2", "-"):
            f = self.R.font_for(ch, 40, REPO, self.font)
            self.assertEqual(os.path.realpath(f.path), os.path.realpath(self.font), ch)
        # without a plate font the library default is unchanged (the earlier locked test relies on it)
        self.assertIn(os.path.join("vendor", "fonts", "prompt"), self.R.font_for("ก", 40, REPO).path)
        self.assertIn("TH Sarabun New", open(SRC, encoding="utf-8").read())
        self.assertIn("SIPA", open(SRC, encoding="utf-8").read())

    def test_render_with_font_is_deterministic_and_differs_from_fallback(self):
        a = self.R.render_one(base(), REPO, None, self.font)
        b = self.R.render_one(base(), REPO, None, self.font)
        self.assertEqual(a.tobytes(), b.tobytes())
        c = self.R.render_one(base(), REPO)
        self.assertNotEqual(a.tobytes(), c.tobytes(), "the plate font is really used")
        with tempfile.TemporaryDirectory() as d:
            sf = os.path.join(d, "specs.json")
            with open(sf, "w", encoding="utf-8") as fh:
                json.dump([base(), base(i=1, file="syn-000001.png", seed=7)], fh, ensure_ascii=False)
            self.assertEqual(self.R.render_all(sf, d, REPO, self.font), 2)
            self.assertEqual(sorted(os.listdir(os.path.join(d, "photos"))), ["syn-000000.png", "syn-000001.png"])
            self.assertEqual(sorted(os.listdir(d)), ["photos", "specs.json"], "writes only photos/ in the output folder")

    def test_new_plate_types_colours(self):
        cases = [
            ("red_dealer", "#c8102e", "#111111"), ("green_white", "#1f7a3a", "#fbfbf7"), ("white_red", "#fbfbf7", "#c8102e"),
            ("small_hire", "#f5c400", "#1b3fa0"), ("tuktuk", "#f5c400", "#1f7a3a"), ("betong", "#fbfbf7", "#111111"),
        ]
        for style, bg, fg in cases:
            cv = self.R.plate_canvas(base(style=style, bg=bg, fg=fg, colourConfirmed=False), REPO, self.font)
            w, h = cv.size
            self.assertTrue(near(cv.getpixel((int(w * 0.05), h // 2)), rgb(bg), 30), (style, cv.getpixel((int(w * 0.05), h // 2))))
            self.assertTrue(sum(1 for p in cv.getdata() if near(p, rgb(fg), 60)) > 300, style)
        num = base(style="numeric", plate="71-2345", key="712345", line1="71-2345", colourConfirmed=False)
        self.assertEqual(self.R.plate_canvas(num, REPO, self.font).size, (680, 300))

    def test_auction_graphic_background(self):
        plain = self.R.plate_canvas(base(style="auction", colourConfirmed=False), REPO, self.font)
        g = base(style="auction", colourConfirmed=False, graphic={"stops": ["#f7d9e3", "#d9ecf7", "#fff4c2"], "angle": 20})
        a = self.R.plate_canvas(g, REPO, self.font)
        self.assertNotEqual(a.tobytes(), plain.tobytes())
        self.assertEqual(a.tobytes(), self.R.plate_canvas(g, REPO, self.font).tobytes())
        colours = set(a.resize((34, 15)).getdata())
        self.assertGreater(len(colours), 20, "a graphic, not a flat background")
        self.assertTrue(sum(1 for p in a.getdata() if near(p, rgb("#111111"), 60)) > 300, "text still drawn")

    def test_cli_needs_a_plate_font(self):
        with tempfile.TemporaryDirectory() as d:
            sf = os.path.join(d, "specs.json")
            with open(sf, "w", encoding="utf-8") as fh:
                json.dump([base()], fh, ensure_ascii=False)
            err = io.StringIO()
            with contextlib.redirect_stderr(err):
                self.assertEqual(self.R.main(["--specs", sf, "--out", d]), 2)
            self.assertIn("TH Sarabun New", err.getvalue())
            self.assertFalse(os.path.exists(os.path.join(d, "photos")), "nothing rendered without a font")
            err = io.StringIO()
            with contextlib.redirect_stderr(err):
                self.assertEqual(self.R.main(["--specs", sf, "--out", d, "--font", os.path.join(d, "missing.ttf")]), 2)
            self.assertIn("missing.ttf", err.getvalue())
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(self.R.main(["--specs", sf, "--out", d, "--font", self.font]), 0)
            self.assertEqual(os.listdir(os.path.join(d, "photos")), ["syn-000000.png"])
            shutil.rmtree(os.path.join(d, "photos"))
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(self.R.main(["--specs", sf, "--out", d, "--font-fallback", "prompt"]), 0)
            self.assertEqual(os.listdir(os.path.join(d, "photos")), ["syn-000000.png"])

    def test_no_network_words(self):
        src = open(SRC, encoding="utf-8").read()
        for bad in ("http://", "https://", "urllib", "requests", "socket", "http.client"):
            self.assertNotIn(bad, src)


if __name__ == "__main__":
    unittest.main()
