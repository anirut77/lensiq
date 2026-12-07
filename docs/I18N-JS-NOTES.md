# lensiq-i18n.js: notes

The comments of `lensiq-i18n.js` moved here word for word (same method as tools/move-comments.mjs; JSDoc type comments and tool
directives stay in the file) so that every page that loads the file carries 4977 bytes less (docs/SPEED.md, S1 headroom,
owner entry 93). No code changed: the file parses to the same syntax tree before and after (acorn, positions dropped; checked
before writing and by tests/unit/headroom-1207.test.js). Each note gives its line in the file before the move and the code it
describes (the code on the same line, or the next code line). New notes for the file go here too.

## L1: `(function (root) {`

```js
/* lensiq-i18n.js — LENSIQ shared i18n (Thai default, English, Simplified Chinese). No third-party requests, no dependencies.
 *
 *   LQI18N.add({ zh: { "home.hero.title": "…" }, th: { … } })   // or LQI18N.add("zh", {...})
 *   LQI18N.t("key", { n: 3 })   -> text in the current language; "{n}" placeholders filled from vars
 *                                  lookup: current lang -> th -> the key itself (so a Thai sentence can be its own key)
 *   LQI18N.lang                 -> "th" | "en" | "zh" ; LQI18N.lang = "en" or LQI18N.setLang("en") switches and persists
 *   LQI18N.apply(root?)         -> re-translates [data-i18n] / [data-i18n-attr] under root (default: document)
 *   window "lq-lang" event       -> CustomEvent detail {lang, prev, init} after every switch (and once at start-up
 *                                  when the stored language is not Thai) — pages re-render their dynamic text on it
 *
 * Markup:
 *   <h2 data-i18n="home.how.title">เริ่มใช้งานได้ใน 3 ขั้นตอน</h2>    the Thai in the markup is the default; it is
 *       remembered and restored when switching back to Thai. Elements with child elements: only the first non-empty
 *       direct text node is replaced (icons such as <svg> are kept).
 *   <h2 data-i18n>เริ่มใช้งานได้ใน 3 ขั้นตอน</h2>                     empty value = the Thai text itself is the key
 *   <input data-i18n-attr="placeholder:home.form.msg.ph;aria-label:home.form.msg">
 *   Text is always set as text (never HTML).
 * Persistence: localStorage "lq-lang" (ignored if storage is blocked). ?lang=th|en|zh in the URL overrides and persists.
 * <html lang> becomes "th", "en" or "zh-Hans".
 * English dictionaries are loaded on demand (same origin): when English is chosen, every <script src="i18n/zh-X.js">
 * on the page gets its sibling i18n/en-X.js injected (zh-kb-* → en-kb-*: the English reading data for fortune-ai.js); the language is applied
 * (and "lq-lang" fired) once they have loaded, so page code re-renders with English already available.
 * Dictionaries: i18n/zh-common.js (nav, footer, shared components) is loaded by nav.js; page dictionaries
 * i18n/zh-<page>.js may load before this file — they push into window.LQI18N_Q, drained here. See docs/I18N.md.
 *
 * Coverage (for translators / CI):
 *   LQI18N.coverage(root?, {top, all, lang}) -> {thai, cjk, latin, kept, pct, nodes, mixed, attrs, top:[{text, path, thai, mixed}]}
 *                                  visible text + text attributes (placeholder/title/aria-label/alt) + <title>;
 *                                  pct = Thai letters / (Thai + Chinese letters) * 100 (English: Thai + Latin letters). Content that is meant to stay
 *                                  Thai (sample data, Thai names) is excluded when marked lang="th" or translate="no".
 *   ?i18n=debug (or localStorage "lq-i18n-debug" = "1") -> dev overlay in 中文 mode: Thai leftovers outlined in red,
 *                                  a badge with the live Thai % (click it to log the list). tools/zh-coverage.mjs
 *                                  runs the same measurement headless on every page.
 */
```

## L48: `var orig = typeof WeakMap !== "undefined" ? new WeakMap() : null;`

```js
// element -> {text, attrs:{}} Thai originals
```

## L60: `function storeSet(v) { try { if (root.localStorage) root.localStorage.setItem(KEY, v); } catch (e) {`

```js
/* blocked storage */
```

## L88: `function firstText(el) {`

```js
// ---------- DOM ----------
```

## L98: `function pick(k, thai, l) {`

```js
// Thai = the markup's own text (source of truth, so renames in HTML/JS need no dictionary change);
```

## L99: `function pick(k, thai, l) {`

```js
// other languages = dictionary entry, else the Thai text. Thai dictionary is used only when the markup is empty.
```

## L105: `var w = el.querySelectorAll ? el.querySelectorAll(":scope > span.lq-run") : [], q;`

```js
// nav.js .lq-run / <lq-t> wrappers: back to plain text first (re-applied)
```

## L125: `if (!attr || /^on/i.test(attr) || attr === "href" || attr === "src") return;`

```js
// text attributes only
```

## L159: `try { root.dispatchEvent(new root.CustomEvent("lq-lang", { detail: { lang: cur, prev: prev, init: !!`

```js
/* ignore */
```

## L173: `var o = {}; for (var k in opts || {}) o[k] = opts[k]; o.loaded = true; o.persist = false; o.prevLang`

```js
// load the English dictionaries first, then switch (page code re-renders on "lq-lang" with English available)
```

## L174: `var o = {}; for (var k in opts || {}) o[k] = opts[k]; o.loaded = true; o.persist = false; o.prevLang`

```js
// init = false: page code renders before the English dictionaries arrive, so it must re-render now even at start-up
```

## L175: `var o = {}; for (var k in opts || {}) o[k] = opts[k]; o.loaded = true; o.persist = false; o.prevLang`

```js
// (pages skip start-up events "when nothing changed from Thai")
```

## L177: `var kb = lazyKb().map(function (u) { return lazyScript(u).catch(function () { /* reported by ready()`

```js
// a page's Chinese reading data (i18n/zh-kb-*, <script type="text/lq-lazy">) loads on demand too, before the switch; a file
```

## L178: `var kb = lazyKb().map(function (u) { return lazyScript(u).catch(function () { /* reported by ready()`

```js
// that fails does not stop the switch (fortune-depth.js ready() then shows a plain error instead of the reading)
```

## L179: `var kb = lazyKb().map(function (u) { return lazyScript(u).catch(function () {`

```js
/* reported by ready() */
```

## L193: `var loading = {};`

```js
// ---------- on-demand dictionaries: i18n/zh-X.js -> i18n/<lang>-X.js ----------
```

## L201: `if (!m || (/^kb-/.test(m[2]) && l !== "en")) continue;`

```js
// zh-kb-* is Chinese reading data: its English sibling (en-kb-*) is the English reading data, other languages skip it
```

## L204: `jobs.push(lazyScript(url).catch(function () {`

```js
/* a missing dictionary leaves the Thai text */
```

## L206: `return Promise.all(jobs).then(function () {`

```js
/* done */
```

## L227: `var TH1 = /[\u0E01-\u0E3A\u0E40-\u0E5B]/, TH_RE = /[\u0E01-\u0E3A\u0E40-\u0E5B]/g, ZH_RE = /[\u3400-`

```js
// ---------- coverage measurement + dev overlay ----------
```

## L228: `var TH1 = /[\u0E01-\u0E3A\u0E40-\u0E5B]/, TH_RE = /[\u0E01-\u0E3A\u0E40-\u0E5B]/g, ZH_RE = /[\u3400-`

```js
// Thai letters (not the ฿ sign U+0E3F, which English and Chinese text keep for prices)
```

## L274: `if (el.closest(KEEP_SEL)) { res.kept += count(v, TH_RE); continue; }`

```js
// Thai on purpose (lang="th" content, names)
```

## L345: `tf: function (key, thai, vars) { return has(key) || has(key, "th") ? t(key, vars) : fill(thai, vars)`

```js
/** a small helper for page code: text for the current language, with a Thai fallback when the key is unknown */
```

## L355: `var q = root.LQI18N_Q;`

```js
// dictionaries queued before this file loaded (i18n/zh-<page>.js pattern)
```

## L360: `var want = null;`

```js
// start-up language: ?lang= > localStorage > Thai
```

## L366: `var start = function () { setLang(want, { init: true, force: true, prevLang: "th" }); };`

```js
// English: LQI18N.lang reads "en" while its dictionaries load (page code renders in English from the start);
```

## L367: `var start = function () { setLang(want, { init: true, force: true, prevLang: "th" }); };`

```js
// the "lq-lang" event still reports prev = "th"
```
