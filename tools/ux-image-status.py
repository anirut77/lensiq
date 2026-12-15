#!/usr/bin/env python3
"""tools/ux-image-status.py — check the owner's UX images, encode the good ones, wire them, report in Thai (slot S10).

Reads the originals in ~/Desktop/LENSIQ-review/ux/images-in/<CODE>.png against ux/image-jobs.tsv (code, WxH, transparent
yes/no, prompt). Originals are only READ, never written, moved or copied. No network.

Checks per file (numbers measured on a 256-px copy, so they are cheap and deterministic):
  missing / empty     the code of the tsv has no readable file
  size   FAIL         aspect ratio more than 3 % off the ordered WxH, or the longest side below the smallest web step of
                      its class
         warn         smaller than the ordered WxH (fine for the web steps; e.g. a print background)
  alpha  FAIL         ordered transparent but no alpha channel, or more than 12 % of all pixels half-transparent
                      (a hazy box behind the art); ordered opaque but has transparent pixels
         warn         art touches the edge (more than 2 % of the 4-px border ring is not transparent)
  outline warn        mascot / icon art (P S V Z K; R badges have a gold ring by design) whose silhouette edge is less than 15 % warm purple: the STYLE asks
                      for a thin warm-purple outline (diagrams D and opaque art are not checked)

Wiring: a code is ENCODED (tools/ux-images.py --only) and WIRED (lensiq-ux-art.js, block WIRED) only when it passes (warnings
allowed), its class has a page placement now (WIRE_CLASSES / WIRE_CODES) and it is approved. Codes that pass but have no
placement yet are listed as "ready" in the report.
Image set 4 (owner entries 126-127, ux/image-jobs-4.tsv, slot S10f): classes AP LK FS EB SM DY BD (two letters, klass() of
tools/ux-images.py) are wired like the icons (WIRE_CLASSES); lensiq-ux-art.js places them (PLACE4). EB4 (thick brows) has no
placement: faceread measures no brow thickness (NO_PLACE). BD (พระประจำวัน) only beside the buddha / buddhaNote text.
Tarot faces T00-T21 (owner entry 123, approved 2026-12-13): a passing T code is encoded and written to the DECK block of
lensiq-ux-art.js (never to WIRED); lensiq-ux-deck.js (slot S10c) shows it on the tarot cards behind the UX switch. A face that
fails (e.g. a card ratio other than 3:5) keeps today's card art, like every minor arcana card (no art of ours yet).
Clean-up (--encode): a manifest code that is neither wired nor in the deck (it fails now, or lost its placement) is dropped
with its files, and any art/ux/ file the manifest does not list is deleted, so art/ux/ holds only what a page can ask for.

Usage (repo root; Pillow >= 11.3 with AVIF)
  python3 tools/ux-image-status.py                    # checks + Thai report (default ~/Desktop/LENSIQ-review/ux/IMAGE-STATUS-TH.md)
  python3 tools/ux-image-status.py --encode --wire    # also encode the passing wired codes and rewrite the WIRED block
  options: --src DIR --jobs TSV --out FILE --stdout
"""
import argparse
import colorsys
import importlib.util
import json
import os
import re
import subprocess
import sys

from PIL import Image, ImageFilter

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location("ux_images", os.path.join(REPO, "tools", "ux-images.py"))
UXI = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(UXI)

OUT = os.path.join(UXI.REVIEW, "ux", "IMAGE-STATUS-TH.md")
MAN = os.path.join(REPO, "art", "ux", "manifest.json")
ART_JS = os.path.join(REPO, "lensiq-ux-art.js")
WIRE_CLASSES = {"P", "S", "Z", "R", "AP", "LK", "FS", "EB", "SM", "DY", "BD", "G"}
# passes but has no page placement (never encoded, listed as "ready" with the reason)
NO_PLACE = {"EB4": "คิ้วหนาเต็ม — หน้าอ่านโหงวเฮ้งวัดความหนาคิ้วจากจุด 68 จุดไม่ได้ จึงไม่มีผลชนิดนี้ให้แสดงภาพ"}
WIRE_CODES = {"B01", "B04"}
# encoded but wired nowhere (slot S10d parked the B2B heroes G05-G11 here; owner entry 132.7 placed them at the top of the
# cat-*.html pages behind the UX switch, slot S15, so G is wired now and nothing is parked)
PARK_CLASSES = set()
# mascot animations (slot S17, owner entries 130 + 134): encoded by tools/ux-images.py --anim from ux/gif/ (not from a job list),
# played by lensiq-ux-art.js (ANIM block, written by --anim); never wired here, never pruned
ANIM_CLASSES = {"AN"}
OUTLINE_CLASSES = set("PSVZK") | {"SM"}
# looked at by eye (things a pixel check cannot see) or held by an owner cap; a code here FAILS until the owner sends a new file
# or decides (remove the line then). Slot S34 (owner entries 151-156, option b): AP06 B01 V06 came back fixed; the 11 codes that fit
# the owner's 800 KB cap for image set 5 are swapped in; the other 7 of set 5 pass (band-free) but wait for the owner's cap
# decision; V06 / K05 pass but have no page placement (design round, entry 155)
MANUAL = {
    "T08": "ชุดภาพที่ 5 เกินเพดาน 800 KB ที่เจ้าของอนุมัติ (ข้อ 155) — ภาพผ่านแล้ว (ไม่มีแถบ) รอเจ้าของตัดสินเพดาน",
    "T20": "ชุดภาพที่ 5 เกินเพดาน 800 KB ที่เจ้าของอนุมัติ (ข้อ 155) — ภาพผ่านแล้ว (ไม่มีแถบ) รอเจ้าของตัดสินเพดาน",
    "TP01": "ชุดภาพที่ 5 เกินเพดาน 800 KB ที่เจ้าของอนุมัติ (ข้อ 155) — ภาพผ่านแล้ว (ไม่มีแถบ) รอเจ้าของตัดสินเพดาน",
    "TP10": "ชุดภาพที่ 5 เกินเพดาน 800 KB ที่เจ้าของอนุมัติ (ข้อ 155) — ภาพผ่านแล้ว (ไม่มีแถบ) รอเจ้าของตัดสินเพดาน",
    "TP14": "ชุดภาพที่ 5 เกินเพดาน 800 KB ที่เจ้าของอนุมัติ (ข้อ 155) — ภาพผ่านแล้ว (ไม่มีแถบ) รอเจ้าของตัดสินเพดาน",
    "TS05": "ชุดภาพที่ 5 เกินเพดาน 800 KB ที่เจ้าของอนุมัติ (ข้อ 155) — ภาพผ่านแล้ว (ไม่มีแถบ) รอเจ้าของตัดสินเพดาน",
    "DY8": "ชุดภาพที่ 5 เกินเพดาน 800 KB ที่เจ้าของอนุมัติ (ข้อ 155) — ภาพผ่านแล้ว (ไม่มีแถบ) รอเจ้าของตัดสินเพดาน",
    "V06": "ผ่านแล้ว (กลางภาพว่าง) แต่ยังไม่มีจุดวางบนหน้า — รอรอบออกแบบ (ข้อ 155)",
    "K05": "ผ่านแล้ว (2480x500) แต่ยังไม่มีจุดวางบนหน้า — รอรอบออกแบบ (ข้อ 155)",
}
GROUP = {"P": "หมอฮู้ท่าต่างๆ", "D": "ภาพอธิบายใบหน้า/มือ", "B": "ฉาก/พื้นหลัง", "V": "ฝากใจ (พี่ฮู้)", "S": "ไอคอนประจำศาสตร์",
         "Z": "นักษัตร 12 ตัว", "R": "ราศีตะวันตก 12 ราศี", "T": "ไพ่ทาโรต์ชุดของเรา", "K": "ตู้/เริ่มต้นใช้งาน",
         "G": "ภาพหน้าหมวดธุรกิจ (B2B)", "AP": "ไอคอนแอปหน้าระบบ", "LK": "การ์ดภาพลุค (แต่งหน้า/ทรงผม/เครื่องประดับ)",
         "FS": "รูปหน้าห้าธาตุ", "EB": "ชนิดคิ้ว", "SM": "เซียมซี", "DY": "เทวดาประจำวัน", "BD": "พระประจำวัน"}
PLACE = {
    "P01": "หน้าแรก: หมอฮู้ต้อนรับบนกล่อง \"วันนี้อยากรู้เรื่องไหน?\" (แทนรูปหมอฮู้เดิม)",
    "P02": "หน้าแรก: ไอคอนหัวข้อ ภาพรวมชีวิต", "P03": "หน้าแรก: ไอคอนหัวข้อ การงาน", "P04": "หน้าแรก: ไอคอนหัวข้อ การเงิน",
    "P05": "หน้าแรก: ไอคอนหัวข้อ ความรัก", "P06": "หน้าแรก: ไอคอนหัวข้อ สุขภาพ", "P07": "หน้าแรก: ไอคอนหัวข้อ ธุรกิจ-การลงทุน",
    "P08": "หน้าแรก: ไอคอนหัวข้อ ตัดสินใจ/ควรระวัง", "P09": "หน้าแรก: ไอคอนหัวข้อ เสริมดวง/ทำบุญ",
    "P10": "พิธีดูไพ่/เซียมซี/ไพ่วันนี้: หมอฮู้สับไพ่", "P11": "พิธีเลข 7 ตัว: หมอฮู้กำลังคิด", "P12": "กล่อง \"พลังของวันนี้\" ท้ายผล: หมอฮู้ดีใจ",
    "B01": "พื้นหลังหน้าต่างพิธี", "B04": "หลังไพ่ในพิธี ไพ่วันนี้ และไพ่ทาโรต์ทุกใบ (tarot.html)",
}
DECK_PLACE = "หน้าไพ่ทาโรต์ชุดหมอฮู้: tarot.html (ไพ่ที่เปิด ผลอ่าน หน้าต่างความหมาย ไพ่ประจำวัน) · ไพ่วันนี้บนหน้าแรก (พรีวิว) · การ์ดแชร์ · ใบพิมพ์"
MINOR_NOTE = "~/Desktop/LENSIQ-review/ux/TAROT-MINOR-MISSING-TH.md"


def plan_place(code):
    if code in PLACE:
        return PLACE[code]
    k = UXI.klass(code)
    set4 = {"AP": "หน้าระบบ: ไอคอนข้างหัวข้อหน้า + การ์ดในหน้า cat-*", "LK": "หน้าอ่านโหงวเฮ้ง: การ์ดคำแนะนำลุค (แทนภาพลายเส้น ถ้าโหลดไม่ได้ใช้ลายเส้นเดิม)",
            "FS": "หน้าอ่านโหงวเฮ้ง: ข้างคำอธิบายรูปหน้าในกล่องธาตุ", "EB": "หน้าอ่านโหงวเฮ้ง: แถวคิ้วในตารางอวัยวะ",
            "DY": "หน้าดวงวันเดือนปีเกิด: แทนวงกลมตัวอักษรในกล่องหัว", "BD": "หน้าดวงวันเดือนปีเกิด แท็บดวงไทย: ข้างชื่อพระและคำอธิบาย (ไม่อยู่บนการ์ดแชร์ ไม่ใช้เป็นพื้นหลัง ไม่ครอป ไม่มีอะไรทับ)",
            "SM": {"SM1": "เซียมซี: หมอฮู้เขย่าเซียมซี (ก่อนเสี่ยง)", "SM2": "เซียมซี: หมอฮู้ตอนไม้หล่น", "SM3": "เซียมซี: หัวใบผล", "SM4": "เซียมซี: พื้นหลังเวที (มีชั้นสีเข้มทับให้อ่านง่าย)"}.get(code, "เซียมซี")}
    if k in set4:
        return set4[k]
    if code[0] == "S":
        return "หน้าแรก: ไอคอนการ์ดศาสตร์ + ลิงก์ในแผ่นล่าง"
    if code[0] == "Z":
        return "หน้านักษัตร: ปุ่มเลือกปีนักษัตร"
    if code[0] == "R":
        return "(ยังไม่มีจุดวางบนหน้า — ไฟล์พร้อมใช้)"
    return "(ยังไม่มีจุดวางบนหน้า)"


def jobs_full(path):
    out = {}
    for jf in UXI.job_files(path):
        with open(jf, encoding="utf-8") as f:
            for line in f:
                p = line.rstrip("\n").split("\t")
                if len(p) >= 3 and not UXI.skipped(p[0]) and re.fullmatch(UXI.CODE_RE, p[0]) and p[0] not in out:
                    m = re.fullmatch(r"(\d+)x(\d+)", p[1].strip())
                    out[p[0]] = {"wh": (int(m.group(1)), int(m.group(2))) if m else None, "transparent": p[2].strip().lower() == "yes"}
    return out


def purple(rgb):
    h, s, v = colorsys.rgb_to_hsv(rgb[0] / 255.0, rgb[1] / 255.0, rgb[2] / 255.0)
    return s > 0.15 and 0.68 <= h <= 0.92


def check(code, path, job):
    """-> (status 'ok'|'warn'|'fail', [reasons TH], info dict)"""
    reasons, fail = [], False
    try:
        src = Image.open(path)
        src.load()
    except Exception:
        return "fail", ["อ่านไฟล์ไม่ได้"], {}
    w, h = src.size
    info = {"px": [w, h], "bytes": os.path.getsize(path)}
    if UXI.klass(code) not in UXI.CLASSES:
        return "warn", ["ยังไม่มีขั้นตอนบีบอัด/จุดวางสำหรับกลุ่ม %s ในรอบนี้ (ไฟล์ได้รับแล้ว)" % UXI.klass(code)], info
    steps = UXI.CODE_STEPS.get(code, UXI.CLASSES[UXI.klass(code)][1])
    want = job.get("wh")
    if want:
        ra, rb = w / float(h), want[0] / float(want[1])
        if abs(ra - rb) / rb > 0.03:
            fail = True
            reasons.append("สัดส่วนภาพไม่ตรงที่สั่ง (ได้ %dx%d = กว้าง/สูง %.3f, สั่ง %dx%d = %.3f, ต่างกัน %.0f%%)" % (
                w, h, ra, want[0], want[1], rb, abs(ra - rb) / rb * 100))
            if code[0] == "T":
                reasons.append("ไพ่ต้องเป็นแนวตั้ง 3:5 (750x1250 หรือ 971x1619 ก็ได้) เต็มกรอบ — ปรับเป็น 3:5 ไม่ได้ถ้าไม่ครอป (ตัดกรอบทอง/ป้ายชื่อ) หรือเติมแถบ หรือบีบภาพเพี้ยน")
        elif max(w, h) < max(want):
            reasons.append("เล็กกว่าที่สั่ง (ได้ %dx%d, สั่ง %dx%d) — พอสำหรับเว็บ" % (w, h, want[0], want[1]))
    if max(w, h) < min(steps):
        fail = True
        reasons.append("ความละเอียดต่ำเกินไป (ด้านยาว %d px < %d px)" % (max(w, h), min(steps)))
    has_alpha = "A" in src.getbands() or (src.mode == "P" and "transparency" in src.info)
    im = src.convert("RGBA")
    im.thumbnail((256, 256))
    tw, th = im.size
    a = im.getchannel("A")
    A = a.load()
    if job.get("transparent"):
        if not has_alpha:
            fail = True
            reasons.append("ไม่มีพื้นใส (สั่งพื้นใส)")
        else:
            data = list(a.getdata())
            semi = sum(1 for v in data if 8 < v < 200) / float(len(data))
            info["semi"] = round(semi, 3)
            if semi > 0.12:
                fail = True
                reasons.append("พื้นหลังเป็นฝ้าโปร่งแสง %.0f%% ของภาพ (ตัวละครจะมีกล่องจางๆ รอบตัว / สีซีด)" % (semi * 100))
            ring = [A[x, y] for y in range(th) for x in range(tw) if x < 4 or y < 4 or x >= tw - 4 or y >= th - 4]
            touch = sum(1 for v in ring if v > 8) / float(len(ring))
            info["edge"] = round(touch, 3)
            if touch > 0.02:
                reasons.append("ภาพชิดขอบ/อาจถูกตัด (%.0f%% ของขอบไม่ใส)" % (touch * 100))
            if UXI.klass(code) in OUTLINE_CLASSES:
                mn = a.filter(ImageFilter.MinFilter(3)).load()
                px = im.load()
                edge = [px[x, y][:3] for y in range(th) for x in range(tw) if A[x, y] > 200 and mn[x, y] < 40]
                share = sum(1 for c in edge if purple(c)) / float(max(1, len(edge)))
                info["outline_purple"] = round(share, 2)
                if share < 0.15:
                    reasons.append("เส้นขอบไม่ใช่สีม่วงอุ่นตาม STYLE (ม่วง %.0f%% ของขอบ)" % (share * 100))
    else:
        if has_alpha and a.getextrema()[0] < 250:
            fail = True
            reasons.append("มีส่วนโปร่งใส (สั่งภาพทึบ)")
    if code in MANUAL:
        fail = True
        reasons.append("ตรวจด้วยตา: " + MANUAL[code])
    return ("fail" if fail else "warn" if reasons else "ok"), reasons, info


def wireable(code, man_codes):
    c = man_codes.get(code)
    return ((UXI.klass(code) in WIRE_CLASSES or code in WIRE_CODES) and code[0] != "T" and code not in NO_PLACE
            and (c is None or c.get("approved", True)))


def deckable(code, man_codes):
    c = man_codes.get(code)
    return code[0] == "T" and (c is None or c.get("approved", True))


def animable(code, man_codes):
    c = man_codes.get(code)
    return UXI.klass(code) in ANIM_CLASSES and (c is None or c.get("approved", True))


def parkable(code, man_codes):
    c = man_codes.get(code)
    return UXI.klass(code) in PARK_CLASSES and (c is None or c.get("approved", True))


def deck_block(man, failing):
    rows = []
    for code in sorted(man["codes"]):
        c = man["codes"][code]
        if not deckable(code, man["codes"]) or code in failing or not c.get("approved"):
            continue
        steps = sorted({f["size"] for f in c["files"]})
        widths = [next(f["px"][0] for f in c["files"] if f["size"] == st and f["fmt"] == "avif") for st in steps]
        rows.append('    %s: ["%s", [%s], "jpg", [%s]]' % (code, c["name"], ", ".join(str(x) for x in steps), ", ".join(str(x) for x in widths)))
    return "  var DECK = {\n" + ",\n".join(rows) + "\n  };\n"


def prune(man, keep):
    """drop manifest codes not in keep (with their files) and art/ux/ files the manifest does not list -> list of removed paths"""
    gone = []
    for code in sorted(list(man["codes"])):
        if code not in keep:
            for f in man["codes"][code]["files"]:
                p = os.path.join(REPO, f["path"])
                if os.path.isfile(p):
                    os.remove(p)
                    gone.append(f["path"])
            del man["codes"][code]
    listed = {f["path"] for c in man["codes"].values() for f in c["files"]}
    d = os.path.join(REPO, "art", "ux")
    for n in sorted(os.listdir(d)):
        rel = "art/ux/" + n
        if n != "manifest.json" and rel not in listed and os.path.isfile(os.path.join(d, n)):
            os.remove(os.path.join(d, n))
            gone.append(rel)
    man["total_bytes"] = sum(c["bytes"] for c in man["codes"].values())
    with open(MAN, "w", encoding="utf-8") as f:
        json.dump(man, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write("\n")
    return gone


def wired_block(man, failing):
    rows = []
    for code in sorted(man["codes"]):
        c = man["codes"][code]
        if not wireable(code, man["codes"]) or code in failing or not c.get("approved"):
            continue
        sizes = sorted({f["size"] for f in c["files"]})
        fb = "png" if c["transparent"] else "jpg"
        rows.append('    %s: ["%s", [%s], "%s"]' % (code, c["name"], ", ".join(str(s) for s in sizes), fb))
    return "  var WIRED = {\n" + ",\n".join(rows) + "\n  };\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--src", default=UXI.SRC)
    ap.add_argument("--jobs", default=UXI.JOBS)
    ap.add_argument("--out", default=OUT)
    ap.add_argument("--stdout", action="store_true")
    ap.add_argument("--encode", action="store_true")
    ap.add_argument("--wire", action="store_true")
    a = ap.parse_args()
    J = jobs_full(a.jobs)
    if not J:
        sys.exit("ux-image-status: no jobs (tsv missing: %s)" % a.jobs)
    man = {"codes": {}}
    if os.path.isfile(MAN):
        with open(MAN, encoding="utf-8") as f:
            man = json.load(f)
    res = {}
    for code in sorted(J):
        p = os.path.join(a.src, code + ".png")
        if not os.path.isfile(p) or os.path.getsize(p) == 0:
            res[code] = ("missing", [], {})
            continue
        res[code] = check(code, p, J[code])
    failing = {c for c, r in res.items() if r[0] == "fail"}
    good = [c for c, r in res.items() if r[0] in ("ok", "warn")]
    to_wire = [c for c in good if wireable(c, man["codes"]) or deckable(c, man["codes"]) or parkable(c, man["codes"])]
    if a.encode and to_wire:
        subprocess.run([sys.executable, os.path.join(REPO, "tools", "ux-images.py"), "--src", a.src, "--jobs", a.jobs,
                        "--only", ",".join(to_wire)], check=True)
        with open(MAN, encoding="utf-8") as f:
            man = json.load(f)
    if a.encode:
        keep = {c for c in man["codes"] if c not in failing and man["codes"][c].get("approved")
                and (wireable(c, man["codes"]) or deckable(c, man["codes"]) or parkable(c, man["codes"]) or animable(c, man["codes"]))}
        for p in prune(man, keep):
            print("ux-image-status: removed stale " + p)
    if a.wire:
        with open(ART_JS, encoding="utf-8") as f:
            js = f.read()
        new = re.sub(r"(/\* WIRED:BEGIN[^\n]*\n)[\s\S]*?(  /\* WIRED:END \*/)", lambda m: m.group(1) + wired_block(man, failing) + m.group(2), js, count=1)
        if new == js and "WIRED:BEGIN" not in js:
            sys.exit("ux-image-status: no WIRED block in lensiq-ux-art.js")
        if "DECK:BEGIN" not in new:
            sys.exit("ux-image-status: no DECK block in lensiq-ux-art.js")
        new = re.sub(r"(/\* DECK:BEGIN[^\n]*\n)[\s\S]*?(  /\* DECK:END \*/)", lambda m: m.group(1) + deck_block(man, failing) + m.group(2), new, count=1)
        if new != js:
            with open(ART_JS, "w", encoding="utf-8") as f:
                f.write(new)
    wired = sorted(c for c in man["codes"] if wireable(c, man["codes"]) and c not in failing and man["codes"][c].get("approved"))
    deck = sorted(c for c in man["codes"] if deckable(c, man["codes"]) and c not in failing and man["codes"][c].get("approved"))
    parked = sorted(c for c in man["codes"] if parkable(c, man["codes"]) and c not in failing and man["codes"][c].get("approved"))
    text = report(J, res, wired, man, deck, parked)
    if a.stdout:
        sys.stdout.write(text)
    else:
        with open(a.out, "w", encoding="utf-8") as f:
            f.write(text)
        tf = ";".join("%s=%s" % (c, " / ".join(res[c][1])) for c in sorted(failing) if c[0] == "T")
        subprocess.run([sys.executable, os.path.join(REPO, "tools", "tarot-missing.py"), "--src", a.src, "--fail", tf], check=False)
        print("ux-image-status: %d codes · present %d · wired %d · deck %d · fail %d · missing %d -> %s" % (
            len(J), len(J) - sum(1 for r in res.values() if r[0] == "missing"), len(wired), len(deck), len(failing),
            sum(1 for r in res.values() if r[0] == "missing"), a.out))


def report(J, res, wired, man, deck=(), parked=()):
    missing = [c for c in sorted(J) if res[c][0] == "missing"]
    fail = [c for c in sorted(J) if res[c][0] == "fail"]
    warn = [c for c in sorted(J) if res[c][0] == "warn"]
    present = [c for c in sorted(J) if res[c][0] != "missing"]
    ready = [c for c in present if res[c][0] != "fail" and c not in wired and c not in deck and c not in parked]
    L = []
    L.append("# สถานะภาพ UX (ฝากดวง / หมอฮู้) — สร้างโดย tools/ux-image-status.py")
    L.append("")
    L.append("ไฟล์นี้เขียนใหม่ทุกครั้งที่รันเครื่องมือ (ไม่มีเวลาในไฟล์ เพื่อให้ผลเหมือนเดิมเมื่อภาพไม่เปลี่ยน)")
    L.append("ภาพทั้งหมดแสดงเฉพาะเมื่อเปิดสวิตช์ UX (โหมดนักพัฒนา) — ลูกค้าตอนนี้ไม่เห็นและไม่โหลดภาพใดเลย")
    L.append("ไพ่ทาโรต์ชุดหมอฮู้ (เจ้าของอนุมัติ ข้อ 123) แสดงเฉพาะเมื่อเปิดสวิตช์ UX เช่นกัน — ลูกค้ายังเห็นภาพไพ่เดิม")
    L.append("หน้าแรก (fortune.html) แสดงภาพเมื่อเปิดแบบพรีวิวเท่านั้น: fortune.html?dev=1&art=1 (ชุดทดสอบที่ล็อกไว้ของ S7 ยอมให้หน้าแรกโหลดเฉพาะรูปหมอฮู้ชุดแบรนด์ — รอผู้ประสานงาน/เจ้าของตัดสิน)")
    L.append("")
    L.append("## สรุป")
    L.append("- รหัสทั้งหมดใน image-jobs.tsv: %d" % len(J))
    L.append("- ได้รับไฟล์แล้ว: %d · ยังไม่ได้รับ: %d" % (len(present), len(missing)))
    L.append("- บีบอัดและผูกเข้าระบบแล้ว (AVIF/WebP + PNG/JPEG สำรอง): %d (ในนี้ %d รหัสยังไม่มีจุดวางบนหน้า: %s)" % (
        len(wired), sum(1 for c in wired if c[0] == "R"), " ".join(c for c in wired if c[0] == "R") or "-"))
    tfail = [c for c in fail if c[0] == "T"]
    dmaj = [c for c in deck if re.fullmatch(r"T\d\d", c)]
    L.append("- ไพ่ทาโรต์ชุดหมอฮู้ติดตั้งแล้ว: %d จาก 78 ใบ (ชุดใหญ่ %d/22 · ชุดเล็ก %d/56) · ไม่ผ่าน ใช้ภาพไพ่เดิมไปก่อน: %d ใบ (%s) · ใบที่ยังไม่มีภาพของเราใช้ภาพเดิม (รายชื่อ: %s)" % (
        len(deck), len(dmaj), len(deck) - len(dmaj), len(tfail), " ".join(tfail) or "-", MINOR_NOTE))
    L.append("- ไม่ผ่าน (ต้องทำใหม่): %d · ผ่านแต่มีข้อสังเกต: %d" % (len(fail), len(warn)))
    L.append("- บีบอัดแล้ว รอจุดวางบนหน้า (ยังไม่ผูกกับหน้าใด): %d (%s)" % (len(parked), " ".join(parked) or "-"))
    L.append("- ผ่านแล้ว รอจุดวางบนหน้า (ยังไม่ติดตั้ง): %d" % len(ready))
    s4 = [c for c in sorted(J) if UXI.klass(c) in UXI.SET4]
    L.append("- ชุดภาพที่ 4 (AP LK FS EB SM DY BD, ข้อ 126-127, รอบ S10f): %d รหัส · ติดตั้งแล้ว %d · ไม่ผ่าน %d · ยังไม่ได้รับ %d" % (
        len(s4), sum(1 for c in s4 if c in wired), sum(1 for c in s4 if res[c][0] == "fail"), sum(1 for c in s4 if res[c][0] == "missing")))
    L.append("")
    L.append("## รายชื่อที่ต้องทำใหม่ (ส่งเข้าคิวทำใหม่รอบเดียวได้เลย)")
    if not fail:
        L.append("- ไม่มี")
    else:
        L.append("- " + " ".join(fail))
        for c in fail:
            info = res[c][2]
            px = info.get("px")
            L.append("  - %s: ขนาดที่วัดได้ %s · ไฟล์ %s ไบต์ · %s" % (c, "%dx%d" % tuple(px) if px else "-",
                     info.get("bytes", "-"), "; ".join(res[c][1]) or "-"))
    L.append("")
    L.append("## ไม่ผ่าน — ขอทำใหม่ (ยังไม่ติดตั้ง หน้าเว็บใช้ไอคอนเดิมแทน)")
    if not fail:
        L.append("- ไม่มี")
    for c in fail:
        L.append("- %s (%s): %s" % (c, GROUP.get(UXI.klass(c), c[0]), "; ".join(res[c][1])))
    L.append("")
    L.append("## ยังไม่ได้รับไฟล์ (%d รหัส)" % len(missing))
    by = {}
    for c in missing:
        by.setdefault(UXI.klass(c), []).append(c)
    if not missing:
        L.append("- ครบแล้ว")
    for k in sorted(by):
        note = " — ระหว่างนี้ใบนั้นใช้ภาพไพ่เดิม" if k == "T" else ""
        L.append("- %s: %s%s" % (GROUP.get(k, k), " ".join(by[k]), note))
    L.append("")
    L.append("## ผ่านแต่มีข้อสังเกต (ติดตั้งได้ตามปกติ ถ้ามีจุดวาง)")
    if not warn:
        L.append("- ไม่มี")
    for c in warn:
        L.append("- %s: %s" % (c, "; ".join(res[c][1])))
    L.append("")
    L.append("## ติดตั้งแล้ว (%d)" % len(wired))
    total = 0
    for c in wired:
        e = man["codes"][c]
        total += e["bytes"]
        L.append("- %s → %s · %s" % (c, plan_place(c), ", ".join(sorted({"%d" % f["size"] for f in e["files"]}, key=int)) + " px"))
    L.append("- ขนาดไฟล์ที่บีบแล้วรวม (ทุกขนาด ทุกรูปแบบ): %d ไบต์ — หน้าเว็บโหลดเฉพาะขนาดที่ต้องใช้ แบบ lazy" % total)
    L.append("")
    L.append("## ไพ่ทาโรต์ชุดหมอฮู้ ติดตั้งแล้ว (%d ใบ)" % len(deck))
    L.append("- ที่แสดง: " + DECK_PLACE)
    L.append("- หน้าไพ่โหลดเมื่อไพ่ถูกเปิดเท่านั้น (ไพ่ที่ยังคว่ำไม่โหลดภาพ) · หลังไพ่ใช้ B04 · ชื่อไพ่/ความหมาย/ลำดับไพ่เหมือนเดิมทุกตัวอักษร")
    norm = UXI.CARD_NORM.get("T")
    srcs = sorted({"%dx%d" % tuple(man["codes"][c]["src"]["px"]) for c in deck})
    L.append("- ขนาดต้นฉบับที่ได้รับ: %s → ตอนบีบอัดปรับทุกใบเป็นขนาดมาตรฐานเดียว %dx%d (3:5): ย่อจากต้นฉบับครั้งเดียวลงช่อง 3:5 พอดี ไม่ครอป ไม่เติมแถบ (กรอบทองและป้ายอยู่ครบ) · ไฟล์บนเว็บทุกใบ 144x240 และ 288x480 เท่ากันหมด" % (
        ", ".join(srcs) or "-", norm[0], norm[1]))
    dtotal = 0
    for c in deck:
        e = man["codes"][c]
        dtotal += e["bytes"]
        L.append("- %s → %s · %s" % (c, e["name"], ", ".join(sorted({"%d" % f["size"] for f in e["files"]}, key=int)) + " px"))
    if tfail:
        L.append("- ยังใช้ภาพไพ่เดิม (ภาพของเราไม่ผ่าน ดูหัวข้อ \"ไม่ผ่าน\"): " + " ".join(tfail))
    L.append("- ใบที่ยังไม่มีภาพของเรา (ชุดเล็ก TW/TC/TS/TP ที่ยังไม่มาถึง) ใช้ภาพไพ่เดิม — รายชื่อใน " + MINOR_NOTE + " (สร้างด้วย tools/tarot-missing.py)")
    L.append("- ขนาดไฟล์ไพ่รวม (ทุกขนาด ทุกรูปแบบ): %d ไบต์" % dtotal)
    L.append("")
    L.append("## บีบอัดแล้ว รอจุดวางบนหน้า (%d)" % len(parked))
    L.append("- ภาพหน้าหมวด B2B (cat-*.html): ไฟล์พร้อมใช้ใน art/ux/ แต่ยังไม่มีหน้าใดโหลด — หน้า cat-* ไม่อยู่หลังสวิตช์ฝากดวง และโมดูล UX ยังไม่มีจุดวางบนหน้าเหล่านี้ (เพิ่มจุดเกี่ยวจะเปลี่ยนหน้าตอนปิดสวิตช์ จึงรอผู้ประสานงาน/เจ้าของตัดสิน)")
    CAT = {"G05": "cat-education", "G06": "cat-fortune", "G07": "cat-health", "G08": "cat-hr", "G09": "cat-marketing",
           "G10": "cat-security", "G11": "cat-studio"}
    for c in parked:
        e = man["codes"][c]
        L.append("- %s → %s.html (รอจุดวาง) · %s · %s · %d ไบต์ทุกขนาดทุกรูปแบบ" % (c, CAT.get(c, "?"), e["name"],
                 ", ".join(sorted({"%d" % f["size"] for f in e["files"]}, key=int)) + " px", e["bytes"]))
    L.append("")
    L.append("## ผ่านแล้ว รอจุดวางบนหน้า")
    if not ready:
        L.append("- ไม่มี")
    why_wait = {"D": "ภาพใบหน้า/มือ ต้องวาดชื่อจุด 3 ภาษา + เลขโซนทับภาพ (งานรอบถัดไป)",
              "V": "อยู่ในโมดูลฝากใจ (สวิตช์ของตัวเอง, ไฟล์ของ S8) — ต้องให้ผู้ประสานงานอนุมัติจุดเกี่ยว",
              "K": "หน้าจอตู้/ใบพิมพ์ — รอออกแบบหน้าตู้", "B02": "พื้นหลังใบพิมพ์/ตู้ — รอออกแบบใบพิมพ์",
              "B03": "พื้นการ์ดแชร์ — การ์ดแชร์ต้องคงเดิมจนเจ้าของตกลง",
              "T": "ยังไม่ได้บีบอัด — รัน --encode --wire",
              "G": "ภาพหน้าหมวด B2B (cat-*.html) — โมดูล UX ยังไม่มีจุดวางบนหน้า cat-* (หน้า B2B ไม่อยู่หลังสวิตช์ฝากดวง); รอรอบถัดไป"}
    for c in ready:
        L.append("- %s: %s" % (c, NO_PLACE.get(c) or why_wait.get(c, why_wait.get(c[0], "ยังไม่ได้บีบอัด — รัน --encode --wire"))))
    L.append("")
    L.append("## วิธีอัปเดตเมื่อได้ภาพเพิ่ม")
    L.append("วางไฟล์ใน ux/images-in/<รหัส>.png แล้วรัน (ที่ repo):")
    L.append("`python3 tools/ux-image-status.py --encode --wire` แล้ว commit art/ux/ + lensiq-ux-art.js (ไฟล์เก่าที่ไม่ได้ใช้จะถูกลบออกเอง)")
    L.append("")
    return "\n".join(L) + "\n"


if __name__ == "__main__":
    main()
