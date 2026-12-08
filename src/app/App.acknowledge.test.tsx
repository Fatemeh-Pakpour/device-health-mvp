import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { acknowledgeIssue, ApiError, fetchDevices } from '../api/mockApi'
import type { Device } from '../api/types'
import { deferred, makeDevice, makeIssue } from '../test/fixtures'
import { renderApp } from '../test/renderApp'

vi.mock('../api/mockApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/mockApi')>()),
  fetchDevices: vi.fn(),
  acknowledgeIssue: vi.fn(),
}))
const fetchDevicesMock = vi.mocked(fetchDevices)
const acknowledgeIssueMock = vi.mocked(acknowledgeIssue)
beforeEach(() => {
  fetchDevicesMock.mockReset()
  acknowledgeIssueMock.mockReset()
})

const EXCAVATOR = 'EXC-100 Volvo Excavator'
const GENERATOR = 'GEN-200 Atlas Copco Generator'

function fleet(excavatorStatus: 'open' | 'acknowledged' = 'open'): Device[] {
  return [
    makeDevice({ issues: [makeIssue({ status: excavatorStatus })] }),
    makeDevice({
      id: 'dev_t002',
      serialNumber: '3500002',
      asset: { name: GENERATOR, brand: 'Atlas Copco', machineType: 'Generator' },
      issues: [makeIssue({ id: 'iss_t002' })],
    }),
  ]
}

async function openExcavator() {
  const rendered = renderApp()
  await screen.findByRole('table', { name: 'Devices with open issues' })
  await rendered.user.click(screen.getByRole('button', { name: EXCAVATOR }))
  return { ...rendered, panel: screen.getByRole('complementary', { name: EXCAVATOR }) }
}

describe('App acknowledge', () => {
  it("acknowledging the last open issue removes the device's row but keeps its details visible as acknowledged", async () => {
    fetchDevicesMock.mockResolvedValueOnce(fleet())
    // The reload is held, so everything below must come from the acknowledge response alone.
    const reload = deferred<Device[]>()
    fetchDevicesMock.mockReturnValueOnce(reload.promise)
    const ack = deferred<{ issueId: string; acknowledgedAt: string }>()
    acknowledgeIssueMock.mockReturnValueOnce(ack.promise)
    const { user, panel } = await openExcavator()

    await user.click(within(panel).getByRole('button', { name: 'Acknowledge' }))
    await user.click(within(panel).getByRole('button', { name: 'Acknowledging…' }))
    expect(acknowledgeIssueMock).toHaveBeenCalledTimes(1)
    expect(acknowledgeIssueMock).toHaveBeenCalledWith('dev_t001', 'iss_t001')

    ack.resolve({ issueId: 'iss_t001', acknowledgedAt: new Date().toISOString() })

    await within(panel).findByText('Acknowledged')
    expect(screen.queryByRole('button', { name: EXCAVATOR })).toBeNull()
    screen.getByRole('button', { name: GENERATOR })
    within(panel).getByText("This machine has no open issues, so it isn't in the list.")
    expect(within(panel).queryByRole('button', { name: 'Acknowledge' })).toBeNull()
    expect(document.activeElement).toBe(within(panel).getByRole('heading', { level: 2, name: EXCAVATOR }))
    expect(fetchDevicesMock).toHaveBeenCalledTimes(2)

    reload.resolve(fleet('acknowledged'))
  })

  it('a failed acknowledge shows an error and Try again sends it again', async () => {
    fetchDevicesMock.mockResolvedValueOnce(fleet()).mockResolvedValue(fleet('acknowledged'))
    acknowledgeIssueMock
      .mockRejectedValueOnce(new ApiError(500, 'Could not acknowledge issue iss_t001 on device dev_t001'))
      .mockResolvedValueOnce({ issueId: 'iss_t001', acknowledgedAt: new Date().toISOString() })
    const { user, panel } = await openExcavator()

    await user.click(within(panel).getByRole('button', { name: 'Acknowledge' }))

    await within(panel).findByText("Couldn't acknowledge this issue.")
    const retry = within(panel).getByRole('button', { name: 'Try again' })
    expect(document.activeElement).toBe(retry)
    expect(within(panel).queryByText('Acknowledged')).toBeNull()

    await user.click(retry)

    await within(panel).findByText('Acknowledged')
    expect(within(panel).queryByText("Couldn't acknowledge this issue.")).toBeNull()
    expect(acknowledgeIssueMock).toHaveBeenCalledTimes(2)
  })

  // Regression: the cache update matched on issue id alone, so it also acknowledged another device's issue with the same id.
  it('acknowledging an issue changes only that device when another device has an issue with the same id', async () => {
    const [excavator, generator] = fleet()
    fetchDevicesMock.mockResolvedValueOnce([excavator, { ...generator, issues: [makeIssue({ id: 'iss_t001' })] }])
    // The reload is held, so what follows comes from the cache update alone.
    fetchDevicesMock.mockReturnValueOnce(deferred<Device[]>().promise)
    acknowledgeIssueMock.mockResolvedValueOnce({ issueId: 'iss_t001', acknowledgedAt: new Date().toISOString() })
    const { user, panel } = await openExcavator()

    await user.click(within(panel).getByRole('button', { name: 'Acknowledge' }))
    await within(panel).findByText('Acknowledged')

    await user.click(screen.getByRole('button', { name: GENERATOR }))
    const generatorPanel = screen.getByRole('complementary', { name: GENERATOR })
    within(generatorPanel).getByRole('button', { name: 'Acknowledge' })
    expect(within(generatorPanel).queryByText('Acknowledged')).toBeNull()
  })
})
