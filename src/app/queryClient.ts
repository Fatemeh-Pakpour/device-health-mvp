import { QueryClient, type DefaultOptions } from '@tanstack/react-query'

// retry: 1 lives here, not in useDevices, so tests can turn retries off (D2, D10).
export function createQueryClient(queryDefaults?: DefaultOptions['queries']): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: 1, ...queryDefaults },
    },
  })
}
