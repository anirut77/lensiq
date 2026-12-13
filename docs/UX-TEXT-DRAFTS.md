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
