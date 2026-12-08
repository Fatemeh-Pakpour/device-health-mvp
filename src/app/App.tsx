import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useLayoutEffect, useRef, useState } from 'react'
import { DetailPanel, type PanelState } from '../components/DetailPanel'
import { DeviceTable } from '../components/DeviceTable'
import { NoMatchesState, NoOpenIssuesState } from '../components/EmptyStates'
import { LoadErrorState, LoadingRefreshButton, LoadingState } from '../components/FetchStates'
import { FilterBar } from '../components/FilterBar'
import { RefreshStatus } from '../components/RefreshStatus'
import { useRestoreFocus } from '../components/useRestoreFocus'
import { useAcknowledgeIssue } from '../devices/useAcknowledgeIssue'
import { useDevices } from '../devices/useDevices'
import { EMPTY_FILTERS, matchesFilters, type Filters } from '../domain/filters'
import type { HealthDevice } from '../domain/healthTypes'
import { buildDeviceRows, type DeviceRow } from '../domain/triage'
import { useNow } from './useNow'

function DeviceResults({
  rows,
  visibleRows,
  filters,
  onClearFilters,
  now,
  selectedDeviceId,
  onSelect,
}: {
  rows: DeviceRow[]
  visibleRows: DeviceRow[]
  filters: Filters
  onClearFilters: () => void
  now: number
  selectedDeviceId: string | null
  onSelect: (id: string) => void
}) {
  // Exactly one of the three renders: an empty fleet wins over "no matches" (D7).
  if (rows.length === 0)
    return (
      <Box sx={{ p: 3 }}>
        <NoOpenIssuesState />
      </Box>
    )
  if (visibleRows.length === 0)
    return (
      <Box sx={{ p: 3 }}>
        <NoMatchesState filters={filters} onClear={onClearFilters} />
      </Box>
    )
  return <DeviceTable rows={visibleRows} now={now} selectedDeviceId={selectedDeviceId} onSelect={onSelect} />
}

/** The selected device is looked up in the full data, not the filtered rows, so filters never close the panel. */
function getPanelState(
  data: HealthDevice[] | undefined,
  selectedDeviceId: string | null,
  rows: DeviceRow[],
  visibleRows: DeviceRow[],
): PanelState | null {
  if (!data || selectedDeviceId === null) return null
  const device = data.find((candidate) => candidate.id === selectedDeviceId)
  if (!device) return { kind: 'unavailable' }
  const isListed = (list: DeviceRow[]) => list.some((row) => row.device.id === selectedDeviceId)
  const hasOpenIssues = isListed(rows)
  return {
    kind: 'device',
    device,
    hiddenByFilters: hasOpenIssues && !isListed(visibleRows),
    noOpenIssues: !hasOpenIssues,
  }
}

export function App() {
  const devicesQuery = useDevices()
  const clock = useNow()
  // The clock only ticks every 30 s, and not while the computer sleeps. A response that just arrived is newer than that,
  // and against a stale clock its recent "last seen" times would look like they are in the future.
  const now = Math.max(clock, devicesQuery.dataUpdatedAt, devicesQuery.errorUpdatedAt)
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null)
  // Bumped only by a user opening a device, so background refetches never move focus.
  const [focusRequest, setFocusRequest] = useState(0)
  const panelHeadingRef = useRef<HTMLHeadingElement>(null)
  // A successful Retry removes the Retry button, so its focus goes to the search field, like "Clear filters" does.
  const retryButtonRef = useRestoreFocus(devicesQuery.isFetching, searchInputRef)
  const acknowledgeMutation = useAcknowledgeIssue()

  // Where the chosen row's button was on screen. Opening the panel narrows the table and its rows wrap,
  // so the page is scrolled to put the row back where the user saw it.
  const selectedRowPosition = useRef<{ button: HTMLElement; top: number } | null>(null)

  // A layout effect, so the row is back in place before the browser paints.
  useLayoutEffect(() => {
    if (focusRequest === 0) return
    const position = selectedRowPosition.current
    selectedRowPosition.current = null
    const shift = position?.button.isConnected ? position.button.getBoundingClientRect().top - position.top : 0
    if (shift !== 0) window.scrollBy(0, shift)
    panelHeadingRef.current?.focus()
  }, [focusRequest])

  function selectDevice(id: string) {
    const button = document.getElementById(`device-${id}-button`)
    selectedRowPosition.current = button && { button, top: button.getBoundingClientRect().top }
    setSelectedDeviceId(id)
    setFocusRequest((count) => count + 1)
  }

  function closePanel() {
    // The row's name button if it is still listed, otherwise the search field.
    const returnTo =
      (selectedDeviceId && document.getElementById(`device-${selectedDeviceId}-button`)) || searchInputRef.current
    setSelectedDeviceId(null)
    returnTo?.focus()
  }

  function acknowledgeIssue(issueId: string) {
    if (acknowledgeMutation.isPending || selectedDeviceId === null) return
    acknowledgeMutation.mutate(
      { deviceId: selectedDeviceId, issueId },
      // The focused button disappears once the issue is no longer open, so keep keyboard users in the panel.
      { onSuccess: () => panelHeadingRef.current?.focus() },
    )
  }
  const acknowledge = {
    pendingIssueId: acknowledgeMutation.isPending ? acknowledgeMutation.variables.issueId : null,
    failedIssueId: acknowledgeMutation.isError ? acknowledgeMutation.variables.issueId : null,
    onAcknowledge: acknowledgeIssue,
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS)
    // The focused "Clear filters" button unmounts with the no-matches state, so keep keyboard users in place.
    searchInputRef.current?.focus()
  }
  // TanStack Query v5 resets a query with no data to 'pending' when it refetches,
  // so "Retry after a failed first load" shows up as pending with an earlier error.
  const showLoadError =
    devicesQuery.isLoadingError || (devicesQuery.isPending && devicesQuery.errorUpdateCount > 0)
  const showLoading = devicesQuery.isPending && !showLoadError
  // A failed refresh keeps the last data (status 'error', data kept), so render from data, not isSuccess.
  const data = devicesQuery.data
  // Filter the ranked list, so matching rows keep their ranked order.
  const rows = data ? buildDeviceRows(data) : []
  const visibleRows = rows.filter((row) => matchesFilters(row, filters))
  const panelState = getPanelState(data, selectedDeviceId, rows, visibleRows)

  return (
    <Container maxWidth="xl" sx={{ px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 } }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
      >
        <Box>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700, fontSize: { xs: '1.625rem', md: '1.875rem' } }}>
            Device Health
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 0.5 }}>
            Machines with at least one open issue, most urgent first.
          </Typography>
        </Box>
        {showLoading && <LoadingRefreshButton />}
        {data && (
          <RefreshStatus
            isFetching={devicesQuery.isFetching}
            dataUpdatedAt={devicesQuery.dataUpdatedAt}
            now={now}
            onRefresh={() => void devicesQuery.refetch()}
          />
        )}
      </Stack>
      <Box sx={{ mt: 3 }}>
        {showLoading && <LoadingState />}
        {showLoadError && (
          <LoadErrorState
            onRetry={() => void devicesQuery.refetch()}
            isRetrying={devicesQuery.isFetching}
            retryButtonRef={retryButtonRef}
          />
        )}
        {data && (
          <Stack spacing={3}>
            {devicesQuery.isRefetchError && (
              <Alert severity="warning">Couldn't refresh. Showing the last loaded data.</Alert>
            )}
            <Paper variant="outlined" sx={{ p: { xs: 2, md: 2.5 } }}>
              <Stack direction={{ xs: 'column', lg: 'row' }} spacing={{ xs: 2, lg: 3 }} sx={{ alignItems: { lg: 'flex-end' } }}>
                <FilterBar filters={filters} onChange={setFilters} searchInputRef={searchInputRef} />
                {/* Matches compareRows in domain/triage.ts. Plain text, not a sort control. */}
                <Typography variant="body2" color="textSecondary" sx={{ flex: { lg: '0 1 440px' } }}>
                  <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
                    Order:
                  </Box>{' '}
                  highest open severity (Critical → Unknown → Warning → Info), then most open issues at that severity,
                  then the oldest issue at that severity, then device ID.
                </Typography>
              </Stack>
            </Paper>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
              <Paper variant="outlined" sx={{ flex: 1, minWidth: 0, alignSelf: 'flex-start', width: '100%', overflow: 'hidden' }}>
                <DeviceResults
                  rows={rows}
                  visibleRows={visibleRows}
                  filters={filters}
                  onClearFilters={clearFilters}
                  now={now}
                  selectedDeviceId={selectedDeviceId}
                  onSelect={selectDevice}
                />
              </Paper>
              {panelState && (
                <DetailPanel
                  state={panelState}
                  now={now}
                  onClose={closePanel}
                  headingRef={panelHeadingRef}
                  acknowledge={acknowledge}
                />
              )}
            </Stack>
          </Stack>
        )}
      </Box>
    </Container>
  )
}
