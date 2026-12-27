// RE-LOCK relock8 (2026-12-18, slot S38d, branch beta-s38d-1218 on main e31c0980, OWNER-APPROVED: owner inbox entries 158 / 159 / 167 / 173,
//   parked 141 option (a); ~/LENSIQ-field/evals/beta-s38-1216/relock8/). Runbook section 3 applied: W1 now requires exactly one
//   BETA_FEEDBACK = "test" line and the one route entry, both inside [env.test.vars], none in the customer template, and production
//   BETA_FEEDBACK = "off" with no route (the switch behaviour checks are unchanged). W10 now also requires the committed wrangler.toml
//   to be exactly the tool's output from the pre-enable list and the tool to be a no-op on it; every other W10 check unchanged.
"use strict";
// tests/unit/beta-s38-1216.test.js — slot S38, owner inbox entry 158 (approved 2026-12-16): the public tester link ?beta=1 and
// the anonymous beta feedback. FIXED TEST SET written and locked (~/LENSIQ-field/evals/beta-s38-1216/,
// evals-locks/beta-s38-1216.sha256) BEFORE any product code. Browser half: tests/e2e/beta-s38-1216.e2e.mjs.
// Synthetic data only; in-memory D1; no network; nothing deployed.
//   C1 lensiq-config.js: every default stays false; without the flag nothing is stored, created or loaded
//   C2 ?beta=1 stores "lq-beta" for this browser and turns on EXACTLY: LENSIQ_UX_ON, FORTUNE_PAID, FORTUNE_PLAN, FORTUNE_PERIOD,
//      FORTUNE_CAUTIONS, FORTUNE_CAUTIONS_CN_WEST, FORTUNE_SOURCES, COMPAT_V2, PALM_V2, FACEREAD_TIER1, PET_ZODIAC (+ LENSIQ_BETA);
//      every other window value is the same as without the flag (no dev mode, AI chat, หมอฮู้, ฝากใจ, payments, B2B, drafts)
//   C3 the flag persists per browser; ?beta=0 clears it; blocked storage = off; ?betax=1 is not the flag
//   C4 never on a kiosk / booth load, never in a customer bundle (operator lock of tools/build-site.mjs --customer)
//   C5 on: lensiq-config.js loads lensiq-beta.js?v=1 once, on the fortune reading pages only; off: never
//   C6 fortune-paid.js in beta: nothing locked, no offer, no price ladder, no pre-payment preview; out of beta unchanged
//   C7 the feedback payload is EXACTLY page, section, rating, text, lang, version, ts; nothing else even when more is handed in;
//      text <= 300 characters, phone / e-mail shapes removed on the device too
//   C8 words TH / EN / ZH: same keys, EN / ZH without Thai; the owner's TH hint, notice and badge word for word; no price
//   C9 lensiq-beta.js reads nothing personal: no reading facts, nickname, birth data, photo, canvas, device / browser details;
//      one network call (POST, credentials omitted); hidden in the crisis / calm state
//   W1 Worker: POST /v1/beta/feedback is off unless BETA_FEEDBACK = "test" (404 before D1); the committed wrangler.toml does
//      not switch it on (prepared, not applied)
//   W2 on: a valid payload is stored with exactly the payload columns + id + created_at; no IP, caller hash or user agent
//   W3 unknown or personal fields are refused (400) and nothing is stored
//   W4 invalid values are refused (400)
//   W5 phone / e-mail shapes are removed server-side before storing
//   W6 rate limits: per caller per hour, and a Bangkok-day total; another caller is not blocked by the first
//   W7 origin required (403 without / with a foreign Origin); not behind the tester code
//   W8 retention: rows older than BETA_FEEDBACK_DAYS (180 by default) are purged by the daily maintenance; younger rows stay
//   W9 migration 0023_beta_feedback.sql: listed in health.js with a probe; columns exactly as W2
//   W10 tools/beta-feedback-enable.mjs: dry run by default; --apply needs --owner-approved; adds the route and the switch to
//      [env.test.vars] only; idempotent
//   S1 tools/beta-feedback-summary.mjs: counts per page / section, the 👎 rate, top themes; never a raw comment; the output file
//      is feedback-YYYY-MM-DD.md and never inside the repo
//   D1 documents: backup-first runbook with a rollback line, lensiq-test only; privacy wording drafted in docs/ only
// RE-LOCK relock1 (2026-12-16, slot S38, OWNER-APPROVED: owner inbox entry 159 of 2026-12-16 08:35, items 126(5) and 127 E5;
//   ~/LENSIQ-field/evals/beta-s38-1216/relock1/). Stricter only:
//   - 126(5): LENSIQ_FORTUNE_CAUTIONS_CN_WEST stays OFF in beta (CLAUDE.md expert rule); it leaves the BETA_ON list and C2 now
//     asserts it is unchanged by the flag.
//   - 127 E5 (fix the product, not the test): nav.js runs before lensiq-config.js on the fortune pages, so the beta flag reaches
//     nav.js too late to load fortune-paid.js. C10 added: with the flag on, lensiq-config.js itself loads fortune-negstate.js?v=1
//     then fortune-paid.js?v=2 once on nav.js's merit-hook pages; never twice, never when off, never on other pages.
//   Nothing else changed.
// RE-LOCK relock2 (2026-12-16, slot S38, same owner approval, entry 159; ~/LENSIQ-field/evals/beta-s38-1216/relock2/): fixture bug in
//   relock1's C10: the document stand-in fakeDoc() answered querySelector only for lensiq-ux.js / lensiq-beta.js, so C10's "not when
//   fortune-paid.js is already there" case could never see the existing tag. fakeDoc() now also answers for fortune-paid.js.
//   No assertion, list or expected value changed.
// RE-LOCK relock3 (2026-12-16, slot S38, OWNER / CTO decision in owner inbox entry 164, parked 126(3); ~/LENSIQ-field/evals/
//   beta-s38-1216/relock3/). Added tests only (stricter); nothing existing changed. Runbook section 4 option A:
//   C11 the 19 reading pages (READING_PAGES, where lensiq-beta.js loads) allow exactly one more connect-src origin, the test Worker
//       (deploy/public-site.json apiBase, lensiq-api-test); every other page keeps today's policy; tools/csp-meta.mjs writes it
//   C12 lensiq-beta.js (loaded only with the flag) sends to LENSIQ_API_BASE when set, else to that test origin; endpoint() as C7;
//       lensiq-config.js names no API origin and LENSIQ_API_BASE stays "" (an allowance sends nothing by itself)
// RE-LOCK relock4 (2026-12-16, slot S38, same decision, entry 164; ~/LENSIQ-field/evals/beta-s38-1216/relock4/): test fault in
//   relock3's C11 found on the first run against the code: its token split kept the ";" on "blob:;", so the last connect-src token
//   differed only by punctuation. Tokens now split on whitespace and ";". The exact-string check after it is unchanged.
// RE-LOCK relock5 (2026-12-16, slot S38, coordinator decision on entry 164 follow-up (item 135): option A is out because it
//   conflicts with the locked build-site "--customer CLI" test; option C (sending stays off) until option B is decided;
//   ~/LENSIQ-field/evals/beta-s38-1216/relock5/). Stricter only: C11 and C12 are rewritten. C11: no page carries the test Worker
//   origin, every page has exactly the configured policy, tools/csp-meta.mjs exports no beta page list or origin. C12:
//   lensiq-beta.js names no API host or workers.dev origin and has no fallback; it sends only to LENSIQ_API_BASE (endpoint(W));
//   with no endpoint the box shows the honest "notyet" words (TH / EN / ZH) and makes no request. Nothing else changed.
// RE-LOCK relock6 (2026-12-17, slot S38 rebuilt as beta-s38b-1217 on main 4902e29d, OWNER-APPROVED: owner inbox entry 167,
//   chat "อนุมัติทั้ง 3 ข้อ"; ~/LENSIQ-field/evals/beta-s38-1216/relock6/, together with the e2e's relock2). Stricter or equal:
//   - item 1, option B: C11 now also requires the PUBLIC build (tools/build-site.mjs applyBetaFeedback, never --customer) to add
//     exactly the test Worker origin to connect-src plus one <meta name="lq-beta-feedback"> on the 19 reading pages and change
//     nothing else; the repo pages still allow no test origin and carry no meta; a non-test apiBase adds nothing. C12: lensiq-beta.js
//     sends to LENSIQ_API_BASE, else the meta's https origin (fromMeta refuses anything else); still no host in the file, one fetch,
//     "not yet" and no request without an endpoint.
//   - item 2: C13 added: the comment box is created with createElement("textarea") (visible to the crisis scanners), carries
//     data-lq-crisis-live, is checked on input and again on send before the one fetch, and is not sent where no crisis net is
//     loaded; its inventory row (.lq-beta textarea, maxlength 300, phrase) and docs row exist. C7's payload and its 300 cap unchanged.
// RE-LOCK relock7 (2026-12-17, slot S42b deep-s42b-1217 on main e56be713, OWNER-APPROVED: owner inbox entries 162 / 163 /
//   164 ("Build fortune-deep.js behind a new OFF switch, beta turns it on") / 170 item 3, and 132 item 5 (?v and similar pins
//   take labelled relocks); ~/LENSIQ-field/evals/beta-s38-1216/relock7/):
//   BETA_ON gains exactly one owner-approved switch, LENSIQ_FORTUNE_DEEP (owner entry 164: "a new OFF switch, beta turns it on").
//   Stricter or equal: C1 now also requires its own default-false line and false for a normal visitor; C2 still requires that ONLY
//   the approved list (now with it) differs from a normal visitor; C3 / C4 (kiosk, booth, customer bundle: off) cover it too.
//   No assertion removed or loosened; the e2e half is unchanged.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const os = require("node:os");
const { spawnSync } = require("node:child_process");
const { createEnv, req } = require("./backend-d1-shim.js");

const ROOT = path.join(__dirname, "..", "..");
const B = "../../backend/src/";
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const THAI = /[\u0E00-\u0E7F]/;
const FIELDS = ["lang", "page", "rating", "section", "text", "ts", "version"];
const BETA_ON = ["LENSIQ_UX_ON", "LENSIQ_FORTUNE_PAID", "LENSIQ_FORTUNE_PLAN", "LENSIQ_FORTUNE_PERIOD", "LENSIQ_FORTUNE_CAUTIONS",
  "LENSIQ_FORTUNE_SOURCES", "LENSIQ_COMPAT_V2", "LENSIQ_PALM_V2", "LENSIQ_FACEREAD_TIER1", "LENSIQ_PET_ZODIAC",
  "LENSIQ_FORTUNE_DEEP"]; // relock7 (owner entries 164 / 170): the deep reading switch, default false, on only in beta
const READING_PAGES = ["faceread", "palm", "horoscope", "tarot", "iching", "bazi", "taksa", "lek7", "numbers", "fengshui", "dream", "zodiac",
  "compat", "astro", "lifegraph", "planner", "luckycolor", "petread", "report"];
// synthetic contact shapes, built at run time (no phone- or e-mail-shaped literal in the repo)
const PHONE = ["0", "8", "1"].join("") + "-" + "555" + "-" + "0" + "1" + "23";
const PHONE2 = "+" + "66 " + "8" + "1 " + "555 " + "01" + "23";
const MAIL = ["tester", ["mail", "example"].join(".") + ".org"].join("@");

/* ---------------- lensiq-config.js in a sandbox (same stand-ins as tests/unit/ux-switch-1213.test.js) ---------------- */
function storage(init = {}, blocked = false) {
  const m = { ...init };
  const boom = () => { throw new Error("SecurityError"); };
  return blocked ? { getItem: boom, setItem: boom, removeItem: boom, m } : {
    m, getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }
  };
}
function fakeDoc(existing = []) {
  const made = [], added = [];
  const el = tag => { const e = { tagName: String(tag).toUpperCase(), style: {}, setAttribute() {}, appendChild(c) { added.push(c); return c; } }; made.push(e); return e; };
  return {
    readyState: "complete", made, added, currentScript: { src: "http://localhost/lensiq-config.js?v=99" },
    createElement: el, getElementById: () => null, addEventListener() {},
    querySelector: sel => { const hit = existing.find(s => ["lensiq-ux.js", "lensiq-beta.js", "fortune-paid.js"].some(f => sel.includes(f) && s.includes(f))); return hit ? { src: hit } : null; },
    querySelectorAll: () => [],
    documentElement: { classList: { contains: () => false, add() {}, remove() {} }, lang: "th", appendChild(c) { added.push(c); return c; } },
    head: { appendChild(c) { added.push(c); return c; } },
    body: { appendChild(c) { added.push(c); return c; }, insertBefore(c) { added.push(c); return c; } }
  };
}
function runConfig({ pre = {}, store = {}, blocked = false, search = "", page = "fortune.html", doc, src } = {}) {
  const win = { ...pre, addEventListener() {} };
  const ls = storage(store, blocked);
  const ctx = { window: win, localStorage: ls, document: doc, location: { pathname: "/lensiq/" + page, search, hostname: "anirut77.github.io" } };
  vm.runInNewContext(src || read("lensiq-config.js"), ctx);
  return { win, ls };
}
const snap = w => Object.fromEntries(Object.keys(w).filter(k => typeof w[k] !== "function").map(k => [k, JSON.stringify(w[k])]));
const scripts = doc => doc.added.filter(e => e.tagName === "SCRIPT").map(e => String(e.src).replace(/^.*\//, ""));

test("C1 defaults stay false; without the flag nothing is stored, created or loaded", () => {
  const src = read("lensiq-config.js");
  for (const k of BETA_ON) assert.match(src, new RegExp("^window\\." + k + " = (?:[^;]|\\n)*?window\\." + k + " === true;$", "m"), k + " keeps its default-false line");
  const doc = fakeDoc();
  const { win, ls } = runConfig({ doc });
  for (const k of BETA_ON) assert.equal(win[k], false, k + " off for a normal visitor");
  assert.notEqual(win.LENSIQ_BETA, true, "LENSIQ_BETA not true");
  assert.equal(win.LENSIQ_FORTUNE_CAUTIONS_DRAFTS, false);
  assert.deepEqual(Object.keys(ls.m), [], "nothing stored");
  assert.deepEqual(doc.made, [], "no element created");
  assert.deepEqual(doc.added, [], "nothing loaded");
});

test("C2 ?beta=1 turns on exactly the approved list for this browser; every other value unchanged", () => {
  const off = runConfig({ search: "?nosw" }).win;
  const { win: on, ls } = runConfig({ search: "?nosw&beta=1" });
  assert.equal(on.LENSIQ_BETA, true, "LENSIQ_BETA true");
  assert.equal(ls.m["lq-beta"], "1", "flag stored for this browser");
  assert.deepEqual(Object.keys(ls.m), ["lq-beta"], "only lq-beta is written (no lq-dev, nothing else)");
  for (const k of BETA_ON) assert.equal(on[k], true, k + " on in beta");
  const a = snap(off), b = snap(on);
  const changed = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]).sort();
  assert.deepEqual(changed, [...BETA_ON, "LENSIQ_BETA"].sort(), "only the approved switches differ");
  for (const k of ["LENSIQ_FORTUNE_CAUTIONS_CN_WEST", "LENSIQ_FORTUNE_CAUTIONS_DRAFTS", "LENSIQ_FORTUNE_STRAIGHT", "LENSIQ_MERIT_INTEREST_FORM", "LENSIQ_ORG_ACCOUNTS", "LENSIQ_TRYON",
    "LENSIQ_LEADS_NOTICE", "LENSIQ_LOOK_SALON", "LENSIQ_CONVERT_SERVER", "LENSIQ_EXAM_PHONE_ZOOM", "LENSIQ_PC_THAI_EQUIV"]) {
    assert.equal(on[k], off[k], k + " untouched by beta");
  }
  assert.equal(on.LENSIQ_SELLER.sales_open, false, "sales stay closed");
  assert.equal(on.LENSIQ_API_BASE, "", "no API switched on by beta");
  assert.equal(on.LQUX.on(), true, "UX switch on through LENSIQ_UX_ON");
  assert.equal(off.LQUX.on(), false);
});

test("C3 persists per browser; ?beta=0 clears; blocked storage and look-alike parameters are off", () => {
  const CASES = [
    ["stored flag, no query", { store: { "lq-beta": "1" } }, true, { "lq-beta": "1" }],
    ["?beta=0 clears a stored flag", { store: { "lq-beta": "1" }, search: "?beta=0" }, false, {}],
    ["?beta=0 alone", { search: "?beta=0" }, false, {}],
    ["?x=1&beta=1", { search: "?x=1&beta=1" }, true, { "lq-beta": "1" }],
    ["?betax=1 is not the flag", { search: "?betax=1" }, false, {}],
    ["?beta=2 is not the flag", { search: "?beta=2" }, false, {}],
    ["other stored value", { store: { "lq-beta": "yes" } }, false, { "lq-beta": "yes" }],
    ["dev mode alone is not beta", { store: { "lq-dev": "1" } }, false, { "lq-dev": "1" }]
  ];
  for (const [name, opt, want, after] of CASES) {
    const { win, ls } = runConfig(opt);
    assert.equal(win.LENSIQ_BETA === true, want, name);
    for (const k of BETA_ON.filter(k => k !== "LENSIQ_UX_ON")) assert.equal(win[k], want, name + ": " + k);
    assert.deepEqual(ls.m, after, name + ": storage");
  }
  const { win } = runConfig({ blocked: true, search: "?beta=1" });
  assert.notEqual(win.LENSIQ_BETA, true, "blocked storage: off");
  for (const k of BETA_ON) assert.equal(win[k], false, "blocked storage: " + k);
});

test("C4 never on a kiosk / booth load; never in a customer bundle", async () => {
  for (const search of ["?kiosk&beta=1", "?booth=1&beta=1", "?beta=1&kiosk=1"]) {
    const { win, ls } = runConfig({ search, store: {} });
    assert.notEqual(win.LENSIQ_BETA, true, search);
    assert.deepEqual(ls.m, {}, search + ": nothing stored");
    const stored = runConfig({ search: search.replace("&beta=1", "").replace("beta=1&", ""), store: { "lq-beta": "1" } });
    assert.notEqual(stored.win.LENSIQ_BETA, true, search + ": a stored flag is ignored on a kiosk");
    for (const k of BETA_ON) assert.equal(stored.win[k], false, search + ": " + k);
  }
  const { lockCustomerConfig } = await import(path.join(ROOT, "tools", "build-site.mjs"));
  const locked = lockCustomerConfig(read("lensiq-config.js"));
  for (const opt of [{ search: "?beta=1" }, { store: { "lq-beta": "1" } }]) {
    const { win, ls } = runConfig({ ...opt, src: locked });
    assert.notEqual(win.LENSIQ_BETA, true, "customer bundle: " + JSON.stringify(opt));
    for (const k of BETA_ON) assert.equal(win[k], false, "customer bundle: " + k);
    assert.equal(ls.m["lq-beta"], opt.store ? "1" : undefined, "customer bundle writes nothing");
  }
});

test("C5 on: lensiq-beta.js?v=1 once, on the reading pages only; off: never", () => {
  for (const p of READING_PAGES) {
    const doc = fakeDoc();
    runConfig({ doc, page: p + ".html", search: "?beta=1" });
    const s = scripts(doc);
    assert.equal(s.filter(x => x === "lensiq-beta.js?v=1").length, 1, p + ": " + s.join(","));
    assert.deepEqual(s.filter(x => /lensiq-beta/.test(x)), ["lensiq-beta.js?v=1"], p);
    const again = fakeDoc(["lensiq-beta.js?v=1", "lensiq-ux.js?v=1"]);
    runConfig({ doc: again, page: p + ".html", search: "?beta=1" });
    assert.equal(scripts(again).filter(x => /lensiq-beta/.test(x)).length, 0, p + ": not twice");
    const off = fakeDoc();
    runConfig({ doc: off, page: p + ".html" });
    assert.deepEqual(scripts(off), [], p + ": off loads nothing");
  }
  for (const p of ["index.html", "fortune.html", "admin.html", "pricing.html", "attendance.html", "exam.html", "privacy.html"]) {
    const doc = fakeDoc();
    runConfig({ doc, page: p, search: "?beta=1" });
    assert.equal(scripts(doc).filter(x => /lensiq-beta/.test(x)).length, 0, p + ": no beta script");
  }
});

// relock1 (owner entry 159, 127 E5): the merit-hook pages of nav.js (nav.js meritHook list; nav.js itself is not touched)
const MERIT_PAGES = ["faceread", "palm", "horoscope", "tarot", "fengshui", "numbers", "iching", "zodiac", "astro", "dream", "bazi", "taksa", "lek7", "lifegraph"];
test("C10 beta: lensiq-config.js loads fortune-negstate.js?v=1 then fortune-paid.js?v=2 once on the merit-hook pages; nowhere else; never off", () => {
  const nav = read("nav.js");
  for (const p of MERIT_PAGES) assert.match(nav, new RegExp("\\b" + p + "\\b"), p + " is a nav.js merit-hook page");
  for (const p of MERIT_PAGES) {
    const doc = fakeDoc();
    runConfig({ doc, page: p + ".html", search: "?beta=1" });
    const s = scripts(doc).filter(x => /^fortune-(paid|negstate)\.js/.test(x));
    assert.deepEqual(s, ["fortune-negstate.js?v=1", "fortune-paid.js?v=2"], p + ": " + scripts(doc).join(","));
    const again = fakeDoc(["fortune-paid.js?v=2"]);
    runConfig({ doc: again, page: p + ".html", search: "?beta=1" });
    assert.deepEqual(scripts(again).filter(x => /^fortune-(paid|negstate)/.test(x)), [], p + ": not when fortune-paid.js is already there");
    const loaded = fakeDoc();
    runConfig({ doc: loaded, page: p + ".html", search: "?beta=1", pre: { LQPaid: {} } });
    assert.deepEqual(scripts(loaded).filter(x => /^fortune-(paid|negstate)/.test(x)), [], p + ": not when LQPaid exists");
    const off = fakeDoc();
    runConfig({ doc: off, page: p + ".html" });
    assert.deepEqual(scripts(off), [], p + ": off loads nothing");
  }
  for (const p of ["compat", "planner", "luckycolor", "petread", "report", "fortune", "index"]) {
    const doc = fakeDoc();
    runConfig({ doc, page: p + ".html", search: "?beta=1" });
    assert.deepEqual(scripts(doc).filter(x => /^fortune-(paid|negstate)/.test(x)), [], p + ": no fortune-paid.js");
  }
});

/* ---------------- fortune-paid.js in beta ---------------- */
function withGlobals(vals, fn) {
  const old = {};
  for (const k of Object.keys(vals)) { old[k] = Object.prototype.hasOwnProperty.call(globalThis, k) ? [globalThis[k]] : null; globalThis[k] = vals[k]; }
  try { return fn(); } finally { for (const k of Object.keys(vals)) { if (old[k]) globalThis[k] = old[k][0]; else delete globalThis[k]; } }
}
test("C6 fortune-paid.js in beta: nothing locked, no offer, no ladder, no preview; out of beta unchanged", () => {
  const P = require(path.join(ROOT, "fortune-paid.js"));
  const sp = { lang: "th", monthly: [1, 2], groups: [{ id: "work", title: "การงาน", free: ["a"], paid: ["b", "c"], offerSafe: true }] };
  const res = { lang: "th", domain: "zodiac", sections: [{ id: "work", title: "การงาน", paragraphs: ["หนึ่ง", "สอง", "สาม"] }] };
  // relock10 (owner entry 214): a package with no price is not offered, so the test sets test-only owner prices
  withGlobals({ LENSIQ_FORTUNE_PAID: true, LENSIQ_BETA: false, LENSIQ_OWNER_VALUES: { prices: { "single-topic": 49, "full-system": 99 } } }, () => {
    // relock10 (owner entry 214): exact list; one paid group = single-topic, no Full, no group
    assert.deepEqual(P.offers(sp, "th").map(o => o.plan), ["single-topic"], "out of beta: offers as before");
    // relock9 (golive G3, entries 204 / 206): three rows, the disabled Plus (membership) is not offered
    assert.deepEqual(P.ladder("th", { monthly: true }).map(r => r.plan), ["full"], "out of beta: ladder as before"); // relock10 (owner entry 214): no group row
    assert.ok(P.preview(sp, "th", null), "out of beta: preview as before");
  });
  for (const lang of ["th", "en", "zh"]) {
    withGlobals({ LENSIQ_FORTUNE_PAID: true, LENSIQ_FORTUNE_PLAN: true, LENSIQ_FORTUNE_SOURCES: true, LENSIQ_BETA: true }, () => {
      assert.deepEqual(P.offers(sp, lang), [], lang + ": no offer in beta");
      assert.deepEqual(P.ladder(lang, { monthly: true }), [], lang + ": no price ladder in beta");
      assert.equal(P.preview(sp, lang, null), null, lang + ": no pre-payment preview in beta");
      assert.equal(P.apply(res, {}), res, lang + ": the reading is used whole (nothing split off)");
    });
  }
  const src = read("fortune-paid.js");
  assert.match(src, /LENSIQ_BETA === true/, "fortune-paid.js reads the beta flag exactly");
});

/* ---------------- lensiq-beta.js (pure half) ---------------- */
const loadBeta = () => { const f = path.join(ROOT, "lensiq-beta.js"); delete require.cache[f]; return require(f); };

test("C7 payload: exactly page, section, rating, text, lang, version, ts; nothing else; text capped and scrubbed", () => {
  const L = loadBeta();
  assert.deepEqual([...L.FIELDS].sort(), FIELDS, "declared fields");
  const t0 = Date.now();
  const p = L.payload({ page: "compat", section: "cpResult", rating: "down", text: "  อยากให้อธิบายเรื่องงานมากขึ้น  ", lang: "th",
    name: "Ann", nickname: "Ann", birth: "14/2/1990", photo: "data:image/png;base64,AAAA", profile: { a: 1 }, ip: "203.0.113.7", ua: "x", fp: "y" });
  assert.deepEqual(Object.keys(p).sort(), FIELDS, "no extra field: " + Object.keys(p).join(","));
  assert.deepEqual([p.page, p.section, p.rating, p.text, p.lang], ["compat", "cpResult", "down", "อยากให้อธิบายเรื่องงานมากขึ้น", "th"]);
  assert.equal(p.version, L.APP_VERSION);
  assert.match(String(L.APP_VERSION), /^[0-9a-z][0-9a-z.-]{0,23}$/);
  assert.match(p.ts, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{3})?Z$/);
  assert.ok(Math.abs(Date.parse(p.ts) - t0) < 60000, "ts is now");
  assert.doesNotMatch(JSON.stringify(p), /Ann|1990|base64|203\.0\.113/, "nothing personal handed in leaves the device");
  assert.equal(L.payload({ page: "zodiac", section: "x", rating: "up", text: "", lang: "en" }).text, "", "no text = empty string");
  assert.equal(L.payload({ page: "zodiac", section: "x", rating: "up", lang: "zh-Hans" }).lang, "zh");
  assert.equal(L.payload({ page: "zodiac", section: "x", rating: "up", lang: "fr" }).lang, "th");
  assert.equal(L.payload({ page: "zodiac", section: "x", rating: "up", text: "ก".repeat(400), lang: "th" }).text.length, 300, "300 characters at most");
  for (const bad of ["", "meh", "UP", null, undefined, 1]) assert.equal(L.payload({ page: "zodiac", section: "x", rating: bad, lang: "th" }), null, "rating " + String(bad));
  const s = L.payload({ page: "zodiac", section: "x", rating: "down", text: "โทร " + PHONE + " หรือ " + PHONE2 + " เมล " + MAIL + " ขอบคุณ", lang: "th" }).text;
  assert.doesNotMatch(s, /\d{3}/, "no phone digits: " + s);
  assert.doesNotMatch(s, /@/, "no e-mail: " + s);
  assert.match(s, /ขอบคุณ/, "the rest of the comment is kept");
  assert.equal(L.pageId("/lensiq/compat.html"), "compat");
  assert.equal(L.pageId("/lensiq/"), "index");
  assert.equal(L.pageId("/x/../<b>.html"), "unknown");
  assert.equal(L.sectionId("cpResult"), "cpResult");
  assert.equal(L.sectionId("a b<c>"), "reading");
  assert.equal(L.sectionId(""), "reading");
  assert.equal(L.endpoint({ LENSIQ_API_BASE: "https://api.example/" }), "https://api.example/v1/beta/feedback");
  assert.equal(L.endpoint({ LENSIQ_API_BASE: "" }), null, "no API base: nothing to send to");
  assert.equal(L.endpoint({}), null);
});

test("C8 words: TH / EN / ZH, the owner's Thai word for word, no price anywhere", () => {
  const L = loadBeta();
  const keys = Object.keys(L.TEXT.th).sort();
  for (const l of ["en", "zh"]) assert.deepEqual(Object.keys(L.TEXT[l]).sort(), keys, l + " has the same keys");
  for (const k of ["question", "up", "down", "textLabel", "hint", "notice", "send", "thanks", "failed", "pick", "badge"]) assert.ok(keys.includes(k), "key " + k);
  assert.equal(L.TEXT.th.hint, "อย่าใส่ข้อมูลส่วนตัว");
  assert.equal(L.TEXT.th.notice, "เก็บคะแนน/ข้อความแบบไม่ระบุตัวตนเพื่อปรับปรุงคำทำนาย");
  assert.equal(L.TEXT.th.badge, "ช่วงทดสอบ ใช้ฟรี");
  assert.match(L.TEXT.th.question, /ตรงใจไหม/);
  assert.match(L.TEXT.th.textLabel, /อยากให้ปรับอะไร/);
  for (const l of ["en", "zh"]) for (const k of keys) {
    assert.doesNotMatch(L.TEXT[l][k], THAI, l + "." + k + " has no Thai");
    assert.ok(L.TEXT[l][k].trim().length > 0, l + "." + k + " not empty");
  }
  for (const l of ["th", "en", "zh"]) for (const k of keys) {
    assert.doesNotMatch(L.TEXT[l][k], /\d|บาท|THB|฿|元|price|ราคา|价格|ชำระ|pay\b|支付/i, l + "." + k + ": no price or payment wording");
  }
  assert.equal(L.MAX_TEXT, 300);
});

test("C9 lensiq-beta.js reads nothing personal; one POST without credentials; hidden in crisis / calm", () => {
  const src = read("lensiq-beta.js");
  assert.doesNotMatch(src, /nickname|birth|\.subject\b|facts|getImageData|toDataURL|canvas|navigator\.|screen\.|userAgent|sendBeacon|XMLHttpRequest|document\.cookie|indexedDB/,
    "no personal or device data read");
  assert.doesNotMatch(src, /localStorage\.setItem|sessionStorage/, "stores nothing");
  const calls = src.match(/\bfetch\s*\(/g) || [];
  assert.equal(calls.length, 1, "one fetch call");
  assert.match(src, /method:\s*"POST"/);
  assert.match(src, /credentials:\s*"omit"/);
  assert.match(src, /html\[data-lq-crisis\] \.lq-beta/);
  assert.match(src, /html\[data-lq-calm\] \.lq-beta/);
  assert.match(src, /lq-crisis/, "withdrawn on the crisis event");
  assert.match(src, /maxlength|maxLength/, "the text box is capped in the page too");
});

/* ---------------- Worker ---------------- */
async function setup(vars = {}) {
  const { handle } = await import(B + "index.js");
  const env = createEnv({ BETA_FEEDBACK: "test", ...vars });
  const call = async (body, o = {}) => {
    const origin = o.origin === undefined ? "https://site.example" : o.origin;
    const r = await handle(req("/v1/beta/feedback", { method: "POST", body, ip: o.ip, origin, headers: o.headers || {} }), env, { fetch: async u => { throw new Error("no network in test: " + u); } });
    let j = null; try { j = await r.clone().json(); } catch { /* not JSON */ }
    return { status: r.status, j };
  };
  const rows = async () => (await env.DB.prepare("SELECT * FROM beta_feedback ORDER BY created_at").all()).results;
  return { env, call, rows };
}
const good = (o = {}) => ({
  page: "compat", section: "cpResult", rating: "down", text: "อยากให้อธิบายเรื่องงานมากขึ้น", lang: "th",
  version: "0.10.0-b1", ts: new Date().toISOString(), ...o
});
const COLUMNS = ["app_version", "client_ts", "created_at", "id", "lang", "page", "rating", "section", "text"];

test("W1 off unless BETA_FEEDBACK = \"test\"; the committed wrangler.toml does not switch it on", async () => {
  for (const v of [undefined, "", "on", "true", "off", "1"]) {
    const vars = v === undefined ? {} : { BETA_FEEDBACK: v };
    const { handle } = await import(B + "index.js");
    const env = createEnv(vars);
    let statements = 0;
    const prep = env.DB.prepare.bind(env.DB);
    env.DB.prepare = sql => { if (/beta_feedback/.test(sql)) statements++; return prep(sql); };
    const r = await handle(req("/v1/beta/feedback", { method: "POST", body: good() }), env, {});
    assert.equal(r.status, 404, "off for " + String(v));
    assert.equal((await r.json()).code, "beta_feedback_off");
    assert.equal(statements, 0, "no beta_feedback statement while off");
  }
  // relock8 (owner entry 173): switched on for the TEST deployment only. Exactly one BETA_FEEDBACK line and one route entry in
  // wrangler.toml, both inside [env.test.vars]; the customer template ([vars]) has neither; production says "off" and has no route.
  const toml = read("backend/wrangler.toml");
  const tv = toml.slice(toml.indexOf("[env.test.vars]")).split(/^\[(?!env\.test\.vars)/m)[0];
  assert.deepEqual(toml.match(/^BETA_FEEDBACK\s*=.*$/gm), ['BETA_FEEDBACK = "test"'], "one switch line in wrangler.toml");
  assert.deepEqual(tv.match(/^BETA_FEEDBACK\s*=.*$/gm), ['BETA_FEEDBACK = "test"'], "the switch is inside [env.test.vars]");
  assert.equal((toml.match(/\/v1\/beta/g) || []).length, 1, "the route is named once in wrangler.toml");
  assert.match(tv, /^PUBLIC_ROUTES = "[^"\n]*,\/v1\/beta\/feedback"$/m, "the route is in [env.test.vars] PUBLIC_ROUTES");
  assert.doesNotMatch(toml.slice(0, toml.indexOf("[env.test.vars]")), /BETA_FEEDBACK|\/v1\/beta/, "customer template untouched");
  const prod = read("backend/wrangler.production.toml");
  assert.deepEqual(prod.match(/^BETA_FEEDBACK\s*=.*$/gm), ['BETA_FEEDBACK = "off"'], "production: off (owner entry 173)");
  assert.doesNotMatch(prod, /\/v1\/beta/, "production: route not public");
});

test("W2 on: stored with exactly the payload columns + id + created_at; no IP, caller hash or user agent", async () => {
  const { call, rows, env } = await setup();
  const r = await call(good(), { ip: "198.51.100.23", headers: { "User-Agent": "UA-MARK-123" } });
  assert.equal(r.status, 201, JSON.stringify(r.j));
  assert.deepEqual(r.j, { ok: true });
  const all = await rows();
  assert.equal(all.length, 1);
  assert.deepEqual(Object.keys(all[0]).sort(), COLUMNS);
  const row = all[0];
  assert.deepEqual(
    [row.page, row.section, row.rating, row.text, row.lang, row.app_version],
    ["compat", "cpResult", "down", "อยากให้อธิบายเรื่องงานมากขึ้น", "th", "0.10.0-b1"]
  );
  assert.ok(Math.abs(row.created_at - Date.now() / 1000) < 120);
  const dump = JSON.stringify(await env.DB.prepare("SELECT * FROM beta_feedback").all());
  assert.doesNotMatch(dump, /198\.51\.100|UA-MARK/, "no IP or user agent stored");
  const empty = await call(good({ rating: "up", text: "" }), { ip: "198.51.100.24" });
  assert.equal(empty.status, 201);
  assert.equal((await rows())[1].text, null, "no comment = NULL");
});

test("W3 unknown or personal fields are refused; nothing stored", async () => {
  const { call, rows } = await setup();
  for (const extra of [{ name: "Ann" }, { nickname: "Ann" }, { birth: "1990-02-14" }, { photo: "data:image/png;base64,AA" }, { profile: {} },
    { ip: "203.0.113.9" }, { fingerprint: "x" }, { constructor: "x" }, { email: "x" }, { phone: "x" }]) {
    const r = await call({ ...good(), ...extra });
    assert.equal(r.status, 400, JSON.stringify(extra));
  }
  for (const k of FIELDS) { const b = good(); delete b[k]; assert.equal((await call(b)).status, k === "text" ? 201 : 400, "missing " + k); }
  assert.equal((await rows()).length, 1, "only the request without a text field was stored");
  for (const body of ["not json", "[]", "null"]) assert.equal((await call(body)).status, 400, body);
});

test("W4 invalid values are refused", async () => {
  const { call, rows } = await setup();
  const BAD = [{ rating: "meh" }, { rating: "UP" }, { rating: 1 }, { lang: "fr" }, { lang: "" }, { text: "ก".repeat(301) }, { text: 5 }, { page: "../x" },
    { page: "" }, { page: "a".repeat(41) }, { section: "a b" }, { section: "a".repeat(41) }, { version: "x".repeat(25) }, { version: "<b>" },
    { ts: "yesterday" }, { ts: 123 }, { ts: "2026-12-16T10:00:00Z".repeat(2) }];
  for (const b of BAD) assert.equal((await call(good(b))).status, 400, JSON.stringify(b).slice(0, 60));
  assert.equal((await rows()).length, 0);
});

test("W5 phone and e-mail shapes are removed before storing", async () => {
  const { call, rows } = await setup();
  const r = await call(good({ text: "ติดต่อ " + PHONE + " / " + PHONE2 + " / " + MAIL + " ตรงใจมาก" }));
  assert.equal(r.status, 201);
  const t = (await rows())[0].text;
  assert.doesNotMatch(t, /\d{3}/, "no phone digits: " + t);
  assert.doesNotMatch(t, /@/, "no e-mail: " + t);
  assert.match(t, /ตรงใจมาก/);
});

test("W6 rate limits: per caller per hour, and a Bangkok-day total", async () => {
  const { call } = await setup();
  let last = null;
  for (let i = 0; i < 21; i++) last = await call(good(), { ip: "198.51.100.40" });
  assert.equal(last.status, 429, "21st request of one caller in an hour");
  assert.equal((await call(good(), { ip: "198.51.100.41" })).status, 201, "another caller still passes");
  const g = await setup({ BETA_FEEDBACK_GLOBAL_DAY: "3" });
  const st = [];
  for (let i = 0; i < 4; i++) st.push((await g.call(good(), { ip: "198.51.100." + (50 + i) })).status);
  assert.deepEqual(st, [201, 201, 201, 429], "day total");
});

test("W7 Origin required; not behind the tester code", async () => {
  const { call } = await setup();
  assert.equal((await call(good(), { origin: null })).status, 403, "no Origin");
  assert.equal((await call(good(), { origin: "https://evil.example" })).status, 403, "foreign Origin");
  const t = await setup({ TESTER_GATE: "required", TESTER_ACCESS_CODE: "Zq8-strong-tester-code-77" });
  assert.equal((await t.call(good())).status, 201, "public testers have no tester code");
});

test("W8 retention: BETA_FEEDBACK_DAYS (180) by the daily maintenance", async () => {
  const { env, call, rows } = await setup();
  await call(good({ text: "เก่า" }), { ip: "198.51.100.60" });
  await call(good({ text: "ใหม่" }), { ip: "198.51.100.61" });
  const t = Math.floor(Date.now() / 1000);
  await env.DB.prepare("UPDATE beta_feedback SET created_at = ?1 WHERE text = ?2").bind(t - 181 * 86400, "เก่า").run();
  await env.DB.prepare("UPDATE beta_feedback SET created_at = ?1 WHERE text = ?2").bind(t - 179 * 86400, "ใหม่").run();
  const { purge, retentionConfig } = await import(B + "retention.js");
  assert.equal(retentionConfig(env).betaFeedbackDays, 180);
  assert.equal(retentionConfig({ ...env, BETA_FEEDBACK_DAYS: "30" }).betaFeedbackDays, 30);
  assert.equal(retentionConfig({ ...env, BETA_FEEDBACK_DAYS: "99999" }).betaFeedbackDays, 180, "out of range = default");
  const out = await purge(env, t);
  assert.equal(out.beta_feedback, 1);
  assert.deepEqual((await rows()).map(r => r.text), ["ใหม่"]);
});

test("W9 migration 0023_beta_feedback.sql: in health.js with a probe; no IP / hash / agent column", async () => {
  const f = path.join(ROOT, "backend", "migrations", "0023_beta_feedback.sql");
  assert.ok(fs.existsSync(f));
  const sql = fs.readFileSync(f, "utf8");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS beta_feedback/);
  assert.doesNotMatch(sql.replace(/--.*$/gm, ""), /\bip\b|hash|agent|caller|\bua\b|member|user_id|device/i, "no identifying column");
  const { MIGRATIONS } = await import(B + "health.js");
  assert.equal(MIGRATIONS.indexOf("0023_beta_feedback.sql"), MIGRATIONS.indexOf("0022_gate_camera.sql") + 1, "right after 0022");
  assert.match(read("backend/src/health.js"), /\["0023_beta_feedback\.sql",\s*"SELECT [^"]*FROM beta_feedback/);
  const { env } = await setup();
  const cols = (await env.DB.prepare("PRAGMA table_info(beta_feedback)").all()).results.map(c => c.name).sort();
  assert.deepEqual(cols, COLUMNS);
});

test("W10 enable tool: dry run by default, --owner-approved to apply, [env.test.vars] only, idempotent", async () => {
  const T = await import(path.join(ROOT, "tools", "beta-feedback-enable.mjs"));
  // relock8 (owner entry 173): the committed wrangler.toml is now the tool's output. "toml" is the list before the enable
  // (the committed file with the route, the note and the switch taken out), and the tool must turn it into the committed
  // file byte for byte; on the committed file it is a no-op.
  const committed = read("backend/wrangler.toml");
  const toml = committed.replace(",/v1/beta/feedback\"", "\"").replace(/^# Tester-link feedback \(owner inbox 158;[^\n]*\nBETA_FEEDBACK = "test"\n/m, "");
  assert.notEqual(toml, committed, "the committed file is enabled");
  assert.equal(T.enableInToml(committed), committed, "no-op on the committed file");
  const out = T.enableInToml(toml);
  assert.equal(out, committed, "the committed file is exactly the tool's output");
  assert.equal(T.enableInToml(out), out, "idempotent");
  const a = toml.split("\n"), b = out.split("\n");
  const removed = a.filter(l => !b.includes(l)), added = b.filter(l => !a.includes(l));
  assert.equal(removed.length, 1, "one line replaced: " + removed.join(" | "));
  assert.match(removed[0], /^PUBLIC_ROUTES = /);
  assert.ok(added.some(l => /^PUBLIC_ROUTES = ".*\/v1\/beta\/feedback"$/.test(l)), "route added");
  assert.ok(added.includes('BETA_FEEDBACK = "test"'), "switch added");
  assert.equal(added.length, 2 + added.filter(l => /^#/.test(l)).length, "only the route, the switch and comments");
  const testVars = out.slice(out.indexOf("[env.test.vars]"));
  assert.match(testVars.split(/^\[(?!env\.test\.vars)/m)[0], /BETA_FEEDBACK = "test"/, "inside [env.test.vars]");
  const before = out.slice(0, out.indexOf("[env.test.vars]"));
  assert.doesNotMatch(before, /BETA_FEEDBACK|\/v1\/beta/, "customer template and production untouched");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lq-beta-"));
  try {
    const f = path.join(dir, "wrangler.toml");
    fs.writeFileSync(f, toml);
    const tool = path.join(ROOT, "tools", "beta-feedback-enable.mjs");
    let r = spawnSync(process.execPath, [tool, "--toml", f], { encoding: "utf8" });
    assert.equal(r.status, 0); assert.equal(fs.readFileSync(f, "utf8"), toml, "dry run writes nothing");
    r = spawnSync(process.execPath, [tool, "--toml", f, "--apply"], { encoding: "utf8" });
    assert.notEqual(r.status, 0); assert.equal(fs.readFileSync(f, "utf8"), toml, "refused without --owner-approved");
    r = spawnSync(process.execPath, [tool, "--toml", f, "--apply", "--owner-approved"], { encoding: "utf8" });
    assert.equal(r.status, 0); assert.equal(fs.readFileSync(f, "utf8"), out);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  const { handle } = await import(B + "index.js");
  const routes = /^PUBLIC_ROUTES = "([^"]*)"/m.exec(out.slice(out.indexOf("[env.test.vars]")))[1];
  const env = createEnv({ BETA_FEEDBACK: "test", PUBLIC_ROUTES: routes });
  assert.equal((await handle(req("/v1/beta/feedback", { method: "POST", body: good() }), env, {})).status, 201, "reachable with the new list");
  const env0 = createEnv({ BETA_FEEDBACK: "test", PUBLIC_ROUTES: /^PUBLIC_ROUTES = "([^"]*)"/m.exec(toml.slice(toml.indexOf("[env.test.vars]")))[1] });
  assert.equal((await handle(req("/v1/beta/feedback", { method: "POST", body: good() }), env0, {})).status, 404, "route_off with today's list");
});

/* ---------------- weekly summary ---------------- */
test("S1 summary: counts, 👎 rate, themes; never a raw comment; feedback-YYYY-MM-DD.md outside the repo", async () => {
  const S = await import(path.join(ROOT, "tools", "beta-feedback-summary.mjs"));
  const rows = [
    { page: "compat", section: "cpResult", rating: "down", text: "ยาวเกินไป อ่านยาก ZZUNIQUE1", lang: "th" },
    { page: "compat", section: "cpResult", rating: "up", text: null, lang: "th" },
    { page: "compat", section: "cpResult", rating: "down", text: "not accurate for me QQUNIQUE2", lang: "en" },
    { page: "zodiac", section: "zdResult", rating: "up", text: "ตรงใจมาก เรื่องงาน", lang: "th" },
    { page: "zodiac", section: "zdResult", rating: "up", text: "太长了 XXUNIQUE3", lang: "zh" }
  ];
  const md = S.summarise(rows, { date: "2026-12-21" });
  assert.match(md, /2026-12-21/);
  assert.match(md, /\|\s*compat\s*\|\s*cpResult\s*\|\s*3\s*\|\s*1\s*\|\s*2\s*\|\s*67\s*%/, "compat row: total 3, up 1, down 2, 67 %");
  assert.match(md, /\|\s*zodiac\s*\|\s*zdResult\s*\|\s*2\s*\|\s*2\s*\|\s*0\s*\|\s*0\s*%/);
  assert.match(md, /40\s*%/, "overall 👎 rate 2 / 5");
  for (const u of ["ZZUNIQUE1", "QQUNIQUE2", "XXUNIQUE3", "ตรงใจมาก", "not accurate for me"]) assert.ok(!md.includes(u), "no raw comment: " + u);
  assert.match(md, /too long|ยาว/i, "a length theme is counted");
  assert.equal(S.summarise([], { date: "2026-12-21" }).includes("0"), true);
  const wrapped = [{ results: rows, success: true, meta: {} }];
  assert.equal(S.summarise(S.rowsFrom(wrapped), { date: "2026-12-21" }), md, "wrangler --json output is read too");
  assert.equal(path.basename(S.outPath(path.join(os.homedir(), "Desktop", "LENSIQ-review", "beta"), "2026-12-21")), "feedback-2026-12-21.md");
  assert.match(S.DEFAULT_DIR, /Desktop[\\/]LENSIQ-review[\\/]beta$/);
  assert.throws(() => S.outPath(path.join(ROOT, "docs"), "2026-12-21"), /repo/);
  assert.throws(() => S.outPath(ROOT, "2026-12-21"), /repo/);
});

/* ---------------- documents ---------------- */
test("D1 runbook backup-first with a rollback line, lensiq-test only; privacy wording only as a draft in docs/", () => {
  const rb = read("docs/BETA-FEEDBACK-RUNBOOK.md");
  const iExport = rb.search(/wrangler d1 export lensiq-test/), iApply = rb.search(/wrangler d1 migrations apply lensiq-test/);
  assert.ok(iExport > 0 && iApply > iExport, "backup (d1 export) comes before the migration");
  assert.match(rb, /--env test/);
  assert.match(rb, /[Rr]ollback/);
  assert.match(rb, /DROP TABLE IF EXISTS beta_feedback/, "rollback line");
  assert.doesNotMatch(rb, /--env production|lensiq-api"|database_name = "lensiq"|wrangler d1 [a-z]+ lensiq(?!-test)\b/, "no other Cloudflare resource");
  const pd = read("docs/BETA-FEEDBACK-PRIVACY-DRAFT.md");
  assert.match(pd, /DRAFT|ร่าง/);
  assert.ok(THAI.test(pd) && /[\u4e00-\u9fff]/.test(pd) && /[A-Za-z]{4}/.test(pd), "TH / EN / ZH");
  assert.match(pd, /180/);
  assert.doesNotMatch(read("privacy.html"), /beta_feedback|lensiq-beta|\?beta=/, "the privacy page is not changed by this work");
});

/* ---------------- relock6 (owner entry 167, 2026-12-17: option B + the crisis-wired comment box; replaces relock5's C11 / C12) ---------------- */
const SITE = JSON.parse(read("deploy/public-site.json"));
const TEST_HOST = new URL(SITE.apiBase).host;
test("C11 the repo pages allow no test Worker; the PUBLIC build alone adds that one origin + the endpoint meta on the 19 reading pages", async () => {
  const C = await import(path.join(ROOT, "tools", "csp-meta.mjs"));
  assert.equal(C.BETA_FEEDBACK_ORIGIN, undefined, "no beta origin in csp-meta");
  assert.equal(C.BETA_PAGES, undefined, "no beta page list in csp-meta");
  assert.doesNotMatch(read("tools/csp-meta.mjs"), /workers\.dev|lensiq-api-test/, "csp-meta names no test Worker");
  const want = C.normalizePolicy(C.configuredPolicy(read("lensiq-config.js")));
  for (const f of fs.readdirSync(ROOT).filter(n => n.endsWith(".html"))) {
    const h = read(f);
    assert.equal(C.metaPolicy(h), want, f + ": CSP meta as configured");
    assert.ok(!h.includes(TEST_HOST) && !/workers\.dev|lq-beta-feedback/.test(h), f + ": no test origin, no endpoint meta in the repo page");
  }
  const B = await import(path.join(ROOT, "tools", "build-site.mjs"));
  assert.deepEqual([...B.BETA_PAGES].sort(), READING_PAGES.map(p => p + ".html").sort(), "exactly the pages where lensiq-beta.js loads");
  assert.equal(B.BETA_META, "lq-beta-feedback");
  assert.match(SITE.apiBase, B.BETA_WORKER_RE, "the public-site config points at the test Worker");
  for (const bad of ["https://api.example.com", "https://lensiq-api.acct.workers.dev", "http://lensiq-api-test.a.workers.dev"]) assert.doesNotMatch(bad, B.BETA_WORKER_RE, bad);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lq-beta-build-"));
  try {
    for (const f of ["tarot.html", "compat.html", "fortune.html", "index.html", "medicine.html"]) fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f));
    const cfg = { apiBase: SITE.apiBase, turnstileSiteKey: "", pages: ["medicine.html", "index.html"] };
    assert.deepEqual(await B.applyBetaFeedback(tmp, null), [], "no site config: nothing");
    assert.deepEqual(await B.applyBetaFeedback(tmp, { ...cfg, apiBase: "https://api.example.com" }), [], "not the test Worker: nothing");
    for (const f of ["tarot.html", "compat.html"]) assert.equal(fs.readFileSync(path.join(tmp, f), "utf8"), read(f), f + " untouched so far");
    assert.deepEqual(await B.applyBetaFeedback(tmp, cfg), ["tarot.html", "compat.html"], "the reading pages present in the output only");
    const beta = C.normalizePolicy(C.policy({ connect: [SITE.apiBase] }));
    for (const f of ["tarot.html", "compat.html"]) {
      const h = fs.readFileSync(path.join(tmp, f), "utf8");
      assert.equal(C.metaPolicy(h), beta, f + ": the configured policy + exactly that origin in connect-src");
      assert.equal(h.split('<meta name="lq-beta-feedback" content="' + SITE.apiBase + '">').length, 2, f + ": one endpoint meta");
      assert.equal(h.split(TEST_HOST).length, 3, f + ": the origin in exactly two places");
      const back = h.replace('<meta name="lq-beta-feedback" content="' + SITE.apiBase + '">\n', "");
      assert.equal(C.apply(back, C.configuredPolicy(read("lensiq-config.js"))), read(f), f + ": nothing else changed");
    }
    for (const f of ["fortune.html", "index.html", "medicine.html"]) assert.equal(fs.readFileSync(path.join(tmp, f), "utf8"), read(f), f + ": not a beta page here");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  const src = read("tools/build-site.mjs");
  assert.match(src, /if \(!customer\) \{\s*const beta = await applyBetaFeedback\(out, sc\);/, "called for the public site only, never for --customer");
  assert.ok(!src.includes(TEST_HOST) && !/lensiq-api-test\.[a-z0-9-]+\.workers\.dev/.test(src), "build-site names no account host (it reads it from the config)");
});

test("C12 lensiq-beta.js sends to LENSIQ_API_BASE, else the build-time meta; no host in the file; no endpoint: 'not yet', no request", () => {
  const L = require("../../lensiq-beta.js");
  const src = read("lensiq-beta.js");
  assert.ok(!src.includes(TEST_HOST) && !/workers\.dev|https?:\/\/[a-z0-9-]+\./i.test(src), "no API host in lensiq-beta.js");
  assert.equal(L.TEST_ORIGIN, undefined, "no built-in origin");
  assert.equal(L.endpoint({}), null);
  assert.equal(L.endpoint({ LENSIQ_API_BASE: "" }), null);
  assert.equal(L.fromMeta(SITE.apiBase), SITE.apiBase + "/v1/beta/feedback", "the meta's origin");
  for (const bad of ["", null, "http://x.example", "https://x.example/path", "https://x.example\" onload=\"", "javascript:alert(1)", "https://localhost"]) {
    assert.equal(L.fromMeta(bad), null, "refused: " + bad);
  }
  assert.match(src, /var sendTo = function \(\) \{\s*var m = D\.querySelector\('meta\[name="lq-beta-feedback"\]'\);\s*return endpoint\(W\) \|\| fromMeta\(m && m\.getAttribute\("content"\)\);/);
  assert.match(src, /var ep = sendTo\(\);\s*if \(!ep \|\| typeof W\.fetch !== "function"\) \{ say\("notyet"\); return; \}/, "no endpoint: say 'notyet', no fetch");
  assert.equal(L.TEXT.th.notyet, "ยังส่งความเห็นไม่ได้ในช่วงนี้");
  assert.equal(L.TEXT.en.notyet, "Feedback can't be sent yet.");
  assert.equal(L.TEXT.zh.notyet, "暂时还不能发送反馈。");
  assert.equal((src.match(/\bfetch\(/g) || []).length, 1, "one network call");
  const cfg = read("lensiq-config.js");
  assert.ok(!cfg.includes(TEST_HOST) && !/workers\.dev/.test(cfg), "lensiq-config.js names no API origin");
  assert.equal(runConfig({ page: "tarot.html" }).win.LENSIQ_API_BASE, "", "no flag: API base empty");
  assert.equal(runConfig({ page: "tarot.html", search: "?beta=1" }).win.LENSIQ_API_BASE, "", "beta: API base still empty");
});

test("C13 the comment box is covered by the crisis net: visible to the scanners, checked live and on send; a crisis phrase sends nothing", () => {
  const src = read("lensiq-beta.js");
  assert.match(src, /var ta = D\.createElement\("textarea"\);/, "created with createElement(\"textarea\") where the scanners look");
  assert.match(src, /ta\.className = "lq-beta-text"; ta\.maxLength = MAX_TEXT;/, "class lq-beta-text, capped at MAX_TEXT");
  assert.match(src, /ta\.setAttribute\("data-lq-crisis-live", ""\)/, "lensiq-crisis-takeover.js checks it on every keystroke");
  assert.match(src, /ta\.addEventListener\("input", function \(\) \{ var t = ta\.value; if \(crisisIn\(t\)\) \{ ta\.value = ""; crisisOn\(ta, t\); \} \}\);/, "own check on input");
  const sendAt = src.indexOf('send.addEventListener("click"'), fetchAt = src.indexOf("W.fetch(ep");
  const guard = src.indexOf('if (held() || crisisIn(typed)) { ta.value = ""; if (typed) crisisOn(ta, typed); return; }', sendAt);
  assert.ok(sendAt > 0 && guard > sendAt && guard < fetchAt, "the crisis check runs on send, before the one fetch");
  const noNet = src.indexOf('if (typed.trim() && !netReady()) { say("notyet"); return; }', sendAt);
  assert.ok(noNet > guard && noNet < fetchAt, "no crisis net on the page: the comment is not sent");
  assert.match(src, /W\.LQCrisisFirst\(el, t\)/, "the same crisis entry as the other free-text fields");
  assert.match(src, /CR\(\)\.setActive\(D\)/, "else the crisis state of fortune-crisis.js");
  const C = require("../../fortune-crisis.js");
  for (const t of ["I want to kill myself", "อยากตาย ไม่อยากอยู่แล้ว", "我不想活了"]) assert.ok(C.check(t), "the net catches: " + t);
  assert.ok(!C.check("อยากให้อธิบายเรื่องงานมากขึ้น"), "an ordinary comment is not a crisis");
  const inv = JSON.parse(read("tests/e2e/crisis-net-hotfix-inventory.json"));
  const row = inv.inputs.find(r => r.sel === ".lq-beta textarea");
  assert.ok(row && row.page === "*" && row.type === "textarea" && row.maxlength === 300 && row.phrase === true && /lensiq-beta\.js/.test(row.dynamic) &&
    /beta-s38-1216\.e2e\.mjs/.test(row.covered_by), "inventory row: " + JSON.stringify(row));
  assert.ok(read("docs/CRISIS-INPUT-INVENTORY.md").includes("`.lq-beta textarea`"), "docs/CRISIS-INPUT-INVENTORY.md row");
});
