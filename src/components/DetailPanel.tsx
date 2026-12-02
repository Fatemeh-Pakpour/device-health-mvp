import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { RefObject } from 'react'
import type { HealthDevice, HealthIssue } from '../domain/healthTypes'
import { displayAssetName, issueTypeLabel, statusLabel } from '../domain/labels'
import { formatDetectedAt, formatLastSeen } from '../domain/time'
import { isOpen, sortIssuesForDetail } from '../domain/triage'
import { SeverityChip } from './SeverityChip'

/** `noOpenIssues`: still in the data but no longer listed, because none of its issues are open. */
export type PanelState =
  | { kind: 'device'; device: HealthDevice; hiddenByFilters: boolean; noOpenIssues: boolean }
  | { kind: 'unavailable' }

interface DetailPanelProps {
  state: PanelState
  now: number
  onClose: () => void
  headingRef: RefObject<HTMLHeadingElement | null>
}

const HEADING_ID = 'device-detail-heading'

function IssueItem({ issue }: { issue: HealthIssue }) {
  const open = isOpen(issue)
  // Closed issues use the theme's secondary text colour (about 5.7:1 on the panel), not opacity, so the
  // severity chip keeps its full contrast. The written status label means colour is never the only cue.
  const textColor = open ? 'text.primary' : 'text.secondary'
  return (
    <Stack component="li" spacing={0.5}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <SeverityChip severity={issue.severity} />
        <Typography variant="subtitle2" component="span" color={textColor}>
          {issueTypeLabel(issue.type)}
        </Typography>
        {!open && (
          <Typography variant="body2" component="span" color="text.secondary" sx={{ fontWeight: 600 }}>
            {statusLabel(issue.status)}
          </Typography>
        )}
      </Stack>
      <Typography variant="body2" color={textColor}>
        {issue.message}
      </Typography>
      <Typography variant="body2" color={textColor}>
        Suggested action: {issue.suggestedAction}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {formatDetectedAt(issue.detectedAt)}
      </Typography>
    </Stack>
  )
}

function DeviceDetails({
  device,
  hiddenByFilters,
  noOpenIssues,
  now,
}: {
  device: HealthDevice
  hiddenByFilters: boolean
  noOpenIssues: boolean
  now: number
}) {
  return (
    <>
      <Stack spacing={0.25}>
        <Typography variant="body2">
          {device.asset.brand} {device.asset.machineType}
        </Typography>
        <Typography variant="body2">
          Serial {device.serialNumber} · {device.model} · Firmware {device.firmwareVersion}
        </Typography>
        <Typography variant="body2">
          {device.site.name}, {device.site.country}
        </Typography>
        <Typography variant="body2">Last seen: {formatLastSeen(device.lastSeenAt, now).text}</Typography>
      </Stack>
      {hiddenByFilters && <Alert severity="info">This machine is hidden by your current filters.</Alert>}
      {noOpenIssues && <Alert severity="info">This machine has no open issues, so it isn't in the list.</Alert>}
      <Stack component="ul" spacing={2} sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {sortIssuesForDetail(device.issues).map((issue) => (
          <IssueItem key={issue.id} issue={issue} />
        ))}
      </Stack>
    </>
  )
}

export function DetailPanel({ state, now, onClose, headingRef }: DetailPanelProps) {
  const heading = state.kind === 'device' ? displayAssetName(state.device) : 'This machine is no longer available'
  return (
    <Paper
      component="aside"
      id="device-detail-panel"
      aria-labelledby={HEADING_ID}
      variant="outlined"
      sx={{ p: 2, width: { xs: '100%', md: 380 }, flexShrink: 0, alignSelf: 'flex-start' }}
    >
      <Stack spacing={2}>
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Typography id={HEADING_ID} ref={headingRef} tabIndex={-1} variant="h6" component="h2">
            {heading}
          </Typography>
          <Button size="small" onClick={onClose} sx={{ flexShrink: 0 }}>
            Close details
          </Button>
        </Stack>
        {state.kind === 'device' ? (
          <DeviceDetails
            device={state.device}
            hiddenByFilters={state.hiddenByFilters}
            noOpenIssues={state.noOpenIssues}
            now={now}
          />
        ) : (
          <Typography variant="body2">It wasn't in the latest data from the server.</Typography>
        )}
      </Stack>
    </Paper>
  )
}
