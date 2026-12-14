"use strict";
// tests/unit/a11y-s30-1215.test.js — slot S30 (owner inbox entries 143-145): the one hunk kept from the Codex branch
// codex/a11y-mediums-1214 after a hunk-by-hunk review (the rest were rejected: not a WCAG failure, a no-op, or a regression).
// Written and locked BEFORE the code (~/LENSIQ-field/evals/a11y-s30-1215/). Unit tests only (no new e2e file).
// On origin/main 800e57b6: M1, M2 and M3 fail; M4 passes there and must keep passing.
//   M1 tarot.css, prefers-reduced-motion: reduce — every keyframe animation the tarot page runs (deck riffle, card landing,
//      siamsee cup shake, stick jig, stick fall) is switched off with animation:none!important. tarot.js already skips the
//      riffle / landing classes when reduced, but the siamsee cup still shakes for its shortened wait and the stick-fall
//      (0.9 s translate + rotate) still played in full.
//   M2 no gaps: every rule of tarot.css that starts a keyframe animation outside the reduced-motion block has each of its
//      selectors (":nth-child(...)" dropped) listed in a reduced-motion rule that sets animation:none!important.
//   M3 cache: tarot.html loads tarot.css exactly once, at ?v=6 (was ?v=5), so returning visitors get the new rule.
//   M4 layout unchanged: the reduced-motion block of tarot.css sets only transition / animation (no size, position,
//      display, colour or text), and .tc-in / .fcard keep transition:none!important.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const CSS = read("tarot.css").replace(/\/\*[\s\S]*?\*\//g, "");

/** the bodies of every @media(prefers-reduced-motion:reduce){...} block (one nesting level) */
function rmBlocks(css) {
  const out = [];
  const re = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{/g;
  let m;
  while ((m = re.exec(css))) {
    let depth = 1, i = re.lastIndex;
    while (i < css.length && depth > 0) { if (css[i] === "{") depth++; else if (css[i] === "}") depth--; i++; }
    out.push({ start: m.index, end: i, body: css.slice(re.lastIndex, i - 1) });
  }
  return out;
}
/** flat rules "selectors{decls}" of a block body */
function rules(body) {
  return [...body.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(x => ({
    sels: x[1].split(",").map(s => s.trim().replace(/\s+/g, " ")).filter(Boolean),
    decls: x[2].split(";").map(d => d.trim()).filter(Boolean).map(d => {
      const i = d.indexOf(":");
      return [d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).trim().replace(/\s+/g, "")];
    })
  }));
}
const RM = rmBlocks(CSS);
const RM_RULES = RM.flatMap(b => rules(b.body));
const offIn = (sel, prop) => RM_RULES.some(r => r.sels.includes(sel) && r.decls.some(([p, v]) => p === prop && v === "none!important"));

test("M1 reduced motion stops the tarot / siamsee keyframe animations", () => {
  assert.ok(RM.length >= 1, "tarot.css has a prefers-reduced-motion: reduce block");
  for (const sel of [".tr-deck.go i", ".slot .tcard.land", ".ss-cup.shaking", ".ss-cup.shaking .ss-sticks", ".ss-fall"]) {
    assert.ok(offIn(sel, "animation"), sel + " gets animation:none!important under reduced motion");
  }
});

test("M2 every animation rule of tarot.css is covered by the reduced-motion block", () => {
  let outside = CSS;
  for (const b of RM.slice().reverse()) outside = outside.slice(0, b.start) + outside.slice(b.end);
  outside = outside.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  outside = outside.replace(/@media[^{]*\{/g, "");
  const animated = rules(outside).filter(r => r.decls.some(([p, v]) => (p === "animation" || p === "animation-name") && !/^none/.test(v)));
  assert.ok(animated.length >= 5, "the riffle / land / shake / jig / fall rules are found (" + animated.length + ")");
  for (const r of animated) {
    for (const s of r.sels) {
      const base = s.replace(/:nth-child\([^)]*\)/g, "");
      assert.ok(offIn(base, "animation"), "'" + s + "' animates but '" + base + "' is not set to animation:none!important under reduced motion");
    }
  }
});

test("M3 tarot.html loads tarot.css once, at ?v=6", () => {
  const html = read("tarot.html");
  const refs = [...html.matchAll(/tarot\.css(\?v=\d+)?/g)].map(x => x[0]);
  assert.deepEqual(refs, ["tarot.css?v=6"], "one tarot.css link, cache-bumped from ?v=5");
});

test("M4 the reduced-motion block changes motion only; .tc-in / .fcard keep transition:none", () => {
  for (const r of RM_RULES) {
    for (const [p] of r.decls) assert.ok(/^(transition|animation)(-[a-z-]+)?$/.test(p), "only motion properties in the reduced-motion block, got '" + p + "'");
  }
  for (const sel of [".tc-in", ".fcard"]) assert.ok(offIn(sel, "transition"), sel + " keeps transition:none!important");
});
