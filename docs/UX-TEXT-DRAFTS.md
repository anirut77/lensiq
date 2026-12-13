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
