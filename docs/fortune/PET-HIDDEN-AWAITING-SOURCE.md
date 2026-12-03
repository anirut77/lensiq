# Pet reading: lines hidden, awaiting source (expert pack)

**Status 2026-12-03: hidden, awaiting source.** Owner inbox entry 37, answer 251 ข (assistant, under the owner's standing
authority of entry 37; reversible): the two cat look-alike lines below rest only on [C]-grade sources (blog and forum
summaries; docs/PET-READING-RESEARCH.md §2.2 rows 4 and 6), so they are not shown to users until a clear source exists.
They stay in the code, verbatim, in `lensiq-pet-kb.js` under `folkHidden`, each marked `inactive: true` with its reason.
The reading (`lensiq-pet.js`, `folkLine`) reads only `KB.folk` and skips any entry marked `inactive`.

Locked test: `tests/unit/pet-hide-251.test.js` (evals-locks/pet-hide-251.sha256): neither line appears in any TH / EN / ZH
reading or share card for any species, coat and marks; the other 15 look-alike lines are unchanged. A spotted cat or a
two-colour cat now gets the general Thai cat line ("แมวที่เข้ามาอยู่ในบ้านถือเป็นเพื่อนนำโชค ...") as its overview lead.

This file is not product text: no page loads it. Also listed in the owner's expert pack under "แหล่งอ่อน"
(`~/Desktop/LENSIQ-review/expert-pack/04-ดูดวงสัตว์เลี้ยง-แหล่งอ่อน.docx`, not edited from the repo).

## 1. เก้าแต้ม (Kao Taem): "ขาวแต้มค้าขายดี"

- Shown for: a cat with the mark "spots" (any coat)
- Treatise coat: white with nine black spots (head, neck, legs, rump)
- Claim and grade: success in trade (ค้าขายรุ่งเรือง) **[C]**; sources: Cabinet (coat only); postjung / gotoknow [C]
- What the expert is asked: a primary or reliable secondary source (a manuscript copy, a museum or university text) that
  states the trade meaning for this kind; otherwise the line stays hidden.
- TH: ตามความเชื่อในตำราแมวไทย ตัวมีแต้มจุดคล้าย "เก้าแต้ม" ถือเป็นแมวมงคล ว่ากันว่าเสริมการค้าขาย
- EN: In the Thai cat treatise, a spotted coat resembles "Kao Taem", an auspicious kind said to favour trade.
- ZH: 按泰国猫经的说法，带斑点的毛像吉祥猫"九点"（Kao Taem），据说有利生意。

## 2. แซมเศวต (Saem Sawet): "แซมเสวตซื่อสัตย์กตัญญู"

- Shown for: a cat with the coat "bicolour"
- Treatise coat: black with white hairs mixed in, short thin fur, slender; firefly-bright eyes
- Claim and grade: loyal and grateful nature (ซื่อสัตย์และรู้คุณ / กตัญญู) **[C]**; sources: Daily News (coat only); Cabinet;
  postjung [C]
- What the expert is asked: as above, a clear source for the loyal / grateful meaning; also whether "ขนดำแซมขาว" is a fair
  match for the app's "two colours (white and one more)" choice.
- TH: ตามความเชื่อในตำราแมวไทย ขนดำแซมขาวคล้าย "แซมเศวต" ถือเป็นแมวมงคล ว่ากันว่าซื่อสัตย์และรู้คุณ
- EN: In the Thai cat treatise, a dark coat mixed with white resembles "Saem Sawet", an auspicious kind said to be loyal and grateful.
- ZH: 按泰国猫经的说法，黑白相间像吉祥猫"三萨维"（Saem Sawet），据说忠诚又懂得感恩。

## To bring a line back

After the expert names a clear source: add it to docs/PET-READING-RESEARCH.md with its grade, move the entry from
`folkHidden` into `folk` in `lensiq-pet-kb.js` (same place as before: after the Khao Manee line), delete `inactive` and
`reason`, bump `lensiq-pet-kb.js?v=` on petread.html, and re-lock pet-hide-251 in a new relockN/ folder (the owner's word
is needed, since it shows users more than today).
