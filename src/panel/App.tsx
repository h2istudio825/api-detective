import { useMemo, useRef, useState } from 'react'
import { buildHar, buildJsonExport, downloadFile, exportFilename } from '../utils/export'
import { failed, filterRequests } from '../utils/filter'
import ScopeDialog from './ScopeDialog'
import { formatBytes } from '../utils/format'
import CompareView from './CompareView'
import Resizer from './components/Resizer'
import DocsDialog from './DocsDialog'
import FilterBar from './FilterBar'
import InsightsDialog from './InsightsDialog'
import RequestDetails from './RequestDetails'
import RequestList from './RequestList'
import { useStore } from './store'
import { useKeyboardNav } from './useKeyboardNav'
import { useNetworkCapture } from './useNetworkCapture'
import { useSettingsPersistence } from './useSettingsPersistence'

export default function App() {
  useNetworkCapture()
  useSettingsPersistence()
  useKeyboardNav()

  const bodyRef = useRef<HTMLDivElement>(null)
  const [configOpen, setConfigOpen] = useState(false)
  const settingsLoaded = useStore((s) => s.settingsLoaded)
  const selectedId = useStore((s) => s.selectedId)
  const [docsOpen, setDocsOpen] = useState(false)
  const [insightsOpen, setInsightsOpen] = useState(false)

  const requests = useStore((s) => s.requests)
  const filters = useStore((s) => s.filters)
  const recording = useStore((s) => s.recording)
  const sidebarWidth = useStore((s) => s.sidebarWidth)
  const compareMode = useStore((s) => s.compareMode)
  const toggleRecording = useStore((s) => s.toggleRecording)
  const toggleCompareMode = useStore((s) => s.toggleCompareMode)
  const clear = useStore((s) => s.clear)

  // Export what the user currently sees (respects the filters).
  const visible = useMemo(() => filterRequests(requests, filters), [requests, filters])
  const canExport = visible.length > 0

  function exportJson() {
    downloadFile(exportFilename('json'), buildJsonExport(visible), 'application/json')
  }

  function exportHar() {
    downloadFile(exportFilename('har'), buildHar(visible), 'application/json')
  }

  const split = compareMode || visible.some(r => r.id === selectedId)
  const errors = visible.filter(failed).length
  const slow = visible.filter(r => r.time >= 1000).length
  const bytes = visible.reduce((n,r) => n + Math.max(0, r.responseSize), 0)

  return (
    <div className="workspace flex h-screen flex-col text-sm">
      <header className="toolbar">
        <div className="brand">
          <svg width="25" height="21" viewBox="0 0 25 21" fill="none" aria-hidden="true">
            <path d="M1 5l5 12 6-13 5 13 6-13" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/>
          </svg>WL Network
        </div>
        <button className="rec" aria-pressed={recording} disabled={!settingsLoaded} onClick={toggleRecording}>
          <i/>{recording ? '录制中' : '继续'}
        </button>
        <button onClick={clear}>清空</button>
        <button disabled={!settingsLoaded} onClick={() => setConfigOpen(true)}>采集范围</button>
        <span className="rule" />
        <button aria-pressed={compareMode} onClick={toggleCompareMode}>{compareMode ? '退出对比' : '对比'}</button>
        <button disabled={!canExport} onClick={() => setInsightsOpen(true)}>分析</button>
        <button disabled={!canExport} onClick={() => setDocsOpen(true)}>文档</button>
        <div className="exports">
          <span>导出</span>
          <button disabled={!canExport} onClick={exportJson}>JSON</button>
          <button disabled={!canExport} onClick={exportHar}>HAR</button>
        </div>
      </header>
      <FilterBar />
      <div ref={bodyRef} className="panes flex min-h-0 flex-1">
        <aside style={{ width: split ? sidebarWidth + '%' : '100%' }}>
          <RequestList />
        </aside>
        {split && <>
          <Resizer containerRef={bodyRef} />
          <main className="min-w-0 flex-1">{compareMode ? <CompareView /> : <RequestDetails />}</main>
        </>}
      </div>
      <footer className="stats">
        <span><b>{visible.length}</b> / {requests.length} 请求</span>
        <span className={errors ? 'bad-code' : ''}>{errors} 失败</span>
        <span className={slow ? 'slow' : ''}>{slow} 慢请求</span>
        <span>{formatBytes(bytes)}</span>
        <span className="ml-auto">↑ ↓ 切换 · Esc 收起</span>
      </footer>
      {configOpen && <ScopeDialog close={() => setConfigOpen(false)} />}
      {docsOpen && <DocsDialog onClose={() => setDocsOpen(false)} />}
      {insightsOpen && <InsightsDialog onClose={() => setInsightsOpen(false)} />}
    </div>
  )
}
