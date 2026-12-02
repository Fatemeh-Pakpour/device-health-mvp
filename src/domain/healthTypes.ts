import type { IssueStatus, Site } from '../api/types'

/** API severities plus 'unknown' for anything outside the contract (D5, A2). */
export type NormalizedSeverity = 'critical' | 'unknown' | 'warning' | 'info'

export interface HealthIssue {
  id: string
  /** Kept as a plain string: the backend sends types outside the contract (A3). */
  type: string
  severity: NormalizedSeverity
  status: IssueStatus
  detectedAt: string
  message: string
  suggestedAction: string
}

export interface HealthDevice {
  id: string
  serialNumber: string
  model: string
  firmwareVersion: string
  lastSeenAt: string | null
  asset: { name: string | null; brand: string; machineType: string }
  site: Site
  issues: HealthIssue[]
}
