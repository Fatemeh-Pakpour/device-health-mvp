# Device Health MVP: design

This is the authoritative design for the MVP: what to build and why. The authoritative implementation plan (how and in what order) is `docs/superpowers/plans/2026-12-02-device-health.md`. The two files don't repeat each other.
The decisions below came out of a planning ("grilling") session before any code was written, and were then reviewed against the brief and the starter files. Each one gives the decision first and then why.
The private time log is in `TIME_LOG.md`, which is gitignored and not part of the submission.

## Goal

Answer Jonas's morning question: *"Which of my machines have a problem right now, and which one should I deal with first?"*
Timebox: 3–4 hours in total, including verification.
Source of requirements: `case-study.md` (the brief).

**Out of scope for this MVP:** large-fleet mode (`fetchDevices({ fleetSize: 'large' })`, about 19,000 devices), list virtualization, and server-side cursor pagination. The brief's fleet is 240 devices (110 listed), the starter kit says large-fleet mode is not needed for the case, and the API has no pagination parameters. All three go under README "What I cut", and the scaling design goes in README section 8.

## Facts found in the data (`devices.json`, 240 devices)

| Finding | Where | Impact |
|---|---|---|
| 110 devices have at least one `open` issue. 94 have no issues at all. 36 have only non-open (acknowledged or resolved) issues | many | Only the 110 appear in the list. The 130 excluded devices fall into two different groups |
| Issue status as loaded: 144 open, 32 acknowledged, 34 resolved | many | "Open" has to be defined exactly (D3) |
| `asset.name: null` | dev_0008, dev_0059, dev_0142 (all critical) | Search would crash, and the row would have no name |
| `severity: null` on an open issue | dev_0131 | Ranking and filtering need a fallback |
| Unknown issue type `modbus_timeout` | dev_0089, dev_0202 | Anything that looks issues up by type must not assume the six known types |
| Duplicate issue ID `iss_01206` | dev_0076 (critical) | The open count would be wrong, and React warns about duplicate keys |
| `lastSeenAt: null` | dev_0034, dev_0171 (critical `not_reporting`) | The display needs a fallback |
| `lastSeenAt` exactly 7 min after `generatedAt` | dev_0046 | Shows as a future time after the mock API's time shift |
| `mockApi.ts` uses a constructor parameter property | `ApiError` | Not allowed with `erasableSyntaxOnly`, so that compiler option must be off (the file must stay unchanged). Not yet verified whether the Vite template turns it on; S1 checks with `tsc --noEmit` |
| `mockApi.ts` imports `devices.json` directly | `mockApi.ts` | JSON imports must be enabled (`resolveJsonModule: true`) |
| A `not_reporting` issue is open, but the device was last seen 0.6 h before `generatedAt` | dev_0151 | Contradictory backend data. Shown exactly as delivered and noted in the README. No corrective rule |
| 146 devices last seen more than 24 h before `generatedAt`; only 21 of them have a `not_reporting` issue | many | Contradictory or incomplete backend data. Shown as delivered and noted in the README. No staleness rule is derived from it |

The rows above are measured on `devices.json`. `fetchDevices()` shifts every timestamp by the same offset, so relative gaps stay the same.

## Decisions

**D1: Acknowledge is deferred.** It isn't one of the six MVP requirements. It goes under "What I cut", and the structure leaves room to add it later (`useMutation` + `invalidateQueries`). Build it only if all required work **and** verification are done. Don't assume it will be the live-change task.

**D2: Fetching with TanStack Query, `retry: 1`.** `useDevices()` is a thin wrapper around `useQuery`. It holds only the query key, the `queryFn` (`fetchDevices()` then `normalizeDevices()`) and the query options. It has no loading, error or retry state of its own; components read TanStack Query's result directly.

Why `retry: 1`, weighing recovery against waiting time. The API fails 15% of requests and takes 0.4–1.2 s. TanStack's default back-off waits 1 s, 2 s and 4 s between retries.
- No retry: 15% of loads fail visibly.
- `retry: 1`: one silent retry brings visible failures down to about 2.25%. The worst wait before an error is about 3.4 s (2 × 1.2 s + 1 s).
- Default `retry: 3`: brings visible failures down to about 0.05%, but the worst wait is about 11.8 s (4 × 1.2 s + 7 s) of spinner before Jonas can act.
- So one retry gets most of the recovery for a short wait. When a failure does happen, it shows quickly with a Retry button.

The error screen's Retry calls `refetch()`. If a background refetch fails, keep the current data and show a banner.

**D3: "Open" means `status === 'open'`, defined in one `isOpen()` function.** Only open issues count for whether a device is listed, its open count, its worst severity and the ranking. The detail panel shows **all** issues: open ones first, then acknowledged and resolved ones dimmed with a status label.

**D4: Default ranking, a pure comparator computed from open issues only:**
1. Worst open severity (critical > unknown > warning > info)
2. Number of open issues at that worst severity, descending
3. Oldest `detectedAt` at that worst severity, ascending
4. Device `id`, as a final tie-breaker so the order is the same on every run
5. Devices with no open issues go last

**Representative open issue** (the "most severe open issue" column). From the device's open issues, after duplicates are removed:
1. Highest severity (critical > unknown > warning > info)
2. Oldest `detectedAt`
3. Issue `id`, ascending, so the pick is the same on every run

The row shows that issue's description (`message`) and its severity. The same pure helper feeds the row, the comparator and the filter.

Rejected: a weighted score (the weights are arbitrary and hard to explain), ranking by issue type (needs domain input), and ranking by `lastSeenAt` (it would count `not_reporting` twice).

**D5: A pure `normalizeDevices()` function, called inside the `queryFn`.** The raw API types (`types.ts`) stay separate from the normalized types the app uses. No schema library.
- `severity: null` becomes `'unknown'`, ranked between critical and warning. **This is an assumption, written down in the README.**
- Unknown issue types are kept, with `type` widened to `string`.
- Duplicate issue IDs are removed within each device (the first copy is kept).
- A null asset name is displayed as "Unnamed asset" (search still matches the serial number).
- Invalid values are logged during normalization, never during rendering.

**D6: Timestamp display.**
- A future time within a documented **10-minute** tolerance (`CLOCK_SKEW_TOLERANCE_MS`) shows as "Just now".
- Further in the future: the exact date and time plus "Timestamp is in the future".
- Missing or unparseable: "Last seen unavailable".
- Valid timestamps are kept as they are, not clamped.
- Test the tolerance boundary.

**D7: Severity filter.** A single choice labelled **"Highest open severity"**: All / Critical / Unknown / Warning / Info. It matches the same derived worst-open-severity value used for the row and for sorting. "All" only removes the severity restriction. Search (case-insensitive, matches part of the asset name or the serial number) is combined with it using AND. Filtering runs on the sorted list.

There are two different empty states:
- **No devices with open issues:** the fleet loaded, but no device has an open issue. It shows "No machines currently have open issues". There is no Clear button, because filters aren't the cause.
- **No filter matches:** devices with open issues exist, but none match the search or filter. It names the active filters and has a "Clear filters" button. Devices with no open issues (if ever included) show under All only. Test: a device with a critical and a warning issue appears under Critical but not under Warning.

**D8: Detail panel.**
- `selectedDeviceId` in `useState`. The device is looked up from the **full** query data, not the filtered list.
- A non-modal side panel on wide screens; on narrow screens it stacks below the list.
- If the filters hide the selected row, the selection stays and the panel shows a clear message.
- If a successful refresh removes the device, the panel shows an "unavailable" state with a Close button.
- Accessible labelling. Focus moves to the panel on user-triggered open and back to the device's row on close.
- No routing.

**D9: Refetch policy.** `staleTime: 60_000`. Refetch on window focus stays on. A manual "Refresh" button uses the same `refetch()` as Retry. An "Updating…" indicator shows while `isFetching`, along with "Updated X ago". Polling and server push are left for later ("2 more weeks").

**D10: Stack.** Each library is justified by the requirement it serves:
- Vite, React, strict TypeScript
- TanStack Query (server state: loading, error, retry, refetch)
- MUI (`@mui/material`, plus its required peer dependencies `@emotion/react` and `@emotion/styled`), styled with `sx`, a small shared theme, and `styled()` for reused styling
- Vitest, React Testing Library, user-event, jsdom
- Native `Intl` formatting through small helpers
- Search, filters and selection in local React state
- Tests mock the API boundary with a new `QueryClient` and retries off
- The supplied API files are kept unchanged, including their failure rates

Don't overstate dependency counts or dismiss other valid tools.

**D11: MUI components.**
- Core `Table`. **The whole row is clickable with the mouse.** The **device name is a real `<button>`** that opens the same panel for keyboard and screen-reader users. No separate "Details" button or column. One click opens the panel exactly once.
- Visible keyboard focus. Selected-row styling is kept separate from the severity colours.
- A non-modal `Paper component="aside"` inside a responsive `Stack`.
- A native `<select>` for the severity filter.
- A small theme with one shared severity-colour map. Readable colours, with a distinct treatment for Unknown.
- No DataGrid and no icons package, because the current requirements don't need them.

D12 (way of working) is in the implementation plan.

**D13: One top-level `ErrorBoundary`, written by hand, no library.**
- A small class component (React still needs a class for error boundaries) wraps the whole app.
- It catches unexpected errors thrown while rendering, such as a bug or a data shape that normalization didn't anticipate. It shows "Something went wrong" and a Reload button (`window.location.reload()`), instead of a blank page.
- API errors stay out of it. TanStack Query's `throwOnError` stays off (the default), so request failures are handled only by the D2 error screen and refresh banner.
- One test: a child that throws renders the fallback message and the Reload button.
- No 404 page. There is no routing (D8), and the app serves a single screen for every path.

## Assumptions

These are not requirements from the brief. Each one is listed in the README.
- **A1:** `severity: null` is shown as "Unknown" and ranked between Critical and Warning. The fail-safe reading: an unclassified open issue might be serious. Severity is not guessed from the issue type.
- **A2:** Unknown issue types (for example `modbus_timeout`) are shown with a readable label made from the raw type, and keep the severity they were delivered with.
- **A3:** For a duplicate issue ID within a device, the first copy is kept.
- **A4:** A null asset name is shown as "Unnamed asset". The device can still be found by serial number.
- **A5:** A future `lastSeenAt` within a 10-minute tolerance is treated as clock skew and shown as "Just now".
- **A6:** Contradictory backend data (dev_0151, silent devices with no `not_reporting` issue) is shown as delivered. No corrective business rules are invented.
- **A7:** "Open" means exactly `status === 'open'`. Acknowledged issues do not make a device eligible.

## Required list columns (R2)

1. Asset name (A4 fallback)
2. Serial number
3. Device model
4. Most severe open issue: the representative issue's description and severity (D4)
5. Number of open issues (after duplicates are removed)
6. Last seen (D6)

## README sections (required by the brief)

1. How to run it
2. What I built
3. Decisions I made and why (structure, state, default ordering, libraries, anything I weighed up)
4. What I cut, and why (Acknowledge, D1; large-fleet mode, virtualization and server-side cursor pagination, see "Out of scope")
5. Things in the data that surprised me (the facts table, including the contradictions)
6. Testing: what I tested and why
7. How I used AI (tools, what for, what I changed or threw away). This section must include:
   - **How planning worked:** "I used AI in two planning passes: first an exploratory brainstorm to map the decisions, then a grilling session to stress-test them. Where the two disagreed, I made the final call, and the design and plan in `docs/superpowers/` record the result."
   - **The fetching disagreement:**
     - **What the AI suggested:** a handwritten `useDevices` hook managing its own `loading` / `error` / `data` / `retry` state, with one automatic retry.
     - **What I chose instead, and why:** TanStack Query. It already tells a first-load failure (`isLoadingError`) apart from a failed refresh (`isRefetchError`), and it keeps the last successful list in `data` when a refresh fails. I didn't want to write and maintain that request-state logic by hand.
     - **What stayed:** `useDevices` still exists, but only as a thin wrapper around `useQuery` (D2). The AI's suggestion of a single retry was kept as `retry: 1`.
8. If I had 2 more days / 2 more weeks. This section must include the scaling note. **It is a proposal for the backend team, not a task in this project.** It needs new API parameters, so it can't be built against the supplied `mockApi.ts`:
   - **Why not now:** `fetchDevices()` has no cursor, limit or sort parameters. Paginating on the client before ranking would break "most important first" (D4), because page 1 would not be the most urgent devices.
   - **Cursor pagination with ranking on the server:** for example `GET /devices?cursor=…&limit=50&severity=…&q=…`, returning `nextCursor`. The server applies the D4 ranking, search and filter, so every page is already in priority order.
   - **Client:** TanStack Query's `useInfiniteQuery` loads the next page as Jonas scrolls.
   - **Virtualization:** TanStack Virtual once lists reach thousands of rows (for example large-fleet mode, about 19,000 devices). Keep focus return (D8) working for rows that have scrolled out of view.
9. Time spent (rough total only, taken from the private log)
