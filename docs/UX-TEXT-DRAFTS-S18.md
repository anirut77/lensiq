# UX text drafts — S18 คุยกับหมอฮู้ (owner entries 135 + 136)

**Draft — expert and owner review needed.** Every string below is a DRAFT. Nothing here is live: the module is behind its
own off switch (`HOOCHAT_ON = false` in `hoochat/hoochat-config.js`), shows only in dev mode (`?dev=1`), never on kiosk /
booth, is not linked from any page and is not in the published site (tools/build-site.mjs publishes root files only).
Replies are mock replies built only from the facts sheet; no AI provider is called and no key exists.

## Names (one place: `NAMES` in hoochat/hoochat-i18n.js, equal to backend/src/ai/chat-prompts.js NAMES)

| | TH | EN | ZH |
|---|---|---|---|
| brand | ฝากดวง | FakDuang | FakDuang |
| fortune mascot (entries 116 / 132) | หมอฮู้ | Master Hoo | 胡大师 |
| room (mentioned by name only) | ฝากใจ | FakJai | FakJai |
| room mascot | พี่ฮู้ | P'Hoo | 胡哥 |

## Points for the expert / owner

1. **Speaker label "หมอฮู้ตอบ"** (entry 136 item 5). Asked "are you an AI?", the answer is truthful: not a person; with the
   AI off "no AI is used yet"; with it on "some answers are written by AI, checked against your chart facts".
2. **Credits are display only.** Quote labels name "free question" / "1 credit" / "not charged"; no price anywhere, no
   real balance (0), no purchase. Credit amounts and the free-per-day rule are owner decisions.
3. **Off-topic texts** (knowledge, belief, market, health, distress) are fixed drafts in hoochat/hoochat-mock.js; the
   market and health notes ("ไม่ใช่คำแนะนำทางการเงิน ...", health note) need expert wording.
4. **The S11 fortune filter** rejects the English sign name "Cancer" (death-prediction word) and the Thai substring
   "หมดตัว" (inside "โหมดตัวอย่าง"). The mock writes "the Crab" and "ช่วงทดลอง" instead; a real AI reply naming the
   sign Cancer in English would be rejected. Owner / expert decision.
5. **Bank texts** (entry 136): none shipped. Banks arrive at ~/Desktop/LENSIQ-review/chat-bank/*.jsonl and are checked
   by `node tools/hoochat-bank-import.mjs <files> --out <file>` (fields, allowed slots {period_start} {period_end}
   {good_day} {caution_day} {zodiac} {lucky_color}, banned words, length limits, approved rows only unless --drafts).
   The banned-word list (`BANNED` in hoochat/hoochat-bank.js) is a draft for expert review.
6. **Crisis first** is unchanged (fortune-crisis.js / fortune-crisis-net.js); the help panel reuses lensiq-helpline.js
   (1323, 1669) and names the ฝากใจ room without a link (the room is off).

## Strings (hoochat/hoochat-i18n.js STR; `{mor}` = fortune mascot, `{date}` etc. are filled at run time)

| key | TH | EN (draft) | ZH (draft) |
|---|---|---|---|
| title | คุยกับ{mor} | Talk with {mor} | 和{mor}聊聊 |
| sub | ถามเรื่องดวงของคุณ {mor}อธิบายจากดวงที่คำนวณในเครื่องนี้ | Ask about your chart; {mor} explains the chart worked out on this device | 问问你的命盘，{mor}根据本机计算的命盘为你解释 |
| lang | ภาษา | Language | 语言 |
| mock | โหมดตัวอย่าง: ยังไม่เปิดระบบ AI คำตอบมาจากข้อความตายตัวสำหรับทดสอบหน้าจอ และไม่มีข้อมูลออกจากเครื่องนี้ | Sample mode: AI is not switched on. Answers are fixed sample text for testing the screen, and nothing leaves this device. | 示例模式：尚未开启 AI。回答是用于测试界面的固定示例文字，数据不会离开本机。 |
| p.h | ข้อมูลดวงของคุณ (กรอกครั้งเดียว) | Your birth details (asked once) | 你的出生资料（只问一次） |
| p.why | {mor}ใช้วันเกิดคำนวณดวงในเครื่องนี้ ไม่ใช้ชื่อ ไม่ใช้รูป | {mor} uses your birth date to work out your chart on this device. No name, no photo. | {mor}只用出生日期在本机计算命盘，不用姓名，不用照片。 |
| p.date | วันเกิด | Birth date | 出生日期 |
| p.time | เวลาเกิด (ถ้ารู้) | Birth time (if known) | 出生时间（如果知道） |
| p.timeNo | ไม่รู้เวลาเกิด | I don't know my birth time | 不知道出生时间 |
| p.mem | จำข้อมูลนี้ไว้ไหม | Keep these details? | 要记住这些资料吗 |
| p.tab | ใช้แค่แท็บนี้ (ปิดแท็บแล้วหายไป) | This tab only (gone when the tab closes) | 只用于此标签页（关闭后消失） |
| p.dev | จำไว้ในเครื่องนี้ (แก้หรือลบได้ตลอด) | Keep on this device (edit or delete any time) | 保存在本机（随时可修改或删除） |
| p.agree | ฉันยินยอมให้ใช้วันเกิดคำนวณดวงในเครื่องนี้ | I agree to my birth date being used to work out my chart on this device | 我同意使用我的出生日期在本机计算命盘 |
| p.save | เริ่มคุย | Start | 开始 |
| p.bad | กรุณากรอกวันเกิดให้ถูกต้องและติ๊กยินยอม | Please enter a valid birth date and tick the agreement | 请输入正确的出生日期并勾选同意 |
| c.ph | พิมพ์คำถามถึง{mor} | Type your question for {mor} | 输入你想问{mor}的问题 |
| c.send | ส่ง | Send | 发送 |
| c.you | คุณ | You | 你 |
| c.bot | {mor}ตอบ | {mor} answers | {mor}回答 |
| q.free | คำถามนี้ฟรี (คำถามแรกของวันนี้) | This question is free (your first question today) | 本题免费（今天的第一个问题） |
| q.credit | คำถามนี้ใช้ 1 เครดิต | This question uses 1 credit | 本题使用 1 个积分 |
| q.off | คำถามทั่วไป ไม่หักเครดิต | General question: no credit used | 一般问题，不扣积分 |
| q.dev | โหมดทดสอบ: ไม่หักเครดิต | Test mode: no credit used | 测试模式：不扣积分 |
| q.none | ใช้คำถามฟรีของวันนี้แล้ว · ระบบเครดิตเร็วๆ นี้ · พรุ่งนี้ถามฟรีได้อีก 1 คำถาม | Today's free question is used · credits coming soon · ask one more free question tomorrow | 今天的免费问题已用完 · 积分功能即将推出 · 明天可再免费问一题 |
| q.refund | ตอบไม่สำเร็จ ไม่หักเครดิตหรือสิทธิ์ถามฟรี | The answer did not come through: no credit or free question was used | 回答未成功，未扣积分或免费次数 |
| a.used | ข้อมูลที่ใช้: เกิด {date} | Details used: born {date} | 使用的资料：出生于 {date} |
| a.edit | แก้ไข | Edit | 修改 |
| a.try | ลองทำ | Try this | 试试看 |
| a.chips | ถามต่อ | Ask next | 继续问 |
| chip.next | เดือนหน้า | Next month | 下个月 |
| chip.work | การงาน | Work | 工作 |
| chip.love | ดูคู่กับคนในใจ | You and someone special | 和心上人 |
| chip.next.q | ดวงเดือนหน้าเป็นอย่างไร | How does next month look for me | 我下个月的运势如何 |
| chip.work.q | การงานช่วงนี้เป็นอย่างไร | How is work looking for me now | 我最近的工作运如何 |
| chip.love.q | ความรักกับคนในใจช่วงนี้เป็นอย่างไร | How is love looking for me now | 我最近的感情运如何 |
| cat.love | ความรัก | Love | 感情 |
| cat.work | การงาน | Work | 工作 |
| cat.money | การเงิน | Money | 财运 |
| cat.health | สุขภาพ | Health | 健康 |
| cat.general | ภาพรวม | Overview | 总体 |
| cat.family | ครอบครัว | Family | 家庭 |
| cat.decision | การตัดสินใจ | Decisions | 抉择 |
| cat.business | ธุรกิจ | Business | 生意 |
| cat.study | การเรียน | Study | 学业 |
| cat.compat | ดูคู่ | Compatibility | 合盘 |
| cat.honest | เกี่ยวกับ{mor} | About {mor} | 关于{mor} |
| cat.knowledge | ความรู้ทั่วไป | General knowledge | 一般知识 |
| cat.belief | ความเชื่อ | Beliefs | 信仰 |
| cat.market | การเงินการลงทุน | Money and investing | 理财与投资 |
| cat.care | ดูแลตัวเอง | Self-care | 照顾自己 |
| cat.heart | ใจ | Feelings | 心情 |
| fin | ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ | Not financial advice. Investing carries risk; consult a professional. | 不构成财务建议。投资有风险，请咨询专业人士。 |
| health.note | {mor}ไม่วินิจฉัยโรค ถ้าอาการไม่ดีขึ้น ควรปรึกษาแพทย์หรือเภสัชกร | {mor} does not diagnose. If it does not get better, please see a doctor or pharmacist. | {mor}不做诊断。如果情况没有好转，请咨询医生或药剂师。 |
| cr.h | ถ้าอยากคุยกับคนจริงๆ ตอนนี้ | If you want to talk with a real person now | 如果现在想和真人聊聊 |
| cr.p | {mor}ขอหยุดเรื่องดวงไว้ก่อน ตอนนี้คุณสำคัญที่สุด เลือกได้ตามสบาย | {mor} puts the chart aside for now: you matter most. These are options, take your time. | {mor}先把命盘放一边，现在你最重要。以下都是选项，慢慢来。 |
| cr.room | ในเว็บนี้มีห้อง "{room}" ที่{roomMascot}รอฟังโดยไม่ตัดสิน | This site also has "{room}", where {roomMascot} listens without judging. | 本网站还有「{room}」，{roomMascot}会不加评判地倾听。 |
| need | ก่อนถามเรื่องดวง กรอกวันเกิดด้านบนก่อนนะ | Before asking about your chart, please enter your birth date above. | 问命盘之前，请先在上面填写出生日期。 |
| net | ตอนนี้ส่งคำถามไม่ได้ ลองโหลดหน้านี้ใหม่อีกครั้ง | The question could not be sent right now. Please reload this page. | 现在无法发送问题，请重新加载本页。 |
| d.h | ข้อมูลของฉัน | My data | 我的资料 |
| d.p | บทสนทนาอยู่ในแท็บนี้เท่านั้น ข้อมูลวันเกิดอยู่ตามที่คุณเลือก | The conversation stays in this tab only. Your birth details are kept the way you chose. | 对话只保存在此标签页。出生资料按你的选择保存。 |
| d.del | ลบข้อมูลทั้งหมดของห้องนี้ | Delete all data of this room | 删除本房间的全部资料 |
| d.done | ลบแล้ว ไม่มีข้อมูลของห้องนี้เหลือในเครื่องนี้ | Deleted. Nothing of this room is left on this device. | 已删除，本机不再保留本房间的任何资料。 |
| coming | เร็วๆ นี้ | Coming soon | 即将推出 |
| t.typing (S28, entry 146) | {mor}กำลังดูดวง… | {mor} is reading your chart… | {mor}正在看你的运势… |
| t.all (S28; tooltip of a reply being typed) | แตะเพื่อดูทั้งหมด | Tap to see it all | 点一下查看全部 |
| m.clarify (S28; the one clarifying question, chips under it) | ขอถามก่อนนิดนึง คุณอยากรู้เรื่องไหนมากกว่ากัน | Quick question first: which of these do you mean? | 先确认一下：你想问的是哪一个？ |
