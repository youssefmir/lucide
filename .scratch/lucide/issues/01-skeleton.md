# 01: Skeleton: app, server, shared lever model, Dockerfile

Status: ready-for-agent
Blocked by: none
Spec: [../spec.md](../spec.md)

Every other issue builds on this one. Keep it small, but make the shared API final.

## What to build

- **App**: Vite, React 19, TypeScript, Tailwind 4 and Vitest at the repository root (npm, Node 24). Pulsar's `package.json` and `vite.config.ts` are a good starting point (`C:/Users/nassi/Desktop/Projets/Health-Monitoring-Software`).
- **Shell**: a phone-width column centred on desktop. A clean, friendly health-app look: white background, rounded cards, one accent colour, large type. A top bar with "Lucide" and the member card.
- **Screens** as placeholders, one folder each in `src/screens/<name>/`: `welcome`, `watch`, `hearing-test`, `hearing-simulator`, `vision`, `questionnaire`, `result`. Each has a title and a "Next" button. A simple state machine is enough for navigation, and the user can jump to any screen from a hidden debug menu.
- **`src/levers.ts`**:
  - the 14 levers of the spec table: `id`, `label`, `share` (in %), `lifeStage`, `source`;
  - `type LeverStatus = 'green' | 'orange' | 'unknown'`;
  - `priorityActions(statuses)`: the orange levers by share, then the unknown ones by share, top 3.
- **Check-up state**: a React context with the member id, the lever statuses and the raw results (hearing SRT, vision logMAR, questionnaire answers, PM2.5). Saved to `localStorage` inside try/catch. A `reset()` function.
- **Server** (`server/index.ts`, Hono, run by Node 24 or `tsx`):
  - serves `dist/` and `GET /healthz`;
  - stubs `GET /api/members`, `GET /api/members/:id` and `POST /api/pathway` with placeholder JSON;
  - reads the port from `PORT` (default 8080).
- **Docker**: a multi-stage `Dockerfile` (`npm ci` and `npm run build`, then a slim Node 24 image that runs the server) and a `.dockerignore`.
- **npm scripts**: `dev` (Vite with a proxy to the server), `build`, `start`, `test`.
- **README**: a short "Run locally" section, in English.

## Acceptance

- `npm run dev` shows the shell, and every placeholder screen can be reached.
- `npm test` passes, with unit tests for `priorityActions`.
- `docker build .` succeeds, and the container serves the app and `/healthz` on `$PORT`.

## Notes

- Everything the user sees is in English.
- Issues 03 to 10 run in parallel after this one. They only touch their own screen folder and their own server route. `src/levers.ts` and the state context must not need changes after this issue: think their API through now.
