import type { IssueStatus, IssueType } from '../api/types'
import type { HealthDevice, NormalizedSeverity } from './healthTypes'

export function displayAssetName(device: HealthDevice): string {
  return device.asset.name ?? 'Unnamed asset'
}

// The contract always sends a serial; normalizeDevices() turns a missing one into '' and warns.
export function displaySerial(device: HealthDevice): string {
  return device.serialNumber === '' ? 'Unavailable' : device.serialNumber
}

const SEVERITY_LABELS = {
  critical: 'Critical',
  unknown: 'Unknown',
  warning: 'Warning',
  info: 'Info',
} as const satisfies Record<NormalizedSeverity, string>

export function severityLabel(severity: NormalizedSeverity): (typeof SEVERITY_LABELS)[NormalizedSeverity] {
  return SEVERITY_LABELS[severity]
}

const ISSUE_TYPE_LABELS = {
  can_bus_silent: 'CAN bus silent',
  can_signal_out_of_range: 'CAN signal out of range',
  not_reporting: 'Not reporting',
  low_backup_battery: 'Low backup battery',
  no_gps_fix: 'No GPS fix',
  firmware_outdated: 'Firmware outdated',
} as const satisfies Record<IssueType, string>

/** Known types get a fixed label; anything else is sentence-cased from snake_case (A2). */
export function issueTypeLabel(type: string): string {
  if (Object.hasOwn(ISSUE_TYPE_LABELS, type)) return ISSUE_TYPE_LABELS[type as IssueType]
  const words = type.replaceAll('_', ' ').trim().toLowerCase()
  if (words === '') return 'Unknown issue type'
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const STATUS_LABELS = {
  open: 'Open',
  acknowledged: 'Acknowledged',
  resolved: 'Resolved',
} as const satisfies Record<IssueStatus, string>

/** A status outside the contract still gets a written label, so a closed issue is never marked by colour alone. */
export function statusLabel(status: IssueStatus): (typeof STATUS_LABELS)[IssueStatus] | 'Unknown status' {
  return Object.hasOwn(STATUS_LABELS, status) ? STATUS_LABELS[status] : 'Unknown status'
}
