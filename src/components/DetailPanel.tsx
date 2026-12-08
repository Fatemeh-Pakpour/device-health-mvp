import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { RefObject } from 'react'
import { surface } from '../app/theme'
import type { HealthDevice, HealthIssue } from '../domain/healthTypes'
import { displayAssetName, displaySerial, issueTypeLabel, statusLabel } from '../domain/labels'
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
  acknowledge: AcknowledgeProps
}

/** Ids come from App's acknowledge request. While one is pending, every Acknowledge button ignores clicks. */
export interface AcknowledgeProps {
  pendingIssueId: string | null
  failedIssueId: string | null
  onAcknowledge: (issueId: string) => void
}

const HEADING_ID = 'device-detail-heading'

function AcknowledgeButton({ issue, acknowledge }: { issue: HealthIssue; acknowledge: AcknowledgeProps }) {
  const busy = acknowledge.pendingIssueId !== null
  const label =
    acknowledge.pendingIssueId === issue.id
      ? 'Acknowledging…'
      : acknowledge.failedIssueId === issue.id
        ? 'Try again'
        : 'Acknowledge'
  // aria-disabled, not disabled: a disabled button drops keyboard focus.
  return (
    <Button
      variant="outlined"
      size="small"
      aria-disabled={busy || undefined}
      onClick={() => {
        if (!busy) acknowledge.onAcknowledge(issue.id)
      }}
      sx={{ alignSelf: 'flex-start', textTransform: 'none', fontWeight: 600 }}
    >
      {label}
    </Button>
  )
}

function IssueItem({ issue, acknowledge }: { issue: HealthIssue; acknowledge: AcknowledgeProps }) {
  const open = isOpen(issue)
  // Closed issues use the theme's secondary text colour (7.7:1 on white), not opacity, so the
  // severity chip keeps its full contrast. The written status label means colour is never the only cue.
  const textColor = open ? 'textPrimary' : 'textSecondary'
  return (
    <Stack
      component="li"
      spacing={1}
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        p: 2,
        bgcolor: open ? 'background.paper' : surface.subtle,
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
        <SeverityChip severity={issue.severity} />
        <Typography variant="subtitle2" component="span" color={textColor} sx={{ fontWeight: 600, flex: 1 }}>
          {issueTypeLabel(issue.type)}
        </Typography>
        {!open && (
          <Typography
            variant="body2"
            component="span"
            color="textSecondary"
            sx={{ fontWeight: 600, border: 1, borderColor: surface.control, borderRadius: 0.5, px: 0.75, lineHeight: 1.6 }}
          >
            {statusLabel(issue.status)}
          </Typography>
        )}
      </Stack>
      <Typography variant="body2" color={textColor}>
        {issue.message}
      </Typography>
      <Typography variant="body2" color={textColor} sx={{ bgcolor: surface.muted, borderRadius: 0.75, px: 1.5, py: 1 }}>
        Suggested action: {issue.suggestedAction}
      </Typography>
      <Typography variant="caption" color="textSecondary">
        {formatDetectedAt(issue.detectedAt)}
      </Typography>
      {open && acknowledge.failedIssueId === issue.id && (
        <Alert severity="error">Couldn't acknowledge this issue.</Alert>
      )}
      {open && <AcknowledgeButton issue={issue} acknowledge={acknowledge} />}
    </Stack>
  )
}

function lastSeenLine(iso: string | null, now: number): string {
  const { kind, text, note } = formatLastSeen(iso, now)
  // The fallback text already says "Last seen".
  if (kind === 'unavailable') return text
  return note ? `Last seen: ${text} · ${note}` : `Last seen: ${text}`
}

function DeviceDetails({
  device,
  hiddenByFilters,
  noOpenIssues,
  now,
  acknowledge,
}: {
  device: HealthDevice
  hiddenByFilters: boolean
  noOpenIssues: boolean
  now: number
  acknowledge: AcknowledgeProps
}) {
  return (
    <>
      <Stack spacing={0.5}>
        <Typography variant="body2">
          {device.asset.brand} {device.asset.machineType}
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Serial {displaySerial(device)} · {device.model} · Firmware {device.firmwareVersion}
        </Typography>
        <Typography variant="body2" color="textSecondary">
          {device.site.name}, {device.site.country}
        </Typography>
        <Typography variant="body2" color="textSecondary">
          {lastSeenLine(device.lastSeenAt, now)}
        </Typography>
      </Stack>
      {hiddenByFilters && <Alert severity="info">This machine is hidden by your current filters.</Alert>}
      {noOpenIssues && <Alert severity="info">This machine has no open issues, so it isn't in the list.</Alert>}
      <Stack component="ul" spacing={1.5} sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {sortIssuesForDetail(device.issues).map((issue) => (
          <IssueItem key={issue.id} issue={issue} acknowledge={acknowledge} />
        ))}
      </Stack>
    </>
  )
}

function CloseGlyph() {
  return (
    <Box
      component="svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      sx={{ width: 18, height: 18, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }}
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </Box>
  )
}

export function DetailPanel({ state, now, onClose, headingRef, acknowledge }: DetailPanelProps) {
  const heading = state.kind === 'device' ? displayAssetName(state.device) : 'This machine is no longer available'
  return (
    <Paper
      component="aside"
      id="device-detail-panel"
      aria-labelledby={HEADING_ID}
      variant="outlined"
      sx={{
        width: { xs: '100%', md: 400 },
        flexShrink: 0,
        alignSelf: 'flex-start',
        position: { md: 'sticky' },
        top: { md: 16 },
        maxHeight: { md: 'calc(100dvh - 32px)' },
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{ flexShrink: 0, justifyContent: 'space-between', alignItems: 'flex-start', px: 2.5, py: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="overline" color="textSecondary" sx={{ display: 'block', lineHeight: 1.6, fontWeight: 600 }}>
            Device details
          </Typography>
          <Typography
            id={HEADING_ID}
            ref={headingRef}
            tabIndex={-1}
            variant="h6"
            component="h2"
            sx={{
              fontWeight: 600,
              lineHeight: 1.3,
              overflowWrap: 'anywhere',
              borderRadius: '2px',
              '&:focus-visible': { outline: `2px solid ${surface.accent}`, outlineOffset: '2px' },
            }}
          >
            {heading}
          </Typography>
        </Box>
        <IconButton
          aria-label="Close details"
          onClick={onClose}
          sx={{
            flexShrink: 0,
            width: 40,
            height: 40,
            border: `1px solid ${surface.control}`,
            color: 'text.primary',
            '&:hover': { bgcolor: surface.muted },
            '&:active': { bgcolor: surface.border },
            '&.Mui-focusVisible, &:focus-visible': { outline: `2px solid ${surface.accent}`, outlineOffset: '2px' },
          }}
        >
          <CloseGlyph />
        </IconButton>
      </Stack>
      <Stack spacing={2} sx={{ px: 2.5, py: 2, minHeight: 0, overflowY: { md: 'auto' } }}>
        {state.kind === 'device' ? (
          <DeviceDetails
            device={state.device}
            hiddenByFilters={state.hiddenByFilters}
            noOpenIssues={state.noOpenIssues}
            now={now}
            acknowledge={acknowledge}
          />
        ) : (
          <Typography variant="body2">It wasn't in the latest data from the server.</Typography>
        )}
      </Stack>
    </Paper>
  )
}
