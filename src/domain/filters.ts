import type { NormalizedSeverity } from './healthTypes'
import { severityLabel } from './labels'
import type { DeviceRow } from './triage'

export type SeverityFilter = 'all' | NormalizedSeverity

export interface Filters {
  query: string
  severity: SeverityFilter
}

export const EMPTY_FILTERS: Filters = { query: '', severity: 'all' }

/** Select options in rank order (D4), so the list reads the same way as the table. */
export const SEVERITY_FILTER_OPTIONS: readonly SeverityFilter[] = ['all', 'critical', 'unknown', 'warning', 'info']

export function isSeverityFilter(value: string): value is SeverityFilter {
  return (SEVERITY_FILTER_OPTIONS as readonly string[]).includes(value)
}

function normalizedQuery(filters: Filters): string {
  return filters.query.trim().toLowerCase()
}

/**
 * Search matches the real asset name or the serial, never the "Unnamed asset" fallback.
 * Severity compares against the row's highest open severity, so it never recomputes it.
 */
export function matchesFilters(row: DeviceRow, filters: Filters): boolean {
  const query = normalizedQuery(filters)
  const matchesQuery =
    query === '' ||
    (row.device.asset.name?.toLowerCase().includes(query) ?? false) ||
    row.device.serialNumber.toLowerCase().includes(query)
  const matchesSeverity = filters.severity === 'all' || filters.severity === row.worstSeverity
  return matchesQuery && matchesSeverity
}

export function hasActiveFilters(filters: Filters): boolean {
  return normalizedQuery(filters) !== '' || filters.severity !== 'all'
}

export function describeActiveFilters(filters: Filters): string {
  const parts: string[] = []
  const query = filters.query.trim()
  if (query !== '') parts.push(`Search: "${query}"`)
  if (filters.severity !== 'all') parts.push(`Highest open severity: ${severityLabel(filters.severity)}`)
  return parts.join(' · ')
}
