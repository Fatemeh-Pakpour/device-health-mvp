import { createTheme } from '@mui/material/styles'
import type { NormalizedSeverity } from '../domain/healthTypes'

/** Neutral surface tokens from the design reference (docs/UI_POLISH.md). Contrast on white is noted per text colour. */
export const surface = {
  page: '#f5f7fa',
  border: '#e4e7ec',
  subtle: '#f9fafb',
  muted: '#f2f4f7',
  selected: '#eef4ff',
  accent: '#1d4ed8', // 6.7:1
  control: '#667085', // 5.0:1, non-text borders
  note: '#b54708', // 5.4:1
} as const

export const theme = createTheme({
  palette: {
    primary: { main: surface.accent },
    background: { default: surface.page },
    text: { primary: '#101828', secondary: '#475467' }, // 17.7:1 and 7.7:1 on white
    divider: surface.border,
  },
  shape: { borderRadius: 8 },
})

/**
 * One shared severity palette (D11): tinted chip with coloured text. Unknown gets its own purple so it never
 * reads as one of the three API severities. Each pair passes WCAG AA for text (5.6:1 or higher).
 */
export const severityColors: Record<NormalizedSeverity, { bg: string; fg: string }> = {
  critical: { bg: '#fef3f2', fg: '#b42318' },
  unknown: { bg: '#f3effe', fg: '#5b21b6' },
  warning: { bg: '#fffaeb', fg: '#93370d' },
  info: { bg: '#eff8ff', fg: '#175cd3' },
}
