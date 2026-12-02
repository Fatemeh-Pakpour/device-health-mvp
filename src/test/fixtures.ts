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
