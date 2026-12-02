import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState } from 'react'
import { DetailPanel, type PanelState } from '../components/DetailPanel'
import { DeviceTable } from '../components/DeviceTable'
import { NoMatchesState, NoOpenIssuesState } from '../components/EmptyStates'
import { LoadErrorState, LoadingState } from '../components/FetchStates'
import { FilterBar } from '../components/FilterBar'
import { RefreshStatus } from '../components/RefreshStatus'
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
  if (rows.length === 0) return <NoOpenIssuesState />
  if (visibleRows.length === 0) return <NoMatchesState filters={filters} onClear={onClearFilters} />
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
  const now = useNow()
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null)
  // Bumped only by a user opening a device, so background refetches never move focus.
  const [focusRequest, setFocusRequest] = useState(0)
  const panelHeadingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (focusRequest > 0) panelHeadingRef.current?.focus()
  }, [focusRequest])

  function selectDevice(id: string) {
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

  function clearFilters() {
    setFilters(EMPTY_FILTERS)
    // The focused "Clear filters" button unmounts with the no-matches state, so keep keyboard users in place.
    searchInputRef.current?.focus()
  }
  // TanStack Query v5 resets a query with no data to 'pending' when it refetches,
  // so "Retry after a failed first load" shows up as pending with an earlier error.
  const showLoadError =
    devicesQuery.isLoadingError || (devicesQuery.isPending && devicesQuery.errorUpdateCount > 0)
  // A failed refresh keeps the last data (status 'error', data kept), so render from data, not isSuccess.
  const data = devicesQuery.data
  // Filter the ranked list, so matching rows keep their ranked order.
  const rows = data ? buildDeviceRows(data) : []
  const visibleRows = rows.filter((row) => matchesFilters(row, filters))
  const panelState = getPanelState(data, selectedDeviceId, rows, visibleRows)

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h4" component="h1">
        Device Health
      </Typography>
      <Box sx={{ mt: 3 }}>
        {devicesQuery.isPending && !showLoadError && <LoadingState />}
        {showLoadError && (
          <LoadErrorState
            onRetry={() => void devicesQuery.refetch()}
            isRetrying={devicesQuery.isFetching}
          />
        )}
        {data && (
          <Stack spacing={2}>
            <RefreshStatus
              isFetching={devicesQuery.isFetching}
              dataUpdatedAt={devicesQuery.dataUpdatedAt}
              now={now}
              onRefresh={() => void devicesQuery.refetch()}
            />
            {devicesQuery.isRefetchError && (
              <Alert severity="warning">Couldn't refresh. Showing the last loaded data.</Alert>
            )}
            <FilterBar filters={filters} onChange={setFilters} searchInputRef={searchInputRef} />
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <DeviceResults
                  rows={rows}
                  visibleRows={visibleRows}
                  filters={filters}
                  onClearFilters={clearFilters}
                  now={now}
                  selectedDeviceId={selectedDeviceId}
                  onSelect={selectDevice}
                />
              </Box>
              {panelState && (
                <DetailPanel state={panelState} now={now} onClose={closePanel} headingRef={panelHeadingRef} />
              )}
            </Stack>
          </Stack>
        )}
      </Box>
    </Container>
  )
}
