import { QueryClient, type DefaultOptions } from '@tanstack/react-query'

// retry: 1 lives here, not in useDevices, so tests can turn retries off (D2, D10).
// networkMode 'always': by default an offline refetch is paused, so Refresh would silently do nothing.
// This way it fails like any other request and shows the banner. The mode turns refetchOnReconnect off, so turn it back on.
export function createQueryClient(queryDefaults?: DefaultOptions['queries']): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: 1, networkMode: 'always', refetchOnReconnect: true, ...queryDefaults },
    },
  })
}
