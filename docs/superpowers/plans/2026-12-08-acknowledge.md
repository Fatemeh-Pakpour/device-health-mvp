# Acknowledge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An "Acknowledge" button on each open issue in the detail panel, with duplicate-click protection, inline error and retry, and an immediate UI update on success.

**Architecture:** One `useMutation` hook in `src/devices/`. On success it patches the issue's status in the `['devices']` cache, then starts a background `invalidateQueries` without awaiting it. `App` owns the mutation and passes plain props to `DetailPanel`.

**Tech Stack:** React 19, TanStack Query v5, MUI 9 (`sx` only), Vitest + RTL + user-event.

**Spec:** `docs/superpowers/specs/2026-12-08-acknowledge-design.md` (builds on D1 of `docs/superpowers/specs/2026-12-02-device-health-design.md`, which is not edited).

## Global Constraints
- `src/api/*` byte-for-byte unchanged (API hash check). `acknowledgeIssue` only through dynamic `import('../api/mockApi')`.
- "Open" only through `isOpen()`. No new dependencies. Components stay presentational.
- Copy: `Acknowledge`, `Acknowledging…`, `Try again`, `Couldn't acknowledge this issue.`; the status label stays `statusLabel()` → `Acknowledged`.
- Tests: plain Vitest assertions (no jest-dom), query by role/name, mock only the API boundary.
- Before handing back: `npm run lint`, `npm run typecheck`, `npm test`, API hash check. No git commands: stop with a proposed message.

## Review Focus
1. Double click or Enter twice while pending → exactly one request. Covered in test 1.
2. Failure → focus stays on the same button, now "Try again". Covered in test 2.
3. Reload after a successful acknowledge fails (15%) → issue stays Acknowledged and the existing "Couldn't refresh" banner shows. Comes from the cache patch; checked by hand.
4. A background refetch in flight when the acknowledge succeeds must not overwrite the patch: `invalidateQueries` cancels and restarts it by default (`cancelRefetch: true`). Checked by hand.
5. Browser offline → the request fails visibly instead of pausing (`networkMode: 'always'`). Checked by hand.

---

### Task 1: Acknowledge from the detail panel

**Files:**
- Create: `src/devices/useAcknowledgeIssue.ts`
- Modify: `src/components/DetailPanel.tsx` (`PanelState` unchanged; new prop; `IssueItem`)
- Modify: `src/app/App.tsx` (wire the mutation)
- Test: `src/app/App.acknowledge.test.tsx`

**Interfaces:**
- `useAcknowledgeIssue(): UseMutationResult<{ issueId: string; acknowledgedAt: string }, Error, { deviceId: string; issueId: string }>`
- `DetailPanel` new prop `acknowledge: { pendingIssueId: string | null; failedIssueId: string | null; onAcknowledge: (issueId: string) => void }`

- [ ] **Step 1: Write both failing tests** in `src/app/App.acknowledge.test.tsx`

Mock: `vi.mock('../api/mockApi', async (importOriginal) => ({ ...(await importOriginal<typeof import('../api/mockApi')>()), fetchDevices: vi.fn(), acknowledgeIssue: vi.fn() }))`, reset both in `beforeEach`. Fleet: `makeDevice()` (`EXC-100 Volvo Excavator`, issue `iss_t001`, open) plus a second device `makeDevice({ id: 'dev_t002', serialNumber: '3500002', asset: { name: 'GEN-200 Atlas Copco Generator', brand: 'Atlas Copco', machineType: 'Generator' }, issues: [makeIssue({ id: 'iss_t002' })] })`, so the table stays.

```ts
it("acknowledging the last open issue removes the device's row but keeps its details visible as acknowledged", async () => {
  fetchDevicesMock.mockResolvedValueOnce(fleet())
  const reload = deferred<Device[]>()
  fetchDevicesMock.mockReturnValueOnce(reload.promise) // held: proves the UI updates before the reload returns
  const ack = deferred<{ issueId: string; acknowledgedAt: string }>()
  acknowledgeIssueMock.mockReturnValueOnce(ack.promise)
  const { user } = renderApp()
  await screen.findByRole('table', { name: 'Devices with open issues' })

  await user.click(screen.getByRole('button', { name: EXCAVATOR }))
  const panel = screen.getByRole('complementary', { name: EXCAVATOR })
  await user.click(within(panel).getByRole('button', { name: 'Acknowledge' }))
  await user.click(within(panel).getByRole('button', { name: 'Acknowledging…' }))
  expect(acknowledgeIssueMock).toHaveBeenCalledTimes(1)
  expect(acknowledgeIssueMock).toHaveBeenCalledWith('dev_t001', 'iss_t001')

  ack.resolve({ issueId: 'iss_t001', acknowledgedAt: new Date().toISOString() })

  await within(panel).findByText('Acknowledged')
  expect(screen.queryByRole('button', { name: EXCAVATOR })).toBeNull()
  screen.getByRole('button', { name: 'GEN-200 Atlas Copco Generator' })
  within(panel).getByText("This machine has no open issues, so it isn't in the list.")
  expect(within(panel).queryByRole('button', { name: 'Acknowledge' })).toBeNull()
  expect(document.activeElement).toBe(within(panel).getByRole('heading', { level: 2, name: EXCAVATOR }))
  expect(fetchDevicesMock).toHaveBeenCalledTimes(2) // reload started, still pending
  reload.resolve(fleetWithIss001Acknowledged())
})

it('a failed acknowledge shows an error and Try again sends it again', async () => {
  fetchDevicesMock.mockResolvedValueOnce(fleet()).mockResolvedValue(fleetWithIss001Acknowledged())
  acknowledgeIssueMock
    .mockRejectedValueOnce(new ApiError(500, 'Could not acknowledge issue iss_t001 on device dev_t001'))
    .mockResolvedValueOnce({ issueId: 'iss_t001', acknowledgedAt: new Date().toISOString() })
  // …load, open EXCAVATOR, click 'Acknowledge'
  await within(panel).findByText("Couldn't acknowledge this issue.")
  const retry = within(panel).getByRole('button', { name: 'Try again' })
  expect(document.activeElement).toBe(retry)
  expect(within(panel).queryByText('Acknowledged')).toBeNull()
  await user.click(retry)
  await within(panel).findByText('Acknowledged')
  expect(within(panel).queryByText("Couldn't acknowledge this issue.")).toBeNull()
  expect(acknowledgeIssueMock).toHaveBeenCalledTimes(2)
})
```

- [ ] **Step 2: Run and see both fail**

Run: `npm test -- src/app/App.acknowledge.test.tsx`
Expected: 2 FAIL, unable to find role button "Acknowledge".

- [ ] **Step 3: Implement `useAcknowledgeIssue()`** in `src/devices/useAcknowledgeIssue.ts`

`mutationFn` loads `acknowledgeIssue` through a dynamic import, then calls `acknowledgeIssue(deviceId, issueId)`. `networkMode: 'always'`, no retry. `onSuccess`: `queryClient.setQueryData<HealthDevice[]>(DEVICES_QUERY_KEY, updater, { updatedAt: <previous dataUpdatedAt> })`, where the updater maps the issue with `issueId` to `status: 'acknowledged'` (leave `undefined` data alone). Then `void queryClient.invalidateQueries({ queryKey: DEVICES_QUERY_KEY })`, **not awaited and not returned**. Confirm the `setQueryData` `updatedAt` option with Context7 first.

- [ ] **Step 4: Add the button to `IssueItem` and thread the `acknowledge` prop** through `DetailPanel` → `DeviceDetails` → `IssueItem`

The button renders only when `isOpen(issue)`. While `pendingIssueId !== null`, every button has `aria-disabled="true"` and its click does nothing. Never use `disabled`, because it drops focus. The pending issue's label is `Acknowledging…`. When `failedIssueId === issue.id`, show `<Alert severity="error">Couldn't acknowledge this issue.</Alert>` and the label `Try again`. Keep the same element in both states, so focus stays on it.

- [ ] **Step 5: Wire it in `App`**

`const acknowledge = useAcknowledgeIssue()`. `onAcknowledge(issueId)` returns early when `acknowledge.isPending` or there is no `selectedDeviceId`. Otherwise it calls `acknowledge.mutate({ deviceId: selectedDeviceId, issueId }, { onSuccess: () => panelHeadingRef.current?.focus() })`. `pendingIssueId` comes from `isPending ? variables.issueId : null`; `failedIssueId` from `isError ? variables.issueId : null`.

- [ ] **Step 6: Run and see both pass**

Run: `npm test -- src/app/App.acknowledge.test.tsx`
Expected: 2 PASS.

- [ ] **Step 7: Full checks**

`npm run lint`, `npm run typecheck`, `npm test`, then the API hash check (device-health plan, Task 1 Step 4). Expected: all exit 0, no new warnings, three lines `… unchanged`.

- [ ] **Step 8: Manual check** in `npm run dev`

Acknowledge several issues until one fails (20%). Check the error, Try again and focus, and the Review Focus items 3–5.

- [ ] **Step 9: Stop for commit.** Proposed message: `feat: acknowledge open issues from the detail panel`
