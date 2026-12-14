# UX text drafts — S8 ฝากใจ venting-room module shell (owner entries 115 + 116)

**Draft — expert review needed.** Every string below is a DRAFT for a mental-health professional and the owner. Nothing
here is live: the module is behind its own off switch (`FAKJAI_ON = false` in `fakjai/fakjai-config.js`), is not linked
from any page, and is not in the published site (tools/build-site.mjs publishes root files only).

## Names (one place: `NAMES` in fakjai/fakjai-i18n.js)

| | TH | EN (draft) | ZH (draft) |
|---|---|---|---|
| module (working name) | ฝากใจ | FakJai | FakJai |
| mascot (owner entry 116; EN / ZH owner entry 132) | พี่ฮู้ | P'Hoo | 胡哥 |

Text uses `{name}` and `{mascot}`; a rename is one change in `NAMES`. The mascot art comes later (ux/images-in/ V-codes);
the shell shows a plain CSS circle placeholder (no image, no emoji).

## Points for the expert / owner

1. **1669 wording.** The site's help-line component (lensiq-helpline.js) labels 1669 "เจ็บป่วยฉุกเฉิน" (contains ป่วย).
   CONCEPT-TH.md bans illness words in this room and words it "ถ้าอันตรายตอนนี้ โทร 1669", so the panel reuses the
   component (tel link, icon, number) but sets the label to `cr.1669` / `cr.1669btn`. The 1323 line is the component's
   own wording (the owner's 1323 text), unchanged.
2. **1323 chat.** CONCEPT-TH.md says "(มีแชทด้วย)". docs/CRISIS-RESOURCES.md has no verified 1323 chat service, so no
   line claims it. Add it only after it is verified on the agency's page.
3. **Crisis detection** uses the site's crisis net (fortune-crisis-net.js) unchanged. The module adds only an
   "imminent" check (means at hand / right now; only after a crisis signal) and a medicine-question check
   (fakjai/fakjai-crisis.js). Both pattern lists need the expert's review.
4. **Conversation storage.** The conversation is kept in sessionStorage (this tab only; gone when the tab closes), so a
   shared phone does not keep it. CONCEPT says "กลับมาเล่าได้เสมอ"; keeping it longer (localStorage) is an owner choice.
5. **Aggregate statistics.** Schema in fakjai/fakjai-stats.js (`SCHEMA`): month, age band, gender (if given), topic,
   keyword ids from a fixed list, plus a `crisis_signal` flag id (no text). One-way counts only; cells < 20 hidden, plus
   secondary hiding so no small group can be found by subtraction. Nothing is sent: an agency agreement and a new consent
   are needed before any sending is built. Whether `crisis_signal` may be counted is for the expert / counsel.
6. **Age.** 13+ is a required tick; an under-18 care line is always shown on the consent screen (`c.u18`).

## Reply rules (applies to the listening lines below)

Shell replies come only from these lines (no AI). Rules: listen and reflect, open questions, one gentle view, one small
step or a 1–3 minute activity, warm close; no advice, no diagnosis, no medicine talk, no fortune words, no illness words,
never "only I understand you". The first crisis reply always asks whether the person is safe now; the panel with 1323 /
1669 stays in the conversation and the chat continues.

## Screen text (fakjai/fakjai-i18n.js)

| key | TH | EN | ZH |
|---|---|---|---|
| `title` | {name} | {name} | {name} |
| `sub` | ที่ระบาย ไม่ใช่สถานบำบัด | A place to let it out, not a clinic | 倾诉的地方，不是治疗机构 |
| `lang` | ภาษา | Language | 语言 |
| `c.h` | ก่อนเริ่มคุย | Before we start | 开始之前 |
| `c.p1` | ที่นี่คือที่ระบาย เล่าได้เต็มที่ {mascot}ฟังโดยไม่ตัดสินและไม่สั่งสอน | This is a place to let it out. Say as much as you like; {mascot} listens without judgement or lectures. | 这里是倾诉的地方，想说多少都可以，{mascot}认真倾听，不评判，也不说教。 |
| `c.p2` | ที่นี่ไม่ใช่การให้คำแนะนำทางการแพทย์ และไม่มีคำทำนาย | This is not medical advice, and there are no fortune readings here. | 这里不提供医疗建议，也没有占卜内容。 |
| `c.p3` | ข้อความที่พิมพ์อยู่ในเครื่องนี้เท่านั้น ไม่ส่งออกไปที่ใด และจะหายไปเมื่อปิดแท็บ | What you type stays on this device only. It is not sent anywhere, and it is gone when you close this tab. | 你输入的内容只保存在这台设备上，不会发送到任何地方，关闭此标签页后就会消失。 |
| `c.p4` | ไม่ใช้ทำโฆษณา และลบได้เองทุกเมื่อด้วยปุ่ม "ลบข้อมูลของฉัน" | Nothing is used for advertising, and you can delete it yourself at any time with "Delete my data". | 不会用于广告，你可以随时用“删除我的数据”自行删除。 |
| `c.p5` | ถ้าอยากคุยกับคนจริงๆ ทางเสียง โทร 1323 ได้ตลอด 24 ชั่วโมง | If you would like to talk to a real person by voice, call 1323, 24 hours a day. | 如果想和真人通话，可以拨打 1323，24 小时都可以。 |
| `c.age` | ฉันอายุ 13 ปีขึ้นไป | I am 13 or older | 我已满 13 岁 |
| `c.u18` | ถ้าอายุยังไม่ถึง 18 ปี: ที่นี่ฟังได้เสมอ และถ้าเรื่องไหนหนักเกินไป ผู้ใหญ่ที่ไว้ใจหรือสายด่วน 1323 ก็อยู่ข้างๆ คุณได้เหมือนกัน | If you are under 18: this place will always listen, and if something feels too heavy, a trusted adult or the 1323 line can be there for you too. | 如果你未满 18 岁：这里会一直倾听；如果有些事太沉重，你信任的大人或 1323 热线也可以陪着你。 |
| `c.agree` | ฉันอ่านแล้วและยินยอมให้ใช้ห้องนี้ตามที่เขียนไว้ | I have read this and agree to use this room as described | 我已阅读并同意按上述方式使用这个房间 |
| `c.start` | ต่อไป | Next | 下一步 |
| `s.h` | ช่วยภาพรวม (ไม่บังคับ) | Help the bigger picture (optional) | 帮助了解整体情况（可选） |
| `s.p1` | ถ้ายินยอม เครื่องนี้จะนับเป็นสถิติรวมแบบไม่ระบุตัวตน: ช่วงอายุ เพศ (ถ้ากรอก) หมวดเรื่อง คำสำคัญ และเดือน | If you agree, this device counts anonymous totals only: age band, gender (if given), topic, keywords and month. | 如果你同意，这台设备只会统计匿名总数：年龄段、性别（如填写）、话题类别、关键词和月份。 |
| `s.p2` | ไม่เก็บข้อความที่พิมพ์ กลุ่มที่มีน้อยกว่า 20 คนจะไม่แสดง | What you type is never kept. Groups of fewer than 20 people are never shown. | 不会保存你输入的内容。少于 20 人的组别不会显示。 |
| `s.p3` | ตอนนี้ไม่ส่งไปที่ใด เก็บไว้ในเครื่องนี้เท่านั้น ถ้าจะส่งให้หน่วยงานด้านสุขภาพจิตในอนาคต ต้องมีข้อตกลงก่อน และจะถามคุณอีกครั้ง | Nothing is sent anywhere now; it stays on this device. Sharing totals with a mental-health agency in future needs an agreement first, and you will be asked again. | 目前不会发送到任何地方，只保存在这台设备上。将来如需与心理健康机构共享总数，需先签订协议，并会再次征求你的同意。 |
| `s.check` | ยินยอมให้นับเป็นสถิติรวมแบบไม่ระบุตัวตน | I agree to be counted in anonymous totals | 我同意被计入匿名统计总数 |
| `s.age` | ช่วงอายุ | Age band | 年龄段 |
| `s.gender` | เพศ (ไม่บังคับ) | Gender (optional) | 性别（可选） |
| `age.13-17` | 13–17 ปี | 13–17 | 13–17 岁 |
| `age.18-24` | 18–24 ปี | 18–24 | 18–24 岁 |
| `age.25-34` | 25–34 ปี | 25–34 | 25–34 岁 |
| `age.35-44` | 35–44 ปี | 35–44 | 35–44 岁 |
| `age.45-54` | 45–54 ปี | 45–54 | 45–54 岁 |
| `age.55+` | 55 ปีขึ้นไป | 55 and over | 55 岁及以上 |
| `age.unspecified` | ไม่ระบุ | Prefer not to say | 不愿透露 |
| `g.female` | หญิง | Female | 女 |
| `g.male` | ชาย | Male | 男 |
| `g.other` | อื่นๆ | Other | 其他 |
| `g.unspecified` | ไม่ระบุ | Prefer not to say | 不愿透露 |
| `s.next` | เริ่มคุย | Start talking | 开始聊天 |
| `ch.log` | บทสนทนา | Conversation | 对话 |
| `ch.ph` | พิมพ์สิ่งที่อยากระบายได้เลย | Type whatever you want to let out | 想倾诉什么都可以写下来 |
| `ch.send` | ส่ง | Send | 发送 |
| `ch.ex` | กิจกรรมสั้นๆ | Short activities | 小练习 |
| `ch.data` | ข้อมูลของฉัน | My data | 我的数据 |
| `ch.you` | คุณ | You | 你 |
| `ch.bot` | {mascot} | {mascot} | {mascot} |
| `ch.note` | ตอนนี้ยังไม่เชื่อมต่อ AI คำตอบเป็นข้อความตัวอย่างชุดเล็กสำหรับทดสอบหน้าจอ | No AI is connected yet. Replies come from a small set of sample lines for testing the screen. | 目前尚未连接 AI。回复来自一小组示例语句，仅用于测试界面。 |
| `cr.h` | ถ้าอยากคุยกับคนจริงๆ ตอนนี้ | If you would like to talk to a real person now | 如果你现在想和真人聊聊 |
| `cr.p` | เป็นทางเลือก เลือกได้ตามสบาย เรายังคุยกันต่อตรงนี้ได้เสมอ | These are options; choose freely. We can keep talking here too. | 这些只是选项，可以自由选择。我们也可以继续在这里聊。 |
| `cr.1669` | ถ้าอันตรายตอนนี้ | In danger right now? | 现在有危险吗？ |
| `cr.1669btn` | ถ้าอันตรายตอนนี้ โทร 1669 | In danger right now? Call 1669 | 现在有危险？拨打 1669 |
| `ex.h` | กิจกรรมสั้นๆ 1–3 นาที | Short activities, 1–3 minutes | 1–3 分钟小练习 |
| `ex.close` | กลับไปคุยต่อ | Back to the conversation | 回到对话 |
| `ex.min` | {n} นาที | {n} min | {n} 分钟 |
| `ex.breathe.t` | หายใจช้าๆ | Slow breathing | 慢慢呼吸 |
| `ex.breathe.i` | หายใจเข้าช้าๆ 4 วินาที หายใจออกช้าๆ 6 วินาที ทำไปเรื่อยๆ ประมาณ 1 นาที | Breathe in slowly for 4 seconds, out slowly for 6 seconds, for about one minute. | 慢慢吸气 4 秒，慢慢呼气 6 秒，持续大约一分钟。 |
| `ex.in` | หายใจเข้า | Breathe in | 吸气 |
| `ex.out` | หายใจออก | Breathe out | 呼气 |
| `ex.start` | เริ่ม | Start | 开始 |
| `ex.stop` | หยุด | Stop | 停止 |
| `ex.done` | เสร็จแล้ว ขอบคุณที่ให้เวลากับตัวเองนะ | Done. Thank you for giving yourself this time. | 完成了。谢谢你给自己这段时间。 |
| `ex.thanks.t` | ขอบคุณ 3 อย่าง | Three thanks | 三件感谢的事 |
| `ex.thanks.i` | นึกถึงเรื่องเล็กๆ 3 อย่างวันนี้ที่รู้สึกขอบคุณ พิมพ์ไว้ตรงนี้ได้ ไม่มีการเก็บ | Think of three small things today you feel thankful for. You can type them here; nothing is kept. | 想一想今天让你感到感谢的三件小事。可以写在这里，不会保存。 |
| `ex.thanks.n` | เรื่องที่ {n} | Thing {n} | 第 {n} 件 |
| `ex.finish` | เสร็จแล้ว | Done | 完成 |
| `ex.letgo.t` | เขียนแล้วปล่อย | Write it, let it go | 写下来，放下它 |
| `ex.letgo.i` | เขียนสิ่งที่อยากวางลงสักเรื่อง แล้วกดปล่อย ข้อความจะหายไป ไม่มีการเก็บ | Write one thing you would like to put down, then tap let go. The words disappear; nothing is kept. | 写下一件想放下的事，然后点“放下”。文字会消失，不会保存。 |
| `ex.letgo.ph` | สิ่งที่อยากวางลง | Something to put down | 想放下的事 |
| `ex.letgo.btn` | ปล่อยไป | Let it go | 放下 |
| `ex.letgo.done` | ปล่อยไปแล้ว ลองหายใจลึกๆ สักทีนะ | Let go. Take one deep breath. | 已经放下了。深呼吸一次吧。 |
| `d.h` | ข้อมูลของฉัน | My data | 我的数据 |
| `d.p` | บทสนทนาอยู่ในแท็บนี้เท่านั้น ความยินยอมและสถิติ (ถ้ายินยอม) อยู่ในเครื่องนี้เท่านั้น | The conversation stays in this tab only. Consent and totals (if you agreed) stay on this device only. | 对话只保存在这个标签页中。同意记录和统计（如已同意）只保存在这台设备上。 |
| `d.del` | ลบข้อมูลของฉัน | Delete my data | 删除我的数据 |
| `d.q` | ลบบทสนทนา ความยินยอม และสถิติของห้องนี้ในเครื่องนี้ทั้งหมดไหม | Delete this room's conversation, consent and totals from this device? | 要从这台设备上删除这个房间的全部对话、同意记录和统计吗？ |
| `d.yes` | ลบเลย | Delete | 删除 |
| `d.no` | ยกเลิก | Cancel | 取消 |
| `d.done` | ลบแล้ว ไม่มีข้อมูลของห้องนี้เหลือในเครื่องนี้ | Deleted. Nothing from this room is left on this device. | 已删除。这台设备上不再保留这个房间的任何数据。 |
| `d.stOff` | หยุดนับสถิติและลบสถิติที่นับไว้ | Stop counting and delete the totals | 停止统计并删除已统计的数据 |
| `d.stOffDone` | หยุดนับและลบสถิติแล้ว | Counting stopped and totals deleted. | 已停止统计并删除数据。 |
| `d.back` | กลับไปคุยต่อ | Back to the conversation | 回到对话 |

## Listening lines (fakjai/fakjai-lines.js)

| stage | # | TH | EN | ZH |
|---|---|---|---|---|
| `greet` | 0 | สวัสดีนะ อยากเล่าอะไรก็เล่ามาได้เลย ที่นี่ฟังโดยไม่ตัดสิน | Hi. Share whatever is on your mind. This is a place to be heard, without judgement. | 你好。想说什么都可以说，这里会认真倾听，不评判你。 |
| `reflect` | 0 | ฟังดูเหนื่อยมากเลยนะ | That sounds really exhausting. | 听起来你真的很累。 |
| `reflect` | 1 | เรื่องนี้หนักใจจริงๆ ขอบคุณที่เล่าให้ฟังนะ | That is a heavy thing to carry. Thank you for telling me. | 这件事真的很让人心里沉重，谢谢你愿意说出来。 |
| `reflect` | 2 | ฟังแล้วรู้สึกได้ว่าคุณพยายามมาเยอะแล้ว | It sounds like you have been trying very hard. | 听得出来你已经很努力了。 |
| `reflect` | 3 | รู้สึกแบบนี้ได้นะ ไม่แปลกเลย | It makes sense to feel this way. | 有这样的感受是很正常的。 |
| `ask` | 0 | อยากเล่าต่อไหม ตอนนั้นเป็นยังไงบ้าง | Would you like to tell me more? What was that like? | 愿意多说一点吗？当时是什么样的情况？ |
| `ask` | 1 | ตอนนี้ในใจรู้สึกยังไงมากที่สุด | What are you feeling most right now? | 你现在心里最强烈的感受是什么？ |
| `ask` | 2 | เรื่องไหนที่หนักที่สุดสำหรับคุณตอนนี้ | What feels heaviest for you at the moment? | 对你来说，现在最沉重的是哪件事？ |
| `view` | 0 | ความรู้สึกนี้ไม่อยู่ตลอดไปนะ ถึงตอนนี้จะหนักแค่ไหนก็ตาม | This feeling will not last forever, even if it is heavy right now. | 这种感受不会一直持续下去，即使现在很沉重。 |
| `view` | 1 | ใจดีกับตัวเองหน่อยนะ คุณทำเต็มที่แล้ว | Be kind to yourself. You have done your best. | 对自己温柔一点，你已经尽力了。 |
| `view` | 2 | บางทีแค่ได้พูดออกมา ใจก็เบาลงได้นิดหนึ่งแล้ว | Sometimes just saying it out loud makes the heart a little lighter. | 有时候只要说出来，心里就会轻松一点。 |
| `step` | 0 | วันนี้ลองทำอะไรเล็กๆ สักหนึ่งอย่างไหม หรือจะลองกิจกรรมสั้นๆ 1–3 นาทีข้างล่างนี้ก็ได้ | Is there one small thing you could do for yourself today? Or try one of the 1-3 minute activities below. | 今天可以为自己做一件小事吗？也可以试试下面 1-3 分钟的小练习。 |
| `step` | 1 | ลองกลับมาที่ลมหายใจสักสามทีไหม มีกิจกรรมสั้นๆ ให้ลองข้างล่างนี้ | How about coming back to your breath for three slow breaths? There is a short activity below. | 要不要回到呼吸上，慢慢呼吸三次？下面有一个简短的练习。 |
| `close` | 0 | ขอบคุณที่มาเล่าให้ฟังนะ กลับมาเล่าได้เสมอ | Thank you for sharing. You can come back and talk any time. | 谢谢你愿意分享。随时都可以回来聊。 |
| `close` | 1 | ดูแลใจตัวเองนะ ที่นี่รอฟังเสมอเวลาอยากระบาย | Take care of your heart. This place is here whenever you need to let it out. | 照顾好自己的心。想倾诉的时候，这里一直都在。 |
| `crisis` | 0 | ขอบคุณที่บอกนะ เรายังอยู่ตรงนี้ คุยกันต่อได้เลย ขอถามตรงๆ ด้วยความห่วงนะ ตอนนี้คุณปลอดภัยอยู่ไหม | Thank you for telling me. I am still here and we can keep talking. Can I ask you directly, because I care: are you safe right now? | 谢谢你告诉我。我还在这里，我们可以继续聊。因为关心你，我想直接问一句：你现在安全吗？ |
| `crisis` | 1 | ฟังแล้วรู้ว่ามันหนักมากจริงๆ ถ้าอยากคุยกับคนจริงๆ ทางเสียงตอนนี้ โทร 1323 ได้ตลอด 24 ชั่วโมง หรือถ้าอันตรายตอนนี้ โทร 1669 ปุ่มอยู่ข้างล่างนี้ | That sounds so hard. If you would like to talk to a real person by voice now, you can call 1323, 24 hours a day. If you are in danger right now, call 1669. The buttons are just below. | 听起来真的很难受。如果你现在想和真人通话，可以拨打 1323，24 小时都可以。如果你现在有危险，请拨打 1669。按钮就在下面。 |
| `crisis` | 2 | เราไม่ไปไหนนะ เล่าต่อได้เลย ตอนนี้มีใครอยู่ใกล้ๆ คุณบ้างไหม | I am not going anywhere. Tell me more. Is anyone near you right now? | 我不会走开。继续说吧。你身边现在有人吗？ |
| `imminent` | 0 | ห่วงคุณมากนะ ตอนนี้ช่วยวางของนั้นให้ห่างตัวก่อนได้ไหม แล้วไปอยู่ใกล้ใครสักคน ถ้าอันตรายตอนนี้ กดโทร 1669 ข้างล่างนี้ได้เลย | I am really worried about you. Could you put that thing away from you right now, and go to be near someone? If you are in danger now, tap call 1669 below. | 我真的很担心你。你现在能先把那样东西放远一点，然后去到有人的地方吗？如果现在有危险，点下面的按钮拨打 1669。 |
| `imminent` | 1 | เรายังอยู่ตรงนี้ ลองเอาของนั้นไปไว้ไกลๆ แล้วออกไปอยู่ในที่ที่มีคน จะกดโทร 1323 หรือ 1669 ข้างล่างนี้ก็ได้ | I am still here. Try moving that thing far away and going somewhere with other people. You can tap call 1323 or 1669 below. | 我还在这里。试着把那样东西放到远处，去有其他人的地方。也可以点下面的按钮拨打 1323 或 1669。 |
| `meds` | 0 | เรื่องยาเป็นเรื่องที่ผู้เชี่ยวชาญตอบได้ดีกว่าเรานะ แต่เรื่องที่รู้สึกอยู่ตอนนี้ เล่าให้ฟังต่อได้เสมอ | Questions about medicine are best answered by a professional. But how you are feeling right now, you can always keep telling me. | 关于药物的问题，专业人士能回答得更好。但你现在的感受，随时都可以继续告诉我。 |
