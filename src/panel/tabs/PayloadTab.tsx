import type { CapturedRequest } from '../../types'
import { paramText, businessQuery } from '../../utils/wl'
import JsonViewer from '../components/JsonViewer'
import CodeBlock from '../components/CodeBlock'
import KeyValueTable from '../components/KeyValueTable'

export default function PayloadTab({ request: r }: { request: CapturedRequest }) {
  const params = paramText(r.requestBody)
  if (r.wl?.protocol === 'gl') return <p className="dim text-xs">GL · 仅元数据，不读取请求体。</p>
  return (
    <div className="space-y-5">
      {params && <section>
        <h3 className="mb-2 text-xs text-teal-300">业务参数 · _param</h3>
        <JsonViewer text={params} />
      </section>}
      {r.method === 'GET' && <section>
        <h3 className="mb-2 text-xs text-teal-300">业务参数 · Query</h3>
        <KeyValueTable rows={businessQuery(r.queryParams)} empty="无业务参数" />
      </section>}
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-gray-400">
          Query parameters ({r.queryParams.length})
        </h3>
        <KeyValueTable rows={r.queryParams} empty="No query parameters." />
      </section>

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-gray-400">
          Request body {r.requestMimeType && `(${r.requestMimeType})`}
        </h3>
        {r.requestBody ? (
          <>
            {r.requestBody.truncated && (
              <p className="mb-2 text-xs text-amber-400">Body was too large and has been cut off.</p>
            )}
            <CodeBlock text={r.requestBody.text} />
          </>
        ) : (
          <p className="text-xs text-gray-500">This request has no body.</p>
        )}
      </section>
    </div>
  )
}