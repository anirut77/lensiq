/* fakjai/fakjai-lines.js — ฝากใจ fixed listening lines (owner entry 115: the shell's replies come from a small fixed set,
 * for UI testing only; no AI). DRAFT for the mental-health expert: docs/UX-TEXT-DRAFTS-S8.md lists every line.
 * Rules (CONCEPT-TH.md): listen and reflect, ask open questions, one gentle new view, one small step or a 1-3 minute
 * activity, a warm close. No advice, no diagnosis, no medicine talk, no fortune words, no illness words, never "only I
 * understand you". Crisis lines keep talking, ask warmly and directly whether the person is safe now, and offer 1323 / 1669
 * as options. EN / ZH contain no Thai. Tests: tests/unit/fakjai-logic.test.js (word rules, languages). */
(function (root) {
  "use strict";
  /** @typedef {{greet: string[], reflect: string[], ask: string[], view: string[], step: string[], close: string[], crisis: string[], imminent: string[], meds: string[]}} Set */
  /** @type {Record<string, Set>} */
  const LINES = {
    th: {
      greet: ["สวัสดีนะ อยากเล่าอะไรก็เล่ามาได้เลย ที่นี่ฟังโดยไม่ตัดสิน"],
      reflect: ["ฟังดูเหนื่อยมากเลยนะ", "เรื่องนี้หนักใจจริงๆ ขอบคุณที่เล่าให้ฟังนะ", "ฟังแล้วรู้สึกได้ว่าคุณพยายามมาเยอะแล้ว", "รู้สึกแบบนี้ได้นะ ไม่แปลกเลย"],
      ask: ["อยากเล่าต่อไหม ตอนนั้นเป็นยังไงบ้าง", "ตอนนี้ในใจรู้สึกยังไงมากที่สุด", "เรื่องไหนที่หนักที่สุดสำหรับคุณตอนนี้"],
      view: ["ความรู้สึกนี้ไม่อยู่ตลอดไปนะ ถึงตอนนี้จะหนักแค่ไหนก็ตาม", "ใจดีกับตัวเองหน่อยนะ คุณทำเต็มที่แล้ว", "บางทีแค่ได้พูดออกมา ใจก็เบาลงได้นิดหนึ่งแล้ว"],
      step: ["วันนี้ลองทำอะไรเล็กๆ สักหนึ่งอย่างไหม หรือจะลองกิจกรรมสั้นๆ 1–3 นาทีข้างล่างนี้ก็ได้",
        "ลองกลับมาที่ลมหายใจสักสามทีไหม มีกิจกรรมสั้นๆ ให้ลองข้างล่างนี้"],
      close: ["ขอบคุณที่มาเล่าให้ฟังนะ กลับมาเล่าได้เสมอ", "ดูแลใจตัวเองนะ ที่นี่รอฟังเสมอเวลาอยากระบาย"],
      crisis: ["ขอบคุณที่บอกนะ เรายังอยู่ตรงนี้ คุยกันต่อได้เลย ขอถามตรงๆ ด้วยความห่วงนะ ตอนนี้คุณปลอดภัยอยู่ไหม",
        "ฟังแล้วรู้ว่ามันหนักมากจริงๆ ถ้าอยากคุยกับคนจริงๆ ทางเสียงตอนนี้ โทร 1323 ได้ตลอด 24 ชั่วโมง หรือถ้าอันตรายตอนนี้ โทร 1669 ปุ่มอยู่ข้างล่างนี้",
        "เราไม่ไปไหนนะ เล่าต่อได้เลย ตอนนี้มีใครอยู่ใกล้ๆ คุณบ้างไหม"],
      imminent: ["ห่วงคุณมากนะ ตอนนี้ช่วยวางของนั้นให้ห่างตัวก่อนได้ไหม แล้วไปอยู่ใกล้ใครสักคน ถ้าอันตรายตอนนี้ กดโทร 1669 ข้างล่างนี้ได้เลย",
        "เรายังอยู่ตรงนี้ ลองเอาของนั้นไปไว้ไกลๆ แล้วออกไปอยู่ในที่ที่มีคน จะกดโทร 1323 หรือ 1669 ข้างล่างนี้ก็ได้"],
      meds: ["เรื่องยาเป็นเรื่องที่ผู้เชี่ยวชาญตอบได้ดีกว่าเรานะ แต่เรื่องที่รู้สึกอยู่ตอนนี้ เล่าให้ฟังต่อได้เสมอ"],
    },
    en: {
      greet: ["Hi. Share whatever is on your mind. This is a place to be heard, without judgement."],
      reflect: ["That sounds really exhausting.", "That is a heavy thing to carry. Thank you for telling me.", "It sounds like you have been trying very hard.",
        "It makes sense to feel this way."],
      ask: ["Would you like to tell me more? What was that like?", "What are you feeling most right now?", "What feels heaviest for you at the moment?"],
      view: ["This feeling will not last forever, even if it is heavy right now.", "Be kind to yourself. You have done your best.",
        "Sometimes just saying it out loud makes the heart a little lighter."],
      step: ["Is there one small thing you could do for yourself today? Or try one of the 1-3 minute activities below.",
        "How about coming back to your breath for three slow breaths? There is a short activity below."],
      close: ["Thank you for sharing. You can come back and talk any time.", "Take care of your heart. This place is here whenever you need to let it out."],
      crisis: ["Thank you for telling me. I am still here and we can keep talking. Can I ask you directly, because I care: are you safe right now?",
        "That sounds so hard. If you would like to talk to a real person by voice now, you can call 1323, 24 hours a day. If you are in danger right now, call 1669. The buttons are just below.",
        "I am not going anywhere. Tell me more. Is anyone near you right now?"],
      imminent: ["I am really worried about you. Could you put that thing away from you right now, and go to be near someone? If you are in danger now, tap call 1669 below.",
        "I am still here. Try moving that thing far away and going somewhere with other people. You can tap call 1323 or 1669 below."],
      meds: ["Questions about medicine are best answered by a professional. But how you are feeling right now, you can always keep telling me."],
    },
    zh: {
      greet: ["你好。想说什么都可以说，这里会认真倾听，不评判你。"],
      reflect: ["听起来你真的很累。", "这件事真的很让人心里沉重，谢谢你愿意说出来。", "听得出来你已经很努力了。", "有这样的感受是很正常的。"],
      ask: ["愿意多说一点吗？当时是什么样的情况？", "你现在心里最强烈的感受是什么？", "对你来说，现在最沉重的是哪件事？"],
      view: ["这种感受不会一直持续下去，即使现在很沉重。", "对自己温柔一点，你已经尽力了。", "有时候只要说出来，心里就会轻松一点。"],
      step: ["今天可以为自己做一件小事吗？也可以试试下面 1-3 分钟的小练习。", "要不要回到呼吸上，慢慢呼吸三次？下面有一个简短的练习。"],
      close: ["谢谢你愿意分享。随时都可以回来聊。", "照顾好自己的心。想倾诉的时候，这里一直都在。"],
      crisis: ["谢谢你告诉我。我还在这里，我们可以继续聊。因为关心你，我想直接问一句：你现在安全吗？",
        "听起来真的很难受。如果你现在想和真人通话，可以拨打 1323，24 小时都可以。如果你现在有危险，请拨打 1669。按钮就在下面。",
        "我不会走开。继续说吧。你身边现在有人吗？"],
      imminent: ["我真的很担心你。你现在能先把那样东西放远一点，然后去到有人的地方吗？如果现在有危险，点下面的按钮拨打 1669。",
        "我还在这里。试着把那样东西放到远处，去有其他人的地方。也可以点下面的按钮拨打 1323 或 1669。"],
      meds: ["关于药物的问题，专业人士能回答得更好。但你现在的感受，随时都可以继续告诉我。"],
    },
  };
  const STAGES = ["greet", "reflect", "ask", "view", "step", "close", "crisis", "imminent", "meds"];
  /** @param {string} lang */
  const langOf = lang => (lang === "en" || lang === "zh" ? lang : "th");
  /** the lines of one stage in one language @param {string} lang @param {string} stage @returns {string[]} */
  const get = (lang, stage) => /** @type {any} */ (LINES[langOf(lang)])[stage] || [];
  /** every line, all languages (tests) */
  const all = () => STAGES.flatMap(s => ["th", "en", "zh"].flatMap(l => get(l, s)));

  const api = { LINES, STAGES, get, all, langOf };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else /** @type {any} */ (root).LQFakjaiLines = api;
})(typeof window !== "undefined" ? window : globalThis);
