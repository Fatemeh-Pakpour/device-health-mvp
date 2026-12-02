import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { formatRelativeTime } from '../domain/time'

interface RefreshStatusProps {
  isFetching: boolean
  dataUpdatedAt: number
  now: number
  onRefresh: () => void
}

function updatedText(dataUpdatedAt: number, now: number): string {
  return now - dataUpdatedAt < 60_000 ? 'Updated just now' : `Updated ${formatRelativeTime(dataUpdatedAt, now)}`
}

export function RefreshStatus({ isFetching, dataUpdatedAt, now, onRefresh }: RefreshStatusProps) {
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
      <Typography color="text.secondary">
        {isFetching ? 'Updating…' : updatedText(dataUpdatedAt, now)}
      </Typography>
      <Button variant="outlined" size="small" onClick={onRefresh} disabled={isFetching}>
        Refresh
      </Button>
    </Stack>
  )
}
