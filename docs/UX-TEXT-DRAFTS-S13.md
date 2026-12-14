# UX text drafts — S13 read aloud "ฟังหมอฮู้อ่าน" (owner inbox entry 131, phase 1)

Status: DRAFT, not reviewed by the expert. EN and ZH hold no Thai. Shown only behind the ONE UX switch (`window.LQUX.on()`;
customers see nothing while `LENSIQ_UX_ON` is false). The words live in `SAY` in `lensiq-ux-result.js` (S3's result frame
module, so no new file and no new request). Mascot names as in docs/UX-TEXT-DRAFTS-S7.md: หมอฮู้ / Master Hoo / 胡大师.
Wording is plain on purpose and makes no promise about how the voice sounds or how well it reads.

How it works (for the expert / owner): the browser's own speech (`speechSynthesis`) with a voice that is installed ON THE
DEVICE only (`voice.localService === true`); no network voice is ever used, nothing is sent anywhere. If the device has no
such voice for the page language, the button is not shown. Nothing is spoken until the user taps. Only the result text is read;
the name, birth date / time and anything the user typed are read only when the user ticks the "personal" box (off by default). Kiosk:
the speaker is off until the "speaker" box is ticked. Hidden in the crisis / calm state. Phase 2 (paid neural / brand voice for หมอฮู้)
waits for the owner.

Name / birth data (S13b, Fable finding S13-A): every value the user entered on the page counts: typed text / numbers / dates /
times, and the chosen option of a birth / name select (day, month, province, the other person's date; not a topic or "year to
look at" select). A result paragraph holding any of them, in any form (the other era BE / CE, Thai numerals, spaced or dashed
digits, day + month name, a one-letter name standing as a word or after "คุณ"), is skipped unless the "personal" box is ticked.

| key | TH | EN | ZH | where |
|---|---|---|---|---|
| `play` | ฟังหมอฮู้อ่าน | Listen to Master Hoo read it | 听胡大师朗读 | main button (speaker icon) |
| `pause` | พักก่อน | Pause | 暂停 | while reading |
| `resume` | อ่านต่อ | Resume | 继续 | while paused |
| `stop` | หยุด | Stop | 停止 | while reading or paused |
| `speed` | ความเร็ว | Speed | 语速 | label of the speed list 0.8× 0.9× 1.0× 1.1× 1.2× |
| `personal` | อ่านชื่อและข้อมูลที่กรอกด้วย | Also read my name and the details I entered | 也读出我的名字和填写的资料 | tick box, off by default |
| `speaker` | เปิดเสียงอ่าน (คนรอบข้างจะได้ยิน) | Turn on the speaker (people nearby will hear) | 打开扬声器（周围的人会听到） | kiosk only, off by default |
| `now` | กำลังอ่าน {n} / {of} | Reading {n} of {of} | 正在朗读 {n} / {of} | small line while reading (which paragraph) |
| `box` | ฟังผลการดู | Listen to the reading | 收听解读 | aria-label of the group (screen readers) |
