import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useRef, useState } from 'react'
import { DeviceTable } from '../components/DeviceTable'
import { NoMatchesState, NoOpenIssuesState } from '../components/EmptyStates'
import { LoadErrorState, LoadingState } from '../components/FetchStates'
import { FilterBar } from '../components/FilterBar'
import { useDevices } from '../devices/useDevices'
import { EMPTY_FILTERS, matchesFilters, type Filters } from '../domain/filters'
import { buildDeviceRows, type DeviceRow } from '../domain/triage'

function DeviceResults({
  rows,
  visibleRows,
  filters,
  onClearFilters,
}: {
  rows: DeviceRow[]
  visibleRows: DeviceRow[]
  filters: Filters
  onClearFilters: () => void
}) {
  // Exactly one of the three renders: an empty fleet wins over "no matches" (D7).
  if (rows.length === 0) return <NoOpenIssuesState />
  if (visibleRows.length === 0) return <NoMatchesState filters={filters} onClear={onClearFilters} />
  return <DeviceTable rows={visibleRows} />
}

export function App() {
  const devicesQuery = useDevices()
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const searchInputRef = useRef<HTMLInputElement>(null)

  function clearFilters() {
    setFilters(EMPTY_FILTERS)
    // The focused "Clear filters" button unmounts with the no-matches state, so keep keyboard users in place.
    searchInputRef.current?.focus()
  }
  // TanStack Query v5 resets a query with no data to 'pending' when it refetches,
  // so "Retry after a failed first load" shows up as pending with an earlier error.
  const showLoadError =
    devicesQuery.isLoadingError || (devicesQuery.isPending && devicesQuery.errorUpdateCount > 0)
  // Filter the ranked list, so matching rows keep their ranked order.
  const rows = devicesQuery.isSuccess ? buildDeviceRows(devicesQuery.data) : []
  const visibleRows = rows.filter((row) => matchesFilters(row, filters))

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
        {devicesQuery.isSuccess && (
          <Stack spacing={2}>
            <FilterBar filters={filters} onChange={setFilters} searchInputRef={searchInputRef} />
            <DeviceResults
              rows={rows}
              visibleRows={visibleRows}
              filters={filters}
              onClearFilters={clearFilters}
            />
          </Stack>
        )}
      </Box>
    </Container>
  )
}
