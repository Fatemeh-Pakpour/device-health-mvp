import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import type { HealthDevice } from '../domain/healthTypes'
import { displayAssetName } from '../domain/labels'

interface DeviceTableProps {
  devices: HealthDevice[]
}

// Temporary basic form; Task 3 switches the props to DeviceRow[].
export function DeviceTable({ devices }: DeviceTableProps) {
  return (
    <TableContainer>
      <Table aria-label="Devices with open issues">
        <TableHead>
          <TableRow>
            <TableCell>Asset</TableCell>
            <TableCell>Serial number</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {devices.map((device) => (
            <TableRow key={device.id}>
              <TableCell>{displayAssetName(device)}</TableCell>
              <TableCell>{device.serialNumber}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
