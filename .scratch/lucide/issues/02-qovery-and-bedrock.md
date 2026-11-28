# 02: Qovery deployment and AI gateway key

Status: ready-for-human
Blocked by: 01
Spec: [../spec.md](../spec.md)

This needs your logins: an agent can't do it.

## What to do

1. Log in to https://hackathon2026.qovery.com with the e-mail you gave Luma, then create or join the team.
2. Run the setup commands shown in the team space. If they install a Qovery CLI or a Qovery skill for Claude Code, tell the agent: it can then do steps 4 to 6.
3. The team space shows the AI gateway: a **Base URL** (`https://…-gtw.qovery.dev`), a **Coding key** for Claude Code on laptops ($120) and an **App key** for the deployed app ($30, kept so a long day of coding can't stop the demo). Models: `claude-sonnet`, `claude-haiku`, `titan-embed`. The app uses the App key.
4. In Qovery, open the project `team-Lucide`. Do **not** create a cluster: the event provides a shared one. Create an environment (Production), then an application from the private GitHub repository `nassim-arifette/alan-hackathon`. Give Qovery access to the repository, use the Docker build mode with the `Dockerfile` at the root, port 8080, and the health check `/healthz`.
5. Add the environment variables: `ANTHROPIC_BASE_URL` (the Base URL), `ANTHROPIC_API_KEY` (the App key, as a secret) and `CLAUDE_MODEL=claude-sonnet`.
6. Deploy, then add the public URL to the README.

For local runs, put the same variables in a `.env` file at the root: git ignores it. Never paste the key in a chat, an issue or a commit.

## Acceptance

- The public URL serves the app, and `/healthz` answers.
- Issue 10 can call Claude with the key.
