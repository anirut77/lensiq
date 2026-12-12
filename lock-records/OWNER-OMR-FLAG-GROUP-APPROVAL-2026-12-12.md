# OMR blank-row group and flag-rate gate approval (owner, 2026-12-12 07:27, inbox entry 108 item 1; parked 48 closed)

Owner, entry 108 item 1 (verbatim from OWNER-INBOX-2026-11-21.md):
> 1. **48 OMR — approved:** blank rows go in their own group "ข้อว่าง N ข้อ" with one button "ยืนยันว่างทั้งหมด" (teacher still sees every blank; never auto-confirmed). Other uncertain rows stay highlighted one by one. 0 silent stays locked. Report the flag rate excluding the blank group separately. Then merge omr-flow (OMR stays off for customers).

What this approval changes (team T4, branch omr-flow-1212, relock10 in ~/LENSIQ-field/evals/omr-x/relock10/, locked BEFORE the code):
- The locked gate `tools/omr-x-flag.mjs` (relock1, entry 98) checks "extra flags on clear rows of the clear-phone subset <= 10 %" EXCLUDING the blank group. The blank group means the rows of a read sheet whose reader reason is "blank". These are exactly the rows the result screen lists under 'ข้อว่าง N ข้อ'. Blank-group rows are left out of both the top and the bottom of the fraction. The rate INCLUDING the blank group is still printed next to it for comparison, and so is the number of blank-group rows that have a mark in the truth.
- The screen wording changes. The group reads 'ข้อว่าง N ข้อ' (EN 'Empty questions: N', ZH '空白题 N 道'). Its one button reads 'ยืนยันว่างทั้งหมด' (EN 'Confirm all empty', ZH '全部确认为空白'). The locked e2e tests omr-blank-group-1208 and omr-honest-1208 are relocked to this wording. omr-blank-group-1208 also checks that the 'confirm the unflagged' button never confirms an empty row.

What stays as locked (no other locked limit changes):
- 0 silent rows.
- 100 % of ambiguous rows flagged or refused. Blank-group rows still count as flagged rows that need the teacher's tap.
- The 10 % figure, the clear-phone subset and the sets.
- The held-out sets.
- Break gates 3 and 4 (omr-xfix3-1207, omr-xfix4-1207).
- Every other omr, omr-x, omr-g-1206 and omr-xfix gate.
- Blank rows are never confirmed automatically, and each one stays listed.
- OMR stays OFF for customers. No switch is changed.

Text above is the team's record of the owner's words in entry 108; the owner's own words remain in OWNER-INBOX-2026-11-21.md.
