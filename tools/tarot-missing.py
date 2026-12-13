#!/usr/bin/env python3
"""tools/tarot-missing.py — which tarot cards still show today's vendor art (Thai list for the owner; slot S10c, owner entries
123 + 124). Cheap to re-run as files land: tools/ux-image-status.py --wire calls it after every run.

A card uses our own art when its code is in the deck (art/ux/manifest.json, class T, approved; lensiq-ux-art.js DECK):
  majors T00-T21 = vendor/tarot/m00-m21.jpg; minors TW / TC / TS / TP 01-14 = wands / cups / swords / pentacles 01 Ace ... 10,
  11 Page, 12 Knight, 13 Queen, 14 King (vendor/tarot/<suit>NN.jpg; the order of tarot-kb.js, checked here card by card).
Every other card keeps the vendor file (the vendor RWS deck and its CREDITS stay until all 78 own cards exist).
Reads tarot-kb.js (through node), the manifest and the originals folder (names and sizes only). No network. Writes only
~/Desktop/LENSIQ-review/ux/TAROT-MINOR-MISSING-TH.md (or --out / --stdout).
"""
import argparse
import json
import os
import re
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REVIEW = os.path.join(os.path.expanduser("~"), "Desktop", "LENSIQ-review")
OUT = os.path.join(REVIEW, "ux", "TAROT-MINOR-MISSING-TH.md")
SRC = os.path.join(REVIEW, "ux", "images-in")
SUIT = {"wands": "W", "cups": "C", "swords": "S", "pentacles": "P"}
RANK = {1: "Ace", 11: "Page", 12: "Knight", 13: "Queen", 14: "King"}


def cards():
    js = ("const k=require(%s);process.stdout.write(JSON.stringify(k.cards.map(c=>({id:c.id,n:c.n,numeral:c.numeral,th:c.th,en:c.en,"
          "arcana:c.arcana,suit:c.suit,img:c.img}))))") % json.dumps(os.path.join(REPO, "tarot-kb.js"))
    return json.loads(subprocess.run(["node", "-e", js], check=True, capture_output=True, text=True).stdout)


def code_of(c):
    if c["arcana"] == "major":
        return "T%02d" % c["n"]
    return "T%s%02d" % (SUIT[c["suit"]], c["n"])


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--out", default=OUT)
    ap.add_argument("--src", default=SRC)
    ap.add_argument("--stdout", action="store_true")
    ap.add_argument("--fail", default="", help="codes that failed the checks, with reasons: CODE=reason;CODE=reason")
    a = ap.parse_args()
    with open(os.path.join(REPO, "art", "ux", "manifest.json"), encoding="utf-8") as f:
        man = json.load(f)["codes"]
    deck = {c for c, e in man.items() if c[0] == "T" and e.get("approved")}
    fail = dict(x.split("=", 1) for x in a.fail.split(";") if "=" in x)
    C = cards()
    problems = []
    for c in C:  # the vendor file of each card must follow the code order (owner entry 124: check the numbering)
        want = "vendor/tarot/m%02d.jpg" % c["n"] if c["arcana"] == "major" else "vendor/tarot/%s%02d.jpg" % (c["suit"], c["n"])
        if c["img"] != want:
            problems.append("%s: ไฟล์ %s แต่ลำดับรหัสคาดว่า %s" % (c["id"], c["img"], want))
        if c["arcana"] == "minor" and c["n"] in RANK and not c["en"].startswith(RANK[c["n"]]):
            problems.append("%s: ลำดับที่ %d ควรเป็น %s แต่ชื่อคือ %s" % (c["id"], c["n"], RANK[c["n"]], c["en"]))
    own = [c for c in C if code_of(c) in deck]
    rest = [c for c in C if code_of(c) not in deck]
    L = ["# ไพ่ทาโรต์ที่ยังใช้ภาพไพ่เดิม (ยังไม่มีภาพชุดหมอฮู้) — สร้างโดย tools/tarot-missing.py", "",
         "เจ้าของอนุมัติเปลี่ยนภาพไพ่เป็นชุดหมอฮู้ (ข้อ 123, 124) — แสดงหลังสวิตช์ UX เท่านั้น (โหมดนักพัฒนา) ลูกค้ายังเห็นภาพเดิม",
         "ใบที่มีภาพของเราแล้วใช้ภาพของเรา ใบอื่นใช้ภาพเดิม (Rider–Waite–Smith 1909 สาธารณสมบัติ; ไม่ลบสำรับเดิมจนกว่าจะครบ 78 ใบ)",
         "ชื่อไพ่ ความหมาย และลำดับไพ่ไม่เปลี่ยนแม้แต่ตัวอักษรเดียว — เปลี่ยนเฉพาะภาพ", "",
         "## สรุป",
         "- สำรับ 78 ใบ · มีภาพของเราแล้ว %d ใบ (ชุดใหญ่ %d/22 · ชุดเล็ก %d/56) · ยังใช้ภาพเดิม %d ใบ" % (
             len(own), sum(1 for c in own if c["arcana"] == "major"), sum(1 for c in own if c["arcana"] == "minor"), len(rest)),
         "- ลำดับไฟล์ไพ่เดิมเทียบกับรหัส (01 Ace … 10, 11 Page, 12 Knight, 13 Queen, 14 King): " +
         ("ตรงกันทุกใบ" if not problems else "ไม่ตรง %d จุด: %s" % (len(problems), " · ".join(problems))), "",
         "## ข้อกำหนดภาพ",
         "- แนวตั้ง 3:5 เต็มกรอบ (750x1250 หรือ 971x1619 ก็ได้) ไม่ต้องพื้นใส · กรอบทองบาง + ป้ายว่างด้านล่าง (ไม่มีตัวอักษร: เว็บใส่เลขไพ่บนป้ายเอง)",
         "- ตอนบีบอัด ทุกใบถูกปรับเป็นขนาดมาตรฐานเดียว 750x1250 (3:5) ด้วยการย่อเท่านั้น (ไม่ครอป ไม่เติมแถบ) · ไฟล์เว็บทุกใบ 144x240 / 288x480",
         "- ภาพที่สัดส่วนไม่ใช่ 3:5 (ต่างเกิน 3%) ไม่ผ่าน (ถ้าครอปให้พอดีช่องไพ่จะตัดกรอบทอง/ป้าย ถ้าเติมแถบหรือบีบจะเพี้ยน)",
         "- ชื่อไฟล์ = รหัสด้านล่าง (เช่น TC05.png) วางใน ux/images-in/ แล้วรัน python3 tools/ux-image-status.py --encode --wire", ""]
    groups = [("ชุดใหญ่ (major arcana)", lambda c: c["arcana"] == "major")] + [
        ("ชุด" + th, (lambda s: lambda c: c["suit"] == s)(s)) for s, th in
        (("wands", "ไม้เท้า (Wands, TW)"), ("cups", "ถ้วย (Cups, TC)"), ("swords", "ดาบ (Swords, TS)"), ("pentacles", "เหรียญ (Pentacles, TP)"))]
    for title, f in groups:
        g = [c for c in rest if f(c)]
        L.append("## %s — ยังใช้ภาพเดิม %d ใบ" % (title, len(g)))
        if not g:
            L.append("- ครบแล้ว")
        for c in g:
            code = code_of(c)
            p = os.path.join(a.src, code + ".png")
            why = ("ไฟล์ได้รับแล้วแต่ไม่ผ่าน: " + fail[code]) if code in fail else "ได้รับไฟล์แล้ว รอบีบอัด (รัน --encode --wire)" if os.path.isfile(p) else "ยังไม่ได้รับไฟล์"
            L.append("- %s · %s (%s) · ไฟล์เดิม %s · %s" % (code, c["th"], c["en"], c["img"], why))
        L.append("")
    text = "\n".join(L) + "\n"
    if a.stdout:
        sys.stdout.write(text)
    else:
        with open(a.out, "w", encoding="utf-8") as f:
            f.write(text)
        print("tarot-missing: own %d · vendor %d · numbering problems %d -> %s" % (len(own), len(rest), len(problems), a.out))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
