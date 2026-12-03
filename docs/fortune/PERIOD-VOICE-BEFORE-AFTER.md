# ดวงช่วงนี้: ประโยคก่อน/หลัง (OWNER-INBOX ข้อ 27 ข้อย่อย 1-3, 2026-12-03, branch fortune-period-fix)

ก่อน = 5784bb93 · หลัง = branch นี้ · ทุกประโยคใหม่สถานะ draft รอผู้เชี่ยวชาญ (docs/fortune/PERIOD-RULES-EXPERT.md) · สวิตช์ยังปิดสำหรับลูกค้า

## วลีของโครงกลาง (fortune-period.js PHRASES)

| คีย์ | ภาษา | ก่อน | หลัง |
|---|---|---|---|
| `constant` | th | คำทำนายพื้นดวงด้านบนคำนวณจากข้อมูลเกิด จึงเหมือนเดิมทุกครั้ง ส่วนนี้คำนวณใหม่เมื่อเข้าช่วงใหม่ | (ถอดออก) |
| `constant` | en | The base reading above comes from your birth data and stays the same. This part is worked out again when a new period begins. | (ถอดออก) |
| `constant` | zh | 上面的基本解读来自出生资料，每次都一样；这一部分在进入新的时段时重新推算。 | (ถอดออก) |
| `solarMonth` | th | ช่วงเวลานับตามเดือนสุริยคติจีน ซึ่งเริ่มที่สารทจีน (節) ตามตำรา | เดือนเริ่มที่สารทจีน (節) |
| `solarMonth` | en | Periods follow the Chinese solar months, which begin at the solar terms (jie). | Months begin at the solar terms (jie). |
| `solarMonth` | zh | 时段按节气（节）划分的月份计算。 | 月份以节气为界。 |
| `methodHoroscope` | th | คำนวณจากเสาเดือน (ปาจื้อ 流月) ของช่วงนี้เทียบธาตุประจำตัว และกิ่งเดือนเทียบปีนักษัตรของคุณ | วิธีดู: ธาตุของเดือนตามปฏิทินจีน (流月) เทียบธาตุประจำตัวและปีนักษัตรของคุณ |
| `methodHoroscope` | en | Worked out from this period's month pillar (BaZi liu yue) against your Day Master, and its branch against your animal sign. | Method: the Chinese month's element (liu yue) against your own element and animal sign. |
| `methodHoroscope` | zh | 依据本时段的月柱（流月）对照你的日主，以及月支对照你的生肖推算。 | 方法：流月五行对照你的本命五行和生肖。 |
| `methodFengshui` | th | คำนวณจากดาวเหินประจำปี (เริ่มที่ลี่ชุน) และดาวเหินประจำเดือนของช่วงนี้ เทียบกับห้องในผังบ้านของคุณ | วิธีดู: ดาวเหินประจำปีและประจำเดือน เทียบกับห้องในผังบ้านของคุณ |
| `methodFengshui` | en | Worked out from the annual flying star (the year begins at Li Chun) and this period's monthly flying star, set against the rooms on your floor plan. | Method: the annual and monthly flying stars, set against the rooms on your floor plan. |
| `methodFengshui` | zh | 依据年飞星（以立春为岁首）和本时段的月飞星，对照你户型图中的房间推算。 | 方法：年、月飞星对照你户型图中的房间。 |
| `factMonthPillar` | th | เสาเดือนของช่วงนี้: {gz} (ธาตุ{el}) | เสาเดือน {gz} (ธาตุ{el}) |
| `factMonthPillar` | en | This period's month pillar: {gz} ({el}) | month pillar {gz} ({el}) |
| `factMonthPillar` | zh | 本时段月柱：{gz}（{el}） | 月柱{gz}（{el}） |
| `constantNoBase` | th | หน้านี้ไม่ใช้ข้อมูลเกิด จึงไม่มีพื้นดวง คำแนะนำนี้เปลี่ยนตามวัน | (ถอดออก) |
| `constantNoBase` | en | This page does not use birth data, so there is no base reading; this advice changes with the day. | (ถอดออก) |
| `constantNoBase` | zh | 本页不使用出生资料，所以没有基本解读；这里的建议随日期变化。 | (ถอดออก) |
| `methodZodiac` | th | คำนวณจากกิ่งของเดือนสุริยคติจีน (流月) ของช่วงนี้เทียบปีนักษัตรของคุณ | วิธีดู: นักษัตรของเดือนตามปฏิทินจีน (流月) เทียบปีนักษัตรของคุณ |
| `methodZodiac` | en | Worked out from the branch of this Chinese solar month (liu yue) against your animal sign. | Method: the animal of the Chinese month (liu yue) against your animal sign. |
| `methodZodiac` | zh | 依据本时段节气月的月支（流月）对照你的生肖推算。 | 方法：流月月支对照你的生肖。 |
| `methodAstro` | th | คำนวณจากราศีที่ดวงอาทิตย์จรอยู่ในช่วงนี้ นับเป็นเรือนจากราศีอาทิตย์กำเนิดของคุณ (ยังไม่รวมดาวเคราะห์อื่น) | วิธีดู: ราศีที่ดวงอาทิตย์ผ่าน นับเป็นเรือนจากราศีเกิดของคุณ (ยังไม่รวมดาวอื่น) |
| `methodAstro` | en | Worked out from the sign the Sun is passing through in this period, counted as a house from your birth Sun sign (other planets not included yet). | Method: the Sun's sign, counted as a house from your Sun sign (other planets not yet included). |
| `methodAstro` | zh | 依据本时段太阳所在的星座，从你的出生太阳星座起算宫位（暂不含其他行星）。 | 方法：太阳所在星座，从你的太阳星座起算宫位（暂不含其他行星）。 |
| `methodLucky` | th | สีของวันคำนวณจากดาวประจำวันนี้ตามทักษา (ทักษาจร) | วิธีดู: สีตามดาวประจำวันในทักษา (ทักษาจร) |
| `methodLucky` | en | The day's colours come from today's ruling planet in the Thai taksa order. | Method: colours from the day's planet in the Thai taksa order. |
| `methodLucky` | zh | 当天的颜色依据泰式塔克萨（Taksa）当日星曜推算。 | 方法：按泰式塔克萨当日星曜选色。 |
| `factMonthBranch` | th | กิ่งเดือนของช่วงนี้: {br} · เทียบปีนักษัตรของคุณ: {rel} | เดือน{br} · เทียบนักษัตรของคุณ: {rel} |
| `factMonthBranch` | en | This period's month branch: {br} · against your animal sign: {rel} | {br} month · against your animal sign: {rel} |
| `factMonthBranch` | zh | 本时段月支：{br} · 对照你的生肖：{rel} | {br}月 · 对照你的生肖：{rel} |
| `factSunSign` | th | ดวงอาทิตย์จรอยู่ราศี{sign} · เรือนที่ {house} นับจากราศีอาทิตย์ของคุณ | ดวงอาทิตย์อยู่ราศี{sign} · เรือนที่ {house} นับจากราศีของคุณ |
| `factSunSign` | en | The Sun is in {sign} this period · house {house} from your Sun sign | Sun in {sign} · house {house} from your Sun sign |
| `factSunSign` | zh | 本时段太阳在{sign} · 从你的太阳星座起算第{house}宫 | 太阳在{sign} · 从你的太阳星座起算第{house}宫 |
| `viewChinese` | th | (ไม่มี) | มุมมองธาตุแบบจีน |
| `viewChinese` | en | (ไม่มี) | Chinese element view |
| `viewChinese` | zh | (ไม่มี) | 中式五行视角 |
| `noteMonth` | th | (ไม่มี) | ตามปฏิทินจีน ช่วงนี้คือเดือน{br} |
| `noteMonth` | en | (ไม่มี) | In the Chinese calendar, this is the month of the {br}. |
| `noteMonth` | zh | (ไม่มี) | 按节气，这段时间是{br}月。 |

## zodiac (zodiac.js PERIOD_KB, ภาพรวม o; ส่วน 'สิ่งที่ทำได้' ไม่เปลี่ยน)

| คีย์ | ภาษา | ก่อน | หลัง |
|---|---|---|---|
| `zodiac.rel.clash` | th | ตามความเชื่อ กิ่งเดือนของช่วงนี้ชงกับนักษัตรของคุณ แผนอาจต้องปรับบ่อยกว่าปกติ จึงควรระวังการตัดสินใจเรื่องใหญ่แบบเร่งรีบ | ช่วงนี้แผนอาจต้องปรับบ่อยกว่าปกติ จึงควรระวังการตัดสินใจเรื่องใหญ่แบบเร่งรีบ ตามความเชื่อ เดือนนี้ชงกับนักษัตรของคุณ |
| `zodiac.rel.clash` | en | In folk belief this month's branch clashes with your animal sign, so plans may need adjusting more often than usual; be careful with big decisions made in a hurry. | Plans may need adjusting more often than usual this period, so be careful with big decisions made in a hurry. In folk belief, this month clashes with your animal sign. |
| `zodiac.rel.clash` | zh | 按民间说法，本月月支与你的生肖相冲，计划可能比平时更常需要调整，重大决定不宜仓促。 | 这段时间计划可能比平时更常需要调整，重大决定不宜仓促。按民间说法，本月与你的生肖相冲。 |
| `zodiac.rel.harmony` | th | ตามความเชื่อ กิ่งเดือนของช่วงนี้ประสาน (หกประสาน) กับนักษัตรของคุณ ความร่วมมือและการตกลงกันมักลงตัวง่าย | ช่วงนี้ความร่วมมือและการตกลงกันมักลงตัวง่าย ตามความเชื่อ เดือนนี้เป็นคู่หกประสานกับนักษัตรของคุณ |
| `zodiac.rel.harmony` | en | This month's branch forms a six-harmony with your animal sign; tradition reads it as a time when teamwork and agreements come together easily. | Teamwork and agreements tend to come together easily for you this period. In folk belief, this month forms a six-harmony with your animal sign. |
| `zodiac.rel.harmony` | zh | 本月月支与你的生肖六合，传统上认为这段时间合作和商量比较容易谈拢。 | 这段时间你和别人合作、商量比较容易谈拢。按民间说法，本月与你的生肖六合。 |
| `zodiac.rel.trine` | th | ตามความเชื่อ กิ่งเดือนของช่วงนี้อยู่ในกลุ่มสามประสานเดียวกับนักษัตรของคุณ มีแรงหนุนจากคนรอบตัว | ช่วงนี้คุณมีแรงหนุนจากคนรอบตัว ตามความเชื่อ เดือนนี้อยู่ในกลุ่มสามประสานเดียวกับนักษัตรของคุณ |
| `zodiac.rel.trine` | en | This month's branch belongs to the same trine as your animal sign; tradition reads it as support from the people around you. | The people around you are more ready to back you this period. In folk belief, this month belongs to the same trine as your animal sign. |
| `zodiac.rel.trine` | zh | 本月月支与你的生肖同属三合，传统上认为身边的人更容易给你支持。 | 这段时间身边的人更容易给你支持。按民间说法，本月与你的生肖同属三合。 |
| `zodiac.rel.same` | th | ตามความเชื่อ กิ่งเดือนของช่วงนี้ตรงกับนักษัตรของคุณ แรงของตัวเองเด่นชัด แต่ก็อาจยึดความคิดตัวเองมากไปได้ง่าย | ช่วงนี้แรงของตัวคุณเองเด่นชัด แต่ก็อาจยึดความคิดตัวเองมากไปได้ง่าย ตามความเชื่อ เดือนนี้ตรงกับนักษัตรของคุณ |
| `zodiac.rel.same` | en | This month's branch is the same as your animal sign; tradition reads your own drive as strong, though it is also easy to hold on to your own view too firmly. | Your own drive is strong this period, though it is also easy to hold on to your own view too firmly. In folk belief, this month shares your animal sign. |
| `zodiac.rel.same` | zh | 本月月支与你的生肖相同，传统上认为自身劲头很足，但也容易过于坚持己见。 | 这段时间你自身劲头很足，但也容易过于坚持己见。按民间说法，本月与你的生肖相同。 |
| `zodiac.rel.harm` | th | ตามความเชื่อ กิ่งเดือนของช่วงนี้กับนักษัตรของคุณเป็นคู่害 ระวังความเข้าใจผิดเล็ก ๆ และคำพูดที่อาจถูกตีความผิด | ช่วงนี้ควรระวังความเข้าใจผิดเล็ก ๆ และคำพูดที่อาจถูกตีความผิด ตามความเชื่อ เดือนนี้กับนักษัตรของคุณเป็นคู่ที่มักขัดกันเล็กน้อย |
| `zodiac.rel.harm` | en | In folk belief this month's branch and your animal sign form a harm pair, so watch for small misunderstandings and words taken the wrong way. | Watch for small misunderstandings and words taken the wrong way this period. In folk belief, this month and your animal sign form a harm pair. |
| `zodiac.rel.harm` | zh | 按民间说法，本月月支与你的生肖相害，要留意小误会和容易被误解的话。 | 这段时间要留意小误会和容易被误解的话。按民间说法，本月与你的生肖相害。 |
| `zodiac.rel.punish` | th | ตามความเชื่อ กิ่งเดือนของช่วงนี้กับนักษัตรของคุณเป็นคู่刑 ระวังเรื่องกฎระเบียบ เอกสาร และความเครียดที่สะสม | ช่วงนี้ควรระวังเรื่องกฎระเบียบ เอกสาร และความเครียดที่สะสม ตามความเชื่อ เดือนนี้กับนักษัตรของคุณเป็นคู่ที่มักกดดันกัน |
| `zodiac.rel.punish` | en | In folk belief this month's branch and your animal sign form a punishment pair, so take care with rules, paperwork and stress that builds up. | Take care with rules, paperwork and stress that builds up this period. In folk belief, this month and your animal sign form a punishment pair. |
| `zodiac.rel.punish` | zh | 按民间说法，本月月支与你的生肖相刑，要留意规章、文件和累积的压力。 | 这段时间要留意规章、文件和累积的压力。按民间说法，本月与你的生肖相刑。 |
| `zodiac.rel.break` | th | ตามความเชื่อ กิ่งเดือนของช่วงนี้กับนักษัตรของคุณเป็นคู่破 แผนบางอย่างอาจต้องปรับใหม่ ระวังการใช้จ่ายที่ไม่ได้วางแผน | ช่วงนี้แผนบางอย่างอาจต้องปรับใหม่ และควรระวังการใช้จ่ายที่ไม่ได้วางแผน ตามความเชื่อ เดือนนี้กับนักษัตรของคุณเป็นคู่ที่แผนมักสะดุด |
| `zodiac.rel.break` | en | In folk belief this month's branch and your animal sign form a break pair, so some plans may need reworking; be careful with unplanned spending. | Some plans may need reworking this period, so be careful with unplanned spending. In folk belief, this month and your animal sign form a break pair. |
| `zodiac.rel.break` | zh | 按民间说法，本月月支与你的生肖相破，有些计划可能要重新调整，注意计划外的花销。 | 这段时间有些计划可能要重新调整，注意计划外的花销。按民间说法，本月与你的生肖相破。 |
| `zodiac.rel.neutral` | th | ตามความเชื่อ กิ่งเดือนของช่วงนี้ไม่ชงและไม่ประสานกับนักษัตรของคุณ ผลลัพธ์จึงขึ้นอยู่กับความตั้งใจของคุณเอง | ช่วงนี้ผลลัพธ์ขึ้นอยู่กับความตั้งใจของคุณเองเป็นหลัก ตามความเชื่อ เดือนนี้ไม่ชงและไม่ประสานกับนักษัตรของคุณ |
| `zodiac.rel.neutral` | en | This month's branch neither clashes nor harmonizes with your animal sign; tradition leaves the outcome to your own effort. | This period, the outcome rests mainly on your own effort. In folk belief, this month neither clashes nor harmonizes with your animal sign. |
| `zodiac.rel.neutral` | zh | 本月月支与你的生肖不冲也不合，传统上认为结果取决于你自己的努力。 | 这段时间结果主要取决于你自己的努力。按民间说法，本月与你的生肖不冲也不合。 |

## astro (astro.js PERIOD_KB, ภาพรวม o; ส่วน 'สิ่งที่ทำได้' ไม่เปลี่ยน)

| คีย์ | ภาษา | ก่อน | หลัง |
|---|---|---|---|
| `astro.house.0` | th | ดวงอาทิตย์จรผ่านเรือนแรกนับจากราศีของคุณ ตำราตะวันตกมองว่าเป็นช่วงที่ตัวคุณเองเป็นจุดสนใจ เหมาะกับการเริ่มต้นใหม่ | ช่วงนี้ตัวคุณเองเป็นจุดสนใจ เป็นจังหวะเหมาะกับการเริ่มต้นใหม่ ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านราศีของคุณเอง |
| `astro.house.0` | en | The Sun passes through the first house from your sign; Western tradition reads it as a time when you yourself are in focus, suited to fresh starts. | You yourself are in focus this period, a time suited to fresh starts. In Western astrology, the Sun is passing through your own sign. |
| `astro.house.0` | zh | 太阳行经你星座起算的第一宫，西方传统认为这段时间焦点在你自己身上，适合重新开始。 | 这段时间焦点在你自己身上，适合重新开始。按西方占星的说法，太阳正经过你自己的星座。 |
| `astro.house.1` | th | ดวงอาทิตย์จรผ่านเรือนที่ 2 ตำรามองว่าเรื่องเงิน รายรับ และสิ่งที่คุณให้คุณค่าเด่นขึ้น | ช่วงนี้เรื่องเงิน รายรับ และสิ่งที่คุณให้คุณค่าจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 2 นับจากราศีของคุณ |
| `astro.house.1` | en | The Sun passes through your second house; tradition puts money, income and what you value in the spotlight. | Money, income and what you value come to the fore for you this period. In Western astrology, the Sun is passing through your second house. |
| `astro.house.1` | zh | 太阳行经你的第二宫，传统上认为金钱、收入和你重视的东西更受关注。 | 这段时间你的金钱、收入和你重视的东西更受关注。按西方占星的说法，太阳正经过你的第二宫。 |
| `astro.house.2` | th | ดวงอาทิตย์จรผ่านเรือนที่ 3 ตำรามองว่าการพูดคุย การเรียนรู้ และการเดินทางใกล้ ๆ เด่นขึ้น | ช่วงนี้การพูดคุย การเรียนรู้ และการเดินทางใกล้ ๆ ของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 3 นับจากราศีของคุณ |
| `astro.house.2` | en | The Sun passes through your third house; tradition highlights conversations, learning and short trips. | Conversations, learning and short trips come to the fore for you this period. In Western astrology, the Sun is passing through your third house. |
| `astro.house.2` | zh | 太阳行经你的第三宫，传统上认为沟通、学习和短途出行更受关注。 | 这段时间你的沟通、学习和短途出行更受关注。按西方占星的说法，太阳正经过你的第三宫。 |
| `astro.house.3` | th | ดวงอาทิตย์จรผ่านเรือนที่ 4 ตำรามองว่าบ้าน ครอบครัว และพื้นที่ส่วนตัวเด่นขึ้น | ช่วงนี้บ้าน ครอบครัว และพื้นที่ส่วนตัวของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 4 นับจากราศีของคุณ |
| `astro.house.3` | en | The Sun passes through your fourth house; tradition highlights home, family and your private space. | Home, family and your private space come to the fore this period. In Western astrology, the Sun is passing through your fourth house. |
| `astro.house.3` | zh | 太阳行经你的第四宫，传统上认为家庭、家人和个人空间更受关注。 | 这段时间你的家庭、家人和个人空间更受关注。按西方占星的说法，太阳正经过你的第四宫。 |
| `astro.house.4` | th | ดวงอาทิตย์จรผ่านเรือนที่ 5 ตำรามองว่าความคิดสร้างสรรค์ ความสนุก และความรักเด่นขึ้น | ช่วงนี้ความคิดสร้างสรรค์ ความสนุก และความรักของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 5 นับจากราศีของคุณ |
| `astro.house.4` | en | The Sun passes through your fifth house; tradition highlights creativity, enjoyment and romance. | Creativity, enjoyment and romance come to the fore for you this period. In Western astrology, the Sun is passing through your fifth house. |
| `astro.house.4` | zh | 太阳行经你的第五宫，传统上认为创意、乐趣和感情更受关注。 | 这段时间你的创意、乐趣和感情更受关注。按西方占星的说法，太阳正经过你的第五宫。 |
| `astro.house.5` | th | ดวงอาทิตย์จรผ่านเรือนที่ 6 ตำรามองว่างานประจำ ระเบียบชีวิต และการดูแลตัวเองเด่นขึ้น | ช่วงนี้งานประจำ ระเบียบชีวิต และการดูแลตัวเองของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 6 นับจากราศีของคุณ |
| `astro.house.5` | en | The Sun passes through your sixth house; tradition highlights daily work, routines and looking after yourself. | Daily work, routines and looking after yourself come to the fore this period. In Western astrology, the Sun is passing through your sixth house. |
| `astro.house.5` | zh | 太阳行经你的第六宫，传统上认为日常工作、作息和照顾自己更受关注。 | 这段时间你的日常工作、作息和照顾自己更受关注。按西方占星的说法，太阳正经过你的第六宫。 |
| `astro.house.6` | th | ดวงอาทิตย์จรผ่านเรือนที่ 7 ตำรามองว่าคู่ครอง หุ้นส่วน และการตกลงร่วมกันเด่นขึ้น | ช่วงนี้คู่ครอง หุ้นส่วน และการตกลงร่วมกันจะเด่นขึ้นในชีวิตคุณ ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 7 นับจากราศีของคุณ |
| `astro.house.6` | en | The Sun passes through your seventh house; tradition highlights partners, partnerships and shared agreements. | Partners, partnerships and shared agreements come to the fore for you this period. In Western astrology, the Sun is passing through your seventh house. |
| `astro.house.6` | zh | 太阳行经你的第七宫，传统上认为伴侣、合作和共同约定更受关注。 | 这段时间你的伴侣、合作和共同约定更受关注。按西方占星的说法，太阳正经过你的第七宫。 |
| `astro.house.7` | th | ดวงอาทิตย์จรผ่านเรือนที่ 8 ตำรามองว่าเรื่องการเงินร่วม ความไว้ใจ และการทบทวนอย่างลึกซึ้งเด่นขึ้น | ช่วงนี้เรื่องเงินที่ใช้ร่วมกับคนอื่น ความไว้ใจ และการทบทวนอย่างลึกซึ้งจะเด่นขึ้นสำหรับคุณ ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 8 นับจากราศีของคุณ |
| `astro.house.7` | en | The Sun passes through your eighth house; tradition highlights shared money, trust and taking a deeper look at things. | Money you share with others, trust and taking a deeper look at things come to the fore for you this period. In Western astrology, the Sun is passing through your eighth house. |
| `astro.house.7` | zh | 太阳行经你的第八宫，传统上认为共同财务、信任和深入反思更受关注。 | 这段时间你和别人共用的钱、信任和深入反思更受关注。按西方占星的说法，太阳正经过你的第八宫。 |
| `astro.house.8` | th | ดวงอาทิตย์จรผ่านเรือนที่ 9 ตำรามองว่าการเรียนรู้ การเดินทางไกล และมุมมองใหม่เด่นขึ้น | ช่วงนี้การเรียนรู้ การเดินทางไกล และมุมมองใหม่ของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 9 นับจากราศีของคุณ |
| `astro.house.8` | en | The Sun passes through your ninth house; tradition highlights study, long journeys and new outlooks. | Study, long journeys and new outlooks come to the fore for you this period. In Western astrology, the Sun is passing through your ninth house. |
| `astro.house.8` | zh | 太阳行经你的第九宫，传统上认为学习、远行和新视野更受关注。 | 这段时间你的学习、远行和新视野更受关注。按西方占星的说法，太阳正经过你的第九宫。 |
| `astro.house.9` | th | ดวงอาทิตย์จรผ่านเรือนที่ 10 ตำรามองว่าการงาน หน้าที่ต่อสังคม และชื่อเสียงเด่นขึ้น | ช่วงนี้การงาน หน้าที่ต่อสังคม และชื่อเสียงของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 10 นับจากราศีของคุณ |
| `astro.house.9` | en | The Sun passes through your tenth house; tradition highlights career, your public role and reputation. | Career, your public role and your reputation come to the fore this period. In Western astrology, the Sun is passing through your tenth house. |
| `astro.house.9` | zh | 太阳行经你的第十宫，传统上认为事业、社会角色和名声更受关注。 | 这段时间你的事业、社会角色和名声更受关注。按西方占星的说法，太阳正经过你的第十宫。 |
| `astro.house.10` | th | ดวงอาทิตย์จรผ่านเรือนที่ 11 ตำรามองว่าเพื่อน กลุ่ม และความหวังระยะยาวเด่นขึ้น | ช่วงนี้เพื่อน กลุ่ม และความหวังระยะยาวของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 11 นับจากราศีของคุณ |
| `astro.house.10` | en | The Sun passes through your eleventh house; tradition highlights friends, groups and long-term hopes. | Friends, groups and your long-term hopes come to the fore this period. In Western astrology, the Sun is passing through your eleventh house. |
| `astro.house.10` | zh | 太阳行经你的第十一宫，传统上认为朋友、团体和长远的心愿更受关注。 | 这段时间你的朋友、团体和长远的心愿更受关注。按西方占星的说法，太阳正经过你的第十一宫。 |
| `astro.house.11` | th | ดวงอาทิตย์จรผ่านเรือนที่ 12 ตำรามองว่าเป็นช่วงพักและทบทวนอยู่เบื้องหลัง ก่อนเริ่มรอบใหม่ | ช่วงนี้เป็นจังหวะพักและทบทวนเงียบ ๆ ของคุณก่อนเริ่มรอบใหม่ ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 12 นับจากราศีของคุณ |
| `astro.house.11` | en | The Sun passes through your twelfth house; tradition reads it as a quieter time for rest and reflection before a new round begins. | This period is a quieter time for you to rest and reflect before a new round begins. In Western astrology, the Sun is passing through your twelfth house. |
| `astro.house.11` | zh | 太阳行经你的第十二宫，传统上认为这是新一轮开始前休息和反思的安静时段。 | 这段时间是你在新一轮开始前休息和反思的安静时段。按西方占星的说法，太阳正经过你的第十二宫。 |

## horoscope (horoscope.js PERIOD_KB, ใหม่ทั้งหมด แทนตัวเรียบเรียง)

ก่อน (ตัวอย่างจริง, คนสมมุติ 12 พ.ค. 2533, ช่วง 7 พ.ย. – 7 ธ.ค. 2569): TH "เสาเดือนของช่วงนี้: 己亥 (ธาตุดิน)" + "ในส่วนของดวงช่วงนี้ พบเดือน 己亥 (เสาเดือนของช่วงนี้เทียบธาตุประจำตัว) ตามตำราเชื่อว่าความคิดสร้างสรรค์ไหลลื่น เหมาะนำเสนอ เขียน หรือสร้างผลงาน ลองเลือกสักหนึ่งข้อจากที่กล่าวมาไปใช้ในสัปดาห์นี้" · EN "What stands out most this time is the element you feed (wo sheng). Here is what that means: …" · ZH "这次的重点在五行我生。先说它的意思：…"

| คีย์ | ภาษา | หลัง: ภาพรวม (o) | หลัง: สิ่งที่ทำได้ (a) | หลัง: ประโยคบอกเดือน (n) |
|---|---|---|---|---|
| `horoscope.rel.same` | th | ช่วงนี้คุณมีพลังเสริมจากคนที่คิดคล้ายกัน เหมาะทำงานร่วมกับเพื่อน แบ่งปันไอเดีย และสร้างเครือข่าย | แบ่งปันไอเดียกับคนรอบตัวแทนการเก็บไว้คนเดียว | ตามธาตุแบบจีน ช่วงนี้คือเดือน{br} ธาตุ{el} ซึ่งเป็นธาตุเดียวกับธาตุประจำตัวของคุณ |
| `horoscope.rel.same` | en | You get a boost from like-minded people this period: a good time to work with friends, share ideas and build your network. | Share your ideas with the people around you instead of keeping them to yourself. | In the Chinese element view, this is the month of the {br} (element: {el}), the same element as your own. |
| `horoscope.rel.same` | zh | 这段时间志同道合的人能给你助力，适合和朋友合作、分享想法、扩展人脉。 | 把想法和身边的人分享，不要只放在心里。 | 按中式五行看，这段时间是{br}月，五行属{el}，与你的本命五行相同。 |
| `horoscope.rel.resource` | th | ช่วงนี้คุณมีแรงหนุนจากผู้ใหญ่และข้อมูลดี ๆ เหมาะเรียนรู้ ขอคำแนะนำ และเติมพลังให้ตัวเอง | ก่อนตัดสินใจเรื่องเงินหรือเรื่องใหญ่ ลองถามผู้รู้ และพักผ่อนให้พอ | ตามธาตุแบบจีน ช่วงนี้คือเดือน{br} ธาตุ{el} ซึ่งหนุนธาตุประจำตัวของคุณ |
| `horoscope.rel.resource` | en | Support from mentors and good information comes your way this period: a good time to learn, ask for advice and recharge. | Before a money decision or any big step, ask someone who knows, and get enough rest. | In the Chinese element view, this is the month of the {br} (element: {el}), which feeds your own element. |
| `horoscope.rel.resource` | zh | 这段时间有长辈和好信息帮你一把，适合学习、请教、给自己充电。 | 做钱的决定或大事之前，先问问懂行的人，也要休息够。 | 按中式五行看，这段时间是{br}月，五行属{el}，正好生扶你的本命五行。 |
| `horoscope.rel.output` | th | ช่วงนี้ความคิดสร้างสรรค์ของคุณไหลลื่น เหมาะนำเสนอ เขียน หรือสร้างผลงาน และฝีมือของคุณอาจเปลี่ยนเป็นรายได้ได้ดี | ปล่อยไอเดียออกมาให้คนเห็น ไม่ต้องรอให้สมบูรณ์แบบ | ตามธาตุแบบจีน ช่วงนี้คือเดือน{br} ธาตุ{el} ซึ่งธาตุประจำตัวของคุณเป็นผู้ให้กำเนิด |
| `horoscope.rel.output` | en | Your creativity flows this period: a good time to present, write or make something, and your skills may turn into income. | Show your ideas to others instead of waiting for them to be perfect. | In the Chinese element view, this is the month of the {br} (element: {el}), which your own element feeds. |
| `horoscope.rel.output` | zh | 这段时间你的创意源源不断，适合做简报、写作或创作作品，手艺也可能转化为收入。 | 把点子拿出来给大家看，不必等到完美。 | 按中式五行看，这段时间是{br}月，五行属{el}，由你的本命五行所生。 |
| `horoscope.rel.wealth` | th | ช่วงนี้คุณมองเห็นโอกาสชัด เหมาะจัดการงานที่ต้องตัดสินใจ และเรื่องเงินที่วางแผนไว้อย่างรอบคอบ | ทำรายการสิ่งที่ต้องจัดการแล้วลงมือทีละข้อ | ตามธาตุแบบจีน ช่วงนี้คือเดือน{br} ธาตุ{el} ซึ่งธาตุประจำตัวของคุณคุมได้ |
| `horoscope.rel.wealth` | en | You see openings clearly this period: a good time for work that needs decisions and for money matters you have planned with care. | List what needs doing and take it one item at a time. | In the Chinese element view, this is the month of the {br} (element: {el}), which your own element keeps in check. |
| `horoscope.rel.wealth` | zh | 这段时间你看机会看得清楚，适合处理需要拍板的工作，以及事先规划好的钱财事务。 | 把要处理的事列成清单，一项一项来。 | 按中式五行看，这段时间是{br}月，五行属{el}，是你的本命五行所克。 |
| `horoscope.rel.power` | th | ช่วงนี้เป็นจังหวะฝึกวินัยของคุณ ทำงานตามแผนและใจเย็น แล้วคนรอบตัวจะเห็นความรับผิดชอบของคุณ | ใช้จ่ายตามงบที่ตั้งไว้ และรับฟังคนอื่นให้มากขึ้น | ตามธาตุแบบจีน ช่วงนี้คือเดือน{br} ธาตุ{el} ซึ่งคุมธาตุประจำตัวของคุณ |
| `horoscope.rel.power` | en | This period is a time for discipline for you: work to plan and stay calm, and the people around you will see how reliable you are. | Spend within the budget you set, and listen to others a little more. | In the Chinese element view, this is the month of the {br} (element: {el}), which keeps your own element in check. |
| `horoscope.rel.power` | zh | 这段时间适合你练习自律，按计划做事、沉住气，身边的人会看到你的可靠。 | 按设定的预算花钱，多听听别人的意见。 | 按中式五行看，这段时间是{br}月，五行属{el}，会克制你的本命五行。 |
| `horoscope.branch.clash` | th | ตามความเชื่อ เดือนนี้ชงกับปีนักษัตรของคุณ จึงควรใจเย็น ค่อย ๆ ตัดสินใจ และเผื่อเวลาให้ทุกเรื่อง | — | — |
| `horoscope.branch.clash` | en | In folk belief this month clashes with your animal sign, so stay calm, decide step by step and leave extra time for everything. | — | — |
| `horoscope.branch.clash` | zh | 按民间说法，本月与你的生肖相冲，宜沉住气、慢慢做决定，凡事多留些时间。 | — | — |
| `horoscope.branch.harmony` | th | เดือนนี้ยังประสานกับปีนักษัตรของคุณ เป็นจังหวะดีสำหรับความร่วมมือและการเริ่มต้นสิ่งใหม่ | — | — |
| `horoscope.branch.harmony` | en | This month also harmonizes with your animal sign, a good moment for teamwork and new beginnings. | — | — |
| `horoscope.branch.harmony` | zh | 本月也与你的生肖相合，是合作和开始新事情的好时机。 | — | — |
| `horoscope.branch.trine` | th | เดือนนี้ยังอยู่ในกลุ่มสามประสานกับปีนักษัตรของคุณ เป้าหมายของคุณกับคนรอบตัวจึงไปทางเดียวกันได้ง่าย | — | — |
| `horoscope.branch.trine` | en | This month also sits in the same trine as your animal sign, so your goals and those of the people around you line up more easily. | — | — |
| `horoscope.branch.trine` | zh | 本月也与你的生肖同属三合，你和身边人的目标更容易一致。 | — | — |
