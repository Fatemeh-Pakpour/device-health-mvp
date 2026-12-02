import { createTheme } from '@mui/material/styles'
import type { NormalizedSeverity } from '../domain/healthTypes'

export const theme = createTheme()

/**
 * One shared severity palette (D11). Unknown gets its own purple so it never
 * reads as one of the three API severities. Each pair passes WCAG AA for text.
 */
export const severityColors: Record<NormalizedSeverity, { bg: string; fg: string }> = {
  critical: { bg: '#b71c1c', fg: '#ffffff' },
  unknown: { bg: '#5e35b1', fg: '#ffffff' },
  warning: { bg: '#ffe082', fg: '#3e2723' },
  info: { bg: '#e3f2fd', fg: '#0d47a1' },
}
