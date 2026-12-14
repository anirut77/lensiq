# DRAFT — privacy notice sections for owner / lawyer review (NOT in force)

> **ร่าง — ยังไม่ใช้บังคับ / DRAFT — NOT IN FORCE.** This file is review material only. Nothing here is on the site:
> privacy.html and every other legal page are unchanged. Every sentence carries **[LAWYER CHECK]** and must be checked against
> how each feature really works (AI provider, region, retention, consent screens) before any of it moves into privacy.html.
> Only the owner, with the lawyer, may approve, edit or publish it (owner inbox entries 142.3, 143, 144).

- **Source:** Codex advisory draft `~/Desktop/LENSIQ-review/codex-patches/privacy-sections-draft.md` (owner ran codex-reports/tasks-3,
  2026-12-14), copied below byte-for-byte as the draft text. The team did not reword it.
- **Listed in:** `~/Desktop/LENSIQ-review/golive/04-owner-blockers.md` item 14 (owner blockers, next to item 3 lawyer and item 13 PDPA).
- **Covers four new sections, TH / EN / ZH:** ฝากใจ (Fakjai venting room: session-only by default, optional on-device history,
  separate statistics consent, AI only after separate consent, hotlines 1323 / 1669); หมอฮู้ chat + birth profile (on-device,
  AI only when switched on and consented); read aloud (on-device voice only); face and palm images (on-device, not uploaded, not
  used to identify people).
- **Points the reviewer should check first (team notes, not legal advice):**
  1. ฝากใจ "statistics consent" and หมอฮู้ "remembered-consent scope" describe options the product does not have yet; keep or drop
     them to match what ships.
  2. AI paragraphs promise a per-send consent screen naming provider, region and retention; `AI_CONSENT_VERSION` is still null
     (04 item 13), so these stay unpublished until that screen exists.
  3. The draft calls the Fakjai room "ฝากใจ (Fakjai)" in EN / ZH and "Mor Hoo" in EN; the product glossary uses Master Hoo / 胡大师 —
     pick one name per language before publishing.
  4. "for entertainment" wording in the face / palm section: the site removed that phrase from the fortune category text earlier;
     the lawyer decides the wording here.

<details>
<summary>Draft text (TH / EN / ZH) — click to open</summary>

# ร่างส่วนเพิ่มเติมประกาศความเป็นส่วนตัว / Draft Privacy Notice Sections / 隐私声明新增章节草案

**สถานะ:** ข้อความร่างสำหรับตรวจทาน ไม่ใช่ประกาศที่มีผลใช้บังคับ และต้องตรวจสอบให้ตรงกับการทำงานจริง ผู้ให้บริการ AI การตั้งค่าการเก็บข้อมูล และการแจ้งเตือนก่อนเปิดใช้แต่ละฟีเจอร์ **[LAWYER CHECK]**

**ตำแหน่งเสนอ:** เพิ่มเป็นหัวข้อย่อยในส่วนการประมวลผลในเครื่องและข้อมูลที่เก็บ/ผู้รับข้อมูล/ระยะเวลาเก็บของประกาศเดิม โดยปรับเลขข้อและสารบัญหลังผ่านการตรวจทาน

---

## ภาษาไทย

### ฝากใจ — ห้องระบายใจ

ฝากใจเป็นพื้นที่สนทนาเพื่อระบายความรู้สึก ไม่ใช่บริการวินิจฉัยหรือรักษาทางการแพทย์ **[LAWYER CHECK]**

ข้อความที่คุณพิมพ์หรือส่งในห้องฝากใจจะอยู่ในหน่วยความจำของเซสชัน และจะไม่ถูกเก็บเป็นประวัติหลังจบเซสชันตามค่าเริ่มต้น **[LAWYER CHECK]**

หากคุณเลือกเปิด “เก็บประวัติไว้ในอุปกรณ์นี้” ข้อความสนทนาจะถูกเก็บไว้เฉพาะในพื้นที่จัดเก็บของเบราว์เซอร์บนอุปกรณ์ที่คุณใช้ และคุณลบประวัติได้ทุกเมื่อจากเครื่องมือนี้ **[LAWYER CHECK]**

การลบประวัติในเครื่องมือนี้ไม่ลบสำเนาที่คุณบันทึก ส่งออก หรือคัดลอกไปไว้ที่อื่น **[LAWYER CHECK]**

เราอาจขอความยินยอมแยกต่างหากเพื่อใช้ข้อมูลที่ไม่ระบุตัวบุคคลในรูปสถิติรวม เช่น หมวดหัวข้อหรือช่วงเวลา โดยจะไม่ส่งข้อความสนทนาดิบเพื่อวัตถุประสงค์ดังกล่าว **[LAWYER CHECK]**

การไม่ให้หรือการถอนความยินยอมด้านสถิติจะไม่ปิดกั้นการใช้ห้องฝากใจ และเมื่อถอนความยินยอมแล้ว เราจะหยุดเก็บสถิติสำหรับการใช้งานครั้งต่อไป โดยข้อมูลที่รวมจนไม่สามารถระบุตัวบุคคลได้ก่อนหน้านั้นอาจไม่สามารถแยกกลับหรือลบเป็นรายบุคคลได้ **[LAWYER CHECK]**

ห้องฝากใจจะไม่ส่งข้อความของคุณไปยังผู้ให้บริการ AI หรือใช้ AI ตอบ เว้นแต่คุณจะเปิดใช้ตัวเลือก AI และให้ความยินยอมแยกต่างหากก่อนส่งข้อความ **[LAWYER CHECK]**

ก่อนส่งข้อความเมื่อเปิด AI หน้าจอจะแจ้งผู้ให้บริการ AI ประเทศหรือพื้นที่ประมวลผล ประเภทข้อมูลที่จะส่ง และระยะเวลาหรือเงื่อนไขการเก็บรักษาที่ผู้ให้บริการแจ้งไว้ **[LAWYER CHECK]**

หากมีความเสี่ยงเร่งด่วน คุณสามารถติดต่อสายด่วนสุขภาพจิต 1323 ซึ่งตามข้อมูลบริการที่ใช้อ้างอิงให้บริการตลอด 24 ชั่วโมง หรือโทร 1669 เมื่อเกิดเหตุฉุกเฉินทางการแพทย์ **[LAWYER CHECK]**

### หมอฮู้ — แชตและโปรไฟล์วันเกิด

ข้อมูลโปรไฟล์วันเกิดที่คุณกรอกเพื่อใช้กับหมอฮู้จะใช้คำนวณบนอุปกรณ์ของคุณ และจะไม่ส่งออกจากอุปกรณ์ เว้นแต่คุณเลือกใช้ฟีเจอร์ที่มีการส่งข้อมูลตามที่แจ้งไว้ **[LAWYER CHECK]**

เมื่อปิด AI ข้อความแชตและโปรไฟล์วันเกิดจะไม่ถูกส่งไปยังผู้ให้บริการ AI **[LAWYER CHECK]**

เมื่อเปิด AI ข้อมูลจะถูกส่งไปยังผู้ให้บริการ AI ที่ระบุบนหน้าจอ เฉพาะหลังจากคุณให้ความยินยอมก่อนส่งในแต่ละครั้งหรือตามขอบเขตการจดจำความยินยอมที่หน้าจอระบุ **[LAWYER CHECK]**

ข้อมูลที่อาจส่งประกอบด้วยข้อความที่คุณเลือกส่งและบริบทจากโปรไฟล์วันเกิดเท่าที่จำเป็นต่อคำขอนั้น โดยหน้าจอยินยอมจะแจ้งรายการข้อมูล ผู้รับ ประเทศหรือพื้นที่ประมวลผล และเงื่อนไขการเก็บรักษาที่เกี่ยวข้องก่อนส่ง **[LAWYER CHECK]**

โปรดหลีกเลี่ยงการใส่ข้อมูลส่วนตัวหรือข้อมูลอ่อนไหวที่ไม่จำเป็นในข้อความแชต **[LAWYER CHECK]**

### อ่านออกเสียง

ฟีเจอร์อ่านออกเสียงใช้เสียงสังเคราะห์ที่มีในอุปกรณ์หรือเบราว์เซอร์ของคุณ และส่งข้อความให้ระบบเสียงในอุปกรณ์ประมวลผล **[LAWYER CHECK]**

ข้อความที่อ่านออกเสียงจะไม่ถูกส่งไปยังเซิร์ฟเวอร์ของเรา หรือผู้ให้บริการเสียงภายนอกผ่านฟีเจอร์นี้ **[LAWYER CHECK]**

### ภาพใบหน้าและฝ่ามือ

ภาพจากกล้องหรือภาพที่คุณเลือกสำหรับฟีเจอร์อ่านใบหน้าหรือลายมือจะถูกประมวลผลบนอุปกรณ์ของคุณ **[LAWYER CHECK]**

ภาพดังกล่าวและค่าที่ระบบคำนวณจากภาพจะไม่ถูกอัปโหลดหรือเก็บโดยเรา และจะอยู่ในหน่วยความจำระหว่างการประมวลผล เว้นแต่หน้าจอจะแจ้งทางเลือกการบันทึกอื่นอย่างชัดเจนและคุณเลือกใช้ **[LAWYER CHECK]**

ฟีเจอร์เหล่านี้มีไว้เพื่อแสดงผลการอ่านตามความเชื่อหรือความบันเทิง ไม่ใช้เพื่อระบุตัวบุคคล ยืนยันตัวตน หรือจับคู่บุคคล **[LAWYER CHECK]**

---

## English

### Fakjai — Venting Room

Fakjai is a space for expressing feelings and is not a medical diagnosis or treatment service. **[LAWYER CHECK]**

By default, messages you type or submit in the Fakjai room remain in session memory and are not kept as conversation history after the session ends. **[LAWYER CHECK]**

If you choose “Keep history on this device,” conversation messages will be stored only in the browser storage on the device you use, and you can delete that history at any time using this feature. **[LAWYER CHECK]**

Deleting history in this feature does not delete copies that you have saved, exported, or copied elsewhere. **[LAWYER CHECK]**

We may ask for separate consent to use non-identifying information as aggregate statistics, such as topic categories or time periods, and will not send raw conversation messages for that purpose. **[LAWYER CHECK]**

Declining or withdrawing statistics consent will not block use of the Fakjai room; after withdrawal, we will stop collecting statistics for future use, while data already aggregated so that it can no longer identify a person may not be separable or deletable per person. **[LAWYER CHECK]**

The Fakjai room will not send your messages to an AI provider or use AI to respond unless you enable the AI option and give separate consent before sending a message. **[LAWYER CHECK]**

Before a message is sent when AI is enabled, the screen will identify the AI provider, the country or region of processing, the types of data to be sent, and the retention period or terms disclosed by the provider. **[LAWYER CHECK]**

For urgent risk, you may contact Thailand’s Mental Health Hotline at 1323, which the referenced service information describes as available 24 hours a day, or call 1669 for a medical emergency. **[LAWYER CHECK]**

### Mor Hoo — Chat and Birth Profile

Birth profile information you enter for Mor Hoo is used for calculations on your device and is not sent off the device unless you choose a feature that sends data as described to you. **[LAWYER CHECK]**

When AI is off, your chat messages and birth profile are not sent to an AI provider. **[LAWYER CHECK]**

When AI is on, information is sent to the AI provider identified on screen only after you consent before sending each time, or within the remembered-consent scope stated on screen. **[LAWYER CHECK]**

Information that may be sent includes the message you choose to submit and birth-profile context necessary for that request; before sending, the consent screen will describe the data, recipient, country or region of processing, and applicable retention terms. **[LAWYER CHECK]**

Please avoid including unnecessary personal or sensitive information in chat messages. **[LAWYER CHECK]**

### Read Aloud

Read Aloud uses the synthesized voice available on your device or in your browser and sends the text to the on-device speech system for processing. **[LAWYER CHECK]**

Text read aloud through this feature is not sent to our servers or an external voice provider. **[LAWYER CHECK]**

### Face and Palm Images

Camera images or images you select for face-reading or palm-reading features are processed on your device. **[LAWYER CHECK]**

Those images and values derived from them are not uploaded to or stored by us and remain in memory during processing, unless the screen clearly describes another saving option and you choose it. **[LAWYER CHECK]**

These features are intended to provide readings based on beliefs or for entertainment and are not used to identify, authenticate, or match people. **[LAWYER CHECK]**

---

## 简体中文

### ฝากใจ（Fakjai）— 倾诉空间

ฝากใจ（Fakjai）是一个表达情绪的空间，不提供医学诊断或治疗服务。**[LAWYER CHECK]**

默认情况下，您在ฝากใจ空间中输入或发送的消息仅保留在当前会话内存中，会话结束后不会作为聊天记录保存。**[LAWYER CHECK]**

如果您选择“在此设备上保留记录”，聊天消息仅保存在您所用设备的浏览器存储中，您可随时通过此功能删除这些记录。**[LAWYER CHECK]**

在此功能中删除记录，不会删除您已另行保存、导出或复制到其他位置的副本。**[LAWYER CHECK]**

我们可能会另行征求您的同意，将无法识别个人身份的信息用于汇总统计，例如主题类别或时间段；为此目的不会发送原始聊天消息。**[LAWYER CHECK]**

拒绝或撤回统计用途的同意不会影响您使用ฝากใจ空间；撤回后，我们将停止为您之后的使用收集统计信息，但此前已汇总至无法识别个人身份的数据可能无法按个人拆分或删除。**[LAWYER CHECK]**

除非您启用 AI 选项并在发送消息前另行同意，否则ฝากใจ空间不会将您的消息发送给 AI 服务提供商，也不会使用 AI 回复。**[LAWYER CHECK]**

启用 AI 时，发送消息前的页面会说明 AI 服务提供商、处理所在国家或地区、拟发送的数据类型，以及服务提供商披露的保存期限或条款。**[LAWYER CHECK]**

如遇紧急风险，您可拨打泰国心理健康热线 1323；所引用的服务信息称该热线每天 24 小时提供服务；如遇医疗紧急情况，请拨打 1669。**[LAWYER CHECK]**

### หมอฮู้（Mor Hoo）— 聊天与出生资料

您为หมอฮู้（Mor Hoo）填写的出生资料会在您的设备上用于计算；除非您选择已向您说明会发送数据的功能，否则不会从设备发送出去。**[LAWYER CHECK]**

关闭 AI 时，您的聊天消息和出生资料不会发送给 AI 服务提供商。**[LAWYER CHECK]**

启用 AI 时，只有在您每次发送前同意，或在页面所述的已记住同意范围内，相关信息才会发送给页面标明的 AI 服务提供商。**[LAWYER CHECK]**

可能发送的信息包括您选择提交的消息，以及完成该请求所需的出生资料背景；发送前，同意页面会说明数据内容、接收方、处理所在国家或地区及适用的保存条款。**[LAWYER CHECK]**

请勿在聊天消息中加入不必要的个人信息或敏感信息。**[LAWYER CHECK]**

### 朗读

朗读功能使用您设备或浏览器提供的合成语音，并将文本交由设备上的语音系统处理。**[LAWYER CHECK]**

通过此功能朗读的文本不会发送至我们的服务器或外部语音服务提供商。**[LAWYER CHECK]**

### 面部与手掌图像

面相阅读或手相阅读功能所用的摄像头图像或您选择的图像会在您的设备上处理。**[LAWYER CHECK]**

除非页面清楚说明另有保存选项且您主动选择，否则这些图像及其计算得出的数值不会上传给我们或由我们保存，并会在处理期间保留在内存中。**[LAWYER CHECK]**

这些功能旨在根据相关信念提供解读或用于娱乐，不用于识别、验证身份或匹配个人。**[LAWYER CHECK]**


</details>
