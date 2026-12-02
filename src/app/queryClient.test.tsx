import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, fetchDevices } from '../api/mockApi'
import { fleetFixture } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { createQueryClient } from './queryClient'

vi.mock('../api/mockApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/mockApi')>()),
  fetchDevices: vi.fn(),
}))
const fetchDevicesMock = vi.mocked(fetchDevices)
beforeEach(() => fetchDevicesMock.mockReset())

const unavailable = () => new ApiError(503, 'Device Health service is temporarily unavailable')

describe('queryClient', () => {
  it('retries a failed load once before showing an error', async () => {
    // (a) one failure, then success: the silent retry hides the failure.
    fetchDevicesMock.mockRejectedValueOnce(unavailable()).mockResolvedValueOnce(fleetFixture())
    const first = renderApp({ client: createQueryClient({ retryDelay: 0 }) })

    expect(await screen.findByRole('row', { name: /EXC-943 Volvo Excavator/ })).toBeTruthy()
    expect(screen.queryByText("Couldn't load devices")).toBeNull()
    expect(fetchDevicesMock).toHaveBeenCalledTimes(2)
    first.unmount()

    // (b) two failures: the error shows after exactly two calls.
    fetchDevicesMock.mockReset()
    fetchDevicesMock.mockRejectedValueOnce(unavailable()).mockRejectedValueOnce(unavailable())
    renderApp({ client: createQueryClient({ retryDelay: 0 }) })

    expect(await screen.findByText("Couldn't load devices")).toBeTruthy()
    expect(fetchDevicesMock).toHaveBeenCalledTimes(2)
  })
})
