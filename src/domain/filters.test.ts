import { describe, expect, it } from 'vitest'
import { fleetFixture, makeDevice, makeIssue, offContract } from '../test/fixtures'
import { normalizeDevices } from './normalize'
import { describeActiveFilters, hasActiveFilters, matchesFilters, type Filters } from './filters'
import { buildDeviceRows, type DeviceRow } from './triage'

function rows(): DeviceRow[] {
  return buildDeviceRows(normalizeDevices(fleetFixture()))
}

function row(id: string): DeviceRow {
  const found = rows().find((candidate) => candidate.device.id === id)
  if (!found) throw new Error(`no row ${id}`)
  return found
}

function search(query: string): Filters {
  return { query, severity: 'all' }
}

function matchingIds(filters: Filters): string[] {
  return rows()
    .filter((candidate) => matchesFilters(candidate, filters))
    .map((candidate) => candidate.device.id)
}

describe('filters', () => {
  it('matches part of the asset name, ignoring case', () => {
    expect(matchesFilters(row('dev_a'), search('exc-9'))).toBe(true)
    expect(matchesFilters(row('dev_b'), search('exc-9'))).toBe(false)
  })

  it('matches part of the serial number', () => {
    expect(matchesFilters(row('dev_a'), search('42853'))).toBe(true)
    expect(matchesFilters(row('dev_b'), search('42853'))).toBe(false)
  })

  it('ignores leading and trailing whitespace in the search', () => {
    expect(matchesFilters(row('dev_a'), search('  exc '))).toBe(true)
    expect(matchingIds(search('   '))).toHaveLength(rows().length)
    expect(hasActiveFilters(search('   '))).toBe(false)
  })

  it('finds an unnamed device by serial but not by its fallback label', () => {
    expect(matchesFilters(row('dev_f'), search('3588659'))).toBe(true)
    expect(matchesFilters(row('dev_f'), search('unnamed'))).toBe(false)
  })

  it('searching does not crash on a device without a serial number', () => {
    const [noSerial] = buildDeviceRows(normalizeDevices([makeDevice({ serialNumber: offContract(null) })]))

    expect(matchesFilters(noSerial, search('zzz'))).toBe(false)
    expect(matchesFilters(noSerial, search('exc-100'))).toBe(true)
  })

  it('a critical+warning device appears under Critical, not Warning', () => {
    expect(matchesFilters(row('dev_a'), { query: '', severity: 'critical' })).toBe(true)
    expect(matchesFilters(row('dev_a'), { query: '', severity: 'warning' })).toBe(false)
  })

  it("'all' removes only the severity restriction", () => {
    expect(matchingIds({ query: 'gen', severity: 'all' })).toEqual(['dev_b'])
  })

  it('combines search and severity with AND', () => {
    expect(matchesFilters(row('dev_a'), { query: 'exc', severity: 'warning' })).toBe(false)
    expect(matchesFilters(row('dev_a'), { query: 'exc', severity: 'critical' })).toBe(true)
  })

  it('the Unknown option matches a device whose worst open severity is unknown', () => {
    const [unknownRow] = buildDeviceRows(
      normalizeDevices([makeDevice({ issues: [makeIssue({ severity: offContract(null) })] })]),
    )
    expect(unknownRow.worstSeverity).toBe('unknown')
    expect(matchesFilters(unknownRow, { query: '', severity: 'unknown' })).toBe(true)
    expect(matchesFilters(row('dev_b'), { query: '', severity: 'unknown' })).toBe(false)
  })

  it('describeActiveFilters lists only the active filters', () => {
    expect(describeActiveFilters({ query: 'zzz', severity: 'critical' })).toBe(
      'Search: "zzz" · Highest open severity: Critical',
    )
    expect(describeActiveFilters({ query: '', severity: 'info' })).toBe('Highest open severity: Info')
  })
})
