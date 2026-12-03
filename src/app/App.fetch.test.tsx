import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, fetchDevices } from '../api/mockApi'
import type { Device } from '../api/types'
import { deferred, fleetFixture } from '../test/fixtures'
import { renderApp } from '../test/renderApp'

vi.mock('../api/mockApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/mockApi')>()),
  fetchDevices: vi.fn(),
}))
const fetchDevicesMock = vi.mocked(fetchDevices)
beforeEach(() => fetchDevicesMock.mockReset())

const unavailable = () => new ApiError(503, 'Device Health service is temporarily unavailable')

describe('App fetch', () => {
  it('shows a loading indicator while the first request is pending', async () => {
    const request = deferred<Device[]>()
    fetchDevicesMock.mockReturnValue(request.promise)
    renderApp()

    expect(screen.getByRole('progressbar', { name: 'Loading devices' })).toBeTruthy()

    request.resolve(fleetFixture())

    expect(await screen.findByRole('row', { name: /EXC-943 Volvo Excavator/ })).toBeTruthy()
    expect(screen.queryByRole('progressbar', { name: 'Loading devices' })).toBeNull()
  })

  it('keeps the loading placeholders out of the accessibility tree until the devices arrive', async () => {
    const request = deferred<Device[]>()
    fetchDevicesMock.mockReturnValue(request.promise)
    renderApp()

    screen.getByRole('progressbar', { name: 'Loading devices' })
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Refresh' })).toBeNull()

    request.resolve(fleetFixture())

    expect(await screen.findByRole('table', { name: 'Devices with open issues' })).toBeTruthy()
    expect(screen.getAllByRole('table')).toHaveLength(1)
  })

  it('shows an error with Retry when the first load fails, and loads on Retry', async () => {
    const retry = deferred<Device[]>()
    fetchDevicesMock.mockRejectedValueOnce(unavailable()).mockReturnValueOnce(retry.promise)
    const { user } = renderApp()

    expect(await screen.findByText("Couldn't load devices")).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByText('Something went wrong')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Retry' }))

    const retrying = screen.getByRole('button', { name: 'Retrying…' }) as HTMLButtonElement
    expect(retrying.disabled).toBe(true)

    retry.resolve(fleetFixture())

    expect(await screen.findByRole('row', { name: /EXC-943 Volvo Excavator/ })).toBeTruthy()
    expect(screen.queryByText("Couldn't load devices")).toBeNull()
    expect(fetchDevicesMock).toHaveBeenCalledTimes(2)
  })

  it('keeps Retry available when the retry also fails', async () => {
    fetchDevicesMock.mockRejectedValueOnce(unavailable()).mockRejectedValueOnce(unavailable())
    const { user } = renderApp()

    await user.click(await screen.findByRole('button', { name: 'Retry' }))

    await waitFor(() => expect(fetchDevicesMock).toHaveBeenCalledTimes(2))
    const retryButton = (await screen.findByRole('button', { name: 'Retry' })) as HTMLButtonElement
    expect(retryButton.disabled).toBe(false)
    expect(screen.getByText("Couldn't load devices")).toBeTruthy()
  })

  it("shows 'Unnamed asset' for a device without a name", async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    renderApp()

    const row = await screen.findByRole('row', { name: /3588659/ })
    expect(within(row).getByText('Unnamed asset')).toBeTruthy()
  })
})
