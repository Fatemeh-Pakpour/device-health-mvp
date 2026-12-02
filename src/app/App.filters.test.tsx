import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchDevices } from '../api/mockApi'
import { fleetFixture, makeDevice } from '../test/fixtures'
import { renderApp } from '../test/renderApp'

vi.mock('../api/mockApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/mockApi')>()),
  fetchDevices: vi.fn(),
}))
const fetchDevicesMock = vi.mocked(fetchDevices)
beforeEach(() => fetchDevicesMock.mockReset())

function bodyRowNames(): string[] {
  const table = screen.getByRole('table', { name: 'Devices with open issues' })
  const body = within(table).getAllByRole('rowgroup')[1]
  return within(body)
    .getAllByRole('row')
    .map((row) => within(row).getAllByRole('cell')[0].textContent ?? '')
}

describe('App filters', () => {
  it('typing a search narrows the list', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    const { user } = renderApp()
    await screen.findByRole('table', { name: 'Devices with open issues' })

    await user.type(screen.getByLabelText('Search asset or serial'), 'gen')

    expect(bodyRowNames()).toEqual(['GEN-328 Atlas Copco Generator'])
  })

  it('choosing a severity keeps the ranked order', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    const { user } = renderApp()
    await screen.findByRole('table', { name: 'Devices with open issues' })

    await user.selectOptions(screen.getByLabelText('Highest open severity'), 'Warning')

    expect(bodyRowNames()).toEqual(['Unnamed asset', 'GEN-328 Atlas Copco Generator'])
  })

  it('shows the no-matches state naming the active filters, and Clear filters restores the list', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    const { user } = renderApp()
    await screen.findByRole('table', { name: 'Devices with open issues' })

    const searchField = screen.getByLabelText<HTMLInputElement>('Search asset or serial')
    const severitySelect = screen.getByLabelText<HTMLSelectElement>('Highest open severity')
    await user.type(searchField, 'zzz')
    await user.selectOptions(severitySelect, 'Critical')

    screen.getByRole('heading', { name: 'No machines match your filters' })
    screen.getByText('Search: "zzz" · Highest open severity: Critical')
    expect(screen.queryByRole('table')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(searchField.value).toBe('')
    expect(severitySelect.value).toBe('all')
    expect(bodyRowNames()).toEqual([
      'EXC-943 Volvo Excavator',
      'Unnamed asset',
      'GEN-328 Atlas Copco Generator',
      'BOO-541 JLG Boom lift',
    ])
  })

  it('Clear filters moves keyboard focus to the search field', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    const { user } = renderApp()
    await screen.findByRole('table', { name: 'Devices with open issues' })

    const searchField = screen.getByLabelText<HTMLInputElement>('Search asset or serial')
    await user.type(searchField, 'zzz')
    screen.getByRole('button', { name: 'Clear filters' }).focus()
    await user.keyboard('{Enter}')

    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull()
    expect(document.activeElement).toBe(searchField)
  })

  it('shows the no-open-issues state without a Clear button', async () => {
    fetchDevicesMock.mockResolvedValue([makeDevice({ issues: [] })])
    const { user } = renderApp()

    await screen.findByText('No machines currently have open issues')
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull()
    expect(screen.queryByRole('table')).toBeNull()

    await user.type(screen.getByLabelText('Search asset or serial'), 'zzz')
    await user.selectOptions(screen.getByLabelText('Highest open severity'), 'Critical')

    screen.getByText('No machines currently have open issues')
    expect(screen.queryByRole('heading', { name: 'No machines match your filters' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull()
    expect(screen.queryByRole('table')).toBeNull()
  })
})
