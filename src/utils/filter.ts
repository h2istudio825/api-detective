import { hasBusinessError, type WlInfo } from './wl'

export const METHODS = ['GET', 'POST'] as const
export const STATUS_FILTERS = ['all', '2xx', '3xx', '4xx', '5xx', 'failed', 'success', 'business', 'unknown', 'slow'] as const
export type StatusFilter = typeof STATUS_FILTERS[number]

export interface Filters {
  methods: string[]
  status: StatusFilter
  search: string
}

export const DEFAULT_FILTERS: Filters = { methods: [], status: 'all', search: '' }

export function isFiltering(f: Filters): boolean {
  return f.methods.length > 0 || f.status !== 'all' || f.search.trim() !== ''
}

type Row = { method: string; status: number; url: string; wl?: WlInfo; time?: number }
export const failed = (r: Row) => r.status === 0 || r.status >= 400 || hasBusinessError(r.wl)

function matchesStatus(r: Row, filter: StatusFilter): boolean {
  switch (filter) {
    case 'success': return r.status >= 200 && r.status < 300 && r.wl?.code === 0
    case 'business': return hasBusinessError(r.wl)
    case 'unknown': return r.wl?.code === undefined
    case 'slow': return (r.time ?? 0) >= 1000
    case 'failed': return failed(r)
    case 'all': return true
    default: return Math.floor(r.status / 100) === Number(filter[0])
  }
}

export function filterRequests<T extends Row>(list: T[], f: Filters): T[] {
  if (!isFiltering(f)) return list
  const q = f.search.trim().toLowerCase()
  return list.filter((r) => {
    if (f.methods.length && !f.methods.includes(r.method.toUpperCase())) return false
    if (!matchesStatus(r, f.status)) return false
    if (!q) return true
    const w = r.wl
    return [r.url, w?.service, w?.command, w?.appId, w?.env, w?.code, w?.message, w?.trace]
      .some((v) => v != null && String(v).toLowerCase().includes(q))
  })
}
