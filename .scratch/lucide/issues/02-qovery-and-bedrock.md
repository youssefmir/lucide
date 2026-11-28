# 02: Qovery deployment and Bedrock key

Status: ready-for-human
Blocked by: 01
Spec: [../spec.md](../spec.md)

This needs your logins: an agent can't do it.

## What to do

1. Log in to https://hackathon2026.qovery.com with the e-mail you gave Luma, then create or join the team.
2. Run the setup commands shown in the team space. If they install a Qovery CLI or a Qovery skill for Claude Code, tell the agent: it can then do steps 4 to 6.
3. Copy the team's AI key for Claude on Bedrock, with its region and model IDs, from the team space.
4. In Qovery, create an application from the private GitHub repository `nassim-arifette/alan-hackathon`. Give Qovery access to the repository, use the Docker build mode with the `Dockerfile` at the root, port 8080, and the health check `/healthz`.
5. Add the environment variables as secrets: the Bedrock key (probably `AWS_BEARER_TOKEN_BEDROCK`, use the name the team space gives), `AWS_REGION` and `BEDROCK_MODEL_ID`.
6. Deploy, then add the public URL to the README.

For local runs, put the same variables in a `.env` file at the root: git ignores it. Never paste the key in a chat, an issue or a commit.

## Acceptance

- The public URL serves the app, and `/healthz` answers.
- Issue 10 can call Claude with the key.
