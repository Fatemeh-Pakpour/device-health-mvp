import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { formatRelativeTime } from '../domain/time'
import { useRestoreFocus } from './useRestoreFocus'

interface RefreshStatusProps {
  isFetching: boolean
  dataUpdatedAt: number
  now: number
  onRefresh: () => void
}

function updatedText(dataUpdatedAt: number, now: number): string {
  return now - dataUpdatedAt < 60_000 ? 'Updated just now' : `Updated ${formatRelativeTime(dataUpdatedAt, now)}`
}

function RefreshGlyph() {
  return (
    <Box
      component="svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      sx={{ width: 16, height: 16, fill: 'none', stroke: 'currentColor', strokeWidth: 2.25, strokeLinecap: 'round' }}
    >
      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      <path d="M20 4v4.5h-4.5" />
    </Box>
  )
}

export function RefreshButton({ onClick, disabled }: { onClick?: () => void; disabled: boolean }) {
  const buttonRef = useRestoreFocus(disabled)
  return (
    <Button
      ref={buttonRef}
      variant="outlined"
      onClick={onClick}
      disabled={disabled}
      startIcon={<RefreshGlyph />}
      sx={{ bgcolor: 'background.paper', borderColor: 'divider', fontWeight: 600, textTransform: 'none' }}
    >
      Refresh
    </Button>
  )
}

export function RefreshStatus({ isFetching, dataUpdatedAt, now, onRefresh }: RefreshStatusProps) {
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
      <Typography variant="body2" color="textSecondary">
        {isFetching ? 'Updating…' : updatedText(dataUpdatedAt, now)}
      </Typography>
      <RefreshButton onClick={onRefresh} disabled={isFetching} />
    </Stack>
  )
}
