import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Button from '@mui/material/Button'
import LinearProgress from '@mui/material/LinearProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

export function LoadingState() {
  return (
    <Stack spacing={1}>
      <LinearProgress aria-label="Loading devices" />
      <Typography color="text.secondary">Loading devices…</Typography>
    </Stack>
  )
}

interface LoadErrorStateProps {
  onRetry: () => void
  isRetrying: boolean
}

export function LoadErrorState({ onRetry, isRetrying }: LoadErrorStateProps) {
  return (
    <Alert
      severity="error"
      action={
        <Button color="inherit" size="small" onClick={onRetry} disabled={isRetrying}>
          {isRetrying ? 'Retrying…' : 'Retry'}
        </Button>
      }
    >
      <AlertTitle>Couldn't load devices</AlertTitle>
      The Device Health service is temporarily unavailable. Try again in a moment.
    </Alert>
  )
}
