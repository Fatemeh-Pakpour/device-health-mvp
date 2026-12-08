# Acknowledge an issue: design

Date: 2026-12-08. Builds on spec D1 ("Acknowledge is deferred… `useMutation` + `invalidateQueries`"). The main spec is not edited.

## Why
A fleet manager who has dealt with an issue marks it Acknowledged, so the list keeps showing only the machines that still need attention.

## Approaches
- **A: update from the mutation response (chosen).** After the server confirms, patch the issue's status in the query cache at once, then start a background reload. The UI is right even if the reload fails.
- B: wait for the reload. Slower (two round trips) and shows stale state when the reload fails (15%).
- Optimistic update: rejected. Acknowledge fails 20% of the time, so the UI would visibly roll back.

## Design
- `src/devices/useAcknowledgeIssue.ts`: `useMutation`. `mutationFn` loads `acknowledgeIssue` through a dynamic `import('../api/mockApi')` (keeps `devices.json` out of the main bundle). `networkMode: 'always'`, retry 0 (mutation default).
- `onSuccess`: `setQueryData(DEVICES_QUERY_KEY, …)` sets that issue's status to `'acknowledged'`, keeping the previous `updatedAt`; then `invalidateQueries({ queryKey: DEVICES_QUERY_KEY })` is called **without awaiting it**, so the mutation settles immediately and the reload runs in the background.
- `App` owns the single mutation and passes `onAcknowledge`, the pending issue id and the failed issue id to `DetailPanel` → `IssueItem`. Components stay presentational.
- Non-goals: undo, acknowledging from the list, bulk acknowledge. `src/api/*` unchanged.

## Acceptance checklist
- [ ] "Acknowledge" button only on open issues in the panel.
- [ ] While pending: label "Acknowledging…", `aria-disabled`, clicks ignored (no second request). All Acknowledge buttons ignore clicks until the request settles.
- [ ] On failure: inline error "Couldn't acknowledge this issue." in that issue; button reads "Try again", keeps focus; clicking resends.
- [ ] On success: the issue shows Acknowledged immediately, before the reload returns; the reload then refreshes counts, ranking and filters.
- [ ] Last open issue acknowledged: the row leaves the list; the panel stays open showing the issue as Acknowledged and the existing "isn't in the list" note.
- [ ] After success, focus moves to the panel heading.
- [ ] Lint, typecheck, tests and the API hash check pass.

## Tests (`src/app/App.acknowledge.test.tsx`, mock `fetchDevices` and `acknowledgeIssue`)
1. "acknowledging the last open issue removes the device's row but keeps its details visible as acknowledged": the reload is held with `deferred()`, and the assertions run while it is still pending, proving the UI updates from the mutation response.
2. Failure and retry (mandatory): the first `acknowledgeIssue` rejects, the error and "Try again" appear, the issue is still open; the retry succeeds and the issue shows Acknowledged.

## Builder's calls
- Exact copy and layout of the button and error inside `IssueItem`.
