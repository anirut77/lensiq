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
