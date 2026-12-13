# UX text drafts — slot S3 (result-page frame, "พลังของวันนี้")

Owner entry 113, spec section 3. **Every string below is a DRAFT for the expert to review** (TH / EN / ZH). Source of truth: `lensiq-ux-result.js` (keys as written there). EN / ZH contain no Thai (tests/unit/ux-s3-result.test.js R1/R3).

Rules the drafts follow: polite, encouraging, no threats; "พลังของวันนี้" sentences are short positive lines (<= 60 characters), no prediction, no money / lottery / market words, each passes the reading safety check (FortuneAI.safety). One sentence per science per local day (same index in all three languages; `energy(sci, lang, date)`).

## UI words (`L.<key>`)

| key | TH | EN | ZH |
|---|---|---|---|
| frame | สรุปผลการดู | Reading summary | 解读摘要 |
| result | ผลการดู | Your reading | 你的解读 |
| summary | สรุป | Summary | 摘要 |
| details | รายละเอียด | Details | 详细内容 |
| open | อ่านรายละเอียดทั้งหมด | Read all details | 阅读全部详情 |
| fold | พับรายละเอียด | Fold details | 收起详情 |
| advice | คำแนะนำ | Advice | 建议 |
| energy | พลังของวันนี้ | Today's energy | 今日能量 |
| share | บันทึก / แชร์ | Save / share | 保存 / 分享 |
| again | ดูใหม่ | Read again | 再看一次 |
| other | ดูศาสตร์อื่น | Another reading | 看其他占卜 |
| deeper | อยากรู้ลึกกว่านี้ | Want to go deeper? | 想了解更深入？ |
| tryNext | ลองดู | Try | 试试 |
| printShort | พิมพ์ฉบับย่อ | Print short version | 打印简版 |
| soon | เร็วๆ นี้ | Coming soon | 即将推出 |

## Science names (`SCI.<science>.name`) and "go deeper" target

| science | TH | EN | ZH | go deeper |
|---|---|---|---|---|
| tarot | ไพ่ทาโรต์ | Tarot | 塔罗牌 | iching (iching.html) |
| siamsi | เซียมซี | Siam Si | 求签 | tarot (tarot.html) |
| zodiac | 12 นักษัตร | Chinese Zodiac | 十二生肖 | horoscope (horoscope.html) |
| horoscope | ดวงวันเดือนปีเกิด | Birth-date Horoscope | 生辰运势 | bazi (bazi.html) |
| numbers | เลขมงคล | Lucky Numbers | 吉祥数字 | horoscope (horoscope.html) |
| iching | อี้จิง | I Ching | 易经 | tarot (tarot.html) |
| dream | ทำนายฝัน | Dream Interpretation | 解梦 | tarot (tarot.html) |
| luckycolor | สีเสื้อมงคล | Lucky Colours | 幸运色 | zodiac (zodiac.html) |
| bazi (link only) | แปดอักษร (八字) | Four Pillars (BaZi) | 八字四柱 | — |

## Advice fallback (`ADVICE_FALLBACK.<key>`; used only when the result holds no advice line)

| key | TH | EN | ZH |
|---|---|---|---|
| luckycolor | เลือกสีที่ชอบจากรายการ แล้วใส่ด้วยความมั่นใจ | Pick a colour you like from the list and wear it with confidence. | 从列表中选一个喜欢的颜色，自信地穿上。 |
| any | ลองเลือกหนึ่งข้อจากผลนี้ไปทำวันนี้ | Pick one point from this result to try today. | 从这次结果中选一点，今天就试试。 |

## "พลังของวันนี้" pools (`SCI.<science>.pool.<lang>[i]`)

### tarot

| i | TH | EN | ZH |
|---|---|---|---|
| 0 | วันนี้ฟังเสียงใจตัวเอง แล้วก้าวไปอย่างมั่นคง | Listen to your heart today and step forward steadily. | 今天倾听内心，稳稳向前。 |
| 1 | ทุกการเปลี่ยนแปลง มีบทเรียนดี ๆ ซ่อนอยู่ | Every change carries a good lesson inside. | 每一次变化，都藏着好的收获。 |
| 2 | ใจที่เปิดกว้าง ทำให้เห็นทางใหม่ ๆ | An open mind shows you new paths. | 敞开心胸，就能看见新的道路。 |
| 3 | ค่อย ๆ ทำทีละขั้น ก็ไปถึงได้ | One step at a time still gets you there. | 一步一步走，也能抵达。 |
| 4 | วันนี้เหมาะกับการให้กำลังใจตัวเอง | Today is a good day to encourage yourself. | 今天适合给自己加油打气。 |
| 5 | ความตั้งใจเล็ก ๆ วันนี้ คือก้าวสำคัญ | A small intention today is a big step. | 今天的小小心愿，是重要的一步。 |
| 6 | เชื่อในจังหวะของตัวเอง ไม่ต้องรีบ | Trust your own pace; there is no rush. | 相信自己的节奏，不必着急。 |
| 7 | รอยยิ้มของคุณ คือพลังที่ส่งต่อได้ | Your smile is energy you can pass on. | 你的笑容，是可以传递的能量。 |

### siamsi

| i | TH | EN | ZH |
|---|---|---|---|
| 0 | ใจสงบ ทุกอย่างก็ค่อย ๆ คลี่คลาย | A calm heart lets things unfold gently. | 心静下来，事情自然慢慢明朗。 |
| 1 | วันนี้ทำดีเล็ก ๆ แล้วใจจะเบาสบาย | Do one small kindness today and feel lighter. | 今天做一件小善事，心会更轻松。 |
| 2 | ความอดทนวันนี้ จะผลิดอกในวันหน้า | Today's patience will blossom later. | 今天的耐心，会在日后开花。 |
| 3 | เริ่มวันด้วยความขอบคุณ แล้ววันจะงดงาม | Start the day with thanks and it shines. | 以感恩开始一天，这一天会很美好。 |
| 4 | คำพูดดี ๆ วันนี้ เปิดประตูมิตรภาพ | Kind words today open doors to friendship. | 今天的一句好话，能打开友谊之门。 |
| 5 | ตั้งใจให้ชัด แล้วเดินไปทีละก้าว | Set a clear intention, then walk step by step. | 把心愿想清楚，再一步步前行。 |
| 6 | ความเมตตาต่อตัวเอง คือจุดเริ่มที่ดี | Kindness to yourself is a good start. | 善待自己，是美好的开始。 |
| 7 | วันนี้มีเรื่องให้ยิ้มได้เสมอ | There is always something to smile about today. | 今天总有值得微笑的事。 |

### zodiac

| i | TH | EN | ZH |
|---|---|---|---|
| 0 | ปีนี้ของคุณ เริ่มได้ดีจากวันนี้ | A good year can start from today. | 美好的一年，可以从今天开始。 |
| 1 | พลังธาตุของคุณ พร้อมพาไปข้างหน้า | Your element's energy is ready to move you on. | 你的五行能量，正准备带你向前。 |
| 2 | วันนี้เหมาะกับการวางแผนเรื่องที่ตั้งใจ | Today suits planning what you care about. | 今天适合规划用心的事。 |
| 3 | มิตรดี ๆ อยู่ใกล้กว่าที่คิด | Good friends are closer than you think. | 好朋友比你想象的更近。 |
| 4 | ดูแลตัวเองดี ๆ แล้ววันจะไหลลื่น | Take good care of yourself and the day flows. | 好好照顾自己，这一天会很顺。 |
| 5 | ความขยันวันนี้ คือรากฐานของพรุ่งนี้ | Today's effort is the root of tomorrow. | 今天的努力，是明天的根基。 |
| 6 | ใจเย็นสักนิด แล้วทุกอย่างจะลงตัว | A little patience and things fall into place. | 多一点耐心，一切都会到位。 |
| 7 | วันนี้ลองทำสิ่งที่ชอบ ให้ใจมีพลัง | Do something you love today to recharge. | 今天做点喜欢的事，为自己充电。 |

### horoscope

| i | TH | EN | ZH |
|---|---|---|---|
| 0 | จุดแข็งในตัวคุณ พร้อมส่องประกายวันนี้ | Your strengths are ready to shine today. | 你的优点，今天正准备闪耀。 |
| 1 | รู้จักตัวเองมากขึ้น คือพลังที่ดีที่สุด | Knowing yourself better is your best energy. | 更了解自己，就是最好的能量。 |
| 2 | วันนี้เหมาะกับการเริ่มนิสัยดี ๆ หนึ่งอย่าง | Today suits starting one good habit. | 今天适合开始一个好习惯。 |
| 3 | ความใจดีของคุณ กลับมาหาคุณเสมอ | Your kindness always finds its way back. | 你的善意，总会回到你身边。 |
| 4 | ทุกวันคือโอกาสได้เติบโตอีกนิด | Every day is a chance to grow a little. | 每一天都是成长一点的机会。 |
| 5 | วันนี้ให้เวลากับคนที่คุณรัก | Give some time to the people you love today. | 今天把时间留给你爱的人。 |
| 6 | ความตั้งใจของคุณ มีค่ากว่าที่คิด | Your effort is worth more than you think. | 你的用心，比你想象的更有价值。 |
| 7 | หายใจลึก ๆ แล้วเริ่มวันใหม่อย่างสดใส | Breathe deeply and start the day brightly. | 深呼吸，明亮地开始新的一天。 |

### numbers

| i | TH | EN | ZH |
|---|---|---|---|
| 0 | ตัวเลขเป็นแค่เครื่องเตือนใจ พลังจริงอยู่ที่คุณ | Numbers are reminders; the real energy is you. | 数字只是提醒，真正的能量在你自己。 |
| 1 | วันนี้สื่อสารด้วยใจ แล้วทุกอย่างจะง่ายขึ้น | Speak from the heart today and things get easier. | 今天用心沟通，事情会更顺利。 |
| 2 | จัดระเบียบสิ่งเล็ก ๆ ใจก็โล่งขึ้น | Tidy one small thing and your mind feels clearer. | 整理一件小事，心会更清爽。 |
| 3 | ความตั้งใจที่ชัด ทำให้ทุกก้าวมีความหมาย | A clear intention gives every step meaning. | 目标清楚，每一步都有意义。 |
| 4 | วันนี้ลองทักทายใครสักคนด้วยรอยยิ้ม | Greet someone with a smile today. | 今天用微笑问候一个人吧。 |
| 5 | ทำสิ่งที่ทำได้ให้ดีที่สุด แค่นั้นก็พอ | Do your best with what you can; that is enough. | 把能做的事做好，就已足够。 |
| 6 | ความมั่นใจของคุณ คือพลังที่ดีที่สุดวันนี้ | Your confidence is your best energy today. | 你的自信，是今天最好的能量。 |
| 7 | วันนี้เหมาะกับการเริ่มต้นใหม่อย่างสบายใจ | Today suits a fresh, easy-going start. | 今天适合轻松地重新开始。 |

### iching

| i | TH | EN | ZH |
|---|---|---|---|
| 0 | เหมือนสายน้ำ ยืดหยุ่นได้ก็ไปได้ไกล | Like water, flexibility carries you far. | 如水般柔韧，便能行得更远。 |
| 1 | รู้จังหวะรอ ก็รู้จังหวะก้าว | Knowing when to wait shows when to move. | 懂得等待，也就懂得何时前进。 |
| 2 | วันนี้ความสมดุลคือกุญแจของคุณ | Balance is your key today. | 今天，平衡是你的钥匙。 |
| 3 | ทุกการเปลี่ยนผ่าน พาสิ่งใหม่มาเสมอ | Every transition brings something new. | 每一次转变，都会带来新事物。 |
| 4 | ใจนิ่ง มองเห็นทางชัดขึ้น | A still mind sees the way more clearly. | 心静下来，路就看得更清楚。 |
| 5 | ความจริงใจ คือพลังที่มั่นคงที่สุด | Sincerity is the steadiest energy. | 真诚，是最稳定的能量。 |
| 6 | ค่อย ๆ สะสม แล้วจะเติบโตอย่างมั่นคง | Build little by little and grow steadily. | 一点一滴累积，稳稳成长。 |
| 7 | วันนี้เหมาะกับการฟังมากกว่าพูด | Today suits listening more than speaking. | 今天适合多听少说。 |

### dream

| i | TH | EN | ZH |
|---|---|---|---|
| 0 | ฝันคือเสียงใจ วันนี้ลองใส่ใจตัวเองอีกนิด | Dreams speak for the heart; be gentle with yourself. | 梦是心的声音，今天多关心自己一点。 |
| 1 | ตื่นมาพร้อมใจที่สดใส แล้ววันจะดี | Wake up with a bright heart and the day goes well. | 带着明亮的心醒来，这一天会很好。 |
| 2 | วันนี้ให้ใจได้พักบ้าง แล้วจะมีแรงต่อ | Let your mind rest a little today to recharge. | 今天让心休息一下，再出发会更有力。 |
| 3 | ภาพในฝันชวนให้มองชีวิตอย่างอ่อนโยน | Your dream invites you to see life gently. | 梦境邀你温柔地看待生活。 |
| 4 | ทุกเช้าคือหน้ากระดาษใหม่ที่รอคุณ | Every morning is a fresh page waiting for you. | 每个早晨都是一张等你书写的新页。 |
| 5 | วันนี้เหมาะกับการเขียนสิ่งดี ๆ ที่อยากทำ | Today suits writing down one good thing to do. | 今天适合写下一件想做的好事。 |
| 6 | ความหวังเล็ก ๆ ทำให้วันนี้มีความหมาย | A small hope gives today its meaning. | 小小的希望，让今天更有意义。 |
| 7 | นอนหลับดี ใจก็ดี วันนี้ก็ดี | Good sleep, good heart, good day. | 睡得好，心情好，今天也好。 |

### luckycolor

| i | TH | EN | ZH |
|---|---|---|---|
| 0 | สีที่ใส่วันนี้ ช่วยให้ใจสดใสขึ้น | Today's colour can brighten your mood. | 今天穿的颜色，让心情更明亮。 |
| 1 | แต่งตัวในแบบที่ชอบ แล้วความมั่นใจจะตามมา | Dress the way you like and confidence follows. | 穿出自己喜欢的样子，自信随之而来。 |
| 2 | วันนี้ให้สีสันเป็นกำลังใจเล็ก ๆ ของคุณ | Let colour be a small encouragement today. | 今天让色彩成为你的小小鼓励。 |
| 3 | ใส่ใจรายละเอียดเล็ก ๆ วันนี้จะดูดีขึ้น | Small details make today look even better. | 留意小细节，今天会更好看。 |
| 4 | ความมั่นใจคือเครื่องแต่งกายที่สวยที่สุด | Confidence is the finest thing you can wear. | 自信是最美的穿搭。 |
| 5 | เลือกสีที่ทำให้ยิ้มได้ แล้วเริ่มวันใหม่ | Pick a colour that makes you smile and begin. | 选一个让你微笑的颜色，开始新的一天。 |
| 6 | วันนี้ลองเพิ่มสีโปรดสักชิ้น ให้ใจมีพลัง | Add one favourite colour today for energy. | 今天加一件喜欢的颜色，为自己充电。 |
| 7 | สีสวย ใจสบาย วันนี้ก็สดใส | Bright colours, easy heart, a bright day. | 颜色美，心情好，今天也明亮。 |

Share card: when the frame is on screen the card gets one extra first line, `<L.energy> · <sentence>` (e.g. "พลังของวันนี้ · …"); the card code (fortune-share.js / fortune-share-card.js) is unchanged.
