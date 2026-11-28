# Lucide: Alan AI Health Hack #2

Project for the AI Health Hack #2 (Alan x Qovery x AWS, 28 November 2026). Lucide is a dementia-prevention check-up for Alan members aged 45 to 65.

- The product spec, source of truth: `.scratch/lucide/spec.md`. The tickets: `.scratch/lucide/issues/`.
- The event, what is provided, how to get the data: `README.md`.
- History, in French: `IDEES.md` (ideas studied, April's winners), `PLAN.md`, `docs/THRYVE.md`.

## Project rules

- Start from scratch: this repository is not a copy of Pulsar (`C:/Users/nassi/Desktop/Projets/Health-Monitoring-Software`). The spec lists the Pulsar modules we copy, with a credit comment.
- Each measurement implements a published method, cited in the code and in the docs.
- Prevention, not a medical device: every result ends with the doctor to see and what Alan reimburses, never with a diagnosis.
- Every figure shown or said at the pitch must be in `docs/FACTS.md`. Every Alan service named must be in `docs/ALAN.md`.
- The tone is assertive: we sell Alan's products with confidence, and never invent one.
- Every piece of user-facing text follows `docs/COPY.md` and goes through the humanizer skill (`.claude/skills/humanizer/`) before it is committed.
- English for the code, the UI, the docs, the spec and the issues. Talk to the user in French.
- The Thryve data is for the hackathon only. The zip is in the private release `thryve-data`, and the local copy `data/thryve/` is ignored by git. Copy it nowhere else, and delete it after the event.
- Never read `.env` files unless the user asks.

## Agent skills

### Issue tracker

Tickets are Markdown files in `.scratch/<feature>/` in this repository. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single context: one `GLOSSARY.md` and `docs/adr/` at the root. See `docs/agents/domain.md`.
