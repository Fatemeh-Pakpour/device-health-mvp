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
function timeOrLatest(iso: string): number {
  const time = Date.parse(iso)
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time
}

function compareAscending<T extends number | string>(a: T, b: T): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/** Severity, then oldest detectedAt, then issue id, so the order never depends on input order. */
export function compareIssuesByPriority(a: HealthIssue, b: HealthIssue): number {
  return (
    SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
    compareAscending(timeOrLatest(a.detectedAt), timeOrLatest(b.detectedAt)) ||
    compareAscending(a.id, b.id)
  )
}

function openIssuesByPriority(device: HealthDevice): HealthIssue[] {
  return device.issues.filter(isOpen).sort(compareIssuesByPriority)
}

/** Detail panel order: every open issue by priority, then acknowledged and resolved by the same rule (D3). */
export function sortIssuesForDetail(issues: HealthIssue[]): HealthIssue[] {
  const open = issues.filter(isOpen).sort(compareIssuesByPriority)
  const notOpen = issues.filter((issue) => !isOpen(issue)).sort(compareIssuesByPriority)
  return [...open, ...notOpen]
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

function worstRank(row: DeviceRow): number {
  return row.worstSeverity === null ? Number.POSITIVE_INFINITY : SEVERITY_RANK[row.worstSeverity]
}

/**
 * Default ranking (D4): worst open severity, then more issues at that severity,
 * then the oldest issue at that severity, then device id. Rows with no open issue go last.
 */
export function compareRows(a: DeviceRow, b: DeviceRow): number {
  return (
    compareAscending(worstRank(a), worstRank(b)) ||
    b.countAtWorst - a.countAtWorst ||
    compareAscending(timeOrLatest(a.oldestAtWorst ?? ''), timeOrLatest(b.oldestAtWorst ?? '')) ||
    compareAscending(a.device.id, b.device.id)
  )
}

/** Devices with at least one open issue, most important first. Sorts a new array, never the query data. */
export function buildDeviceRows(devices: HealthDevice[]): DeviceRow[] {
  return devices
    .map(toDeviceRow)
    .filter((row) => row.openCount > 0)
    .sort(compareRows)
}
