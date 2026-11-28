# 12: Check with an Alan doctor

Status: ready-for-human
Blocked by: 09
Spec: [../spec.md](../spec.md)

Alan's medical team is on site all day.

## What to do

Show the result screen and `docs/FACTS.md` to a doctor from Alan's medical team, and ask:

1. Are Alan's contracts "contrats responsables"? Alan's site only says "100 % Santé included in all our contracts".
2. Are our thresholds acceptable? Hearing: −7.5 dB SNR. Vision: 5/10. Steps: 3,826 a day. PM2.5: the WHO guideline.
3. Would they word anything differently?
4. When the PHQ-2 score is high, Lucide points to a psychologist through Alan Clinic. Should it also show a crisis line, such as 3114, France's suicide prevention line?
5. The digits-in-noise procedure (24 triplets, 2 dB steps) is not yet checked against its primary source (FACTS 6d). Is that acceptable for an orientation test?
6. Naming: under the EU medical device rules, saying the software is for "prevention" of a disease can make it a medical purpose (docs/COPY.md). Should the UI say "brain health check-up" instead of "dementia-prevention check-up"?
7. The alcohol question now reads "Do you drink more than 21 UK units of alcohol a week?", the Lancet threshold (FACTS 1). Would they rather ask in drinks a day, and with which French equivalent (a "verre standard" is 10 g)?
8. Hearing-aid cover: the app says "Alan pays the other €710". FACTS 9a says the top-up insurance pays it. Is "Alan pays" fine for Alan members?

Write their answers under a `## Comments` heading at the bottom of this file. An agent then updates the rules and the copy.
