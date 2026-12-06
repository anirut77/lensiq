#!/usr/bin/env node
// tools/move-comments.mjs — page weight (docs/SPEED.md S1, README rule "keep 2 % headroom"): move the comments of one page
// script word for word to a notes file in docs/, so every page that loads the script carries fewer bytes. Same method as
// docs/CONFIG-NOTES.md (lensiq-config.js, 2026-11-19). No code changes: the script must parse to the same syntax tree
// (acorn, positions dropped) before and after, which this tool checks itself and refuses to write otherwise.
// Kept in place: tool directives (eslint, global, @ts-, sourceMappingURL) and one header line pointing to the notes file.
//   node tools/move-comments.mjs <file.js> <docs/NOTES.md> [--title "text"]   write both files (notes: appended by original line)
//   node tools/move-comments.mjs --same <a.js> <b.js>                          exit 0 when a and b parse to the same tree
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const acorn = createRequire(import.meta.url)(resolve(repo, "node_modules", "acorn"));
const OPTS = { ecmaVersion: "latest", sourceType: "script", allowHashBang: true, allowReturnOutsideFunction: false };
const KEEP = /^\s*(eslint[\s-]|global\s|globals\s|@ts-|# sourceMappingURL|jshint|istanbul)/;

/** syntax tree with positions dropped, as JSON @param {string} src */
export function tree(src) {
  const ast = acorn.parse(src, OPTS);
  return JSON.stringify(ast, (k, v) => (k === "start" || k === "end" || k === "loc" || k === "range" || k === "raw" ? undefined : v));
}

/** @param {string} src @returns {{ out: string, moved: { line: number, text: string, next: string }[] }} */
export function strip(src) {
  /** @type {{ block: boolean, text: string, start: number, end: number }[]} */
  const cs = [];
  acorn.parse(src, { ...OPTS, onComment: (block, text, start, end) => cs.push({ block, text, start, end }) });
  const moved = [];
  let out = "", at = 0;
  const lineOf = i => src.slice(0, i).split("\n").length;
  for (const c of cs) {
    if (KEEP.test(c.text)) continue;
    const ls = src.lastIndexOf("\n", c.start - 1) + 1; // start of the comment's first line
    let le = src.indexOf("\n", c.end); if (le < 0) le = src.length; // end of its last line (the "\n" itself not included)
    const before = src.slice(Math.max(ls, at), c.start), after = src.slice(c.end, le);
    const nextCode = (() => { const r = src.slice(le + 1).split("\n").find(l => l.trim() && !/^\s*(\/\/|\/\*|\*)/.test(l)); return (r || "").trim().slice(0, 100); })();
    moved.push({ line: lineOf(c.start), text: src.slice(c.start, c.end), next: /\S/.test(before) ? before.trim().slice(0, 100) : nextCode });
    if (!/\S/.test(before) && !/\S/.test(after) && ls >= at) { // the comment fills its lines: drop them with their "\n"
      out += src.slice(at, ls); at = Math.min(le + 1, src.length);
    } else if (!/\S/.test(after)) { // trailing comment: drop it and the spaces before it
      out += src.slice(at, c.start).replace(/[ \t]+$/, ""); at = c.end;
    } else { // between tokens: keep a separator (a newline when the comment held one, for ASI)
      out += src.slice(at, c.start) + (c.text.includes("\n") ? "\n" : " "); at = c.end;
    }
  }
  out += src.slice(at);
  return { out, moved };
}

function main() {
  const a = process.argv.slice(2);
  if (a[0] === "--same") {
    const same = tree(readFileSync(a[1], "utf8")) === tree(readFileSync(a[2], "utf8"));
    console.log(same ? "same syntax tree" : "DIFFERENT syntax tree");
    process.exit(same ? 0 : 1);
  }
  const [file, notes] = a, ti = a.indexOf("--title"), title = ti > 0 ? a[ti + 1] : file;
  const src = readFileSync(resolve(repo, file), "utf8");
  const { out: body, moved } = strip(src);
  const nl = body.indexOf("\n");
  const header = `// ${file}: comments are in ${notes} (moved word for word for page weight, S1; no code changed)\n`;
  const out = body.startsWith("#!") || body.startsWith('"use strict"') ? body.slice(0, nl + 1) + header + body.slice(nl + 1) : header + body;
  if (tree(src) !== tree(out)) throw new Error("syntax tree changed: nothing written");
  const md = [`# ${title}`, "",
    `The comments of \`${file}\` moved here word for word (tools/move-comments.mjs) so that every page that loads the file carries`,
    `${Buffer.byteLength(src) - Buffer.byteLength(out)} bytes less (docs/SPEED.md, S1 headroom). No code changed: the file parses to the same syntax tree`,
    "before and after (acorn, positions dropped; the tool refuses to write otherwise). Each note gives its line in the file before the",
    "move and the code it describes (the code on the same line, or the next code line). New notes for the file go here too.", ""];
  for (const m of moved) md.push(`## L${m.line}: \`${m.next.replace(/`/g, "'")}\``, "", "```js", m.text, "```", "");
  writeFileSync(resolve(repo, file), out);
  writeFileSync(resolve(repo, notes), md.join("\n"));
  console.log(`${file}: ${Buffer.byteLength(src)} -> ${Buffer.byteLength(out)} bytes; ${moved.length} comments -> ${notes}; same syntax tree`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
