/**
 * Device Health API contract.
 *
 * These types describe what the backend team says the API returns.
 * Trust, but verify.
 */

export type Severity = 'critical' | 'warning' | 'info';

export type IssueType =
  | 'can_bus_silent'
  | 'can_signal_out_of_range'
  | 'not_reporting'
  | 'low_backup_battery'
  | 'no_gps_fix'
  | 'firmware_outdated';

export type IssueStatus = 'open' | 'acknowledged' | 'resolved';

export interface Issue {
  id: string;
  type: IssueType;
  severity: Severity;
  status: IssueStatus;
  /** ISO 8601, UTC */
  detectedAt: string;
  /** Human readable description of what is wrong */
  message: string;
  /** What the fleet manager should do about it */
  suggestedAction: string;
}

export interface Asset {
  /** The name the customer gave the machine */
  name: string;
  brand: string;
  machineType: string;
}

export interface Site {
  name: string;
  /** ISO 3166-1 alpha-2 */
  country: string;
}

export interface Device {
  id: string;
  serialNumber: string;
  model: 'TU600' | 'TU700' | 'GW200';
  firmwareVersion: string;
  /** ISO 8601, UTC. Last time the device sent any data. */
  lastSeenAt: string;
  asset: Asset;
  site: Site;
  issues: Issue[];
}
