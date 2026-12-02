import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import type { HealthDevice } from '../domain/healthTypes'
import { normalizeDevices } from '../domain/normalize'

export const DEVICES_QUERY_KEY = ['devices'] as const

/**
 * Loaded on first fetch, not at startup: mockApi bundles devices.json (~180 kB), which a real
 * backend would send over the network. This keeps it out of the main chunk.
 */
async function fetchDevices() {
  const { fetchDevices: fetchFromMockApi } = await import('../api/mockApi')
  return fetchFromMockApi()
}

/** The only TanStack Query hook (D2). Retries come from createQueryClient's defaults. */
export function useDevices(): UseQueryResult<HealthDevice[], Error> {
  return useQuery({
    queryKey: DEVICES_QUERY_KEY,
    queryFn: () => fetchDevices().then(normalizeDevices),
    staleTime: 60_000,
  })
}
