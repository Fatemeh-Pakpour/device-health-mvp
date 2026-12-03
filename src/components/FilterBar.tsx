import Box from '@mui/material/Box'
import InputAdornment from '@mui/material/InputAdornment'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import type { ReactNode, Ref } from 'react'
import { surface } from '../app/theme'
import { isSeverityFilter, SEVERITY_FILTER_OPTIONS, type Filters, type SeverityFilter } from '../domain/filters'
import { severityLabel } from '../domain/labels'

interface FilterBarProps {
  filters: Filters
  onChange: (next: Filters) => void
  /** Lets App move focus back here after "Clear filters" removes the focused button. */
  searchInputRef?: Ref<HTMLInputElement>
  /** Only for the loading placeholder, which shows the controls greyed out. */
  disabled?: boolean
}

function optionLabel(option: SeverityFilter): string {
  return option === 'all' ? 'All' : severityLabel(option)
}

/** A label above the field (as in the design), still tied to the input so it stays the accessible name. */
function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <Box
      component="label"
      htmlFor={htmlFor}
      sx={{ display: 'block', mb: 0.75, fontSize: '0.875rem', fontWeight: 600, color: 'text.primary' }}
    >
      {children}
    </Box>
  )
}

function SearchGlyph() {
  return (
    <Box
      component="svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      sx={{ width: 18, height: 18, color: 'text.secondary', fill: 'none', stroke: 'currentColor', strokeWidth: 2 }}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
    </Box>
  )
}

export function FilterBar({ filters, onChange, searchInputRef, disabled = false }: FilterBarProps) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ flex: 1, minWidth: 0 }}>
      <Box sx={{ flex: { sm: 2 }, minWidth: { sm: 240 } }}>
        <FieldLabel htmlFor="device-search">Search asset or serial</FieldLabel>
        <TextField
          id="device-search"
          disabled={disabled}
          type="search"
          inputRef={searchInputRef}
          size="small"
          fullWidth
          value={filters.query}
          onChange={(event) => onChange({ ...filters, query: event.target.value })}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchGlyph />
                </InputAdornment>
              ),
            },
          }}
          sx={{ bgcolor: disabled ? surface.subtle : 'background.paper' }}
        />
      </Box>
      <Box sx={{ flex: { sm: 1 }, minWidth: { sm: 180 } }}>
        <FieldLabel htmlFor="device-severity">Highest open severity</FieldLabel>
        <TextField
          id="device-severity"
          disabled={disabled}
          select
          size="small"
          fullWidth
          value={filters.severity}
          onChange={(event) => {
            const { value } = event.target
            if (isSeverityFilter(value)) onChange({ ...filters, severity: value })
          }}
          slotProps={{ select: { native: true } }}
          sx={{ bgcolor: disabled ? surface.subtle : 'background.paper' }}
        >
          {SEVERITY_FILTER_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {optionLabel(option)}
            </option>
          ))}
        </TextField>
      </Box>
    </Stack>
  )
}
