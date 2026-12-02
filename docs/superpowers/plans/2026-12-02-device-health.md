# Device Health MVP: implementation plan

> **For the implementing agent:** use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to carry out this plan task by task. Execution steps use `- [ ]` checkboxes. Whichever execution mode you use, follow the manual commit workflow in Global Constraints: **the developer stages and commits; you never do.**

**Goal:** Build a single-screen React + TypeScript app that answers Jonas's question, *"Which of my machines have a problem right now, and which one should I deal with first?"*, by listing devices with open issues, most important first, with search, a severity filter and a detail panel.

**Architecture:** TanStack Query owns the API data. `useDevices()` wraps `useQuery`, and its `queryFn` runs `fetchDevices()` and then `normalizeDevices()`, so components only ever see normalized `HealthDevice[]`. Pure functions in `src/domain/` own the derived triage values: `isOpen`, the representative issue, `DeviceRow`, the ranking comparator, filter matching and time formatting. `App` owns the search, severity filter and `selectedDeviceId` in local `useState` and derives the visible rows from the query data on each render. MUI components in `src/components/` only render the props they are given.

**Tech stack:** Vite (`react-ts` template), React, strict TypeScript, TanStack Query, MUI (`@mui/material` + `@emotion/react` + `@emotion/styled`), Vitest + jsdom + React Testing Library + `@testing-library/user-event`, and native `Intl`. All of these are approved in design D10. None are installed yet (see Global Constraints → Dependencies).

**Spec:** [`docs/superpowers/specs/2026-12-02-device-health-design.md`](../specs/2026-12-02-device-health-design.md) (the design: D1–D13, A1–A7). Requirements come from [`case-study.md`](../../../case-study.md) (R1–R6 = MVP items 1–6). There is no visual reference, because the brief has no mockups on purpose and neither the spec nor the earlier plan points to a design file.

---

## Global Constraints

These apply to every task. Each task's own requirements include this section.

**Repo state (verified 2026-12-02).** The branch is `develop` (tracking `origin/develop`). Tracked files: `README.md` (starter kit), `case-study.md`, `devices.json`, `mockApi.ts`, `types.ts`. Untracked: `.gitignore`, `docs/`. There is no `package.json`, no `AGENTS.md`, no source, no tests and no architecture or convention docs. The conventions below therefore come from the brief, the starter `README.md`, the `mockApi.ts` header and the design spec. Node v24.16.0 and npm 11.13.0 are available.

**Layering**
- `src/api/`: the starter files `mockApi.ts`, `types.ts` and `devices.json`, **byte-for-byte unchanged**, including the default `failureRate = 0.15` (brief, `mockApi.ts` header, D10). Only `src/devices/useDevices.ts` imports `fetchDevices`. No component imports `devices.json` (starter README).
- `src/domain/`: pure TypeScript with no React or MUI. Normalized types, normalization, triage rules, filters, labels and time formatting.
- `src/devices/useDevices.ts`: the only TanStack Query hook. It holds the query key, the `queryFn` and `staleTime` (D2, D9). It keeps no loading, error or retry state of its own.
- `src/app/`: composition. `App` (page state), providers, query client, error boundary, theme and the `useNow` clock.
- `src/components/`: presentational MUI components. They take props and hold no server state.

**Data and error handling**
- "Open" means `status === 'open'`, through `isOpen()` only (D3, A7).
- Bad backend data is handled once, in `normalizeDevices()`. Each invalid value is logged there with `console.warn`, never during render (D5).
- Request failures are shown only from query state (`isLoadingError`, `isRefetchError`). TanStack Query's `throwOnError` stays off (its default). The hand-written `ErrorBoundary` catches render errors only (D13).
- `retry: 1` is set as a default in `createQueryClient()`, not in the hook, so tests can turn retries off with `createQueryClient({ retry: false })` (D10). See Flagged for review #5.

**Styling and design system (D10, D11)**
- MUI core only: `Table`, `Paper component="aside"`, `Stack`, `Alert`, `Button`, `TextField`, `Chip`, `LinearProgress`, `Typography`. Style with `sx`, and use `styled()` only for styling reused in several places. One small theme in `src/app/theme.ts` with one shared `severityColors` map, where Unknown has its own distinct treatment and selected-row styling does not reuse severity colours.
- No DataGrid, no icons package, no router (D8), no schema library (D5), no date library (D10: `Intl`).
- Visible keyboard focus on every interactive element. The severity filter is a native `<select>` (D11).

**Dependencies.** Install only what D10 lists, plus the peer and template packages named in Flagged for review #3. Nothing else.

**Protected areas.** Do not edit:
- `src/api/*` after the move. While developing you may change the failure rate locally for a manual check (allowed by the `mockApi.ts` header), but revert it before any commit and verify with the hash check in Task 1.
- `docs/superpowers/specs/2026-12-02-device-health-design.md`.
- The private files `TIME_LOG.md` and `docs/INTERVIEW_PREP.md` (gitignored, never committed).
- The existing `.gitignore` entries (merge new ones, don't overwrite).

**Out of scope (agreed):** Acknowledge (D1), large-fleet mode, virtualization and server-side pagination (spec "Out of scope"), polling and server push (D9), routing and a 404 page (D8, D13).

**Way of working (D12, carried over from the previous plan)**
- Get a fetched list on screen early (Task 2), then add the domain rules test-first as they are wired in.
- Selective TDD: pure Vitest tests for the domain rules, and RTL + `user-event` tests only where behaviour matters (fetch states, refresh, filters, panel and focus, ErrorBoundary). Layout is checked by eye, not with styling tests.
- `NOTES.md` (repo root) collects README material from Task 1 onwards. Each task appends its decisions, surprises and AI notes. Task 8 folds it into `README.md` and deletes it.
- Timebox: 3–4 h in total (brief). The private budget is in `TIME_LOG.md`. **More than 20 min behind a checkpoint:** stop and ask the developer which item to cut. The previously agreed cut order was (1) "Updated X ago", (2) the "hidden by filters" panel message, (3) responsive polish beyond usable stacking. **Never cut:** keyboard access, a usable narrow layout, R1–R6, the README, the domain tests, the failed-refresh test.

**Commit-message style.** Conventional Commits, lower-case imperative, as in the existing history (`docs: add case study brief and starter kit`, `chore: add Device Health starter kit`). Every task gives its exact message. Never squash (brief).

**Checks** (scripts created in Task 1; the Vite template has no `test` or `typecheck` script yet):
| Script | Command | Purpose |
|---|---|---|
| `npm run lint` | `oxlint` (template default; see Flagged #3) | Lint |
| `npm run typecheck` | `tsc -b` | Type-check every project reference. The root `tsconfig.json` has `"files": []`, so `tsc --noEmit` at the root checks nothing |
| `npm test` | `vitest run` | All tests, once |
| `npm run build` | `tsc -b && vite build` (template) | Production build |

- **Targeted run:** `npm test -- <file> -t "<test name fragment>"`.
- **Before every commit:** run `npm run lint`, then `npm run typecheck`, then `npm test`, then the API hash check (Task 1, Step 4). All must pass with no new warnings.
- **At the end (Final Task):** the same four, plus `npm run build`.

**Commit boundary (every task).** Stop. Summarise: files changed, tests added (by name), check results with pass counts, review findings (fixed, and Minor ones left for the developer). Propose the exact commit message. **Wait** until the developer says they have committed or tells you to continue. Never run `git add`, `git commit`, `git stash`, `git mv` or any command that stages or rewrites history.

**Review checkpoint procedure** (every task, Step 5, after the checks pass and before the commit stop)
1. Run the `code-review` skill at `low` on the uncommitted changes (`/code-review low`). Tell it to include the untracked files that `git status` lists, because new files aren't in `git diff`. If the task's Step 5 lists a Focus, check those items as well. In subagent-driven mode, the reviewer also gets this task, the spec sections it cites and its Review Focus entries.
2. Fix **Critical** and **Important** findings in the same task, test-first. For a behaviour regression, first add a test that reproduces it and watch it fail, then fix it. For copy, documentation or type findings, use the direct check (re-read the copy against this plan, or run `npm run typecheck`).
3. List **Minor** findings in the commit-boundary summary for the developer to decide on.

**Flagged for review** (decisions this plan makes or needs; none of them blocks the other tasks)
1. **Starter-file location.** The plan moves the root `mockApi.ts`, `types.ts` and `devices.json` into `src/api/` with plain `mv` (bytes unchanged), so only one copy exists (starter README: "for example `src/api/`"). The previous plan left this open. If you want the root originals kept, Task 1 copies instead of moving.
2. **Root `README.md`.** The starter-kit README is replaced in Task 1 by the hand-in README skeleton (the nine brief sections). Its one rule (don't read the JSON directly) is kept as a constraint above.
3. **Packages beyond D10's list.** RTL 16 requires `@testing-library/dom` as a peer dependency (verified in RTL docs), the same kind of item as the Emotion peers. The current `react-ts` template also ships `oxlint` (linting) and `@types/node`. Each needs a one-line "why" in the README (brief). `@testing-library/jest-dom` is **not** added: tests use plain Vitest assertions (`getBy*` throws, `queryBy*` → `toBeNull()`, `document.activeElement`). Tell me if you want it.
4. **Typecheck command.** The spec's S1 note says `tsc --noEmit`. With the template's project references that checks nothing, so the plan uses `tsc -b`. Same intent, different command.
5. **`retry: 1` placement.** It lives in `createQueryClient()` defaults rather than in `useDevices`, because hook-level options override client defaults and D10 requires retries off in tests. The behaviour is unchanged. D2's "the hook holds the query options" is then only partly true (key, `queryFn` and `staleTime` stay in the hook).
6. **No optional task.** The design names no optional task (Acknowledge is out of scope by D1). The old three-item cut list is kept as a contingency that needs your approval at the time (see Way of working).
7. **Copy and edge rules the spec leaves open**, decided here: all user-facing copy in the task Behaviour tables; a past time under 60 s shows "Just now"; Refresh is disabled while a request is in flight; search matches the real asset name only, so "unnamed" does not find "Unnamed asset" rows; when the selected row isn't in the list, closing the panel moves focus to the search field; `en-GB` locale with the browser's time zone.
8. **Time.** TDD plus a review checkpoint on every task is tight for 3–4 h. Watch `TIME_LOG.md`.
9. **Untracked plan and spec.** `docs/superpowers/` is untracked. Commit it before Task 1 if you want it in the history (suggested message: `docs: add design and implementation plan`).

---

## Phases

Every task runs the review checkpoint (`code-review` at `low`) before its commit stop. The last column names the tasks that also get an extra Focus list.

| Phase | Tasks | Outcome | Review checkpoint |
|---|---|---|---|
| 1. Foundation | Task 1 | Vite app runs. Lint, typecheck and tests run. API files moved unchanged. `ErrorBoundary`, providers and shared test helpers exist `code-review` at `low`, plus the direct checks (API hash check, typecheck) |
| 2. Data on screen | Tasks 2–3 | Normalized fleet loads with loading, error and Retry states. Only devices with open issues are listed, with five of the six R2 columns | **Task 2** (request-state handling: first-load error vs. Retry, silent retry) |
| 3. Triage | Tasks 4–5 | Default "most important first" order. Search + "Highest open severity" filter. Both empty states | **Task 4** (ranking answers Jonas's question), **Task 5** (filter semantics and empty states) |
| 4. Freshness and detail | Tasks 6–7 | Last-seen column with fallbacks. Refresh, "Updating…", "Updated X ago", failed-refresh banner. Detail panel with all issues, its states and focus handling | **Task 6** (refetch error vs. load error), **Task 7** (selection, focus and refresh interactions) |
| 5. Hand-in | Task 8, Final Task | README complete. All checks green. Manual unhappy-path checks done. Hand-in notes ready | **Final Task: fresh whole-branch review** against the brief, the spec and the Review Focus |

---

## Review Focus

Scenario → expected behaviour → named test in Task N

1. A device has an open critical **and** an open warning, and Jonas filters on Warning → the device is **not** shown (the filter uses the highest open severity), and it **is** shown under Critical → `filters > a critical+warning device appears under Critical, not Warning` in **Task 5**.
2. Two critical devices: A has 2 open criticals, B has 1 critical and 3 warnings → A ranks first (count at the worst severity, not the total) → `ranking > ranks more open issues at the worst severity first` in **Task 4**.
3. Every ranking key ties → order falls back to device `id` and does not depend on input order → `ranking > falls back to device id when everything else ties` and `ranking > gives the same order regardless of input order` in **Task 4**.
4. An open issue with `severity: null` (dev_0131) → shown as Unknown, ranked after every critical and before every warning → `ranking > ranks critical before unknown before warning before info` in **Task 4** (normalization in `normalize > maps a null severity to 'unknown' and warns`, **Task 2**).
5. A device lists the same open issue ID twice (dev_0076) → counted once → `rows > toDeviceRow counts open issues only, after duplicates are removed` in **Task 3**.
6. A device has only acknowledged or resolved issues → not listed → `rows > buildDeviceRows excludes devices with no issues or only acknowledged or resolved issues` in **Task 3**.
7. The first load fails on both attempts → error alert with Retry, no list, not the ErrorBoundary fallback. Retry → "Retrying…" → list → `App fetch > shows an error with Retry when the first load fails, and loads on Retry` in **Task 2**.
8. The first attempt fails once → one silent retry, so Jonas sees the list and no error. Two failures → error after exactly two calls → `queryClient > retries a failed load once before showing an error` in **Task 2**.
9. Refresh fails while a device is selected → warning banner, the same rows and the panel's issues stay → `App detail > a failed refresh keeps the list and the open panel` in **Task 7**.
10. A successful refresh no longer contains the selected device → panel shows "This machine is no longer available" with Close → `App detail > shows an unavailable state when a refresh removes the selected device` in **Task 7**.
11. The filters hide the selected device → selection kept, panel shows "This machine is hidden by your current filters.", and Close moves focus to the search field → `App detail > keeps the selection when filters hide the row and says so` in **Task 7**.
12. Jonas switches from one device to another → the panel shows only the new device → `App detail > switching devices shows only the newly selected device` in **Task 7**.
13. Clicking the device-name button inside a clickable row → the device is selected exactly once → `DeviceTable > clicking the device name selects the device exactly once` in **Task 7**.
14. The search is padded or only whitespace → trimmed, and whitespace-only counts as no search → `filters > ignores leading and trailing whitespace in the search` in **Task 5**.
15. A device with `asset.name: null` → shows "Unnamed asset" and is found by serial. "unnamed" does not match it → `filters > finds an unnamed device by serial but not by its fallback label` in **Task 5**.
16. Filters match nothing, vs. a fleet with no open issues → two different states. Only the first has "Clear filters" → `App filters > shows the no-matches state naming the active filters, and Clear filters restores the list` and `App filters > shows the no-open-issues state without a Clear button` in **Task 5**.
17. `lastSeenAt` exactly 10 min vs. 10 min + 1 ms in the future (dev_0046-style clock skew) → "Just now" vs. the exact time + "Timestamp is in the future" → `formatLastSeen > shows 'Just now' exactly at the 10-minute tolerance` and `formatLastSeen > shows the exact time and a future warning just past the tolerance` in **Task 6**.
18. `lastSeenAt` is null (dev_0034) or unparseable → "Last seen unavailable" → `formatLastSeen > shows 'Last seen unavailable' for a missing or unparseable timestamp` in **Task 6**.
19. Jonas clicks Refresh again while a request is in flight (race) → the button is disabled and "Updating…" shows, so no request is cancelled or duplicated → `App refresh > Refresh shows Updating… and is disabled while the request is in flight` in **Task 6**.
20. A component throws while rendering → "Something went wrong" with Reload, not a blank page → `ErrorBoundary > shows a fallback with a Reload button when a child throws` in **Task 1**.

Not applicable: navigation resets (no routing, D8) and conflicting updates (no mutations; Acknowledge is deferred, D1).

---

## File Structure

| File | Responsibility |
|---|---|
| **Create** `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `src/main.tsx`, `public/` (from the Vite `react-ts` template) | App shell and tooling. `vite.config.ts` also holds the Vitest `test` block. `tsconfig.app.json` adds `resolveJsonModule: true` and turns `erasableSyntaxOnly` off |
| **Modify** `.gitignore` | Merge in the template's entries that are missing. Keep every existing line |
| **Modify** `README.md` | Replaced by the hand-in README: skeleton in Task 1, completed in Task 8 |
| **Create** `NOTES.md` | Running README notes (D12). Deleted in Task 8 |
| **Move** `mockApi.ts`, `types.ts`, `devices.json` → `src/api/` | Unchanged backend boundary |
| **Create** `src/app/queryClient.ts` | `createQueryClient()` |
| **Create** `src/app/theme.ts` | MUI theme and `severityColors` |
| **Create** `src/app/ErrorBoundary.tsx` + `ErrorBoundary.test.tsx` | D13 fallback |
| **Create** `src/app/AppProviders.tsx` | ErrorBoundary → QueryClientProvider → ThemeProvider + CssBaseline |
| **Create** `src/app/App.tsx` | Page composition. Owns `filters` and `selectedDeviceId`, reads `useDevices()` |
| **Create** `src/app/useNow.ts` | Re-renders every 30 s for relative times |
| **Create** `src/app/App.smoke.test.tsx`, `App.fetch.test.tsx`, `App.list.test.tsx`, `App.filters.test.tsx`, `App.refresh.test.tsx`, `App.detail.test.tsx` | RTL tests, one file per task |
| **Create** `src/app/queryClient.test.tsx` | The D2 silent-retry test |
| **Create** `src/devices/useDevices.ts` | `useQuery` wrapper |
| **Create** `src/domain/healthTypes.ts` | Normalized types |
| **Create** `src/domain/normalize.ts` + `normalize.test.ts` | `normalizeDevices` |
| **Create** `src/domain/triage.ts` + `triage.test.ts` | `isOpen`, issue priority, representative issue, `DeviceRow`, ranking, detail ordering |
| **Create** `src/domain/filters.ts` + `filters.test.ts` | `Filters`, `matchesFilters`, active-filter helpers |
| **Create** `src/domain/time.ts` + `time.test.ts` | `formatLastSeen`, `formatRelativeTime`, `formatDateTime` |
| **Create** `src/domain/labels.ts` + `labels.test.ts` | `displayAssetName`, `severityLabel`, `issueTypeLabel`, `statusLabel` |
| **Create** `src/components/FetchStates.tsx` | `LoadingState`, `LoadErrorState` |
| **Create** `src/components/DeviceTable.tsx` + `DeviceTable.test.tsx` | The list |
| **Create** `src/components/SeverityChip.tsx` | Severity badge |
| **Create** `src/components/FilterBar.tsx` | Search field + native select |
| **Create** `src/components/EmptyStates.tsx` | `NoOpenIssuesState`, `NoMatchesState` |
| **Create** `src/components/RefreshStatus.tsx` | Refresh button, "Updating…", "Updated X ago", refresh-failed banner |
| **Create** `src/components/DetailPanel.tsx` | Detail panel and its states |
| **Create** `src/test/setup.ts` | `afterEach(cleanup)`. RTL only auto-cleans with Vitest globals, and the plan uses explicit imports |
| **Create** `src/test/fixtures.ts` | Shared builders and fixtures (below) |
| **Create** `src/test/renderApp.tsx` | Shared render wrapper (below) |

**Shared test helpers** (Task 1 creates them and later tasks extend `fixtures.ts`. Define them once here.)
- `src/test/fixtures.ts`
  - `isoMinutesAgo(minutes: number, now = Date.now()): string`
  - `makeIssue(overrides?: Partial<Issue>): Issue`. Defaults: `id: 'iss_t001'`, `type: 'no_gps_fix'`, `severity: 'warning'`, `status: 'open'`, `detectedAt: isoMinutesAgo(120)`, `message: 'No GPS fix for 5 hours. Position may be outdated.'`, `suggestedAction: 'Check antenna placement.'`
  - `makeDevice(overrides?: Partial<Device>): Device`. Defaults: `id: 'dev_t001'`, `serialNumber: '3500001'`, `model: 'TU700'`, `firmwareVersion: '25.4'`, `lastSeenAt: isoMinutesAgo(5)`, `asset: { name: 'EXC-100 Volvo Excavator', brand: 'Volvo', machineType: 'Excavator' }`, `site: { name: 'Malmö Depot', country: 'SE' }`, `issues: [makeIssue()]`
  - `offContract<T>(value: unknown): T`. Puts a value that `types.ts` forbids (for example `null`) into a fixture without loosening the contract types.
  - `deferred<T>(): { promise: Promise<T>; resolve(v: T): void; reject(e: unknown): void }`
  - `fleetFixture(): Device[]` (Task 2 creates it; used in Tasks 2–7):

    | id | asset.name | serial | open issues (severity, detected) | other | expected rank |
    |---|---|---|---|---|---|
    | `dev_a` | `EXC-943 Volvo Excavator` | `3542853` | `iss_a1` critical, 300 min ago, message `No CAN frames received for 6 hours while ignition is on.`, action `Check CAN wiring at the machine connector, then run a CAN scan in Verify.`; `iss_a2` warning, 60 min ago (default `makeIssue` message) | `iss_a3` **resolved** info, message `Firmware 25.1 is outdated.`; lastSeen 5 min ago | 1 |
    | `dev_b` | `GEN-328 Atlas Copco Generator` | `3511111` | `iss_b1` warning, 60 min ago | | 3 |
    | `dev_c` | `BOO-541 JLG Boom lift` | `3522222` | `iss_c1` info, 30 min ago | lastSeen `offContract(null)` | 4 |
    | `dev_d` | `TEL-210 Manitou Telehandler` | `3533333` | none (`issues: []`) | | not listed |
    | `dev_e` | `GEN-894 Atlas Copco Generator` | `3544444` | none | `iss_e1` **acknowledged** critical | not listed |
    | `dev_f` | `offContract(null)` | `3588659` | `iss_f1` warning, 180 min ago | | 2 |

    Expected visible order: `EXC-943 Volvo Excavator`, `Unnamed asset`, `GEN-328 Atlas Copco Generator`, `BOO-541 JLG Boom lift`.
- `src/test/renderApp.tsx`
  - `renderApp(options?: { client?: QueryClient }): RenderResult & { user: UserEvent; client: QueryClient }`. Renders `<AppProviders client={client}><App /></AppProviders>` with a new `createQueryClient({ retry: false })` by default, and `userEvent.setup()`.
- **API mock** (`vi.mock` is hoisted, so each App test file repeats this exact block):
  ```ts
  vi.mock('../api/mockApi', async (importOriginal) => ({
    ...(await importOriginal<typeof import('../api/mockApi')>()),
    fetchDevices: vi.fn(),
  }));
  const fetchDevicesMock = vi.mocked(fetchDevices);
  beforeEach(() => fetchDevicesMock.mockReset());
  ```
  `ApiError` stays real, so failures use `new ApiError(503, 'Device Health service is temporarily unavailable')`.

---

## Implementation Tasks

### Phase 1: Foundation

### Task 1: Scaffold, providers, ErrorBoundary and test infrastructure

**Scope:** (required)
**Constraints:** Global Constraints apply.

**Files**
- Create: the template files listed in File Structure, `src/app/{queryClient.ts,theme.ts,ErrorBoundary.tsx,AppProviders.tsx,App.tsx}`, `src/test/{setup.ts,fixtures.ts,renderApp.tsx}`, `NOTES.md`
- Modify: `.gitignore` (merge), `README.md` (replace with the skeleton), `src/main.tsx`, `tsconfig.app.json`, `vite.config.ts`, `package.json` scripts
- Move: `mockApi.ts`, `types.ts`, `devices.json` → `src/api/` (Flagged #1)
- Test: `src/app/ErrorBoundary.test.tsx`, `src/app/App.smoke.test.tsx`

**Interfaces**
- Consumes: `src/api/mockApi.ts` and `src/api/types.ts` (unchanged).
- Produces:
  - `createQueryClient(queryDefaults?: DefaultOptions['queries']): QueryClient` (`DefaultOptions` from `@tanstack/react-query`). Query defaults are `{ retry: 1 }`, and `queryDefaults` is spread over them.
  - `theme` (MUI `Theme`).
  - `ErrorBoundary({ children }: { children: ReactNode })`.
  - `AppProviders({ client, children }: { client: QueryClient; children: ReactNode })`.
  - `App(): JSX.Element` (for now it renders only the `h1` "Device Health").
  - The test helpers in File Structure (all except `fleetFixture`).
  - Scripts `lint`, `typecheck`, `test`, `build`.

**Behaviour**

| State | Display | Available actions |
|---|---|---|
| Render error anywhere below `AppProviders` | Heading "Something went wrong", text "The page hit an unexpected error. Reloading usually fixes it." | "Reload" button → `window.location.reload()` |
| Normal | `h1` "Device Health" | — |

**Steps**
- [ ] **Setup (prerequisite for the test runner).**
  1. In the scratchpad (outside the repo), run `npm create vite@latest device-health -- --template react-ts`, and answer **No** to any install or start prompt.
  2. Copy `package.json` (set `"name": "device-health"`), `index.html` (set `<title>Device Health</title>`), `vite.config.ts`, `tsconfig*.json`, `src/main.tsx`, any `src/vite-env.d.ts` and `public/` into the repo root. **Do not** copy the template's `README.md`, `.gitignore`, `App.tsx`, `App.css`, `index.css` or `assets/`. Merge any missing template `.gitignore` lines into the existing `.gitignore`.
  3. `mkdir -p src/api && mv mockApi.ts types.ts devices.json src/api/`
  4. `npm install @tanstack/react-query @mui/material @emotion/react @emotion/styled`
  5. `npm install -D vitest jsdom @testing-library/react @testing-library/dom @testing-library/user-event`
  6. In `tsconfig.app.json`, add `"resolveJsonModule": true` and remove `erasableSyntaxOnly` (or set it to `false`) if the template sets it.
  7. In `vite.config.ts`, import `defineConfig` from `vitest/config` and add `test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'] }`.
  8. Add the scripts `"test": "vitest run"` and `"typecheck": "tsc -b"`.
  9. Write the `README.md` skeleton with the brief's nine `##` headings, and create `NOTES.md`.
- [ ] **Step 1: Write the failing tests.**
  - `ErrorBoundary > shows a fallback with a Reload button when a child throws`. Setup: `vi.spyOn(console, 'error').mockImplementation(() => {})`, then render `<ErrorBoundary><Thrower /></ErrorBoundary>`, where `Thrower` throws `new Error('boom')`. Assert `getByRole('heading', { name: 'Something went wrong' })` and `getByRole('button', { name: 'Reload' })`.
  - `ErrorBoundary > renders its children when nothing throws`. Assert `getByText('child content')`, and `queryByText('Something went wrong')` is `null`.
  - `App smoke > renders the Device Health heading inside the providers`. `renderApp()` → `getByRole('heading', { level: 1, name: 'Device Health' })`.
- [ ] **Step 2: Run** `npm test -- src/app`. Expected: FAIL. Vite can't resolve `./ErrorBoundary`, `./App` or `../test/renderApp`, which shows the boundary and the providers don't exist yet.
- [ ] **Step 3: Implement** `ErrorBoundary` as a class component (`getDerivedStateFromError`), then `createQueryClient`, `theme`, `AppProviders` (ErrorBoundary outermost), `App`, the test helpers and `src/main.tsx` (`createRoot(...).render(<StrictMode><AppProviders client={createQueryClient()}><App /></AppProviders></StrictMode>)`). Follow the React docs' error-boundary pattern. No library.
- [ ] **Step 4: Run** `npm test -- src/app`, then `npm run lint`, `npm run typecheck` and `npm run build`. Expected: 3 tests pass, and all three commands exit 0. Then run the **API hash check** (Git Bash, from the repo root).

  The baseline is the starter-kit commit `df294edcb28bd95eb1d45c6a6007fb6cd5b0b284` (`chore: add Device Health starter kit`). It is the only commit that touches these three files, and on 2026-12-02 its blobs matched both `666510f` and the working-tree files. The check compares against that fixed commit, not `HEAD`, so it keeps working after the move is committed and the root paths are gone.
  ```bash
  ( base=df294edcb28bd95eb1d45c6a6007fb6cd5b0b284; rc=0
    for f in mockApi.ts types.ts devices.json; do
      want=$(git rev-parse --verify --quiet "$base:$f") || { echo "$f: not found in baseline $base"; rc=1; continue; }
      got=$(git hash-object -- "src/api/$f") || { echo "$f: cannot read src/api/$f"; rc=1; continue; }
      if [ "$want" = "$got" ]; then echo "$f unchanged"; else echo "$f CHANGED"; rc=1; fi
    done
    exit $rc )
  ```
  Expected: three lines ending in `unchanged`, and exit status 0. Any `CHANGED`, a missing `src/api` file or an unresolvable baseline prints a reason and exits 1. A `tsc -b` error inside `src/api/mockApi.ts` (for example about the `ApiError` parameter property) means a compiler option is wrong. Fix the tsconfig, never the API file.
- [ ] **Step 5: Review checkpoint:** `code-review` at `low` on the uncommitted changes (procedure in Global Constraints). Fix Critical and Important findings test-first, and list the rest.
- [ ] **Step 6: Stop for commit.** Proposed message: `chore: scaffold Vite, MUI, TanStack Query, Vitest and error boundary`

---

### Phase 2: Data on screen

### Task 2: Load and normalize the fleet with loading, error and Retry states

**Scope:** (required). Covers R1 (loading, error + retry) and D2, D5, A1–A4.
**Constraints:** Global Constraints apply.

**Files**
- Create: `src/domain/healthTypes.ts`, `src/domain/normalize.ts`, `src/domain/labels.ts`, `src/devices/useDevices.ts`, `src/components/FetchStates.tsx`, `src/components/DeviceTable.tsx`
- Modify: `src/app/App.tsx`, `src/test/fixtures.ts` (add `fleetFixture`)
- Test: `src/domain/normalize.test.ts`, `src/domain/labels.test.ts`, `src/app/App.fetch.test.tsx`, `src/app/queryClient.test.tsx`

**Interfaces**
- Consumes: `fetchDevices`, `ApiError`, `Device`, `Issue`, `IssueStatus`, `Site` (`src/api`); `createQueryClient`, `renderApp` and the fixtures (Task 1).
- Produces:
  - `type NormalizedSeverity = 'critical' | 'unknown' | 'warning' | 'info'`
  - `interface HealthIssue { id: string; type: string; severity: NormalizedSeverity; status: IssueStatus; detectedAt: string; message: string; suggestedAction: string }`
  - `interface HealthDevice { id: string; serialNumber: string; model: string; firmwareVersion: string; lastSeenAt: string | null; asset: { name: string | null; brand: string; machineType: string }; site: Site; issues: HealthIssue[] }`
  - `normalizeDevices(raw: Device[]): HealthDevice[]`. Any severity outside the four known values (including `null`) becomes `'unknown'` and is logged. The type is kept as a string. Duplicate issue IDs within one device are dropped (first copy kept) and logged. A null name or `lastSeenAt` is kept as `null`. Each log is one `console.warn` call naming the device ID and the field or issue ID.
  - `displayAssetName(device: HealthDevice): string` returns `asset.name ?? 'Unnamed asset'`.
  - `DEVICES_QUERY_KEY = ['devices'] as const`; `useDevices(): UseQueryResult<HealthDevice[], Error>` with `queryFn: () => fetchDevices().then(normalizeDevices)` and `staleTime: 60_000`.
  - `LoadingState()`; `LoadErrorState({ onRetry, isRetrying }: { onRetry: () => void; isRetrying: boolean })`.
  - `DeviceTable({ devices }: { devices: HealthDevice[] })`, a temporary basic form (columns Asset, Serial number). Task 3 changes its props to `rows: DeviceRow[]`.

**Behaviour**

| State (query) | Display | Available actions |
|---|---|---|
| `isPending` (first load, including the silent retry) | `LinearProgress` with `aria-label="Loading devices"` and the text "Loading devices…" | — |
| `isLoadingError`, not fetching | `Alert severity="error"`: title "Couldn't load devices", body "The Device Health service is temporarily unavailable. Try again in a moment." No table | "Retry" → `refetch()` |
| `isLoadingError`, fetching (after Retry) | Same alert. The button reads "Retrying…" and is disabled | — |
| Retry succeeds | The alert disappears and the table shows | — |
| Retry fails (after its own single silent retry) | Back to the error alert, with "Retry" enabled again | "Retry" |
| `isSuccess` | Table `aria-label="Devices with open issues"`. For now: every device, Asset (`displayAssetName`) and Serial number | — |

**Steps**
- [ ] **Step 1: Write the failing tests.**
  - `normalize > maps a null severity to 'unknown' and warns`. Raw device `dev_0131`, one issue `iss_01210` with `severity: offContract(null)`. Assert `severity === 'unknown'`, and that `console.warn` (spied) was called once with a string containing `dev_0131` and `iss_01210`.
  - `normalize > keeps an unknown issue type and its delivered severity`. `type: offContract('modbus_timeout')`, `severity: 'warning'` → `type === 'modbus_timeout'`, `severity === 'warning'`.
  - `normalize > removes duplicate issue ids within a device, keeping the first copy`. Two issues `iss_01206` with messages `'first'` and `'second'` → `issues.length === 1`, `issues[0].message === 'first'`, one warn containing `iss_01206`.
  - `normalize > keeps the same issue id on different devices`. Both devices keep their issue.
  - `normalize > keeps a null asset name and a null lastSeenAt as null`.
  - `normalize > does not warn for valid devices`. `normalizeDevices([makeDevice()])` returns its values, and `console.warn` is not called.
  - `labels > displayAssetName returns 'Unnamed asset' for a null name and the name otherwise`.
  - `App fetch > shows a loading indicator while the first request is pending`. `fetchDevicesMock` returns `deferred().promise` → `getByRole('progressbar', { name: 'Loading devices' })`. Resolve it with `fleetFixture()` → `findByRole('row', { name: /EXC-943 Volvo Excavator/ })`, and the progressbar is gone.
  - `App fetch > shows an error with Retry when the first load fails, and loads on Retry`. First call rejects with `ApiError(503)`; the second returns a deferred. Assert `findByText("Couldn't load devices")`, no `table`, and `queryByText('Something went wrong')` is `null`. Click "Retry" → `getByRole('button', { name: 'Retrying…' })` is disabled. Resolve with `fleetFixture()` → the row `EXC-943 Volvo Excavator` shows, the alert is gone, and `fetchDevicesMock` was called 2 times.
  - `App fetch > keeps Retry available when the retry also fails`. Two rejections. Click Retry → `findByRole('button', { name: 'Retry' })` is enabled, and the alert text is still shown.
  - `App fetch > shows 'Unnamed asset' for a device without a name`. The row for serial `3588659` contains `Unnamed asset`.
  - `queryClient > retries a failed load once before showing an error`. Use `renderApp({ client: createQueryClient({ retryDelay: 0 }) })` (production `retry: 1`).
    - (a) Reject once, then resolve → the row `EXC-943 Volvo Excavator` shows, `queryByText("Couldn't load devices")` is `null`, and 2 calls were made.
    - (b) Reject twice → the error alert shows, and exactly 2 calls were made.
- [ ] **Step 2: Run** `npm test -- src/domain/normalize.test.ts src/domain/labels.test.ts src/app/App.fetch.test.tsx src/app/queryClient.test.tsx`. Expected: FAIL. `./normalize`, `./labels` and `fleetFixture` don't resolve, and App renders no progressbar or alert, so nothing yet handles bad data or request states.
- [ ] **Step 3: Implement** the Produces list. `normalizeDevices` is a single pass using a `Set` of seen IDs per device. App branches on `isPending`, `isLoadingError` and `isSuccess` from `useDevices()`, and Retry calls `refetch()`. Follow TanStack Query's v5 result fields (`isLoadingError`, `isFetching`) and don't copy them into local state (D2).
- [ ] **Step 4: Run** the Step 2 command, then `npm run lint`, `npm run typecheck`, `npm test` and the API hash check. Expected: all new tests and the Task 1 tests pass, and the checks exit 0.
- [ ] **Step 5: Review checkpoint.** Focus: Review Focus #7 and #8. `throwOnError` is not set anywhere, normalization logs only inside `normalizeDevices`, and `src/api` is unchanged.
- [ ] **Step 6: Stop for commit.** Proposed message: `feat: load and normalize devices with loading, error and retry states`

---

### Task 3: List only devices with open issues, with the representative issue and open count

**Scope:** (required). Covers R2 (columns 1–5; Last seen comes in Task 6), D3, D4 (representative issue), D11 (table and severity chip).
**Constraints:** Global Constraints apply.

**Files**
- Create: `src/domain/triage.ts`, `src/components/SeverityChip.tsx`
- Modify: `src/components/DeviceTable.tsx`, `src/app/App.tsx`, `src/app/theme.ts` (`severityColors`), `src/domain/labels.ts`
- Test: `src/domain/triage.test.ts`, `src/domain/labels.test.ts`, `src/app/App.list.test.tsx`

**Interfaces**
- Consumes: `HealthDevice`, `HealthIssue`, `NormalizedSeverity`, `normalizeDevices`, `displayAssetName`, `useDevices` (Task 2).
- Produces (all in `triage.ts` unless noted):
  - `isOpen(issue: HealthIssue): boolean`
  - `SEVERITY_RANK: Record<NormalizedSeverity, number>` = `{ critical: 0, unknown: 1, warning: 2, info: 3 }`
  - `compareIssuesByPriority(a: HealthIssue, b: HealthIssue): number`: severity rank, then `detectedAt` ascending (`Date.parse`), then `id` ascending (plain `<` code-unit comparison)
  - `representativeIssue(device: HealthDevice): HealthIssue | null`: the first open issue under `compareIssuesByPriority`
  - `interface DeviceRow { device: HealthDevice; openCount: number; representative: HealthIssue | null; worstSeverity: NormalizedSeverity | null; countAtWorst: number; oldestAtWorst: string | null }`
  - `toDeviceRow(device: HealthDevice): DeviceRow`
  - `buildDeviceRows(devices: HealthDevice[]): DeviceRow[]`: keeps rows with `openCount > 0`, in input order for now (Task 4 adds sorting under the same name)
  - `severityLabel(severity: NormalizedSeverity): 'Critical' | 'Unknown' | 'Warning' | 'Info'` (`labels.ts`)
  - `severityColors: Record<NormalizedSeverity, { bg: string; fg: string }>` (`theme.ts`)
  - `SeverityChip({ severity }: { severity: NormalizedSeverity })`: an MUI `Chip` with the label text
  - `DeviceTable({ rows }: { rows: DeviceRow[] })`

**Behaviour.** Column headers, in order: **Asset**, **Serial number**, **Model**, **Most severe open issue**, **Open issues** (Task 6 appends **Last seen**). The "Most severe open issue" cell shows `SeverityChip` followed by the representative issue's `message`. Devices without an open issue are not rendered. Unknown severity gets its own colour, distinct from the other three.

**Steps**
- [ ] **Step 1: Write the failing tests.**
  - `triage > isOpen is true only for status 'open'`: open → true; acknowledged and resolved → false.
  - `triage > representativeIssue picks the highest open severity and ignores closed issues`: open warning, open critical, resolved critical with an older date → returns the open critical.
  - `triage > representativeIssue ranks unknown between critical and warning`: {unknown, warning} → unknown; {critical, unknown} → critical.
  - `triage > representativeIssue breaks severity ties by the oldest detectedAt`
  - `triage > representativeIssue breaks full ties by issue id ascending`: same severity and date, IDs `iss_00010` and `iss_00002` → `iss_00002`.
  - `triage > representativeIssue returns null when no issue is open`
  - `rows > toDeviceRow counts open issues only, after duplicates are removed`: raw device with open critical `iss_01206` twice, open warning `iss_01207` and acknowledged info `iss_09999`, passed through `normalizeDevices` → `openCount 2`, `worstSeverity 'critical'`, `countAtWorst 1`, `representative.id 'iss_01206'`.
  - `rows > buildDeviceRows excludes devices with no issues or only acknowledged or resolved issues`: `fleetFixture()` normalized → row IDs are a set equal to `{dev_a, dev_b, dev_c, dev_f}`.
  - `labels > severityLabel returns Critical, Unknown, Warning and Info`
  - `App list > lists only devices with open issues, with the required columns`
    - `renderApp()` with `fleetFixture()`.
    - Column headers equal `['Asset', 'Serial number', 'Model', 'Most severe open issue', 'Open issues']`.
    - Inside the row `EXC-943 Volvo Excavator`: `3542853`, `TU700`, `Critical`, `No CAN frames received for 6 hours while ignition is on.` and the open count `2`.
    - `queryByRole('row', { name: /TEL-210/ })` and `/GEN-894/` are `null`.
    - Exactly 4 body rows.
- [ ] **Step 2: Run** `npm test -- src/domain/triage.test.ts src/domain/labels.test.ts src/app/App.list.test.tsx`. Expected: FAIL. `./triage` doesn't resolve, and the table still lists every device with two columns, so the open-issue rules aren't applied.
- [ ] **Step 3: Implement** the Produces list. `toDeviceRow` filters with `isOpen`, sorts the open issues once with `compareIssuesByPriority`, and derives every field from that sorted array. App renders `DeviceTable rows={buildDeviceRows(data)}`. Use MUI core `Table`, and the `sx` + theme pattern from Task 1.
- [ ] **Step 4: Run** the Step 2 command, then the before-commit checks. Expected: all tests pass, checks exit 0.
- [ ] **Step 5: Review checkpoint:** `code-review` at `low` on the uncommitted changes (procedure in Global Constraints). Fix Critical and Important findings test-first, and list the rest.
- [ ] **Step 6: Stop for commit.** Proposed message: `feat: list devices with open issues`

---

### Phase 3: Triage

### Task 4: Rank devices, most important first

**Scope:** (required). Covers R4 and D4.
**Constraints:** Global Constraints apply.

**Files**
- Modify: `src/domain/triage.ts`
- Test: `src/domain/triage.test.ts`, `src/app/App.list.test.tsx`

**Interfaces**
- Consumes: `DeviceRow`, `toDeviceRow`, `SEVERITY_RANK`, `buildDeviceRows` (Task 3).
- Produces:
  - `compareRows(a: DeviceRow, b: DeviceRow): number`:
    1. A row with `worstSeverity === null` goes last.
    2. `SEVERITY_RANK[worstSeverity]` ascending.
    3. `countAtWorst` descending.
    4. `oldestAtWorst` ascending.
    5. `device.id` ascending (`<`).
  - `buildDeviceRows(devices): DeviceRow[]` keeps its name and signature, and now returns the open rows sorted by `compareRows`.

**Behaviour.** The default and only order is the D4 order. There is no sort control. The rationale is recorded in `NOTES.md` for README section 3 (including the rejected options: weighted score, issue type, `lastSeenAt`).

**Steps**
- [ ] **Step 1: Write the failing tests** (rows are built with `toDeviceRow(normalizeDevices([...])[0])` helpers inside the test file).
  - `ranking > ranks critical before unknown before warning before info`: four devices given in reverse order → IDs in critical, unknown, warning, info order.
  - `ranking > ranks more open issues at the worst severity first`: A has 2 open criticals; B has 1 critical, 3 warnings and an older critical date → A first.
  - `ranking > ranks the oldest issue at the worst severity first when counts tie`: A has a critical from 2 days ago; B has a critical from 1 day ago plus a warning from 10 days ago → A first.
  - `ranking > falls back to device id when everything else ties`: `dev_b` and `dev_a` are identical apart from the ID → `dev_a` first.
  - `ranking > ranks rows with no open issues last`: `compareRows(noOpenRow, infoRow) > 0`.
  - `ranking > gives the same order regardless of input order`: `buildDeviceRows(fleet)` and `buildDeviceRows([...fleet].reverse())` give equal ID arrays.
  - `App list > shows the most important device first by default`: the body-row names equal `['EXC-943 Volvo Excavator', 'Unnamed asset', 'GEN-328 Atlas Copco Generator', 'BOO-541 JLG Boom lift']`.
- [ ] **Step 2: Run** `npm test -- src/domain/triage.test.ts src/app/App.list.test.tsx -t "ranking|most important"`. Expected: FAIL. `compareRows` isn't exported, and the App order follows the input order, so no ranking exists yet.
- [ ] **Step 3: Implement** `compareRows` as a chain of key comparisons that returns the first non-zero result, and sort a copy inside `buildDeviceRows`. Never sort the query data in place.
- [ ] **Step 4: Run** the Step 2 command, then the before-commit checks. Expected: all pass.
- [ ] **Step 5: Review checkpoint.** Focus: Review Focus #2, #3 and #4. Check that the comparator and the representative issue share `SEVERITY_RANK`, and that `Array.prototype.sort` is never called on the query cache.
- [ ] **Step 6: Stop for commit.** Proposed message: `feat: rank devices by worst open severity`

---

### Task 5: Search, "Highest open severity" filter and both empty states

**Scope:** (required). Covers R3, R1 (nothing matches) and D7.
**Constraints:** Global Constraints apply.

**Files**
- Create: `src/domain/filters.ts`, `src/components/FilterBar.tsx`, `src/components/EmptyStates.tsx`
- Modify: `src/app/App.tsx`
- Test: `src/domain/filters.test.ts`, `src/app/App.filters.test.tsx`

**Interfaces**
- Consumes: `DeviceRow`, `buildDeviceRows` (Task 4); `NormalizedSeverity`, `severityLabel`.
- Produces:
  - `type SeverityFilter = 'all' | NormalizedSeverity`
  - `interface Filters { query: string; severity: SeverityFilter }`; `EMPTY_FILTERS: Filters = { query: '', severity: 'all' }`
  - `matchesFilters(row: DeviceRow, filters: Filters): boolean`. The trimmed, lower-cased query must be a substring of the lower-cased `asset.name` (if not null) **or** of `serialNumber`. An empty trimmed query matches everything. The severity must equal `row.worstSeverity`, unless it is `'all'`. The two conditions are combined with AND.
  - `hasActiveFilters(filters: Filters): boolean`: true when the trimmed query is non-empty or the severity isn't `'all'`
  - `describeActiveFilters(filters: Filters): string`, for example `Search: "zzz" · Highest open severity: Critical`. Only the active parts are listed.
  - `FilterBar({ filters, onChange }: { filters: Filters; onChange: (next: Filters) => void })`: a text field labelled **"Search asset or serial"** (`id="device-search"`), and a native `<select>` labelled **"Highest open severity"** with options All / Critical / Unknown / Warning / Info
  - `NoOpenIssuesState()`; `NoMatchesState({ filters, onClear }: { filters: Filters; onClear: () => void })`
  - App state: `const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)`. Visible rows are `buildDeviceRows(data).filter((r) => matchesFilters(r, filters))`, so filtering runs on the sorted list.

**Behaviour**

| State | Display | Available actions |
|---|---|---|
| Loaded, `buildDeviceRows(data)` is empty | Filter bar, plus the text "No machines currently have open issues". No table | Change filters (no effect). **No** "Clear filters" button |
| Loaded, rows exist, none match | Filter bar, the heading "No machines match your filters", then `describeActiveFilters(filters)`. No table | "Clear filters" → `EMPTY_FILTERS`. The search field empties, the select shows All, and all rows come back in ranked order |
| Loaded, some match | Filter bar and the table of matching rows, in ranked order | Type to search, pick a severity |

**Steps**
- [ ] **Step 1: Write the failing tests.**
  - `filters > matches part of the asset name, ignoring case`: `'exc-9'` matches `EXC-943 Volvo Excavator`.
  - `filters > matches part of the serial number`: `'42853'` matches `3542853`.
  - `filters > ignores leading and trailing whitespace in the search`: `'  exc '` matches. With `'   '`, every row matches and `hasActiveFilters` is false.
  - `filters > finds an unnamed device by serial but not by its fallback label`: `'3588659'` → true; `'unnamed'` → false.
  - `filters > a critical+warning device appears under Critical, not Warning`: the `dev_a` row → `severity: 'critical'` true, `'warning'` false.
  - `filters > 'all' removes only the severity restriction`: `{ query: 'gen', severity: 'all' }` matches only `dev_b`.
  - `filters > combines search and severity with AND`: `{ query: 'exc', severity: 'warning' }` → `dev_a` false.
  - `filters > the Unknown option matches a device whose worst open severity is unknown`
  - `filters > describeActiveFilters lists only the active filters`: `{ query: 'zzz', severity: 'critical' }` → `Search: "zzz" · Highest open severity: Critical`; `{ query: '', severity: 'info' }` → `Highest open severity: Info`.
  - `App filters > typing a search narrows the list`: type `gen` in "Search asset or serial" → body-row names equal `['GEN-328 Atlas Copco Generator']`.
  - `App filters > choosing a severity keeps the ranked order`: `user.selectOptions(getByLabelText('Highest open severity'), 'Warning')` → names equal `['Unnamed asset', 'GEN-328 Atlas Copco Generator']`.
  - `App filters > shows the no-matches state naming the active filters, and Clear filters restores the list`
    - Type `zzz` and select Critical.
    - Assert the heading "No machines match your filters", the text `Search: "zzz" · Highest open severity: Critical`, and no `table`.
    - Click "Clear filters" → the search field's value is `''`, the select's value is `'all'`, and there are 4 body rows.
  - `App filters > shows the no-open-issues state without a Clear button`: mock data `[makeDevice({ issues: [] })]` → text "No machines currently have open issues", and `queryByRole('button', { name: 'Clear filters' })` is `null`.
- [ ] **Step 2: Run** `npm test -- src/domain/filters.test.ts src/app/App.filters.test.tsx`. Expected: FAIL. `./filters` doesn't resolve, and there is no search field or select, so neither narrowing nor the empty states exist.
- [ ] **Step 3: Implement** the Produces list. FilterBar is fully controlled by App state, and the components stay presentational (Task 3 pattern).
- [ ] **Step 4: Run** the Step 2 command, then the before-commit checks. Expected: all pass.
- [ ] **Step 5: Review checkpoint.** Focus: Review Focus #1, #14, #15 and #16. The filter reads `worstSeverity` from `DeviceRow` and doesn't recompute severity. The two empty states can't both show.
- [ ] **Step 6: Stop for commit.** Proposed message: `feat: add search and severity filter`

---

### Phase 4: Freshness and detail

### Task 6: Last-seen formatting and refresh state

**Scope:** (required). Covers R2 (column 6), D6, D9, A5, and R1 (failed refresh, banner).
**Constraints:** Global Constraints apply.

**Files**
- Create: `src/domain/time.ts`, `src/components/RefreshStatus.tsx`, `src/app/useNow.ts`
- Modify: `src/components/DeviceTable.tsx` (Last seen column; prop `now: number`), `src/app/App.tsx`
- Test: `src/domain/time.test.ts`, `src/app/App.refresh.test.tsx`, `src/app/App.list.test.tsx` (the Task 3 header assertion gains `'Last seen'` as its sixth entry)

**Interfaces**
- Consumes: `useDevices` result fields `isFetching`, `isRefetchError`, `dataUpdatedAt`, `refetch` (Task 2); `DeviceTable` (Task 3).
- Produces:
  - `CLOCK_SKEW_TOLERANCE_MS = 10 * 60_000`
  - `interface FormatOptions { locale?: string; timeZone?: string }`, with default `locale: 'en-GB'` and the browser's time zone
  - `type LastSeenDisplay = { kind: 'relative' | 'justNow' | 'future' | 'unavailable'; text: string; note?: string }`
  - `formatLastSeen(iso: string | null, now: number, options?: FormatOptions): LastSeenDisplay`:
    - null or unparseable → `{ kind: 'unavailable', text: 'Last seen unavailable' }`
    - `t − now > CLOCK_SKEW_TOLERANCE_MS` → `{ kind: 'future', text: formatDateTime(iso), note: 'Timestamp is in the future' }`
    - `t − now` from −59 999 to +600 000 ms (inclusive) → `{ kind: 'justNow', text: 'Just now' }`
    - otherwise → `{ kind: 'relative', text: formatRelativeTime(t, now) }`
    - Valid timestamps are never clamped.
  - `formatRelativeTime(timestampMs: number, now: number, options?: FormatOptions): string`: `Intl.RelativeTimeFormat` with `numeric: 'always'`. Minutes if under 60, hours if under 24, days otherwise, rounding down (e.g. `5 minutes ago`).
  - `formatDateTime(iso: string, options?: FormatOptions): string`: `Intl.DateTimeFormat` with `dateStyle: 'medium'` and `timeStyle: 'short'` (en-GB, UTC: `2 Dec 2026, 09:10`)
  - `useNow(intervalMs = 30_000): number`
  - `RefreshStatus({ isFetching, dataUpdatedAt, now, onRefresh }: { isFetching: boolean; dataUpdatedAt: number; now: number; onRefresh: () => void })`
  - In App, when `isRefetchError` is true, a banner `Alert severity="warning"` reads "Couldn't refresh. Showing the last loaded data."

**Behaviour**

| State | Display | Available actions |
|---|---|---|
| Success, idle | "Updated just now" when `now − dataUpdatedAt < 60_000`, otherwise `Updated ${formatRelativeTime(dataUpdatedAt, now)}`, e.g. "Updated 3 minutes ago" (re-rendered every 30 s). Enabled "Refresh" button | "Refresh" → `refetch()` |
| Fetching with data (Refresh, window focus once data is older than 60 s) | "Updating…". Refresh disabled. Rows, filters and panel stay | — |
| `isRefetchError` | Warning banner above the table: "Couldn't refresh. Showing the last loaded data." Rows, filters and panel unchanged. "Updated X ago" still shows the age of the last good data | "Refresh" retries. The banner disappears when a later refresh succeeds |
| Last seen cell | `text`. For `future`, the date and time on one line and the `note` "Timestamp is in the future" below it | — |

**Steps**
- [ ] **Step 1: Write the failing tests** (pure tests use `now = Date.parse('2026-12-02T09:00:00Z')` and `{ locale: 'en-GB', timeZone: 'UTC' }`).
  - `formatLastSeen > shows 'Last seen unavailable' for a missing or unparseable timestamp`: `null` and `'not-a-date'` → kind `unavailable`, text `Last seen unavailable`.
  - `formatLastSeen > shows 'Just now' exactly at the 10-minute tolerance`: `'2026-12-02T09:10:00.000Z'` → `Just now`.
  - `formatLastSeen > shows the exact time and a future warning just past the tolerance`: `'2026-12-02T09:10:00.001Z'` → `{ kind: 'future', text: '2 Dec 2026, 09:10', note: 'Timestamp is in the future' }`.
  - `formatLastSeen > shows 'Just now' for under a minute ago`: 30 s before `now` → `Just now`.
  - `formatLastSeen > shows relative minutes, hours and days for past times`: 5 min → `5 minutes ago`; 3 h → `3 hours ago`; 2 days → `2 days ago`.
  - Update `App list > lists only devices with open issues, with the required columns` so the expected headers end with `'Last seen'` (it fails until the column exists).
  - `App refresh > shows the Last seen column with relative times and the fallback`: header `Last seen`; the `EXC-943` row contains `5 minutes ago`; the `BOO-541` row contains `Last seen unavailable`.
  - `App refresh > shows when the data was last updated`: `getByText('Updated just now')`.
  - `App refresh > Refresh shows Updating… and is disabled while the request is in flight`: the first call resolves the fleet and the second returns a deferred. Click "Refresh" → `getByText('Updating…')`, the Refresh button is disabled, and the `EXC-943` row is still present. Resolve → `Updating…` is gone, Refresh is enabled, and there were 2 calls.
  - `App refresh > a failed refresh keeps the list and shows a banner, and a later successful refresh clears it`: calls resolve, reject (`ApiError 503`), resolve. Click Refresh → `findByText("Couldn't refresh. Showing the last loaded data.")`, 4 body rows, and no "Couldn't load devices". Click Refresh → the banner is gone.
- [ ] **Step 2: Run** `npm test -- src/domain/time.test.ts src/app/App.refresh.test.tsx`. Expected: FAIL. `./time` doesn't resolve, and there is no Last seen column, Refresh button or banner, which shows that freshness isn't handled yet.
- [ ] **Step 3: Implement** the Produces list. App derives the refresh UI from `isFetching`, `isRefetchError` and `dataUpdatedAt` only, with no extra state (D2 pattern from Task 2). `now` comes from `useNow()` and is passed down.
- [ ] **Step 4: Run** the Step 2 command, then the before-commit checks. Expected: all pass.
- [ ] **Step 5: Review checkpoint.** Focus: Review Focus #17, #18 and #19. Check that the load-error screen (`isLoadingError`) and the refresh banner (`isRefetchError`) can never both show, and that the boundary uses `>` vs. `≤` exactly as specified.
- [ ] **Step 6: Stop for commit.** Proposed message: `feat: format last-seen times and show refresh state`

---

### Task 7: Device detail panel

**Scope:** (required). Covers R5, D3 (all issues shown), D8, D11 (row click + name button, focus) and A2.
**Constraints:** Global Constraints apply.

**Files**
- Create: `src/components/DetailPanel.tsx`
- Modify: `src/components/DeviceTable.tsx`, `src/app/App.tsx`, `src/domain/triage.ts`, `src/domain/labels.ts`
- Test: `src/domain/triage.test.ts`, `src/domain/labels.test.ts`, `src/components/DeviceTable.test.tsx`, `src/app/App.detail.test.tsx`

**Interfaces**
- Consumes: `compareIssuesByPriority`, `isOpen`, `DeviceRow` (Tasks 3–4); `matchesFilters`, `EMPTY_FILTERS` (Task 5); `formatLastSeen`, `formatDateTime` (Task 6); `displayAssetName`, `severityLabel`, `SeverityChip`.
- Produces:
  - `sortIssuesForDetail(issues: HealthIssue[]): HealthIssue[]`: open issues by `compareIssuesByPriority`, then non-open issues by the same comparator (`triage.ts`)
  - `issueTypeLabel(type: string): string`. Known types: `CAN bus silent`, `CAN signal out of range`, `Not reporting`, `Low backup battery`, `No GPS fix`, `Firmware outdated`. Any other type is sentence-cased from snake_case (`modbus_timeout` → `Modbus timeout`).
  - `statusLabel(status: IssueStatus): 'Open' | 'Acknowledged' | 'Resolved'`
  - `DeviceTable` props become `{ rows: DeviceRow[]; now: number; selectedDeviceId: string | null; onSelect: (id: string) => void }`:
    - A row click calls `onSelect(id)`.
    - The asset name is a `<button id={\`device-${id}-button\`} aria-controls="device-detail-panel" aria-expanded={selected}>` whose click calls `event.stopPropagation()` and then `onSelect(id)`.
    - The selected row uses the MUI `selected` styling.
  - `type PanelState = { kind: 'device'; device: HealthDevice; hiddenByFilters: boolean } | { kind: 'unavailable' }`
  - `DetailPanel({ state, onClose, headingRef }: { state: PanelState; onClose: () => void; headingRef: RefObject<HTMLHeadingElement | null> })`: renders `Paper component="aside" id="device-detail-panel" aria-labelledby` pointing at its `h2` (`tabIndex={-1}`)
  - App state: `selectedDeviceId: string | null`. The device is looked up in the full `data`, not the filtered rows. A `Stack` with `direction={{ xs: 'column', md: 'row' }}` puts the list and panel side by side on wide screens and stacks the panel below the list on narrow ones.

**Behaviour**

| State | Display | Available actions |
|---|---|---|
| Nothing selected | No panel. The list takes the full width | Click a row or press Enter or Space on a name button to open |
| Device selected and visible | Panel `h2` with `displayAssetName`; `{brand} {machineType}`; `Serial {serial} · {model} · Firmware {firmwareVersion}`; `{site.name}, {site.country}`; `Last seen: {formatLastSeen text}`. Then **every** issue in `sortIssuesForDetail` order, each with `SeverityChip`, `issueTypeLabel`, `message`, `Suggested action: {suggestedAction}` and `Detected {formatDateTime}`. Non-open issues show `statusLabel` and are dimmed (`opacity` only, not colour alone). On a user-triggered open, focus moves to the `h2` | "Close details" closes the panel and returns focus to the row's name button. Another row switches the selection, and focus moves to the new heading |
| Selected but hidden by filters | Same content, with an `Alert severity="info"` "This machine is hidden by your current filters." at the top | "Close details" closes the panel. The row isn't in the DOM, so focus goes to `#device-search`. Clearing the filters removes the alert |
| Selected device missing after a **successful** refresh | `h2` "This machine is no longer available", text "It wasn't in the latest data from the server." | "Close details" closes the panel, and focus goes to `#device-search` |
| Refresh fails while selected | The panel keeps showing the device (data is kept, Task 6 banner) | As above |

**Steps**
- [ ] **Step 1: Write the failing tests.**
  - `triage > sortIssuesForDetail lists open issues by priority, then acknowledged and resolved`: input [resolved critical, open warning, acknowledged warning, open critical] → IDs in the order open critical, open warning, resolved critical, acknowledged warning (non-open issues use the same comparator).
  - `labels > issueTypeLabel gives readable labels for known and unknown types`: `can_bus_silent` → `CAN bus silent`; `modbus_timeout` → `Modbus timeout`.
  - `DeviceTable > clicking the device name selects the device exactly once`: render `DeviceTable` with one row and `onSelect = vi.fn()`. Click the button `EXC-943 Volvo Excavator` → `toHaveBeenCalledTimes(1)` and `toHaveBeenCalledWith('dev_a')`.
  - `App detail > clicking a row opens the panel with all of the device's issues`
    - Click the `3542853` cell → `getByRole('complementary', { name: 'EXC-943 Volvo Excavator' })`.
    - Within it: three issue messages, including the resolved one, with the text `Resolved`, and `Suggested action: Check CAN wiring at the machine connector, then run a CAN scan in Verify.`
    - The name button has `aria-expanded="true"`.
  - `App detail > the device name is a keyboard button that moves focus to the panel and back on close`
    - Focus the button `EXC-943 Volvo Excavator` and press `{Enter}` → `document.activeElement` is the panel's `h2`.
    - Click "Close details" → `queryByRole('complementary')` is `null`, and `document.activeElement` is that button.
  - `App detail > switching devices shows only the newly selected device`
    - Open `EXC-943`, then click the `GEN-328 Atlas Copco Generator` button.
    - Exactly one `complementary` landmark exists, named `GEN-328 Atlas Copco Generator`.
    - Within it, `queryByText('No CAN frames received for 6 hours while ignition is on.')` is `null`.
  - `App detail > keeps the selection when filters hide the row and says so`
    - Open `EXC-943`, then select Warning → the panel is still named `EXC-943 Volvo Excavator` and contains "This machine is hidden by your current filters."
    - Click "Close details" → `document.activeElement` is the search field.
  - `App detail > shows an unavailable state when a refresh removes the selected device`
    - The second fetch resolves `fleetFixture()` without `dev_a`.
    - Open `EXC-943`, click Refresh → the panel shows "This machine is no longer available".
    - Click "Close details" → there is no panel, and focus is on the search field.
  - `App detail > a failed refresh keeps the list and the open panel`. The first call resolves the fleet and the second rejects (`ApiError 503`). Open `EXC-943` and click Refresh. Then assert:
    - The banner "Couldn't refresh. Showing the last loaded data." shows.
    - There are 4 body rows.
    - The panel is still named `EXC-943 Volvo Excavator`, with its critical message.
- [ ] **Step 2: Run** `npm test -- src/domain src/components/DeviceTable.test.tsx src/app/App.detail.test.tsx`. Expected: FAIL. `sortIssuesForDetail`, `issueTypeLabel` and the `onSelect` prop don't exist, and no `complementary` region renders, which shows there's no detail view.
- [ ] **Step 3: Implement** the Produces list. Move focus in the event handlers (open → `headingRef` focus after render, through an effect keyed on a "focus requested" flag set only by user-triggered opens; close → `document.getElementById(\`device-${id}-button\`) ?? document.getElementById('device-search')`). Don't move focus on refresh-driven re-renders. Components stay presentational.
- [ ] **Step 4: Run** the Step 2 command, then the before-commit checks. Expected: all pass, including every earlier App test (DeviceTable's new props).
- [ ] **Step 5: Review checkpoint.** Focus: Review Focus #9–#13. One click → one selection. The panel reads the full `data`. Focus doesn't jump on background refetch. The selected-row style is distinct from the severity colours.
- [ ] **Step 6: Stop for commit.** Proposed message: `feat: add device detail panel`

---

### Phase 5: Hand-in

### Task 8: Complete the README

**Scope:** (required). Covers the brief's "What to hand in" and R6 (why these tests).
**Constraints:** Global Constraints apply.

**Files**
- Modify: `README.md`
- Delete: `NOTES.md` (once its content is folded into the README)

**Interfaces**
- Consumes: `NOTES.md`; the spec sections "Facts found in the data", "Assumptions", "README sections" (items 1–9, including the required AI-planning text, the fetching disagreement and the scaling proposal); the test names from Tasks 1–7.
- Produces: `README.md` with exactly the brief's nine headings, in order:
  1. `## How to run it`
  2. `## What I built`
  3. `## Decisions I made and why (structure, state, default ordering, libraries, anything you weighed up)`
  4. `## What I cut, and why`
  5. `## Things in the data that surprised me`
  6. `## Testing: what I tested and why`
  7. `## How I used AI (tools, what for, what you changed or threw away)`
  8. `## If I had 2 more days / 2 more weeks`
  9. `## Time spent`

**Behaviour (content rules)**
- "How to run it": `npm install`, `npm run dev`, `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`. State that `src/api/mockApi.ts` keeps its original defaults, so about 15% of loads fail before the retry.
- Libraries: one line of "why" for each added package, including `@testing-library/dom`, `oxlint` and `@types/node` (Flagged #3), without overstating dependency counts (D10).
- Cut: Acknowledge (D1); large-fleet mode, virtualization and pagination; anything cut under the timebox rule.
- Data surprises: the spec's facts table, including dev_0151 and the 146 silent devices (A6).
- Testing: the three test groups (triage rules, normalization and time, failed refresh and request states) and what each one protects.
- AI: the exact planning and fetching-disagreement content the spec requires.
- Time spent: the rough total only, which the developer copies from `TIME_LOG.md`. **Ask the developer for the number.** Never read or quote the log's detail.

**Steps**
- [ ] **Step 1 (documentation, no failing test):** write the checklist to check against. The nine headings above, the spec's README items 1–9 and the content rules above.
- [ ] **Step 2: Direct check.** Run `grep -n '^## ' README.md`. Expected before the edit: the skeleton headings with empty sections.
- [ ] **Step 3: Write** the README from `NOTES.md` and the spec, then delete `NOTES.md`.
- [ ] **Step 4: Run** `grep -n '^## ' README.md`. Expected: exactly the nine headings, in order. Re-read the README against the content rules and fix any gap. Run the before-commit checks (unchanged code, expected green).
- [ ] **Step 5: Review checkpoint:** `code-review` at `low` on the uncommitted changes (procedure in Global Constraints). For README findings, use the direct check (re-read against the content rules). List the rest.
- [ ] **Step 6: Stop for commit.** Proposed message: `docs: complete README`

---

## Final Task: verification, whole-branch review and hand-in notes

**Scope:** (required)
**Constraints:** Global Constraints apply.

- [ ] **Step 1: Full checks.** Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and the API hash check. Expected: every command exits 0, every test passes (report the count), and all three API files are `unchanged`. Fix in-scope failures (for a behaviour failure, write the reproducing test first) and rerun the affected checks.
- [ ] **Step 2: Fresh whole-branch review.** Dispatch a fresh reviewer (`superpowers:requesting-code-review`) on all commits since `666510f` plus the uncommitted changes. Give it `case-study.md`, the design spec and this plan's Review Focus. It checks:
  - every R1–R6 requirement and every D/A item has code and a named test or a README entry
  - every Review Focus test exists and asserts what is listed
  - the layering and protected areas are respected
  - the README content rules are met

  Fix Critical and Important findings using the checkpoint procedure, and list Minor ones for the developer.
- [ ] **Step 3: Manual unhappy-path checks.** Run `npm run dev` and open the printed URL in a desktop browser with DevTools.

  | # | Path | Setup and trigger | Expected display and actions | Recovery check |
  |---|---|---|---|---|
  | M1 | First load fails | Locally change the default `failureRate = 0.15` to `0.999` in `src/api/mockApi.ts` and reload | "Loading devices…", then (≤ about 3.4 s, after one silent retry) the alert "Couldn't load devices" with "Retry" and no table | In the console run `Math.random = () => 0.9999` and click Retry → "Retrying…" → the list. **Revert the file** and rerun the API hash check (`mockApi.ts unchanged`) |
  | M2 | Retry fails again | During M1, before overriding `Math.random`, click Retry | "Retrying…", then the same alert with Retry enabled | Continue with M1's recovery |
  | M3 | Refresh fails with the panel open | Default file. Load, open `GEN-646 Atlas Copco Generator` (serial `3485813`), and in the console run `Math.random = () => 0`. Click Refresh | "Updating…", then the banner "Couldn't refresh. Showing the last loaded data.". The list and panel are unchanged | `Math.random = () => 0.99`, click Refresh → the banner disappears and "Updated just now" shows. Note: returning from DevTools may also trigger a focus refetch once the data is older than 60 s. The result is the same |
  | M4 | No filter matches | Type `zzz` and select Critical | "No machines match your filters" and `Search: "zzz" · Highest open severity: Critical` | "Clear filters" → full ranked list, search empty, select All |
  | M5 | Filters hide the selection | Open any critical device, then select Info | The panel stays and shows "This machine is hidden by your current filters." | "Close details" → focus on the search field. Then select All |
  | M6 | Data surprises | Search `3588659`; select Unknown; search `3524326`; search `3485813`; search `3554278` | "Unnamed asset" row; one Unknown row (`GEN-421 Atlas Copco Generator`); `GEN-523 Atlas Copco Generator` with Open issues `2`; `GEN-646` shows "Last seen unavailable"; `WHE-331 Liebherr Wheel loader` shows "Just now" | Clear filters |
  | M7 | Keyboard and narrow layout | Tab to a device-name button and press Enter. Then resize to 375 px wide | Focus is on the panel heading with a visible focus ring. At 375 px the panel stacks below the list | "Close details" → focus returns to the same name button |
  | — | No devices with open issues, device removed by refresh, render crash | Can't be triggered with the supplied data and unchanged API files | Covered by `App filters > shows the no-open-issues state without a Clear button`, `App detail > shows an unavailable state when a refresh removes the selected device` and `ErrorBoundary > shows a fallback with a Reload button when a child throws` | — |

- [ ] **Step 4: Hand-in notes.** Prepare a short message for the developer to send. It covers:
  - the repository (`origin` = the `device-health-mvp` GitHub repo, branch `develop`; commits not squashed)
  - the README location
  - the verification results (the Step 1 counts and the M1–M7 outcomes)
  - the main decisions and trade-offs (D2 `retry: 1`, the D4 ordering, D7 "Highest open severity", the deferred D1)
  - the remaining gaps and Minor findings
  - the rough time spent

  **Flag for the developer:**
  - The brief doesn't say where or to whom to send the link (GitHub, GitLab or a zip including `.git`).
  - The repo has no `main` branch (only `develop`), so decide whether to open a PR or share `develop` directly.
  - Confirm the repository is visible to the reviewers.
- [ ] **Step 5: Stop for commit** of any fixes (`fix: …`, one per finding, messages proposed in the summary). Then stop: hand-in is the developer's action.
