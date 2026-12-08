import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query'
import type { HealthDevice } from '../domain/healthTypes'
import { DEVICES_QUERY_KEY } from './useDevices'

interface AcknowledgeVariables {
  deviceId: string
  issueId: string
}
interface AcknowledgeResult {
  issueId: string
  acknowledgedAt: string
}

// Loaded on first use, like fetchDevices, to keep the bundled mock data out of the entry chunk.
async function acknowledgeIssue({ deviceId, issueId }: AcknowledgeVariables): Promise<AcknowledgeResult> {
  const { acknowledgeIssue: acknowledgeOnMockApi } = await import('../api/mockApi')
  return acknowledgeOnMockApi(deviceId, issueId)
}

function markAcknowledged(devices: HealthDevice[] | undefined, issueId: string, deviceId: string): HealthDevice[] | undefined {
  return devices?.map((device) =>
    deviceId === device.id && device.issues.some((issue) => issue.id === issueId)
      ? {
        ...device,
        issues: device.issues.map((issue) => (issue.id === issueId ? { ...issue, status: 'acknowledged' } : issue)),
      }
      : device,
  )
}

/**
 * Acknowledge one issue. The server has confirmed it when onSuccess runs, so the cache is patched at once
 * and the reload runs in the background, not awaited: the UI is right even if that reload fails.
 * No retries: the user retries with "Try again". networkMode 'always', like queries, so offline fails visibly.
 */
export function useAcknowledgeIssue(): UseMutationResult<AcknowledgeResult, Error, AcknowledgeVariables> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: acknowledgeIssue,
    networkMode: 'always',
    // The API's reply has no deviceId, so it comes from the variables passed to mutate().
    onSuccess: ({ issueId }, { deviceId }) => {
      queryClient.setQueryData<HealthDevice[]>(DEVICES_QUERY_KEY, (devices) => markAcknowledged(devices, issueId, deviceId))
      void queryClient.invalidateQueries({ queryKey: DEVICES_QUERY_KEY })
    },
  })
}
