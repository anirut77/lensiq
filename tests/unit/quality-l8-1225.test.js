"use strict";
// tests/unit/quality-l8-1225.test.js — FIXED TEST SET, lane L8 (owner entry 211: a11y + contrast + layout + speed), on main 2e6cd963.
// Written and locked (~/LENSIQ-field/evals/quality-l8-1225/, evals-locks/quality-l8-1225.sha256) BEFORE the CSS change.
// Measured (~/Desktop/LENSIQ-review/score/l8-quality-sweep.md): on an emulated phone (390 px, 4G, CPU 4x) a list that the page's own
// script fills was 0 px high until that script ran, then pushed the form down (layout shift: insights 0.42, dream 0.16, zodiac 0.12,
// report 0.08, luckycolor 0.07, iching 0.06, booth / photobooth / neuro research notice up to 0.19 of the page's total).
//   Q1 each such container is really empty in the markup, and its page stylesheet reserves its height while it is :empty; the
//      :empty rules set min-height only, so nothing changes once the container is filled
//   Q2 insights: while the script has not yet chosen between "no data" and the dashboard (both hidden), the data card starts below
//      the first screen; the rule needs BOTH to be hidden, and insights-ui.js always shows exactly one of them
//   Q3 text contrast >= 4.5:1: neuro reference links and the "multiple faces" pill, the customers table link button, the signage
//      slide's small line on the shipped blue; relock1 adds the studio anchor dialog's "shoulder" key word (3.68:1 on main)
//   Q4 photobooth: the background tiles are at least 78 px wide, so the longest Thai label is not cut
//   Q5 the change is CSS only: no page of the set asks for one more stylesheet
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const bare = f => read(f).replace(/\/\*[\s\S]*?\*\//g, "");

// page -> [id of the container, stylesheet, selector]
const FILLED = {
  "dream.html": ["drPopular", "dream.css", ".dr-pops:empty"],
  "zodiac.html": ["zdAnimals", "zodiac.css", ".zd-animals:empty"],
  "iching.html": ["icTopics", "iching.css", "#icTopics:empty"],
  "luckycolor.html": ["recBox", "luckycolor.css", ".lc-rec:empty"],
  "report.html": ["rpMode", "report.css", ".rp-mode:empty"],
  "booth.html": ["boothResearch", "booth.css", "#boothResearch:empty"],
  "neuro.html": ["nmResearch", "neuro.css", "#nmResearch:empty"],
  "photobooth.html": ["pbResearch", "photobooth.css", "#pbResearch:empty"]
};

const lum = h => {
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(h[0]) + 0.7152 * f(h[1]) + 0.0722 * f(h[2]);
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** the declarations of the last rule whose selector is exactly sel */
const decl = (css, sel) => {
  const all = [...css.matchAll(new RegExp("(?:^|[{}\\s])" + esc(sel) + "\\{([^}]*)\\}", "g"))];
  assert.ok(all.length, "rule " + sel);
  return all[all.length - 1][1];
};

test("Q1 script-filled containers keep their height while empty; :empty rules set min-height only", () => {
  for (const [page, [id, file, sel]] of Object.entries(FILLED)) {
    const html = read(page), css = bare(file);
    assert.match(html, new RegExp("<(div|p)\\b[^>]*\\bid=\"" + id + "\"[^>]*></\\1>"), page + " #" + id + " is empty in the markup");
    assert.ok(html.includes("href=\"" + file + "?v="), page + " loads " + file);
    const rules = [...css.matchAll(new RegExp(esc(sel) + "\\{([^}]*)\\}", "g"))].map(m => m[1]);
    assert.ok(rules.length >= 2, file + ": " + sel + " has a phone and a desktop height");
    for (const r of rules) assert.match(r, /^min-height:\d+px$/, file + " " + sel + "{" + r + "}");
    // RE-LOCK relock1: report.css already had one :empty rule on main (kept word for word); nothing else may use :empty
    const others = (css.match(/[^{}]*:empty\{[^}]*\}/g) || []).map(r => r.trim()).filter(r => !r.startsWith(sel + "{"));
    assert.deepEqual(others, file === "report.css" ? [".rp-gate:empty{display:none}"] : [], file + ": no other :empty rule");
  }
});

test("Q2 insights: the data card waits below the first screen until the page has chosen what to show", () => {
  const css = bare("insights.css"), html = read("insights.html");
  assert.match(css, /\.iq-empty\[hidden\]~#dash\[hidden\]~\.data\{margin-top:100vh\}/);
  const at = s => { const i = html.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('id="empty" hidden') < at('id="dash" hidden') && at('id="dash" hidden') < at('aria-labelledby="dataTitle"'), "order in the page");
  assert.match(read("insights-ui.js"), /\$\("#empty"\)\.hidden = any; \$\("#dash"\)\.hidden = !any;/, "exactly one of the two is shown");
});

test("Q3 contrast >= 4.5:1", () => {
  const white = [255, 255, 255], hex = d => { const m = /(?:^|;)(?:color|background):(#[0-9a-f]{6})/.exec(d); assert.ok(m, d); return rgb(m[1]); };
  assert.ok(ratio(hex(decl(bare("neuro.css"), ".refs a")), white) >= 4.5, "neuro reference links");
  assert.ok(ratio(hex(decl(bare("neuro.css"), ".pill.multi")), white) >= 4.5, "neuro multiple faces pill (white text)");
  assert.ok(ratio(hex(decl(bare("customers.css"), "td button.link")), white) >= 4.5, "customers table link");
  assert.ok(ratio(hex(decl(bare("studio.css"), ".k-sh")), white) >= 4.5, "studio shoulder key word");
  const op = Number(/opacity:([\d.]+)/.exec(decl(bare("signage.css"), ".slide small"))[1]), blue = rgb("#2563eb");
  assert.ok(ratio(blue.map(v => 255 * op + v * (1 - op)), blue) >= 4.5, "signage small line on the blue slide, opacity " + op);
});

test("Q4 photobooth background tiles are wide enough for their label", () => {
  const m = /\.swatches\{[^}]*minmax\((\d+)px,1fr\)/.exec(bare("photobooth.css"));
  assert.ok(m && Number(m[1]) >= 78, "tile width " + (m && m[1]));
});

test("Q5 CSS only: no extra stylesheet request", () => {
  const want = { "dream.html": 4, "zodiac.html": 4, "iching.html": 4, "luckycolor.html": 4, "insights.html": 2, "neuro.html": 2, "photobooth.html": 2 };
  for (const [p, n] of Object.entries(want)) assert.equal((read(p).match(/<link rel="stylesheet"/g) || []).length, n, p);
});
