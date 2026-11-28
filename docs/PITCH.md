# Lucide pitch: draft

A draft for issue 13, about 3 minutes. Adapt it to the format the organisers give. Every figure is in `docs/FACTS.md` (section in brackets) or `docs/ALAN.md`; the brackets are for us, not for the slides. Run any rewrite through the humanizer skill and `docs/COPY.md`.

## Script

**Hook (20 s)**

Nearly half of dementia cases are linked to 14 risk factors you can change [FACTS 1]. The biggest, with high LDL cholesterol, is hearing loss: 7 % of cases [FACTS 1]. In France, nearly two in three adults with disabling hearing loss don't wear a hearing aid [FACTS 9d], yet Alan already pays for class I hearing aids at €0 [ALAN, FACTS 9a]. The care exists. People don't act on it.

**What Lucide is (20 s)**

Lucide is prevention, not screening. It never tests memory: screening people without symptoms isn't recommended in France [FACTS 11]. It helps Alan members aged 45 to 65 act on what they can change. Every check has the same three beats: a factor you can change, a quick measure of where you stand, one action with the doctor to see and what Alan pays for.

**Demo (90 s)**, signed in as Marc Dubois, a demo member in his fifties.

1. Hearing: a digits-in-noise test with headphones, the same kind of test as WHO's hearWHO app [FACTS 6]. Two minutes.
2. Hear at 70 (headphones on the jury): a dinner as Marc could hear it at 70, then with hearing aids. Wearing hearing aids is associated with 19 % lower risk of long-term cognitive decline [FACTS 2c].
3. Vision: a tumbling E from 1 metre, sized with a bank card, then the room through a cataract and after surgery [FACTS 3, 8].
4. Falls at home: a photo of Marc's hallway. The photo checker marks the rug and the cable, and Claude says what to move first. Falls are the most common cause of head injuries [FACTS 17], and head injury is one of the 14 factors [FACTS 1]. This is prevention at its plainest: move the rug before the fall.
5. The avatar: Marc's body, organ by organ. Achievements turn into Alan Play points for the Alan Shop, a programme more than 30 % of members already use each week [ALAN]. Each check he does lights its organ and earns the same XP, whatever the result. Today's quest comes from his Thryve data; after a short night it becomes a 10-minute stretch, because a rest day counts [FACTS 5].
6. Result: the circle of the 14 factors, and 3 actions written by Claude from facts our code computes. Find an ENT on Alan Map. Shop €0 glasses at Alan Shop.

**Why it works for Alan (30 s)**

Every action lands on a product Alan already runs: Alan Map, Alan Shop, Alan Clinic, Alan Play. Alan Shop revenue grew 80 % in a year, and more than 30 % of members play Alan Play each week [ALAN]. Lucide gives members a reason to use them: acting now on what they can change.

**Trust (15 s)**

The code decides, Claude writes. Thresholds, statuses and reimbursements are computed in code; Claude turns them into plain English and never adds a figure. The mic and the camera stay in the browser; a room photo goes to Claude only when the member asks. Every result ends with a doctor.

**Close (10 s)**

Lucide doesn't look for a disease. It shows you what you can change, and Alan pays for the care.

## Lines to keep exactly

- "Nearly half of dementia cases are linked to 14 risk factors you can change." Never "45 % of dementia is preventable" [FACTS 1].
- Steps: "associated with", never "walking halves your risk" [FACTS 4].
- Falls: "Falls are the most common cause of head injuries (CDC)". Never "preventing falls prevents dementia" [FACTS 17].
- Prevention, not screening: "Lucide never tests memory" [FACTS 11].
- ACHIEVE, if asked: across all participants, hearing aids did not slow cognitive decline; in those most at risk, decline was 48 % lower [FACTS 2a].
- Never cite Jiang 2023: it was retracted [FACTS 0].
- "More than one million people live with dementia in France" [FACTS 9e], never a precise 2026 figure.

## Likely jury questions

- **Why falls in a memory product?** Lucide is prevention for 45 to 65 year-olds: it covers what they can change now. Falls are the most common cause of head injuries (CDC), head injury is one of the 14 dementia factors, and clearing a hallway is the simplest prevention there is [FACTS 1, 17].
- **Isn't a hearing test screening?** It measures a factor you can correct, to pick the next step. Lucide never tests memory [FACTS 11].
- **Is this a medical device?** No. It's an orientation check-up with no diagnosis; it points to a doctor. The wording follows the EU guidance on intended purpose (`docs/COPY.md`).
- **How accurate is the hearing test?** It's a digits-in-noise test, the method behind hearWHO [FACTS 6]. Our cut-off is a provisional rule we'll review with Alan's doctors (issue 12).
- **Why Claude?** To turn coded facts into a short, personal plan in plain English. If the call fails, a template built from the same facts takes over, so the demo never breaks.
- **What data leaves the phone?** Scores and answers only. No audio, no video.
- **Real watch data?** Thryve's synthetic data set today; the code keeps Thryve's data type IDs so the live Thryve API can replace it [FACTS 10].

## Backup video

Record the demo above (signed in as Marc) in case the sound, the mic or the network fails in the room.
