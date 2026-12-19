import { METHODS, isFiltering, type StatusFilter } from '../utils/filter'
import { useStore } from './store'

const STATUS_OPTIONS: [StatusFilter, string][] = [
  ['all', '全部状态'], ['success', '成功'], ['failed', '全部失败'],
  ['business', '业务失败'], ['unknown', '业务码未知'], ['slow', '慢请求 ≥ 1s'],
  ['2xx', 'HTTP 2xx'], ['3xx', 'HTTP 3xx'], ['4xx', 'HTTP 4xx'], ['5xx', 'HTTP 5xx'],
]

export default function FilterBar() {
  const filters = useStore((s) => s.filters)
  const setSearch = useStore((s) => s.setSearch)
  const toggleMethod = useStore((s) => s.toggleMethod)
  const setStatusFilter = useStore((s) => s.setStatusFilter)
  const resetFilters = useStore((s) => s.resetFilters)
  const mini = useStore((s) => s.scope.mini)
  return (
    <div className="filterbar">
      <label className="searchbox">
        <svg width="14" height="14" viewBox="0 0 16 16" stroke="currentColor" fill="none" strokeWidth="1.5"><circle cx="6.6" cy="6.6" r="5"/><path d="M10.5 10.5l4 4"/></svg>
        <input type="search" aria-label="搜索请求" value={filters.search}
          onChange={e => setSearch(e.target.value)} placeholder="搜索接口、服务、AppID、业务码、Trace ID…" />
      </label>
      {METHODS.map(m => <button key={m} aria-pressed={filters.methods.includes(m)}
        onClick={() => toggleMethod(m)}>{m}</button>)}
      <select aria-label="筛选状态" value={filters.status} onChange={e => setStatusFilter(e.target.value as StatusFilter)}>
        {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      {isFiltering(filters) && <button onClick={resetFilters}>重置</button>}
      <code className="scope-summary">{mini && '/mini/  +  '}/gl/api</code>
    </div>
  )
}
