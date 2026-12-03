import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, fetchDevices } from '../api/mockApi'
import { fleetFixture, isoMinutesAgo, makeDevice, makeIssue, offContract } from '../test/fixtures'
import { renderApp } from '../test/renderApp'

vi.mock('../api/mockApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/mockApi')>()),
  fetchDevices: vi.fn(),
}))
const fetchDevicesMock = vi.mocked(fetchDevices)
beforeEach(() => fetchDevicesMock.mockReset())

const EXCAVATOR = 'EXC-943 Volvo Excavator'
const CAN_MESSAGE = 'No CAN frames received for 6 hours while ignition is on.'

async function renderLoaded() {
  const rendered = renderApp()
  await screen.findByRole('table', { name: 'Devices with open issues' })
  return rendered
}

function nameButton(name: string): HTMLButtonElement {
  return screen.getByRole('button', { name })
}

function bodyRows(): HTMLElement[] {
  const table = screen.getByRole('table', { name: 'Devices with open issues' })
  return within(within(table).getAllByRole('rowgroup')[1]).getAllByRole('row')
}

describe('App detail', () => {
  it("clicking a row opens the panel with all of the device's issues", async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    const { user } = await renderLoaded()

    await user.click(screen.getByRole('cell', { name: '3542853' }))

    const panel = screen.getByRole('complementary', { name: EXCAVATOR })
    within(panel).getByText(CAN_MESSAGE)
    within(panel).getByText('No GPS fix for 5 hours. Position may be outdated.')
    within(panel).getByText('Firmware 25.1 is outdated.')
    within(panel).getByText('Resolved')
    within(panel).getByText(
      'Suggested action: Check CAN wiring at the machine connector, then run a CAN scan in Verify.',
    )
    expect(nameButton(EXCAVATOR).getAttribute('aria-expanded')).toBe('true')
  })

  it('the device name is a keyboard button that moves focus to the panel and back on close', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    const { user } = await renderLoaded()

    nameButton(EXCAVATOR).focus()
    await user.keyboard('{Enter}')

    const panel = screen.getByRole('complementary', { name: EXCAVATOR })
    await waitFor(() =>
      expect(document.activeElement).toBe(within(panel).getByRole('heading', { level: 2, name: EXCAVATOR })),
    )

    await user.click(within(panel).getByRole('button', { name: 'Close details' }))

    expect(screen.queryByRole('complementary')).toBeNull()
    expect(document.activeElement).toBe(nameButton(EXCAVATOR))
  })

  it('Space on the device name opens the panel and focuses its heading', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    const { user } = await renderLoaded()

    nameButton(EXCAVATOR).focus()
    await user.keyboard(' ')

    const panel = screen.getByRole('complementary', { name: EXCAVATOR })
    await waitFor(() =>
      expect(document.activeElement).toBe(within(panel).getByRole('heading', { level: 2, name: EXCAVATOR })),
    )
  })

  it('switching devices moves focus to the new panel heading', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    const { user } = await renderLoaded()

    await user.click(nameButton(EXCAVATOR))
    await user.click(nameButton('GEN-328 Atlas Copco Generator'))

    const panel = screen.getByRole('complementary', { name: 'GEN-328 Atlas Copco Generator' })
    await waitFor(() =>
      expect(document.activeElement).toBe(
        within(panel).getByRole('heading', { level: 2, name: 'GEN-328 Atlas Copco Generator' }),
      ),
    )
  })

  it('a background refresh with the panel open keeps focus in the search field', async () => {
    // The second response must differ: TanStack Query keeps the old data reference for an identical result.
    const updatedFleet = fleetFixture().map((device) =>
      device.id === 'dev_b' ? { ...device, lastSeenAt: isoMinutesAgo(1) } : device,
    )
    fetchDevicesMock.mockResolvedValueOnce(fleetFixture()).mockResolvedValueOnce(updatedFleet)
    const { user, client } = await renderLoaded()

    await user.click(nameButton(EXCAVATOR))
    const searchField = screen.getByLabelText('Search asset or serial')
    await user.click(searchField)
    expect(document.activeElement).toBe(searchField)

    await client.refetchQueries()

    expect(fetchDevicesMock).toHaveBeenCalledTimes(2)
    const generatorRow = await screen.findByRole('row', { name: /GEN-328/ })
    await waitFor(() => within(generatorRow).getByText('1 minute ago'))
    screen.getByRole('complementary', { name: EXCAVATOR })
    expect(document.activeElement).toBe(searchField)
  })

  it('shows an unknown issue type sentence-cased', async () => {
    fetchDevicesMock.mockResolvedValue([
      makeDevice({
        id: 'dev_modbus',
        asset: { name: 'CRA-100 Liebherr Crane', brand: 'Liebherr', machineType: 'Crane' },
        issues: [makeIssue({ id: 'iss_modbus', type: offContract('modbus_timeout') })],
      }),
    ])
    const { user } = await renderLoaded()

    await user.click(nameButton('CRA-100 Liebherr Crane'))

    within(screen.getByRole('complementary', { name: 'CRA-100 Liebherr Crane' })).getByText('Modbus timeout')
  })

  it('labels an issue with no type or an unknown status instead of crashing', async () => {
    fetchDevicesMock.mockResolvedValue([
      makeDevice({
        issues: [
          makeIssue({ id: 'iss_no_type', type: offContract(null) }),
          makeIssue({ id: 'iss_odd_status', status: offContract('snoozed') }),
        ],
      }),
    ])
    const { user } = await renderLoaded()

    await user.click(nameButton('EXC-100 Volvo Excavator'))

    const panel = screen.getByRole('complementary', { name: 'EXC-100 Volvo Excavator' })
    within(panel).getByText('Unknown issue type')
    within(panel).getByText('Unknown status')
  })

  it('shows the last-seen fallback once, without a doubled label', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    const { user } = await renderLoaded()

    await user.click(nameButton('BOO-541 JLG Boom lift'))

    within(screen.getByRole('complementary', { name: 'BOO-541 JLG Boom lift' })).getByText('Last seen unavailable')
  })

  it('shows a missing serial number as unavailable in the panel', async () => {
    fetchDevicesMock.mockResolvedValue([makeDevice({ serialNumber: offContract(null) })])
    const { user } = await renderLoaded()

    await user.click(nameButton('EXC-100 Volvo Excavator'))

    within(screen.getByRole('complementary', { name: 'EXC-100 Volvo Excavator' })).getByText(
      'Serial Unavailable · TU700 · Firmware 25.4',
    )
  })

  it('flags a last-seen time in the future in the panel too', async () => {
    fetchDevicesMock.mockResolvedValue([makeDevice({ lastSeenAt: isoMinutesAgo(-60) })])
    const { user } = await renderLoaded()

    await user.click(nameButton('EXC-100 Volvo Excavator'))

    within(screen.getByRole('complementary', { name: 'EXC-100 Volvo Excavator' })).getByText(
      /^Last seen: .+ · Timestamp is in the future$/,
    )
  })

  it('switching devices shows only the newly selected device', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    const { user } = await renderLoaded()

    await user.click(nameButton(EXCAVATOR))
    await user.click(nameButton('GEN-328 Atlas Copco Generator'))

    const panels = screen.getAllByRole('complementary')
    expect(panels).toHaveLength(1)
    expect(screen.getByRole('complementary', { name: 'GEN-328 Atlas Copco Generator' })).toBe(panels[0])
    expect(within(panels[0]).queryByText(CAN_MESSAGE)).toBeNull()
  })

  it('keeps the selection when filters hide the row and says so', async () => {
    fetchDevicesMock.mockResolvedValue(fleetFixture())
    const { user } = await renderLoaded()

    await user.click(nameButton(EXCAVATOR))
    await user.selectOptions(screen.getByLabelText('Highest open severity'), 'Warning')

    const panel = screen.getByRole('complementary', { name: EXCAVATOR })
    within(panel).getByText('This machine is hidden by your current filters.')

    await user.click(within(panel).getByRole('button', { name: 'Close details' }))

    expect(document.activeElement).toBe(screen.getByLabelText('Search asset or serial'))
  })

  it('shows an unavailable state when a refresh removes the selected device', async () => {
    fetchDevicesMock
      .mockResolvedValueOnce(fleetFixture())
      .mockResolvedValueOnce(fleetFixture().filter((device) => device.id !== 'dev_a'))
    const { user } = await renderLoaded()

    await user.click(nameButton(EXCAVATOR))
    await user.click(screen.getByRole('button', { name: 'Refresh' }))

    const panel = await screen.findByRole('complementary', { name: 'This machine is no longer available' })
    within(panel).getByText("It wasn't in the latest data from the server.")

    await user.click(within(panel).getByRole('button', { name: 'Close details' }))

    expect(screen.queryByRole('complementary')).toBeNull()
    expect(document.activeElement).toBe(screen.getByLabelText('Search asset or serial'))
  })

  it('explains why the selected device left the list when a refresh resolves all its issues', async () => {
    const resolvedFleet = fleetFixture().map((device) =>
      device.id === 'dev_a'
        ? { ...device, issues: device.issues.map((item) => ({ ...item, status: 'resolved' as const })) }
        : device,
    )
    fetchDevicesMock.mockResolvedValueOnce(fleetFixture()).mockResolvedValueOnce(resolvedFleet)
    const { user } = await renderLoaded()

    await user.click(nameButton(EXCAVATOR))
    await user.click(screen.getByRole('button', { name: 'Refresh' }))

    await waitFor(() => expect(screen.queryByRole('row', { name: /EXC-943/ })).toBeNull())
    const panel = screen.getByRole('complementary', { name: EXCAVATOR })
    within(panel).getByText("This machine has no open issues, so it isn't in the list.")
    expect(within(panel).queryByText('This machine is hidden by your current filters.')).toBeNull()

    await user.click(within(panel).getByRole('button', { name: 'Close details' }))

    expect(document.activeElement).toBe(screen.getByLabelText('Search asset or serial'))
  })

  it('opens the panel for a device with an unparseable issue timestamp', async () => {
    const fleet = fleetFixture().map((device) =>
      device.id === 'dev_a'
        ? {
            ...device,
            issues: device.issues.map((item) => (item.id === 'iss_a1' ? { ...item, detectedAt: 'not-a-date' } : item)),
          }
        : device,
    )
    fetchDevicesMock.mockResolvedValue(fleet)
    const { user } = await renderLoaded()

    await user.click(nameButton(EXCAVATOR))

    const panel = screen.getByRole('complementary', { name: EXCAVATOR })
    within(panel).getByText(CAN_MESSAGE)
    within(panel).getByText('Detected time unavailable')
    expect(screen.queryByText('Something went wrong')).toBeNull()
  })

  it('a failed refresh keeps the list and the open panel', async () => {
    fetchDevicesMock
      .mockResolvedValueOnce(fleetFixture())
      .mockRejectedValueOnce(new ApiError(503, 'Device Health service is temporarily unavailable'))
    const { user } = await renderLoaded()

    await user.click(nameButton(EXCAVATOR))
    await user.click(screen.getByRole('button', { name: 'Refresh' }))

    await screen.findByText("Couldn't refresh. Showing the last loaded data.")
    expect(bodyRows()).toHaveLength(4)
    const panel = screen.getByRole('complementary', { name: EXCAVATOR })
    within(panel).getByText(CAN_MESSAGE)
  })
})
