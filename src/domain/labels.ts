import type { HealthDevice, NormalizedSeverity } from './healthTypes'

export function displayAssetName(device: HealthDevice): string {
  return device.asset.name ?? 'Unnamed asset'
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
