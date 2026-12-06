#!/usr/bin/env node
// tools/gate-reader-b.mjs — Gate path B (owner inbox entry 82, 2026-12-06): measure a browser plate reader built from
// licence-checked models against today's pipeline (classical finder + LPD-YuNet x5 + PP-OCRv5 Thai) on the same photos.
// Tests: tests/unit/gate-reader-b.test.js (locked with this file in evals-locks/gate-reader-b.sha256 before any run).
//
// Rules fixed here, before anything was measured:
//   - Licence first. Every candidate carries its code licence, weight licence and training-data statement as read at the
//     primary source on 2026-12-06 (LICENSES/TIERS.md rows C34 to C37). GPL / AGPL lineage and tier 3 are never run.
//     A model file may enter the repo only when it is tier 1 AND at most 10 MB (tierAllowsRepo). Tier-2 models are
//     measured from ~/LENSIQ-field/evals/gate-reader-b/models/ (outside the repo) and never committed.
//   - Machine guard (owner constraint 2026-12-06): no download, browser or ONNX run while free disk < 5 GB, the 1-minute
//     load >= 10 or another heavy job holds a load-guard slot (one heavy job at a time); downloads <= 100 MB in total.
//   - Decision rule gate-reader-b-v1 (decide): accuracy first, speed second; a tie keeps today's pipeline; a winner that
//     is not tier 1 is reported as "better, not shippable" (customer builds are tier 1 only, owner order 2026-11-18).
//   - Source label of every number: "public dataset (Wikimedia Commons), labels v3 confirmed by the owner 2026-11-12"
//     for accuracy; time numbers are "synthetic, emulated mid-range phone" (same CPU 4x profile as tools/gate-s2.mjs).
//
//   node tools/gate-reader-b.mjs plan                       verdicts, download plan, preflight, stop point (no network)
//   node tools/gate-reader-b.mjs fetch [--ids a,b]          download the measurable candidates (budget + preflight first)
//                                                           into ~/LENSIQ-field/evals/gate-reader-b/models/, print sha256;
//                                                           lock them (tools/eval-guard.mjs lock gate-reader-b ...) before run
//   node tools/gate-reader-b.mjs run [--split heldout|dev|all] [--ocr ID[,ID]] [--det-model FILE.onnx --det-id ID] [--s2]
//        accuracy: shipped vs candidate on the locked public plate set; OCR: tap read on the labelled box (PP-OCRv5 vs
//        fast-plate-ocr), Thai score; time: per-run ms under CPU 4x; --s2 also runs the locked tools/gate-s2.mjs unchanged
//        (today's pipeline only: the locked harness cannot select a candidate). Results: ~/LENSIQ-field/evals/gate-reader-b/results/.
// Exit codes: 0 ok · 2 usage / error · 75 machine guard (disk, load, heavy job).
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, loadavg } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertFreeSpace, freeBytes as diskFree } from "./disk-guard.mjs";
import { assertLocked } from "./eval-guard.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MIB = 1024 ** 2, GIB = 1024 ** 3;

export const RULE = Object.freeze({
  version: "gate-reader-b-v1",
  minFreeGB: 5,
  loadLimit: 10,
  maxOtherHeavyJobs: 0,
  downloadCapBytes: 100 * MIB,
  repoModelMaxBytes: 10 * MIB
});
export const SOURCE_ACC = "public dataset (Wikimedia Commons), labels v3 confirmed by the owner 2026-11-12";
export const SOURCE_TIME = "synthetic, emulated mid-range phone (headless Chrome, CPU 4x)";
export const PHASE = "gate-reader-b";
export const EXIT_GUARD = 75;

const FPO_REL = "https://github.com/ankandrew/cnn-ocr-lp/releases/download/arg-plates/";
const FPO_DATA = "not documented: release notes say '220k global plates', '65+ countries', v2 'about 3x the data of v1' and an "
  + "'Unknown' region class 'mostly trained on synthetic data'; no dataset, source or data licence is named; the hosting release credits a "
  + "contributed 'arg_plate_dataset_biodatasciencearg.zip' with no licence. Thailand is a plate region, but the alphabet is Latin only "
  + "('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_'), so Thai consonants cannot be output";
const FPO_SOURCES = ["https://github.com/ankandrew/fast-plate-ocr", "https://github.com/ankandrew/fast-plate-ocr/releases",
  "https://ankandrew.github.io/fast-plate-ocr/latest/inference/model_zoo/", "https://github.com/ankandrew/cnn-ocr-lp/releases/tag/arg-plates"];

/**
 * Candidate models, read at their primary sources on 2026-12-06 (LICENSES/TIERS.md section B5). bytes = the published asset size
 * (GitHub release API). measure = may be downloaded and run outside the repo for a measurement (never tier 3, never GPL / AGPL lineage).
 */
export const CANDIDATES = Object.freeze([
  { id: "fpo-cct-xs-v2", kind: "ocr", tiersRow: "C34", tier: "2-U", measure: true, download: true,
    url: FPO_REL + "cct_xs_v2_global.onnx", config: FPO_REL + "cct_xs_v2_global_plate_config.yaml", bytes: 3344292,
    codeLicence: "MIT", weightsLicence: "no separate weight licence stated (repository MIT)", data: FPO_DATA, sources: FPO_SOURCES },
  { id: "fpo-cct-s-v2", kind: "ocr", tiersRow: "C34", tier: "2-U", measure: true, download: true,
    url: FPO_REL + "cct_s_v2_global.onnx", config: FPO_REL + "cct_s_v2_global_plate_config.yaml", bytes: 5262230,
    codeLicence: "MIT", weightsLicence: "no separate weight licence stated (repository MIT)", data: FPO_DATA, sources: FPO_SOURCES },
  { id: "oim-yolov9-t-384-plate", kind: "det", tiersRow: "C35", tier: "3", measure: false, download: false,
    url: "https://github.com/ankandrew/open-image-models/releases/download/assets/yolo-v9-t-384-license-plates-end2end.onnx", bytes: 7771218,
    codeLicence: "MIT (open-image-models wrapper)", weightsLicence: "no separate weight licence stated", lineage: "YOLOv9 reference code GPL-3.0 (WongKinYiu/yolov9)",
    data: "not documented (README gives P / R / mAP only; no dataset named)",
    sources: ["https://github.com/ankandrew/open-image-models", "https://github.com/WongKinYiu/yolov9"] },
  { id: "rfdetr-nano-384-coco", kind: "det", tiersRow: "C36", tier: "2-NC", measure: false, download: false,
    url: "https://github.com/ankandrew/open-image-models/releases/download/assets/rf-detr-nano-384-coco.onnx", bytes: 119942013,
    codeLicence: "Apache-2.0", weightsLicence: "Apache-2.0 (Nano to Large; Atto / Femto / Pico / XL / 2XL are PML 1.0)",
    data: "COCO (per-image Flickr licences incl. non-commercial) on a DINOv2 / PE-Core backbone; a COCO object detector, not a plate detector",
    sources: ["https://github.com/roboflow/rf-detr", "https://github.com/ankandrew/open-image-models"] },
  { id: "own-yolox-nano-plate", kind: "det", tiersRow: "C37", tier: "1", measure: true, download: false, url: null, bytes: 3659407,
    codeLicence: "Apache-2.0 (YOLOX code)", weightsLicence: "ours", status: "not trained (needs the owner's factory photos)",
    data: "own photos only, trained from scratch (no COCO / ImageNet start); tier 1 only on that condition",
    sources: ["https://github.com/Megvii-BaseDetection/YOLOX"] }
]);
const byId = id => CANDIDATES.find(c => c.id === id) || null;

/** may this model file be committed? tier 1 and at most RULE.repoModelMaxBytes @param {{id?: string, tier: string, bytes: number}} c */
export function tierAllowsRepo(c) {
  const reasons = [];
  if (!c || c.tier !== "1") reasons.push(`${c && c.id}: tier ${c && c.tier} (only tier 1 may enter the repo)`);
  if (!c || !(Number(c.bytes) <= RULE.repoModelMaxBytes)) reasons.push(`${c && c.id}: ${c && c.bytes} bytes (limit ${RULE.repoModelMaxBytes})`);
  return { ok: reasons.length === 0, reasons };
}

/** total download for these candidate ids (+ o.extra), refused over the cap or for a candidate that must not be measured */
export function downloadPlan(ids, o = {}) {
  const reasons = [], items = [];
  for (const id of ids || []) {
    const c = byId(id);
    if (!c) { reasons.push(`${id}: unknown candidate`); continue; }
    if (!c.measure) { reasons.push(`${id}: not measurable (tier ${c.tier}${c.lineage ? ", " + c.lineage : ""})`); continue; }
    if (c.download) items.push({ id, bytes: c.bytes });
  }
  for (const e of o.extra || []) items.push(e);
  const bytes = items.reduce((a, b) => a + b.bytes, 0);
  if (bytes >= RULE.downloadCapBytes) reasons.push(`downloads ${bytes} bytes (cap ${RULE.downloadCapBytes})`);
  return { ok: reasons.length === 0, bytes, items, reasons };
}

/** machine guard: disk, load, other heavy jobs. Unknown readings never pass. */
export function preflight({ freeBytes, load, otherHeavy }) {
  const reasons = [];
  if (!(typeof freeBytes === "number" && Number.isFinite(freeBytes))) reasons.push("free disk space unknown");
  else if (freeBytes < RULE.minFreeGB * GIB) reasons.push(`disk: ${(freeBytes / GIB).toFixed(2)} GB free (need >= ${RULE.minFreeGB} GB)`);
  if (!(typeof load === "number" && Number.isFinite(load))) reasons.push("load average unknown");
  else if (load >= RULE.loadLimit) reasons.push(`load: 1-minute load ${load.toFixed(2)} (need < ${RULE.loadLimit})`);
  if (!(Number.isInteger(otherHeavy) && otherHeavy >= 0)) reasons.push("heavy job count unknown");
  else if (otherHeavy > RULE.maxOtherHeavyJobs) reasons.push(`${otherHeavy} other heavy job(s) running (one heavy job at a time)`);
  return { ok: reasons.length === 0, reasons };
}

/** the subset of YAML the fast-plate-ocr plate config uses: scalars and one inline list (may span lines) */
export function parseFpoConfig(text) {
  const out = {}, lines = String(text || "").replace(/\r/g, "").split("\n");
  const scalar = v => {
    v = v.trim();
    if (/^'.*'$/.test(v) || /^".*"$/.test(v)) return v.slice(1, -1);
    if (v === "true" || v === "false") return v === "true";
    if (/^-?\d+$/.test(v)) return Number(v);
    return v;
  };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^\s*(#|$)/.test(l)) continue;
    const m = /^([A-Za-z_][\w]*)\s*:\s*(.*)$/.exec(l);
    if (!m) continue;
    let v = m[2];
    if (v.trim().startsWith("[")) {
      while (!v.includes("]") && i + 1 < lines.length) v += " " + lines[++i];
      out[m[1]] = v.slice(v.indexOf("[") + 1, v.lastIndexOf("]")).split(",").map(s => scalar(s)).filter(s => s !== "");
    } else out[m[1]] = scalar(v.replace(/\s+#.*$/, ""));
  }
  for (const k of ["max_plate_slots", "alphabet", "pad_char", "img_height", "img_width"])
    if (out[k] == null || out[k] === "") throw new Error(`fast-plate-ocr config: ${k} missing`);
  if (!String(out.alphabet).includes(out.pad_char)) throw new Error("fast-plate-ocr config: pad_char not in the alphabet");
  return out;
}

/** RGBA pixels (W x H) -> NHWC tensor data {data, dims} @param {{channels?: 1|3, dtype?: "uint8"|"float32"}} [o] */
export function packNHWC(rgba, W, H, o = {}) {
  const C = o.channels === 1 ? 1 : 3, P = W * H;
  if (!rgba || rgba.length !== 4 * P) throw new Error(`packNHWC: pixel buffer size ${rgba && rgba.length} != 4 x ${W} x ${H}`);
  const data = o.dtype === "float32" ? new Float32Array(P * C) : new Uint8Array(P * C);
  for (let i = 0; i < P; i++) {
    const r = rgba[4 * i], g = rgba[4 * i + 1], b = rgba[4 * i + 2];
    if (C === 1) data[i] = (r * 77 + g * 150 + b * 29) >> 8;
    else { data[3 * i] = r; data[3 * i + 1] = g; data[3 * i + 2] = b; }
  }
  return { data, dims: [1, H, W, C] };
}

/** plate head output (probabilities, [1, slots, A] or [1, slots * A]) -> {text, conf, chars} */
export function fpoDecode(probs, dims, cfg) {
  const A = cfg.alphabet.length, S = cfg.max_plate_slots, n = dims.slice(1).reduce((a, b) => a * b, 1);
  if (dims[0] !== 1 || n !== S * A || !(dims.length === 2 || (dims.length === 3 && dims[1] === S && dims[2] === A)))
    throw new Error(`fpoDecode: output shape [${dims}] does not match ${S} slots x ${A} characters`);
  const chars = [];
  for (let s = 0; s < S; s++) {
    let k = 0, p = -Infinity;
    for (let a = 0; a < A; a++) { const v = probs[s * A + a]; if (v > p) { p = v; k = a; } }
    const c = cfg.alphabet[k];
    if (c !== cfg.pad_char) chars.push({ c, p });
  }
  const text = chars.map(x => x.c).join("");
  return { text, conf: chars.length ? chars.reduce((a, x) => a + x.p, 0) / chars.length : 0, chars };
}

const THAI = /[ก-ฮ]/g;
const norm = s => String(s || "").replace(/[\s\-.]/g, "").toUpperCase();
/** can a recogniser with this alphabet output the label exactly? */
export function reachable(label, alphabet) { const a = new Set(alphabet); return [...norm(label)].every(c => a.has(c)); }
/** all digits of a plate label, in order */
export function labelDigits(label) { return String(label || "").replace(/[^0-9]/g, ""); }
/** Thai-plate score of one read: exact (impossible when a Thai consonant is in the label and not in the alphabet), digits apart */
export function thaiScore(pred, label, alphabet) {
  const d = labelDigits(label);
  return { reachable: reachable(label, alphabet), exact: norm(pred) === norm(label) && norm(label) !== "",
    digitsExact: d !== "" && labelDigits(pred) === d, thaiChars: (String(label).match(THAI) || []).length };
}
/** how many labels this alphabet could ever read exactly */
export function exactCeiling(labels, alphabet) {
  return { n: labels.length, reachable: labels.filter(l => reachable(l, alphabet)).length, withThai: labels.filter(l => /[\u0e01-\u0e2e]/.test(l)).length };
}

/**
 * Rule gate-reader-b-v1. base / cand: {exact, det, taps, falseNone, falsePlate, wrong, msMedian}.
 * 1. any extra false or wrong auto-read -> base; 2. exact reads; 3. plate is the top box; 4. taps needed (lower);
 * 5. accuracy equal: strictly lower median ms -> cand; a tie or a missing time keeps base. Winner cand not tier 1 -> not shippable.
 */
export function decide(base, cand, o = {}) {
  const steps = [];
  let winner = null;
  for (const k of ["falseNone", "falsePlate", "wrong"]) if (cand[k] > base[k]) { winner = "base"; steps.push(`${k}: ${base[k]} -> ${cand[k]} (more false / wrong reads)`); break; }
  const cmp = [["exact", 1], ["det", 1], ["taps", -1]];
  if (!winner) for (const [k, dir] of cmp) {
    if (cand[k] === base[k]) { steps.push(`${k}: equal (${base[k]})`); continue; }
    winner = (cand[k] - base[k]) * dir > 0 ? "cand" : "base"; steps.push(`${k}: ${base[k]} -> ${cand[k]}`); break;
  }
  if (!winner) {
    const fast = Number.isFinite(cand.msMedian) && Number.isFinite(base.msMedian) && cand.msMedian < base.msMedian;
    winner = fast ? "cand" : "base"; steps.push(`accuracy equal; median ms ${base.msMedian} -> ${cand.msMedian}`);
  }
  const shippable = winner === "base" || o.candTier === "1";
  const note = winner === "cand" && !shippable ? `candidate is better on this set but tier ${o.candTier}: not shippable in a customer build (tier 1 only)` : "";
  return { rule: RULE.version, winner, shippable, steps, note };
}

/* ---------------------------------------------------------------- measurement (browser) ---------------------------------------------------------------- */

export const fieldDir = () => join(homedir(), "LENSIQ-field", "evals", PHASE);
export const PHOTOS = () => join(homedir(), "LENSIQ-field", "plates-public", "photos");
const sha256 = buf => createHash("sha256").update(buf).digest("hex");
const median = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** default machine readings */
async function readings() {
  const { otherHeavyJobs } = await import(pathToFileURL(join(repo, "tools", "load-guard.mjs")).href);
  return { freeBytes: () => diskFree(homedir()), load: () => loadavg()[0], otherHeavy: () => otherHeavyJobs() };
}

/** the page part: shipped vs candidate detector (YuNet not loaded, candidate as proposal source), and OCR tap reads */
async function browserMeasure(a) {
  const { serve } = await import(pathToFileURL(join(repo, "tools/static-server.mjs")).href);
  const { launch } = await import(pathToFileURL(join(repo, "tests/e2e/cdp.mjs")).href);
  const E = await import(pathToFileURL(join(repo, "tools", "plate-field-eval.mjs")).href);
  const srv = await serve(repo, { mounts: { "/__gb": a.modelsDir } });
  let browser = null;
  const openPage = async () => {
    const page = await browser.newPage(null, { initScripts: ["window.confirm=()=>true;"] });
    await page.send("Emulation.setCPUThrottlingRate", { rate: 4 }); // the S2 CPU profile (tools/perf-measure.mjs PROFILE)
    await page.goto(`${srv.base}/parking.html?cpu`);
    await page.waitFor("!!(window.GateKit && window.GateKit.autoReadFrame && window.LQPlate && window.ort)", 30000);
    return page;
  };
  try {
    assertFreeSpace({ label: "tools/gate-reader-b.mjs" }); // exit 75 under 5 GB free, checked again right before the browser starts
    browser = await launch();
    const out = { det: null, ocr: [] };
    const evalWith = mode => async (items, o) => {
      const page = await openPage();
      await page.evaluate(async (mode, url) => {
        const LP = window.LQPlate, ort = window.ort;
        await LP.loadOcr();
        if (mode === "shipped") { await LP.loadPlateDet(); return; }
        const S = 416, session = await ort.InferenceSession.create(url, { executionProviders: ["wasm"] });
        LP.registerDetector(async canvas => {
          const k = Math.min(S / canvas.width, S / canvas.height), c = document.createElement("canvas"); c.width = S; c.height = S;
          const x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "rgb(114,114,114)"; x.fillRect(0, 0, S, S);
          x.drawImage(canvas, 0, 0, canvas.width * k, canvas.height * k);
          const d = x.getImageData(0, 0, S, S).data, P = S * S, buf = new Float32Array(3 * P);
          for (let i = 0; i < P; i++) { buf[i] = d[4 * i + 2]; buf[P + i] = d[4 * i + 1]; buf[2 * P + i] = d[4 * i]; }
          const r = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", buf, [1, 3, S, S]) });
          const t = r[session.outputNames[0]];
          return window.LQDetect.decodeYolox(t.data, t.dims[1], t.dims[2], S, { classes: [0], minScore: 0.3, scale: k })
            .map(b => ({ x: b.x / canvas.width, y: b.y / canvas.height, w: b.w / canvas.width, h: b.h / canvas.height, score: b.score, src: "model" }));
        }, { proposals: true });
      }, mode, a.detModel ? `${srv.base}/__gb/${encodeURIComponent(basename(a.detModel))}` : null);
      const results = [];
      for (const ph of items) {
        const mime = ph.mime || "image/jpeg", url = `data:${mime};base64,` + readFileSync(join(o.dir, ph.file)).toString("base64");
        let r;
        try {
          r = await page.evaluate(async (url, ph, maxSide) => {
            const el = new Image(); el.src = url; await el.decode();
            const W0 = el.naturalWidth, H0 = el.naturalHeight, k = Math.min(1, maxSide / Math.max(W0, H0));
            const c = document.createElement("canvas"); c.width = Math.round(W0 * k); c.height = Math.round(H0 * k);
            c.getContext("2d").drawImage(el, 0, 0, c.width, c.height);
            const t0 = performance.now(), auto = await window.GateKit.autoReadFrame(c, { moto: ph.cat === "moto" }), ms = Math.round(performance.now() - t0);
            const taps = [];
            for (const p of ph.plates) {
              if (!p.box) { taps.push(null); continue; }
              const t = await window.LQPlate.readPlate(c, { x: p.box[0] / W0, y: p.box[1] / H0, w: (p.box[2] - p.box[0]) / W0, h: (p.box[3] - p.box[1]) / H0 }, { moto: p.moto });
              taps.push({ key: t && t.key ? t.key : "" });
            }
            return { size: [W0, H0], auto, taps, ms };
          }, url, ph, o.maxSide);
        } catch (e) { r = { error: String(e && e.message || e).slice(0, 200) }; }
        results.push({ file: ph.file, ...r });
      }
      await page.close();
      return { results, synthetic: null };
    };
    const args = E.parseArgs(["--dir", a.photos, "--labels", a.labels, "--split", a.split, "--source", SOURCE_ACC, "--synthetic", "0"]);
    const base = await E.run(args, { evaluate: evalWith("shipped") });
    if (a.detModel) out.det = { base, cand: await E.run(args, { evaluate: evalWith("cand") }) };
    else out.det = { base, cand: null };
    // OCR: the same labelled boxes, PP-OCRv5 (shipped readPlate) vs each fast-plate-ocr model (raw plate-head output decoded in node)
    if (a.ocr.length) {
      const { photos } = E.parseLabels(readFileSync(a.labels, "utf8"));
      const plates = [];
      for (const [file, ph] of photos) {
        if (a.split !== "all" && ph.split !== a.split) continue;
        for (const p of ph.plates || []) if (p.box) plates.push({ file, box: p.box, label: p.key || "", sure: !!(p.sure && p.standard), moto: !!p.moto });
      }
      const page = await openPage();
      for (const id of a.ocr) {
        const cfg = parseFpoConfig(readFileSync(join(a.modelsDir, basename(byId(id).config)), "utf8"));
        const url = `${srv.base}/__gb/${encodeURIComponent(basename(byId(id).url))}`;
        const reads = [];
        for (const pl of plates) {
          const img = `data:image/jpeg;base64,` + readFileSync(join(a.photos, pl.file)).toString("base64");
          const r = await page.evaluate(async (img, box, url, W, H, gray, moto) => {
            const ort = window.ort;
            window.__gbS = window.__gbS || {};
            const S = window.__gbS[url] = window.__gbS[url] || await ort.InferenceSession.create(url, { executionProviders: ["wasm"] });
            const el = new Image(); el.src = img; await el.decode();
            const c = document.createElement("canvas"); c.width = W; c.height = H;
            const bw = box[2] - box[0], bh = box[3] - box[1], px = 0.04 * bw, py = 0.04 * bh;
            c.getContext("2d").drawImage(el, box[0] - px, box[1] - py, bw + 2 * px, bh + 2 * py, 0, 0, W, H);
            const d = c.getContext("2d").getImageData(0, 0, W, H).data, C = gray ? 1 : 3, u8 = new Uint8Array(W * H * C);
            for (let i = 0; i < W * H; i++) {
              if (C === 1) u8[i] = (d[4 * i] * 77 + d[4 * i + 1] * 150 + d[4 * i + 2] * 29) >> 8;
              else { u8[3 * i] = d[4 * i]; u8[3 * i + 1] = d[4 * i + 1]; u8[3 * i + 2] = d[4 * i + 2]; }
            }
            const feed = dt => ({ [S.inputNames[0]]: new ort.Tensor(dt, dt === "uint8" ? u8 : Float32Array.from(u8), [1, H, W, C]) });
            const t0 = performance.now(); let out;
            try { out = await S.run(feed("uint8")); } catch { out = await S.run(feed("float32")); }
            const ms = performance.now() - t0;
            const heads = S.outputNames.map(n => ({ n, dims: out[n].dims, data: Array.from(out[n].data) }));
            const t1 = performance.now();
            const f = document.createElement("canvas"); f.width = el.naturalWidth; f.height = el.naturalHeight; f.getContext("2d").drawImage(el, 0, 0);
            const shipped = await window.LQPlate.readPlate(f, { x: box[0] / f.width, y: box[1] / f.height, w: bw / f.width, h: bh / f.height }, { moto });
            return { heads, ms, shippedKey: shipped && shipped.key ? shipped.key : "", shippedMs: performance.now() - t1 };
          }, img, pl.box, url, cfg.img_width, cfg.img_height, cfg.image_color_mode === "grayscale", pl.moto);
          const head = r.heads.find(h => h.dims.slice(1).reduce((x, y) => x * y, 1) === cfg.max_plate_slots * cfg.alphabet.length);
          const dec = head ? fpoDecode(head.data, head.dims, cfg) : { text: "", conf: 0 };
          reads.push({ file: pl.file, sure: pl.sure, label: pl.label, fpo: dec.text, fpoConf: dec.conf, fpoMs: Math.round(r.ms), shipped: r.shippedKey, shippedMs: Math.round(r.shippedMs),
            scoreFpo: thaiScore(dec.text, pl.label, cfg.alphabet), scoreShipped: thaiScore(r.shippedKey, pl.label, "") });
        }
        out.ocr.push({ id, alphabet: cfg.alphabet, reads });
      }
      await page.close();
    }
    return out;
  } finally { try { if (browser) await browser.close(); } catch { /* gone */ } await srv.close(); }
}

/** summary numbers of one OCR comparison (sure labels only), for decide() */
export function ocrSummary(reads, key) {
  const s = reads.filter(r => r.sure), sc = key === "fpo" ? "scoreFpo" : "scoreShipped", txt = key === "fpo" ? "fpo" : "shipped";
  const exact = s.filter(r => r[sc].exact).length;
  return { n: s.length, exact, digitsExact: s.filter(r => r[sc].digitsExact).length, reachable: s.filter(r => r.scoreFpo.reachable).length,
    det: 0, taps: s.length - exact, falseNone: 0, falsePlate: 0, wrong: s.filter(r => r[txt] && !r[sc].exact).length,
    msMedian: median(s.map(r => (key === "fpo" ? r.fpoMs : r.shippedMs))) };
}

/* ---------------------------------------------------------------- CLI ---------------------------------------------------------------- */

function planText(pf) {
  const rows = CANDIDATES.map(c => `- ${c.id} (${c.kind}, ${c.tiersRow}): tier ${c.tier}; code ${c.codeLicence}; weights ${c.weightsLicence}; `
    + `${c.measure ? "measurable outside the repo" : "NOT run"}${c.status ? "; " + c.status : ""}; ${tierAllowsRepo(c).ok ? "may enter the repo" : "never committed"}`);
  const dl = downloadPlan(CANDIDATES.filter(c => c.measure).map(c => c.id));
  return [`Gate path B, rule ${RULE.version}`, ...rows,
    `Download plan: ${(dl.bytes / MIB).toFixed(1)} MB (cap ${RULE.downloadCapBytes / MIB} MB)${dl.ok ? "" : " REFUSED: " + dl.reasons.join("; ")}`,
    "No tier-1 pretrained plate detector was found: the YuNet step can only be replaced by own-yolox-nano-plate (not trained).",
    pf.ok ? "Machine guard: ok (fetch / run may start)" : `Machine guard: blocked: ${pf.reasons.join("; ")}`,
    pf.ok ? "Next: fetch, lock the model files (tools/eval-guard.mjs lock gate-reader-b ...), then run."
      : "Stop point: blocked before fetch (no model downloaded, no browser or ONNX run)."].join("\n");
}

export async function main(argv, deps = {}) {
  const log = deps.log || (m => console.log(m));
  const R = { ...(deps.freeBytes && deps.load && deps.otherHeavy ? {} : await readings()), ...deps };
  const pf = preflight({ freeBytes: R.freeBytes(), load: R.load(), otherHeavy: R.otherHeavy() });
  const cmd = argv[0], get = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  if (cmd === "plan") { log(planText(pf)); return 0; }
  if (cmd !== "fetch" && cmd !== "run") { log("usage: node tools/gate-reader-b.mjs plan | fetch [--ids a,b] | run [--split S] [--ocr ID,..] [--det-model F --det-id ID] [--s2]"); return 2; }
  if (!pf.ok) { log(`gate-reader-b: machine guard: ${pf.reasons.join("; ")}. Nothing was run. Exit ${EXIT_GUARD}.`); return EXIT_GUARD; }
  const modelsDir = join(fieldDir(), "models");
  if (cmd === "fetch") {
    const ids = (get("--ids", CANDIDATES.filter(c => c.measure && c.download).map(c => c.id).join(","))).split(",").filter(Boolean);
    const dl = downloadPlan(ids);
    if (!dl.ok) { log("gate-reader-b: download refused: " + dl.reasons.join("; ")); return 2; }
    mkdirSync(modelsDir, { recursive: true });
    for (const id of ids) {
      const c = byId(id);
      for (const u of [c.url, c.config].filter(Boolean)) {
        const res = await fetch(u, { redirect: "follow" });
        if (!res.ok) { log(`gate-reader-b: ${u}: HTTP ${res.status}`); return 2; }
        const buf = Buffer.from(await res.arrayBuffer());
        if (u === c.url && buf.length !== c.bytes) { log(`gate-reader-b: ${id}: ${buf.length} bytes, expected ${c.bytes}`); return 2; }
        writeFileSync(join(modelsDir, basename(u)), buf);
        log(`${sha256(buf)}  models/${basename(u)}`);
      }
    }
    log(`Lock before measuring: node tools/eval-guard.mjs lock ${PHASE} models/<file> ... (field only: <file>=-)`);
    return 0;
  }
  // run
  const split = get("--split", "heldout"), ocr = (get("--ocr", "") || "").split(",").filter(Boolean), detModel = get("--det-model", null), detId = get("--det-id", null);
  if (!["dev", "heldout", "all"].includes(split)) { log("--split must be dev, heldout or all"); return 2; }
  for (const id of ocr) { const c = byId(id); if (!c || c.kind !== "ocr" || !c.measure) { log(`--ocr ${id}: not a measurable OCR candidate`); return 2; } }
  if (detModel && (!detId || !byId(detId) || byId(detId).kind !== "det" || !byId(detId).measure)) { log("--det-model needs --det-id of a measurable detector candidate"); return 2; }
  const labels = join(fieldDir(), "plates-photo-labels.v3.csv");
  const measure = deps.measure || (async a => {
    const files = [labels, ...ocr.flatMap(id => [join(modelsDir, basename(byId(id).url)), join(modelsDir, basename(byId(id).config))]), ...(detModel ? [resolve(detModel)] : [])];
    assertLocked(PHASE, files);
    const { holdSlot } = await import(pathToFileURL(join(repo, "tools", "load-guard.mjs")).href);
    await holdSlot({ label: "tools/gate-reader-b.mjs" });
    return browserMeasure(a);
  });
  try {
    const m = await measure({ split, ocr, detModel, detId, labels, photos: PHOTOS(), modelsDir });
    const { fromRun } = await import(pathToFileURL(join(repo, "tools", "plate-det-compare.mjs")).href);
    const report = { rule: RULE.version, source: SOURCE_ACC, timeSource: SOURCE_TIME, split, at: new Date().toISOString(), det: null, ocr: [] };
    if (m.det && m.det.base) {
      const b = fromRun(m.det.base);
      report.det = { base: b };
      if (m.det.cand) { const c = fromRun(m.det.cand); report.det.cand = c; report.det.decision = decide(b, c, { candTier: byId(detId).tier }); }
      log(`Shipped pipeline (${split}): top box ${b.det}/${b.platePhotos}, exact ${b.exact}, false ${b.falseNone}+${b.falsePlate}, wrong ${b.wrong}, taps ${b.taps}, median ${b.msMedian} ms`);
      if (report.det.cand) log(`Detector ${detId}: top box ${report.det.cand.det}, exact ${report.det.cand.exact}, median ${report.det.cand.msMedian} ms -> ${report.det.decision.winner}`);
    }
    for (const o of m.ocr || []) {
      const sb = ocrSummary(o.reads, "shipped"), sc = ocrSummary(o.reads, "fpo"), d = decide(sb, sc, { candTier: byId(o.id).tier });
      report.ocr.push({ id: o.id, shipped: sb, cand: sc, decision: d, reads: o.reads });
      log(`OCR ${o.id} (${split}, sure labels ${sc.n}): exact ${sb.exact} -> ${sc.exact} (Latin alphabet can reach ${sc.reachable}), digits exact ${sb.digitsExact} -> ${sc.digitsExact}, `
        + `median ms ${sb.msMedian} -> ${sc.msMedian}; keep ${d.winner === "base" ? "today's OCR" : o.id}${d.note ? " (" + d.note + ")" : ""}`);
    }
    if (argv.includes("--s2") && !deps.measure) {
      const r = spawnSync(process.execPath, [join(repo, "tools", "gate-s2.mjs")], { stdio: "inherit" });
      report.s2Exit = r.status;
    }
    if (!deps.measure) {
      const dir = join(fieldDir(), "results"); mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, `b-${report.at.replace(/[:.]/g, "-")}.json`), JSON.stringify(report, null, 1));
    }
    return 0;
  } catch (e) { log("gate-reader-b: " + (e && e.message || e)); return 2; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main(process.argv.slice(2));
