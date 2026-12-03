# Device Health

A single screen that answers Jonas's morning question: *"Which of my machines have a problem right now, and which one should I deal with first?"*

## How to run it

```bash
npm install
npm run dev        # dev server, prints the local URL
npm test           # all tests, once (Vitest)
npm run lint       # oxlint
npm run typecheck  # tsc -b (checks every project reference)
npm run build      # type-check + production build
```

- Built and tested with Node 24.
- The supplied `mockApi.ts`, `types.ts` and `devices.json` live in `src/api/`, byte-for-byte unchanged. `fetchDevices()` keeps its default `failureRate = 0.15`, so about 15% of requests fail. The app retries once silently, so roughly 2% of loads end on the error screen. Use its Retry button.

## What I built

- **Triage list:** only devices with at least one open issue (110 of 240), most important first. Columns: asset, serial number, model, most severe open issue (severity and description), number of open issues, last seen.
- **Search and filter:** search by part of the asset name or serial number, plus a "Highest open severity" filter (All / Critical / Unknown / Warning / Info). They combine with AND and keep the ranked order.
- **Detail panel:** click a row, or use the asset-name button with the keyboard, to see the device and **all** of its issues, including acknowledged and resolved ones, with suggested actions. On narrow screens it stacks below the list.
- **Request states:** loading, first-load error with Retry, "Updating…", "Updated X ago", and a manual Refresh. A failed refresh keeps the last data and shows a warning banner.
- **Empty states:** "No machines currently have open issues" vs. "No machines match your filters" (names the active filters, with "Clear filters").
- **Safety net:** a top-level error boundary shows "Something went wrong" with Reload instead of a blank page.
- **Visual design:** styled after a design reference, using the MUI theme and `sx` only, with no change to behaviour. It has card surfaces, tinted severity chips (each meets WCAG AA), a skeleton table while the first load runs, and a round close button with an X. `docs/UI_POLISH.md` records what changed and what deliberately didn't.

## Decisions I made and why (structure, state, default ordering, libraries, anything you weighed up)

**Structure**
- `src/api/`: the starter files, untouched. Only `src/devices/useDevices.ts` imports the API.
- `src/domain/`: pure TypeScript with no React: normalization, "open", ranking, filters, labels, time formatting. This is where the rules live and where most tests point.
- `src/devices/useDevices.ts`: the one TanStack Query hook.
- `src/app/`: page state and composition (`App`, providers, query client, theme, error boundary, `useNow` clock).
- `src/components/`: presentational MUI components that only render their props.

**State**
- **Server state lives in TanStack Query.** Its `queryFn` runs `fetchDevices()` and then `normalizeDevices()`, so components only ever see clean data. The hook holds no loading, error or retry state of its own.
- **UI state is local `useState` in `App`:** search, severity filter and the selected device. Visible rows are derived on every render, and sorting always runs on a new array, never on the cached query data.
- **`retry: 1`.** The API fails 15% of the time and takes 0.4–1.2 s. One silent retry cuts visible failures to about 2.25%, with a worst wait of about 3.4 s before the error shows. The default `retry: 3` gets to about 0.05%, but the worst wait is about 12 s of spinner. One retry gets most of the benefit and lets Jonas act quickly.
- **Refresh:** `staleTime` is 60 s, refetch on window focus stays on, and there's a Refresh button. No polling.
- **Offline requests:** `networkMode: 'always'` attempts requests even when the browser reports that it is offline, rather than pausing them. A failed Refresh keeps the last loaded data and shows the refresh-error banner. Reconnect refetching is explicitly enabled. The supplied mock API runs locally, so being offline alone does not make it fail.

**Default ordering** (one fixed order, no sort control, computed from open issues only):
1. Worst open severity: Critical > Unknown > Warning > Info.
2. More open issues *at that severity* first, so three warnings never outrank two criticals.
3. Oldest issue at that severity first: it has waited longest.
4. Device ID, so the order is identical on every load.

Rejected alternatives:
- **A weighted score:** arbitrary weights that are hard to explain to Jonas.
- **Ranking by issue type:** needs domain knowledge I don't have.
- **Ranking by last seen:** it would double-count `not_reporting`.

The "most severe open issue" column uses the same rule: highest severity, then oldest, then issue ID.

**"Open" and the filter**
- **"Open" means `status === 'open'`**, checked in one `isOpen()` function. Acknowledged issues don't put a device on the list.
- **The severity filter matches the device's highest open severity.** A device with an open critical and an open warning appears under Critical, not Warning, because that's the row Jonas sees.

**Bad data and time display**
- **Bad data is handled once,** in `normalizeDevices()`, with a `console.warn` for each bad value. Never during render.
- **Missing serial numbers:** the table and the detail panel show "Unavailable". The normalized value stays empty, so the display fallback does not become searchable serial data.
- **Time display:** "Last seen" is relative ("5 minutes ago") via native `Intl`, re-rendered every 30 s.
  - **Clock skew:** a timestamp up to 10 minutes in the future counts as clock skew and reads "Just now". Further ahead shows the exact time plus "Timestamp is in the future". Values are never clamped.
  - **Missing or unreadable:** shows "Last seen unavailable".
  - **Issue times in the panel:** an unreadable detection time shows "Detected time unavailable".

**Accessibility**
- Every device name is a real `<button>`. The severity filter is a native `<select>`.
- Opening the panel focuses its heading. Closing returns focus to the row's button, or to the search field if the row is hidden. "Clear filters" also moves focus to the search field.
- If Refresh or Retry loses focus while disabled, focus returns to that button when the request finishes. A successful user-triggered Retry removes its button, so focus goes to search instead. Moving focus to another control or leaving the window while waiting cancels restoration. Initial loading and background recovery never focus search; a background refresh can restore focus to Refresh if it was already focused.
- Severity and status always have a text label, not just a colour. Unknown has its own purple chip so it never reads as a real API severity, and selected-row styling doesn't reuse the severity colours. Every text/background pair meets WCAG AA. Closed issues use muted text rather than opacity, so the severity chips keep their contrast.

**Assumptions** (not in the brief):
- A null severity shows as **Unknown** and ranks between Critical and Warning. An unclassified open issue might be serious, so I don't bury it.
- An unknown issue type (`modbus_timeout`) shows as a readable label ("Modbus timeout") and keeps its delivered severity.
- For a duplicate issue ID within a device, the first copy is kept.
- A null asset name shows as "Unnamed asset" and is still found by serial number. Typing "unnamed" doesn't match it.
- Contradictory backend data is shown as delivered. I didn't invent correction rules.

**Libraries** (each one serves a requirement):
- **React + TypeScript (strict), Vite** (with `@vitejs/plugin-react`, `@types/react`, `@types/react-dom`): the app, its types, and its dev server and build. The Vite template also brings `oxlint` (linting) and `@types/node` (types for the config files).
- **TanStack Query:** loading, error, retry and refetch state. It tells a failed first load apart from a failed refresh and keeps the last good data.
- **MUI (`@mui/material`)** plus its required peers **`@emotion/react`** and **`@emotion/styled`:** accessible table, inputs, alerts and layout.
- **Vitest + jsdom:** fast tests with the same config as Vite.
- **React Testing Library + `@testing-library/user-event`:** tests through what the user sees and does. **`@testing-library/dom`** is a required peer of RTL 16.
- **Not added:** DataGrid, an icons package, a router, a schema library and a date library. The requirements don't need them, and native `Intl` covers the formatting.

**Bundle**
- **The mock data loads separately.** `useDevices` loads the mock API with a dynamic `import()`, so the ~180 kB `devices.json` that `mockApi.ts` bundles becomes its own chunk. It's fetched during "Loading devices…", like a real API response.
- **Libraries are split into their own chunks:** React, MUI + Emotion, and the rest, via Rolldown `codeSplitting`. The total size is the same, but library chunks stay cached across app deploys, and no chunk is over Vite's 500 kB warning. The app code itself is about 25 kB (9 kB gzipped).

## What I cut, and why

- **Acknowledge.** It isn't one of the six MVP requirements. The structure leaves room for it (`useMutation` plus invalidating the devices query).
- **Large-fleet mode (~19,000 devices), list virtualization and server-side pagination.** The brief's fleet is 240 devices, the starter kit says large-fleet mode isn't needed, and the API has no paging parameters. The scaling design is in the next-steps section.
- **A sort control.** One clear default order answers "which one first?" better than making Jonas choose.

## Things in the data that surprised me

Measured on `devices.json` (240 devices).
- **Who gets listed:** 110 devices have at least one open issue. 94 have no issues at all, and 36 have only acknowledged or resolved issues.
- **Issue status counts:** 144 open, 32 acknowledged, 34 resolved. So "open" had to be defined exactly.
- **`asset.name: null`:** dev_0008, dev_0059 and dev_0142, all critical. Search would crash and the row would have no name.
- **`severity: null` on an open issue:** dev_0131. Ranking and filtering need a fallback (Unknown).
- **An issue type outside the contract,** `modbus_timeout`: dev_0089 and dev_0202.
- **The same issue ID twice** on one device: `iss_01206` on dev_0076, which would inflate the open count.
- **`lastSeenAt: null`:** dev_0034, plus dev_0171, which has a critical `not_reporting` issue.
- **A `lastSeenAt` 7 minutes after the data's generation time:** dev_0046. After the mock API's time shift it lands in the future, which is why the clock-skew tolerance exists.
- **Contradictions, shown as delivered:**
  - dev_0151 has an open `not_reporting` issue but was last seen 0.6 h before the data was generated.
  - 146 devices were last seen more than 24 h earlier, but only 21 of them have a `not_reporting` issue.
- **Starter code:**
  - `mockApi.ts` uses a constructor parameter property, so the template's `erasableSyntaxOnly` compiler option had to be turned off, because the file must stay unchanged.
  - `mockApi.ts` imports `devices.json` directly, which is why the mock data had to be split out of the main bundle.
- **TanStack Query v5 surprises:**
  - Refetching a query that has no data resets it to `pending` and clears the error. So "Retrying…" after a failed first load is detected as `isPending && errorUpdateCount > 0`, still from query state.
  - A failed refetch sets the status to `error` but keeps the data, so the list renders whenever data exists, not only on `isSuccess`.

## Testing: what I tested and why

109 tests in 12 files (`npm test`). Pure functions get plain unit tests. User-visible behaviour gets React Testing Library + user-event tests that mock only `fetchDevices` and use a fresh query client with retries off. Layout is checked by eye.

- **Triage rules** (`triage.test.ts`, `filters.test.ts`): they decide what Jonas sees first, and a silent mistake would send him to the wrong machine.
  - Only `open` counts.
  - Critical > Unknown > Warning > Info.
  - The count at the worst severity beats the total count.
  - The ID tie-break makes the order independent of input order.
  - A critical+warning device appears under Critical, not Warning.
  - Search trims whitespace and finds unnamed devices by serial.
- **Normalization and time** (`normalize.test.ts`, `time.test.ts`): protect against the real bad data above. These tests cover:
  - null severity, unknown types and duplicate IDs;
  - the exact 10-minute clock-skew boundary;
  - "Last seen unavailable" and "Detected time unavailable" instead of a crash.
- **Request states and the failed refresh** (`App.fetch`, `App.refresh`, `App.detail`, `queryClient`, `ErrorBoundary` tests): with a 15% failure rate, these paths will happen.
  - Loading, first-load error and Retry, and a retry that fails again.
  - Refresh is disabled with "Updating…" while a request is in flight.
  - A failed refresh keeps the list and the open panel and shows the banner, and the next success clears it.
  - Refresh attempts a request while offline and shows the banner if that request fails.
  - A render crash shows the fallback.
- **Panel, filters and focus** (`App.filters`, `App.detail`, `DeviceTable` tests):
  - Both empty states, and "Clear filters" restoring the ranked list.
  - One click selects exactly once.
  - The panel keeps its selection when filters hide the row, and handles a device that disappears or loses all its open issues.
  - Focus moves to the panel and back, and a background refresh never steals focus.
  - Refresh and Retry restore lost keyboard focus after success or failure, respect focus changes and window switches, and successful Retry focuses search only when appropriate.
  - A missing serial number has a visible fallback in both the table and detail panel.
- Tests were written before the code and seen failing. Tests added later for behaviour that already worked were checked by breaking the code on purpose. That caught one test that couldn't fail: TanStack Query keeps the same data object when a refetch returns identical data, so the test needed different data.

## How I used AI (tools, what for, what you changed or threw away)

**Tools:** Claude Code with the Superpowers workflow skills (brainstorming, writing plans, executing plans with test-driven development, code review), plus Context7 for current library docs (MUI 9, Vite 8 / Rolldown).

**How planning worked:** I used AI in two planning passes: first an exploratory brainstorm to map the decisions, then a grilling session to stress-test them. Where the two disagreed, I made the final call, and the design and plan in `docs/superpowers/` record the result.

**The fetching disagreement**
- **What the AI suggested:** a handwritten `useDevices` hook managing its own `loading` / `error` / `data` / `retry` state, with one automatic retry.
- **What I chose instead, and why:** TanStack Query. It already tells a first-load failure (`isLoadingError`) apart from a failed refresh (`isRefetchError`), and it keeps the last successful list in `data` when a refresh fails. I didn't want to write and maintain that request-state logic by hand.
- **What stayed:** `useDevices` still exists, but only as a thin wrapper around `useQuery`. The AI's suggestion of a single retry was kept as `retry: 1`.

**Implementation:** the AI implemented the plan task by task, writing tests first. I staged and committed every task myself after reviewing it, which is why the history is one commit per feature. Things I changed or threw away after review:
- **Threw away** a render-only smoke test in favour of workflow tests, and dropped the planned unit-test file for labels. Labels are covered through the UI tests instead.
- **Focus:** "Clear filters" removed the focused button, so keyboard users lost their place. Focus now moves to the search field.
- **Contrast:** closed issues were dimmed with opacity, which dropped the critical chip below WCAG AA. They now use muted text, and the chips keep full contrast.
- **A crash:** an invalid issue timestamp made `Intl.DateTimeFormat` throw and crashed the whole screen. It now shows "Detected time unavailable".
- **Tests that were too weak:** I asked for exact ranked order after "Clear filters", for filters to be changed in the no-open-issues state, and for Space-key, focus-on-switch, no-focus-steal-on-refresh and unknown-type tests.
- **Bundle:** I asked for the >500 kB bundle warning to be fixed properly, not hidden. That led to the lazy mock API and the vendor chunks.

## If I had 2 more days / 2 more weeks

**2 more days**
- **Acknowledge:** `useMutation`, then invalidate the devices query, with the acknowledged issue shown in muted text in the panel.
- **End-to-end tests in a real browser** (Playwright) for the unhappy paths: failed load, failed refresh with the panel open, keyboard and 375 px layout.
- **Retrying a failed chunk load:** if the lazily loaded mock-API chunk fails to download, some browsers keep failing that import until the page is reloaded.

**2 more weeks**
- **Live updates:** polling or server push instead of refresh-on-focus.
- **Scaling: a proposal for the backend team, not something I can build against the supplied `mockApi.ts`:**
  - **Why not now:** `fetchDevices()` has no cursor, limit or sort parameters. Paginating on the client before ranking would break "most important first", because page 1 would not be the most urgent devices.
  - **Cursor pagination with ranking on the server:** for example `GET /devices?cursor=…&limit=50&severity=…&q=…`, returning `nextCursor`. The server applies the ranking, search and filter, so every page is already in priority order.
  - **Client:** TanStack Query's `useInfiniteQuery` loads the next page as Jonas scrolls.
  - **Virtualization:** TanStack Virtual once lists reach thousands of rows (large-fleet mode is about 19,000 devices), keeping focus return working for rows that have scrolled out of view.

## Time spent

About **4 hours** in total.

I did this on a disrupted day: I couldn't find 4 hours in a row, so I worked in short blocks whenever I had free time. I tracked each block to keep the total honest.

- **Planning and brainstorming: about 1 hour.** Reading the brief and the data, deciding the ordering rules and assumptions, and writing the design and plan with AI.
- **Building: about 2 hours.** Implementing the plan task by task with AI, test-first, with a review after each task.
- **UI/UX and review: about 1 hour.** Visual design polish, then a final code review and the fixes it found.
