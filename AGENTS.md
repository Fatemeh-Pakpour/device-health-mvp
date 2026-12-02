# AGENTS.md

Device Health: a single-screen React app that answers a fleet manager's question, "Which of my machines have a problem right now, and which one should I deal with first?" It lists devices with open issues, most important first, with search, a severity filter and a detail panel. The brief is `case-study.md`.

Stack: Vite, React 19, strict TypeScript, TanStack Query v5, MUI 9 (+ Emotion), Vitest, jsdom, React Testing Library and user-event. Dates use native `Intl`.

## Authoritative docs
- Design spec (decisions D1–D13, assumptions A1–A7): `docs/superpowers/specs/2026-12-02-device-health-design.md`. Never edit it.
- Implementation plan (Global Constraints, Review Focus, per-task briefs): `docs/superpowers/plans/2026-12-02-device-health.md`.
- When the two disagree, the spec wins.

## Commands
| Purpose | Command |
|---|---|
| Dev server (one per project: Vite refuses a second) | `npm run dev` |
| Lint (oxlint) | `npm run lint` |
| Typecheck: use this, not `tsc --noEmit`, which checks nothing with these project references | `npm run typecheck` |
| All tests, once | `npm test` |
| One file or test | `npm test -- <file> -t "<name fragment>"` |
| Production build | `npm run build` |

Before handing work back, run lint, typecheck, tests, then the API hash check (plan, Task 1 Step 4). All must pass with no new warnings.

## Architecture (`src/`)
- `api/`: the supplied starter files `mockApi.ts`, `types.ts`, `devices.json`. **Keep them byte-for-byte unchanged**, including `failureRate = 0.15`. Only `devices/useDevices.ts` imports `fetchDevices`, through a dynamic `import()` so the ~180 kB mock data stays out of the main bundle. No component imports `devices.json`.
- `domain/`: pure TypeScript, no React or MUI. Normalization (`normalize.ts`), triage and ranking (`triage.ts`), filters, labels and time formatting.
- `devices/useDevices.ts`: the only TanStack Query hook (query key, `queryFn`, `staleTime`). It holds no loading, error or retry state of its own.
- `app/`: composition. `App` (page state), providers, `createQueryClient()` (holds `retry: 1`), `ErrorBoundary`, `theme` (one `severityColors` map), `useNow`.
- `components/`: presentational MUI components. Props in, no server state.
- `test/`: `fixtures.ts` (`makeDevice`, `makeIssue`, `fleetFixture`, `offContract`, `deferred`), `renderApp.tsx` (retries off), `setup.ts`.

## Rules
- "Open" means `status === 'open'`, checked only through `isOpen()`.
- Bad backend data is handled once, in `normalizeDevices()`, with a `console.warn` per bad value, never during render. Formatting helpers must not throw on bad values: for example, `Intl.DateTimeFormat` throws on an invalid date.
- Request failures come only from query state (`isLoadingError`, `isRefetchError`). `throwOnError` stays off. `ErrorBoundary` is for render errors only.
- MUI core with `sx` only. No DataGrid, icons package, router, schema library or date library. Add no dependency that design decision D10 doesn't list without asking.
- Never commit private or local-only files: `TIME_LOG.md`, `docs/INTERVIEW_PREP.md` and the other paths in `.gitignore`. Don't force-add ignored files or remove `.gitignore` entries.
- **Don't stage, commit, push, stash or rewrite git history unless the developer explicitly asks.** At a commit boundary, stop with a summary and a proposed Conventional Commits message (lower-case imperative, e.g. `feat: add device detail panel`).

## Testing conventions
- Test-first for domain rules and user-visible behaviour. Layout and styling are checked by eye, not tested.
- Tests sit next to the code as `*.test.ts(x)`. Test names match the names the plan quotes.
- App-level tests mock only `fetchDevices` with `vi.mock('../api/mockApi', …)`, render through `renderApp()`, and drive the UI with `user-event`. Query by role and accessible name.
- Plain Vitest assertions: no `jest-dom` (`getBy*` throws, `queryBy*` → `toBeNull()`, `document.activeElement` for focus).
- A test that passes before its code exists must be shown to catch a deliberate break. TanStack Query keeps the old `data` reference for an identical refetch result, so a "refresh" test needs different data.

## Accessibility conventions
- Every interactive element is keyboard-reachable with visible focus. The severity filter is a native `<select>`, and each device name is a real `<button>`.
- Focus moves only on user actions, never on a background refetch. Opening the panel focuses its `h2`. Closing it returns focus to the row's name button, or to `#device-search` if the row isn't listed. When a control disappears, focus goes somewhere sensible (e.g. "Clear filters" → search field).
- Colour is never the only cue: severities and statuses always have text labels. Text must meet WCAG AA (4.5:1). Don't use opacity to mute content, because it lowers chip contrast; use `text.secondary`.
