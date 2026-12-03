import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { surface } from '../app/theme'
import { displayAssetName, displaySerial } from '../domain/labels'
import { formatLastSeen } from '../domain/time'
import type { DeviceRow } from '../domain/triage'
import { DeviceTableShell } from './DeviceTableShell'
import { SeverityChip } from './SeverityChip'

interface DeviceTableProps {
  rows: DeviceRow[]
  now: number
  selectedDeviceId: string | null
  onSelect: (id: string) => void
}

const MONOSPACE = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

function LastSeenCell({ iso, now }: { iso: string | null; now: number }) {
  const lastSeen = formatLastSeen(iso, now)
  return (
    <TableCell>
      <span>{lastSeen.text}</span>
      {lastSeen.note && (
        // MUI's warning.dark is 3.8:1 on white; this orange is 5.4:1.
        <Typography variant="caption" sx={{ display: 'block', color: surface.note }}>
          {lastSeen.note}
        </Typography>
      )}
    </TableCell>
  )
}

export function DeviceTable({ rows, now, selectedDeviceId, onSelect }: DeviceTableProps) {
  return (
    <TableContainer>
      <DeviceTableShell label="Devices with open issues">
        <TableBody>
          {rows.map(({ device, representative, openCount }) => {
            const selected = device.id === selectedDeviceId
            return (
              <TableRow
                key={device.id}
                hover
                selected={selected}
                onClick={() => onSelect(device.id)}
                sx={{
                  cursor: 'pointer',
                  '&.MuiTableRow-hover:hover': { bgcolor: surface.subtle },
                  // An inset accent on the first cell, so selection never shifts the columns.
                  '&.Mui-selected, &.Mui-selected:hover': {
                    bgcolor: surface.selected,
                    '& > td:first-of-type': { boxShadow: `inset 4px 0 0 ${surface.accent}` },
                  },
                  '&:last-child td': { borderBottom: 0 },
                }}
              >
                <TableCell sx={{ minWidth: 160 }}>
                  {/* The keyboard path into the panel; the row click is a mouse convenience (D11). */}
                  <Link
                    component="button"
                    type="button"
                    id={`device-${device.id}-button`}
                    aria-controls="device-detail-panel"
                    aria-expanded={selected}
                    underline="hover"
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelect(device.id)
                    }}
                    sx={{
                      textAlign: 'left',
                      fontSize: 'inherit',
                      fontWeight: 600,
                      fontStyle: device.asset.name == null ? 'italic' : undefined,
                      color: 'text.primary',
                      borderRadius: '2px',
                      '&:focus-visible, &.Mui-focusVisible': {
                        outline: `2px solid ${surface.accent}`,
                        outlineOffset: '2px',
                      },
                    }}
                  >
                    {displayAssetName(device)}
                  </Link>
                </TableCell>
                <TableCell sx={{ fontFamily: MONOSPACE, color: 'text.secondary', whiteSpace: 'nowrap' }}>
                  {displaySerial(device)}
                </TableCell>
                <TableCell>{device.model}</TableCell>
                <TableCell sx={{ minWidth: 220 }}>
                  {representative && (
                    <Stack spacing={0.75} sx={{ alignItems: 'flex-start' }}>
                      <SeverityChip severity={representative.severity} />
                      <span>{representative.message}</span>
                    </Stack>
                  )}
                </TableCell>
                <TableCell align="right">{openCount}</TableCell>
                <LastSeenCell iso={device.lastSeenAt} now={now} />
              </TableRow>
            )
          })}
        </TableBody>
      </DeviceTableShell>
    </TableContainer>
  )
}
