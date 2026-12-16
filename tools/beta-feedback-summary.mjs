#!/usr/bin/env node
// tools/beta-feedback-summary.mjs — weekly summary of the tester-link feedback (owner inbox entry 158, approved 2026-12-16).
// Reads an export of the D1 table beta_feedback of lensiq-test (made by the owner / coordinator, see
// docs/BETA-FEEDBACK-RUNBOOK.md "Weekly summary"; this tool never calls Cloudflare) and writes
// ~/Desktop/LENSIQ-review/beta/feedback-YYYY-MM-DD.md: counts per page / section, the 👎 rate, per language, and the top
// themes (fixed keyword groups, TH / EN / ZH). It NEVER copies a comment: only counts. Neither the export nor the summary may
// live inside the repo (refused), so no raw text reaches git.
//   node tools/beta-feedback-summary.mjs --in <export.json> [--date YYYY-MM-DD] [--days 7] [--out-dir <dir>]
//   <export.json>: `wrangler d1 execute ... --json` output ([{results: [...]}]) or a plain array of rows
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_DIR = join(homedir(), "Desktop", "LENSIQ-review", "beta");

/** Fixed theme groups (a comment can count in several). Labels hold no comment text. */
export const THEMES = [
  ["too long / ยาวไป / 太长", /ยาว|too long|lengthy|wordy|太长|太多字/i],
  ["hard to understand / เข้าใจยาก / 难懂", /เข้าใจยาก|อ่านยาก|งง|confus|unclear|hard to (?:read|understand)|难懂|看不懂|不明白/i],
  ["does not fit me / ไม่ตรง / 不准", /ไม่ตรง|ไม่แม่น|not accurate|inaccurate|doesn'?t fit|wrong|不准|不对|不符/i],
  ["wants more detail / อยากได้ละเอียดขึ้น / 想要更详细", /ละเอียด|เพิ่ม|more detail|more about|deeper|更多|详细|具体/i],
  ["too harsh or scary / แรงไป / 太负面", /แรง|น่ากลัว|กลัว|negative|scary|harsh|负面|吓|可怕/i],
  ["work / การงาน / 工作", /งาน|work|career|job|工作|事业/i],
  ["money / การเงิน / 财运", /เงิน|money|financ|财/i],
  ["love / ความรัก / 感情", /รัก|คู่|love|relationship|partner|爱|感情/i],
  ["health / สุขภาพ / 健康", /สุขภาพ|health|健康/i],
  ["language / ภาษา / 语言", /ภาษา|แปล|translat|english|chinese|thai|中文|翻译|语言/i],
  ["slow or broken / ช้า ค้าง / 慢 卡", /ช้า|ค้าง|โหลด|slow|bug|error|crash|broken|慢|卡|错误/i]
];

/** rows from a wrangler --json export or a plain array @param {any} j */
export function rowsFrom(j) {
  if (Array.isArray(j) && j.length && j.every(x => x && typeof x === "object" && Array.isArray(x.results))) return j.flatMap(x => x.results);
  if (Array.isArray(j)) return j;
  if (j && Array.isArray(j.results)) return j.results;
  throw new Error("export: expected an array of rows or wrangler --json output");
}
const pct = (/** @type {number} */ a, /** @type {number} */ b) => (b ? Math.round((a / b) * 100) : 0) + " %";
const cell = (/** @type {any} */ v) => String(v == null ? "" : v).replace(/[|\n\r]/g, " ").slice(0, 40);

/** the Markdown summary (counts only) @param {any[]} rows @param {{date: string}} o */
export function summarise(rows, o) {
  const list = (rows || []).filter(r => r && (r.rating === "up" || r.rating === "down"));
  const down = list.filter(r => r.rating === "down").length, withText = list.filter(r => String(r.text || "").trim()).length;
  /** @type {Map<string, {page: string, section: string, n: number, up: number, down: number}>} */
  const per = new Map();
  /** @type {Map<string, {n: number, down: number}>} */
  const langs = new Map();
  for (const r of list) {
    const k = cell(r.page) + "\u0000" + cell(r.section);
    const p = per.get(k) || { page: cell(r.page), section: cell(r.section), n: 0, up: 0, down: 0 };
    p.n++; p[r.rating === "up" ? "up" : "down"]++; per.set(k, p);
    const l = langs.get(cell(r.lang)) || { n: 0, down: 0 };
    l.n++; if (r.rating === "down") l.down++; langs.set(cell(r.lang), l);
  }
  const themes = THEMES.map(([label, re]) => {
    const hits = list.filter(r => re.test(String(r.text || "")));
    return { label, n: hits.length, down: hits.filter(r => r.rating === "down").length };
  }).filter(t => t.n).sort((a, b) => b.n - a.n || (a.label < b.label ? -1 : 1));
  const other = list.filter(r => String(r.text || "").trim() && !THEMES.some(([, re]) => re.test(String(r.text)))).length;
  const out = [
    `# LENSIQ beta feedback — summary ${o.date}`,
    "",
    "Source: D1 table beta_feedback of lensiq-test (tester link ?beta=1, owner inbox 158). Counts only: no comment text is copied here.",
    "",
    `Total ${list.length} · 👍 ${list.length - down} · 👎 ${down} · 👎 rate ${pct(down, list.length)} · with a comment ${withText}`,
    "",
    "## Per page / section",
    "",
    "| page | section | total | 👍 | 👎 | 👎 rate |",
    "|---|---|---|---|---|---|",
    ...[...per.values()].sort((a, b) => b.n - a.n || (a.page + a.section < b.page + b.section ? -1 : 1))
      .map(p => `| ${p.page} | ${p.section} | ${p.n} | ${p.up} | ${p.down} | ${pct(p.down, p.n)} |`),
    "",
    "## Per language",
    "",
    "| lang | total | 👎 rate |",
    "|---|---|---|",
    ...[...langs.entries()].sort().map(([l, v]) => `| ${l} | ${v.n} | ${pct(v.down, v.n)} |`),
    "",
    "## Top themes in comments (fixed keyword groups; a comment can count in several)",
    "",
    "| theme | comments | of which 👎 |",
    "|---|---|---|",
    ...themes.map(t => `| ${t.label} | ${t.n} | ${t.down} |`),
    `| no group matched | ${other} | — |`,
    ""
  ];
  return out.join("\n");
}

const inRepo = (/** @type {string} */ p) => {
  let r = resolve(p);
  try { r = realpathSync(r); } catch { /* not there yet */ }
  const repo = realpathSync(REPO);
  return r === repo || r.startsWith(repo + sep);
};
/** output file for a date; never inside the repo @param {string} dir @param {string} date */
export function outPath(dir, date) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) throw new Error("date must be YYYY-MM-DD");
  if (inRepo(dir)) throw new Error("refusing to write the summary inside the repo (no feedback text or counts in git)");
  return join(resolve(dir), "feedback-" + date + ".md");
}

function main(/** @type {string[]} */ a) {
  const arg = (/** @type {string} */ k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  const file = arg("--in");
  if (!file) { console.error("usage: node tools/beta-feedback-summary.mjs --in <export.json> [--date YYYY-MM-DD] [--days 7] [--out-dir <dir>]"); return 2; }
  if (inRepo(file)) { console.error("refused: keep the export outside the repo"); return 1; }
  const date = arg("--date") || new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  let rows = rowsFrom(JSON.parse(readFileSync(resolve(file), "utf8")));
  const days = Number(arg("--days") || 0);
  if (days > 0) { const from = Date.parse(date + "T23:59:59+07:00") / 1000 - days * 86400; rows = rows.filter(r => !(Number(r.created_at) < from)); }
  const out = outPath(arg("--out-dir") || DEFAULT_DIR, date);
  if (!existsSync(dirname(out))) mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, summarise(rows, { date }));
  console.log("written " + out + " (" + rows.length + " row(s); counts only)");
  return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
