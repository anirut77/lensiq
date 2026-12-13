#!/usr/bin/env node
// tools/plate-synth.mjs — LOCAL synthetic Thai licence-plate generator (owner inbox entry 121 item 1, 2026-12-13).
//
//   SYNTHETIC PLATES ARE FOR TRAINING / ROBUSTNESS ONLY. Accuracy is measured ONLY on the owner's real photos
//   (intake/plates, tools/plate-field-eval.mjs); a number measured on these images is never reported as product accuracy.
//
// Everything runs on this machine: no network, no downloads; the only font is Prompt (SIL OFL 1.1) already in the repo
// (vendor/fonts/prompt). The output goes OUTSIDE the repo (default ~/Desktop/LENSIQ-review/plates/synth) and is never
// committed. It never reads ~/LENSIQ-field/intake and never writes into the owner's real photo / training folders.
//
//   node tools/plate-synth.mjs [--count N] [--seed N] [--out DIR] [--scenes DIR] [--styles a,b] [--frame WxH]
//                              [--no-aug] [--python PATH]
//     --count   images (default 200)          --seed  deterministic seed (default 20261213)
//     --out     output folder (default ~/Desktop/LENSIQ-review/plates/synth)
//     --scenes  folder with blank-plate scenes L01.png ... L04.png (default ~/Desktop/LENSIQ-review/ux/images-in);
//               optional: missing scenes -> plain drawn backgrounds. An optional L0x.json {"quad": [[x,y] x4]} (TL, TR,
//               BR, BL in scene pixels) places the plate exactly on the blank plate; without it the plate is placed
//               like on a plain background.
//     --styles  subset of STYLES (default all)   --frame  plain-background frame size (default 800x450)
//     --no-aug  no augmentation                  --python Python with Pillow (default LQ_PYTHON, repo .venv, python3)
//
// Folder safety: paths are judged by their real path (symlinks resolved); --out must be absent, empty, or an earlier
// synthetic output (SYNTHETIC-README.txt), because a re-run clears photos/ blurred/ gt/ dataset/ there.
// Output (a plate-train-prep compatible folder, tools/plate-train-prep.mjs):
//   photos/<file>.png  blurred/ (same images: synthetic scenes hold no people)  gt/<file>.json (ground truth per image)
//   labels/plates-photo-labels.csv (labelling-sheet format of tools/plate-field-eval.mjs, split column "synthetic")
//   labels/privacy.json  specs.json  SYNTHETIC-README.txt
//   dataset/  COCO layout written by plate-train-prep's exportDataset with the split rule "synthetic-v1": train / val only,
//             NEVER test. Do NOT run `plate-train-prep split` on this folder: plate-split-v1 is the owner's locked
//             held-out rule for real photos.
// Rendering: tools/plate_synth_render.py (Pillow). Tests: tests/unit/plate-synth.test.js, tests/python/test_plate_synth_render.py.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { closeSync, copyFileSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseLabels } from "./plate-field-eval.mjs";
import { exportDataset, imageSize, parsePrivacy, regionsHash } from "./plate-train-prep.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LQ = createRequire(import.meta.url)(join(REPO, "lensiq-plate.js"));

export const SPEC_VERSION = "plate-synth-v1";
export const SYNTHETIC_NOTE = "SYNTHETIC plate image, for training / robustness only. Accuracy is measured ONLY on the owner's real photos " +
  "(intake/plates); a number measured on synthetic images is never reported as product accuracy. " +
  "ภาพป้ายทะเบียนจำลอง ใช้ฝึกและทดสอบความทนทานเท่านั้น ความแม่นยำวัดจากภาพจริงของเจ้าของเท่านั้น ห้ามรายงานผลจากภาพจำลองเป็นความแม่นยำของผลิตภัณฑ์";
export const DEFAULT_OUT = join(homedir(), "Desktop", "LENSIQ-review", "plates", "synth");
export const DEFAULT_SCENES = join(homedir(), "Desktop", "LENSIQ-review", "ux", "images-in");
export const SCENE_CODES = Object.freeze(["L01", "L02", "L03", "L04"]);
/** the only font: Prompt (Cadson Demak, SIL OFL 1.1), Thai + Latin subsets already shipped in the repo */
export const FONT = Object.freeze({
  name: "Prompt", weight: 600, thai: "vendor/fonts/prompt/prompt-600-thai.woff2", latin: "vendor/fonts/prompt/prompt-600-latin.woff2",
  licence: "vendor/fonts/prompt/OFL.txt"
});

const C = { white: "#fbfbf7", black: "#111111", blue: "#1b3fa0", green: "#1f7a3a", yellow: "#f5c400" };
/**
 * Plate styles generated. Only colour classes we are confident about are here; unsure ones (red dealer plates, green
 * background, small four-wheel / tuk-tuk for hire, numeric commercial plates, graphic auction plates) are listed in
 * ~/Desktop/LENSIQ-review/plates/SYNTH-REPORT-TH.md for the owner instead of being guessed.
 */
export const STYLES = Object.freeze({
  private_car: Object.freeze({ kind: "car", bgName: "white", fgName: "black", bg: C.white, fg: C.black, category: "white", weight: 0.34,
    rule: "รถยนต์นั่งส่วนบุคคลไม่เกิน 7 คน (รย.1): พื้นขาว ตัวอักษรดำ" }),
  van: Object.freeze({ kind: "car", bgName: "white", fgName: "blue", bg: C.white, fg: C.blue, category: "blue", weight: 0.08,
    rule: "รถยนต์นั่งส่วนบุคคลเกิน 7 คน (รย.2 รถตู้): พื้นขาว ตัวอักษรน้ำเงิน" }),
  pickup: Object.freeze({ kind: "car", bgName: "white", fgName: "green", bg: C.white, fg: C.green, category: "green", weight: 0.2,
    rule: "รถยนต์บรรทุกส่วนบุคคล (รย.3 กระบะ): พื้นขาว ตัวอักษรเขียว" }),
  taxi: Object.freeze({ kind: "car", bgName: "yellow", fgName: "black", bg: C.yellow, fg: C.black, category: "yellow", weight: 0.1,
    rule: "รถยนต์รับจ้าง / แท็กซี่ (สาธารณะ): พื้นเหลือง ตัวอักษรดำ" }),
  moto: Object.freeze({ kind: "moto", bgName: "white", fgName: "black", bg: C.white, fg: C.black, category: "moto", weight: 0.2,
    rule: "รถจักรยานยนต์ส่วนบุคคล (รย.12): พื้นขาว ตัวอักษรดำ 3 บรรทัด" }),
  moto_hire: Object.freeze({ kind: "moto", bgName: "yellow", fgName: "black", bg: C.yellow, fg: C.black, category: "moto", weight: 0.08,
    rule: "รถจักรยานยนต์สาธารณะ (วินมอเตอร์ไซค์รับจ้าง): พื้นเหลือง ตัวอักษรดำ 3 บรรทัด" })
});
/** plate sizes in mm (car 340 x 150, motorcycle 172 x 122): the renderer draws at this aspect */
const PLATE_MM = Object.freeze({ car: [340, 150], moto: [172, 122] });
export const AUG_KINDS = Object.freeze(["angle", "perspective", "blur", "night", "rain", "glare", "dirt", "lowres"]);
export const AUG_DEFAULT = Object.freeze({ angle: 0.6, perspective: 0.5, blur: 0.3, night: 0.2, rain: 0.15, glare: 0.2, dirt: 0.25, lowres: 0.25 });
const CONS = [..."กขคฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮ"]; // as lensiq-plate.js (no obsolete ฃ ฅ)
const PROVS = LQ.PROVINCES.filter((/** @type {{id: string}} */ p) => p.id !== "betong"); // Betong has its own special plate
const GROUNDS = ["#4b5263", "#5a5f66", "#3d4148", "#6b6f73", "#7a7466"];
const BODIES = ["#e8e8e8", "#b9bec6", "#2a2d33", "#8e1b1b", "#24477a", "#6d737f", "#c9b48a"];

/** @typedef {{code: string, file: string, width: number, height: number, quad: number[][] | null}} Scene */

/** @param {() => number} R */
const tools = R => {
  const U = (/** @type {number} */ a, /** @type {number} */ b) => a + (b - a) * R();
  const pick = (/** @type {any[]} */ a) => a[Math.floor(R() * a.length) % a.length];
  const weighted = (/** @type {number[]} */ w) => { let x = R() * w.reduce((s, v) => s + v, 0); for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return w.length - 1; };
  const digits = (/** @type {number} */ n) => { let s = String(1 + Math.floor(R() * 9)); for (let k = 1; k < n; k++) s += String(Math.floor(R() * 10)); return s; };
  return { U, pick, weighted, digits };
};
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/**
 * exact plate text for a style: car "1กข 2345" (optional leading digit, two consonants, 1-4 digits) + province line;
 * motorcycle line 1 "1กข" / "กขค" / "กข", line 2 province, line 3 1-3 digits (labelling sheet: line 1 + line 3)
 * @param {string} style @param {() => number} R
 */
export function plateText(style, R) {
  const st = STYLES[/** @type {keyof typeof STYLES} */ (style)];
  if (!st) throw new Error(`unknown plate style "${style}" (use ${Object.keys(STYLES).join(", ")})`);
  const { pick, weighted, digits } = tools(R);
  const prov = R() < 0.3 ? PROVS.find((/** @type {{id: string}} */ p) => p.id === "bangkok") : pick(PROVS);
  if (st.kind === "car") {
    const pre = R() < 0.5 ? String(1 + Math.floor(R() * 9)) : "";
    const line1 = `${pre}${pick(CONS)}${pick(CONS)} ${digits(1 + weighted([0.1, 0.15, 0.25, 0.5]))}`;
    return { plate: line1, key: line1.replace(" ", ""), line1, line2: prov.th, line3: "", province: prov.id };
  }
  const form = weighted([0.4, 0.3, 0.3]);
  const line1 = form === 0 ? String(1 + Math.floor(R() * 9)) + pick(CONS) + pick(CONS) : form === 1 ? pick(CONS) + pick(CONS) + pick(CONS) : pick(CONS) + pick(CONS);
  const line3 = digits(1 + weighted([0.1, 0.2, 0.7]));
  return { plate: `${line1} ${line3}`, key: line1 + line3, line1, line2: prov.th, line3, province: prov.id };
}

/** @param {Record<string, number>} probs @param {() => number} R */
function sampleAug(probs, R) {
  const { U } = tools(R), on = (/** @type {string} */ k) => R() < (probs[k] || 0);
  /** @type {Record<string, any>} */ const a = {};
  // every kind draws its decision AND its parameters, so changing one probability never shifts the others
  const draw = {
    angle: () => ({ deg: r2((R() < 0.5 ? -1 : 1) * U(1, 10)) }),
    perspective: () => ({ yaw: r2(U(-0.3, 0.3)), pitch: r2(U(-0.2, 0.2)) }),
    blur: () => ({ sigma: r2(U(0.6, 2.4)) }),
    night: () => ({ scene: r2(U(0.15, 0.35)), plate: r2(U(0.5, 0.85)) }),
    rain: () => ({ n: Math.round(U(40, 220)), angle: r2(U(-20, 20)), len: Math.round(U(8, 22)), alpha: r2(U(0.2, 0.5)) }),
    glare: () => ({ u: r2(U(0.2, 0.8)), v: r2(U(0.2, 0.8)), r: r2(U(0.15, 0.45)), strength: r2(U(0.4, 0.85)) }),
    dirt: () => ({ n: Math.round(U(4, 30)), alpha: r2(U(0.15, 0.45)) }),
    lowres: () => ({ factor: r2(U(0.2, 0.5)) })
  };
  for (const k of AUG_KINDS) { const yes = on(k), v = draw[/** @type {keyof typeof draw} */ (k)](); a[k] = yes ? v : null; }
  return a;
}

/** rectangle (w x h) around (cx, cy) with yaw / pitch foreshortening and rotation -> [TL, TR, BR, BL] */
function quadOf(/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ deg,
  /** @type {number} */ yaw, /** @type {number} */ pitch) {
  const ww = w * (1 - Math.abs(yaw) * 0.5), hh = h * (1 - Math.abs(pitch) * 0.5);
  const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => {
    const ky = sx < 0 ? 1 - yaw : 1 + yaw, kx = sy < 0 ? 1 - pitch : 1 + pitch;
    return [sx * (ww / 2) * kx, sy * (hh / 2) * ky];
  });
  const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  return pts.map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
}
/** @param {number[][]} q */
const bounds = q => [Math.min(...q.map(p => p[0])), Math.min(...q.map(p => p[1])), Math.max(...q.map(p => p[0])), Math.max(...q.map(p => p[1]))];

/**
 * deterministic specs (one plate per image)
 * @param {{seed?: number, count?: number, styles?: string[], frame?: number[], scenes?: Scene[], aug?: Record<string, number>}} [o]
 */
export function makeSpecs(o = {}) {
  const seed = o.seed == null ? 20261213 : o.seed, count = o.count == null ? 200 : o.count;
  const styles = o.styles && o.styles.length ? o.styles : Object.keys(STYLES);
  for (const s of styles) if (!(s in STYLES)) throw new Error(`unknown plate style "${s}" (use ${Object.keys(STYLES).join(", ")})`);
  const probs = o.aug || AUG_DEFAULT, frame0 = o.frame || [800, 450], scenes = o.scenes || [];
  const master = LQ.rng(seed), out = [];
  const weights = styles.map(s => STYLES[/** @type {keyof typeof STYLES} */ (s)].weight);
  for (let i = 0; i < count; i++) {
    const sseed = Math.floor(master() * 4294967296);
    const R = LQ.rng(sseed || 1), T = tools(R);
    const style = styles[T.weighted(weights)], st = STYLES[/** @type {keyof typeof STYLES} */ (style)];
    const text = plateText(style, R);
    const aug = sampleAug(probs, R);
    const scene = scenes.length ? T.pick(scenes) : null;
    const [W, H] = scene ? [scene.width, scene.height] : frame0;
    const mm = PLATE_MM[st.kind === "moto" ? "moto" : "car"], aspect = mm[0] / mm[1];
    let quad;
    if (scene && scene.quad) { // the plate sits on the scene's blank plate (small jitter); geometry comes from the scene
      aug.angle = null; aug.perspective = null;
      const sq = scene.quad, [bx0, by0, bx1, by1] = bounds(sq), j = 0.02 * (bx1 - bx0);
      const base = st.kind === "car" ? sq : (() => { // motorcycle plate: centred in the blank plate, its own aspect
        const h = by1 - by0, w = Math.min(bx1 - bx0, h * aspect), cx = (bx0 + bx1) / 2;
        return [[cx - w / 2, by0], [cx + w / 2, by0], [cx + w / 2, by1], [cx - w / 2, by1]];
      })();
      quad = base.map(([x, y]) => [Math.min(W, Math.max(0, x + T.U(-j, j))), Math.min(H, Math.max(0, y + T.U(-j, j)))]);
    } else {
      const pw = st.kind === "car" ? T.U(0.16, 0.42) * W : T.U(0.11, 0.24) * W, ph = pw / aspect;
      const deg = aug.angle ? aug.angle.deg : 0, yaw = aug.perspective ? aug.perspective.yaw : 0, pitch = aug.perspective ? aug.perspective.pitch : 0;
      let q = quadOf(T.U(0.2, 0.8) * W, T.U(0.35, 0.85) * H, pw, ph, deg, yaw, pitch);
      const [x0, y0, x1, y1] = bounds(q), m = 4;
      const dx = x0 < m ? m - x0 : x1 > W - m ? W - m - x1 : 0, dy = y0 < m ? m - y0 : y1 > H - m ? H - m - y1 : 0;
      quad = q.map(([x, y]) => [x + dx, y + dy]);
    }
    quad = quad.map(([x, y]) => [r2(x), r2(y)]);
    const [qx0, qy0, qx1, qy1] = bounds(quad);
    const box = [Math.max(0, Math.floor(qx0)), Math.max(0, Math.floor(qy0)), Math.min(W, Math.ceil(qx1)), Math.min(H, Math.ceil(qy1))];
    const pwB = qx1 - qx0, phB = qy1 - qy0;
    const plainBg = scene ? null : {
      ground: T.pick(GROUNDS), body: T.pick(BODIES),
      bodyBox: [Math.max(0, Math.round(qx0 - pwB * 0.8)), Math.max(0, Math.round(qy0 - phB * 2.2)), Math.min(W, Math.round(qx1 + pwB * 0.8)), Math.min(H, Math.round(qy1 + phB * 0.9))]
    };
    out.push({
      i, file: `syn-${String(seed)}-${String(i).padStart(6, "0")}.png`, seed: sseed, style, kind: st.kind,
      category: aug.night && st.kind === "car" ? "night" : st.category, bg: st.bg, fg: st.fg, ...text,
      frame: [W, H], scene: scene ? scene.code : null, sceneFile: scene ? scene.file : null, plainBg,
      plateSize: [...mm], quad, box, aug, synthetic: true, version: SPEC_VERSION
    });
  }
  return out;
}

/** ground truth of one image (written as gt/<file>.json) @param {any} s */
export function groundTruth(s) {
  const prov = LQ.PROVINCES.find((/** @type {{id: string}} */ p) => p.id === s.province);
  return {
    file: s.file, synthetic: true, version: s.version, seed: s.seed, style: s.style, kind: s.kind, category: s.category, bg: s.bg, fg: s.fg,
    plate: s.plate, key: s.key, line1: s.line1, line2: s.line2, line3: s.line3, province: s.province, provinceEn: prov ? prov.en : "",
    frame: s.frame, box: s.box, quad: s.quad, scene: s.scene, aug: s.aug, font: `${FONT.name} ${FONT.weight} (SIL OFL 1.1)`, note: SYNTHETIC_NOTE
  };
}

const csvCell = (/** @type {any} */ v) => { const t = v == null ? "" : String(v); return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
/** labelling sheet (tools/plate-field-eval.mjs format), split column "synthetic" @param {any[]} specs */
export function labelsCsv(specs) {
  const rows = ["file,category,plate,province,x0,y0,x1,y1,split,sure,notes"];
  for (const s of specs) {
    const kinds = AUG_KINDS.filter(k => s.aug[k]);
    rows.push([s.file, s.category, s.plate, s.province, ...s.box, "synthetic", "y",
      `SYNTHETIC training/robustness only; style=${s.style}; scene=${s.scene || "plain"}; aug=${kinds.join("+") || "none"}`].map(csvCell).join(","));
  }
  return rows.join("\n") + "\n";
}

/**
 * real path of a folder that may not exist yet: realpath of the nearest existing parent + the rest (symlinks resolved, so
 * a link into the repo or into ~/LENSIQ-field is judged by where it really points; Fable PS-A)
 * @param {string} p
 */
function realOf(p) {
  let cur = resolve(p);
  /** @type {string[]} */ const rest = [];
  for (;;) {
    try { return join(realpathSync(cur), ...rest); } catch { /* not there yet: go up */ }
    const up = dirname(cur);
    if (up === cur) return resolve(p);
    rest.unshift(basename(cur)); cur = up;
  }
}
/** @param {string} dir @param {string} base */
const within = (dir, base) => { const rel = relative(realOf(base), realOf(dir)); return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel)); };
/** never ~/LENSIQ-field/intake (the owner's real photos are not opened by this tool) @param {string} dir @param {string} home */
function refuseIntake(dir, home) {
  if (within(dir, join(home, "LENSIQ-field", "intake"))) throw new Error(`refusing ${dir}: ~/LENSIQ-field/intake holds the owner's real photos (never opened here)`);
}
/**
 * output folder rule: outside the repo, never intake, never the owner's real photo / training folders
 * @param {string} dir @param {{repo?: string, home?: string}} [o]
 */
export function checkOut(dir, o = {}) {
  const repo = o.repo || REPO, home = o.home || homedir();
  if (within(dir, repo)) throw new Error(`the output folder ${dir} is inside the repo: synthetic images are never committed (use e.g. ${DEFAULT_OUT})`);
  refuseIntake(dir, home);
  for (const real of ["plates-train", "plates"]) {
    if (within(dir, join(home, "LENSIQ-field", real))) throw new Error(`refusing ${dir}: ~/LENSIQ-field/${real} is the owner's real photo folder; synthetic data never mixes into it`);
  }
  return true;
}

/**
 * the tool clears photos/ blurred/ gt/ dataset/ before rendering: only in a folder that is absent, empty, or an earlier
 * synthetic output (holds SYNTHETIC-README.txt). Anything else (e.g. a real plate-train-prep root) is refused (Fable PS-B).
 * @param {string} dir
 */
export function checkClearable(dir) {
  if (!existsSync(dir)) return true;
  if (!statSync(dir).isDirectory()) throw new Error(`the output ${dir} is a file, not a folder`);
  const have = readdirSync(dir);
  if (have.length && !have.includes("SYNTHETIC-README.txt")) {
    throw new Error(`the output folder ${dir} is not empty and is not an earlier synthetic output (no SYNTHETIC-README.txt): ` +
      "refusing to clear it (nothing deleted); choose an empty or new folder");
  }
  return true;
}

/** first bytes of a file (enough for the PNG size header) @param {string} f */
function head(f) {
  const fd = openSync(f, "r");
  try { const b = Buffer.alloc(64); const n = readSync(fd, b, 0, 64, 0); return b.subarray(0, n); } finally { closeSync(fd); }
}
/**
 * the blank-plate scenes L01-L04 that exist (PNG), with their size and optional quad from L0x.json; [] when none
 * @param {string} dir @param {{home?: string}} [o] @returns {Scene[]}
 */
export function findScenes(dir, o = {}) {
  refuseIntake(dir, o.home || homedir());
  if (!existsSync(dir)) return [];
  /** @type {Scene[]} */ const out = [];
  for (const code of SCENE_CODES) {
    const file = join(dir, `${code}.png`);
    if (!existsSync(file)) continue;
    const size = imageSize(head(file));
    if (!size) continue;
    let quad = null;
    const side = join(dir, `${code}.json`);
    if (existsSync(side)) {
      try {
        const q = JSON.parse(readFileSync(side, "utf8")).quad;
        if (Array.isArray(q) && q.length === 4 && q.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))) quad = q.map(p => [Number(p[0]), Number(p[1])]);
      } catch { quad = null; }
    }
    out.push({ code, file, width: size[0], height: size[1], quad });
  }
  return out;
}

/** train / val only (85 / 15 by file hash), never test: synthetic images are never a held-out measurement @param {any[]} specs */
export function syntheticSplit(specs) {
  /** @type {Record<string, string>} */ const files = {};
  const counts = { train: 0, val: 0 };
  for (const s of specs) {
    const v = parseInt(createHash("sha256").update("lensiq-plate-synth:v1:" + s.file).digest("hex").slice(0, 8), 16) % 100;
    const part = v < 85 ? "train" : "val";
    files[s.file] = part; counts[part]++;
  }
  if (specs.length && !counts.train) { files[specs[0].file] = "train"; counts.train++; counts.val--; }
  const sha256 = createHash("sha256").update(JSON.stringify({ rule: "synthetic-v1", files })).digest("hex");
  return { rule: "synthetic-v1", synthetic: true, files, counts, sha256 };
}

const README = `SYNTHETIC Thai licence-plate images (tools/plate-synth.mjs, ${SPEC_VERSION}).
${SYNTHETIC_NOTE}

- For training / robustness only. Accuracy is measured ONLY on the owner's real photos (intake/plates).
- Do NOT run "node tools/plate-train-prep.mjs split" on this folder: plate-split-v1 is the locked held-out rule for real photos.
  dataset/ here was written with the rule "synthetic-v1" (train / val only, never test).
- Font: Prompt 600 (SIL OFL 1.1, vendor/fonts/prompt), an approximation of the real plate typeface (see SYNTH-REPORT-TH.md).
- Do not publish or upload these images; they stay on this machine.
`;

/**
 * plate-train-prep layout around the rendered photos/: blurred/ copies, gt/*.json, labelling sheet, privacy.json,
 * dataset/ (exportDataset, synthetic-v1 split, never test)
 * @param {string} root @param {any[]} specs
 */
export function writeTrainRoot(root, specs) {
  for (const d of ["blurred", "labels", "gt"]) mkdirSync(join(root, d), { recursive: true });
  /** @type {Record<string, any>} */ const pv = {}, idx = {};
  for (const s of specs) {
    const src = join(root, "photos", s.file);
    if (!existsSync(src)) throw new Error(`not rendered: ${s.file}`);
    copyFileSync(src, join(root, "blurred", s.file));
    writeFileSync(join(root, "gt", s.file.replace(/\.png$/, ".json")), JSON.stringify(groundTruth(s), null, 1) + "\n");
    pv[s.file] = { checked: true, regions: [] };
    idx[s.file] = { regions: regionsHash([]) };
  }
  const csv = labelsCsv(specs);
  writeFileSync(join(root, "labels", "plates-photo-labels.csv"), csv);
  const privacyText = JSON.stringify({ note: "synthetic images: no people, nothing to blur", files: pv }, null, 1);
  writeFileSync(join(root, "labels", "privacy.json"), privacyText);
  writeFileSync(join(root, "labels", "blurred-index.json"), JSON.stringify({ files: idx }, null, 1));
  writeFileSync(join(root, "CONSENT.md"), "# Synthetic set: no real vehicles, no people (tools/plate-synth.mjs)\n\n" + SYNTHETIC_NOTE + "\n");
  writeFileSync(join(root, "SYNTHETIC-README.txt"), README);
  const lab = parseLabels(csv);
  if (lab.errors.length) throw new Error("labelling sheet: " + lab.errors.join("; "));
  const split = syntheticSplit(specs);
  const r = exportDataset({ root, photos: lab.photos, privacy: parsePrivacy(privacyText).files, split });
  const manFile = join(root, "dataset", "MANIFEST.json");
  const man = JSON.parse(readFileSync(manFile, "utf8"));
  writeFileSync(manFile, JSON.stringify({ ...man, synthetic: true, version: SPEC_VERSION, note: SYNTHETIC_NOTE }, null, 1));
  return { counts: r.counts, refused: r.refused, split: split.counts };
}

/** @param {string} specFile @param {string} out @param {{python?: string, repo?: string}} o */
function pythonRender(specFile, out, o) {
  const repo = o.repo || REPO, venv = join(repo, ".venv", "bin", "python");
  const py = o.python || process.env.LQ_PYTHON || (existsSync(venv) ? venv : "python3");
  execFileSync(py, [join(repo, "tools", "plate_synth_render.py"), "--specs", specFile, "--out", out, "--repo", repo], { stdio: "inherit" });
}

/**
 * @param {string[]} argv
 * @param {{render?: (specFile: string, out: string) => Promise<void> | void, log?: (m: string) => void, err?: (m: string) => void,
 *   home?: string, repo?: string}} [io]
 */
export async function main(argv, io = {}) {
  const log = io.log || console.log, err = io.err || console.error, home = io.home || homedir(), repo = io.repo || REPO;
  const a = { count: 200, seed: 20261213, out: DEFAULT_OUT, scenes: DEFAULT_SCENES, styles: /** @type {string[]} */ ([]), frame: [800, 450], aug: true, python: "" };
  try {
    for (let i = 0; i < argv.length; i++) {
      const k = argv[i], v = () => { const x = argv[++i]; if (x == null || x.startsWith("--")) throw new Error(`${k} needs a value`); return x; };
      if (k === "--count") a.count = parseInt(v(), 10);
      else if (k === "--seed") a.seed = parseInt(v(), 10);
      else if (k === "--out") a.out = resolve(v());
      else if (k === "--scenes") a.scenes = resolve(v());
      else if (k === "--styles") a.styles = v().split(",").map(x => x.trim()).filter(Boolean);
      else if (k === "--frame") { const m = /^(\d+)x(\d+)$/.exec(v()); if (!m) throw new Error("--frame must be WxH"); a.frame = [Number(m[1]), Number(m[2])]; }
      else if (k === "--no-aug") a.aug = false;
      else if (k === "--python") a.python = v();
      else throw new Error(`unknown argument ${k}`);
    }
    if (!(a.count > 0)) throw new Error("--count must be a positive integer");
    if (!Number.isInteger(a.seed) || a.seed < 0) throw new Error("--seed must be a non-negative integer");
    if (a.frame[0] < 200 || a.frame[1] < 120) throw new Error("--frame must be at least 200x120");
    checkOut(a.out, { repo, home });
    checkClearable(a.out);
    const scenes = findScenes(a.scenes, { home });
    const specs = makeSpecs({ seed: a.seed, count: a.count, styles: a.styles, frame: a.frame, scenes, aug: a.aug ? AUG_DEFAULT : {} });
    for (const d of ["photos", "blurred", "gt", "dataset"]) rmSync(join(a.out, d), { recursive: true, force: true });
    mkdirSync(a.out, { recursive: true });
    const specFile = join(a.out, "specs.json");
    writeFileSync(specFile, JSON.stringify(specs, null, 1));
    await (io.render ? io.render(specFile, a.out) : pythonRender(specFile, a.out, { python: a.python, repo }));
    const r = writeTrainRoot(a.out, specs);
    const by = (/** @type {string} */ k) => specs.reduce((/** @type {Record<string, number>} */ m, s) => { m[s[k]] = (m[s[k]] || 0) + 1; return m; }, {});
    log(`plate-synth: ${specs.length} synthetic images (seed ${a.seed}) -> ${a.out}\n  styles ${JSON.stringify(by("style"))}\n  categories ${JSON.stringify(by("category"))}` +
      `\n  scenes: ${scenes.length ? scenes.map(s => s.code + (s.quad ? "+quad" : "")).join(", ") : "none found (plain backgrounds)"}` +
      `\n  dataset (synthetic-v1, never test): ${JSON.stringify(r.counts)}\n  ${SYNTHETIC_NOTE}`);
    return 0;
  } catch (e) {
    err("plate-synth: " + (e && /** @type {any} */ (e).message || e));
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { assertFreeSpace } = await import("./disk-guard.mjs");
  assertFreeSpace({ label: "tools/plate-synth.mjs" }); // writes images: exit 75 when free disk space is under 5 GB
  process.exitCode = await main(process.argv.slice(2));
}
