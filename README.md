<div align="center">

# Lucide

**Prevention, in a few minutes.**
Short checks on what you can still change: your hearing, your vision, your home, your heart, your sleep.
Each one ends with one next step, the doctor to see, and what Alan pays for.

[**Open Lucide**](https://p8080-z3ddee365-z61020fa3-gtw.z3bfa4a28.rustrocks.me/) · Built in a day at the AI Health Hack #2 (Alan × Qovery × AWS, Paris, 28 November 2026)

![Lucide's landing page: the 3D body, organ by organ](docs/screenshots/landing.webp)

</div>

## Try it in two minutes

1. Open [the live app](https://p8080-z3ddee365-z61020fa3-gtw.z3bfa4a28.rustrocks.me/) on a laptop and pick **Marc Dubois** under *Try it with a demo member*: a man in his fifties with a Garmin watch.
2. Put on headphones for the hearing checks. The vision check asks for a bank card, to size the screen.
3. Tap any organ on the body to open its check, or go straight to **Summary** for the plan.

The tests run in the browser. The microphone and the camera stay on your device; only scores and answers reach the server.

## What you can do

### Light up your body

Every check lights an organ: memory, hearing, vision, heart, breathing, blood sugar, sleep and falls. A quest of the day comes from your own steps and sleep. After a short night it turns into a stretch, because a rest day counts too.

![The prevention page: the avatar and today's quest, written by Claude](docs/screenshots/avatar.webp)

### Hear your future

Five beeps that fade out tell how old your ears sound. Lucide puts that next to the median for people your age, from the ISO 7029 standard, today and at 70.

![Your ears against people your age, today and at 70](docs/screenshots/ears-age.webp)

Then a dinner in a busy restaurant plays the way your own ears would hear it at 70, and again with hearing aids. The spectrum shows in orange what you would lose, while it plays.

![The dinner at 70, with the live spectrum](docs/screenshots/dinner-at-70.webp)

![The audiogram: you today, you at 70, and the median for men of 70](docs/screenshots/audiogram.webp)

### See through a cataract

A tumbling E from one metre gives your acuity, compared with people your age. Then drag the line across a room seen through a cataract, at three stages, and remove it. With the camera on, it is your own room.

![A room through a moderate cataract, before and after](docs/screenshots/cataract.webp)

### Clear the path before you trip

Take a photo of your hallway. Object detection and segmentation run in the browser and mark the rug, the cable and the box in the way, each with what to do. Claude can take a second look on request. The chair test (five rises) is compared with people your age.

![The hallway example, with the hazards marked](docs/screenshots/falls.webp)

### Get a plan you can book

Claude writes the plan from facts the code computes: who to see, what Alan covers, and one button that opens the right Alan service (Alan Map, Alan Shop, Alan Clinic, Alan Play). On a phone with the Alan app, Alan Map opens in the app.

![The plan written by Claude, each action with its Alan button](docs/screenshots/plan.webp)

### Collect your stamps

Each check and each quest earns XP and stamps in a prevention passport. Stamps turn into Alan Play points to spend in the Alan Shop. The cover you already have (glasses and hearing aids at €0 under 100 % Santé) shows once the matching check is done.

![The rewards page: Alan Play points and the prevention passport](docs/screenshots/rewards.webp)

The heart, blood sugar, sleep and breathing checks work the same way: a short measure or a few questions, one next step, and a summary you can download for your appointment.

## How it stays trustworthy

- **The code decides, Claude writes.** Thresholds, statuses and reimbursements are computed in code. Claude turns them into plain English and is never allowed to add a figure. If the call fails, a template built from the same facts takes over.
- **Every figure has a source.** Medical figures and age norms are in [docs/FACTS.md](docs/FACTS.md); Alan's services and the pages behind every button are in [docs/ALAN.md](docs/ALAN.md).
- **People your age as the yardstick.** Results sit next to the typical result for your age group. The 14 dementia factors of the Lancet Commission 2024 show their share of cases in the population, and memory is one result among the others.

## The hackathon challenges

| Challenge | What Lucide brings |
|---|---|
| **Alan Play**, topic 3 (player stats) | at-home self-tests (beeps, the E, five chair rises) compared with people your age, XP for showing up whatever the result |
| **Alan Play**, topic 2 (just-right challenge) | a daily quest from Thryve steps and sleep, gentler after a short night |
| **Thryve, Spot it early** | a change-point on weekly steps and sleep spots when a habit shifted |
| **Qovery** | deployed on Qovery, Claude on Bedrock through the team's gateway |

## Run it locally

Lucide needs Node 24 and npm.

```bash
npm install
npm run dev      # the app on http://localhost:5173, the API on :8787 behind Vite's proxy
npm test         # unit tests (Vitest)
npm run build    # type-check, then build into dist/
npm start        # the server alone: dist/, /api/* and /healthz on $PORT
```

With Docker, as on Qovery:

```bash
docker build -t lucide .
docker run --rm -p 8080:8080 lucide
```

Claude reads `ANTHROPIC_BASE_URL` and `ANTHROPIC_API_KEY`, or `HACKATHON_AI_BASE_URL` and `HACKATHON_AI_KEY`, and `CLAUDE_MODEL` (default `claude-sonnet`). Without a key, the plan comes from the template.

Handy in a demo: `?member=U0123` opens another watch profile, `?demo` shows the short-night switch, `?debug` (or Shift+D) opens a menu to jump between screens and reset the check-up.

### Thryve data

The Docker image ships two made-up demo members, so nothing from the hackathon dataset is ever in the repository. To use the event data locally, unpack it under `data/thryve/`, run `npm run data`, and start the server with `LUCIDE_USE_LOCAL_THYRVE=1`. Both the data and the summary built from it are ignored by git.

## Built with

React 19, TypeScript, Vite and Tailwind 4 in the browser; Node 24 and Hono on the server; Three.js for the avatar; Web Audio for the hearing checks; transformers.js (OWL-ViT and SlimSAM) for the hallway photo; Claude Sonnet on Amazon Bedrock through the Qovery AI gateway; Vitest for 400+ tests. Wearable data from [Thryve](https://www.thryve.health/).

Anatomy from BodyParts3D and HuBMAP (CC BY 4.0) on a MakeHuman body (CC0). Hearing curves from ISO 7029 (2000 edition). Age norms from UK Biobank (steps), Warden et al. 2022 (chair rises) and Peñaloza & Kwon 2025 (acuity).

## In this repository

- [.scratch/lucide/spec.md](.scratch/lucide/spec.md): the product spec, the source of truth.
- [docs/FACTS.md](docs/FACTS.md): the verified figures and their sources.
- [docs/ALAN.md](docs/ALAN.md): Alan's services, and the checked links behind the buttons.
- [docs/PITCH.md](docs/PITCH.md): the pitch and the demo path.
- [docs/DEMO.md](docs/DEMO.md): what the demo accounts simulate, and what is always measured live.
- [docs/PREVENTION-INTEGRATION.md](docs/PREVENTION-INTEGRATION.md): the prevention checks and the Alan hand-off.
- [docs/HACKATHON.md](docs/HACKATHON.md): the event's logistics.
- [IDEES.md](IDEES.md), [PLAN.md](PLAN.md), [docs/THRYVE.md](docs/THRYVE.md), [docs/PAPIERS.md](docs/PAPIERS.md): history, kept in French.
