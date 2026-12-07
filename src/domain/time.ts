/** A device clock up to 10 minutes ahead of ours still counts as "Just now" (D6, A5). */
export const CLOCK_SKEW_TOLERANCE_MS = 10 * 60_000

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

export interface FormatOptions {
  locale?: string
  /** Defaults to the browser's time zone. */
  timeZone?: string
}

export type LastSeenDisplay = {
  kind: 'relative' | 'justNow' | 'future' | 'unavailable'
  text: string
  note?: string
}

const DEFAULT_LOCALE = 'en-GB'

/** Whole units elapsed, rounded down: minutes under an hour, hours under a day, then days. */
export function formatRelativeTime(timestampMs: number, now: number, options: FormatOptions = {}): string {
  const elapsed = now - timestampMs
  const format = new Intl.RelativeTimeFormat(options.locale ?? DEFAULT_LOCALE, { numeric: 'always' })
  if (elapsed < HOUR_MS) return format.format(-Math.floor(elapsed / MINUTE_MS), 'minute')
  if (elapsed < DAY_MS) return format.format(-Math.floor(elapsed / HOUR_MS), 'hour')
  return format.format(-Math.floor(elapsed / DAY_MS), 'day')
}

export function formatDateTime(iso: string, options: FormatOptions = {}): string {
  return new Intl.DateTimeFormat(options.locale ?? DEFAULT_LOCALE, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: options.timeZone,
  }).format(new Date(iso))
}

/** Issue detection time for the detail panel. Intl throws on an invalid date, so check before formatting. */
export function formatDetectedAt(iso: string, options: FormatOptions = {}): string {
  if (Number.isNaN(Date.parse(iso))) return 'Detected time unavailable'
  return `Detected ${formatDateTime(iso, options)}`
}

/** Valid timestamps are never clamped: a time past the skew tolerance is shown as-is and flagged. */
export function formatLastSeen(iso: string | null, now: number, options: FormatOptions = {}): LastSeenDisplay {
  const time = iso === null ? Number.NaN : Date.parse(iso)
  if (Number.isNaN(time)) return { kind: 'unavailable', text: 'Last seen unavailable' }

  // Positive ahead: timestamp is in the future.
  // Negative ahead: timestamp is in the past.
  const ahead = time - now
  if (ahead > CLOCK_SKEW_TOLERANCE_MS) {
    return { kind: 'future', text: formatDateTime(iso as string, options), note: 'Timestamp is in the future' }
  }
  if (ahead > -MINUTE_MS) return { kind: 'justNow', text: 'Just now' }
  return { kind: 'relative', text: formatRelativeTime(time, now, options) }
}
