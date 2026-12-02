import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchDevices } from '../api/mockApi'
import { fleetFixture } from '../test/fixtures'
import { renderApp } from '../test/renderApp'

vi.mock('../api/mockApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/mockApi')>()),
  fetchDevices: vi.fn(),
}))
const fetchDevicesMock = vi.mocked(fetchDevices)
beforeEach(() => fetchDevicesMock.mockReset())

describe('App list', () => {
  it('lists only devices with open issues, with the required columns', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    renderApp()

    const row = await screen.findByRole('row', { name: /EXC-943 Volvo Excavator/ })
    const table = screen.getByRole('table', { name: 'Devices with open issues' })

    expect(within(table).getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Asset',
      'Serial number',
      'Model',
      'Most severe open issue',
      'Open issues',
      'Last seen',
    ])

    within(row).getByText('3542853')
    within(row).getByText('TU700')
    within(row).getByText('Critical')
    within(row).getByText('No CAN frames received for 6 hours while ignition is on.')
    within(row).getByText('2')

    expect(screen.queryByRole('row', { name: /TEL-210/ })).toBeNull()
    expect(screen.queryByRole('row', { name: /GEN-894/ })).toBeNull()

    const body = within(table).getAllByRole('rowgroup')[1]
    expect(within(body).getAllByRole('row')).toHaveLength(4)
  })

  it('shows the most important device first by default', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    renderApp()

    const table = await screen.findByRole('table', { name: 'Devices with open issues' })
    const body = within(table).getAllByRole('rowgroup')[1]
    const assetNames = within(body)
      .getAllByRole('row')
      .map((row) => within(row).getAllByRole('cell')[0].textContent)

    expect(assetNames).toEqual([
      'EXC-943 Volvo Excavator',
      'Unnamed asset',
      'GEN-328 Atlas Copco Generator',
      'BOO-541 JLG Boom lift',
    ])
  })
})
