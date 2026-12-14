# Text drafts — slot S21 (accessibility fixes, owner inbox entry 140)

**DRAFT: every string below (TH / EN / ZH) is a draft for the expert to review.** These are screen-reader names and one
small visible caption on LIVE pages (not behind the UX switch). EN / ZH contain no Thai (tests/unit/a11y-s21-1214.test.js).
Wording is plain and calm; no accuracy words.

| key / source | where | TH | EN | ZH |
|---|---|---|---|---|
| `JOIN_PICK_CAP` (booth.js; EN/ZH in i18n/*-rt-booth.js) | booth.html, visible caption above the participant buttons (shown only when 2+ recognised faces and "บันทึกผู้เข้าร่วมกิจกรรม" is pressed) | หรือเลือกรหัสผู้เข้าร่วม | Or choose the participant's code | 或选择参与者编号 |
| `palm.overlayAria` | palm.html `#plOverlay` (screen reader only) | ภาพจากกล้องพร้อมกรอบสำหรับวางฝ่ามือ | Camera view with a frame for placing your palm | 摄像头画面，带放置手掌的框 |
| `palm.editKbd` | palm.html `#plEditKbd` (hidden; description of `#plEditCanvas`) | ปรับเส้นบนภาพนี้ได้ด้วยการลากนิ้วหรือเมาส์ ถ้าไม่ปรับ ก็อ่านต่อได้ด้วยเส้นที่วาดไว้ให้ | You can adjust the lines on this picture by dragging with a finger or mouse. If you leave them as they are, you can continue with the lines already drawn. | 可以用手指或鼠标拖动来调整这张图上的线条。如果不调整，也可以直接用已画好的线条继续。 |
| `palm.pv2.modeAria` | palm.html dormant v2 radio group (screen reader only) | ถ่ายมือของใคร | Whose hand | 拍谁的手 |
| `palm.pv2.handAria` | palm.html dormant v2 radio group (screen reader only) | มือข้างไหน | Which hand | 哪只手 |
| `faceread.overlayAria` | faceread.html `#frOverlay` (screen reader only) | ภาพจากกล้องพร้อมวงรีสำหรับจัดใบหน้า | Camera view with an oval for placing your face | 摄像头画面，带放置面部的椭圆框 |
