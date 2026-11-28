# Lucide pitch: draft

A draft for issue 13, about 3 minutes. Adapt it to the format the organisers give. Every figure is in `docs/FACTS.md` (section in brackets) or `docs/ALAN.md`; the brackets are for us, not for the slides. Run any rewrite through the humanizer skill and `docs/COPY.md`.

## Script

**Hook (20 s)**

Nearly half of dementia cases are linked to 14 risk factors you can change [FACTS 1]. Your watch tracks some of them. It can't hear the biggest one: hearing loss, linked to 7 % of cases, level with high LDL cholesterol [FACTS 1].

In France, nearly two in three adults with disabling hearing loss don't wear a hearing aid [FACTS 9d]. Alan already pays for class I hearing aids at €0 [ALAN, FACTS 9a]. The care exists. People don't know they need it.

**What Lucide is (15 s)**

Lucide is a 5-minute check-up in the Alan app for members aged 45 to 65. It tests what the watch can't measure, reads what it can, and ends every result with two things: the doctor to see, and what Alan covers.

**Demo (90 s)**, signed in as Marc Dubois, a demo member in his fifties with a Garmin.

1. Watch: a year of Marc's steps from Thryve. Over the last three months he walked about 3,000 steps a day [demo data: `server/data/watch-summary.json`, U0211, last 90 days]. From 3,826 steps a day, dementia risk is 25 % lower in a study of 78,430 adults [FACTS 4]. The lever turns orange.
2. Hearing: a digits-in-noise test with headphones, the same kind of test as WHO's hearWHO app [FACTS 6]. Two minutes, in the browser.
3. Hear at 70 (headphones on the jury): the same dinner as Marc could hear it at 70, then with hearing aids. Wearing hearing aids is associated with 19 % lower risk of long-term cognitive decline [FACTS 2c].
4. Vision: a tumbling E from 1 metre, calibrated with a bank card. Then the room through a cataract, and after surgery [FACTS 3, 8].
5. Result: the circle of the 14 levers, and 3 actions written by Claude from facts our code computes. Find an ENT on Alan Map. Shop €0 glasses at Alan Shop. Join an Alan Play step challenge.

**Why it works for Alan (30 s)**

Every action lands on a product Alan already runs: Alan Map, Alan Shop, Alan Play, Alan Clinic. Alan Shop revenue grew 80 % in a year, and more than 30 % of members play Alan Play each week [ALAN]. Lucide sends them there for a reason their members care about: their memory.

**Trust (15 s)**

The code decides, Claude writes. Thresholds, statuses and reimbursements are computed in code; Claude turns them into plain English and never adds a figure. Mic and camera stay in the browser. Lucide is an orientation check-up, not a diagnosis, and every result ends with a doctor.

**Close (10 s)**

Your watch counts your steps. Lucide checks the rest, and Alan pays for the care.

## Lines to keep exactly

- "Nearly half of dementia cases are linked to 14 risk factors you can change." Never "45 % of dementia is preventable" [FACTS 1].
- Steps: "associated with", never "walking halves your risk" [FACTS 4].
- ACHIEVE, if asked: across all participants, hearing aids did not slow cognitive decline; in those most at risk, decline was 48 % lower [FACTS 2a].
- Never cite Jiang 2023: it was retracted [FACTS 0].
- "More than one million people live with dementia in France" [FACTS 9e], never a precise 2026 figure.

## Likely jury questions

- **Is this a medical device?** No. It's an orientation check-up with no diagnosis; it points to a doctor. The wording follows the EU guidance on intended purpose (`docs/COPY.md`).
- **How accurate is the hearing test?** It's a digits-in-noise test, the method behind hearWHO [FACTS 6]. Our cut-off is a provisional rule we'll review with Alan's doctors (issue 12).
- **Why Claude?** To turn coded facts into a short, personal plan in plain English. If the call fails, a template built from the same facts takes over, so the demo never breaks.
- **What data leaves the phone?** Scores and answers only. No audio, no video.
- **Real watch data?** Thryve's synthetic data set today; the code keeps Thryve's data type IDs so the live Thryve API can replace it [FACTS 10].

## Backup video

Record the demo above (signed in as Marc) in case the sound, the mic or the network fails in the room.
