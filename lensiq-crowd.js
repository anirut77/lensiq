/* lensiq-crowd.js — LQCrowd: the pure maths behind crowd.html (crowd counting & density, entry/exit line, dwell, visitors per
 * hour, conversion, shopfront funnel). No DOM. Browser: window.LQCrowd · Node: module.exports (tests/unit/crowd.test.js).
 * Privacy: works on anonymous normalised boxes, random per-session track ids and numbers. Nothing here sees a frame,
 * a face or a name, and nothing it returns can be turned back into an image of a person. The day record holds counts only.
 *
 * LINE CROSSING (same semantics as store.js lineSide / crossStep — tests/unit/crowd.test.js compares them on random tracks)
 *   lineSide(line, p, margin=0) -> 1 | -1 | 0      line = {a:{x,y}, b:{x,y}}; 0 = within `margin` of the line
 *   crossStep(mem, line, p, swap, cfg={band, bandRel, confirm}, boxH=0) -> 'in' | 'out' | null   (mem kept per track)
 *   CROSS = {band: 0.012, bandRel: 0.08, confirm: 2}   store.js round-4 defaults (hysteresis band + 2-frame confirmation)
 *   createLineCounter({cross=CROSS, forgetMs=5000}) -> {update(dets[{id,x,y,w,h}], line, swap, now) -> [{id, dir}], reset()}
 *     anchor = foot point (bottom centre); dets with id 0 (unconfirmed track) are ignored.
 *
 * DENSITY GRID (heatmap of person-seconds by foot position)
 *   newGrid(cols=24, rows=14) -> {cols, rows, d:number[]} · gridAdd(G, p, w=1) · gridMax(G) · gridNorm(G) -> 0..100 ints
 *   heatColor(t 0..1) -> [r,g,b]   blue -> cyan -> green -> yellow -> red (same ramp as store.js)
 *
 * DAY RECORD (numbers only; crowd.js persists it per day in localStorage)
 *   newDay(date) -> {date, peak, peakAt, in, out, hourly:{in, out, occSum, occMs, peak, uniq} (24 each),
 *                    minutes:{"<minute of day>": [personMsSum, ms, max]}, heat:grid, heatH:{"<hour>": 12x7 grid},
 *                    q15:{"<15-min slot>": [in, out]}, zones:{}, conv:{}, funnel:{pass, stop}}
 *     funnel: pass = anonymous ids seen in a "pass" or "stop" zone, stop = ids that stayed >= stopSec in a "stop" zone; entered = day.in
 *   ensureDay(d) -> d with any missing field filled (older / partial records)
 *   addMinute(day, minuteOfDay, count, dtMs) · hourAvg(day, h) -> number|null · peakHours(day, n=3) -> [{h, avg, peak}]
 *   series(day, fromMin, toMin) -> [{m, avg, max}] (missing minutes are skipped)
 *   zoneStat(day, zone) -> the zone's {name, role, visits, dwellSum, dwellN, peak, occSum, occMs} (created on demand)
 *   avgDwellSec(zs) -> seconds|0 · density(count, areaM2) -> people per m² | null
 *   rate(num, den) -> 0..1 | null   (conversion / funnel step; null when the denominator is 0 or unknown)
 *   funnelRates({pass, stop, enter}) -> {stopRate, enterRate, overall}
 *   densityLevel(perM2) -> 'low'|'busy'|'crowded'|'critical'|null   guide bands 0-1 / 1-2 / 2-4 / >4 people per m²
 *   aggDay(day, zones) -> store.js-shaped day for LQAgg.packFromDay (in/out/peak/hourly + zones "c1:<id>")
 *
 * DENSITY OVER TIME, ENTRY/EXIT PER 15 MIN, PEAK REPORT, MARKETING TABLES (round 15)
 *   HEAT_H = {cols: 12, rows: 7}   heatHour(day, h) -> the hour's coarse grid (day.heatH["<h>"], created on demand)
 *   heatHours(day) -> [h] hours with any person-seconds, ascending
 *   addCross(day, minuteOfDay, 'in'|'out') -> day.q15["<slot 0..95>"] = [in, out]
 *   quarterTable(day) -> [{slot, from:'HH:MM', to, in, out, net, occ}] every 15-min slot from the first to the last with a
 *     crossing; net = in - out in the slot; occ = people inside since the start of the day (running in - out, never < 0)
 *   zoneSummary(day, zone) -> {id, name, role, avg, peak, visits, dwellSec, area, avgPerM2, peakPerM2, level}
 *   hotShare(grid, frac=0.1) -> share 0..1 of all person-seconds in the busiest `frac` of the cells (null when empty)
 *   peakReport(day, zones, n=3) -> {hours:[{h, avg, peak, in, out, uniq}], zone: busiest zoneSummary|null,
 *     quarter: busiest 15-min slot by in+out |null, hot: hotShare(day.heat), visitors, in, out, peak, peakAt}
 *   marketingTables(day, zones) -> {hourly:[{h, avg, peak, uniq, in, out, net}], quarters: quarterTable, zones:[zoneSummary],
 *     peak: peakReport}   numbers only; crowd.js adds the labelled headers (TH/EN/ZH) and writes the CSV
 *
 * COUNT QUALITY (measured, docs/CROWD-ACCURACY.md: the person detector misses small/far people and collapses in dense crowds)
 *   QUALITY = {estimateAt: 15, smallH: 0.1, crowdedM2: 2, collapseShare: 0.5}
 *   countQuality({count, medH, perM2, expected}) -> {estimate: boolean, small: boolean, collapse: boolean}
 *     estimate: count >= estimateAt, a zone at >= crowdedM2 people per m², or collapse -> the page labels the figure "density
 *     estimate, not an exact count"; small: >= 2 people whose median box height is < smallH of the frame -> far people are
 *     missed; collapse: the operator's "expected crowd" setting is >= estimateAt and fewer than collapseShare of it are seen.
 *     LIMIT (measured): a very dense crowd makes the count drop towards 0-2, NOT rise, so without the expected-crowd setting
 *     no automatic label appears for it.
 *
 * DENSE SCENE (Crowd F6/A4, owner entry 93): the scene is too dense for the detector to count reliably -> the page warns
 *   "ภาพหนาแน่นเกินไป ตัวเลขอาจต่ำกว่าจริง" and shows the count as a lower bound ("≥ N"), never a plain number.
 *   DENSE = {cap: 40, nearCap: 30, minN: 6, iom: 0.3, overlapShare: 0.55, lowScore: 0.6, lowShare: 0.35, onOf: 3, onNeed: 2, offAfter: 10}
 *   denseFrame(dets, cfg) -> {n, overlap, low, nearCap, crowded, unsure, dense}   one detector frame (person boxes):
 *     nearCap: n >= nearCap (75 % of the detector's 40-box cap); crowded: n >= minN and >= overlapShare of the boxes overlap
 *     another box by >= iom of the smaller one; unsure: n >= minN and >= lowShare of the boxes score < lowScore.
 *   createDenseWatch(cfg) -> {push(dets, now?) -> {on, nearCap, crowded, unsure}, reset(), state()}   on after onNeed of the last
 *     onOf frames were dense; held holdMs (30 s) after the last dense frame, or off earlier once the last offAfter frames are
 *     clear with >= confBoxes boxes scoring >= confScore on average (a collapse to few unsure boxes keeps it on).
 *   addLow(day, h, minute, dtMs), isLowHour(day, h), isLowMinute(day, m): dense time in optional day.lowH / day.lowM.
 *   Thresholds fixed from the REAL detector's boxes on the crowd-ladder images (synthetic renders) before the locked synthetic
 *   set crowd-dense-1207 was measured: no warning on the levels it counts within ±15 % (near 5-10, far 5-20 people).
 *   LIMIT: a collapsed count with fewer than minN boxes (e.g. 5 boxes for 160 people) does not warn by itself; the
 *   expected-crowd setting (countQuality collapse) still covers it.
 *
 * DETECTION HEALTH: createHealth({failAt}) -> {ok(), fail("error"|"noframe"), reset(), state() -> {failed, kind, n}}; the page
 *   shows a warning (and "—" instead of a number) once failAt frames in a row failed (HEALTH.failAt = 5, about 1 s).
 *
 * STORAGE BUDGET (localStorage is ~5 MB for the whole origin, shared with every other LENSIQ page)
 *   compactDay(day) -> the same record without the per-minute map (only today's chart needs it) and with rounded numbers
 *     (a past day shrinks from ~50-75 KB to a few KB)
 *   planPrune(keys, prefix, today, keep=DAY_KEEP) -> {compact:[key], drop:[key]}   pure: which "<prefix>YYYY-MM-DD" records
 *     to compact (past days) and drop (beyond the newest `keep` days, today always kept). DAY_KEEP = 60 until counsel sets a default.
 */
(function (root) {
  "use strict";

  // ---------- line crossing ----------
  // TODO(shared module): copied from store.js (a page script, not importable). Keep in sync; tests/unit/crowd.test.js compares
  // both on random tracks so a fix in one that is not made in the other turns the test red. Later: move into a small shared file.
  const CROSS = Object.freeze({ band: 0.012, bandRel: 0.08, confirm: 2 });
  function lineSide(line, p, margin = 0) {
    const dx = line.b.x - line.a.x, dy = line.b.y - line.a.y, len = Math.hypot(dx, dy) || 1;
    const s = (dx * (p.y - line.a.y) - dy * (p.x - line.a.x)) / len;
    return s > margin ? 1 : s < -margin ? -1 : 0;
  }
  function segmentsIntersect(p1, p2, q1, q2) {
    const o = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
    const on = (a, b, c) => Math.min(a.x, b.x) <= c.x && c.x <= Math.max(a.x, b.x) && Math.min(a.y, b.y) <= c.y && c.y <= Math.max(a.y, b.y);
    const o1 = o(p1, p2, q1), o2 = o(p1, p2, q2), o3 = o(q1, q2, p1), o4 = o(q1, q2, p2);
    if (o1 !== o2 && o3 !== o4) return true;
    return (o1 === 0 && on(p1, p2, q1)) || (o2 === 0 && on(p1, p2, q2)) || (o3 === 0 && on(q1, q2, p1)) || (o4 === 0 && on(q1, q2, p2));
  }
  function crossStep(mem, line, p, swap, cfg = CROSS, boxH = 0) {
    const margin = Math.max(cfg.band != null ? cfg.band : 0.012, (cfg.bandRel || 0) * boxH);
    const side = lineSide(line, p, margin);
    if (side === 0) return null;
    if (mem.pend) {
      if (side === mem.pend.side) {
        if (++mem.pend.n >= (cfg.confirm || 1)) { const d = mem.pend.dir; mem.pend = null; mem.side = side; mem.pt = { x: p.x, y: p.y }; return d; }
        return null;
      }
      mem.pend = null; // went back before the confirmation: not counted
    }
    let dir = null;
    if (mem.side && side !== mem.side && segmentsIntersect(mem.pt, p, line.a, line.b)) {
      const d = (side === 1) !== swap ? "in" : "out";
      if ((cfg.confirm || 1) > 1) { mem.pend = { dir: d, side, n: 1 }; return null; }
      dir = d;
    }
    mem.side = side; mem.pt = { x: p.x, y: p.y };
    return dir;
  }
  const foot = b => ({ x: b.x + b.w / 2, y: Math.min(1, b.y + b.h) });
  function createLineCounter({ cross = CROSS, forgetMs = 5000 } = {}) {
    const mem = new Map(); // id -> {side, pt, pend, last}
    return {
      update(dets, line, swap, now) {
        const out = [];
        if (!line || !line.a || !line.b) return out;
        for (const d of dets || []) {
          if (!d || !d.id) continue;
          let m = mem.get(d.id);
          if (!m) { m = { side: 0, pt: null, pend: null, last: now }; mem.set(d.id, m); }
          m.last = now;
          const dir = crossStep(m, line, foot(d), !!swap, cross, d.h || 0);
          if (dir) out.push({ id: d.id, dir });
        }
        for (const [id, m] of mem) if (now - m.last > forgetMs) mem.delete(id);
        return out;
      },
      reset() { mem.clear(); },
      get size() { return mem.size; }
    };
  }

  // ---------- density grid ----------
  function newGrid(cols = 24, rows = 14) { return { cols, rows, d: Array(cols * rows).fill(0) }; }
  function gridAdd(G, p, w = 1) {
    if (!G || !p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || !(w > 0)) return;
    const cx = Math.min(G.cols - 1, Math.max(0, Math.floor(p.x * G.cols)));
    const cy = Math.min(G.rows - 1, Math.max(0, Math.floor(p.y * G.rows)));
    G.d[cy * G.cols + cx] += w;
  }
  function gridMax(G) { let m = 0; for (const v of (G && G.d) || []) if (v > m) m = v; return m; }
  function gridNorm(G) { const m = gridMax(G); return (G.d || []).map(v => m ? Math.round(100 * v / m) : 0); }
  /** @type {Array<{t: number, c: number[]}>} */
  const RAMP = [{ t: 0, c: [42, 120, 214] }, { t: 0.25, c: [56, 190, 220] }, { t: 0.5, c: [80, 190, 90] }, { t: 0.75, c: [245, 200, 50] }, { t: 1, c: [220, 50, 40] }];
  /** @param {number} t @returns {number[]} */
  function heatColor(t) {
    t = Math.max(0, Math.min(1, Number(t) || 0));
    for (let i = 1; i < RAMP.length; i++) {
      if (t <= RAMP[i].t) {
        const a = RAMP[i - 1], b = RAMP[i], k = (t - a.t) / (b.t - a.t);
        return a.c.map((c, j) => Math.round(c + (b.c[j] - c) * k));
      }
    }
    return RAMP[RAMP.length - 1].c.slice();
  }

  // ---------- day record ----------
  const z24 = () => Array(24).fill(0);
  function newDay(date = "") {
    return { date, peak: 0, peakAt: 0, in: 0, out: 0,
      hourly: { in: z24(), out: z24(), occSum: z24(), occMs: z24(), peak: z24(), uniq: z24() },
      minutes: {}, heat: newGrid(), heatH: {}, q15: {}, zones: {}, conv: {}, funnel: { pass: 0, stop: 0 } };
  }
  const num = v => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0;
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  function ensureDay(d) {
    const base = newDay(d && typeof d.date === "string" ? d.date : "");
    if (!isObj(d)) return base;
    for (const k of ["peak", "peakAt", "in", "out"]) d[k] = num(d[k]);
    if (!isObj(d.hourly)) d.hourly = base.hourly;
    for (const k of Object.keys(base.hourly)) {
      const a = d.hourly[k];
      d.hourly[k] = Array.isArray(a) && a.length === 24 ? a.map(num) : z24();
    }
    if (!isObj(d.minutes)) d.minutes = {};
    const g = d.heat;
    if (!isObj(g) || !Array.isArray(g.d) || g.d.length !== (g.cols | 0) * (g.rows | 0) || !(g.cols > 0)) d.heat = base.heat;
    else g.d = g.d.map(num);
    if (!isObj(d.zones)) d.zones = {};
    if (!isObj(d.conv)) d.conv = {};
    if (!isObj(d.heatH)) d.heatH = {};
    for (const k of Object.keys(d.heatH)) {
      const hg = d.heatH[k];
      if (!/^\d{1,2}$/.test(k) || +k > 23 || !isObj(hg) || !Array.isArray(hg.d) || hg.d.length !== HEAT_H.cols * HEAT_H.rows) delete d.heatH[k];
      else { hg.cols = HEAT_H.cols; hg.rows = HEAT_H.rows; hg.d = hg.d.map(num); }
    }
    if (!isObj(d.q15)) d.q15 = {};
    for (const k of Object.keys(d.q15)) {
      const r = d.q15[k];
      if (!/^\d{1,2}$/.test(k) || +k > 95 || !Array.isArray(r)) delete d.q15[k]; else d.q15[k] = [num(r[0]), num(r[1])];
    }
    if (!isObj(d.funnel)) d.funnel = base.funnel;
    for (const k of ["pass", "stop"]) d.funnel[k] = num(d.funnel[k]);
    if ("lowH" in d) { if (Array.isArray(d.lowH) && d.lowH.length === 24) d.lowH = d.lowH.map(num); else delete d.lowH; }
    if ("lowM" in d) {
      if (!isObj(d.lowM)) delete d.lowM;
      else for (const k of Object.keys(d.lowM)) { const v = num(d.lowM[k]); if (!/^\d{1,4}$/.test(k) || +k >= 1440 || !(v > 0)) delete d.lowM[k]; else d.lowM[k] = v; }
    }
    return d;
  }
  function addMinute(day, m, count, dtMs) {
    if (!(dtMs > 0) || !(m >= 0 && m < 1440)) return;
    const k = String(m | 0), r = day.minutes[k] || (day.minutes[k] = [0, 0, 0]);
    r[0] += count * dtMs; r[1] += dtMs; r[2] = Math.max(r[2], count);
  }
  function hourAvg(day, h) { const ms = day.hourly.occMs[h]; return ms > 0 ? day.hourly.occSum[h] / ms : null; }
  function peakHours(day, n = 3) {
    const out = [];
    for (let h = 0; h < 24; h++) { const a = hourAvg(day, h); if (a != null && day.hourly.occMs[h] >= 60000) out.push({ h, avg: a, peak: day.hourly.peak[h] }); }
    return out.sort((x, y) => y.avg - x.avg || y.peak - x.peak || x.h - y.h).slice(0, n);
  }
  function series(day, fromMin = 0, toMin = 1439) {
    const out = [];
    for (let m = Math.max(0, fromMin); m <= Math.min(1439, toMin); m++) {
      const r = day.minutes[String(m)];
      if (r && r[1] > 0) out.push({ m, avg: r[0] / r[1], max: r[2] });
    }
    return out;
  }
  function zoneStat(day, z) {
    return day.zones[z.id] || (day.zones[z.id] = { name: z.name, role: z.role || "area", visits: 0, dwellSum: 0, dwellN: 0, peak: 0, occSum: 0, occMs: 0 });
  }
  const avgDwellSec = zs => zs && zs.dwellN ? zs.dwellSum / zs.dwellN / 1000 : 0;
  const density = (count, areaM2) => areaM2 > 0 ? count / areaM2 : null;
  const rate = (a, b) => b > 0 && Number.isFinite(a) && a >= 0 ? a / b : null;
  function funnelRates({ pass = 0, stop = 0, enter = 0 } = {}) {
    return { stopRate: rate(stop, pass), enterRate: rate(enter, stop), overall: rate(enter, pass) };
  }
  function densityLevel(d) {
    if (d == null || !Number.isFinite(d)) return null;
    return d > 4 ? "critical" : d > 2 ? "crowded" : d > 1 ? "busy" : "low";
  }
  function aggDay(day, zones) {
    const out = { date: day.date, in: day.in, out: day.out, occ: Math.max(0, day.in - day.out), peak: day.peak, peakAt: day.peakAt,
      maxQueue: 0, hourly: { in: day.hourly.in.slice(), out: day.hourly.out.slice() }, zones: {}, byCam: {} };
    for (const z of zones || []) {
      const zs = day.zones[z.id];
      if (zs) out.zones["c1:" + z.id] = { name: z.name, visits: zs.visits, dwellSum: zs.dwellSum, dwellN: zs.dwellN, peak: zs.peak };
    }
    return out;
  }

  // ---------- density over time, entry/exit per 15 minutes, peak report, marketing tables ----------
  const HEAT_H = Object.freeze({ cols: 12, rows: 7 });
  function heatHour(day, h) {
    if (!isObj(day.heatH)) day.heatH = {};
    const k = String(h | 0);
    return day.heatH[k] || (day.heatH[k] = newGrid(HEAT_H.cols, HEAT_H.rows));
  }
  function heatHours(day) {
    const out = [];
    for (const k of Object.keys((day && day.heatH) || {})) { const h = +k; if (h >= 0 && h < 24 && gridMax(day.heatH[k]) > 0) out.push(h); }
    return out.sort((a, b) => a - b);
  }
  function addCross(day, m, dir) {
    if (!(m >= 0 && m < 1440) || (dir !== "in" && dir !== "out")) return;
    if (!isObj(day.q15)) day.q15 = {};
    const k = String(Math.floor(m / 15)), r = day.q15[k] || (day.q15[k] = [0, 0]);
    r[dir === "in" ? 0 : 1]++;
  }
  const hm = m => String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  function quarterTable(day) {
    const q = (day && isObj(day.q15)) ? day.q15 : {}, slots = Object.keys(q).map(Number).filter(n => n >= 0 && n < 96).sort((a, b) => a - b);
    if (!slots.length) return [];
    const out = []; let occ = 0;
    for (let s = slots[0]; s <= slots[slots.length - 1]; s++) {
      const r = q[String(s)] || [0, 0], i = num(r[0]), o = num(r[1]);
      occ = Math.max(0, occ + i - o);
      out.push({ slot: s, from: hm(s * 15), to: hm(s * 15 + 15), in: i, out: o, net: i - o, occ });
    }
    return out;
  }
  function zoneSummary(day, z) {
    const zs = (day.zones && day.zones[z.id]) || {}, avg = zs.occMs ? zs.occSum / zs.occMs : 0, area = z.area > 0 ? z.area : 0;
    return { id: z.id, name: z.name, role: z.role || "area", avg, peak: num(zs.peak), visits: num(zs.visits), dwellSec: avgDwellSec(zs),
      area, avgPerM2: area ? avg / area : null, peakPerM2: area ? num(zs.peak) / area : null, level: area ? densityLevel(num(zs.peak) / area) : null };
  }
  function hotShare(G, frac = 0.1) {
    const d = ((G && G.d) || []).map(num), tot = d.reduce((a, b) => a + b, 0);
    if (!(tot > 0)) return null;
    const k = Math.max(1, Math.round(d.length * frac));
    return d.sort((a, b) => b - a).slice(0, k).reduce((a, b) => a + b, 0) / tot;
  }
  function peakReport(day, zones, n = 3) {
    const d = ensureDay(day);
    const hours = peakHours(d, n).map(p => ({ h: p.h, avg: p.avg, peak: p.peak, in: d.hourly.in[p.h], out: d.hourly.out[p.h], uniq: d.hourly.uniq[p.h], ...(isLowHour(d, p.h) ? { low: true } : {}) }));
    const zs = (zones || []).map(z => zoneSummary(d, z)).filter(z => z.avg > 0 || z.peak > 0 || z.visits > 0)
      .sort((a, b) => b.avg - a.avg || b.peak - a.peak || b.visits - a.visits);
    const qt = quarterTable(d).filter(r => r.in + r.out > 0).sort((a, b) => (b.in + b.out) - (a.in + a.out) || a.slot - b.slot);
    const zone = zs[0] ? (num(((d.zones || {})[zs[0].id] || {}).lowMs) > 0 ? { ...zs[0], low: true } : zs[0]) : null;
    return { hours, zone, ...(d.peakLow ? { peakLow: true } : {}), quarter: qt[0] || null, hot: hotShare(d.heat), visitors: d.hourly.uniq.reduce((a, b) => a + b, 0),
      in: d.in, out: d.out, peak: d.peak, peakAt: d.peakAt };
  }
  function marketingTables(day, zones) {
    const d = ensureDay(day), hourly = [];
    for (let h = 0; h < 24; h++) {
      const a = hourAvg(d, h), i = d.hourly.in[h], o = d.hourly.out[h];
      if (a != null || i || o || d.hourly.uniq[h]) hourly.push({ h, avg: a, peak: d.hourly.peak[h], uniq: d.hourly.uniq[h], in: i, out: o, net: i - o });
    }
    return { hourly, quarters: quarterTable(d), zones: (zones || []).map(z => zoneSummary(d, z)), peak: peakReport(d, zones) };
  }

  // ---------- count quality ----------
  const QUALITY = Object.freeze({ estimateAt: 15, smallH: 0.1, crowdedM2: 2, collapseShare: 0.5 });
  function countQuality({ count = 0, medH = null, perM2 = null, expected = 0 } = {}) {
    // collapse: the operator said a crowd of >= estimateAt people is expected (event setting) but the detector sees fewer than
    // collapseShare of it. Measured: in a dense crowd the count FALLS towards 0-2 instead of saturating high, so no
    // frame-only rule can tell "dense crowd" from "empty scene" - only the operator's expectation can.
    const exp = Number.isFinite(Number(expected)) ? Number(expected) : 0;
    const collapse = exp >= QUALITY.estimateAt && count < exp * QUALITY.collapseShare;
    return { estimate: collapse || count >= QUALITY.estimateAt || (perM2 != null && perM2 >= QUALITY.crowdedM2),
      small: count >= 2 && medH != null && medH > 0 && medH < QUALITY.smallH, collapse };
  }

  // ---------- dense scene: the count is only a lower bound (Crowd F6/A4) ----------
  // holdMs / confScore / confBoxes (follow-up, Fable review): fixed by reasoning, not tuned on the locked set. A count that
  // collapses (few, unsure boxes or none) is the dense failure itself, so the warning is held 30 s after the last dense
  // frame; it ends earlier only when the last offAfter frames are all clear, hold >= confBoxes boxes (2 per frame) and score
  // >= confScore on average (real detector, crowd-ladder: collapsed dense images 0.54-0.67, reliable ones 0.73-0.84).
  const DENSE = Object.freeze({ cap: 40, nearCap: 30, minN: 6, iom: 0.3, overlapShare: 0.55, lowScore: 0.6, lowShare: 0.35, onOf: 3, onNeed: 2, offAfter: 10,
    holdMs: 30000, confScore: 0.7, confBoxes: 20 });
  function denseFrame(dets, cfg = DENSE) {
    const b = (Array.isArray(dets) ? dets : []).filter(d => d && d.w > 0 && d.h > 0 && (d.label == null || d.label === "person"));
    const n = b.length;
    let over = 0, low = 0, scoreSum = 0;
    for (let i = 0; i < n; i++) {
      const a = b[i];
      if (Number(a.score) < cfg.lowScore) low++;
      scoreSum += Number(a.score) || 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const o = b[j];
        const iw = Math.min(a.x + a.w, o.x + o.w) - Math.max(a.x, o.x), ih = Math.min(a.y + a.h, o.y + o.h) - Math.max(a.y, o.y);
        if (iw > 0 && ih > 0 && iw * ih >= cfg.iom * Math.min(a.w * a.h, o.w * o.h)) { over++; break; }
      }
    }
    const overlap = n ? over / n : 0, lowS = n ? low / n : 0;
    const nearCap = n >= cfg.nearCap, crowded = n >= cfg.minN && overlap >= cfg.overlapShare, unsure = n >= cfg.minN && lowS >= cfg.lowShare;
    return { n, overlap, low: lowS, scoreSum, nearCap, crowded, unsure, dense: nearCap || crowded || unsure };
  }
  // push(dets, now?): now in ms; without it every frame counts as 200 ms (5 Hz)
  function createDenseWatch(cfg = DENSE) {
    const FRAME_MS = 200;
    let hist = [], recent = [], on = false, clock = -FRAME_MS, lastDense = -Infinity, last = { nearCap: false, crowded: false, unsure: false };
    const state = () => ({ on, nearCap: on && last.nearCap, crowded: on && last.crowded, unsure: on && last.unsure });
    return {
      push(dets, now) {
        const t = clock = Number.isFinite(now) ? Number(now) : clock + FRAME_MS;
        const f = denseFrame(dets, cfg);
        hist.push(f.dense); if (hist.length > cfg.onOf) hist.shift();
        recent.push(f); if (recent.length > cfg.offAfter) recent.shift();
        if (f.dense) { lastDense = t; last = { nearCap: f.nearCap, crowded: f.crowded, unsure: f.unsure }; }
        if (!on && hist.filter(Boolean).length >= cfg.onNeed) on = true;
        else if (on) {
          if (t - lastDense >= cfg.holdMs) on = false;
          else if (recent.length >= cfg.offAfter && recent.every(r => !r.dense)) {
            const n = recent.reduce((a, r) => a + r.n, 0), sc = recent.reduce((a, r) => a + r.scoreSum, 0);
            if (n >= cfg.confBoxes && sc / n >= cfg.confScore) on = false; // clearly sparse and confident: the crowd has gone
          }
        }
        return state();
      },
      reset() { hist = []; recent = []; on = false; clock = -FRAME_MS; lastDense = -Infinity; last = { nearCap: false, crowded: false, unsure: false }; },
      state
    };
  }
  // dense time in the day record (optional fields: records written before keep their shape)
  //   lowH: ms per hour while the dense warning was on (24 numbers); lowM: {minute of day: ms}
  function addLow(day, h, m, dtMs) {
    if (!(dtMs > 0) || !(h >= 0 && h < 24) || !(m >= 0 && m < 1440)) return;
    if (!Array.isArray(day.lowH) || day.lowH.length !== 24) day.lowH = z24();
    if (!isObj(day.lowM)) day.lowM = {};
    day.lowH[h | 0] += dtMs;
    const k = String(m | 0); day.lowM[k] = (day.lowM[k] || 0) + dtMs;
  }
  const isLowHour = (day, h) => !!day && Array.isArray(day.lowH) && day.lowH[h] > 0;
  const isLowMinute = (day, m) => !!day && isObj(day.lowM) && day.lowM[String(m)] > 0;

  // ---------- detection health (the count itself failed) ----------
  // The detector can throw (model / backend error) or the camera can give no picture. Without this the page froze on the last
  // number or recorded zeros as if nobody was there. failAt consecutive failed frames (5 Hz -> ~1 s) turn the warning on.
  const HEALTH = Object.freeze({ failAt: 5 });
  function createHealth({ failAt = HEALTH.failAt } = {}) {
    let n = 0, kind = "";
    const need = Math.max(1, Math.floor(Number(failAt)) || HEALTH.failAt);
    return {
      ok() { n = 0; kind = ""; },
      fail(k) { n++; kind = k === "noframe" ? "noframe" : "error"; },
      reset() { n = 0; kind = ""; },
      state() { return n >= need ? { failed: true, kind, n } : { failed: false, kind: "", n: 0 }; }
    };
  }

  // ---------- storage budget ----------
  const DAY_KEEP = 60;
  const r2 = v => Math.round(v * 100) / 100;
  function compactDay(day) {
    const d = ensureDay(day);
    d.minutes = {}; delete d.lowM;
    if (d.lowH) d.lowH = d.lowH.map(Math.round);
    for (const k of Object.keys(d.hourly)) d.hourly[k] = d.hourly[k].map(Math.round);
    d.heat.d = d.heat.d.map(r2);
    for (const g of Object.values(d.heatH)) g.d = g.d.map(Math.round); // whole person-seconds: ~2-3 KB for a 10-hour day
    for (const zs of Object.values(d.zones)) if (isObj(zs)) for (const k of ["dwellSum", "occSum", "occMs"]) zs[k] = Math.round(num(zs[k]));
    return d;
  }
  function planPrune(keys, prefix, today, keep = DAY_KEEP) {
    const re = /^\d{4}-\d{2}-\d{2}$/;
    const days = [...new Set(keys || [])].filter(k => typeof k === "string" && k.startsWith(prefix) && re.test(k.slice(prefix.length)))
      .sort().reverse(); // newest first (ISO dates sort lexically)
    const past = days.filter(k => k.slice(prefix.length) !== today);
    const room = Math.max(0, (keep | 0) - (days.length > past.length ? 1 : 0));
    return { compact: past.slice(0, room), drop: past.slice(room) };
  }

  const api = { CROSS, lineSide, segmentsIntersect, crossStep, foot, createLineCounter, newGrid, gridAdd, gridMax, gridNorm, heatColor,
    newDay, ensureDay, addMinute, hourAvg, peakHours, series, zoneStat, avgDwellSec, density, rate, funnelRates, densityLevel, aggDay,
    DAY_KEEP, compactDay, planPrune, HEAT_H, heatHour, heatHours, addCross, quarterTable, zoneSummary, hotShare, peakReport, marketingTables,
    QUALITY, countQuality, DENSE, denseFrame, createDenseWatch, addLow, isLowHour, isLowMinute, HEALTH, createHealth };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") root.LQCrowd = api;
})(typeof window !== "undefined" ? window : globalThis);
