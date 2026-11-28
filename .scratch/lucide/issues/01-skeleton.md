# 01: Skeleton: app, server, shared lever model, Dockerfile

Status: ready-for-agent
Blocked by: none
Spec: [../spec.md](../spec.md)

Every other issue builds on this one. Keep it small, but make the shared API final.

## What to build

- **App**: Vite, React 19, TypeScript, Tailwind 4 and Vitest at the repository root (npm, Node 24). Pulsar's `package.json` and `vite.config.ts` are a good starting point (`C:/Users/nassi/Desktop/Projets/Health-Monitoring-Software`).
- **Shell**: one scrolling page with a section per screen, responsive (phone and desktop), in the art direction of the spec (rio.vignemale.com). Floating pill top bar with "Lucide", the section links and the member card.
- **Screens** as placeholders, one folder each in `src/screens/<name>/`: `welcome`, `watch`, `hearing-test`, `hearing-simulator`, `vision`, `questionnaire`, `result`. Each has a title and a "Next" button that scrolls to the next section. A small navigation context is enough, and the user can jump to any screen from a hidden debug menu.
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

## Comments

**28 November 2026, done.** Built on branch `claude/busy-dijkstra-cforqr`.

- Changed with the user during the build: one scrolling page (a section per screen) instead of a phone column, responsive on phone and desktop, in the art direction of rio.vignemale.com (see the spec, Tech).
- Shared API, final for issues 03 to 10:
  - `src/levers.ts`: `LEVERS`, `LeverId`, `LeverStatus`, `LeverStatuses`, `TOTAL_SHARE`, `getLever`, `isLeverId`, `initialStatuses`, `priorityActions`.
  - `src/state/CheckupContext.tsx`: `useCheckup()` gives `memberId`, `statuses`, `results` (`dailySteps`, `hearingSrt`, `visionLogMar`, `answers`, `pm25Mean`, `pm25Today`, `pm25Place`) and `setMember`, `setStatus`, `setStatuses`, `setResults`, `setAnswers`, `reset`. Pure helpers and storage in `src/state/checkup.ts`.
  - `src/navigation.tsx`: `useNavigation()` gives `screen` (the section in view), `next(from)`, `back(from)`, `goTo(id)`. Pass your own screen id to `next`.
  - `src/ui/`: `Screen` (a section: `id`, `quiet` grey line, `title`, `lede`, `footer`), `Button`, `Card`, `Label`, `Chip`, `NumberedItem`, `StatusDot`, `cx`. Status colours: `bg-lever-green`, `bg-lever-orange`, `bg-lever-unknown`.
  - Server routes in their own files: `server/routes/members.ts` (issue 03), `server/routes/pathway.ts` (issue 10).
- `docker build .` was checked in the cloud sandbox with its proxy certificate added to a test copy of the Dockerfile; the real Dockerfile needs nothing extra.

**28 November 2026, added with the user.** A sign-in screen with real names: one tap continues as Marc Dubois (U0211) or Claire Moreau (U0875), or the visitor signs in or creates an account (stored in the browser, password hashed). Shared: `src/members.ts` (`DEMO_MEMBERS`, `memberIdForEmail`, `firstName`, `initials`) and `src/state/AuthContext.tsx` (`useAuth()`: `user`, `signIn`, `signUp`, `signInAsDemo`, `signOut`). Signing in sets the check-up member.
