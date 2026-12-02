import type { Device, Issue } from '../api/types'
import type { HealthDevice, HealthIssue, NormalizedSeverity } from './healthTypes'

const KNOWN_SEVERITIES: ReadonlySet<unknown> = new Set(['critical', 'warning', 'info'])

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

  return {
    id: device.id,
    serialNumber: device.serialNumber,
    model: device.model,
    firmwareVersion: device.firmwareVersion,
    lastSeenAt: device.lastSeenAt ?? null,
    asset: {
      name: device.asset.name ?? null,
      brand: device.asset.brand,
      machineType: device.asset.machineType,
    },
    site: device.site,
    issues,
  }
}

function normalizeIssue(deviceId: string, issue: Issue): HealthIssue {
  return {
    id: issue.id,
    type: issue.type,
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
