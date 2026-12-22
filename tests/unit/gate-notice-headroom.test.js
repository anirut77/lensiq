"use strict";
// tests/unit/gate-notice-headroom.test.js — S1 headroom for gate-notice.html (slot S4, branch headroom-gate-1208). Written and locked
// (evals-locks/headroom-gate-1208.sha256) BEFORE the page changes. gate-notice.html was at 308 / 320 KB, 18 / 18 requests (3.8 %, no spare
// request). The speed-budget numbers stay; the page gets headroom by NOT requesting gate.css: its rules that gate-notice.html can use are
// inline (the same method parking.html / village.html use, tests/unit/gate-first-paint.test.js). What the page shows is guarded by the
// locked tests/e2e/gate-notice-snapshot.e2e.mjs (computed style of every element, 390 / 1024 px, print).
//   H1 no gate.css request on gate-notice.html; one inline <style> in <head> replaces it, at the same place
//   H2 every rule of the inline style is a rule of gate.css, verbatim (selector and body; inside the same @media for media rules): nothing invented
//   H3 the inline style is at most 4000 bytes, and keeps the print rules (body.gk-printing ...) and the .gn- rules the page uses
//   H4 gate.css itself is unchanged (parking.html / village.html carry it whole, inline and verbatim; gate.html a part)
//   H5 the script tags, their order and their ?v are those of main 9c85623a (no script changed)
// RE-LOCK relock-1214s (2026-12-13, branch small-1214, owner entry 111 approved the bump, parked 56): H5's nav.js ?v 46 -> 47 only
// (nav.js bytes unchanged; the site-wide nav.js ?v bump refreshes lensiq-i18n.js, which nav.js fetches with its own ?v). Nothing else.
// RE-LOCK relock11 (2026-12-17, slot S38 beta-s38b-1217 on main 4902e29d, OWNER-APPROVED entries 158 / 159 / 164 / 167 and 132 item 5
// ?v relocks): H5's lensiq-config.js ?v 32 -> 33 only (the config gets the tester-link block; the site-wide ?v bump makes testers fetch it). Nothing else.
// RE-LOCK relock12 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entries 162 / 163 /
//   164 ("Build fortune-deep.js behind a new OFF switch, beta turns it on") / 170 item 3, and 132 item 5 (?v and similar pins
//   take labelled relocks); ~/LENSIQ-field/evals/headroom-gate-1208/relock12/):
//   H5: lensiq-config.js ?v 33 -> 34 only (the config gets the LENSIQ_FORTUNE_DEEP default-false line and its beta-only loader;
//   the site-wide ?v bump makes testers fetch it). Nothing else.
// RE-LOCK relock13 (2026-12-19, slot S42i deep-s42i-1219 on main ddf09a84, OWNER-APPROVED: owner inbox entries 176 / 181 ("wire the systems
//   with the S42b pattern") and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/headroom-gate-1208/relock13/):
// H5:
//   ?v only: the lensiq-config.js tag is ?v=35 (was ?v=34; its beta-only deep loader names 9 more reading pages).
//   No other tag, no assertion changed.
// RE-LOCK relock14 (2026-12-19, slot S42n deep-s42n-1219 on main 3a080366, OWNER-APPROVED: owner inbox entry 183 (fortune-ai.js in beta on
//   luckycolor / planner, both wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/headroom-gate-1208/relock14/):
// H5:
//   ?v only: the lensiq-config.js tag is ?v=36 (was ?v=35). No other tag, no assertion changed.
// RE-LOCK relock15 (2026-12-19, slot S42o deep-s42o-1219 on main ca9edb63, OWNER-APPROVED: owner inbox entry 183 (phase 2: compat and pet
//   wired) and 132 item 5 (pins take labelled relocks); ~/LENSIQ-field/evals/headroom-gate-1208/relock15/): H5: ?v only: the
//   lensiq-config.js tag is ?v=37 (was ?v=36). No other tag, no assertion changed.
// RE-LOCK relock16 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/headroom-gate-1208/relock16/): H5 ?v only: the lensiq-config.js tag is ?v=38 (was ?v=37). No other tag, no
//   assertion changed.
// RE-LOCK relock17 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows wired on compat.html; ~/LENSIQ-field/evals/headroom-gate-1208/relock17/): H5 ?v only: the lensiq-config.js tag is
//   ?v=39 (was ?v=38). No other tag, no assertion changed.
// RE-LOCK relock18 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, OWNER APPROVED owner entry 195 (2026-12-21): EN / ZH deep rows for astro /
//   iching / compat / compatn under ?beta=1; ~/LENSIQ-field/evals/headroom-gate-1208/relock18/): H5 ?v only: the lensiq-config.js tag is ?v=40
//   (was ?v=39). No other tag, no assertion changed.
// RE-LOCK relock19 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: dream EN / ZH deep rows under ?beta=1
//   + fix9; ~/LENSIQ-field/evals/headroom-gate-1208/relock19/): H5 ?v only: the lensiq-config.js tag is ?v=41 (was ?v=40). No other tag, no
//   assertion changed.
// RE-LOCK relock20 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/headroom-gate-1208/relock20/): H5 ?v only: the lensiq-config.js tag is ?v=42 (was ?v=41). No other tag, no assertion
//   changed.
// RE-LOCK relock21 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/headroom-gate-1208/relock21/): H5 ?v only: the lensiq-config.js tag
//   is ?v=43 (was ?v=42). No other tag, no assertion changed.
// RE-LOCK relock22 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/headroom-gate-1208/relock22/): H5
//   lensiq-config.js?v=43 -> ?v=44 (pin only). Nothing loosened.
// RE-LOCK relock23 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/headroom-gate-1208/relock23/): H5
//   lensiq-config.js?v=44 -> ?v=45 (pin only). Nothing loosened.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const html = read("gate-notice.html");
const css = read("gate.css");

function blocks(s) {
  const out = []; let i = 0;
  while (i < s.length) {
    while (i < s.length && /\s/.test(s[i])) i++;
    if (i >= s.length) break;
    const j = s.indexOf("{", i); let d = 1, k = j + 1;
    while (d) { const c = s[k++]; d += (c === "{") - (c === "}"); }
    out.push([s.slice(i, j).trim(), s.slice(j + 1, k - 1)]); i = k;
  }
  return out;
}
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "");
const flat = s => {
  const m = new Set();
  for (const [sel, body] of blocks(strip(s))) {
    if (sel.startsWith("@media")) for (const [a, b] of blocks(body)) m.add(sel + "|" + a + "{" + b + "}");
    else m.add("|" + sel + "{" + body + "}");
  }
  return m;
};
const inline = () => { const m = /<style>\n?([\s\S]*?)<\/style>/.exec(html.slice(0, html.indexOf("</head>"))); return m ? m[1] : null; };

test("H1 no gate.css request; an inline style takes its place after styles.css", () => {
  assert.ok(!/<link[^>]+gate\.css/.test(html), "no gate.css link");
  assert.ok(!/preload[^>]+gate\.css/.test(html));
  const st = inline(); assert.ok(st, "inline <style> in <head>");
  assert.ok(html.indexOf('href="styles.css?v=24"') < html.indexOf("<style>"), "after styles.css");
  assert.equal((html.match(/<style>/g) || []).length, 1);
});
test("H2 every inline rule is a verbatim rule of gate.css", () => {
  const all = flat(css), mine = flat(inline());
  assert.ok(mine.size >= 10);
  for (const r of mine) assert.ok(all.has(r), "not in gate.css: " + r.slice(0, 80));
});
test("H3 small, and keeps the print and notice rules", () => {
  const st = inline();
  assert.ok(Buffer.byteLength(st) <= 4000, "inline style " + Buffer.byteLength(st) + " bytes");
  assert.match(st, /body\.gk-printing \*\{visibility:hidden\}/);
  assert.match(st, /\.gk-print-on/);
  assert.match(st, /\.gn-/);
});
test("H4 gate.css is unchanged", () => {
  assert.equal(crypto.createHash("sha256").update(css).digest("hex"), "a183a0469f7d5d51ff4b64d0ca6474ef58d5dd7d7d7fa5246eea1bf5274b884f");
});
test("H5 script tags and ?v as on main", () => {
  const tags = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
  assert.deepEqual(tags, ["lensiq-busy.js?v=5", "nav.js?v=47", "i18n/zh-gate.js?v=8", "gate-notice.js?v=2", "lensiq-config.js?v=45"]);
});
