# DRAFT (ร่าง) for owner / lawyer review — NOT in force: tester-link feedback wording

Owner inbox entry 158 (approved 2026-12-16). This wording is a draft only. `privacy.html` is NOT changed by branch
`beta-s38-1216`; if the owner and counsel accept a version of this text, it is added to the privacy page in a separate,
reviewed change. Notes for counsel go to `docs/PDPA-NOTES-FOR-COUNSEL.md` at that time.

What the feature does (facts for the reviewer): only browsers that opened the site with `?beta=1` see a feedback box at the
end of each reading. When the tester taps send, the page sends: page id, reading section id, rating (👍 / 👎), the optional
comment (at most 300 characters; phone numbers and e-mail addresses are removed on the device and again on the server),
page language, app version and the time. No reading input (name, date, photo), no account, no device or browser details,
no cookie. The server stores no IP address or user agent; the rate limit uses a day-salted hash kept for one day only.
Rows are deleted 180 days after they were received. Stored in Cloudflare D1 `lensiq-test` (test backend).

## ภาษาไทย (ร่าง)

**ความเห็นจากผู้ทดสอบ (ลิงก์ทดสอบ ?beta=1)** เมื่อคุณเปิดเว็บด้วยลิงก์ทดสอบและกดส่งความเห็นท้ายคำทำนาย เราเก็บเฉพาะ: หน้าที่ดู,
ส่วนของคำทำนาย, คะแนน (👍 หรือ 👎), ข้อความที่คุณพิมพ์ (ไม่เกิน 300 ตัวอักษร ระบบลบเบอร์โทรและอีเมลออกให้), ภาษาของหน้า,
รุ่นของระบบ และเวลา เราไม่เก็บข้อมูลที่คุณกรอกเพื่อดูดวง (ชื่อ วันเกิด รูปภาพ) ไม่เก็บบัญชี ไม่เก็บข้อมูลอุปกรณ์หรือเบราว์เซอร์
และไม่เก็บที่อยู่ IP ข้อมูลนี้ใช้เพื่อปรับปรุงคำทำนายเท่านั้น และลบอัตโนมัติภายใน 180 วัน กรุณาอย่าใส่ข้อมูลส่วนตัวในช่องข้อความ
ปิดโหมดทดสอบได้ทุกเมื่อด้วยลิงก์ ?beta=0

## English (draft)

**Tester feedback (tester link ?beta=1).** If you open the site with the tester link and send feedback at the end of a
reading, we keep only: the page, the reading section, your rating (👍 or 👎), the comment you type (up to 300 characters;
phone numbers and e-mail addresses are removed), the page language, the app version and the time. We do not keep what you
entered for the reading (name, date of birth, photo), any account, device or browser details, or your IP address. It is
used only to improve the readings and is deleted automatically within 180 days. Please do not put personal details in the
comment. You can leave tester mode at any time with the link ?beta=0.

## 中文（草稿）

**测试者反馈（测试链接 ?beta=1）**：如果您通过测试链接打开网站并在解读末尾发送反馈，我们只保存：页面、解读部分、您的评分（👍 或
👎）、您填写的文字（最多 300 字；电话号码和电子邮箱会被删除）、页面语言、系统版本和时间。我们不保存您为解读填写的内容（姓名、
出生日期、照片），不保存账户、设备或浏览器信息，也不保存 IP 地址。这些信息只用于改进解读，并在 180 天内自动删除。请勿在文字栏
填写个人信息。您可以随时通过链接 ?beta=0 退出测试模式。
