#!/usr/bin/env node
// tools/omr-intake-watch.mjs — runs the NUMBERS-ONLY real-sheet measurement (tools/omr-intake.mjs) by itself the minute the
// owner's X-sheet photos land in ~/LENSIQ-field/intake/omr (owner entry 107). Never opens or shows an image, no network:
// every 30 s it lists the folder; a photo set is READY when no photo was added, removed or changed size / time for 10 s
// and KEY.csv has data rows; each ready set (sha256 of every photo + of KEY.csv) is measured ONCE and gives one file
//   ~/LENSIQ-field/intake/omr/RESULT-<utc>.txt
// with counts only: sheets read / refused, rows, silent errors vs KEY.csv, flag rate over all rows and extra flags over the
// non-empty clear rows (<= 10 % line), empty-row flags, per ink (pen / pencil from KEY.csv 'ink' or the SOURCES.csv note),
// and one line per photo: its CODE (the file name only when it is a plain code such as xs-001, otherwise 'h' + 8 hex of
// the name's sha256 — never a person's name, extension or path) + numbers. Temp copies (sips) are deleted at once by
// omr-intake.mjs. The measured sets are remembered in ~/LENSIQ-field/run/omr-intake-watch.json.
// Exit codes (with --once; the watcher itself keeps running): 0 measured, 0 silent · 1 silent rows found · 2 nothing ready
// / nothing to measure · 3 the measurement failed (the RESULT file says FAILED; no number is valid).
//
//   start  ~/bin/omr-watch.sh start     (nohup node tools/omr-intake-watch.mjs, pid in ~/LENSIQ-field/run/omr-watch.pid)
//   stop   ~/bin/omr-watch.sh stop
//   read   ~/bin/omr-watch.sh status    (pid alive? + the newest RESULT-*.txt)
//   node tools/omr-intake-watch.mjs [--dir <intake>] [--state <file.json>] [--once] [--every 30] [--stable 10]
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const PHOTO = /\.(jpe?g|png|heic|tiff?)$/i;
export const isPhoto = name => PHOTO.test(name) && !name.startsWith(".");
/** shown name of one photo: a plain code (letters + optional '-' + digits) as is, anything else as a hash prefix */
export function codeOf(name) {
  const base = String(name).replace(PHOTO, "");
  return /^[A-Za-z]{1,6}-?\d{1,6}$/.test(base) ? base : "h" + createHash("sha256").update(String(name)).digest("hex").slice(0, 8);
}
/** stability: snap = {sig, since}; the signature is every photo's name, size and time */
export function snapshot(prev, files, now) {
  const sig = JSON.stringify(files.map(f => [f.name, f.size, f.mtimeMs]).sort());
  return prev && prev.sig === sig ? prev : { sig, since: now, n: files.length };
}
export const isStable = (snap, now, ms = 10000) => !!snap && snap.n > 0 && now - snap.since >= ms;
export const keyRows = text => String(text).split(/\r?\n/).slice(1).filter(l => l.trim() && !l.trim().startsWith("#") && l.split(",")[0].trim()).length;
export const setHash = items => createHash("sha256").update(JSON.stringify(items.map(i => [i.name, i.sha]).sort())).digest("hex");
export const seen = (state, hash, keyHash) => (state.done || []).some(d => d.set === hash && (keyHash == null || d.key === keyHash));
export function markDone(state, hash, result, keyHash) {
  const done = (state.done || []).filter(d => !(d.set === hash && d.key === keyHash));
  return Object.assign({}, state, { done: done.concat([{ set: hash, key: keyHash, result }]) });
}
const pct = (k, n) => n ? (100 * k / n).toFixed(1) + " %" : "—";
function line(X) {
  const ne = X.clear - X.empty, nf = X.clearFl - X.emptyFl;
  return `sheets ${X.sheets} (refused ${X.refused}), rows ${X.rows}, SILENT ${X.silent}, must-flag rows flagged ${X.ambFl}/${X.amb}, ` +
    `flag rate all rows ${pct(X.flagged, X.rows)} (${X.flagged}/${X.rows}), extra flags non-empty clear rows ${pct(nf, ne)} (${nf}/${ne}) <= 10 %: ${ne && nf / ne <= 0.10 ? "yes" : "no"}, ` +
    `empty rows flagged ${X.emptyFl}/${X.empty}` + (X.unknownKey ? `, key cells not understood ${X.unknownKey}` : "");
}
/** the RESULT text: counts and codes only */
export function formatResult(res, meta) {
  const out = [`OMR real-sheet measurement (numbers only) ${meta.at} · set ${String(meta.set).slice(0, 12)} · exit ${meta.exit}`];
  // no error text: it can carry a file path or name; run `node tools/omr-intake.mjs` by hand to see it
  if (meta.error) { out.push("FAILED — the measurement stopped with an error; no number is valid. Run node tools/omr-intake.mjs to see why."); return out.join("\n") + "\n"; }
  out.push(`photos ${res.photos}, with a KEY.csv row ${res.keyed}`);
  out.push("ALL: " + line(res.all));
  for (const [ink, X] of Object.entries(res.by || {})) out.push(`${ink}: ` + line(X));
  if (res.why && Object.keys(res.why).length) out.push("refused: " + Object.entries(res.why).map(([k, v]) => `${k} ${v}`).join(", "));
  for (const p of res.perPhoto || []) out.push(`  ${codeOf(p.file)} [${p.ink}]${p.why ? " refused " + p.why : ""}: rows ${p.rows}, SILENT ${p.silent}, flagged ${p.flagged}, empty flagged ${p.emptyFl}/${p.empty}`);
  return out.join("\n") + "\n";
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
  const DIR = resolve((arg("--dir") || join(homedir(), "LENSIQ-field", "intake", "omr")).replace(/^~(?=\/)/, homedir()));
  const EVERY = 1000 * +(arg("--every") || 30), STABLE = 1000 * +(arg("--stable") || 10), ONCE = process.argv.includes("--once");
  const STATE = resolve((arg("--state") || join(homedir(), "LENSIQ-field", "run", "omr-intake-watch.json")).replace(/^~(?=\/)/, homedir()));
  const { measure } = await import("./omr-intake.mjs");
  const sha = p => createHash("sha256").update(readFileSync(p)).digest("hex");
  const loadState = () => { try { return JSON.parse(readFileSync(STATE, "utf8")); } catch { return { done: [] }; } };
  let snap = null;
  const tick = () => {
    if (!existsSync(DIR)) return 2;
    const files = readdirSync(DIR).filter(isPhoto).map(name => { const st = statSync(join(DIR, name)); return { name, size: st.size, mtimeMs: st.mtimeMs }; });
    snap = snapshot(snap, files, Date.now());
    const keyPath = join(DIR, "KEY.csv");
    if (!isStable(snap, Date.now(), STABLE) || !existsSync(keyPath) || !keyRows(readFileSync(keyPath, "utf8"))) return 2;
    const set = setHash(files.map(f => ({ name: f.name, sha: sha(join(DIR, f.name)) }))), key = sha(keyPath);
    let state = loadState();
    if (seen(state, set, key)) return 2;
    const at = new Date().toISOString().replace(/\.\d+Z$/, "Z"), file = `RESULT-${at.replace(/[:]/g, "")}.txt`;
    let res = null, exit, error = null;
    try { res = measure(DIR); exit = !res || !res.keyed ? 2 : res.all.silent ? 1 : 0; } catch (e) { error = /** @type {any} */ (e).name || "Error"; exit = 3; }
    writeFileSync(join(DIR, file), formatResult(res, { at, set, exit, error }));
    mkdirSync(dirname(STATE), { recursive: true });
    state = markDone(state, set, file, key); writeFileSync(STATE, JSON.stringify(state, null, 1) + "\n");
    console.log(`${at} measured photo set ${set.slice(0, 12)} -> ${file} (exit ${exit})`);
    return exit;
  };
  if (ONCE) {
    // one look: wait out the stability window once, then measure if ready
    tick(); await new Promise(r => setTimeout(r, STABLE + 200)); process.exit(tick());
  }
  console.log(`omr-intake-watch: watching ${DIR} every ${EVERY / 1000} s (numbers only)`);
  tick(); setInterval(() => { try { tick(); } catch (e) { console.error("omr-intake-watch: " + (/** @type {any} */ (e).message || e)); } }, EVERY);
}
