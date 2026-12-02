import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import type { Ref } from 'react'
import { isSeverityFilter, SEVERITY_FILTER_OPTIONS, type Filters, type SeverityFilter } from '../domain/filters'
import { severityLabel } from '../domain/labels'

interface FilterBarProps {
  filters: Filters
  onChange: (next: Filters) => void
  /** Lets App move focus back here after "Clear filters" removes the focused button. */
  searchInputRef?: Ref<HTMLInputElement>
}

function optionLabel(option: SeverityFilter): string {
  return option === 'all' ? 'All' : severityLabel(option)
}

export function FilterBar({ filters, onChange, searchInputRef }: FilterBarProps) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
      <TextField
        id="device-search"
        label="Search asset or serial"
        type="search"
        inputRef={searchInputRef}
        size="small"
        value={filters.query}
        onChange={(event) => onChange({ ...filters, query: event.target.value })}
        sx={{ minWidth: { sm: 280 } }}
      />
      <TextField
        id="device-severity"
        select
        label="Highest open severity"
        size="small"
        value={filters.severity}
        onChange={(event) => {
          const { value } = event.target
          if (isSeverityFilter(value)) onChange({ ...filters, severity: value })
        }}
        slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
        sx={{ minWidth: { sm: 200 } }}
      >
        {SEVERITY_FILTER_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {optionLabel(option)}
          </option>
        ))}
      </TextField>
    </Stack>
  )
}
