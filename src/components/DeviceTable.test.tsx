import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { normalizeDevices } from '../domain/normalize'
import { buildDeviceRows } from '../domain/triage'
import { fleetFixture, makeDevice, offContract } from '../test/fixtures'
import { DeviceTable } from './DeviceTable'

describe('DeviceTable', () => {
  it('clicking the device name selects the device exactly once', async () => {
    const rows = buildDeviceRows(normalizeDevices(fleetFixture())).filter((row) => row.device.id === 'dev_a')
    const onSelect = vi.fn()
    const user = userEvent.setup()
    render(<DeviceTable rows={rows} now={Date.now()} selectedDeviceId={null} onSelect={onSelect} />)

    await user.click(screen.getByRole('button', { name: 'EXC-943 Volvo Excavator' }))

    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith('dev_a')
  })

  it('shows a missing serial number as unavailable', () => {
    const rows = buildDeviceRows(normalizeDevices([makeDevice({ serialNumber: offContract(null) })]))
    render(<DeviceTable rows={rows} now={Date.now()} selectedDeviceId={null} onSelect={vi.fn()} />)

    screen.getByRole('cell', { name: 'Unavailable' })
  })
})
