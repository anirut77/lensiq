# lensiq-config.js: full notes per setting

The long comments of `lensiq-config.js` moved here word for word on 2026-11-19 (branch help-budget) so that every page
that loads the config file (help.html first, at 400 KB against its 400 KB speed budget, and admin.html) carries about
14 KB less. No code changed: the JavaScript tokens of the file are identical before and after (checked with acorn). Each
setting in `lensiq-config.js` keeps a one-line summary; the full original text is below, in file order. Edit a setting's
note here, not in the config file. See docs/SPEED.md "Comments moved out of lensiq-config.js".

```text
/* lensiq-config.js — LENSIQ site settings (change here, not in page code).
 * LENSIQ_API_BASE: API server for AI readings, usage statistics and payments. "" (default) = no separate backend: AI readings use
 *   the page's own server (server.py) if any, else the on-device composer; no statistics, nothing sent, every page works offline.
 *   Cloudflare Worker (backend/, docs/BACKEND.md): set it to "https://api.example.com" (keeping a value set earlier),
 *   then run node tools/csp-meta.mjs (adds the origin to connect-src) and set ALLOWED_ORIGINS on the Worker
 *   (old server.py: LENSIQ_ALLOW_ORIGIN=https://<user>.github.io on the server, AI-SETUP.md) */

/* LENSIQ_TURNSTILE_SITEKEY: Cloudflare Turnstile site key for the AI writing assistant on the Worker (pairs with the secret
 *   TURNSTILE_SECRET). "" (default) = off; **set it before going live** (keeps bots off the AI quota), then run node tools/csp-meta.mjs
 *   (adds https://challenges.cloudflare.com to the CSP only when set) */

/* LENSIQ_GOOGLE_CLIENT_ID: OAuth 2.0 Web client ID from Google Cloud Console for member "Sign in with Google"; public, not a
 *   secret; must match GOOGLE_CLIENT_ID in backend/wrangler.toml. "" (default) = no membership: no sign-in button, no reading limit.
 *   After setting it run node tools/csp-meta.mjs (adds https://accounts.google.com/gsi/ only then). Google's script loads only when
 *   the visitor taps sign-in (docs/BACKEND.md "Member sign-in"). */

/* LENSIQ_ANALYTICS: เมื่อตั้ง LENSIQ_API_BASE แล้ว จะโหลด lensiq-api.js + lensiq-analytics.js (ถามความยินยอมก่อนเสมอ,
 *   เคารพ Do-Not-Track) และ lensiq-fortune-hook.js บนหน้าดูดวง — ตั้งเป็น false เพื่อปิดสถิติทั้งหมด */

/* LENSIQ_MERIT_INTEREST_FORM (Merit MVP, 2026-11-12): แบบฟอร์ม "แจ้งความสนใจบริการทำบุญแทน" ใต้คำแนะนำตามความเชื่อบนหน้าดูดวง
 *   false (ค่าเริ่มต้น) = ไม่แสดงส่วนบริการแบบเสียเงินเลย — คำแนะนำฟรียังแสดงตามปกติ
 *   ห้ามเปิดจนกว่าทนายตอบ CTO-BRIEF L42 / L43 และเจ้าของตัดสินใจ — ต้องเปิดคู่กับ MERIT_INTEREST_FORM = "on" บน Worker
 *   (ตั้ง true อย่างเดียวไม่มีผล ถ้าเซิร์ฟเวอร์ไม่ตอบว่าเปิด) และไม่แสดงเลยระหว่างสถานะวิกฤตของหน้าดูดวง (เฉพาะเซสชันเบราว์เซอร์, L59) */

/* LENSIQ_ORG_ACCOUNTS (org-p1, 2026-11-14): short organisation accounts (name, billing details, admins / staff, invite links,
 *   data export) on the account page (account-org.js) and the "organisation" tab of the back office. false (default) = nothing
 *   shown, no organisation request sent; do not turn on before the owner approves. Needs ORG_ACCOUNTS = "on" on the Worker too
 *   (true alone does nothing if the server does not say it is on); only a real true counts. */

/* LENSIQ_FACEPARSE: the outfit studio uses BiSeNet (vendor/models/faceparse-bisenet-r18-q8.onnx) instead of the default model.
 *   false (default) = MediaPipe Selfie Multiclass (Apache-2.0, commercial use allowed). true = BiSeNet, trained on CelebAMask-HQ
 *   (research / non-commercial only; file not in git): only with the model file and a licence (vendor/models/FACEPARSE-LICENSE.txt)
 *   or for testing with ?faceparse=1 */

/* LENSIQ_AGE_GENDER: ตัวเลือก "ใช้อายุ/เพศ" ของป้ายโฆษณา (signage.html) — โมเดล face-api.js ageGenderNet ฝึกจาก UTKFace
 *   (ข้อมูลอนุญาตเฉพาะงานวิจัย ไม่ใช่เชิงพาณิชย์ — LICENSES/THIRD_PARTY.md F5) โหลดเฉพาะเมื่อเปิดตัวเลือกนี้เท่านั้น
 *   ใช้ได้เฉพาะในโหมดเดโมงานวิจัย (ดู LENSIQ_PROFILE ด้านล่าง) · false = ซ่อนตัวเลือกและไม่โหลดโมเดลเลยแม้ในโหมดเดโม */

/* LENSIQ_FORTUNE_STRAIGHT (owner decision 2026-11-12: APPROVED; switched OFF again 2026-11-12 23:5x by the owner's standing
 *   order "if the fresh crisis review fails, turn it off immediately": docs/INCIDENT-2026-11-12-STRAIGHT-OFF.md): ตัวเลือก
 *   "ดูตรง ๆ / Read it straight / 直说" บนหน้าดูดวง · ต้องยืนยันอายุ 18+ ก่อน (จำไว้ในเครื่อง) · ผู้ที่ยังไม่ยืนยันหรือปิดตัวเลือก
 *   ได้ถ้อยคำนุ่มนวล · ระหว่างที่ตาข่ายวิกฤต ขั้นถามความรู้สึก หรือการ์ดช่วยเหลือทำงาน ไม่มีโหมดตรงและไม่มีเคล็ด/ของมงคล
 *   false = ซ่อนตัวเลือกทั้งหมด (tests/unit/fortune-honest.test.js ตรวจค่าที่ส่งมอบ) */

/* LENSIQ_LOOK_SALON (owner decision 2026-11-14, ข้อแนะนำการแต่งลุค ตัวเลือก ก): "โหมดร้าน" ของข้อแนะนำการแต่งลุค (แสดงชื่อแบบจาก
 *   แคตตาล็อกที่ร้านพิมพ์เอง) ปิดตายจนกว่าจะมีขั้นตอนให้คน (เจ้าของหรือ admin) อนุมัติข้อความที่ร้านพิมพ์ก่อนแสดง
 *   (docs/BEAUTY-IMAGE-DESIGN.md §4) ขั้นตอนนี้ยังไม่ได้สร้าง · ตั้ง true อย่างเดียวไม่มีผล: lensiq-look.js ต้องมีขั้นตอนอนุมัติด้วย
 *   ข้อแนะนำแบบคงที่ 31 ข้อและภาพตัวอย่างสดไม่ขึ้นกับสวิตช์นี้ (เทสต์ look ที่ล็อกไว้ 2026-11-14 ตรวจค่าที่ส่งมอบ: evals-locks/beauty-look.sha256) */

/* LENSIQ_EXPRESSION (round 16): โมเดลสีหน้า face-api.js faceExpressionNet (ข้อมูลฝึกไม่ชัดเรื่องสิทธิ์ — F5) ที่หน้า neuro,
 *   signage (ยิ้ม/Valence/อารมณ์), booth (สีหน้าหลัก/Valence) และ photobooth (ตรวจสีหน้ารูปติดบัตร) ใช้
 *   ใช้ได้เฉพาะในโหมดเดโมงานวิจัย · false = ไม่โหลดแม้ในโหมดเดโม */

/* LENSIQ_RESEARCH_DEMO (round 16): สวิตช์ "เดโมงานวิจัย" ของแต่ละเครื่อง (cameras.html#profile และหน้าที่ใช้โมเดลวิจัย)
 *   true (ค่าเริ่มต้น) = ผู้ใช้เปิดเดโมงานวิจัยในเครื่องตัวเองได้ (ปิดไว้เป็นค่าเริ่มต้น จำไว้ในเครื่อง ปิดกลับได้ตลอด)
 *   false = **การติดตั้งให้ลูกค้า: ล็อกปิด** สวิตช์ใช้ไม่ได้ และไม่มีทางเปิดโมเดลอายุ/เพศหรือสีหน้าได้เลย
 *   (แก้บรรทัดนี้เป็น window.LENSIQ_RESEARCH_DEMO = false; ในชุดไฟล์ที่ส่งให้ลูกค้า) */

/* LENSIQ_PC_THAI_EQUIV (round 17 P9): การ์ด "โหมดเดินทาง" ในหน้าตรวจสินค้า (medicine.html, lensiq-pc-travel.js) แสดงรายชื่อสินค้าในไทย
 *   ที่มีตัวยาเดียวกับสินค้าต่างประเทศ (จาก TMT ฉบับ 17 ก.พ. 2563, CC BY — เป็นรายชื่อ ไม่ใช่คำแนะนำ ไม่ใช่ทะเบียน อย.)
 *   false (ค่าเริ่มต้น) = ปิด: การ์ดบอกว่ารอหนังสืออนุญาตใช้ข้อมูลทะเบียนจาก อย. (CTO-BRIEF L13) และให้ชื่อสามัญไปถามเภสัชกร
 *   true = เปิด (เจ้าของตัดสินใจเท่านั้น) · ต้องเป็น true จริงเท่านั้น ค่าอื่นถือว่าปิด */

/* LENSIQ_PROFILE: ชุดค่าการติดตั้ง — "commercial" (ค่าเริ่มต้นตั้งแต่ round 16: โหมดลูกค้า ทุกเว็บรวม GitHub Pages) | "demo"
 *   โหมดลูกค้า: LENSIQ_AGE_GENDER = LENSIQ_EXPRESSION = LENSIQ_FACEPARSE = false — ไม่โหลดและไม่แสดงโมเดลอายุ/เพศ (UTKFace)
 *   และโมเดลสีหน้า · BiSeNet (ไม่ใช่เชิงพาณิชย์) ปิดค่าเริ่มต้น ลิงก์ทดสอบ ?faceparse=1 ใช้ได้เฉพาะเมื่อ LENSIQ_PROFILE === "demo" และเปิดเดโมงานวิจัย
 *   (PBHQ.faceparseAllowed ใน photobooth-hq.js ใช้ทั้ง studio.js และ photobooth-hq.js;
 *   ไฟล์โมเดลไม่อยู่ใน git จึงโหลดไม่ได้บนเว็บสาธิต) · โมเดลตรวจจับ/จุดใบหน้า/จดจำใบหน้าของ face-api.js ยังทำงานเหมือนเดิม
 *   (ยังรอความเห็นทนายความ LICENSES/THIRD_PARTY.md F5/F6 ป้าย "โมเดลใบอนุญาตวิจัย" บนหน้ากล้องจึงยังแสดงอยู่)
 *   "demo" = เดโมงานวิจัย: เปิดจากสวิตช์ในเครื่อง (localStorage "lq-research-demo" = "on") หรือผู้ติดตั้งตั้ง
 *   window.LENSIQ_PROFILE = "demo" ก่อนโหลดไฟล์นี้ (เครื่องสาธิต) — สวิตช์ในเครื่องยังปิดกลับได้
 *   ล็อกโหมดลูกค้า (สวิตช์เปิดไม่ได้): LENSIQ_RESEARCH_DEMO = false หรือผู้ติดตั้งตั้ง LENSIQ_PROFILE = "commercial" ไว้ก่อน
 *   ค่าเดิมของ round 12: localStorage "lq-profile" = "commercial" ยังหมายถึงปิดเดโมงานวิจัยในเครื่องนี้
 *   ผลรวมอยู่ใน window.LENSIQ_RESEARCH = { on, locked: null | "operator" | "profile", key } (lensiq-research.js ใช้แสดงสวิตช์) */

/* LENSIQ_SELLER: ข้อมูลผู้ให้บริการ/ผู้ขาย — แหล่งเดียวที่หน้า ช่วยเหลือ ข้อกำหนด ความเป็นส่วนตัว (legal.js) แบบฟอร์มติดต่อ
 *   (lensiq-leads.js) และหน้าราคาอ่านไปแสดง กรอกที่นี่ที่เดียวแล้วทุกหน้าเปลี่ยนตาม ช่องที่ว่างจะแสดงข้อความกลาง
 *   "รายละเอียดผู้ให้บริการจะประกาศก่อนเปิดขาย / ติดต่อผ่านแบบฟอร์ม" แทนวงเล็บ [..]
 *   sales_open: true เฉพาะเมื่อเปิดขายจริงแล้ว — node tools/check-legal.mjs จะล้มเหลวถ้า sales_open (หรือ BILLING_ENABLED/
 *   FREE_MODE=false ใน backend/wrangler.toml) แต่ช่องที่จำเป็นยังว่าง (ต้องตรงกับ SELLER_* ใน wrangler.toml)
 *   ค่าที่เป็นตัวเลขร่าง (retention_*) ใช้แสดงในนโยบายความเป็นส่วนตัวพร้อมป้าย "ร่าง" จนกว่าทนายความยืนยัน */

/* LENSIQ_LEADS_FORM: แบบฟอร์มขอใบเสนอราคาส่งถึงเซิร์ฟเวอร์ (POST /v1/leads แล้วเข้ากล่องรับในหลังบ้าน) ค่าเริ่มต้น: เปิด
 *   (คำสั่งเจ้าของ 12 พ.ย. 2569: เปิดแบบฟอร์มเมื่อกล่องรับ ข้อความความเป็นส่วนตัว และเกตพร้อม)
 *   เปิด: ส่งได้เฉพาะหน้าที่ตั้ง API ไว้ (deploy/public-site.json: index.html) พร้อม Turnstile; ข้อ "คำขอใบเสนอราคา" ใน
 *   privacy.html แสดง · ปิด (ตั้ง false ก่อนโหลดไฟล์นี้): ไม่ส่งอะไรออกจากเครื่อง เก็บคำขอไว้ในเบราว์เซอร์เท่านั้น และซ่อนข้อนั้น
 *   (docs/LEADS-DESIGN.md) */

/* LENSIQ_LEADS_NOTICE: ข้อความสั้นข้างแบบฟอร์มขอใบเสนอราคา "หากส่งไม่ได้ ติดต่อทาง LINE" พร้อม ID จาก LENSIQ_SELLER.quote_line (คำสั่งเจ้าของ 13 พ.ย. 2569:
 *   แสดงไว้จนกว่าแก้ปัญหาส่งบน iPhone และเจ้าของตรวจบน iPhone แล้ว) ปิดได้โดยตั้ง false */
/*   ปิดแล้ว 16 พ.ย. 2569 (คำสั่งเจ้าของ): เจ้าของยืนยันว่าส่งจาก iPhone ได้และแจ้งเตือน LINE ถึง (คำขอ b0011eb6, 15 พ.ย. 22:35)
 *   เปิดคืนได้โดยตั้ง true */

/* round 12 (round 16 wording): ป้องกันการติดตั้งให้ลูกค้าที่ยังเปิดเดโมงานวิจัยค้างไว้ — บนหน้ากล้อง เมื่อเครื่องนี้เปิด
 *   "เดโมงานวิจัย" อยู่และหน้าเว็บไม่ได้เปิดจากเว็บสาธิต (github.io) หรือเครื่องนักพัฒนา (localhost) จะแสดงแถบเตือนด้านบน
 *   ว่าโมเดลใบอนุญาตวิจัยเปิดอยู่ พร้อมลิงก์ไปปิด (?profilebanner=1 บังคับแสดงเพื่อทดสอบ) ; สวิตช์อยู่ใน lensiq-research.js */

/* ตัวโหลด: เฉพาะเมื่อมี LENSIQ_API_BASE — ไฟล์มาจากต้นทางเดียวกับหน้าเว็บ (CSP script-src 'self') */

/* LENSIQ_DEVICE_EXPORT (D-4, 19 พ.ย. 2569): ส่วน "ข้อมูลของฉันในเครื่องนี้: บันทึกเป็นไฟล์ / โหลดจากไฟล์" ท้าย privacy.html
 *   (lensiq-device-data.js) ปิดเว้นแต่ตั้งเป็น true พอดี และปิดเสมอในชุดติดตั้งของลูกค้า (LENSIQ_RESEARCH_DEMO = false)
 *   เปิด: เพิ่มบรรทัด window.LENSIQ_DEVICE_EXPORT = true; ใน lensiq-config.js (และเพิ่ม ?v= ของ lensiq-config.js ทุกหน้า)
 *   ไม่มีการส่งข้อมูลออกจากเครื่อง ดู docs/PDPA-NOTES-FOR-COUNSEL.md หัวข้อ D-4 */
```

## Comments moved from lensiq-config.js (2026-11-21, A5)

Moved here word for word so the gate pages stay inside their page-weight budgets (tests/e2e/speed-budget.e2e.mjs) after
they started loading lensiq-config.js (A5 item 4). The code and the JSDoc type comments are unchanged; "line" is where the
comment stood in lensiq-config.js (v29, origin/main 502ec313) before the move.

```text
[line 1] /* lensiq-config.js — LENSIQ site settings (change here, not in page code). Full notes per setting: docs/CONFIG-NOTES.md.
 * LENSIQ_API_BASE: API server (AI readings, statistics, payments); "" = no backend, every page works offline. */
[line 5] /* LENSIQ_TURNSTILE_SITEKEY: Turnstile site key for the AI writing assistant; "" = off; set before going live */
[line 8] /* LENSIQ_GOOGLE_CLIENT_ID: public OAuth client ID for member sign-in; "" = no membership */
[line 11] /* LENSIQ_ANALYTICS: with LENSIQ_API_BASE, consent-gated statistics; false = all statistics off */
[line 14] /* LENSIQ_MERIT_INTEREST_FORM (Merit MVP): paid merit-service interest form; off until L42/L43 and the owner; needs the Worker switch */
[line 17] /* LENSIQ_ORG_ACCOUNTS (org-p1): organisation accounts; off until the owner approves; needs ORG_ACCOUNTS = "on" on the Worker */
[line 20] /* LENSIQ_FACEPARSE: true = BiSeNet (non-commercial, file not in git); false = MediaPipe Selfie Multiclass (Apache-2.0) */
[line 23] /* LENSIQ_AGE_GENDER: signage age/gender option (UTKFace, research only, F5); research demo only; false = never loaded */
[line 26] /* LENSIQ_FORTUNE_STRAIGHT: "read it straight" option, 18+ confirm; OFF since 2026-11-12 (docs/INCIDENT-2026-11-12-STRAIGHT-OFF.md) */
[line 29] /* fortune-paid switches: off */
[line 33] /* LENSIQ_FORTUNE_CAUTIONS (item 177): the closed "สิ่งที่ควรระวัง" section (fortune-caution.js); off until the owner says "177 ขึ้นเว็บ".
 * _CN_WEST (D-6): Chinese and Western rules, off until expert review; _DRAFTS: rules not yet expert-reviewed (preview only) */
[line 38] /* LENSIQ_COMPAT_V2 (owner night order A6, 2026-11-20): compat.html v2 view (compat-v2.js, loaded on demand by compat-ui.js);
 * off on the live site and in customer builds until the owner approves the go-live */
[line 41] /* LENSIQ_PET_ZODIAC (owner spec 2026-11-19): the petread share card becomes a card the system draws (12 zodiac animals + a
 * secret card, independent of the reading, free) with a collection kept on this device. Off on the live site until the owner
 * approves the samples. LENSIQ_PET_CARD_CLASSIC (spec name PET_CARD_CLASSIC, decision 138 ข): true = the 4 classic colour
 * themes even with zodiac on; default false. LENSIQ_PET_ZODIAC_ODDS: odds preset of lensiq-pet-draw.js, "b" (decision 137 ข:
 * day's animal x2, secret 1 in 50, 1 in 10 on full-moon days) or "a" (all equal, 1 in 50). */
[line 49] /* LENSIQ_CARD_BRAND (owner decision 184 ก, 2026-11-20): the brand printed on the pet share card ("จาก <brand>" / "From <brand>" /
 * "来自 <brand>" and the card header), one setting for every card template and the save-image / text fallback; a shared card
 * cannot be corrected later. LENSIQ_CARD_SHOW_ADDRESS (owner change 2026-11-20): false = the card prints the brand only, with no
 * site address and no QR code (the QR encodes the address), until the site is live on its own domain; then set true in the same
 * commit that points LQPet.LINK (lensiq-pet.js, the one address setting) at the new domain (docs/PRODUCTION-MOVE-PLAN.md 2.6). */
[line 57] /* LENSIQ_LOOK_SALON (decision 2026-11-14 ก): shop-catalogue mode of the look suggestions; off until a human approval step exists */
[line 60] /* LENSIQ_EXPRESSION (round 16): faceExpressionNet (F5) on neuro, signage, booth, photobooth; research demo only */
[line 63] /* LENSIQ_RESEARCH_DEMO (round 16): per-device research demo switch; false = customer installation, locked off */
[line 64] // customer installation: = false
[line 66] /* LENSIQ_EXAM_PHONE_ZOOM (decision 221 default ข): Exam lab phone zoom pass (decision 217, 9 crops when the full frame shows no
 * phone; docs/exam/EXAMLAB-PHONE-SET.md); off unless exactly true, customer builds ship it off; off = full-frame check as before */
[line 70] /* LENSIQ_PC_THAI_EQUIV (round 17 P9): Thai same-ingredient list on the travel card; off until the owner decides (L13) */
[line 73] /* palm v2 (2026-11-19, docs/acceptance/palm.md): off unless exactly true · LANDMARKS = MediaPipe hands (tier 2-U), demo profile only */
[line 77] /* LENSIQ_PROFILE: "commercial" (default, customer mode: research models off) | "demo"; result in window.LENSIQ_RESEARCH */
[line 82] /* storage blocked: customer mode */
[line 90] /* LENSIQ_SELLER: seller details read by help, terms, privacy, the contact form and pricing; empty = neutral text.
 *   sales_open: true only when selling; tools/check-legal.mjs checks the required fields */
[line 93] // เปิดขายบริการแบบชำระเงินแล้วหรือยัง
[line 94] // ชื่อนิติบุคคล/บุคคลผู้ให้บริการ (= SELLER_NAME)
[line 95] // เลขประจำตัวผู้เสียภาษี 13 หลัก (= SELLER_TAX_ID)
[line 96] // ที่อยู่ (= SELLER_ADDRESS)
[line 97] // อีเมลฝ่ายช่วยเหลือ
[line 98] // LINE Official Account เช่น "@lensiq" (ช่องทางสำรองของแบบฟอร์มทั่วไป: กรอกแล้วแสดงบนหน้าเว็บทันที)
[line 99] // LINE Official Account "LENSIQ" ของแบรนด์ สำหรับขอใบเสนอราคา (12 พ.ย. 2569) แสดงเฉพาะเมื่อ LENSIQ_LEADS_FORM เปิด
[line 100] // ชื่อ / ตำแหน่ง DPO หรือผู้ติดต่อด้านข้อมูลส่วนบุคคล
[line 101] // อีเมล DPO
[line 102] // หน้าสถานะระบบ (https://…)
[line 103] // วันที่มีผลของข้อกำหนด/นโยบาย เช่น "1 ธันวาคม 2569"
[line 104] // ผู้ให้บริการอีเมลฝ่ายช่วยเหลือ (นโยบายความเป็นส่วนตัว ข้อผู้รับข้อมูล)
[line 106] // คุกกี้เซสชันสมาชิก (ปัจจุบันไม่มี: ใช้ Bearer token ใน sessionStorage)
[line 109] // ทนายความยืนยันเกณฑ์อายุ ฐานการส่งข้อมูลต่างประเทศ และระยะเวลาเก็บแล้ว
[line 112] /* LENSIQ_LEADS_FORM: quote requests to POST /v1/leads (on by owner order 2026-11-12); false = kept in the browser only */
[line 114] /* LENSIQ_LEADS_NOTICE: "if sending fails, use LINE" note; off since 2026-11-16 (owner order); true turns it back on */
[line 117] /* round 12: warning bar on camera pages when the research demo is on outside the demo site (?profilebanner=1 forces it) */
[line 147] /* loader: only with LENSIQ_API_BASE; same-origin files (CSP script-src 'self') */
[line 157] // v6: fortune-pet merge (analytics page list)
[line 158] // keep order: api before analytics
[line 162] // not on admin, pricing or counselling (77 ก)
[line 164] // member sign-in (account chip in the header, light reading for guests) — inert unless the Worker reports
[line 165] // membership and LENSIQ_GOOGLE_CLIENT_ID is set; never on the back office
[line 166] // LENSIQ_MEMBER = false (set by a deploy config for a page that needs the API but no sign-in) skips it
[line 168] // fortune pages: analytics hook (no-op without consent) + Turnstile token for the AI writing assistant (when configured)
[line 172] /* LENSIQ_TRYON: AI try-on (photobooth.js), matches backend TRYON; off = no /api/tryon/status call */
[line 174] /* LENSIQ_CONVERT_SERVER: PDF -> DOCX via server.py only; off = convert in the browser */
[line 176] /* LENSIQ_HELP_TOP_STICKY (75 ก): 1323 icon in the sticky bar; false = in the page */
[line 179] /* LENSIQ_FORTUNE_THEME (decision 92): "a" = fortune theme; "classic" = previous look (docs/FORTUNE-THEME.md "Switch back") */
```

## Shared device / fortune booth and the AI consent tick (entry 54, 2026-12-04)

`window.LENSIQ_SHARED_DEVICE` is not set in `lensiq-config.js` (booth.html and photobooth.html do not load `fortune-ai.js`, and
it must never be true site-wide: personal devices keep the per-device consent). `FortuneAI.sharedDevice()` (fortune-ai.js) is true when any of
these holds: the page's kiosk button is on (body class `<xx>-kiosk`), `?kiosk` or `?booth` is in the address, or a deployment sets
`window.LENSIQ_SHARED_DEVICE = true` before fortune-ai.js loads. That is how the fortune booth is switched on.

On a shared device one consent tick covers one reading. `FortuneAI.clearSharedTick()` drops an unused tick and makes every consent box show
the consent that applies in the mode it is entering. It runs on `reset()` (also the idle timeout) and on entering and leaving kiosk mode in palm,
faceread, numbers and fengshui (fengshui also unticks its own `#fsConsent`). Test: tests/unit/booth-readiness-1204.test.js.

?booth / ?kiosk enter kiosk mode (owner decision 2026-12-04, inbox 63 item 5; closes the earlier open point). On load, `?booth` or `?kiosk`
in the address (same pattern as `sharedDevice()`: `[?&](kiosk|booth)` followed by `=`, `&`, `#` or the end) calls the page's own kiosk setter
(`setKiosk(true)`, fortune-kit `set(true)`), exactly as the kiosk button does, so the existing idle timer (60 s, fengshui 90 s) and the reset
(consent box unticked, unused tick dropped, reading cleared, back to the start) run. Pages covered: palm, faceread, numbers, fengshui, tarot,
horoscope, and the fortune-kit pages astro, dream, iching, zodiac. Palm and faceread entered this way do not open the camera by itself (no permission
prompt, no live camera or auto capture at page load; the person presses the camera button, as before). A personal device (no `?booth` / `?kiosk`) is unchanged: no kiosk, no idle reset,
the stored consent still applies. `LENSIQ_SHARED_DEVICE` is still per booth config and never site-wide. One tick is still one reading.
Known limits (owner to decide, code unchanged): (1) an unused tick with no reading on screen is never cleared by the idle timer: touch() returns early
unless a result is showing (palm, faceread, horoscope, tarot, astro, zodiac need a result or started reading; only fengshui always runs the timer; dream
also counts typed text); (2) the kiosk exit button turns the idle reset off until the page is reloaded, even while ?booth stays in the address (the tick
stays single-use); (3) closed 2026-12-06 (owner inbox 78 b): the pages with FortuneAI but no kiosk button (bazi, compat, lek7, lifegraph, petread,
report, taksa) now have an idle reset under ?booth / ?kiosk, see the next paragraph. fortune-kit again / back buttons drop the unused tick like the idle reset does. Test: tests/unit/booth-idle-1204.test.js.

Booth idle reset without a kiosk button (owner inbox 78 b, 2026-12-06): bazi, lek7, lifegraph, taksa (lifecal-ui.js), compat (compat-ui.js),
petread (petread.js) and report (report.js) load `lensiq-booth-idle.js` only when the address has ?booth / ?kiosk (the same pattern as
`sharedDevice()`), so a personal device never downloads it and the page weight without ?booth is unchanged. Nothing runs until a person uses
the page (trusted touch, key, wheel or typing; a page's own scripted events never count), so an untouched page is never reset and an unused
tick with no reading on screen IS cleared (unlike known limit 1 of the kiosk pages). After 60 s without use (the last 15 s show the same
"returning to start in n s, tap to stay" notice as the kiosk pages) the unused tick is dropped, every form is reset and the page is loaded
again at the same address without its #fragment: typed birth data, names, the reading, a pet photo and the camera are gone and ?booth stays.
A booth may set `window.LENSIQ_BOOTH_IDLE_MS` (a number >= 2000; anything else = 60 s); it has no effect without ?booth. Tests:
tests/unit/booth-idle-1206.test.js, tests/e2e/booth-idle-1206.e2e.mjs.
UX round switch (owner entry 113, 2026-12-13, slot S1): `window.LENSIQ_UX_ON` is the ONE customer switch for the whole UX round
(topic-first hub, bottom sheet, mobile bottom bar, ritual steps, result frame, daily card, business-guidance topic). Default `false`
(only a pre-set `true` turns it on); it stays off until the owner turns it on. `window.LQUX.on()` is the only check every slot uses: true
when `LENSIQ_UX_ON` is true OR dev mode is active (`?dev=1`, or localStorage `lq-dev` = "1" as nav.js devHook writes it; `?dev=0` wins;
blocked storage = off). `lensiq-config.js` defines `LQUX.on()` on every page that loads it and, only when it is on, appends
`lensiq-ux.js?v=1` once (never a static tag on a page), so customers get no extra request, no new element and no visible change.
`lensiq-ux.js` keeps the same contract when it runs and holds the S1 hub / bottom sheet / bottom bar code. nav.js bytes stay
untouched (K3P pin). Pages call `window.LQUX && window.LQUX.on()` (a cached older config has no LQUX). Test:
tests/unit/ux-switch-1213.test.js.

Tester link (owner inbox entry 158, approved 2026-12-16, slot S38): `?beta=1` stores localStorage `lq-beta` = "1" for this
browser; `?beta=0` removes it; blocked storage = off. While it is set, `lensiq-config.js` sets `window.LENSIQ_BETA = true` and
turns on, for this browser only, exactly: `LENSIQ_UX_ON`, `LENSIQ_FORTUNE_PAID` (full readings: `fortune-paid.js` locks nothing
and draws no price, ladder, preview or buy button in beta), `LENSIQ_FORTUNE_PLAN`, `LENSIQ_FORTUNE_PERIOD`,
`LENSIQ_FORTUNE_CAUTIONS`, `LENSIQ_FORTUNE_SOURCES`, `LENSIQ_COMPAT_V2`, `LENSIQ_PALM_V2`,
`LENSIQ_FACEREAD_TIER1`, `LENSIQ_PET_ZODIAC`. Not dev mode (`lq-dev` untouched), AI chat, หมอฮู้, ฝากใจ, payments, B2B switches or
`LENSIQ_FORTUNE_CAUTIONS_DRAFTS` or `LENSIQ_FORTUNE_CAUTIONS_CN_WEST` (owner entry 159: Chinese / Western caution rules wait for the expert review). nav.js runs
before the config on the fortune pages, so in beta the config itself loads `fortune-negstate.js?v=1` + `fortune-paid.js?v=1` on
nav.js's merit-hook pages. Every default line above stays false. Never on a `?kiosk` / `?booth` load and never in a
customer bundle (the operator lock `LENSIQ_RESEARCH_DEMO = false` of `tools/build-site.mjs --customer`). On the fortune reading
pages it appends `lensiq-beta.js?v=1` once: the "ช่วงทดสอบ ใช้ฟรี" badge and the anonymous feedback box at the end of each
reading (sent to `<LENSIQ_API_BASE>/v1/beta/feedback`, else to the origin in `<meta name="lq-beta-feedback">`, which only the
public-site build writes, with that one origin in the reading pages' CSP connect-src: owner entry 167, runbook section 4
option B; no endpoint = "not yet", nothing sent). The comment box is covered by the crisis net (data-lq-crisis-live + its own
check on input and on send: a crisis phrase sets the crisis state and sends nothing). Deploy steps: docs/BETA-FEEDBACK-RUNBOOK.md. Backend:
migration 0023 (table beta_feedback) must be applied to EVERY Worker environment deployed from this code, not only lensiq-test:
retention.js purges beta_feedback in the shared daily maintenance and health.js expects 0023 (runbook section 2). Tests:
tests/unit/beta-s38-1216.test.js, tests/e2e/beta-s38-1216.e2e.mjs.

Deep reading library (owner inbox 162 / 163 / 164 / 170, slot S42b): `window.LENSIQ_FORTUNE_DEEP` (default false). Only the
`?beta=1` block above turns it on, and in beta the config appends `fortune-deep.js?v=1` once on tarot.html, horoscope.html and
zodiac.html (the systems with data in `deep/index.json` today: tarot, birth day, zodiac; palm / face once their data is
imported). Off = no script, no `deep/*.json` request, today's pages. On: after the reading, "อ่านเจาะลึก" with the chosen area
open and every other area as a closed `<details>` whose `deep/<system>/<lang>/<area>.json` is fetched (same-origin GET) when it
is opened; beta = the full rows (nothing locked, no price). A language, area or item the index or file does not have = nothing
drawn for it. Not drawn in the crisis / calm state. `deep/` is published by `tools/build-site.mjs` on the public site only, never
in a customer bundle. Tests: tests/unit/deep-s42b-1217.test.js.

S42i (owner inbox 176 / 181, 2026-12-19): the same switch and beta loader now append `fortune-deep.js?v=2` on twelve reading
pages: tarot, horoscope, zodiac, palm, faceread, astro, iching, dream, numbers, taksa, lek7 and lifegraph. For the nine new
systems the block shows one item per area: the strongest item of the reading that has a row in that area's file. Id mapping:
iching `hex.N` -> `N`; dream: the exact id first, then the bare symbol id, and `theme.<t>` -> `TOPICS.<t>`; numbers: only the
page's own `pair.<2 digits>` / `sum.<n>` / `pattern.*` / `kala` (the facts sent with AI consent carry positional pair ids and a bare
`sum`, which never draw). `deep/` holds Thai rows only, so an English, Chinese or other-language reading draws nothing and fetches
nothing. Not wired: compat and pet (phase 2), luckycolor and planner (those pages do not load FortuneAI; parked for the owner).
Tests: tests/unit/deep-s42i-1219.test.js.

S42n (owner inbox 183, 2026-12-19, parked 157 option ก): luckycolor and planner are wired (fourteen pages, `fortune-deep.js?v=3`).
On those two pages the beta block first appends `fortune-ai.js?v=49` (only if FortuneAI is not already there; normal visitors
and customer bundles never get it from here) so the deep library's safety filters run; scripts added with `async = false` run in
the order added, so FortuneAI is ready before fortune-deep. The pages hand their facts to `LQDeep.show(host, facts)`
(or `window.LQDeepPage` when the library loads later). Ids: luckycolor `GOALS.<goal>` (work / money / love) else the bare id;
planner `pl.ev.<event>` (work) else the bare event id; then the best day's reasons. palm, face, numbers and taksa now show up to
three distinct items per area (the strongest that have a row, each with its own heading); the other systems keep one. Keep
`fortune-ai.js?v=` in lensiq-config.js equal to the pages' version (tests/unit/deep-s42n-1219.test.js N1 checks it).

S42o (owner inbox 183, 2026-12-19, phase 2): compat and petread are wired (sixteen pages, `fortune-deep.js?v=4`). Both pages already
load fortune-ai.js (compat: a parser script; petread: the lazy tag its Read waits for), so the config only adds them to the loader.
Each page hands its facts to `LQDeep.show` through its own `deep()`, which first checks the switch and the page's own state:
compat-ui.js draws for the couple relation only (the rows are written for romantic couples, "คนรัก" / "แฟน"; Fable review 2026-12-20:
family, friends, business, team and group readings draw nothing until relation-neutral rows exist) and never in its crisis, calm or
distress state; petread.js (with the input of the reading just drawn) draws only next to a real reading (`.fa-section`, no support / soft step) and never when `calm()` (crisis,
calm or distress). Ids: compat = the reading's signals strongest first, then `CAT.<category>` (bare category as alt; CAT.money /
CAT.work are the qualified rows), then couple; the love area opens first. Pet = the species and the traits the owner confirmed, as `<group>.<value>` (bare value as alt;
species.dog / coat.brown / eyes.brown / ears.round / face.round are the qualified rows). Pet zodiac cards (`NAMES.*`, the twelve
animals, secret) are never asked for: the card is a random draw and those rows speak to the owner as if born in that year. One item
per area. compat / pet facts are taken from `LQDeep.show` only, never through a FortuneAI reading. Tests: tests/unit/deep-s42o-1219.test.js.

S44b / S44c (owner entry 189, OWNER APPROVED 2026-12-20): `fortune-deep.js?v=5` (was `?v=4`), still only in the `?beta=1` block with
the switch OFF by default; pages load `lensiq-config.js?v=38`. `deep/` now also holds English and Chinese rows for tarot, birth
day, zodiac, palm and face (`deep/<system>/en|zh/<area>.json`); an English / Chinese reading of those five draws its own
language's rows, headed by the row's `item_name` (no heading when it is missing or refused by the filters); the other eleven
systems stay Thai only and draw and fetch nothing in another language. The `deep/` size cap is 17 MiB (was 11.5 MiB); the
per-file caps (600 KiB, 150 KiB gzip) are unchanged. Tests: tests/unit/deep-s44b-1220.test.js.

S47 (owner entry 191, OWNER APPROVED 2026-12-21): `fortune-deep.js?v=6` (was `?v=5`), still only in the `?beta=1` block with the
switch OFF by default; pages load `lensiq-config.js?v=39`, compat.html `compat-ui.js?v=6`. A 17th system, `compatn`: relation-neutral
pair rows (Thai only, same ids as compat). On compat.html the couple relation still draws compat (topic love); family, friends and
business draw compatn (topic family / overview / work, no couple item); a group or any other relation draws nothing. English /
Chinese compat pages draw and fetch nothing for compatn. Caps unchanged (17 MiB). Tests: tests/unit/deep-s47-1221.test.js.

S49 (owner entry 195, OWNER APPROVED 2026-12-21): `fortune-deep.js?v=7` (was `?v=6`), still only in the `?beta=1` block with the
switch OFF by default; pages load `lensiq-config.js?v=40`. `deep/` now also holds English and Chinese rows for astro, iching, compat
and compatn, so `LANGS_OF` names nine systems with th / en / zh; an English / Chinese reading (or compat page) of those draws its own
language's rows. compat-ui.js is unchanged (it already redraws on the language event). The `deep/` size cap is 24 MiB (was 17 MiB;
files are lazy-loaded per system x language x area and never precached); the per-file caps are unchanged. Tests:
tests/unit/deep-s49-1221.test.js.

S52 (owner entry 196): `fortune-deep.js?v=8` (was `?v=7`), still only in the `?beta=1` block with the switch OFF by default; pages
load `lensiq-config.js?v=41`. `deep/` now also holds English and Chinese dream rows, so `LANGS_OF` names ten systems with th / en / zh;
an English / Chinese dream reading draws its own language's rows. Codex fix9 (parked 167 items 1, 2, 4, 5, 6) is in the same import.
Caps unchanged (24 MiB total, per-file caps), nothing precached. Tests: tests/unit/deep-s52-1222.test.js.

S54 (owner entry 198, OWNER APPROVED 2026-12-22, parked 172): `fortune-deep.js?v=9` (was `?v=8`), still only in the `?beta=1` block
with the switch OFF by default; pages load `lensiq-config.js?v=42`. Feng shui is deep system 18, Thai only (no `LANGS_OF` entry):
fengshui.html is added to the `?beta=1` fortune-deep page list and draws through its existing `FortuneAI.interpret` reading (domain
`fengshui`); fengshui.js is unchanged. The importer takes the feng shui ids from fengshui-kb.js the way fengshui.js `FSCore.buildFacts`
names them (year / month centre stars, kua, the good directions and the quiet one, door / desk / bed advice per direction, room x
direction x star). The ten `photo.0` to `photo.9` ids are left out on purpose (owner entry 198 item 3: they do not come from the
reading's content): their rows are dropped before the import and are not counted as rejects. Caps (owner entry 198): feng shui files
only may be up to 1.5 MB raw / 250 KiB gzip; every other system keeps 600 KiB / 150 KiB; the `deep/` total cap is 32 MiB (was 24 MiB;
lazy-loaded, never precached, sw.js names no deep file). Quality rules R01-R14 and the EN / ZH R07 table are unchanged. lek7 EN / ZH
(owner entry 195 slot) was not imported: the Codex files were partial. Tests: tests/unit/deep-s54-1222.test.js.

S56 (owner entry 199, 2026-12-22; Codex out of credits, so what exists now is imported): `fortune-deep.js?v=10` (was `?v=9`), still
only in the `?beta=1` block with the switch OFF by default; pages load `lensiq-config.js?v=43`. `deep/` now also holds English and
Chinese rows for pet, taksa, lek7 and numbers, so `LANGS_OF` names fourteen systems with th / en / zh. numbers is partial: EN / ZH
hold the pair ids (EN still without pair.45 to pair.49) and sum.0 to sum.24 (EN also sum.25 to sum.29); sum.30 to sum.99, the seven
patterns and kala have no EN / ZH rows yet, so an English / Chinese reading of those draws nothing (the Thai one is unchanged). pet
EN / ZH rows written on the bare ids dog / brown / round are rejected as ambiguous (R02), as the Thai ones were before their re-id; the
page uses the qualified ids, so those six pet items draw nothing in English / Chinese for now. Pages need no change: taksa / lek7 /
numbers draw through their FortuneAI reading and petread.js redraws on the language switch. Thai files, the importer and the quality
rules (R01-R14, EN / ZH R07 table) are unchanged; caps unchanged (32 MiB total, the feng shui per-file split). Nothing from
content/deep/lang-team/ is imported. Tests: tests/unit/deep-s56-1222.test.js.

S57 (coordinator brief S57, 2026-12-22; Fable content pass on content/deep/lang-team/): `fortune-deep.js?v=11` (was `?v=10`),
still only in the `?beta=1` block with the switch OFF by default; pages load `lensiq-config.js?v=44`. The team-written rows are
imported: English and Chinese rows for planner, luckycolor and lifegraph (so `LANGS_OF` names seventeen systems; only feng shui
stays Thai-only), and the numbers EN / ZH gaps (kala, the seven patterns, pair.45 to pair.49, sum.25 to sum.99). Team rows only
fill gaps: no team row shares a row id with a Codex row (content/deep/lang/), accepted or rejected, so every Codex row is kept
byte for byte. numbers EN / ZH now hold every item the Thai file holds; the 7 + 7 Codex rows rejected in S56 (R08 / R09 / R12) are
still out. Feng shui: fengshui-fix10.jsonl replaces the 18 Thai rows rejected in S54 (through `--replace`; all 18 pass now) and
fengshui-new3.jsonl adds the 3 ids that were missing, so all 541 feng shui ids have their 3 areas; the `photo.*` ids are still
left out. Pages need no change: planner.js and luckycolor.js redraw on the language switch and lifegraph draws through its
FortuneAI reading. The importer and the quality rules (R01-R14, EN / ZH R07 table, `--strict`) are unchanged; caps unchanged (32
MiB total, the feng shui per-file split, every other file 600 KiB / 150 KiB). Tests: tests/unit/deep-s57-1222.test.js.

S58 (owner inbox entry 199, 2026-12-23): the contrast / layout lock now covers the EN / ZH deep readings of pet, taksa, lek7,
numbers, planner, luckycolor and lifegraph (tests/e2e/contrast-layout-s58-1223.e2e.mjs, locked before the fix; 390 px, light +
dark, ?beta=1). Two fixes, no colour changed: `lensiq-ux-result.js` compares the result's text without the deep block and the
tester box before it folds the reading again, so opening a deep area keeps an opened reading open (UX issue 171, numbers);
`lensiq-beta.js` counts a CJK character as three toward its 40-character "holds a reading" rule, so the Chinese luckycolor rows get
the tester box. Both files keep `?v=1` (as in earlier edits to them; they load only behind `?beta=1` / the UX switch). Listed, not
fixed: luckycolor's first deep area shows its area label and the item name with the same word (EN "Money" twice); the item heading
is asserted by locked deep unit tests, so dropping it is not a renderer-only change.

S59 (coordinator brief S59, 2026-12-23; Fable content pass on content/deep/lang-team/fengshui-t001 and fengshui-sSS-bK):
`fortune-deep.js?v=12` (was `?v=11`), still only in the `?beta=1` block with the switch OFF by default; pages load
`lensiq-config.js?v=45`. `deep/` now holds English and Chinese feng shui rows (541 ids x 3 areas = 1,623 rows per language; the
`photo.*` ids stay out), so `LANGS_OF` names all eighteen systems and no system is Thai-only any more. The import had 0 rejects;
every file that was on main is byte-identical (only `deep/fengshui/en/`, `deep/fengshui/zh/`, `index.json` and `manifest.json`
changed). Pages need no change: feng shui draws through its FortuneAI reading. The importer, the quality rules (R01-R14, EN / ZH
R07 table, `--strict`) and the caps are unchanged; `deep/` is now 30.78 MiB of 32 MiB, the largest EN / ZH feng shui file is
fengshui/en/overview.json (794,911 B raw, 198,559 B gzip; cap 1.5 MB / 250 KiB). Tests: tests/unit/deep-s59-1223.test.js.

## Comments moved out of lensiq-config.js (2026-12-17, slot S42b, page weight: privacy.html headroom H1)

Word for word, with the line each stood on before the move; no code changed.

- line 28: `// period layer "ดวงช่วงนี้" (owner inbox 2026-11-21 entries 19/21/26; fortune-period.js): OFF for customers until the owner turns it on`
- line 30: `// deep reading library "อ่านเจาะลึก" (owner inbox 162-164 / 170, fortune-deep.js + deep/*.json): OFF; only the ?beta=1 block turns it on`
- line 54: `// Face reading on the tier-1 face model (MediaPipe Face Landmarker, LICENSES/TIERS.md M2) instead of face-api.js (M16/M17, tier 2,`
- line 55: `// legal item L23). Off: faceread.html keeps face-api.js until the owner decides (outbox 2026-11-23, item 18). lensiq-face-mesh68.js.`
- line 56: `// On localhost a test or a measurement may pick the engine with ?frengine=mp|faceapi (never on the live site).`
- line 169: `// tester link (owner entry 158): ?beta=1 / ?beta=0 for THIS browser only ("lq-beta"); the defaults above stay off: docs/CONFIG-NOTES.md`
- line 182: `// deep reading library (owner entries 164 / 170)  [was after: W.LENSIQ_FORTUNE_DEEP = true;]`
- line 186: `// nav.js runs before this file on the fortune pages, so it saw the paid switch off: load the paid layer here (entry 159)`
- line 189: `// deep reading library (owner entries 164 / 170): the pages whose systems have library data today (tarot, birth day, zodiac)`
- line 195: `// UX round switch (owner entry 113), off for customers; LQUX.on() = switch or dev mode: docs/CONFIG-NOTES.md`

## S61: pay-ready scaffold, `LENSIQ_PAY_ON` (owner entry 200 item 1, 2026-12-23)

A client-side scaffold for paying by PromptPay at the booth. **No backend, no payment provider, no network call, nothing uploaded**;
no Cloudflare change. It is a new, unlinked page `pay/index.html` (in a sub-folder: root page lists are locked and nav.js is pinned) (noindex; not in nav.js, the sitemap, the service worker or any other
page), so `lensiq-config.js` and every existing page are unchanged and keep their `?v=` pins. The switch and the owner values live in
`lensiq-pay-config.js` (loaded by `pay/index.html` only):

| value | shipped | what it does |
|---|---|---|
| `LENSIQ_PAY_ON` | `false` | false = `pay/index.html` shows one short "not open" note, loads no QR library, writes nothing; only a pre-set `true` turns it on |
| `LENSIQ_PROMPTPAY_ID` | `"PROMPTPAY_ID_PLACEHOLDER"` | shop PromptPay ID; the placeholder (or an invalid value) draws no QR |
| `LENSIQ_PRICES` | all `null` | baht per reading (`full`, `group`, `year`, `plus`); `null` shows "ราคายังไม่กำหนด" and draws no QR |
| `LENSIQ_STAFF_PIN` | `"STAFF_PIN_PLACEHOLDER"` | staff PIN (4+ characters) typed on the booth screen; the placeholder never matches; 5 wrong tries lock for 60 s. It is in a public JS file: a booth convenience, not security |
| `LENSIQ_PAY_UNLOCK_HOURS` | `24` | how long a reading stays unlocked on that device (1 to 720) |
| `LENSIQ_PAY_SLIP_UNLOCK` | `true` | owner entry 202: a customer's slip upload unlocks (honour-based); only `false` turns the slip path off (staff PIN only) |

Flow: choose a reading -> QR (`lensiq-promptpay.js` builds the EMVCo payload with CRC-16 and draws it on a canvas; loaded only
when a plan is ready) -> slip (the image is read on the device; only a 16-character hash flag is stored, never the file) or staff PIN
-> `localStorage` `lq-pay-unlock` holds `{readingId: {m: "slip"|"staff", at, exp, h?}}`. The page does not check that money arrived; it says
so, and staff look in the bank app. A slip alone is honour-based; the owner chose slip unlocks (entry 202, S61c below).

API for other pages (`lensiq-pay.js`, `window.LQPay`): `isUnlocked(readingId)`, `unlock(readingId, "slip"|"staff")`, both a no-op
(false) while the switch is off. **Not wired into any reading page in v1** (wired since go-live T2, below). Integration points when the owner decides: `fortune-paid.js`
`allowed()` / `apply()` (call `LQPay.isUnlocked("full"|"group"|"year"|"plus")` before a group is locked; its buy button
`lq-paid-request` event would open `pay/index.html`; it already says "PromptPay without signing up, once sales open"). `fortune-paid.js` keeps its
own `PRICES` (the older approved list); `LENSIQ_PRICES` here is a separate placeholder set: reconcile when prices are decided.
Tests: `tests/unit/pay-s61-1223.test.js`, `tests/e2e/pay-s61-1223.e2e.mjs`. The e2e forces the switch ON with an init script
(`window.LENSIQ_PAY_ON = true` before the config runs), the same way other e2e files preset config globals.

Owner checklist (not filled by the build): the shop PromptPay ID, the four prices, the staff PIN, the switch (slip alone unlocks:
decided in entry 202), and where a reading page should call `LQPay.isUnlocked`.

### S61c: slip upload unlocks (owner entry 202, 2026-12-23)

The owner chose that a customer's slip upload unlocks, honour-based for now (the owner accepts the risk). Still behind
`LENSIQ_PAY_ON` (false). `LENSIQ_PAY_SLIP_UNLOCK` (true by default; only `false` hides the slip step and leaves the staff PIN; with
no usable staff PIN either, the page says no way to unlock is open). One slip = one unlock on this device: `LQPay.slipUnlock(id, hash)`
/ store `slipUnlock` returns `"ok" | "used" | "bad" | "off" | "fail"`; the slip's 16-character SHA-256 flag goes on the used list
`lq-pay-used` (newest 200) and on the reading's `lq-pay-unlock` entry; the image and the full hash are never kept and nothing is sent.
`unlock(id, "slip")` now needs a valid slip hash and follows the same rule. After a slip unlock the page shows an honest note that the
money has not been checked with the bank. `methodOf(id)` tells a slip unlock from a staff one. Script pins `?v=2` in `pay/index.html`.
Tests: `tests/unit/pay-s61c-1223.test.js`, `tests/e2e/pay-s61c-1223.e2e.mjs` (the S61 sets still pass unchanged). A future
automatic check by a slip-check service is a design note only: `docs/PAY-SLIP-VERIFY-DESIGN.md` (no provider named, no calls).

### Booth operator panel, `LENSIQ_BOOTH_PANEL` (slot B1, 2026-12-25)

`pay-booth.js` (loaded last by `pay/index.html`, by no other page) + `pay-booth.css` (loaded only while the panel is on). **Off by
default**: it needs `window.LENSIQ_BOOTH_PANEL = true` (literal true; add the line above `LENSIQ_PAY_ON` in `lensiq-pay-config.js`),
`LENSIQ_PAY_ON`, and a booth: `?booth` / `?kiosk` on the pay page or on the reading page that opened it, or `LENSIQ_SHARED_DEVICE`. A
customer's own phone never shows it. Phone: a block that stays on top; from 760 px: a column on the left.

One large status (choose / not on sale / waiting for payment / PIN / unlocked by slip: check the money / unlocked), the reading and
amount, the next action in the page language, plus a Thai line for the staff in EN / ZH. A view only: it reads what `pay.js` drew;
prices, PIN check and unlock rules are unchanged, and it never says that money arrived. Undo: remove the line.
Tests: `tests/unit/booth-b1-1225.test.js`, `tests/e2e/booth-b1-1225.e2e.mjs`. Print cards: docs/OWNER-VALUES.md §2.

### Go-live T1 + T2 + O9 (owner entries 204 / 205, 2026-12-24; branch integ-golive-g1-1224)

All three still sit behind OFF switches (`LENSIQ_FORTUNE_PAID`, `LENSIQ_PAY_ON` stay false in the shipped files).
- T1: `lensiq-config.js` loads `fortune-negstate.js?v=1` + `fortune-paid.js?v=1` itself when `LENSIQ_FORTUNE_PAID` is exactly
  `true` (not in beta, which has its own loader), on nav.js's 14 merit-hook pages only, once. nav.js runs before the config and
  never saw the switch; nav.js bytes are unchanged. A switch-on line in the config (08 §2) now works on its own.
- T2 (owner-approved): the same loader adds `lensiq-pay-config.js?v=2` + `lensiq-pay-unlock.js?v=1` (the unlock check only: the switch
  and the on-device store, no pay-page text, price, ID or PIN; `lensiq-pay.js` with the pay-page texts stays on `pay/index.html`, where it
  re-exports the same store). `fortune-paid.js`
  uses `LQPay` only when `LQPay.enabled(window)` is true (`LENSIQ_PAY_ON`): a `full` / `year` unlock on this device shows
  the reading whole (no lock, no offer, no preview), and a page that was locked gives the text back when the visitor comes back from
  the pay tab (focus / pageshow / storage). The buy button opens `pay/index.html` in a new tab (a blocked pop-up: this tab). A
  `group` unlock does not open a reading (the pay page does not yet say which group). `plus` is the disabled monthly membership of the
  price table (`lensiq-rates.js`): a `plus` token opens nothing and the Plus buy button keeps the "not on sale" note. Pay switch off:
  the old "not on sale" note.
- O9 (owner-approved): `tools/build-site.mjs` ALLOW gains `^pay/index.html$`: published on the public site and in the customer bundle.
- No `?v` bump of `lensiq-config.js` on the pages (switches are off; the switch-on commit should bump it so cached visitors get it).
Tests: `tests/unit/golive-g1-1224.test.js`, `tests/e2e/golive-g1-1224.e2e.mjs` (the e2e sets the switch "in the config", so nav.js
does not see it). Relocks: pay-s61-1223 relock3 (T8), ux-s10c 39, ux-s10d 31, ux-s10e 37, ux-s13-say 35, ux-s10f-art4 36,
ux-s15-site 24; g1c: pay-s61-1223 relock4, golive-g1-1224 relock1, ux-s10c 40, ux-s10e 38, ux-s10f-art4 37, ux-s13-say 36. No
crisis-escape-guard allow-list entry (the reading pages never load lensiq-pay.js). Note: crisis-escape-guard relock2 exists in the
field folder only (from the first G1 branch, never merged): the next crisis-escape-guard relock must use relock3.
g1d (CI fix): the T1/T2 loader lines are part of the beta block in `lensiq-config.js` (one page list, one `add` helper; non-beta pages
stop at `if (!on) return;`), so privacy.html stays at 95 % of its budget. Relocks: ux-s10c 41, ux-s10d 32, ux-s10e 39, ux-s10f-art4 38,
ux-s13-say 37.
g1e: `tools/build-site.mjs` is main + the one pay/index.html ALLOW line; the g1d `--list` change is taken back. `--list` prints about
117 KB and its process.exit cuts that at 64 KB on a slow pipe, so read it through a file (`--list > list.txt`), as golive-g1-1224 G5 now
does. Relocks: golive-g1-1224 relock2, ux-s10c 42, ux-s10d 33, ux-s10e 40, ux-s10f-art4 40 (39 is the crowd branch), ux-s13-say 38.
g3 (owner entries 204 / 206, dry run golive/11 items 1, 3, 9, 11, 12; every switch still off, no new switch):
- Booth unlock: on a shared device (`?booth` / `?kiosk`, `LENSIQ_SHARED_DEVICE`, a kiosk body class) `lq-pay-unlock` ends
  `LENSIQ_BOOTH_IDLE_MS` (60 s) after the last use on any booth tab, at the next load or touch after that, or at once on the
  "next person" button or the kiosk button. The last use is kept in `lq-pay-seen`, only while something is unlocked.
  `lq-pay-used` stays (one slip = one unlock, entry 202). A personal device keeps `LENSIQ_PAY_UNLOCK_HOURS`. All of it is in
  `lensiq-pay-unlock.js` (reading pages load it with the paid switch only); `LQPayUnlock.endCustomer()` is there for an end screen.
- Pay page: opened as `pay/index.html?plan=<plan>&from=<page>` (`?booth&` first on a shared device): the tapped plan is chosen, a link leads
  back to the reading (it closes this tab when the reading is still open beside it). At a booth pay.js loads `lensiq-booth-idle.js`.
- The placeholder note and the unlock demo box show only while `full` or `group` (what the price table enables of the four) has no
  price or the PromptPay ID is not set. No QR without a price and an ID, as before.
- The disabled Plus (`membership`) is not offered on a reading; it returns when `lensiq-rates.js` enables it.
Tests: `tests/unit/golive-g3-1225.test.js`, `tests/e2e/golive-g3-1225.e2e.mjs`. Relocks: fortune-paid 15, golive-g1-1224 relock3,
golive-g2-1224 relock3, beta-s38-1216 relock9.

g4 (2026-12-25, dry-run defect 4): `lensiq-ux-result.js` (loaded only with the UX switch on; `?v=1` kept) compared the whole result
text to spot a new reading, so the "read more / show less" label, an offer note or an unlock folded the reading again. It now leaves out
buttons, `.lq-more-body` and `[data-lq-paid]` (as S58 did for the deep block), opens the reading when its offers go after a purchase, and
opens a folded reading on a "read more" tap without focus (iPhone Safari). A new reading still starts folded, also after payment.
Tests: `tests/unit/golive-g4-1225.test.js`, `tests/e2e/golive-g4-1225.e2e.mjs`. No relock.
