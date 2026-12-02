import { describe, expect, it } from 'vitest'
import { formatDetectedAt, formatLastSeen } from './time'

const now = Date.parse('2026-12-02T09:00:00Z')
const options = { locale: 'en-GB', timeZone: 'UTC' }

function ago(ms: number): string {
  return new Date(now - ms).toISOString()
}

describe('formatLastSeen', () => {
  it("shows 'Last seen unavailable' for a missing or unparseable timestamp", () => {
    for (const value of [null, 'not-a-date']) {
      expect(formatLastSeen(value, now, options)).toEqual({
        kind: 'unavailable',
        text: 'Last seen unavailable',
      })
    }
  })

  it("shows 'Just now' exactly at the 10-minute tolerance", () => {
    expect(formatLastSeen('2026-12-02T09:10:00.000Z', now, options)).toEqual({
      kind: 'justNow',
      text: 'Just now',
    })
  })

  it('shows the exact time and a future warning just past the tolerance', () => {
    expect(formatLastSeen('2026-12-02T09:10:00.001Z', now, options)).toEqual({
      kind: 'future',
      text: '2 Dec 2026, 09:10',
      note: 'Timestamp is in the future',
    })
  })

  it("shows 'Just now' for under a minute ago", () => {
    expect(formatLastSeen(ago(30_000), now, options)).toEqual({ kind: 'justNow', text: 'Just now' })
    expect(formatLastSeen(ago(59_999), now, options).text).toBe('Just now')
    expect(formatLastSeen(ago(60_000), now, options)).toEqual({ kind: 'relative', text: '1 minute ago' })
  })

  it('shows relative minutes, hours and days for past times', () => {
    expect(formatLastSeen(ago(5 * 60_000), now, options).text).toBe('5 minutes ago')
    expect(formatLastSeen(ago(3 * 3_600_000), now, options).text).toBe('3 hours ago')
    expect(formatLastSeen(ago(2 * 86_400_000), now, options).text).toBe('2 days ago')
  })
})

describe('formatDetectedAt', () => {
  it('shows the detection date and time', () => {
    expect(formatDetectedAt('2026-12-02T09:10:00Z', options)).toBe('Detected 2 Dec 2026, 09:10')
  })

  it("shows 'Detected time unavailable' for an unparseable timestamp instead of throwing", () => {
    expect(formatDetectedAt('not-a-date', options)).toBe('Detected time unavailable')
    expect(formatDetectedAt('', options)).toBe('Detected time unavailable')
  })
})
