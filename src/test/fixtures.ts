import type { Device, Issue } from '../api/types'

export function isoMinutesAgo(minutes: number, now = Date.now()): string {
  return new Date(now - minutes * 60_000).toISOString()
}

export function makeIssue(overrides: Partial<Issue> = {}): Issue {
  return {
    id: 'iss_t001',
    type: 'no_gps_fix',
    severity: 'warning',
    status: 'open',
    detectedAt: isoMinutesAgo(120),
    message: 'No GPS fix for 5 hours. Position may be outdated.',
    suggestedAction: 'Check antenna placement.',
    ...overrides,
  }
}

export function makeDevice(overrides: Partial<Device> = {}): Device {
  return {
    id: 'dev_t001',
    serialNumber: '3500001',
    model: 'TU700',
    firmwareVersion: '25.4',
    lastSeenAt: isoMinutesAgo(5),
    asset: { name: 'EXC-100 Volvo Excavator', brand: 'Volvo', machineType: 'Excavator' },
    site: { name: 'Malmö Depot', country: 'SE' },
    issues: [makeIssue()],
    ...overrides,
  }
}

/** Puts a value the API contract forbids (for example null) into a fixture without loosening types.ts. */
export function offContract<T>(value: unknown): T {
  return value as T
}

export function deferred<T>(): {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (reason: unknown) => void
} {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

/** Six devices covering ranking, exclusion and off-contract cases (plan: Shared test helpers). */
export function fleetFixture(): Device[] {
  return [
    makeDevice({
      id: 'dev_a',
      serialNumber: '3542853',
      lastSeenAt: isoMinutesAgo(5),
      asset: { name: 'EXC-943 Volvo Excavator', brand: 'Volvo', machineType: 'Excavator' },
      issues: [
        makeIssue({
          id: 'iss_a1',
          type: 'can_bus_silent',
          severity: 'critical',
          detectedAt: isoMinutesAgo(300),
          message: 'No CAN frames received for 6 hours while ignition is on.',
          suggestedAction: 'Check CAN wiring at the machine connector, then run a CAN scan in Verify.',
        }),
        makeIssue({ id: 'iss_a2', severity: 'warning', detectedAt: isoMinutesAgo(60) }),
        makeIssue({
          id: 'iss_a3',
          type: 'firmware_outdated',
          severity: 'info',
          status: 'resolved',
          message: 'Firmware 25.1 is outdated.',
        }),
      ],
    }),
    makeDevice({
      id: 'dev_b',
      serialNumber: '3511111',
      asset: { name: 'GEN-328 Atlas Copco Generator', brand: 'Atlas Copco', machineType: 'Generator' },
      issues: [makeIssue({ id: 'iss_b1', severity: 'warning', detectedAt: isoMinutesAgo(60) })],
    }),
    makeDevice({
      id: 'dev_c',
      serialNumber: '3522222',
      lastSeenAt: offContract(null),
      asset: { name: 'BOO-541 JLG Boom lift', brand: 'JLG', machineType: 'Boom lift' },
      issues: [makeIssue({ id: 'iss_c1', severity: 'info', detectedAt: isoMinutesAgo(30) })],
    }),
    makeDevice({
      id: 'dev_d',
      serialNumber: '3533333',
      asset: { name: 'TEL-210 Manitou Telehandler', brand: 'Manitou', machineType: 'Telehandler' },
      issues: [],
    }),
    makeDevice({
      id: 'dev_e',
      serialNumber: '3544444',
      asset: { name: 'GEN-894 Atlas Copco Generator', brand: 'Atlas Copco', machineType: 'Generator' },
      issues: [makeIssue({ id: 'iss_e1', severity: 'critical', status: 'acknowledged' })],
    }),
    makeDevice({
      id: 'dev_f',
      serialNumber: '3588659',
      asset: { name: offContract(null), brand: 'Liebherr', machineType: 'Wheel loader' },
      issues: [makeIssue({ id: 'iss_f1', severity: 'warning', detectedAt: isoMinutesAgo(180) })],
    }),
  ]
}
