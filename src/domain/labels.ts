import type { HealthDevice } from './healthTypes'

export function displayAssetName(device: HealthDevice): string {
  return device.asset.name ?? 'Unnamed asset'
}
