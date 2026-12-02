import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import { DeviceTable } from '../components/DeviceTable'
import { LoadErrorState, LoadingState } from '../components/FetchStates'
import { useDevices } from '../devices/useDevices'
import { buildDeviceRows } from '../domain/triage'

export function App() {
  const devicesQuery = useDevices()
  // TanStack Query v5 resets a query with no data to 'pending' when it refetches,
  // so "Retry after a failed first load" shows up as pending with an earlier error.
  const showLoadError =
    devicesQuery.isLoadingError || (devicesQuery.isPending && devicesQuery.errorUpdateCount > 0)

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
        {devicesQuery.isSuccess && <DeviceTable rows={buildDeviceRows(devicesQuery.data)} />}
      </Box>
    </Container>
  )
}
