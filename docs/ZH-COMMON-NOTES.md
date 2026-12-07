# i18n/zh-common.js: notes

The comments of `i18n/zh-common.js` moved here word for word (same method as tools/move-comments.mjs; JSDoc type comments and tool
directives stay in the file) so that every page that loads the file carries 1506 bytes less (docs/SPEED.md, S1 headroom,
owner entry 93). No code changed: the file parses to the same syntax tree before and after (acorn, positions dropped; checked
before writing and by tests/unit/headroom-1207.test.js). Each note gives its line in the file before the move and the code it
describes (the code on the same line, or the next code line). New notes for the file go here too.

## L1: `(window.LQI18N_Q = window.LQI18N_Q || []).push({ zh: {`

```js
/* i18n/zh-common.js — Simplified Chinese for shared UI: site nav (nav.js), footer, landing page (index.html/home.js),
 * common buttons, model-download notice, face-data vault states and PDPA/consent notices used across pages.
 * Thai is the default and lives in the markup/JS; only Chinese is listed here. Keys: see docs/I18N.md.
 * Loaded automatically by nav.js. Works before or after lensiq-i18n.js (queue pattern). */
```

## L6: `"nav.skip": "跳到正文",`

```js
// ---------- nav.js ----------
```

## L49: `"nav.retail.title": "LENSIQ Retail 概览",`

```js
// product landing pages (Round 10 product split)
```

## L103: `"nav.group.edu": "教育与考试",`

```js
// round 13: new product lines (Exam, Gate) + sector catalogue and quick wins
```

## L132: `"nav.groups.ana": "零售",`

```js
// round 14: new pages + compact desktop-bar group names
```

## L157: `"nav.group.health": "健康、安全与质量",`

```js
// round 16 (item 1): 7 work categories, category landing pages, platform group "About"
```

## L197: `"about.oss.notices": "许可证全文与版权声明（文本文件）",`

```js
// ---------- about.html ----------
```

## L201: `"foot.tagline": "面向营销与分析的计算机视觉",`

```js
// ---------- footer (shared) ----------
```

## L213: `"foot.terms": "服务条款",`

```js
// ---------- legal footer (nav.js) + reading problem reports (lensiq-report.js) ----------
```

## L242: `"เริ่ม": "开始", "เริ่มต้น": "开始", "หยุด": "停止", "หยุดชั่วคราว": "暂停", "ต่อ": "继续", "ถัดไป": "下一步", "ย`

```js
// ---------- common buttons / words (Thai text as key: usable with an empty data-i18n="") ----------
```

## L252: `"models.loading": "正在加载模型{label}{mb}（仅首次，之后可离线使用）",`

```js
// ---------- model download notice (nav.js window.LQModels) ----------
```

## L257: `"vault.enc": "人脸特征数据已加密（AES-GCM），密钥仅存于本浏览器",`

```js
// ---------- face-data vault (lensiq-facevault.js STATE_TH equivalents) ----------
```

## L262: `"pdpa.camera.notice": "本区域使用摄像头进行匿名统计分析。画面在本设备上处理，不会上传，也不保存人脸图像。",`

```js
// ---------- PDPA / consent notices (shared components) ----------
```

## L271: `"home.form.demo.b": "演示模式：",`

```js
// ---------- index.html ----------
```

## L326: `"help.line.label": "求助热线",`

```js
// ---------- help line on every fortune page (fortune-crisis.js HELP; numbers verified in docs/CRISIS-RESOURCES.md) ----------
```

## L328: `"call.1323.btn": "想找人倾听？拨打 1323",`

```js
// tap-to-call help lines (lensiq-helpline.js LINES; tools/helpline.mjs --check keeps them equal)
```

## L359: `"common.recheck": "请再次核对，结果可能有误。",`

```js
// ---------- owner decision 223: the result line and the two plain lines per product (TH in each page's markup) ----------,
```
