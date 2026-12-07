import type { Device, Issue } from '../api/types'
import type { HealthDevice, HealthIssue, NormalizedSeverity } from './healthTypes'

// The API types describe the backend contract, but the actual data contains exceptions. I normalize those exceptions 
// in one place before caching the result, so components and ranking logic can work with a consistent model.

const KNOWN_SEVERITIES: ReadonlySet<unknown> = new Set(['critical', 'warning', 'info'])
const KNOWN_STATUSES: ReadonlySet<unknown> = new Set(['open', 'acknowledged', 'resolved'])

function warnBadValue(deviceId: string, field: string, value: unknown): void {
  console.warn(`Device ${deviceId}: bad ${field}: ${JSON.stringify(value)}`)
}

/** Unparseable times are kept as delivered: the formatters in time.ts show a fallback for them (D6). */
function warnIfBadTime(deviceId: string, field: string, iso: string): void {
  if (Number.isNaN(Date.parse(iso))) warnBadValue(deviceId, field, iso)
}

/**
 * The one place bad backend data is handled (D5). Each invalid value is logged
 * here with console.warn, so render code never has to.
 */
export function normalizeDevices(raw: Device[]): HealthDevice[] {
  return raw.map(normalizeDevice)
}

function normalizeDevice(device: Device): HealthDevice {
  const seenIssueIds = new Set<string>()
  const issues: HealthIssue[] = []

  for (const issue of device.issues) {
    if (seenIssueIds.has(issue.id)) {
      console.warn(`Device ${device.id}: dropped duplicate issue ${issue.id}`)
      continue
    }
    seenIssueIds.add(issue.id)
    issues.push(normalizeIssue(device.id, issue))
  }

  // A blank name counts as missing: it would leave the row with an empty name button.
  const name = device.asset.name?.trim() ? device.asset.name : null
  if (name === null) warnBadValue(device.id, 'asset.name', device.asset.name)
  if (!device.serialNumber) warnBadValue(device.id, 'serialNumber', device.serialNumber)
  warnIfBadTime(device.id, 'lastSeenAt', device.lastSeenAt)

  return {
    id: device.id,
    serialNumber: device.serialNumber ?? '',
    model: device.model,
    firmwareVersion: device.firmwareVersion,
    lastSeenAt: device.lastSeenAt ?? null,
    asset: {
      name,
      brand: device.asset.brand,
      machineType: device.asset.machineType,
    },
    site: device.site,
    issues,
  }
}

function normalizeIssue(deviceId: string, issue: Issue): HealthIssue {
  // A type we don't know yet is fine (A2). A missing one is not.
  if (!issue.type) warnBadValue(deviceId, `issue ${issue.id} type`, issue.type)
  if (!KNOWN_STATUSES.has(issue.status)) warnBadValue(deviceId, `issue ${issue.id} status`, issue.status)
  warnIfBadTime(deviceId, `issue ${issue.id} detectedAt`, issue.detectedAt)

  return {
    id: issue.id,
    type: issue.type ?? '',
    severity: normalizeSeverity(deviceId, issue),
    status: issue.status,
    detectedAt: issue.detectedAt,
    message: issue.message,
    suggestedAction: issue.suggestedAction,
  }
}

function normalizeSeverity(deviceId: string, issue: Issue): NormalizedSeverity {
  if (KNOWN_SEVERITIES.has(issue.severity)) {
    return issue.severity
  }
  console.warn(`Device ${deviceId}: issue ${issue.id} has unknown severity ${String(issue.severity)}`)
  return 'unknown'
}
