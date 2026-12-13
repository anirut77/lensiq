# UX text drafts — slot S4 (daily card "ของวันนี้" + calendar teaser)

Owner entry 113, UX round, spec section 4. **DRAFT: every string below (TH / EN / ZH) is a draft for the expert to review.**
Source: `lensiq-ux-today.js` (TH = `TH`, EN / ZH = `DICT`). EN / ZH contain no Thai (tests/unit/ux-s4-today.test.js T1).
Shown only when `LQUX.on()` (customer switch off; dev mode shows it). No prices anywhere: the locked slot says "เร็วๆ นี้" (EN "Not available yet", ZH "暂未开放": owner decision 226 bans the labels "Coming soon" / "即将推出" in customer text).

Not new text (reused, unchanged): the card name, meaning and advice come from tarot-kb.js / i18n/en-kb-tarot.js /
i18n/zh-kb-tarot.js exactly as tarot.html#daily shows them; the occasion names (`uxt.ev.*`) repeat planner.html wording
(planner.js EVENT_TH, i18n/en-planner.js / zh-planner.js `pl.ev.*`; EN in lower case to sit inside a sentence).

The day line follows lensiq-planner.js rules (good days only): a day that is not a good day is "an ordinary day", never
an unlucky one. The spec words "วันดี/วันระวัง" are therefore shown as "วันดี" / "วันธรรมดา" (open item for the owner).

| Key | TH | EN | ZH |
|---|---|---|---|
| `uxt.h` | ของวันนี้ | Today | 今日 |
| `uxt.card` | ไพ่วันนี้ (ฟรี) | Today's card (free) | 今日一牌（免费） |
| `uxt.tap` | แตะไพ่เพื่อเปิดไพ่ของวันนี้ (วันละ 1 ใบ) | Tap the card to open today's card (one a day) | 点击牌面，翻开今日之牌（每天一张） |
| `uxt.tapAria` | เปิดไพ่ของวันนี้ | Open today's card | 翻开今日之牌 |
| `uxt.openAria` | ไพ่ของวันนี้: {c} — แตะเพื่อดูไพ่ประจำวันแบบเต็ม | Today's card: {c} — tap to see the full daily card | 今日之牌：{c} — 点击查看完整每日一牌 |
| `uxt.advice` | คำแนะนำวันนี้ | Today's advice | 今日建议 |
| `uxt.more` | ดูความหมายเต็ม | See the full meaning | 查看完整含义 |
| `uxt.good` | วันดีของวันนี้: ตามตำรานิยม{ev} | A good day today: by tradition, favoured for {ev} | 今日是好日子：按传统适合{ev} |
| `uxt.plain` | วันนี้เป็นวันธรรมดา ทำเรื่องประจำได้ตามปกติ ถ้ามีงานสำคัญ ลองดูวันดีในปฏิทิน | An ordinary day: go about your usual things. For an important event, look for a good day in the calendar | 今日是平常日，照常处理日常事务即可。如有重要事项，可在日历中查看好日子 |
| `uxt.phra` | วันพระ | Buddhist holy day | 佛日 |
| `uxt.evSep` |  ·  |  ·  |  ·  |
| `uxt.ev.work` | เริ่มงานใหม่ | starting new work | 开始新工作 |
| `uxt.ev.shop` | เปิดร้าน / กิจการ | opening a shop / business | 开店 / 开业 |
| `uxt.ev.move` | ขึ้นบ้านใหม่ | moving into a new home | 入宅（搬新家） |
| `uxt.cal.h` | ปฏิทินวันดีทั่วไป | General good-day calendar | 通用好日子日历 |
| `uxt.cal.sub` | 7 วันข้างหน้า จุดสีทองคือวันดีสำหรับงานมงคลทั่วไป (วันจันทรคติโดยประมาณ ±1 วัน) | The next 7 days; a gold dot marks a good day for common ceremonies (lunar dates approximate, ±1 day) | 未来 7 天，金色圆点表示适合一般吉事的好日子（农历日期为近似值，±1 天） |
| `uxt.cal.good` | วันดี | Good day | 好日子 |
| `uxt.cal.open` | เปิดปฏิทินวันดี | Open the good-day calendar | 打开好日子日历 |
| `uxt.lock.h` | ของดวงคุณ | For your own chart | 你的专属运势 |
| `uxt.lock.soon` | เร็วๆ นี้ | Not available yet | 暂未开放 |
| `uxt.lock.aria` | ของดวงคุณ: ยังไม่เปิดให้ใช้ เร็วๆ นี้ | For your own chart: not available yet | 你的专属运势：暂未开放 |
| `uxt.loading` | กำลังเตรียมไพ่ของวันนี้… | Preparing today's card… | 正在准备今日之牌… |
| `uxt.note` | ตามความเชื่อ โปรดใช้วิจารณญาณ | Based on traditional beliefs; please use your own judgement | 依据传统信仰，请自行判断 |

The weekday abbreviations of the 7-day strip (TH อา…ส, EN Sun…Sat, ZH 日…六) are in the same file (`WD`).
