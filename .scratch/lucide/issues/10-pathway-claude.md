# 10: Care pathway written by Claude on Bedrock

Status: ready-for-agent
Blocked by: 01
Spec: [../spec.md](../spec.md)

## What to build

- **Coded facts** in `server/pathways.ts`: for each lever, who to see, the Alan service and its button label, and what Alan covers. Copy them from the "Care pathways" table of the spec, which comes from `docs/ALAN.md` and `docs/FACTS.md`.
- **`POST /api/pathway`**:
  - input: the member (age band, sex), the lever statuses, and the 3 priority actions;
  - the server builds a prompt that holds only those facts, then calls Claude Sonnet through the Qovery AI gateway (Claude on Bedrock);
  - output, as structured output (tool use or a JSON schema): `{ headline, actions: [{ leverId, title, why, steps, alanCovers, cta }] }`;
  - the text is English, assertive and short. It sells Alan's services with confidence, uses no figure that is not in the input, and never gives a personal risk percentage.
- **Configuration** from the environment (issue 02): `ANTHROPIC_BASE_URL` (the Qovery AI gateway), `ANTHROPIC_API_KEY` (the team's App key) and `CLAUDE_MODEL` (`claude-sonnet`; `claude-haiku` is the fast option). Locally they come from `.env`: load it with Node's `--env-file`, never read it otherwise.
- **Protocol**: the gateway also serves Claude Code, so it most likely speaks the Anthropic Messages API: use the Anthropic SDK with `baseURL` and the key, and check with one real call. If it only speaks the OpenAI format, switch to that. Read the `claude-api` skill before writing the call.
- **Fallback**: when the key is missing or the call fails, build the same JSON from a template with the coded facts, and log the error on the server. The demo must never break.
- **On the result screen**: "Writing your plan…" while waiting, then the action cards (in `src/screens/result/`, with issue 09). Each card has its call-to-action button: "Find an ENT on Alan Map", "Shop €0 glasses at Alan Shop", "Join an Alan Play step challenge", "Book a video consultation at Alan Clinic". The buttons are mock-ups: no real deep links.

## Acceptance

- With a key, Claude writes the plan. Without one, the fallback shows the same structure.
- The prompt builder and the fallback have unit tests.
- Claude receives only scores and answers: no audio, no video.
