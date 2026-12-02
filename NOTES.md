# README notes (working file, folded into README.md in Task 8)

## Libraries
- Vite (react-ts template): dev server and build. The template also brings `oxlint` (lint) and `@types/node`.
- TanStack Query: server state (loading, error, retry, refetch).
- MUI + Emotion (MUI's required peer dependencies): accessible core components.
- Vitest, jsdom, React Testing Library (+ its required peer `@testing-library/dom`), user-event: tests.

## Setup
- Starter files moved unchanged to `src/api/`. Integrity check compares them with starter commit df294ed.
- `erasableSyntaxOnly` removed from `tsconfig.app.json`: `ApiError` in `mockApi.ts` uses a constructor parameter property, and that file must stay unchanged.

## Task 2: loading, errors, normalization
- Bad backend data is handled once in `normalizeDevices()`: a null or unknown severity becomes `unknown`, unknown issue types are kept as strings, a repeated issue ID within a device keeps only the first copy, and a null name or `lastSeenAt` stays `null` ("Unnamed asset" in the UI). Each case logs one `console.warn`.
- Surprise: in TanStack Query v5, refetching a query that has no data resets it to `pending` (the error is cleared). So "Retrying…" after a failed first load is detected as `isPending && errorUpdateCount > 0`, still from query state, not local state.
- `retry: 1` lives in `createQueryClient()`: one failure is retried silently, and the error shows only after two failed calls.

## Task 3: open-issue list
- Only devices with at least one `status === 'open'` issue are listed. Acknowledged and resolved issues don't count, and every open check goes through `isOpen()`.
- The "Most severe open issue" column shows one representative issue: highest severity (Critical > Unknown > Warning > Info), then the oldest, then the lowest issue ID, so the choice never depends on API order.
- Severity colours live in one `severityColors` map. Unknown is purple so it doesn't read as a real API severity. Every chip's text/background pair measures at least 6.5:1 contrast (WCAG AA needs 4.5:1).

## Task 4: ranking (README section 3)
- One fixed order, no sort control: worst open severity (Critical > Unknown > Warning > Info), then more open issues at that severity, then the oldest issue at that severity, then device ID so the order is identical on every load. Devices with no open issue go last (they aren't listed anyway).
- Count and age are taken at the worst severity only: three warnings don't make a device outrank one with two criticals.
- Rejected: a weighted score (arbitrary weights, hard to explain to Jonas), ranking by issue type (needs domain input we don't have), ranking by `lastSeenAt` (it would count `not_reporting` twice).
- Sorting always runs on a new array, never on TanStack Query's cached data.

## Task 5: search and severity filter
- Search is case-insensitive and trimmed, and matches part of the asset name or the serial number. A device with no name is found by serial only: typing "unnamed" doesn't match the "Unnamed asset" label.
- The severity filter is "Highest open severity": a device with an open critical and an open warning shows under Critical, not Warning. It reads the row's `worstSeverity` and doesn't recompute it.
- Search and severity combine with AND, and filtering runs on the already ranked list, so the order never changes.
- Two separate empty states: "No machines currently have open issues" (nothing to clear) vs. "No machines match your filters", which names the active filters and offers "Clear filters".
- The severity filter is a native `<select>` (MUI `TextField select` with `native: true`) for built-in keyboard and screen-reader support.
- "Clear filters" moves keyboard focus to the search field. Otherwise the focused button disappears with the no-matches state and focus falls back to the page body.

## Task 6: last seen and refresh
- "Last seen" is relative ("5 minutes ago"), rounded down to whole minutes, hours or days with `Intl.RelativeTimeFormat` (no date library). Under a minute ago reads "Just now".
- Clock skew: a timestamp up to 10 minutes in the future is treated as "Just now". Further ahead, the exact date and time show with "Timestamp is in the future". Valid times are never clamped. A missing or unparseable time reads "Last seen unavailable".
- Relative times re-render every 30 s from a `useNow` clock, without refetching.
- Refresh state comes only from query state: "Updating…" and a disabled Refresh button while fetching, "Updated X ago" otherwise.
- Surprise: in TanStack Query v5 a failed refetch sets status to `error` but keeps the data, so the list renders whenever data exists (not on `isSuccess`). A failed refresh shows a warning banner and keeps rows, filters and "Updated X ago" for the last good data. The full-page load error only appears when there is no data, so the two can't show together.

## Task 7: detail panel
- Click a row, or press Enter or Space on the asset-name button, to open a side panel (below the list on narrow screens). It shows the device details and **every** issue: open ones first by priority, then acknowledged and resolved ones. Closed issues use muted text (the theme's secondary colour, about 5.7:1 contrast) and a written status label, so colour isn't the only cue. Severity chips stay at full strength: an earlier opacity-based dimming dropped the critical chip's white text to about 3.1:1, below WCAG AA.
- Focus: opening moves focus to the panel heading, and closing returns it to the row's name button, or to the search field if the row isn't listed. Only a user action moves focus; background refreshes never do.
- The selected device is looked up in the full data, not the filtered list. Filtering it out keeps the panel open with "This machine is hidden by your current filters." If a successful refresh no longer contains it, the panel says "This machine is no longer available". A failed refresh keeps the panel as it was. If a refresh leaves it with no open issues, its row leaves the list and the panel says "This machine has no open issues, so it isn't in the list."
- Unknown issue types from the backend are shown sentence-cased (`modbus_timeout` → "Modbus timeout"). Known types have fixed labels that the type checker forces to cover every API type.
- An issue with an unparseable `detectedAt` shows "Detected time unavailable" in the panel. `Intl.DateTimeFormat` throws on an invalid date, which had crashed the whole screen into the error boundary.
