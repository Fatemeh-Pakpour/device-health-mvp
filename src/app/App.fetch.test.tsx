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
  vi.restoreAllMocks()
})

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

  describe('Retry focus', () => {
    /** Fails the first load, then presses Retry with the keyboard. The returned request is the retry. */
    async function pressRetry() {
      dropFocusOnDisable()
      const request = deferred<Device[]>()
      fetchDevicesMock.mockRejectedValueOnce(unavailable()).mockReturnValueOnce(request.promise)
      const app = renderApp()
      await screen.findByRole('button', { name: 'Retry' })
      await app.user.tab()
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Retry' }))
      await app.user.keyboard('{Enter}')
      screen.getByRole('button', { name: 'Retrying…' })
      expect(document.activeElement).toBe(document.body)
      return { ...app, request }
    }

    it('Retry gets keyboard focus back when it fails again', async () => {
      const { request } = await pressRetry()

      request.reject(unavailable())

      const retryButton = await screen.findByRole('button', { name: 'Retry' })
      expect(document.activeElement).toBe(retryButton)
    })

    it('a successful Retry moves focus to the search field', async () => {
      const { request } = await pressRetry()

      request.resolve(fleetFixture())

      await screen.findByRole('table', { name: 'Devices with open issues' })
      expect(document.activeElement).toBe(screen.getByLabelText('Search asset or serial'))
    })

    it('a second Retry that succeeds moves focus to the search field', async () => {
      const { request, user } = await pressRetry()
      request.reject(unavailable())
      await screen.findByRole('button', { name: 'Retry' })
      const next = deferred<Device[]>()
      fetchDevicesMock.mockReturnValueOnce(next.promise)

      await user.keyboard('{Enter}')
      await screen.findByRole('button', { name: 'Retrying…' })
      next.resolve(fleetFixture())

      await screen.findByRole('table', { name: 'Devices with open issues' })
      expect(document.activeElement).toBe(screen.getByLabelText('Search asset or serial'))
    })

    it.each(['succeeds', 'fails'])('Retry does not take focus from another control when it %s', async (outcome) => {
      const { request } = await pressRetry()
      // The error page has no other control, so stand in for one outside the app.
      const elsewhere = document.body.appendChild(document.createElement('button'))
      try {
        elsewhere.focus()

        if (outcome === 'succeeds') request.resolve(fleetFixture())
        else request.reject(unavailable())

        await screen.findByRole('button', { name: outcome === 'succeeds' ? 'Refresh' : 'Retry' })
        expect(document.activeElement).toBe(elsewhere)
      } finally {
        elsewhere.remove()
      }
    })

    it.each(['succeeds', 'fails'])('Retry does not move focus after the user left the app when it %s', async (outcome) => {
      const { request } = await pressRetry()
      fireEvent.blur(window)

      if (outcome === 'succeeds') request.resolve(fleetFixture())
      else request.reject(unavailable())

      await screen.findByRole('button', { name: outcome === 'succeeds' ? 'Refresh' : 'Retry' })
      expect(document.activeElement).toBe(document.body)
    })

    it('a background refetch that recovers from the error does not move focus to the search field', async () => {
      const { request, client } = await pressRetry()
      request.reject(unavailable())
      await screen.findByRole('button', { name: 'Retry' })
      const next = deferred<Device[]>()
      fetchDevicesMock.mockReturnValueOnce(next.promise)

      void client.refetchQueries()
      await screen.findByRole('button', { name: 'Retrying…' })
      next.resolve(fleetFixture())

      await screen.findByRole('table', { name: 'Devices with open issues' })
      expect(document.activeElement).toBe(document.body)
    })
  })

  it('the first load does not move focus', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    renderApp()

    await screen.findByRole('table', { name: 'Devices with open issues' })
    expect(document.activeElement).toBe(document.body)
  })

  it("shows 'Unnamed asset' for a device without a name", async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    renderApp()

    const row = await screen.findByRole('row', { name: /3588659/ })
    expect(within(row).getByText('Unnamed asset')).toBeTruthy()
  })
})
