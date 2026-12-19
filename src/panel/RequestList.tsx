import { memo, useEffect, useMemo, useRef } from 'react'
import type { CapturedRequest } from '../types'
import { filterRequests } from '../utils/filter'
import { statusColor, formatBytes } from '../utils/format'
import { hasBusinessError } from '../utils/wl'
import { useStore } from './store'

const Row = memo(function Row({
  r, selected, compareLabel, onSelect,
}: {
  r: CapturedRequest
  selected: boolean
  compareLabel: string | null
  onSelect: (id: string) => void
}) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: 'nearest' })
  }, [selected])
  const w = r.wl
  if (!w) return null
  const bad = hasBusinessError(w)
  const slow = r.time >= 1000
  return (
    <button ref={ref} onClick={() => onSelect(r.id)} aria-pressed={selected}
      className="rpc-row rpc-columns" title={[w.command, w.message, r.host, w.trace].filter(Boolean).join(' · ')}>
      <span className="rpc-name">
        <span className="rpc-top">
          {compareLabel && <b>{compareLabel}</b>}
          <strong>{w.command.replace(/^NA\./, '')}</strong>
        </span>
        <small><b className={r.method === 'GET' ? 'get' : 'post'}>{r.method}</b> {w.service} <span>·</span> {w.appId ?? w.appCode ?? w.protocol}</small>
      </span>
      <span className={'env-cell env-' + w.env}>{w.env}</span>
      <span className={statusColor(r.status)}>{r.status || 'ERR'}</span>
      <span className={bad ? 'bad-code' : w.code === 0 ? 'good-code' : 'dim'}>
        {w.code ?? (r.body.status === 'loading' ? '…' : '—')}
      </span>
      <span className="size-cell">{r.responseSize < 0 ? '—' : formatBytes(r.responseSize)}</span>
      <span className={slow ? 'duration slow' : 'duration'}>{r.time} ms
        <i style={{ width: Math.min(100, Math.max(2, r.time / 10)) + '%' }} />
      </span>
    </button>
  )
})

export default function RequestList() {
  const requests = useStore((s) => s.requests)
  const filters = useStore((s) => s.filters)
  const selectedId = useStore((s) => s.selectedId)
  const select = useStore((s) => s.select)
  const recording = useStore((s) => s.recording)
  const compareMode = useStore((s) => s.compareMode)
  const compareIds = useStore((s) => s.compareIds)
  const toggleCompareId = useStore((s) => s.toggleCompareId)
  const mini = useStore((s) => s.scope.mini)
  const visible = useMemo(() => filterRequests(requests, filters), [requests, filters])

  return <div className="rpc-table">
    <div className="rpc-columns headings">
      <span>API / Service</span><span className="env-cell">Env</span>
      <span>HTTP</span><span>业务码</span><span className="size-cell">Size</span><span>Time</span>
    </div>
    {!requests.length ? <div className="empty">
      <strong>{recording ? '等待 WL 请求' : '已暂停采集'}</strong>
      <p>{recording ? '在「采集范围」确认站点，再刷新被调试页面。' : '点击顶部的继续按钮恢复采集。'}</p>
      <code>{mini ? 'GET / POST  /mini/…    ·    ' : ''}POST  /gl/api</code>
    </div> : !visible.length ? <div className="empty">没有匹配的请求，请调整筛选条件。</div> : null}
    {visible.map((r) => {
      const index = compareIds.indexOf(r.id)
      const label = compareMode && index >= 0 ? (index === 0 ? 'A' : 'B') : null
      return <Row key={r.id} r={r} selected={compareMode ? label !== null : r.id === selectedId}
        compareLabel={label} onSelect={compareMode ? toggleCompareId : select} />
    })}
  </div>
}
