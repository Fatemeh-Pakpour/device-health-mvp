import { onlineManager } from '@tanstack/react-query'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, fetchDevices } from '../api/mockApi'
import type { Device } from '../api/types'
import { dropFocusOnDisable } from '../test/dropFocusOnDisable'
import { deferred, fleetFixture } from '../test/fixtures'
import { renderApp } from '../test/renderApp'

vi.mock('../api/mockApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/mockApi')>()),
  fetchDevices: vi.fn(),
}))
const fetchDevicesMock = vi.mocked(fetchDevices)
beforeEach(() => fetchDevicesMock.mockReset())
afterEach(() => {
  onlineManager.setOnline(true)
  vi.restoreAllMocks()
})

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

  it('a refresh while offline fails with the banner instead of doing nothing', async () => {
    fetchDevicesMock.mockResolvedValueOnce(fleetFixture()).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const { user } = renderApp()
    await screen.findByRole('table', { name: 'Devices with open issues' })

    onlineManager.setOnline(false)
    await user.click(refreshButton())

    await screen.findByText(BANNER)
    expect(bodyRows()).toHaveLength(4)
    expect(refreshButton().disabled).toBe(false)
  })

  describe('Refresh focus', () => {
    /** Loads the list and focuses Refresh. The returned request is the next fetch. */
    async function focusRefresh() {
      dropFocusOnDisable()
      const request = deferred<Device[]>()
      fetchDevicesMock.mockResolvedValueOnce(fleetFixture()).mockReturnValueOnce(request.promise)
      const app = renderApp()
      await screen.findByRole('table', { name: 'Devices with open issues' })
      refreshButton().focus()
      return { ...app, request }
    }

    async function pressRefresh() {
      const app = await focusRefresh()
      await app.user.keyboard('{Enter}')
      expect(refreshButton().disabled).toBe(true)
      expect(document.activeElement).toBe(document.body)
      return app
    }

    it.each(['succeeds', 'fails'])('Refresh gets keyboard focus back when the request %s', async (outcome) => {
      const { request } = await pressRefresh()

      if (outcome === 'succeeds') request.resolve(fleetFixture())
      else request.reject(new ApiError(503, 'Device Health service is temporarily unavailable'))

      await waitFor(() => expect(refreshButton().disabled).toBe(false))
      expect(document.activeElement).toBe(refreshButton())
    })

    it('Refresh keeps its focus through a background refetch, even after a visit to another window', async () => {
      const { client, request } = await focusRefresh()
      // Leaving the window blurs the button, but it stays the active element.
      fireEvent.focusOut(refreshButton())
      fireEvent.blur(window)

      void client.refetchQueries()
      await waitFor(() => expect(refreshButton().disabled).toBe(true))
      request.resolve(fleetFixture())

      await waitFor(() => expect(refreshButton().disabled).toBe(false))
      expect(document.activeElement).toBe(refreshButton())
    })

    it('a background refetch does not focus Refresh after the user left it', async () => {
      const { client, request } = await focusRefresh()
      refreshButton().blur()

      void client.refetchQueries()
      await waitFor(() => expect(refreshButton().disabled).toBe(true))
      request.resolve(fleetFixture())

      await waitFor(() => expect(refreshButton().disabled).toBe(false))
      expect(document.activeElement).toBe(document.body)
    })

    it('Refresh does not take focus from another control', async () => {
      const { request, user } = await pressRefresh()
      const search = screen.getByLabelText('Search asset or serial')
      await user.click(search)

      request.resolve(fleetFixture())

      await waitFor(() => expect(refreshButton().disabled).toBe(false))
      expect(document.activeElement).toBe(search)
    })

    it('Refresh does not take focus back after the user focused and then left another control', async () => {
      const { request, user } = await pressRefresh()
      const search = screen.getByLabelText('Search asset or serial')
      await user.click(search)
      search.blur()

      request.resolve(fleetFixture())

      await waitFor(() => expect(refreshButton().disabled).toBe(false))
      expect(document.activeElement).toBe(document.body)
    })

    it('Refresh does not move focus after the user left the app', async () => {
      const { request } = await pressRefresh()
      fireEvent.blur(window)

      request.resolve(fleetFixture())

      await waitFor(() => expect(refreshButton().disabled).toBe(false))
      expect(document.activeElement).toBe(document.body)
    })
  })

  it('a refresh after the computer slept does not flag recent devices as in the future', async () => {
    const realNow = Date.now
    fetchDevicesMock.mockResolvedValueOnce(fleetFixture()).mockImplementationOnce(async () => fleetFixture())
    const { user } = renderApp()
    await screen.findByRole('table', { name: 'Devices with open issues' })

    // The clock moved on 8 hours, but the 30 s timer behind useNow hasn't fired yet.
    vi.spyOn(Date, 'now').mockImplementation(() => realNow() + 8 * 3_600_000)
    await user.click(refreshButton())

    await waitFor(() => expect(fetchDevicesMock).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(refreshButton().disabled).toBe(false))
    within(screen.getByRole('row', { name: /EXC-943 Volvo Excavator/ })).getByText('5 minutes ago')
    expect(screen.queryByText('Timestamp is in the future')).toBeNull()
  })
})
