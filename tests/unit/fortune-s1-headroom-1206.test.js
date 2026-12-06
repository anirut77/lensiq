"use strict";
// tests/unit/fortune-s1-headroom-1206.test.js — Fortune acceptance sheet (docs/acceptance/fortune-pages.md row S, S1 page weight with
// >= 2 % headroom under the LOCKED budgets of tests/e2e/speed-budget.e2e.mjs). Owner inbox 86 item 1, branch fortune-s2-1206.
// Written BEFORE the product change. On main ade16a4f seven fortune pages had under 2 % headroom (zodiac 1,427 / 1,430 KB, lek7
// 1,414 / 1,420, astro 1,593 / 1,600, iching 1,336 / 1,340, fengshui 1,360 / 1,380, horoscope 1,545 / 1,570, bazi 1,392 / 1,420);
// every one of them loads fortune-ai.js (581,169 bytes, 140,615 of them comments). Budgets are not raised: the comments move word
// for word to docs/FORTUNE-AI-NOTES.md (tools/move-comments.mjs, same method as docs/CONFIG-NOTES.md), the code does not change.
//   H1 fortune-ai.js keeps at most 3 % of its bytes as comments (tool directives and the pointer line included);
//   H2 the notes file exists and holds the moved notes (at least 500 of them, each with its original line);
//   H3 the tool proves "no code changed" on a known input (a comment-only edit keeps the syntax tree, a code edit does not);
//   H4 every page that loads fortune-ai.js names it with one and the same ?v= (the bump reaches every page).
// The kilobytes themselves are measured by the locked S1 test (speed-budget.e2e.mjs), not here.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const acorn = require(path.join(ROOT, "node_modules", "acorn"));
const commentBytes = src => {
  let n = 0;
  acorn.parse(src, { ecmaVersion: "latest", sourceType: "script", onComment: (b, t, s, e) => { n += Buffer.byteLength(src.slice(s, e)); } });
  return n;
};

test("H1 fortune-ai.js: comments are at most 3 % of the file", () => {
  const src = read("fortune-ai.js"), total = Buffer.byteLength(src), c = commentBytes(src);
  assert.ok(c <= total * 0.03, `comments ${c} of ${total} bytes (${(100 * c / total).toFixed(1)} %)`);
});

test("H2 docs/FORTUNE-AI-NOTES.md holds the moved notes with their original lines", () => {
  const md = read("docs/FORTUNE-AI-NOTES.md");
  const notes = md.match(/^## L\d+: /gm) || [];
  assert.ok(notes.length >= 500, "notes: " + notes.length);
  assert.match(md, /fortune-ai\.js/);
  assert.match(read("fortune-ai.js").split("\n").slice(0, 3).join("\n"), /docs\/FORTUNE-AI-NOTES\.md/, "pointer line at the top of fortune-ai.js");
});

test("H3 tools/move-comments.mjs: moving comments keeps the syntax tree; a code change does not", async () => {
  const M = await import(path.join(ROOT, "tools", "move-comments.mjs"));
  const src = "/* head */\n\"use strict\";\nvar a = 1; // one\nfunction f(x) { /* inline */ return x\n/* asi\n */ + a; }\n// tail\n";
  const { out, moved } = M.strip(src);
  assert.equal(M.tree(out), M.tree(src));
  assert.equal(moved.length, 5);
  assert.ok(!/head|one|inline|asi|tail/.test(out), out);
  assert.notEqual(M.tree(src.replace("var a = 1", "var a = 2")), M.tree(src));
  const keep = M.strip("/* eslint-disable no-var */\n/* global LQ */\nvar a = 1;\n").out;
  assert.match(keep, /eslint-disable/); assert.match(keep, /global LQ/);
});

test("H4 every page that loads fortune-ai.js uses one ?v=", () => {
  const vs = new Set(), pages = [];
  for (const f of fs.readdirSync(ROOT).filter(f => f.endsWith(".html"))) {
    for (const m of read(f).matchAll(/fortune-ai\.js\?v=(\d+)/g)) { vs.add(m[1]); pages.push(f); }
  }
  assert.ok(pages.length >= 16, "pages: " + pages.length);
  assert.equal(vs.size, 1, "versions: " + [...vs].join(", "));
});
