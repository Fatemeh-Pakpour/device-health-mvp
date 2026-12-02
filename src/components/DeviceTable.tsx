import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { displayAssetName } from '../domain/labels'
import { formatLastSeen } from '../domain/time'
import type { DeviceRow } from '../domain/triage'
import { SeverityChip } from './SeverityChip'

interface DeviceTableProps {
  rows: DeviceRow[]
  now: number
  selectedDeviceId: string | null
  onSelect: (id: string) => void
}

function LastSeenCell({ iso, now }: { iso: string | null; now: number }) {
  const lastSeen = formatLastSeen(iso, now)
  return (
    <TableCell>
      <span>{lastSeen.text}</span>
      {lastSeen.note && (
        <Typography variant="caption" color="warning.dark" sx={{ display: 'block' }}>
          {lastSeen.note}
        </Typography>
      )}
    </TableCell>
  )
}

export function DeviceTable({ rows, now, selectedDeviceId, onSelect }: DeviceTableProps) {
  return (
    <TableContainer>
      <Table aria-label="Devices with open issues">
        <TableHead>
          <TableRow>
            <TableCell>Asset</TableCell>
            <TableCell>Serial number</TableCell>
            <TableCell>Model</TableCell>
            <TableCell>Most severe open issue</TableCell>
            <TableCell align="right">Open issues</TableCell>
            <TableCell>Last seen</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map(({ device, representative, openCount }) => {
            const selected = device.id === selectedDeviceId
            return (
              <TableRow
                key={device.id}
                hover
                selected={selected}
                onClick={() => onSelect(device.id)}
                sx={{ cursor: 'pointer' }}
              >
                <TableCell>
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
                    sx={{ textAlign: 'left', fontWeight: selected ? 600 : undefined }}
                  >
                    {displayAssetName(device)}
                  </Link>
                </TableCell>
                <TableCell>{device.serialNumber}</TableCell>
                <TableCell>{device.model}</TableCell>
                <TableCell>
                  {representative && (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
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
      </Table>
    </TableContainer>
  )
}
