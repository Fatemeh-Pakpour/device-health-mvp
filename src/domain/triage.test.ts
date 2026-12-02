import { describe, expect, it } from 'vitest'
import type { Issue, IssueStatus } from '../api/types'
import { fleetFixture, isoMinutesAgo, makeDevice, makeIssue, offContract } from '../test/fixtures'
import type { HealthDevice, HealthIssue, NormalizedSeverity } from './healthTypes'
import { normalizeDevices } from './normalize'
import {
  buildDeviceRows,
  compareIssuesByPriority,
  compareRows,
  isOpen,
  representativeIssue,
  sortIssuesForDetail,
  toDeviceRow,
  type DeviceRow,
} from './triage'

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

  it('sortIssuesForDetail lists open issues by priority, then acknowledged and resolved', () => {
    const sorted = sortIssuesForDetail([
      issue('iss_resolved_critical', 'critical', { status: 'resolved' }),
      issue('iss_open_warning', 'warning'),
      issue('iss_ack_warning', 'warning', { status: 'acknowledged' }),
      issue('iss_open_critical', 'critical'),
    ])

    expect(sorted.map((item) => item.id)).toEqual([
      'iss_open_critical',
      'iss_open_warning',
      'iss_resolved_critical',
      'iss_ack_warning',
    ])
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

const NOW = Date.parse('2026-12-02T12:00:00Z')

function rowFor(id: string, issues: Partial<Issue>[]): DeviceRow {
  const [normalized] = normalizeDevices([
    makeDevice({
      id,
      issues: issues.map((overrides, index) =>
        makeIssue({ id: `iss_${id}_${index}`, detectedAt: isoMinutesAgo(60, NOW), ...overrides }),
      ),
    }),
  ])
  return toDeviceRow(normalized)
}

function rankedIds(rows: DeviceRow[]): string[] {
  return [...rows].sort(compareRows).map((row) => row.device.id)
}

describe('ranking', () => {
  it('ranks critical before unknown before warning before info', () => {
    const rows = [
      rowFor('dev_info', [{ severity: 'info' }]),
      rowFor('dev_warning', [{ severity: 'warning' }]),
      rowFor('dev_unknown', [{ severity: offContract(null) }]),
      rowFor('dev_critical', [{ severity: 'critical' }]),
    ]

    expect(rankedIds(rows)).toEqual(['dev_critical', 'dev_unknown', 'dev_warning', 'dev_info'])
  })

  it('ranks more open issues at the worst severity first', () => {
    const twoCriticals = rowFor('dev_b', [
      { severity: 'critical', detectedAt: isoMinutesAgo(30, NOW) },
      { severity: 'critical', detectedAt: isoMinutesAgo(20, NOW) },
    ])
    const oneCriticalManyWarnings = rowFor('dev_a', [
      { severity: 'critical', detectedAt: isoMinutesAgo(600, NOW) },
      { severity: 'warning' },
      { severity: 'warning' },
      { severity: 'warning' },
    ])

    expect(rankedIds([oneCriticalManyWarnings, twoCriticals])).toEqual(['dev_b', 'dev_a'])
  })

  it('ranks the oldest issue at the worst severity first when counts tie', () => {
    const olderCritical = rowFor('dev_b', [{ severity: 'critical', detectedAt: isoMinutesAgo(2 * 1440, NOW) }])
    const olderWarning = rowFor('dev_a', [
      { severity: 'critical', detectedAt: isoMinutesAgo(1440, NOW) },
      { severity: 'warning', detectedAt: isoMinutesAgo(10 * 1440, NOW) },
    ])

    expect(rankedIds([olderWarning, olderCritical])).toEqual(['dev_b', 'dev_a'])
  })

  it('falls back to device id when everything else ties', () => {
    const rows = [rowFor('dev_b', [{ severity: 'warning' }]), rowFor('dev_a', [{ severity: 'warning' }])]

    expect(rankedIds(rows)).toEqual(['dev_a', 'dev_b'])
  })

  it('ranks rows with no open issues last', () => {
    const noOpenRow = rowFor('dev_a', [{ severity: 'critical', status: 'resolved' }])
    const infoRow = rowFor('dev_b', [{ severity: 'info' }])

    expect(compareRows(noOpenRow, infoRow)).toBeGreaterThan(0)
    expect(compareRows(infoRow, noOpenRow)).toBeLessThan(0)
  })

  it('gives the same order regardless of input order', () => {
    const tiedIssue = { severity: 'warning' as const, detectedAt: isoMinutesAgo(90, NOW) }
    const fleet = normalizeDevices([
      ...fleetFixture(),
      // Severity, count and timestamp all tie, so only the device id can order these two.
      makeDevice({ id: 'dev_tie_b', issues: [makeIssue({ id: 'iss_tie_b', ...tiedIssue })] }),
      makeDevice({ id: 'dev_tie_a', issues: [makeIssue({ id: 'iss_tie_a', ...tiedIssue })] }),
    ])

    const forward = buildDeviceRows(fleet).map((row) => row.device.id)
    const reversed = buildDeviceRows([...fleet].reverse()).map((row) => row.device.id)

    expect(reversed).toEqual(forward)
    expect(forward.indexOf('dev_tie_a')).toBe(forward.indexOf('dev_tie_b') - 1)
  })

  it('ranks a valid oldest date before an unparseable one at the same severity and count', () => {
    const invalid = rowFor('dev_a', [{ severity: 'critical', detectedAt: 'not-a-date' }])
    const valid = rowFor('dev_b', [{ severity: 'critical', detectedAt: isoMinutesAgo(30, NOW) }])

    expect(rankedIds([invalid, valid])).toEqual(['dev_b', 'dev_a'])
    expect(rankedIds([valid, invalid])).toEqual(['dev_b', 'dev_a'])
  })

  it('falls back to device id when both oldest dates are unparseable', () => {
    const second = rowFor('dev_b', [{ severity: 'critical', detectedAt: 'not-a-date' }])
    const first = rowFor('dev_a', [{ severity: 'critical', detectedAt: 'also-not-a-date' }])

    expect(rankedIds([second, first])).toEqual(['dev_a', 'dev_b'])
    expect(rankedIds([first, second])).toEqual(['dev_a', 'dev_b'])
    expect(compareRows(first, second)).toBeLessThan(0)
  })
})
