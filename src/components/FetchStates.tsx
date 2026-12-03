import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import LinearProgress from '@mui/material/LinearProgress'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import type { RefObject } from 'react'
import { surface } from '../app/theme'
import { EMPTY_FILTERS } from '../domain/filters'
import { DeviceTableShell } from './DeviceTableShell'
import { FilterBar } from './FilterBar'
import { RefreshButton } from './RefreshStatus'

/** Fixed widths (px) per row: varied like real data, but stable between renders. */
const SKELETON_ROWS = [
  { name: 170, model: 112, message: 256, lastSeen: 48 },
  { name: 140, model: 92, message: 210, lastSeen: 62 },
  { name: 188, model: 112, message: 170, lastSeen: 52 },
  { name: 126, model: 82, message: 236, lastSeen: 42 },
  { name: 160, model: 112, message: 190, lastSeen: 62 },
  { name: 178, model: 92, message: 216, lastSeen: 48 },
  { name: 136, model: 82, message: 158, lastSeen: 56 },
]

const skeletonSx = {
  bgcolor: '#eaecf0',
  '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
} as const

function Bar({ width, height = 12 }: { width: number; height?: number }) {
  return <Skeleton variant="rounded" width={width} height={height} sx={skeletonSx} />
}

/** Decorative only: hidden from assistive tech, so it is never found as a table before data arrives. */
function SkeletonTable() {
  return (
    // Clipped, not scrollable: a scroll area is keyboard-focusable, which must not happen inside aria-hidden.
    <TableContainer aria-hidden="true" sx={{ overflowX: 'hidden' }}>
      <DeviceTableShell>
        <TableBody>
          {SKELETON_ROWS.map((row, index) => (
            <TableRow key={index} sx={{ '&:last-child td': { borderBottom: 0 } }}>
              <TableCell sx={{ minWidth: 160 }}>
                <Bar width={row.name} />
              </TableCell>
              <TableCell>
                <Bar width={74} />
              </TableCell>
              <TableCell>
                <Bar width={row.model} />
              </TableCell>
              <TableCell sx={{ minWidth: 220 }}>
                <Stack spacing={1.25}>
                  <Bar width={56} height={18} />
                  <Bar width={row.message} />
                </Stack>
              </TableCell>
              <TableCell align="right">
                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Bar width={12} />
                </Box>
              </TableCell>
              <TableCell>
                <Bar width={row.lastSeen} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DeviceTableShell>
    </TableContainer>
  )
}

/** Greyed-out Refresh for the header while loading. Decorative: the real one appears with the data. */
export function LoadingRefreshButton() {
  return (
    <Box aria-hidden="true">
      <RefreshButton disabled />
    </Box>
  )
}

const noop = () => {}

export function LoadingState() {
  return (
    <Stack spacing={3}>
      {/* Greyed-out filters, as in the loading design. Decorative and disabled: the real ones appear with the data. */}
      <Paper variant="outlined" aria-hidden="true" sx={{ p: { xs: 2, md: 2.5 } }}>
        {/* Same row as the loaded filter card, with the ordering caption's space left empty, so nothing jumps. */}
        <Stack direction={{ xs: 'column', lg: 'row' }} spacing={{ xs: 2, lg: 3 }}>
          <FilterBar filters={EMPTY_FILTERS} onChange={noop} disabled />
          <Box sx={{ display: { xs: 'none', lg: 'block' }, flex: '0 1 440px' }} />
        </Stack>
      </Paper>
      <LoadingCard />
    </Stack>
  )
}

function LoadingCard() {
  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      <Box sx={{ px: { xs: 2, md: 2.5 }, pt: 2.5, pb: 2 }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'flex-start' }}>
          {/* Decorative status dot: an 8 px dot in a 20 px ring. */}
          <Box
            aria-hidden="true"
            sx={{
              mt: 0.25,
              width: 20,
              height: 20,
              flexShrink: 0,
              borderRadius: '50%',
              bgcolor: surface.selected,
              display: 'grid',
              placeItems: 'center',
              '&::after': { content: '""', width: 8, height: 8, borderRadius: '50%', bgcolor: surface.accent },
            }}
          />
          <Box>
            <Typography sx={{ fontWeight: 600 }}>Loading devices…</Typography>
            <Typography variant="body2" color="textSecondary">
              Checking your fleet for open issues.
            </Typography>
          </Box>
        </Stack>
        <LinearProgress
          aria-label="Loading devices"
          sx={{
            mt: 2,
            height: 4,
            borderRadius: 2,
            bgcolor: surface.border,
            '& .MuiLinearProgress-bar': { borderRadius: 2, bgcolor: surface.accent },
          }}
        />
      </Box>
      <SkeletonTable />
    </Paper>
  )
}

interface LoadErrorStateProps {
  onRetry: () => void
  isRetrying: boolean
  retryButtonRef: RefObject<HTMLButtonElement | null>
}

export function LoadErrorState({ onRetry, isRetrying, retryButtonRef }: LoadErrorStateProps) {
  return (
    <Alert
      severity="error"
      action={
        <Button ref={retryButtonRef} color="inherit" size="small" onClick={onRetry} disabled={isRetrying}>
          {isRetrying ? 'Retrying…' : 'Retry'}
        </Button>
      }
    >
      <AlertTitle>Couldn't load devices</AlertTitle>
      The Device Health service is temporarily unavailable. Try again in a moment.
    </Alert>
  )
}
