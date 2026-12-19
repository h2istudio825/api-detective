import { useState } from 'react'
import { useStore } from './store'
import HeadersTab from './tabs/HeadersTab'
import OverviewTab from './tabs/OverviewTab'
import PayloadTab from './tabs/PayloadTab'
import ResponseTab from './tabs/ResponseTab'
import TimingTab from './tabs/TimingTab'

const TABS = ['Overview', 'Headers', 'Payload', 'Response', 'Timing'] as const
type Tab = (typeof TABS)[number]

export default function RequestDetails() {
  const request = useStore((s) => s.requests.find((r) => r.id === s.selectedId))
  const select = useStore(s => s.select)
  const [tab, setTab] = useState<Tab>('Overview')

  if (!request) {
    return <p className="p-6 text-gray-500">Select a request to see its details.</p>
  }

  return (
    <div className="flex h-full flex-col">
      <div className="detail-title">
        <span className="dim">{request.wl?.service}</span>
        <strong className="truncate">{request.wl?.command}</strong>
        <span className={'ml-auto env-' + request.wl?.env}>{request.wl?.env}</span>
        <button onClick={() => select(null)} aria-label="收起详情">×</button>
      </div>
      <div className="tabs flex overflow-x-auto border-b border-white/10">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-2 text-xs ${
              tab === t ? 'border-b-2 border-teal-300 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div key={request.id} className="flex-1 overflow-auto p-4">
        {tab === 'Overview' && <OverviewTab request={request} />}
        {tab === 'Headers' && <HeadersTab request={request} />}
        {tab === 'Payload' && <PayloadTab request={request} />}
        {tab === 'Response' && <ResponseTab request={request} />}
        {tab === 'Timing' && <TimingTab request={request} />}
      </div>
    </div>
  )
}