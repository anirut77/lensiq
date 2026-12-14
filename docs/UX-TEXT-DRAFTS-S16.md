# Text drafts — slot S16 (ฝากใจ chat history is user-chosen, owner decision 132-8)

**DRAFT: every string below (TH / EN / ZH) is a draft for the expert to review.** They are in `fakjai/fakjai-i18n.js`
(the ฝากใจ room, published to the TEST site only, behind the module's own switch). EN / ZH contain no Thai
(tests/unit/fakjai-logic.test.js L9, tests/unit/fakjai-history-s16-1214.test.js S8). The two labels `h.keep` and `h.del`
are pinned word for word by the locked test (owner wording); a change to them needs a relock.

| key | where | TH | EN | ZH |
|---|---|---|---|---|
| `h.keep` | chat screen, toggle (unticked by default) | จำบทสนทนาไว้คุยต่อ | Keep this conversation to continue later | 保留对话以便继续 |
| `h.del` | chat screen, one-tap button (no confirmation) | ลบประวัติทั้งหมด | Delete all history | 删除全部记录 |
| `h.off` | under the toggle when it is off (default) | ตอนนี้บทสนทนาอยู่ในแท็บนี้เท่านั้น ปิดแท็บแล้วจะหายไป | Right now the conversation stays in this tab only and is gone when you close it. | 目前对话只保存在这个标签页中，关闭后就会消失。 |
| `h.on` | under the toggle when it is on | บทสนทนาเก็บไว้ในเครื่องนี้เท่านั้น เพื่อกลับมาคุยต่อได้ ไม่ส่งออกไปที่ใด ปิดได้ทุกเมื่อ | The conversation is kept on this device only so you can continue later. It is not sent anywhere. You can turn this off at any time. | 对话只保存在这台设备上，方便以后继续，不会发送到任何地方。可以随时关闭。 |
| `h.cr` | under the toggle when it is on but the conversation had a crisis signal (kept in this tab only) | บทสนทนานี้จะอยู่ในแท็บนี้เท่านั้น และไม่ถูกเก็บไว้ในเครื่อง | This conversation stays in this tab only and is not kept on this device. | 这段对话只保留在这个标签页中，不会保存在这台设备上。 |
| `h.done` | consent screen, after "ลบประวัติทั้งหมด" | ลบประวัติทั้งหมดแล้ว ไม่มีข้อมูลของห้องนี้เหลือในเครื่องนี้ | All history deleted. Nothing from this room is left on this device. | 已删除全部记录。这台设备上不再保留这个房间的任何数据。 |
| `d.pKeep` | "ข้อมูลของฉัน" panel text when the toggle is on (replaces `d.p`, which still shows when it is off) | บทสนทนาเก็บไว้ในเครื่องนี้เพื่อคุยต่อ (เลิกเก็บได้ที่ "จำบทสนทนาไว้คุยต่อ") ความยินยอมและสถิติ (ถ้ายินยอม) อยู่ในเครื่องนี้เท่านั้น | The conversation is kept on this device so you can continue later (untick "Keep this conversation to continue later" to stop). Consent and totals (if you agreed) stay on this device only. | 对话保存在这台设备上，方便以后继续（取消勾选“保留对话以便继续”即可停止）。同意记录和统计（如已同意）只保存在这台设备上。 |

Notes for the expert / owner:
- The consent text `c.p3` ("...จะหายไปเมื่อปิดแท็บ") was NOT changed (consent text is owner-only). It stays true by default;
  with the toggle on, the conversation is kept on the device. The owner may want `c.p3` to mention the opt-in.
- "ลบประวัติทั้งหมด" clears everything "ลบข้อมูลของฉัน" clears (conversation, device copy, the choice, consent, stats, AI
  consent), so the person returns to the consent screen.
