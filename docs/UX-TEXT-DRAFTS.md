# UX round text drafts (owner entry 113) — for the expert to review

Every TH / EN / ZH string added by the UX round is a DRAFT until the expert has reviewed it. Each slot keeps its own section;
EN and ZH contain no Thai (checked by the slot's tests). Nothing here is shown to customers while `LENSIQ_UX_ON` is false
(only dev mode shows it).

## S1 — hub "วันนี้อยากรู้เรื่องไหน?", bottom sheet, mobile bottom bar (lensiq-ux.js, `LQUX.TEXT`)

Status: DRAFT, not reviewed. Health = self-care, never a diagnosis. Business-investing = points to consider only, no names of
stocks / coins / gold, no prices, no market direction, no buy / sell; the fixed line `biz.fixed` is always shown in that sheet; when S5's lensiq-ux-biz.js is loaded the sheet also shows `sheet.biz.more` (button `data-lqux-open="biz"`, opens S5's guide).
Recommended sciences per topic (`LQUX.TOPICS`): life = horoscope, lifegraph, palm · work = iching, faceread, bazi · money = numbers,
fengshui, zodiac · love = horoscope (pair), tarot, compat · health = luckycolor, lifegraph, taksa · biz = iching, planner, bazi ·
decide = iching, tarot#siamsee, planner · merit = luckycolor, zodiac, planner. Bottom bar: หน้าแรก fortune.html · ดูดวง
fortune.html#lqUxHub · วันนี้ fortune.html#lqUxToday (S4's today card) · ประวัติ account.html#history · บัญชี account.html.

| key | TH | EN | ZH |
|---|---|---|---|
| `hub.h` | วันนี้อยากรู้เรื่องไหน? | What would you like to know today? | 今天想了解什么？ |
| `hub.lead` | เลือกเรื่องที่อยากรู้ แล้วเราจะแนะนำศาสตร์ที่เหมาะให้ | Pick a topic and we will suggest the readings that suit it | 选一个话题，我们为你推荐合适的占卜 |
| `today.aria` | ของวันนี้ | Today | 今日 |
| `topic.life` | ภาพรวมชีวิต | Life overview | 人生总览 |
| `topic.life.s` | ภาพใหญ่ของช่วงนี้ | The big picture right now | 近期的大方向 |
| `topic.work` | การงาน | Work | 事业 |
| `topic.work.s` | งาน โอกาส และจังหวะ | Jobs, chances and timing | 工作、机会与时机 |
| `topic.money` | การเงิน | Money | 财运 |
| `topic.money.s` | รายรับ รายจ่าย และการวางแผน | Income, spending and planning | 收支与规划 |
| `topic.love` | ความรัก | Love | 爱情 |
| `topic.love.s` | คนโสด คนมีคู่ และคู่ที่ใช่ | Single, together, good matches | 单身、恋爱与合适的人 |
| `topic.health` | สุขภาพ | Wellbeing | 健康 |
| `topic.health.s` | ดูแลตัวเอง ไม่วินิจฉัย | Self-care, not a diagnosis | 自我照顾，并非诊断 |
| `topic.biz` | ธุรกิจ-การลงทุน | Business & investing | 经营与投资 |
| `topic.biz.s` | แนวทางพิจารณา ไม่ใช่คำทำนาย | Points to consider, not predictions | 参考思路，并非预测 |
| `topic.decide` | ตัดสินใจ / ควรระวัง | Decisions & cautions | 抉择与提醒 |
| `topic.decide.s` | ช่วยคิดก่อนเลือก | Think it through first | 做决定前理一理 |
| `topic.merit` | เสริมดวง / ทำบุญ | Luck & merit | 开运与行善 |
| `topic.merit.s` | สีมงคล วันดี และการทำบุญ | Lucky colours, good days, merit | 幸运色、吉日与行善 |
| `sheet.lead` | ศาสตร์ที่เหมาะกับเรื่องนี้ | Readings that suit this topic | 适合这个话题的占卜 |
| `sheet.close` | ปิด | Close | 关闭 |
| `sheet.all` | ดูทุกศาสตร์ | See all readings | 查看全部占卜 |
| `sheet.health.note` | เป็นแนวทางดูแลตัวเองตามความเชื่อ ไม่ใช่การวินิจฉัย หากไม่สบายควรพบแพทย์ | Self-care ideas based on belief, not a diagnosis. If you feel unwell, please see a doctor. | 依据信仰的自我照顾建议，并非诊断。身体不适请就医。 |
| `sheet.decide.note` | ใช้ประกอบการคิดเท่านั้น การตัดสินใจเป็นของคุณเสมอ | Use it to help you think. The decision is always yours. | 仅供思考参考，决定始终由你自己做。 |
| `sheet.biz.note` | แนวทางพิจารณา ไม่ใช่คำทำนาย | Points to consider, not predictions | 参考思路，并非预测 |
| `sheet.biz.more` | ดูแนวทางธุรกิจ-การลงทุน | See the business & investing guide | 查看经营与投资参考 |
| `biz.fixed` | ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ | Not financial advice. Investing carries risk; please consult a qualified professional. | 非理财建议。投资有风险，请咨询专业人士。 |
| `sci.h` | ดูตามศาสตร์ | Browse by reading | 按占卜浏览 |
| `sci.lead` | รู้อยู่แล้วว่าอยากดูศาสตร์ไหน เลือกได้เลย | Already know which reading you want? Pick it here | 已经知道想看哪一种？直接选择 |
| `bar.aria` | เมนูหลัก | Main menu | 主菜单 |
| `bar.home` | หน้าแรก | Home | 首页 |
| `bar.read` | ดูดวง | Readings | 占卜 |
| `bar.today` | วันนี้ | Today | 今日 |
| `bar.history` | ประวัติ | History | 记录 |
| `bar.account` | บัญชี | Account | 账户 |
| `rec.life.horo` | ดวงวันเดือนปีเกิด | Birth chart | 生辰命盘 |
| `rec.life.horo.why` | ภาพรวมจากวัน เวลา และที่เกิด | The overview from your birth date, time and place | 依出生日期、时间与地点看总览 |
| `rec.life.graph` | กราฟชีวิต | Life graph | 人生曲线 |
| `rec.life.graph.why` | เส้นพลังแต่ละด้านตามช่วงอายุ | Energy lines by age | 各方面运势随年龄的变化 |
| `rec.life.palm` | ดูลายมือ | Palm reading | 看手相 |
| `rec.life.palm.why` | เส้นหลักบนฝ่ามือของคุณ | The main lines of your palm | 你手掌上的主要掌纹 |
| `rec.work.iching` | อี้จิง | I Ching | 易经 |
| `rec.work.iching.why` | ถามเรื่องงานที่กำลังตัดสินใจ | Ask about a work decision | 问一问正在考虑的工作决定 |
| `rec.work.face` | อ่านโหงวเฮ้ง | Face reading | 面相 |
| `rec.work.face.why` | จุดแข็งในการทำงานจากใบหน้า | Strengths at work from your face | 从面相看工作优势 |
| `rec.work.bazi` | ปาจื้อ | BaZi | 八字 |
| `rec.work.bazi.why` | ธาตุประจำตัวและช่วงวัย 10 ปี | Your element and 10-year phases | 五行与十年大运 |
| `rec.money.num` | เลขมงคล | Lucky numbers | 吉祥数字 |
| `rec.money.num.why` | เบอร์โทร ทะเบียนรถ เลขบ้าน | Phone, licence plate, house number | 电话、车牌、门牌号码 |
| `rec.money.fs` | ฮวงจุ้ย | Feng shui | 风水 |
| `rec.money.fs.why` | ทิศและมุมในบ้านที่ช่วยเรื่องเงิน | Directions and corners at home | 家中有助财运的方位与角落 |
| `rec.money.zodiac` | 12 นักษัตร | Chinese zodiac | 十二生肖 |
| `rec.money.zodiac.why` | ดวงการเงินรายปีตามปีเกิด | The year ahead for money by birth year | 按出生年看全年财运 |
| `rec.love.horo` | ดวงคู่จากวันเกิด | Couple chart | 双人命盘 |
| `rec.love.horo.why` | เทียบดวงสองคนแบบละเอียด | Two birth charts compared in detail | 详细比较两人的命盘 |
| `rec.love.tarot` | ไพ่ทาโรต์ | Tarot | 塔罗牌 |
| `rec.love.tarot.why` | ถามเรื่องหัวใจ เลือกไพ่เอง | Ask your heart, pick your cards | 问问内心，自己选牌 |
| `rec.love.compat` | ดวงสมพงษ์ | Compatibility | 合婚配对 |
| `rec.love.compat.why` | เทียบสองคนหรือทั้งกลุ่ม | Two people or a whole group | 两人或整个群组 |
| `rec.health.color` | สีเสื้อมงคล | Lucky colour | 幸运穿衣色 |
| `rec.health.color.why` | เลือกสีให้ใจสบายวันนี้ | A colour to feel at ease today | 选一种让今天心情舒畅的颜色 |
| `rec.health.graph` | กราฟชีวิต | Life graph | 人生曲线 |
| `rec.health.graph.why` | ช่วงที่ควรพักและดูแลตัวเอง | Times to rest and look after yourself | 适合休息与照顾自己的时期 |
| `rec.health.taksa` | ทักษา | Taksa | 泰式星曜 |
| `rec.health.taksa.why` | ดาวประจำวันเกิดของคุณ | The planet of your birth day | 你出生日的守护星 |
| `rec.biz.iching` | อี้จิง | I Ching | 易经 |
| `rec.biz.iching.why` | ทบทวนเรื่องที่กำลังจะตัดสินใจ | Review a decision you are about to make | 回顾即将做出的决定 |
| `rec.biz.plan` | วางแผนฤกษ์ | Auspicious dates | 择吉日 |
| `rec.biz.plan.why` | หาวันเริ่มงานหรือเปิดร้าน | A day to start work or open a shop | 挑选开工或开店的日子 |
| `rec.biz.bazi` | ปาจื้อ | BaZi | 八字 |
| `rec.biz.bazi.why` | ช่วงเวลาที่ควรเตรียม ทบทวน หรือพัก | Times to prepare, review or rest | 适合准备、回顾或休息的时期 |
| `rec.decide.iching` | อี้จิง | I Ching | 易经 |
| `rec.decide.iching.why` | ตั้งคำถามแล้วโยนเหรียญ | Ask a question, toss the coins | 提出问题，掷出铜钱 |
| `rec.decide.siamsee` | เซียมซี | Siam Si sticks | 求签 |
| `rec.decide.siamsee.why` | เสี่ยงทายเรื่องที่ค้างใจ | A question on your mind | 心中挂念的事 |
| `rec.decide.plan` | วางแผนฤกษ์ | Auspicious dates | 择吉日 |
| `rec.decide.plan.why` | เลือกวันที่เหมาะกับเรื่องสำคัญ | A suitable day for something important | 为重要的事选个合适的日子 |
| `rec.merit.color` | สีเสื้อมงคล | Lucky colour | 幸运穿衣色 |
| `rec.merit.color.why` | สีมงคลประจำวันนี้ | Today's lucky colours | 今日幸运色 |
| `rec.merit.zodiac` | 12 นักษัตร | Chinese zodiac | 十二生肖 |
| `rec.merit.zodiac.why` | ปีชงและสีเสริมดวง | Clash years and supporting colours | 犯太岁之年与开运色 |
| `rec.merit.plan` | วางแผนฤกษ์ | Auspicious dates | 择吉日 |
| `rec.merit.plan.why` | วันดีสำหรับทำบุญ | Good days to make merit | 适合行善积德的吉日 |
# UX round text drafts (owner entry 113)

Every string below is a DRAFT for the expert to review (TH / EN / ZH). EN and ZH contain no Thai. No prices anywhere.
Each slot keeps its own section.

## S2 — the ritual (spec section 2, `lensiq-ux-ritual.js`)

Where the text lives: `TEXT` in `lensiq-ux-ritual.js` (the file is loaded only when `window.LQUX.on()` is true).
Display only: the ritual never changes a reading (tests/unit/ux-ritual-1213.test.js, tests/e2e/ux-ritual-1213.e2e.mjs).

S4 daily card (lensiq-ux-today.js, hub top): wired through S4's hook `LQUX.todayReveal(result, cardEl)`, which this file
sets when on; S4 awaits it before turning its card face up (S4 computes the card; the ritual plays steps I–IV in front of it).

Hook for any other page: after the page has rendered its result as today, call
`window.LQRitual && window.LQRitual.veil("daily", { focus: "#resultHeading", dock: "#resultBox" })`; no page tag is needed
(lensiq-ux.js loads this file on every page when the switch is on; it may load after the page script, so guard with
`window.LQRitual &&` or wait for it). `veil()` returns a Promise of
"done" | "skip" | "off"; `ready()` (optional) delays the last step until the result is on screen (at most 6 s).

| key | TH | EN | ZH |
|---|---|---|---|
| `ux.ritual.step.intent` | ตั้งจิต | Focus | 静心 |
| `ux.ritual.step.shuffle` | สับ/เขย่า | Shuffle | 洗牌/摇签 |
| `ux.ritual.step.pick` | เลือก | Choose | 选择 |
| `ux.ritual.step.open` | เปิด | Reveal | 揭晓 |
| `ux.ritual.step.share` | แชร์ | Share | 分享 |
| `ux.ritual.skip` | ข้าม | Skip | 跳过 |
| `ux.ritual.skipAria` | ข้ามพิธี ดูผลทันที | Skip the ritual and see the result now | 跳过仪式，立即查看结果 |
| `ux.ritual.dialog` | พิธีก่อนดูผล | Before your reading | 查看结果前的仪式 |
| `ux.ritual.bar` | ขั้นที่ {n} จาก 5: {label} | Step {n} of 5: {label} | 第 {n} 步，共 5 步：{label} |
| `ux.ritual.wait` | รอสักครู่… | One moment… | 请稍候… |
| `ux.ritual.tarot.intent.h` | ตั้งจิตถึงคำถาม | Hold your question in mind | 心中默念问题 |
| `ux.ritual.tarot.intent.p` | หายใจช้าๆ นึกถึงเรื่องที่อยากรู้ | Breathe slowly and think of what you want to know | 放慢呼吸，想着你想知道的事 |
| `ux.ritual.tarot.intent.b` | ตั้งจิตแล้ว | I'm ready | 我准备好了 |
| `ux.ritual.tarot.shuffle.h` | สับไพ่ | Shuffling | 洗牌 |
| `ux.ritual.tarot.shuffle.p` | ไพ่ 78 ใบกำลังสับให้คุณ | All 78 cards are being shuffled for you | 78 张牌正在为你洗牌 |
| `ux.ritual.tarot.shuffle.b` | ไปเลือกไพ่ | Choose my cards | 去选牌 |
| `ux.ritual.siamsee.intent.h` | ตั้งจิตอธิษฐาน | Make your wish | 诚心祈愿 |
| `ux.ritual.siamsee.intent.p` | นึกถึงเรื่องที่อยากรู้ให้ชัดในใจ | Picture clearly what you want to know | 在心里清楚地想着想问的事 |
| `ux.ritual.siamsee.intent.b` | ตั้งจิตแล้ว | I'm ready | 我准备好了 |
| `ux.ritual.siamsee.shuffle.h` | เขย่ากระบอก | Shake the cup | 摇签筒 |
| `ux.ritual.siamsee.shuffle.p` | เขย่าเบาๆ ให้ไม้เซียมซีเรียงตัว | A gentle shake lets the sticks settle | 轻轻摇动，让签条排好 |
| `ux.ritual.siamsee.shuffle.b` | ต่อไป | Next | 下一步 |
| `ux.ritual.siamsee.pick.h` | ไม้หนึ่งอันออกมาแล้ว | One stick has come out | 一支签已经出来 |
| `ux.ritual.siamsee.pick.p` | ไม้ที่ออกมาคือคำตอบของครั้งนี้ | The stick that fell is your answer this time | 落下的这支签就是这次的答案 |
| `ux.ritual.siamsee.pick.b` | รับไม้ | Take the stick | 接签 |
| `ux.ritual.siamsee.open.h` | เปิดคำทำนาย | Open the verse | 打开签文 |
| `ux.ritual.siamsee.open.p` | อ่านอย่างใจเย็น ใช้เป็นแนวทาง | Read it calmly, as guidance | 静心阅读，作为参考 |
| `ux.ritual.siamsee.open.b` | เปิดดู | Reveal | 查看 |
| `ux.ritual.lek7.intent.h` | ตั้งจิตถึงวันเกิด | Think of your birth date | 想着你的生日 |
| `ux.ritual.lek7.intent.p` | วันเกิดของคุณคือจุดเริ่มของผัง | Your birth date is where the chart begins | 你的生日是命盘的起点 |
| `ux.ritual.lek7.intent.b` | ตั้งจิตแล้ว | I'm ready | 我准备好了 |
| `ux.ritual.lek7.shuffle.h` | เรียงเลข | Placing the numbers | 排列数字 |
| `ux.ritual.lek7.shuffle.p` | เลขวันเกิดกำลังเรียงลงในผัง | Your birth numbers are filling the chart | 生日数字正在填入命盘 |
| `ux.ritual.lek7.shuffle.b` | ต่อไป | Next | 下一步 |
| `ux.ritual.lek7.pick.h` | ผัง 9 ฐานพร้อมแล้ว | The nine bases are ready | 九宫已就绪 |
| `ux.ritual.lek7.pick.p` | แต่ละฐานบอกพลังด้านหนึ่งของชีวิต | Each base shows one side of life | 每一宫代表生活的一个方面 |
| `ux.ritual.lek7.pick.b` | ต่อไป | Next | 下一步 |
| `ux.ritual.lek7.open.h` | เปิดผัง | Open the chart | 打开命盘 |
| `ux.ritual.lek7.open.p` | อ่านทั้งด้านที่ส่งเสริมและด้านที่ควรระวัง | Read both the strengths and the points to watch | 同时看助力与需要留意之处 |
| `ux.ritual.lek7.open.b` | เปิดดู | Reveal | 查看 |
| `ux.ritual.daily.intent.h` | ตั้งจิตเพื่อวันนี้ | Set an intention for today | 为今天定个心意 |
| `ux.ritual.daily.intent.p` | นึกถึงสิ่งที่อยากให้วันนี้เป็น | Think of how you would like today to go | 想想你希望今天怎样度过 |
| `ux.ritual.daily.intent.b` | ตั้งจิตแล้ว | I'm ready | 我准备好了 |
| `ux.ritual.daily.shuffle.h` | สับไพ่ | Shuffling | 洗牌 |
| `ux.ritual.daily.shuffle.p` | ไพ่ประจำวันกำลังเรียงตัว | Today's card is settling into place | 今日之牌正在就位 |
| `ux.ritual.daily.shuffle.b` | ต่อไป | Next | 下一步 |
| `ux.ritual.daily.pick.h` | ไพ่ของวันนี้ | Today's card | 今日之牌 |
| `ux.ritual.daily.pick.p` | ใบเดียวกันสำหรับทุกคนในวันนี้ | The same card for everyone today | 今天每个人都是同一张牌 |
| `ux.ritual.daily.pick.b` | รับไพ่ | Take the card | 接牌 |
| `ux.ritual.daily.open.h` | เปิดไพ่ | Turn the card | 翻开牌面 |
| `ux.ritual.daily.open.p` | พลังของวันนี้อยู่ในใบนี้ | Today's energy is in this card | 今天的能量就在这张牌里 |
| `ux.ritual.daily.open.b` | เปิดดู | Reveal | 查看 |

Step times (ms, before the step button works): tarot 3000 + 3500 + page 2070 = 8570; siamsee 2500 + 3000 + 2500 + 1500 = 9500; lek7 2500 + 2500 + 2500 + 1500 = 9000; daily 2500 + 2500 + 2500 + 1500 = 9000.
# UX round text drafts (owner entry 113)

Every new customer-facing string of the UX round (spec ~/Desktop/LENSIQ-review/ux/UX-SPEC-2026-12-13-TH.md, sections 1-5), per slot. All TH / EN / ZH text below is a DRAFT for the expert. Nothing here is shown to customers while the UX switch (LENSIQ_UX_ON, lensiq-ux.js) is off.

## S5 business — ธุรกิจ-การลงทุน (แนวทาง) — draft — expert review needed

Source: `lensiq-ux-biz.js` (DATA; listed by `LQUXBiz.strings()`). Status of every row: **draft — expert review needed**. Checked by `tests/unit/ux-s5-biz.test.js` (B7: every key and its TH / EN / ZH text must be listed here; B4: forbidden terms; B5: the fixed line).

Rules for the reviewer: guidance and cautions only. No stock / coin / gold names, no prices, amounts or digits, no market direction, no buy / sell, no prediction or promise words. The line `fixed` is permanent on the panel and on every result.

How the phase is chosen (no new astrology): `Zodiac.relation(birth animal, branch of the Chinese solar month now)` from zodiac.js, with the month from fortune-period.js `LQPeriod.solarMonth`; grouped as zodiac.js groups its years: harmony / trine = act (ลงมือ), neutral = prepare (เตรียม), same / harm / punish / break = review (ทบทวน), clash = rest (พัก). The variant of the lead line and the two general cautions are picked by a hash of (animal, period id): same person + same period = same text. The panel also shows three existing lines of fortune-period.js (already in docs/fortune/PERIOD-RULES-EXPERT.md): `label` (the dated period), `methodZodiac`, `belief`.

Hook for the hub (slot S1): `lensiq-ux.js` already lazy-loads `lensiq-ux-biz.js?v=1` when `LQUX.on()` (its MODULES list). The business tile (or its bottom-sheet entry) only needs the attribute `data-lqux-open="biz"` (optional `data-lqux-animal="0..11"`), or a call to `LQUXBiz.open()`. The panel is a dialog (Escape / ✕ / backdrop close, focus kept inside, focus returned to the tile), loads `zodiac.js` and `fortune-period.js` with the fortune pages' ?v if they are not on the page, and redraws on `lq-lang`. When the switch is off the file is never loaded, and `open()` returns null and touches nothing.

| Key | TH | EN | ZH | Status |
|---|---|---|---|---|
| `fixed` | ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ | Not financial advice. Investing involves risk; please consult a qualified professional. | 这不是理财建议。投资有风险，请咨询专业人士。 | draft — expert review needed |
| `ui.title` | ธุรกิจ-การลงทุน (แนวทาง) | Business & investing (guidance) | 事业与投资（参考方向） | draft — expert review needed |
| `ui.sub` | แนวทางพิจารณาตามช่วงเวลา ใช้ประกอบการคิดก่อนตัดสินใจ | Points to weigh for this period, to help you think before you decide. | 按当前时段整理的考虑要点，供你在做决定前参考。 | draft — expert review needed |
| `ui.pick` | ปีนักษัตรของคุณ | Your animal sign | 你的生肖 | draft — expert review needed |
| `ui.pickNone` | เลือกปีนักษัตร | Choose your animal sign | 请选择生肖 | draft — expert review needed |
| `ui.pickHint` | ถ้าเกิดช่วงต้นปีก่อนตรุษจีน ให้เลือกนักษัตรของปีก่อนหน้า | If you were born early in the year before Chinese New Year, choose the previous year's animal. | 如果你在农历新年前出生，请选择前一年的生肖。 | draft — expert review needed |
| `ui.show` | ดูแนวทาง | Show guidance | 查看参考方向 | draft — expert review needed |
| `ui.needPick` | กรุณาเลือกปีนักษัตรก่อน | Please choose your animal sign first. | 请先选择生肖。 | draft — expert review needed |
| `ui.loading` | กำลังเตรียม… | Preparing… | 正在准备… | draft — expert review needed |
| `ui.phaseNow` | ช่วงนี้เหมาะกับ | This period suits | 这段时间适合 | draft — expert review needed |
| `ui.stripLabel` | สี่ช่วง: เตรียม ทบทวน ลงมือ พัก | Four modes: prepare, review, act, rest | 四种状态：准备、复盘、行动、休整 | draft — expert review needed |
| `ui.checkTitle` | สิ่งที่ควรพิจารณา | Things to consider | 需要考虑的事 | draft — expert review needed |
| `ui.checkHint` | ติ๊กได้เพื่อช่วยคิด ไม่มีการบันทึก | Tick items as you think them through; nothing is saved. | 可以逐项勾选帮助思考，不会保存。 | draft — expert review needed |
| `ui.cautionTitle` | สิ่งที่ควรระวัง | Things to be careful about | 需要留意的事 | draft — expert review needed |
| `ui.mapNote` | จัดช่วงจากความสัมพันธ์ของนักษัตรเดือนนี้กับนักษัตรของคุณ: ประสาน = ลงมือ · ปกติ = เตรียม · ชงร่วม = ทบทวน · ชงเต็ม = พัก | The mode comes from how this month's animal relates to yours: harmony = act · neutral = prepare · partial clash = review · full clash = rest. | 状态依据本月地支与你生肖的关系：相合 = 行动 · 平 = 准备 · 同属相或刑害破 = 复盘 · 相冲 = 休整。 | draft — expert review needed |
| `ui.privacy` | คำนวณในเครื่องนี้ ไม่ส่งและไม่บันทึกข้อมูล | Worked out on this device; nothing is sent or saved. | 在本机计算，不发送也不保存。 | draft — expert review needed |
| `ui.close` | ปิด | Close | 关闭 | draft — expert review needed |
| `ui.noPhase` | ยังบอกช่วงไม่ได้ ลองเลือกปีนักษัตรอีกครั้ง | The mode could not be worked out; please choose your animal sign again. | 暂时无法判断状态，请重新选择生肖。 | draft — expert review needed |
| `phase.prepare.name` | เตรียม | Prepare | 准备 | draft — expert review needed |
| `phase.prepare.title` | ช่วงเตรียมตัว | A time to prepare | 准备期 | draft — expert review needed |
| `phase.prepare.lead.0` | ช่วงนี้เหมาะกับการเก็บข้อมูลและวางแผนให้รอบด้านก่อนลงมือ | This period suits gathering information and planning carefully before you start. | 这段时间适合收集信息、周全计划，再开始行动。 | draft — expert review needed |
| `phase.prepare.lead.1` | ช่วงนี้เหมาะกับการเตรียมความพร้อม ทั้งตัวเลขในมือ เอกสาร และคนที่จะทำงานด้วย | This period suits getting ready: your figures, your paperwork and the people you will work with. | 这段时间适合做好准备：手头的数字、文件，以及合作的人。 | draft — expert review needed |
| `phase.review.name` | ทบทวน | Review | 复盘 | draft — expert review needed |
| `phase.review.title` | ช่วงทบทวน | A time to review | 复盘期 | draft — expert review needed |
| `phase.review.lead.0` | ช่วงนี้เหมาะกับการทบทวนแผนเดิมและตรวจสิ่งที่ตกลงไว้อีกครั้งก่อนขยับต่อ | This period suits going back over your plan and re-checking what was agreed before moving on. | 这段时间适合回头检视原有计划，再次核对已约定的事项，然后再往前走。 | draft — expert review needed |
| `phase.review.lead.1` | ช่วงนี้เหมาะกับการถอยออกมาดูภาพรวม แก้จุดที่ยังไม่ลงตัว แล้วค่อยเดินต่อ | This period suits stepping back to see the whole picture and fixing what is still unsettled before you continue. | 这段时间适合退一步看全局，把还没理顺的地方处理好，再继续前进。 | draft — expert review needed |
| `phase.act.name` | ลงมือ | Act | 行动 | draft — expert review needed |
| `phase.act.title` | ช่วงลงมือ | A time to act | 行动期 | draft — expert review needed |
| `phase.act.lead.0` | ช่วงนี้เหมาะกับการเริ่มทำสิ่งที่เตรียมไว้แล้ว โดยยังอยู่ในกรอบที่ตั้งไว้ | This period suits starting what you have already prepared, while staying within the limits you set. | 这段时间适合开始推进已经准备好的事，同时守住自己设定的界限。 | draft — expert review needed |
| `phase.act.lead.1` | ช่วงนี้เหมาะกับการเดินหน้าเรื่องที่วางแผนรอบคอบแล้ว ทีละขั้น และตรวจผลเป็นระยะ | This period suits moving ahead, step by step, with plans you have thought through, checking progress as you go. | 这段时间适合一步一步推进考虑周全的计划，并定期检查进展。 | draft — expert review needed |
| `phase.rest.name` | พัก | Rest | 休整 | draft — expert review needed |
| `phase.rest.title` | ช่วงพัก | A time to rest | 休整期 | draft — expert review needed |
| `phase.rest.lead.0` | ช่วงนี้เหมาะกับการพักเรื่องใหญ่ไว้ก่อน และดูแลสิ่งที่มีอยู่ให้มั่นคง | This period suits putting big moves on hold and keeping what you already have steady. | 这段时间适合先把大动作放一放，稳住已有的一切。 | draft — expert review needed |
| `phase.rest.lead.1` | ช่วงนี้เหมาะกับการชะลอ ไม่เร่งตัดสินใจเรื่องสำคัญ และให้เวลากับการคิดทบทวน | This period suits slowing down, not rushing important decisions, and giving yourself time to think. | 这段时间适合放慢节奏，不急于做重要决定，给自己留出思考的时间。 | draft — expert review needed |
| `check.cash.label` | กระแสเงินสด | Cash flow | 现金流 | draft — expert review needed |
| `check.cash.q` | เงินหมุนเวียนพอสำหรับค่าใช้จ่ายจำเป็นหลายเดือนหรือไม่ แม้รายรับจะมาช้ากว่าที่คิด | Is there enough cash for several months of essential costs, even if income arrives later than expected? | 即使收入比预期来得晚，手头资金是否足够支付几个月的必要开支？ | draft — expert review needed |
| `check.cash.note.prepare` | ทำรายรับรายจ่ายให้เห็นภาพชัดก่อนเริ่ม | Write down income and costs clearly before you begin. | 开始之前，把收支清楚地列出来。 | draft — expert review needed |
| `check.cash.note.review` | ตรวจว่ารายจ่ายจริงตรงกับที่วางแผนไว้หรือไม่ | Check whether actual spending matches the plan. | 核对实际支出是否与计划一致。 | draft — expert review needed |
| `check.cash.note.act` | กันเงินสำรองไว้แยกก่อนใช้เงินก้อนใหม่ | Set reserves aside before committing new money. | 动用新资金前，先把备用金单独留出来。 | draft — expert review needed |
| `check.cash.note.rest` | รักษาเงินสำรองไว้ ไม่ดึงมาใช้กับเรื่องใหม่ | Keep your reserves intact rather than using them for something new. | 守住备用金，不挪去做新的事。 | draft — expert review needed |
| `check.contract.label` | สัญญา | Contracts | 合同 | draft — expert review needed |
| `check.contract.q` | อ่านเงื่อนไขครบทุกข้อหรือยัง โดยเฉพาะค่าปรับ การยกเลิก และภาระผูกพัน | Have you read every term, especially penalties, cancellation and long-term obligations? | 每一条条款都读过了吗？尤其是违约责任、解约方式和长期义务。 | draft — expert review needed |
| `check.contract.note.prepare` | รวบรวมเอกสารและข้อสงสัยไว้ถามให้ชัดก่อนเซ็น | Collect the documents and list your questions before signing. | 签字前整理好文件，把疑问列出来问清楚。 | draft — expert review needed |
| `check.contract.note.review` | อ่านสัญญาเดิมอีกรอบ ดูวันครบกำหนดและเงื่อนไขต่ออายุ | Reread existing contracts and note end dates and renewal terms. | 重读现有合同，留意到期时间和续约条件。 | draft — expert review needed |
| `check.contract.note.act` | ให้ทุกข้อตกลงเป็นลายลักษณ์อักษร และเก็บสำเนาไว้ | Put every agreement in writing and keep a copy. | 所有约定都要落在书面上，并保留副本。 | draft — expert review needed |
| `check.contract.note.rest` | ชะลอการเซ็นข้อผูกมัดระยะยาวไว้ก่อน | Hold off on signing long-term commitments for now. | 暂缓签署长期性的约定。 | draft — expert review needed |
| `check.partner.label` | คู่ค้า | Counterparties | 合作方 | draft — expert review needed |
| `check.partner.q` | รู้จักคู่ค้าดีพอหรือยัง ทั้งประวัติการทำงาน และสิ่งที่ตกลงกันไว้ | Do you know the other party well enough, including their track record and what you agreed? | 你对合作方够了解吗？包括过往做事的情况和双方的约定。 | draft — expert review needed |
| `check.partner.note.prepare` | หาข้อมูลคู่ค้าจากหลายแหล่ง ไม่ฟังจากฝ่ายเดียว | Learn about the other party from several sources, not just one side. | 从多个渠道了解合作方，不只听一面之词。 | draft — expert review needed |
| `check.partner.note.review` | คุยกับคู่ค้าเพื่อเคลียร์เรื่องที่ยังค้างอยู่ | Talk with the other party to clear up anything still open. | 和合作方沟通，把悬而未决的事讲清楚。 | draft — expert review needed |
| `check.partner.note.act` | แบ่งหน้าที่และความรับผิดชอบให้ชัดตั้งแต่ต้น | Agree clearly on who does what from the start. | 一开始就把分工和责任讲清楚。 | draft — expert review needed |
| `check.partner.note.rest` | รักษาความสัมพันธ์เดิมไว้ ยังไม่ต้องรีบเพิ่มคู่ค้าใหม่ | Look after existing relationships; there is no need to rush into new ones. | 维护好现有的合作关系，不必急着增加新的合作方。 | draft — expert review needed |
| `check.risk.label` | ความเสี่ยงที่รับได้ | Acceptable risk | 可承受的风险 | draft — expert review needed |
| `check.risk.q` | ถ้าผลไม่เป็นอย่างที่หวัง ส่วนที่เสียไปจะกระทบชีวิตประจำวันหรือไม่ | If things do not go as hoped, would the loss affect your everyday life? | 如果结果不如预期，损失会影响日常生活吗？ | draft — expert review needed |
| `check.risk.note.prepare` | ตั้งเพดานไว้ล่วงหน้าว่ารับความเสียหายได้แค่ไหน | Decide in advance how much loss you could live with. | 事先定好自己最多能承受多少损失。 | draft — expert review needed |
| `check.risk.note.review` | ทบทวนว่าความเสี่ยงตอนนี้ยังอยู่ในระดับที่ตั้งไว้หรือไม่ | Check whether the current risk is still within the level you set. | 检查目前的风险是否仍在自己设定的范围内。 | draft — expert review needed |
| `check.risk.note.act` | ลงมือในขนาดที่เสียได้ ไม่ทุ่มทั้งหมดในครั้งเดียว | Act at a size you can afford to lose; do not put everything in at once. | 按能承受损失的规模分步行动，别一次用尽所有资源。 | draft — expert review needed |
| `check.risk.note.rest` | ลดภาระที่ไม่จำเป็น และไม่เพิ่มความเสี่ยงใหม่ | Cut unnecessary burdens and avoid taking on new risk. | 减少不必要的负担，不增加新的风险。 | draft — expert review needed |
| `check.timing.label` | เวลาตัดสินใจ | Decision timing | 决定的时机 | draft — expert review needed |
| `check.timing.q` | มีเวลาคิดพอหรือไม่ ไม่ถูกเร่งให้ตอบทันที และได้ปรึกษาคนที่ไว้ใจแล้ว | Do you have enough time to think, without being pushed to answer at once, and have you talked to someone you trust? | 你有足够的时间考虑吗？没有被催着马上答复，也已经和信任的人商量过？ | draft — expert review needed |
| `check.timing.note.prepare` | กำหนดวันตัดสินใจไว้ล่วงหน้า เพื่อไม่ให้เตรียมนานเกินไป | Set a decision date in advance so preparation does not drag on. | 提前定好做决定的日子，避免准备拖得太久。 | draft — expert review needed |
| `check.timing.note.review` | เลื่อนการตัดสินใจใหม่ออกไปจนกว่าเรื่องเดิมจะลงตัว | Put new decisions off until existing matters are settled. | 等原有的事情理顺后再做新的决定。 | draft — expert review needed |
| `check.timing.note.act` | ตัดสินใจตามกรอบเวลาที่ตั้งไว้ ไม่เร่งเพราะแรงกดดัน | Decide within the time frame you set, not faster because of pressure. | 按自己定的时间表做决定，不因压力而仓促。 | draft — expert review needed |
| `check.timing.note.rest` | ถ้าไม่จำเป็นต้องตัดสินใจตอนนี้ ให้รอจนพร้อมกว่านี้ | If a decision is not needed now, wait until you are more ready. | 如果现在不是非决定不可，就等更有把握时再说。 | draft — expert review needed |
| `caution.prepare.0` | ระวังการเตรียมนานจนไม่มีกำหนดตัดสินใจ | Be careful not to prepare for so long that no decision is ever made. | 留意不要准备太久而迟迟不做决定。 | draft — expert review needed |
| `caution.prepare.1` | ระวังการเชื่อข้อมูลจากแหล่งเดียว | Be careful about relying on a single source of information. | 留意不要只相信单一来源的信息。 | draft — expert review needed |
| `caution.review.0` | ระวังการรับภาระใหม่ระหว่างที่แผนเดิมยังไม่ลงตัว | Be careful about taking on new commitments while the current plan is still unsettled. | 原有计划还没理顺时，留意不要再增加新的负担。 | draft — expert review needed |
| `caution.review.1` | ระวังการแก้ปัญหาด้วยอารมณ์ ควรรอให้ใจนิ่งก่อน | Be careful about fixing problems in the heat of the moment; wait until you are calm. | 留意不要带着情绪处理问题，先让自己冷静下来。 | draft — expert review needed |
| `caution.act.0` | ระวังความมั่นใจที่มากเกินไปจนลืมแผนสำรอง | Be careful that confidence does not make you forget a back-up plan. | 留意不要因为过于自信而忘了备用方案。 | draft — expert review needed |
| `caution.act.1` | ระวังการขยายเกินกรอบที่ตั้งไว้ตั้งแต่ต้น | Be careful about growing beyond the limits you set at the start. | 留意不要超出一开始设定的范围。 | draft — expert review needed |
| `caution.rest.0` | ระวังการรับข้อผูกมัดระยะยาวในช่วงที่ยังไม่พร้อม | Be careful about long-term commitments while you are not ready. | 还没准备好时，留意不要做长期性的承诺。 | draft — expert review needed |
| `caution.rest.1` | ระวังการตัดสินใจตอนเหนื่อยหรือถูกกดดัน | Be careful about deciding when you are tired or under pressure. | 留意不要在疲惫或被施压时做决定。 | draft — expert review needed |
| `caution.general.0` | ระวังข้อเสนอที่อ้างว่าไม่มีความเสี่ยงเลย | Be careful with offers that claim to carry no risk at all. | 警惕声称毫无风险的提议。 | draft — expert review needed |
| `caution.general.1` | ระวังการตัดสินใจเพราะกลัวตกขบวน หรือเพราะคนรอบตัวทำกัน | Be careful about deciding out of fear of missing out, or because everyone around you is doing it. | 留意不要因为怕错过、或因为身边的人都在做就跟着决定。 | draft — expert review needed |
| `caution.general.2` | ระวังการนำเงินสำรองฉุกเฉินหรือเงินสำหรับค่าใช้จ่ายจำเป็นมาใช้ | Be careful about using emergency savings or money set aside for essentials. | 留意不要动用应急储蓄或必要开支的钱。 | draft — expert review needed |
| `caution.general.3` | ระวังการก่อหนี้ใหม่โดยยังไม่ได้คำนวณภาระที่ต้องจ่ายคืน | Be careful about taking on new debt before working out what you will have to repay. | 在算清还款负担之前，留意不要背上新的债务。 | draft — expert review needed |
| `caution.general.4` | ระวังการเซ็นเอกสารที่ยังอ่านไม่ครบหรือยังไม่เข้าใจ | Be careful about signing anything you have not fully read or understood. | 留意不要签署还没读完或没看懂的文件。 | draft — expert review needed |
| `caution.general.5` | ระวังคำชวนจากคนที่เพิ่งรู้จัก โดยเฉพาะทางออนไลน์ ที่เร่งให้โอนเงิน | Be wary of people you have just met, especially online, who rush you to transfer money. | 警惕刚认识的人，尤其是网上认识的，催你转账。 | draft — expert review needed |
| `animal.0` | ชวด (หนู) | Rat | 鼠 | draft — expert review needed |
| `animal.1` | ฉลู (วัว) | Ox | 牛 | draft — expert review needed |
| `animal.2` | ขาล (เสือ) | Tiger | 虎 | draft — expert review needed |
| `animal.3` | เถาะ (กระต่าย) | Rabbit | 兔 | draft — expert review needed |
| `animal.4` | มะโรง (งูใหญ่) | Dragon | 龙 | draft — expert review needed |
| `animal.5` | มะเส็ง (งูเล็ก) | Snake | 蛇 | draft — expert review needed |
| `animal.6` | มะเมีย (ม้า) | Horse | 马 | draft — expert review needed |
| `animal.7` | มะแม (แพะ) | Goat | 羊 | draft — expert review needed |
| `animal.8` | วอก (ลิง) | Monkey | 猴 | draft — expert review needed |
| `animal.9` | ระกา (ไก่) | Rooster | 鸡 | draft — expert review needed |
| `animal.10` | จอ (สุนัข) | Dog | 狗 | draft — expert review needed |
| `animal.11` | กุน (หมู) | Pig | 猪 | draft — expert review needed |
