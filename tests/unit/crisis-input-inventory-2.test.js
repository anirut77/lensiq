// tests/unit/crisis-input-inventory-2.test.js — FIXED TEST SET "crisis-net-hotfix" ROUND 2 (locked 2026-11-17 before the round-2 fix).
// Owner order 2026-11-16 (c): every free-text input on a fortune page is covered. The round-1 test
// (crisis-input-inventory.test.js) scans each page's HTML and the scripts the page loads with a <script> tag; it does not see
// scripts that nav.js injects (lensiq-report.js: the "Report a problem with this reading" dialog has a free-text note and an
// editable preview; review of 5061f53). This test scans every script nav.js injects on fortune pages and fails when one of
// them creates a free-text field (textarea, or input with no type / text / search / tel / email / url) without a phrase row
// in tests/e2e/crisis-net-hotfix-inventory.json naming that script in "dynamic" and a covering test in "covered_by", or when
// that row is missing from docs/CRISIS-INPUT-INVENTORY.md.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const INV = JSON.parse(fs.readFileSync(path.join(ROOT, "tests/e2e/crisis-net-hotfix-inventory.json"), "utf8"));
const DOC = fs.readFileSync(path.join(ROOT, "docs/CRISIS-INPUT-INVENTORY.md"), "utf8");
const FREE = /^(?:text|search|tel|email|url|textarea)$/;

/** script files nav.js injects (every "<name>.js?v=" string literal in nav.js) */
function injected() {
  const nav = fs.readFileSync(path.join(ROOT, "nav.js"), "utf8");
  return [...new Set([...nav.matchAll(/["']([\w-]+\.js)\?v=\d+["']/g)].map(m => m[1]))].filter(f => fs.existsSync(path.join(ROOT, f)));
}
// RE-LOCK relock1 (owner entry 167, 2026-12-17, OWNER-APPROVED; Fable point 136; ~/LENSIQ-field/evals/crisis-net-hotfix-r2/relock1/), STRICTER:
// fields created through a helper are seen too: h("textarea", ...),
// el("input", { type: "text" }, ...) and the like (any call whose first argument is "textarea" or "input", other than DOM
// lookups ($ / $$ / qs / qsa / find are query helpers here), events and string / collection methods). A textarea always counts;
// an input counts when its type (set in the call, or as v.type = "..." on the variable it is assigned to, within 400 characters)
// is free text or never set. id / class / name are read from the call's own arguments.
const NOT_MAKERS = new RegExp("^(?:createElement|querySelector|querySelectorAll|closest|matches|getElementsByTagName|addEventListener|" +
  "removeEventListener|dispatchEvent|Event|CustomEvent|InputEvent|\\$|\\$\\$|qs|qsa|query|find|findAll|includes|indexOf|startsWith|" +
  "endsWith|test|push|has|get|set|add|log|warn|error)$");
/** the argument text of the call whose "(" is at src[i] (up to its closing parenthesis; strings skipped) */
function callArgs(src, i) {
  let depth = 0, q = "";
  for (let j = i; j < src.length && j < i + 4000; j++) {
    const c = src[j];
    if (q) { if (c === "\\") j++; else if (c === q) q = ""; continue; }
    if (c === '"' || c === "'" || c === "`") q = c;
    else if (c === "(") depth++;
    else if (c === ")" && --depth === 0) return src.slice(i + 1, j);
  }
  return src.slice(i + 1, i + 400);
}
/** free-text fields created through a helper call: [{type, id, cls, name, script, helper}] */
function helperMade(src) {
  const out = [];
  for (const m of src.matchAll(/(?<![\w$])([A-Za-z_$][\w$]*)\(\s*["'](textarea|input)["']/g)) {
    if (NOT_MAKERS.test(m[1])) continue;
    const args = callArgs(src, m.index + m[1].length);
    const pick = k => (args.match(new RegExp("[\"'{,\\s]" + k + "[\"']?\\s*[:=]\\s*[\"']([\\w-]+)[\"']")) || [])[1] || "";
    const v = (src.slice(Math.max(0, m.index - 160), m.index).match(/([\w$]+)\s*=\s*(?:\/\*\*?[^*]*\*\/\s*)?\(*\s*$/) || [])[1];
    const later = v ? (src.slice(m.index, m.index + 400).match(new RegExp("\\b" + v.replace(/\$/g, "\\$") + "\\.type\\s*=\\s*[\"'](\\w+)[\"']")) || [])[1] : "";
    const type = m[2] === "textarea" ? "textarea" : (pick("type") || later || "text").toLowerCase();
    if (FREE.test(type)) out.push({ type, id: pick("id"), cls: pick("className") || pick("class"), name: pick("name"), script: true, helper: m[1] });
  }
  return out;
}
/** free-text fields a script creates: createElement("textarea"), or createElement("input") whose type (set anywhere in the
 *  statement chain on the same variable) is free-text or never set */
function created(src) {
  const out = [];
  for (const m of src.matchAll(/(?:var|let|const)?\s*([\w$]+)\s*=\s*[\w$.]*createElement\(\s*["'](input|textarea)["']\s*\)/g)) {
    const v = m[1];
    if (m[2] === "textarea") { out.push({ v, type: "textarea" }); continue; }
    const rest = src.slice(m.index, m.index + 400);
    const t = (rest.match(new RegExp("\\b" + v.replace(/\$/g, "\\$") + "\\.type\\s*=\\s*[\"'](\\w+)[\"']")) || [])[1] || "text";
    if (FREE.test(t)) out.push({ v, type: t });
  }
  for (const f of helperMade(src)) out.push({ v: f.helper + "()", type: f.type });
  return out;
}

test("nav.js injects lensiq-report.js on fortune pages (the scan below sees it)", () => {
  assert.ok(injected().includes("lensiq-report.js"), injected().join(", "));
});

test("every free-text field created by a script nav.js injects has a covered phrase row (dynamic names the script)", () => {
  const miss = [];
  for (const f of injected()) {
    const fields = created(fs.readFileSync(path.join(ROOT, f), "utf8"));
    if (!fields.length) continue;
    const rows = INV.inputs.filter(r => r.phrase && r.dynamic && r.dynamic.includes(f));
    if (!rows.length) miss.push(f + ": " + fields.map(x => x.type + " " + x.v).join(", ") + " (no phrase row)");
    for (const r of rows) {
      if (!r.covered_by) miss.push(f + " " + r.sel + ": no covered_by");
      if (!DOC.includes("`" + r.sel + "`")) miss.push(f + " " + r.sel + ": not in docs/CRISIS-INPUT-INVENTORY.md");
    }
  }
  assert.deepEqual(miss, []);
});

test("the report dialog's note and preview are listed (lensiq-report.js creates 2 textareas)", () => {
  const src = fs.readFileSync(path.join(ROOT, "lensiq-report.js"), "utf8");
  assert.equal(created(src).filter(x => x.type === "textarea").length, 2);
  const row = INV.inputs.find(r => r.phrase && r.dynamic && r.dynamic.includes("lensiq-report.js"));
  assert.ok(row && /crisis-net-hotfix-e\.e2e\.mjs/.test(row.covered_by || ""), "row covered by the locked e2e E4");
});

// RE-LOCK relock1 (owner entry 167, 2026-12-17; Fable point 136), stricter: scripts that a fortune page's own scripts load at run time
// ("x.js" / "x.js?v=N" string literals, e.g. lensiq-config.js loading lensiq-beta.js in beta) are scanned the same way, and a
// helper-created field counts (helperMade above).
/** scripts a fortune page's <script src> files name as "x.js" / "x.js?v=N" literals (loaded at run time), plus nav.js's */
function loadedAtRunTime() {
  const seen = new Set();
  for (const p of INV.pages) {
    const html = fs.readFileSync(path.join(ROOT, p + ".html"), "utf8");
    for (const m of html.matchAll(/<script[^>]*\ssrc="([^"?]+)/g)) {
      const own = path.join(ROOT, m[1]);
      if (/^https?:|^vendor\//.test(m[1]) || !fs.existsSync(own)) continue;
      for (const l of fs.readFileSync(own, "utf8").matchAll(/["']([\w-]+\.js)(?:\?v=\d+)?["']/g)) if (fs.existsSync(path.join(ROOT, l[1]))) seen.add(l[1]);
    }
  }
  return [...seen];
}

test("every free-text field created by a script loaded at run time by a fortune page's scripts has a covered phrase row", () => {
  const miss = [];
  for (const f of loadedAtRunTime()) {
    const fields = created(fs.readFileSync(path.join(ROOT, f), "utf8"));
    if (!fields.length) continue;
    const rows = INV.inputs.filter(r => r.phrase && r.dynamic && r.dynamic.includes(f));
    if (!rows.length) miss.push(f + ": " + fields.map(x => x.type + " " + x.v).join(", ") + " (no phrase row)");
    for (const r of rows) {
      if (!r.covered_by) miss.push(f + " " + r.sel + ": no covered_by");
      if (!DOC.includes("`" + r.sel + "`")) miss.push(f + " " + r.sel + ": not in docs/CRISIS-INPUT-INVENTORY.md");
    }
  }
  assert.deepEqual(miss, []);
});

test("the scan sees lensiq-beta.js (loaded by lensiq-config.js) and a helper-created textarea", () => {
  assert.ok(loadedAtRunTime().includes("lensiq-beta.js"), "lensiq-beta.js not reached");
  assert.equal(created('var n = h("textarea", { className: "x" }); var c = el("input", { type: "checkbox" }); q.closest("textarea");').length, 1);
});
