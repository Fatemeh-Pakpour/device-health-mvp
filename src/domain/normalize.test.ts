import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { makeDevice, makeIssue, offContract } from '../test/fixtures'
import { normalizeDevices } from './normalize'

describe('normalize', () => {
  let warn: MockInstance<typeof console.warn>

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    warn.mockRestore()
  })

  it.each([
    { label: 'null', severity: null },
    { label: "'urgent'", severity: 'urgent' },
  ])("maps a $label severity to 'unknown' and warns", ({ severity }) => {
    const [device] = normalizeDevices([
      makeDevice({ id: 'dev_0131', issues: [makeIssue({ id: 'iss_01210', severity: offContract(severity) })] }),
    ])

    expect(device.issues[0].severity).toBe('unknown')
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0][0])).toContain('dev_0131')
    expect(String(warn.mock.calls[0][0])).toContain('iss_01210')
  })

  it.each(['critical', 'warning', 'info'] as const)("keeps the valid severity '%s' and does not warn", (severity) => {
    const [device] = normalizeDevices([makeDevice({ issues: [makeIssue({ severity })] })])

    expect(device.issues[0].severity).toBe(severity)
    expect(warn).not.toHaveBeenCalled()
  })

  it('keeps an unknown issue type and its delivered severity', () => {
    const [device] = normalizeDevices([
      makeDevice({ issues: [makeIssue({ type: offContract('modbus_timeout'), severity: 'warning' })] }),
    ])

    expect(device.issues[0].type).toBe('modbus_timeout')
    expect(device.issues[0].severity).toBe('warning')
  })

  it('removes duplicate issue ids within a device, keeping the first copy', () => {
    const [device] = normalizeDevices([
      makeDevice({
        issues: [makeIssue({ id: 'iss_01206', message: 'first' }), makeIssue({ id: 'iss_01206', message: 'second' })],
      }),
    ])

    expect(device.issues.length).toBe(1)
    expect(device.issues[0].message).toBe('first')
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0][0])).toContain('iss_01206')
  })

  it('keeps the same issue id on different devices', () => {
    const devices = normalizeDevices([
      makeDevice({ id: 'dev_1', issues: [makeIssue({ id: 'iss_shared' })] }),
      makeDevice({ id: 'dev_2', issues: [makeIssue({ id: 'iss_shared' })] }),
    ])

    expect(devices[0].issues.map((issue) => issue.id)).toEqual(['iss_shared'])
    expect(devices[1].issues.map((issue) => issue.id)).toEqual(['iss_shared'])
  })

  it('keeps a null asset name and a null lastSeenAt as null', () => {
    const [device] = normalizeDevices([
      makeDevice({
        lastSeenAt: offContract(null),
        asset: { name: offContract(null), brand: 'Liebherr', machineType: 'Wheel loader' },
      }),
    ])

    expect(device.asset.name).toBeNull()
    expect(device.lastSeenAt).toBeNull()
  })

  it('does not warn for valid devices', () => {
    const raw = makeDevice()
    const [device] = normalizeDevices([raw])

    expect(device).toEqual({ ...raw, issues: raw.issues.map((issue) => ({ ...issue })) })
    expect(warn).not.toHaveBeenCalled()
  })
})
