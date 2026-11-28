# The hackathon: logistics

Kept from the first README: the event, the schedule, what the organisers provided and the checklists of the day.

**Alan x Qovery x AWS**, Saturday 28 November 2026, at 117 quai de Valmy, Paris (Alan's offices).

- 70 participants, teams of up to 4 or solo, demo in front of a jury.
- One main health track, plus side challenges (not published yet).
- €6,000 in prizes for the best teams.
- Announced theme: "ship AI products that help people stay healthy" (prevention, not diagnosis).

Pages: [Qovery](https://www.qovery.com/events/ai-health-hack-2-paris) · [Luma](https://luma.com/o1eopuwy) · [team space](https://hackathon2026.qovery.com) · [Discord](https://discord.gg/Nn5YsPJSw)

Source for the information below: the email "AI Health Hack 2: everything you need" from Louis Marie (Luma), received on 27 November.

## Schedule

| Time | Step |
|---|---|
| 9:00 | doors open, breakfast, team formation |
| 9:30 | kick-off (Thryve presents its dataset) |
| 10:00 | development starts |
| 12:30 | lunch |
| **18:00** | **submissions close** |
| 18:15 | first round of pitches |
| 19:30 | final pitches, top 5 teams |
| 20:15 | winners announced |

So there are **8 hours of development**, not 12.

## What is provided

- **Claude on Amazon Bedrock**: Claude Sonnet and Claude Haiku (both can read images), Amazon Titan embeddings. A budget of $150 per team, paid by Qovery (ask Romaric or Morgan on site for more). The team key also works in Claude Code.
- **Deployment on Qovery**: a shared Amazon EKS cluster, one project per team. Qovery deploys from a GitHub, GitLab or Bitbucket repository.
- **Thryve data**: one year of synthetic smartwatch data for 1,000 users (steps, sleep, heart rate, VO2max), with a README. The link and the password are in the email. The archive is for local hackathon work. Keep it outside Git and follow the organizers’ retention instructions. Free trial of the Thryve API: https://www.thryve.health/free-trial
- **Wi-Fi**: `alan-guest`, password shown in the room.
- **Help on site**: Romaric and Morgan (Qovery), Daniel and John (Thryve), the Alan organizers. Setup questions beforehand: Discord or rphilogene@qovery.com.

## Breathing example

Open `/prevention?breathing=example#breathing` and choose **Start camera**. Five seconds after the webcam starts, Lucide shows the signal if it has one. Otherwise, the breathing guide displays a simulated count that advances every four seconds. A measured reading can still take over. Lucide switches the webcam off after one minute or when it has a reading. Use `/prevention#breathing` to save a webcam reading or manual count to the check-up.

## To do tonight

- [ ] Log in at https://hackathon2026.qovery.com with the email you gave Luma (or with GitHub), then create or join the team.
- [ ] Run the setup commands from the team space (coding agent, Qovery CLI, Qovery skill).
- [x] Create a GitHub repository for this folder: Qovery deploys from there ([nassim-arifette/alan-hackathon](https://github.com/nassim-arifette/alan-hackathon)).

## To do Saturday morning

- [ ] 9:00: get the Qovery invitation by email, and the AI key from the team space.
- [ ] Ask what the rules say about code prepared in advance.
- [ ] Note the side challenges announced at the kick-off, especially those from Qovery, AWS and Thryve.
- [ ] Have Alan's doctors approve the story and the safeguards.

## Criteria from the previous edition (April 2026)

Four criteria, each scored out of 10: business potential, health impact, innovation, pitch.
There were also two special prizes, "Best Play" and "Best Precision". Thryve was already on the jury. The winners and what they had in common are in [IDEES.md](IDEES.md).
