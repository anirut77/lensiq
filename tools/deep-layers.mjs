#!/usr/bin/env node
// tools/deep-layers.mjs — apply Codex replacement layers to the deep content base before tools/deep-import.mjs (slot S42h,
// owner entries 175 / 176). The importer's --replace takes one folder; the deep library has two (content/deep/fix/ and
// content/deep/fix3/), applied in order, so a row id replaced by both takes the later layer.
//
//   node tools/deep-layers.mjs --in BASE [--reid DIR] --layer DIR [--layer DIR ...] --out DIR [--json]
//
// --reid DIR (S42l, owner entries 180 / 182: Codex fix5 re-id of ambiguous ids): every <name>-reid-map.tsv of DIR
// ("old_row_id<TAB>new_row_id<TAB>source") drops EVERY base line holding an old row id, and the *.jsonl rows of DIR (one row
// per new row id) are added as files of their own (same names) before the layers apply. Reported, never added: a re-id row
// no map names (reid-extra), a new id the base already holds (reid-clash), a new id without a row (reid-missing), an old id the
// base does not hold (reid-orphan).
//
// BASE and every layer: the top-level *.jsonl of the folder (names starting with "_" and sub-folders are never read, as in
// the importer). --out is written as a whole (only *.jsonl files, one per base file, same names; the folder must be empty or
// hold only *.jsonl). Each output line is the base line, or the replacement line VERBATIM (bytes as delivered) for a row id
// a layer replaces. Rules per layer, in order:
//   - a row id the layer holds once replaces the current line of that id (every base line with that id, so duplicated base
//     ids are replaced together; the importer still sees them as duplicates and rejects the later ones)
//   - a row id the layer holds more than once: identical lines count once; DIFFERENT lines are a conflict: that layer does
//     not touch the id (the earlier text stays) and the conflict is reported
//   - a row id the base does not hold is an orphan: reported, never added
//   - a line that does not parse (or has no usable row id) is reported by file:line and skipped
// The report names files, line numbers, row ids and counts only: never row text. Exit 0 always when the folders read (the
// importer is the gate); exit 2 on usage. No dependency, no network.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ID = /^[A-Za-z0-9_.-]{1,120}$/;
/** the top-level *.jsonl of a folder as [{file, lines: [{n, text, id}]}] (id null when the line does not parse) */
export function readLayer(dir) {
  return readdirSync(dir).filter(n => n.endsWith(".jsonl") && !n.startsWith("_") && statSync(join(dir, n)).isFile()).sort().map(file => {
    const lines = [];
    readFileSync(join(dir, file), "utf8").split("\n").forEach((text, i) => {
      if (!text.trim()) return;
      let id = null;
      try { const r = JSON.parse(text); if (r && typeof r === "object" && typeof r.row_id === "string" && ID.test(r.row_id)) id = r.row_id; } catch { id = null; }
      lines.push({ n: i + 1, text: text.replace(/\r$/, ""), id });
    });
    return { file, lines };
  });
}

/** apply layers to a base (both from readLayer) @returns {{files: Array<{file:string, lines:string[]}>, report: any}} */
/** apply a re-id folder (readLayer of its *.jsonl + the map lines) to a base @returns {{base: any[], report: any}} */
export function applyReid(base, rows, maps) {
  const old = new Set(maps.map(m => m[0])), want = new Set(maps.map(m => m[1]));
  const have = new Set(base.flatMap(f => f.lines.map(l => l.id)).filter(Boolean));
  const r = { maps: maps.length, dropped: 0, added: 0, extra: [], clash: [], missing: [], orphan: [], unreadable: [] };
  r.orphan = [...old].filter(id => !have.has(id)).sort();
  const out = base.map(f => ({ file: f.file, lines: f.lines.filter(l => { const d = l.id && old.has(l.id); if (d) r.dropped++; return !d; }) }));
  const got = new Set();
  for (const f of rows) {
    const lines = [];
    for (const l of f.lines) {
      if (!l.id) { r.unreadable.push(f.file + ":" + l.n); continue; }
      if (!want.has(l.id) || got.has(l.id)) { r.extra.push(l.id); continue; }
      if (have.has(l.id) && !old.has(l.id)) { r.clash.push(l.id); continue; }
      got.add(l.id); lines.push(l); r.added++;
    }
    if (out.some(x => x.file === f.file)) throw new Error("re-id file name also in the base: " + f.file);
    out.push({ file: f.file, lines });
  }
  r.missing = [...want].filter(id => !got.has(id)).sort();
  r.extra.sort(); r.clash.sort();
  return { base: out, report: r };
}

/** the map lines of the *-reid-map.tsv files of a folder: [old, new] */
export function readMaps(dir) {
  return readdirSync(dir).filter(n => n.endsWith("-reid-map.tsv") && !n.startsWith("_")).sort()
    .flatMap(n => readFileSync(join(dir, n), "utf8").split("\n").map(l => l.replace(/\r$/, "").split("\t")).filter(c => c.length >= 2 && ID.test(c[0]) && ID.test(c[1])));
}

export function applyLayers(base, layers) {
  const cur = new Map(); // row id -> current text
  for (const f of base) for (const l of f.lines) if (l.id && !cur.has(l.id)) cur.set(l.id, l.text);
  const touched = new Set(), report = { base: base.reduce((s, f) => s + f.lines.length, 0), layers: [] };
  layers.forEach((layer, li) => {
    const r = { layer: li + 1, rows: 0, replaced: 0, same: 0, conflicts: [], orphans: [], unreadable: [] };
    const byId = new Map();
    for (const f of layer) for (const l of f.lines) {
      r.rows++;
      if (!l.id) { r.unreadable.push(f.file + ":" + l.n); continue; }
      if (!byId.has(l.id)) byId.set(l.id, []);
      byId.get(l.id).push(l.text);
    }
    for (const [id, texts] of byId) {
      if (!cur.has(id)) { r.orphans.push(id); continue; }
      if (new Set(texts).size > 1) { r.conflicts.push(id); continue; }
      if (cur.get(id) === texts[0]) r.same++;
      cur.set(id, texts[0]);
      touched.add(id);
      r.replaced++;
    }
    r.conflicts.sort(); r.orphans.sort();
    report.layers.push(r);
  });
  const files = base.map(f => ({ file: f.file, lines: f.lines.map(l => (l.id && touched.has(l.id) ? cur.get(l.id) : l.text)) }));
  return { files, report };
}

export function run(argv, log = console.log) {
  const val = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const layers = argv.flatMap((a, i) => (a === "--layer" ? [argv[i + 1]] : []));
  const inDir = val("--in"), out = val("--out"), reid = val("--reid");
  const usage = "usage: node tools/deep-layers.mjs --in BASE [--reid DIR] --layer DIR [--layer DIR ...] --out DIR [--json]";
  if (argv.includes("--reid") && !reid) { log(usage); return { code: 2 }; }
  if (!inDir || !out || layers.some(d => !d) || [inDir, ...layers, ...(reid ? [reid] : [])].some(d => !(existsSync(resolve(d)) && statSync(resolve(d)).isDirectory()))) {
    log(usage);
    return { code: 2 };
  }
  let base = readLayer(resolve(inDir)), reidReport = null;
  if (reid) ({ base, report: reidReport } = applyReid(base, readLayer(resolve(reid)), readMaps(resolve(reid))));
  const { files, report } = applyLayers(base, layers.map(d => readLayer(resolve(d))));
  if (reidReport) report.reid = reidReport;
  const o = resolve(out);
  if (existsSync(o)) {
    const other = readdirSync(o).filter(n => !n.endsWith(".jsonl"));
    if (other.length) { log("deep-layers: " + out + " holds other files: refusing"); return { code: 2 }; }
    for (const n of readdirSync(o)) rmSync(join(o, n));
  }
  mkdirSync(o, { recursive: true });
  for (const f of files) writeFileSync(join(o, f.file), f.lines.join("\n") + "\n");
  if (argv.includes("--json")) log(JSON.stringify(report, null, 1));
  else {
    log("deep-layers: " + report.base + " base row(s), " + layers.length + " layer(s)");
    if (reidReport) {
      const q = reidReport;
      log("  re-id: " + q.maps + " map line(s), " + q.dropped + " base line(s) dropped, " + q.added + " row(s) added; extra " + q.extra.length +
        ", clash " + q.clash.length + ", missing " + q.missing.length + ", orphan " + q.orphan.length + ", unreadable " + q.unreadable.length);
      for (const k of ["extra", "clash", "missing", "orphan", "unreadable"]) for (const id of q[k]) log("    reid-" + k + " " + id);
    }
    for (const r of report.layers) {
      log("  layer " + r.layer + ": " + r.rows + " row(s), " + r.replaced + " id(s) replaced (" + r.same + " unchanged), " + r.conflicts.length +
        " conflict(s), " + r.orphans.length + " orphan(s), " + r.unreadable.length + " unreadable line(s)");
      for (const id of r.conflicts) log("    conflict " + id + " (different rows for one id in this layer: left as before)");
      for (const id of r.orphans) log("    orphan " + id);
      for (const x of r.unreadable) log("    unreadable " + x);
    }
  }
  return { code: 0, report };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = run(process.argv.slice(2)).code;
