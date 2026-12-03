import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { describeActiveFilters, type Filters } from '../domain/filters'

export function NoOpenIssuesState() {
  return <Typography color="textSecondary">No machines currently have open issues</Typography>
}

interface NoMatchesStateProps {
  filters: Filters
  onClear: () => void
}

export function NoMatchesState({ filters, onClear }: NoMatchesStateProps) {
  return (
    <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
      <Typography variant="h6" component="h2">
        No machines match your filters
      </Typography>
      <Typography color="textSecondary">{describeActiveFilters(filters)}</Typography>
      <Button variant="outlined" onClick={onClear}>
        Clear filters
      </Button>
    </Stack>
  )
}
