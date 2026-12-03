import Table from '@mui/material/Table'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import type { ReactNode } from 'react'
import { surface } from '../app/theme'

/** The table frame and header, shared by the device table and the loading skeleton so labels and styles match. */
export function DeviceTableShell({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <Table
      aria-label={label}
      sx={{
        // MUI lightens the divider colour for cells until it is almost white, so set it directly.
        '& th, & td': { borderColor: 'divider' },
        '& th': {
          bgcolor: surface.subtle,
          color: 'text.secondary',
          fontWeight: 600,
          whiteSpace: 'nowrap',
        },
        '& td': { verticalAlign: 'top', py: 2, fontSize: '0.9375rem' },
      }}
    >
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
      {children}
    </Table>
  )
}
