import { describe, expect, it } from 'vitest'
import type { IssueStatus } from '../api/types'
import { fleetFixture, isoMinutesAgo, makeDevice, makeIssue } from '../test/fixtures'
import type { HealthDevice, HealthIssue, NormalizedSeverity } from './healthTypes'
import { normalizeDevices } from './normalize'
import { buildDeviceRows, compareIssuesByPriority, isOpen, representativeIssue, toDeviceRow } from './triage'

function issue(
  id: string,
  severity: NormalizedSeverity,
  options: { status?: IssueStatus; minutesAgo?: number } = {},
): HealthIssue {
  return {
    id,
    type: 'no_gps_fix',
    severity,
    status: options.status ?? 'open',
    detectedAt: isoMinutesAgo(options.minutesAgo ?? 60, Date.parse('2026-12-02T12:00:00Z')),
    message: `message ${id}`,
    suggestedAction: 'Check it.',
  }
}

function device(issues: HealthIssue[]): HealthDevice {
  const [normalized] = normalizeDevices([makeDevice({ issues: [] })])
  return { ...normalized, issues }
}

describe('triage', () => {
  it("isOpen is true only for status 'open'", () => {
    expect(isOpen(issue('iss_1', 'warning', { status: 'open' }))).toBe(true)
    expect(isOpen(issue('iss_2', 'warning', { status: 'acknowledged' }))).toBe(false)
    expect(isOpen(issue('iss_3', 'warning', { status: 'resolved' }))).toBe(false)
  })

  it('representativeIssue picks the highest open severity and ignores closed issues', () => {
    const picked = representativeIssue(
      device([
        issue('iss_w', 'warning', { minutesAgo: 30 }),
        issue('iss_c', 'critical', { minutesAgo: 30 }),
        issue('iss_closed', 'critical', { status: 'resolved', minutesAgo: 600 }),
      ]),
    )

    expect(picked?.id).toBe('iss_c')
  })

  it('representativeIssue ranks unknown between critical and warning', () => {
    expect(representativeIssue(device([issue('iss_w', 'warning'), issue('iss_u', 'unknown')]))?.id).toBe('iss_u')
    expect(representativeIssue(device([issue('iss_u', 'unknown'), issue('iss_c', 'critical')]))?.id).toBe('iss_c')
  })

  it('representativeIssue breaks severity ties by the oldest detectedAt', () => {
    const picked = representativeIssue(
      device([issue('iss_new', 'warning', { minutesAgo: 10 }), issue('iss_old', 'warning', { minutesAgo: 500 })]),
    )

    expect(picked?.id).toBe('iss_old')
  })

  it('representativeIssue breaks full ties by issue id ascending', () => {
    const picked = representativeIssue(device([issue('iss_00010', 'warning'), issue('iss_00002', 'warning')]))

    expect(picked?.id).toBe('iss_00002')
  })

  it('compareIssuesByPriority puts an unparseable detectedAt last, whatever the input order', () => {
    const older = issue('iss_c', 'warning', { minutesAgo: 500 })
    const newer = issue('iss_a', 'warning', { minutesAgo: 10 })
    const invalid = { ...issue('iss_b', 'warning'), detectedAt: 'not-a-date' }
    const orders = [
      [older, newer, invalid],
      [older, invalid, newer],
      [newer, older, invalid],
      [newer, invalid, older],
      [invalid, older, newer],
      [invalid, newer, older],
    ]

    for (const order of orders) {
      expect([...order].sort(compareIssuesByPriority).map((i) => i.id)).toEqual(['iss_c', 'iss_a', 'iss_b'])
    }
  })

  it('representativeIssue returns null when no issue is open', () => {
    const picked = representativeIssue(
      device([issue('iss_a', 'critical', { status: 'acknowledged' }), issue('iss_r', 'info', { status: 'resolved' })]),
    )

    expect(picked).toBeNull()
  })
})

describe('rows', () => {
  it('toDeviceRow counts open issues only, after duplicates are removed', () => {
    const [normalized] = normalizeDevices([
      makeDevice({
        issues: [
          makeIssue({ id: 'iss_01206', severity: 'critical' }),
          makeIssue({ id: 'iss_01206', severity: 'critical' }),
          makeIssue({ id: 'iss_01207', severity: 'warning' }),
          makeIssue({ id: 'iss_09999', severity: 'info', status: 'acknowledged' }),
        ],
      }),
    ])

    const row = toDeviceRow(normalized)

    expect(row.openCount).toBe(2)
    expect(row.worstSeverity).toBe('critical')
    expect(row.countAtWorst).toBe(1)
    expect(row.representative?.id).toBe('iss_01206')
  })

  it('toDeviceRow counts the issues at the worst severity and keeps the oldest one', () => {
    const olderCritical = issue('iss_c_old', 'critical', { minutesAgo: 300 })
    const newerCritical = issue('iss_c_new', 'critical', { minutesAgo: 100 })
    const oldestWarning = issue('iss_w', 'warning', { minutesAgo: 600 })

    const row = toDeviceRow(device([newerCritical, oldestWarning, olderCritical]))

    expect(row.worstSeverity).toBe('critical')
    expect(row.countAtWorst).toBe(2)
    expect(row.oldestAtWorst).toBe(olderCritical.detectedAt)
  })

  it('buildDeviceRows excludes devices with no issues or only acknowledged or resolved issues', () => {
    const resolvedOnly = makeDevice({
      id: 'dev_resolved',
      issues: [makeIssue({ id: 'iss_r1', severity: 'critical', status: 'resolved' })],
    })

    const rows = buildDeviceRows(normalizeDevices([...fleetFixture(), resolvedOnly]))

    expect(new Set(rows.map((row) => row.device.id))).toEqual(new Set(['dev_a', 'dev_b', 'dev_c', 'dev_f']))
  })
})
