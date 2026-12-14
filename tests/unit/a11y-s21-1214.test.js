"use strict";
// tests/unit/a11y-s21-1214.test.js — slot S21 (owner inbox entry 140): the three HIGH findings of the Codex accessibility
// report (codex-reports/audit/a11y.md, advice only, each checked against the code) + the low-risk items found real.
// Written and locked BEFORE the code (~/LENSIQ-field/evals/a11y-s21-1214/). Unit tests only (no new e2e file: Chrome shards are
// near their 50-min ceiling). On origin/main b2137093: B1, B2, B3, P1, P2, P3 fail; L1 passes there (the finding was not real:
// the shared language core already sets <html lang> on booth.html; L1 keeps it that way).
//   B1 booth.js joinChoices(frame): the ids a multi-face frame offers (recognised only, no repeats, frame order) = the boxes a
//      pointer tap can pick; pure, does not touch the state
//   B2 booth.js joinPickEl(doc, ids, onPick): a real keyboard control — role="group" named by a visible caption (aria-labelledby),
//      one <button type="button"> per id (Tab / Enter / Space are native), button text = the id drawn on its face box, a click
//      calls onPick(id) exactly like tapping that box (markJoin)
//   B3 booth.js wiring: join() shows the buttons when more than one recognised face is in frame; markJoin clears them; the
//      caption has EN/ZH run-time text (no Thai in EN/ZH); booth.html bumps booth.js / booth.css / *-rt-booth.js ?v (EN = ZH
//      version), booth.css gives the buttons a 44 px target, the global :focus-visible outline stays in styles.css
//   P1 every <canvas> of palm.html and faceread.html is either aria-hidden="true" or role="img" with an accessible name
//      (aria-label translated through data-i18n-attr, or aria-labelledby to an element of the page)
//   P2 the live camera overlays #plOverlay / #frOverlay are named; #plEditCanvas is described by a text alternative that says the
//      lines can be left as drawn (#plEditKbd, hidden, translated); #pv2Canvas (dormant v2) keeps its run-time name from
//      palm-v2-ui.js (L("canvasAria"), set when v2 starts; an aria-labelledby would override it); new keys exist in the EN
//      and ZH dictionaries, EN/ZH contain no Thai, simple wording (no accuracy words)
//   P3 the dormant palm v2 radio groups have no literal English aria-label (mode / hand / school): translated or labelled by text;
//      ?v of the page dictionaries bumped on every page that loads them (one ?v per script)
//   L1 booth.html language: the shared core (lensiq-i18n.js, loaded by nav.js) sets document.documentElement.lang on switch and on
//      the first load from the stored language (th / en / zh-Hans); no booth script writes <html lang>
// RELOCK relock1 (2026-12-14, same slot, before the code commit; ~/LENSIQ-field/evals/a11y-s21-1214/relock1/): test fault only —
//      eslint no-regex-spaces in B3 ("\n  \}" written as the equal "\n {2}\}") and one P1 line over the 200-character format
//      limit wrapped. Same assertions, same expected values; nothing loosened.
// RELOCK relock2 (2026-12-14, slot S21 fix S21-A after the rebuild on main 8fa006b7; ~/LENSIQ-field/evals/a11y-s21-1214/relock2/):
//      main already serves zh-fortune-palm.js at ?v=22 (S19), so the new palm keys need ?v >= 23; P3 now requires ?v >= 23 on
//      both the preload and the script line of palm.html (tightened only; every other assertion unchanged).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const TH = /[ก-๛]/;
const B = require("../../booth.js");

/** the dictionary object of an i18n/<l>-*.js file (both shapes: `var dict = { en: {...} }` and LQI18N_RT push lists) */
function dictOf(file) {
  const out = {};
  const win = { LQI18N_RT: [], LQI18N_Q: [], LQI18N: { add(a, b) { Object.assign(out, typeof a === "string" ? b : (a.en || a.zh || {})); } } };
  win.window = win;
  vm.runInNewContext(read(file), { window: win, self: win, globalThis: win });
  for (const d of win.LQI18N_RT) Object.assign(out, d);
  for (const d of win.LQI18N_Q) Object.assign(out, d.en || d.zh || d);
  return out;
}
const tagAttrs = tag => Object.fromEntries([...tag.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].slice(1).map(m => [m[1], m[2] === undefined ? "" : m[2]]));
const ver = (html, src) => { const m = new RegExp('src="' + src.replace(/[.?]/g, "\\$&") + '\\?v=(\\d+)"').exec(html); return m ? +m[1] : null; };

test("B1 booth joinChoices: recognised ids of the frame, no repeats, frame order; pure", () => {
  assert.equal(typeof B.joinChoices, "function", "booth.js exports joinChoices");
  const frame = [{ id: "V3", box: {} }, { id: null, box: {} }, { id: "V1", box: {} }, { id: "V3", box: {} }, { box: {} }, { id: "V7", box: {} }];
  const copy = JSON.stringify(frame);
  assert.deepEqual(Array.from(B.joinChoices(frame)), ["V3", "V1", "V7"]);
  assert.equal(JSON.stringify(frame), copy, "frame unchanged");
  assert.deepEqual(Array.from(B.joinChoices([])), []);
  assert.deepEqual(Array.from(B.joinChoices(null)), []);
});

test("B2 booth joinPickEl: a named group of real buttons; a click picks that id like a tap", () => {
  assert.equal(typeof B.joinPickEl, "function", "booth.js exports joinPickEl");
  const made = [];
  const el = tag => {
    const n = { tagName: tag.toUpperCase(), attrs: {}, children: [], listeners: {}, textContent: "", id: "", className: "", type: "",
      setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      appendChild(c) { this.children.push(c); return c; }, append(...c) { this.children.push(...c); },
      addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); } };
    made.push(n); return n;
  };
  const doc = { createElement: el };
  const picked = [];
  const g = B.joinPickEl(doc, ["V3", "V1"], id => picked.push(id));
  assert.equal(g.getAttribute("role"), "group");
  const lbl = g.getAttribute("aria-labelledby");
  assert.ok(lbl, "group named by a visible caption");
  const cap = made.find(n => n.id === lbl);
  assert.ok(cap && TH.test(cap.textContent) && g.children.includes(cap), "caption inside the group, Thai source text");
  const btns = g.children.filter(n => n.tagName === "BUTTON");
  assert.equal(btns.length, 2);
  btns.forEach((b, i) => {
    assert.equal(b.type || b.getAttribute("type"), "button");
    assert.equal(b.textContent, ["V3", "V1"][i], "button text = id on the face box");
    assert.match(b.className, /\bbtn\b/);
    assert.equal(b.getAttribute("tabindex"), null, "native tab order");
  });
  for (const f of btns[1].listeners.click || []) f({});
  assert.deepEqual(picked, ["V1"]);
});

test("B3 booth wiring, texts, ?v, focus and target size", () => {
  const js = read("booth.js");
  const join = /function join\(\) \{[\s\S]*?\n {2}\}/.exec(js);
  assert.ok(join, "join()");
  assert.match(join[0], /known\.length > 1\)[^\n]*showJoinPick\(known\)/, "more than one face: show the buttons");
  const mark = /function markJoin\(id\) \{[\s\S]*?\n {2}\}/.exec(js);
  assert.ok(mark && /clearJoinPick\(\)/.test(mark[0]), "markJoin clears the buttons");
  assert.match(js, /function showJoinPick\(ids\) \{[^\n]*joinPickEl\(document, ids, markJoin\)/, "buttons call markJoin (same as a tap)");
  const cap = /const JOIN_PICK_CAP = "([^"]+)"/.exec(js);
  assert.ok(cap && TH.test(cap[1]), "Thai caption constant");
  for (const l of ["en", "zh"]) {
    const d = dictOf(`i18n/${l}-rt-booth.js`);
    assert.ok(d[cap[1]], `${l}-rt-booth.js has the caption`);
    assert.ok(!TH.test(d[cap[1]]), `${l} caption has no Thai`);
  }
  const html = read("booth.html");
  assert.ok(ver(html, "booth.js") >= 13, "booth.js ?v bumped");
  assert.ok(/booth\.css\?v=(\d+)/.exec(html)[1] >= 7, "booth.css ?v bumped");
  const zr = ver(html, "i18n/zh-rt-booth.js");
  assert.ok(zr >= 4, "zh-rt-booth.js ?v bumped (en-rt-booth.js follows the same ?v)");
  assert.match(read("booth.css"), /\.join-pick\{[^}]*\}[^\n]*\.join-pick \.btn\{[^}]*min-height:44px/, "44 px buttons");
  assert.match(read("styles.css"), /:focus-visible\{outline:2px solid var\(--aqua\)/, "visible focus outline kept");
});

function canvases(file) { return [...read(file).matchAll(/<canvas\b[^>]*>/g)].map(m => tagAttrs(m[0])); }
test("P1 palm / faceread: every canvas is hidden from AT or a named image", () => {
  for (const f of ["palm.html", "faceread.html"]) {
    const html = read(f);
    for (const a of canvases(f)) {
      if (a["aria-hidden"] === "true" || a.hidden === "") continue;
      if (f === "palm.html" && a.id === "pv2Canvas") {
        assert.match(read("palm-v2-ui.js"), /\$\("#pv2Canvas"\)\.setAttribute\("aria-label", L\("canvasAria"\)\)/);
        assert.equal(a["aria-labelledby"], undefined); continue;
      }
      assert.equal(a.role, "img", `${f} #${a.id} role="img"`);
      if (a["aria-labelledby"]) { for (const id of a["aria-labelledby"].split(/\s+/)) assert.match(html, new RegExp(`id="${id}"`), `${f} #${a.id} label ${id}`); continue; }
      assert.ok(a["aria-label"] && TH.test(a["aria-label"]), `${f} #${a.id} Thai aria-label`);
      assert.match(a["data-i18n-attr"] || "", /aria-label:[\w.]+/, `${f} #${a.id} translated aria-label`);
    }
  }
});

test("P2 overlays named, edit canvas described, keys in EN / ZH, calm wording", () => {
  const palm = read("palm.html"), fr = read("faceread.html");
  const at = (html, id) => tagAttrs(new RegExp(`<canvas\\b[^>]*id="${id}"[^>]*>`).exec(html)[0]);
  const need = { "palm.overlayAria": ["palm", at(palm, "plOverlay")], "faceread.overlayAria": ["faceread", at(fr, "frOverlay")] };
  for (const [k, [p, a]] of Object.entries(need)) {
    assert.equal(a.role, "img"); assert.equal(a["data-i18n-attr"], "aria-label:" + k, k);
    for (const l of ["en", "zh"]) { const d = dictOf(`i18n/${l}-fortune-${p}.js`); assert.ok(d[k] && !TH.test(d[k]), `${l} ${k}`); }
  }
  const ed = at(palm, "plEditCanvas");
  assert.ok((ed["aria-describedby"] || "").split(/\s+/).includes("plEditKbd"), "#plEditCanvas described by #plEditKbd");
  const kbd = /<([a-z]+) id="plEditKbd" hidden data-i18n="palm\.editKbd">([^<]+)<\/\1>/.exec(palm);
  assert.ok(kbd && TH.test(kbd[2]), "#plEditKbd hidden Thai text with key palm.editKbd");
  for (const l of ["en", "zh"]) {
    const d = dictOf(`i18n/${l}-fortune-palm.js`);
    assert.ok(d["palm.editKbd"] && !TH.test(d["palm.editKbd"]), `${l} palm.editKbd`);
    for (const k of ["palm.editKbd", "palm.overlayAria"]) assert.doesNotMatch(d[k], /accura|precise|guarantee|准确|精准|保证/i, `${l} ${k} calm wording`);
  }
  assert.doesNotMatch(kbd[2], /แม่น|ถูกต้อง|รับประกัน/, "Thai calm wording");
});

test("P3 palm v2 radio groups not named in literal English; dictionary ?v bumped on every page", () => {
  const palm = read("palm.html");
  for (const g of palm.match(/<div class="seg" role="radiogroup"[^>]*>/g)) {
    const a = tagAttrs(g);
    assert.ok(!/^(mode|hand|school)$/.test(a["aria-label"] || ""), "literal English group name: " + g);
    assert.ok(a["aria-labelledby"] || (TH.test(a["aria-label"] || "") && /aria-label:/.test(a["data-i18n-attr"] || "")), "named: " + g);
    if (a["aria-labelledby"]) assert.match(palm, new RegExp(`id="${a["aria-labelledby"]}"`));
  }
  for (const l of ["en", "zh"]) { const d = dictOf(`i18n/${l}-fortune-palm.js`); for (const k of ["palm.pv2.modeAria", "palm.pv2.handAria"]) assert.ok(d[k] && !TH.test(d[k]), `${l} ${k}`); }
  assert.ok(ver(palm, "i18n/zh-fortune-palm.js") >= 23, "palm dictionary ?v bumped past main's 22 (S19)");
  assert.ok(+(/href="i18n\/zh-fortune-palm\.js\?v=(\d+)"/.exec(palm) || [0, 0])[1] >= 23, "palm dictionary preload ?v bumped past 22");
  for (const p of ["faceread.html", "teamface.html"]) assert.ok(ver(read(p), "i18n/zh-fortune-faceread.js") >= 21, p + " faceread dictionary ?v bumped");
  for (const p of ["palm.html", "faceread.html"]) {
    const h = read(p);
    for (const m of h.matchAll(/href="(i18n\/zh-fortune-[\w-]+\.js)\?v=(\d+)"/g)) assert.equal(ver(h, m[1]), +m[2], p + " preload ?v = script ?v: " + m[1]);
  }
});

function runCore(stored, readyState) {
  const store = new Map(stored ? [["lq-lang", stored]] : []);
  const de = { lang: "th" }, ready = [];
  const doc = { documentElement: de, readyState, head: { appendChild() {} }, body: null, title: "",
    addEventListener(t, f) { if (t === "DOMContentLoaded") ready.push(f); }, querySelectorAll: () => [], createElement: () => ({}) };
  const win = { document: doc, location: { search: "" }, localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v) },
    addEventListener() {}, dispatchEvent() { return true }, CustomEvent: function () {}, URLSearchParams, Promise, setTimeout, WeakMap };
  win.window = win;
  vm.runInNewContext(read("lensiq-i18n.js"), win);
  return { de, ready, I: win.LQI18N };
}
test("L1 booth.html <html lang> follows the language (shared core): switch and first load", async () => {
  const html = read("booth.html");
  assert.match(html, /^<!doctype html>\n<html lang="th">/, "Thai first paint");
  assert.match(html, /<script src="nav\.js\?v=\d+"><\/script>/, "booth.html loads nav.js");
  assert.match(read("nav.js"), /\[\["lensiq-i18n\.js", !window\.LQI18N\]/, "nav.js loads the shared core");
  for (const [st, want] of [["en", "en"], ["zh", "zh-Hans"]]) {
    const a = runCore(st, "loading");
    assert.equal(a.de.lang, want, "stored " + st + ": lang set while loading");
    a.ready.forEach(f => f()); await new Promise(r => setTimeout(r, 5));
    assert.equal(a.de.lang, want, "stored " + st + ": lang after DOMContentLoaded");
    const b = runCore(st, "complete"); await new Promise(r => setTimeout(r, 5));
    assert.equal(b.de.lang, want, "stored " + st + ": page already loaded");
  }
  const c = runCore(null, "complete");
  assert.equal(c.de.lang, "th");
  c.I.setLang("zh"); await new Promise(r => setTimeout(r, 5)); assert.equal(c.de.lang, "zh-Hans", "switch to zh");
  c.I.setLang("en"); await new Promise(r => setTimeout(r, 5)); assert.equal(c.de.lang, "en", "switch to en");
  c.I.setLang("th"); await new Promise(r => setTimeout(r, 5)); assert.equal(c.de.lang, "th", "switch back to th");
  for (const s of [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]).filter(s => !/^vendor\//.test(s) && s !== "lensiq-i18n.js")) {
    assert.doesNotMatch(read(s), /documentElement\.lang\s*=(?!=)|documentElement\.setAttribute\(\s*["']lang/, s + " writes <html lang>");
  }
});
