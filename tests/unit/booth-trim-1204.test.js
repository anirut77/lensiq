"use strict";
// tests/unit/booth-trim-1204.test.js — speed budget guard (owner rule: a budget is never raised). The booth work (entry 54 + idle) added
// bytes to files that the seven tight pages load (zodiac.html sat at 1431 KB > 1430 KB). Every file those pages load that the booth
// work touched must be no larger than on main 1c2d7355, and zodiac keeps at least ~1 KB of real headroom (fortune-ai.js carries it).
// Sizes are bytes of the file as served (python http.server, no compression). Trims are comment / whitespace only.
const test = require("node:test");
const assert = require("node:assert/strict");
const { statSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const MAIN = { // bytes on main 1c2d7355
  "fortune-ai.js": 583761, "lensiq-report.js": 21926, "fortune-kit.js": 28220, "horoscope.js": 153181,
  "fengshui.js": 90017, "iching.js": 32709, "astro.js": 44919, "zodiac.js": 41663
};
const MARGIN = { "fortune-ai.js": 1200 }; // zodiac.html loads fortune-ai.js, lensiq-report.js, fortune-kit.js, zodiac.js: >= 1 KB headroom in total

for (const [f, main] of Object.entries(MAIN)) {
  test(`${f}: no larger than main (${main} B) minus ${MARGIN[f] || 0} B`, () => {
    const size = statSync(join(ROOT, f)).size;
    assert.ok(size <= main - (MARGIN[f] || 0), `${f}: ${size} B > ${main - (MARGIN[f] || 0)} B (net ${size - main >= 0 ? "+" : ""}${size - main} vs main)`);
  });
}
