import type { CapturedRequest } from '../../types'
import { analyzeRequest, explainStatus } from '../../utils/analyzer'
import { buildCurl } from '../../utils/curl'
import { formatBytes, statusColor } from '../../utils/format'
import { businessQuery, hasBusinessError, paramText } from '../../utils/wl'
import CopyButton from '../components/CopyButton'
import CodeBlock from '../components/CodeBlock'

export default function OverviewTab({ request: r }: { request: CapturedRequest }) {
  const w = r.wl!
  const bad = hasBusinessError(w)
  const findings = analyzeRequest(r).filter(f => f.id !== 'business')
  const params = r.method === 'GET'
    ? JSON.stringify(Object.fromEntries(businessQuery(r.queryParams).map(h => [h.name, h.value])), null, 2)
    : paramText(r.requestBody)
  return <div className="overview">
    <div className="result-line">
      <span className={statusColor(r.status)}>HTTP {r.status} {explainStatus(r.status).label}</span>
      <span className={bad ? 'bad-code' : w.code === 0 ? 'good-code' : 'dim'}>
        {bad ? '业务失败' : w.code === 0 ? '业务成功' : w.protocol === 'gl' ? '仅元数据' : '业务码未知'}
        {w.code !== undefined && ' · ' + w.code}
      </span>
      <span>{r.time} ms</span>
    </div>
    {w.message && <p className="bad-code break-all">{w.message}</p>}
    {findings.map(f => <p className="text-amber-300" key={f.id}>{f.message}</p>)}
    <dl>
      <dt>Service</dt><dd>{w.service}</dd>
      <dt>Command</dt><dd>{w.command}</dd>
      <dt>AppID</dt><dd>{w.appId ?? '—'} {w.appCode && <span className="dim"> / {w.appCode}</span>}</dd>
      <dt>Origin</dt><dd>{r.host}</dd>
      <dt>Trace ID</dt><dd className="flex items-start gap-2"><span className="min-w-0">{w.trace || '—'}</span>
        {w.trace && <CopyButton text={w.trace} />}</dd>
      <dt>Started</dt><dd>{new Date(r.startedAt).toLocaleTimeString()}</dd>
      <dt>Response</dt><dd>{formatBytes(r.responseSize)} · {r.responseMimeType || '—'}</dd>
    </dl>
    {params && <section>
      <h3>{r.method === 'GET' ? '业务参数 · Query' : '业务参数 · _param'}</h3>
      <CodeBlock text={params} />
    </section>}
    {w.protocol === 'gl' && <p className="dim">当前版本仅展示 GL 元数据，不读取二进制内容。</p>}
    <section>
      <h3>Request URL <span className="ml-auto flex gap-2">
        {w.protocol === 'mini' && <CopyButton getText={() => buildCurl(r)} label="Copy as cURL" />}
        <CopyButton text={r.url} /></span></h3>
      <p className="break-all font-mono text-gray-400">{r.url}</p>
    </section>
  </div>
}
