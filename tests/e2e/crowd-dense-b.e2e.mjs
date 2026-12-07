// tests/e2e/crowd-dense-b.e2e.mjs — Crowd F6/A4 follow-up (Fable review of bcada14e, owner entry 93). Written and locked
// (evals-locks/crowd-dense-b-1207.sha256) BEFORE the product change. Uses the locked synthetic set crowd-dense-1207
// (tests/fixtures/crowd-dense/frames.json; simulated detector output, no images) through the scripted detector (?fakedet).
//   1. capacity alert while dense: the alert shows the count as "≥ N"; when the count then collapses to a few low-confidence
//      boxes the dense warning stays on (hold) and no "back to normal" message appears while it is on.
//   2. records: after a dense period the day summary marks the peak "≥", the CSV's hourly, minute and zone tables and the
//      marketing CSV's hourly table end with a lower-bound column (header "ค่าต่ำสุด (ภาพหนาแน่น)", value 1 for the dense hour),
//      and every column that was there before keeps its place.
import { readFileSync } from "node:fs";
import { openSeeded, startFake, exportCsv, noErrors, assert, sleep } from "./zones-lib.mjs";

const SET = JSON.parse(readFileSync(new URL("../fixtures/crowd-dense/frames.json", import.meta.url), "utf8"));
const CROWDED = SET.scenes.find(s => s.set === "crowded");
const ZONE = { id: "z1", name: "ทั้งภาพ", role: "area", cap: 5, area: 0, poly: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }] };
const SETTINGS = { siteName: "Hall", minVisitSec: 0, stopSec: 5, holdSec: 1, clearSec: 1, cooldownMin: 5, sound: false };
const LOW = "ค่าต่ำสุด (ภาพหนาแน่น)";
// window.__CD.fr plays in order, repeating; window.__CD.alt (when set) replaces it
const CYCLE = () => {
  window.__LQ_FAKE_DET = key => {
    const c = window.__CD;
    if (key !== "crowd" || !c) return [];
    const fr = c.alt || c.fr, f = fr[c.i++ % fr.length];
    return f.map(a => ({ x: a[0] / 1000, y: a[1] / 1000, w: a[2] / 1000, h: a[3] / 1000, score: a[4] / 100 }));
  };
};
// 3 separate people at score 0.45: what a collapsed count looks like (few, unsure boxes)
const COLLAPSE = [[[50, 300, 60, 300, 45], [400, 300, 60, 300, 45], [800, 300, 60, 300, 45]]];
const alertsText = `[...document.querySelectorAll("#alerts .zc-alert")].map(e => e.textContent).join(" | ") + " || " + __LQZ.log.items.map(i => i.text).join(" | ")`;

async function csvText(page, id) {
  return page.evaluate(async id => {
    let blob = null; const o = URL.createObjectURL, c = HTMLAnchorElement.prototype.click;
    URL.createObjectURL = b => { blob = b; return "blob:x"; }; HTMLAnchorElement.prototype.click = function () {};
    try { document.getElementById(id).click(); } finally { URL.createObjectURL = o; HTMLAnchorElement.prototype.click = c; }
    return blob ? (await blob.text()).replace(/^﻿/, "") : null;
  }, id);
}

export default async function ({ base, launch, check, fakeCams }) {
  const browser = await launch();
  try {
    await check("capacity alert while dense shows ≥ N; a collapse keeps the warning on and never says 'back to normal'", async () => {
      const page = await openSeeded(browser, base, fakeCams, "crowd.html", "lqcr", { zones: [ZONE], settings: SETTINGS });
      await page.evaluate(fr => { window.__CD = { fr, i: 0 }; }, CROWDED.frames);
      await startFake(page, CYCLE);
      await page.waitFor(`!document.getElementById("crDense").hidden`, 8000);
      const a = await page.waitFor(`(() => { const e = document.querySelector("#alerts .zc-alert span"); return e && e.textContent; })()`, 8000);
      assert(/ทั้งภาพ/.test(a) && /≥ \d+/.test(a), "capacity alert must show the lower bound: " + a);
      await page.evaluate(alt => { window.__CD.alt = alt; }, COLLAPSE);
      const t0 = Date.now();
      while (Date.now() - t0 < 6000) {
        const s = await page.evaluate(`({ dense: !document.getElementById("crDense").hidden, tile: document.querySelector("#tiles .tile .v").textContent.trim(), text: ${alertsText} })`);
        assert(s.dense, "the dense warning must stay on after the count collapses: " + JSON.stringify(s));
        assert(/^≥ \d+$/.test(s.tile), "tile stays a lower bound: " + s.tile);
        assert(!/กลับสู่ปกติ/.test(s.text), "no 'back to normal' while the dense warning is on: " + s.text);
        await sleep(250);
      }
      const warn = await page.evaluate(() => document.getElementById("crDense").textContent);
      assert(/การแจ้งเตือนจำนวนสูงสุดของโซนอาจไม่ทำงาน/.test(warn), "the warning says capacity alerts may not fire: " + warn);
      await page.evaluate(() => document.getElementById("stopCam").click());
      noErrors(page);
      await page.close();
    });

    await check("records after a dense period: summary ≥, CSV and marketing CSV lower-bound column at the end, old columns in place", async () => {
      const page = await openSeeded(browser, base, fakeCams, "crowd.html", "lqcr", { zones: [{ ...ZONE, cap: 0 }], settings: SETTINGS });
      await page.evaluate(fr => { window.__CD = { fr, i: 0 }; }, CROWDED.frames);
      await startFake(page, CYCLE);
      await page.waitFor(`!document.getElementById("crDense").hidden`, 8000);
      await sleep(2500);
      await page.evaluate(() => document.getElementById("stopCam").click());
      await sleep(1300); // slow renders run at 1 Hz
      const sum = await page.evaluate(() => document.getElementById("sumBody").textContent);
      assert(/≥ \d+ คน/.test(sum), "summary peak marked as a lower bound: " + sum.slice(0, 300));
      const csv = await exportCsv(page), lines = csv.split(/\r?\n/);
      const hi = lines.findIndex(l => l.startsWith("ชั่วโมง,คนในภาพเฉลี่ย,สูงสุด,เข้า,ออก,ผู้เข้าชม (ประมาณ),นาทีที่วัด"));
      assert(hi >= 0 && lines[hi] === "ชั่วโมง,คนในภาพเฉลี่ย,สูงสุด,เข้า,ออก,ผู้เข้าชม (ประมาณ),นาทีที่วัด," + LOW, "hourly header: " + lines[hi]);
      const table = i => { const out = []; for (let k = i + 1; k < lines.length && lines[k] !== ""; k++) out.push(lines[k]); return out; };
      const hrs = table(hi);
      assert(hrs.length && hrs.every(l => /^\d\d:00,/.test(l) && l.split(",").length === 8 && /,[01]$/.test(l)) && hrs.some(l => l.endsWith(",1")),
        "hourly rows end with the lower-bound flag (1 for the dense hour): " + hrs.join(" / "));
      const mi = lines.findIndex(l => l === "นาที,คนในภาพเฉลี่ย,สูงสุด," + LOW);
      assert(mi >= 0 && table(mi).some(l => /,1$/.test(l)), "minute table: " + lines[mi] + " / " + table(mi).join(" / "));
      const zi = lines.findIndex(l => l.startsWith("โซน,บทบาท,คนเข้า,อยู่เฉลี่ย (วินาที),สูงสุดพร้อมกัน,คนเฉลี่ยในโซน,พื้นที่ (ตร.ม.),คน/ตร.ม. เฉลี่ย,"));
      assert(zi >= 0 && lines[zi].endsWith("," + LOW), "zone header: " + lines[zi]);
      const zr = lines.slice(zi + 1).find(l => l.startsWith("ทั้งภาพ,"));
      assert(zr && zr.endsWith(",1"), "zone row: " + zr);
      const mk = (await csvText(page, "exportMkt")).split(/\r?\n/);
      const mh = mk.findIndex(l => l.startsWith("ชั่วโมง (เริ่ม),ผู้เข้าชม (ประมาณ, คน)") || l.startsWith("ชั่วโมง (เริ่ม),\"ผู้เข้าชม (ประมาณ, คน)\""));
      assert(mh >= 0 && mk[mh].endsWith("," + LOW), "marketing hourly header: " + mk[mh]);
      const mrs = []; for (let k = mh + 1; k < mk.length && mk[k] !== ""; k++) mrs.push(mk[k]);
      assert(mrs.some(l => /^\d\d:00,/.test(l) && l.endsWith(",1")), "marketing hourly rows: " + mrs.join(" / "));
      noErrors(page);
      await page.close();
    });
  } finally { await browser.close(); }
}
