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

const BANNER = "Couldn't refresh. Showing the last loaded data."

function refreshButton(): HTMLButtonElement {
  return screen.getByRole('button', { name: 'Refresh' })
}

function bodyRows(): HTMLElement[] {
  const table = screen.getByRole('table', { name: 'Devices with open issues' })
  return within(within(table).getAllByRole('rowgroup')[1]).getAllByRole('row')
}

describe('App refresh', () => {
  it('shows the Last seen column with relative times and the fallback', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    renderApp()

    const excavator = await screen.findByRole('row', { name: /EXC-943 Volvo Excavator/ })
    screen.getByRole('columnheader', { name: 'Last seen' })
    within(excavator).getByText('5 minutes ago')
    within(screen.getByRole('row', { name: /BOO-541 JLG Boom lift/ })).getByText('Last seen unavailable')
  })

  it('shows when the data was last updated', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    renderApp()

    await screen.findByRole('table', { name: 'Devices with open issues' })
    screen.getByText('Updated just now')
  })

  it('Refresh shows Updating… and is disabled while the request is in flight', async () => {
    const second = deferred<Device[]>()
    fetchDevicesMock.mockResolvedValueOnce(fleetFixture()).mockReturnValueOnce(second.promise)
    const { user } = renderApp()
    await screen.findByRole('table', { name: 'Devices with open issues' })

    await user.click(refreshButton())

    screen.getByText('Updating…')
    expect(refreshButton().disabled).toBe(true)
    screen.getByRole('row', { name: /EXC-943 Volvo Excavator/ })

    second.resolve(fleetFixture())

    await waitFor(() => expect(screen.queryByText('Updating…')).toBeNull())
    expect(refreshButton().disabled).toBe(false)
    expect(fetchDevicesMock).toHaveBeenCalledTimes(2)
  })

  it('a failed refresh keeps the list and shows a banner, and a later successful refresh clears it', async () => {
    fetchDevicesMock
      .mockResolvedValueOnce(fleetFixture())
      .mockRejectedValueOnce(new ApiError(503, 'Device Health service is temporarily unavailable'))
      .mockResolvedValueOnce(fleetFixture())
    const { user } = renderApp()
    await screen.findByRole('table', { name: 'Devices with open issues' })

    await user.click(refreshButton())

    await screen.findByText(BANNER)
    expect(bodyRows()).toHaveLength(4)
    expect(screen.queryByText("Couldn't load devices")).toBeNull()

    await user.click(refreshButton())

    await waitFor(() => expect(screen.queryByText(BANNER)).toBeNull())
    expect(bodyRows()).toHaveLength(4)
    expect(fetchDevicesMock).toHaveBeenCalledTimes(3)
  })
})
