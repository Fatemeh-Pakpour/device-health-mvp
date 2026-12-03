import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import type { SxProps, Theme } from '@mui/material/styles'
import { severityColors } from '../app/theme'
import type { NormalizedSeverity } from '../domain/healthTypes'
import { severityLabel } from '../domain/labels'

/** Decorative shapes so severities differ by more than colour; the text label stays the main cue. */
function glyphSx(severity: NormalizedSeverity, color: string): SxProps<Theme> {
  const circle = { width: 8, height: 8, borderRadius: '50%' }
  switch (severity) {
    case 'critical':
      return { ...circle, bgcolor: color }
    case 'unknown':
      return { ...circle, border: `1.5px dashed ${color}` }
    case 'warning':
      return {
        width: 0,
        height: 0,
        borderLeft: '4.5px solid transparent',
        borderRight: '4.5px solid transparent',
        borderBottom: `8px solid ${color}`,
      }
    case 'info':
      return { ...circle, border: `1.5px solid ${color}` }
  }
}

export function SeverityChip({ severity }: { severity: NormalizedSeverity }) {
  const colors = severityColors[severity]
  return (
    <Chip
      label={
        <>
          <Box component="span" aria-hidden="true" sx={{ display: 'inline-block', mr: 0.75, ...glyphSx(severity, colors.fg) }} />
          {severityLabel(severity)}
        </>
      }
      size="small"
      sx={{
        bgcolor: colors.bg,
        color: colors.fg,
        fontWeight: 600,
        borderRadius: '6px',
        '& .MuiChip-label': { display: 'inline-flex', alignItems: 'center' },
      }}
    />
  )
}
