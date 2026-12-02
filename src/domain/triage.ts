import type { HealthDevice, HealthIssue, NormalizedSeverity } from './healthTypes'

/** "Open" means status 'open' (D3, A7). Every open check goes through here. */
export function isOpen(issue: HealthIssue): boolean {
  return issue.status === 'open'
}

/** Lower is more urgent. Unknown sits between critical and warning (D4, A1). */
export const SEVERITY_RANK: Record<NormalizedSeverity, number> = {
  critical: 0,
  unknown: 1,
  warning: 2,
  info: 3,
}

/** An unparseable date sorts as newest, so it never wins "oldest" and the order stays total. */
function detectedTime(issue: HealthIssue): number {
  const time = Date.parse(issue.detectedAt)
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time
}

function compareAscending<T extends number | string>(a: T, b: T): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/** Severity, then oldest detectedAt, then issue id, so the order never depends on input order. */
export function compareIssuesByPriority(a: HealthIssue, b: HealthIssue): number {
  return (
    SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
    compareAscending(detectedTime(a), detectedTime(b)) ||
    compareAscending(a.id, b.id)
  )
}

function openIssuesByPriority(device: HealthDevice): HealthIssue[] {
  return device.issues.filter(isOpen).sort(compareIssuesByPriority)
}

export function representativeIssue(device: HealthDevice): HealthIssue | null {
  return openIssuesByPriority(device)[0] ?? null
}

export interface DeviceRow {
  device: HealthDevice
  openCount: number
  representative: HealthIssue | null
  worstSeverity: NormalizedSeverity | null
  countAtWorst: number
  oldestAtWorst: string | null
}

export function toDeviceRow(device: HealthDevice): DeviceRow {
  const open = openIssuesByPriority(device)
  const representative = open[0] ?? null
  const worstSeverity = representative?.severity ?? null

  return {
    device,
    openCount: open.length,
    representative,
    worstSeverity,
    countAtWorst: open.filter((issue) => issue.severity === worstSeverity).length,
    // Sorted by severity then detectedAt, so the first issue is the oldest at the worst severity.
    oldestAtWorst: representative?.detectedAt ?? null,
  }
}

/** Devices with at least one open issue, in input order (Task 4 adds ranking). */
export function buildDeviceRows(devices: HealthDevice[]): DeviceRow[] {
  return devices.map(toDeviceRow).filter((row) => row.openCount > 0)
}
