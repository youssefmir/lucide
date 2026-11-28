# Alan hackathon: AI Health Hack #2

**Alan x Qovery x AWS**, Saturday 28 November 2026, at 117 quai de Valmy, Paris (Alan's offices).

- 70 participants, teams of up to 4 or solo, demo in front of a jury.
- One main health track, plus side challenges (not published yet).
- €6,000 in prizes for the best teams.
- Announced theme: "ship AI products that help people stay healthy" (prevention, not diagnosis).

Pages: [Qovery](https://www.qovery.com/events/ai-health-hack-2-paris) · [Luma](https://luma.com/o1eopuwy) · [team space](https://hackathon2026.qovery.com) · [Discord](https://discord.gg/Nn5YsPJSw)

Source for the information below: the email "AI Health Hack 2: everything you need" from Louis Marie (Luma), received on 27 November.

## Run locally

Lucide needs Node 24 and npm.

```bash
npm install
npm run dev      # the app on http://localhost:5173, the API server on :8787 behind Vite's proxy
npm test         # unit tests (Vitest)
npm run build    # type-check, then build the app into dist/
npm start        # the server alone: serves dist/, /api/* and /healthz on $PORT (default 8787 locally; the Docker image sets 8080)
```

With Docker:

```bash
docker build -t lucide .
docker run --rm -p 8080:8080 lucide
```

Hidden debug menu (jump to any section, reset the check-up): add `?debug` to the URL, tap the "Lucide" wordmark 5 times, or press Shift+D.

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
- **Thryve data**: one year of synthetic smartwatch data for 1,000 users (steps, sleep, heart rate, VO2max), with a README. The link and the password are in the email. The full zip (274 MB, too big for the repository itself) is attached to the draft release [`thryve-data`](https://github.com/nassim-arifette/alan-hackathon/releases/tag/thryve-data), visible to the team only: see "Getting the Thryve data" below. Use is limited to the hackathon: never commit the data or anything built from it, do not copy it anywhere else, and delete it after the event. Free trial of the Thryve API: https://www.thryve.health/free-trial
- **Wi-Fi**: `alan-guest`, password shown in the room.
- **Help on site**: Romaric and Morgan (Qovery), Daniel and John (Thryve), the Alan organizers. Setup questions beforehand: Discord or rphilogene@qovery.com.

## To do tonight

- [ ] Log in at https://hackathon2026.qovery.com with the email you gave Luma (or with GitHub), then create or join the team.
- [ ] Run the setup commands from the team space (coding agent, Qovery CLI, Qovery skill).
- [x] Create a GitHub repository for this folder: Qovery deploys from there ([nassim-arifette/alan-hackathon](https://github.com/nassim-arifette/alan-hackathon), private).

## To do Saturday morning

- [ ] 9:00: get the Qovery invitation by email, and the AI key from the team space.
- [ ] Ask what the rules say about code prepared in advance.
- [ ] Note the side challenges announced at the kick-off, especially those from Qovery, AWS and Thryve.
- [ ] Have Alan's doctors approve the story and the safeguards.

## Criteria from the previous edition (April 2026)

Four criteria, each scored out of 10: business potential, health impact, innovation, pitch.
There were also two special prizes, "Best Play" and "Best Precision". Thryve was already on the jury. The winners and what they had in common are in [IDEES.md](IDEES.md).

## In this folder

- [.scratch/lucide/spec.md](.scratch/lucide/spec.md): the product spec for Lucide, our dementia-prevention check-up for Alan members aged 45 to 65. It is the source of truth.
- [.scratch/lucide/issues/](.scratch/lucide/issues/): the tickets, one file per ticket.
- [docs/FACTS.md](docs/FACTS.md): the verified medical figures, with their sources.
- [docs/ALAN.md](docs/ALAN.md): what Alan offers its members, from public sources: the only Alan services Lucide may name.
- [IDEES.md](IDEES.md) (history, kept in French): all the ideas we looked at, with their verdict.
- [PLAN.md](PLAN.md) (history, kept in French): the chosen project, the modules, the schedule and the pitch.
- [docs/THRYVE.md](docs/THRYVE.md) (history, kept in French): what the Thryve dataset contains.
- [docs/PREVENTION-INTEGRATION.md](docs/PREVENTION-INTEGRATION.md): guest journeys, Alan links and optional Thryve staging setup.
- [docs/PAPIERS.md](docs/PAPIERS.md) (history, kept in French): the methods and APIs for pulse and gaze tracking (previous idea).

## Getting the Thryve data

```
gh release download thryve-data --repo nassim-arifette/alan-hackathon --dir data
```

Then unzip the file into `data/` and rename the folder `hackathon_thryve_wearable_data_1k` to `thryve`, and run `npm run data` to build `server/data/watch-summary.json`. Both are ignored by git: the repository is public, so no Thryve file or summary is ever committed.

Without the data, `node scripts/watch/build-deploy-demo.ts` writes the same file with two made-up demo members (the deployed image does this).
