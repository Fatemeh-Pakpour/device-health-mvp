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

export function DeviceTable({ rows, now }: DeviceTableProps) {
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
          {rows.map(({ device, representative, openCount }) => (
            <TableRow key={device.id}>
              <TableCell>{displayAssetName(device)}</TableCell>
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
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
