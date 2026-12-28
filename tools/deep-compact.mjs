#!/usr/bin/env node
// deep-compact.mjs - converts the plain deep/ area files (v 1) to the compact shape (v 2) that tools/deep-expand.js rebuilds.
// Lane X, phase deep-compact-1227. Never writes into deep/: output goes to --out <dir> (a scratch copy), default is a dry report.
//   node tools/deep-compact.mjs [--src deep] [--out <dir>] [--json]
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { expand } = require("./deep-expand.js");

const KEYS = ["row_id", "status", "item_th", "item_name", "why", "deep_points", "time_hint", "actions", "question_hooks"];
const KEYS_NO_NAME = KEYS.filter(k => k !== "item_name");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isStrArr = a => Array.isArray(a) && a.every(s => typeof s === "string");

/** @param {any} f plain v1 file -> compact v2 object */
export function compact(f) {
  const st = new Set(); let withLang = 0, noLang = 0;
  for (const [id, o] of Object.entries(f.items)) for (const [or, r] of Object.entries(o)) {
    st.add(r && r.status);
    if (r && r.row_id === `${f.system}.${id}.${f.area}.${or}.${f.lang}`) withLang++;
    else if (r && r.row_id === `${f.system}.${id}.${f.area}.${or}`) noLang++;
  }
  const rid = withLang >= noLang ? 1 : 0, uni = st.size === 1 ? [...st][0] : "draft";
  const fits = (id, or, r) => r && typeof r === "object" && !Array.isArray(r)
    && (same(Object.keys(r), KEYS) || same(Object.keys(r), KEYS_NO_NAME))
    && r.status === uni && r.row_id === `${f.system}.${id}.${f.area}.${or}` + (rid ? "." + f.lang : "")
    && typeof r.item_th === "string" && (r.item_name === undefined || typeof r.item_name === "string") && typeof r.why === "string"
    && typeof r.time_hint === "string" && isStrArr(r.deep_points) && isStrArr(r.actions) && isStrArr(r.question_hooks);
  // dictionary: every string value (field or list element) that repeats and is worth an index
  const cnt = new Map(), add = s => cnt.set(s, (cnt.get(s) || 0) + 1);
  const eachStr = (r, fn) => {
    fn(r.item_th); if (r.item_name !== undefined) fn(r.item_name); fn(r.why); fn(r.time_hint);
    for (const k of ["deep_points", "actions", "question_hooks"]) r[k].forEach(fn);
  };
  for (const [id, o] of Object.entries(f.items)) for (const [or, r] of Object.entries(o)) if (fits(id, or, r)) eachStr(r, add);
  const cand = [...cnt].filter(([s, n]) => n >= 2).map(([s, n]) => ({ s, n, len: Buffer.byteLength(JSON.stringify(s)) })).sort((a, b) => b.n * b.len - a.n * a.len);
  let d = cand.map(c => c.s), idx = new Map(d.map((s, i) => [s, i]));
  // keep an entry only when it saves bytes (index digits per use + comma vs the literal copies)
  for (let pass = 0; pass < 3; pass++) {
    const use = new Map(d.map(s => [s, 0]));
    for (const [id, o] of Object.entries(f.items)) for (const [or, r] of Object.entries(o)) if (fits(id, or, r)) eachStr(r, s => { if (use.has(s)) use.set(s, use.get(s) + 1); });
    const keep = d.filter((s, i) => { const n = use.get(s), len = Buffer.byteLength(JSON.stringify(s)); return n * len > n * String(i).length + len + 1; });
    if (keep.length === d.length) break;
    d = keep; idx = new Map(d.map((s, i) => [s, i]));
  }
  // most used first so the shortest indexes go to the hottest strings
  const use2 = new Map(d.map(s => [s, 0]));
  for (const [id, o] of Object.entries(f.items)) for (const [or, r] of Object.entries(o)) if (fits(id, or, r)) eachStr(r, s => { if (use2.has(s)) use2.set(s, use2.get(s) + 1); });
  d.sort((a, b) => use2.get(b) * Buffer.byteLength(b) - use2.get(a) * Buffer.byteLength(a)); idx = new Map(d.map((s, i) => [s, i]));
  const ref = s => (idx.has(s) ? idx.get(s) : s);
  const items = {}; let loose = 0;
  for (const [id, o] of Object.entries(f.items)) {
    items[id] = {};
    for (const [or, r] of Object.entries(o)) {
      if (!fits(id, or, r)) { items[id][or] = { x: r }; loose++; continue; }
      items[id][or] = [ref(r.item_th), r.item_name === undefined ? null : ref(r.item_name), ref(r.why), r.deep_points.map(ref), ref(r.time_hint), r.actions.map(ref), r.question_hooks.map(ref)];
    }
  }
  return { v: 2, system: f.system, lang: f.lang, area: f.area, rows: f.rows, status: f.status, rid, st: uni, d, items, _loose: loose };
}

/** the file text: one item per line like the importer's output @param {any} c */
export function serialize(c) {
  const { _loose, items, ...head } = c;
  const top = JSON.stringify(head).slice(0, -1);
  const lines = Object.entries(items).map(([id, o]) => JSON.stringify(id) + ":" + JSON.stringify(o));
  return top + ',"items":{\n' + lines.join(",\n") + "\n}}\n";
}

export function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (/\/(th|en|zh)\/[a-z]+\.json$/.test(p)) out.push(p);
  }
  return out.sort();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = process.argv.slice(2), get = n => (a.includes(n) ? a[a.indexOf(n) + 1] : null);
  const src = get("--src") || "deep", out = get("--out");
  if (out && path.resolve(out).startsWith(path.resolve(src) + path.sep)) { console.error("refusing to write inside the source dir"); process.exit(2); }
  const rep = {}; let before = 0, after = 0, loose = 0;
  for (const p of walk(src)) {
    const rel = path.relative(src, p), txt = fs.readFileSync(p, "utf8"), f = JSON.parse(txt), c = compact(f), t = serialize(c);
    if (!same(expand(JSON.parse(t)), f)) { console.error("round trip FAILED " + rel); process.exit(1); }
    const [sys, lang] = rel.split("/"), bk = Buffer.byteLength(txt), ak = Buffer.byteLength(t);
    for (const k of [`lang:${lang}`, `system:${sys}`]) { rep[k] = rep[k] || { before: 0, after: 0 }; rep[k].before += bk; rep[k].after += ak; }
    before += bk; after += ak; loose += c._loose;
    if (out) { fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true }); fs.writeFileSync(path.join(out, rel), t); }
  }
  const res = { before, after, saved: before - after, loose_rows: loose, groups: rep };
  console.log(JSON.stringify(res, null, 1));
}
