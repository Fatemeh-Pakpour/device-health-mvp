import Chip from '@mui/material/Chip'
import { severityColors } from '../app/theme'
import type { NormalizedSeverity } from '../domain/healthTypes'
import { severityLabel } from '../domain/labels'

export function SeverityChip({ severity }: { severity: NormalizedSeverity }) {
  const colors = severityColors[severity]
  return (
    <Chip
      label={severityLabel(severity)}
      size="small"
      sx={{ bgcolor: colors.bg, color: colors.fg, fontWeight: 600 }}
    />
  )
}
