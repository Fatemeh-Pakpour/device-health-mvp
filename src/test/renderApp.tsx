import type { QueryClient } from '@tanstack/react-query'
import { render, type RenderResult } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { App } from '../app/App'
import { AppProviders } from '../app/AppProviders'
import { createQueryClient } from '../app/queryClient'

export function renderApp(
  options: { client?: QueryClient } = {},
): RenderResult & { user: UserEvent; client: QueryClient } {
  const client = options.client ?? createQueryClient({ retry: false })
  const user = userEvent.setup()
  const result = render(
    <AppProviders client={client}>
      <App />
    </AppProviders>,
  )
  return { ...result, user, client }
}
