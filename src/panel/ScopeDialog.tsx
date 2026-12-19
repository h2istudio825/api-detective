import { useEffect, useRef, useState } from 'react'
import { ENVIRONMENTS, normalizeScope } from '../utils/wl'
import { useStore } from './store'
import { saveSettings } from '../utils/settings'

export default function ScopeDialog({ close }: { close: () => void }) {
  const scope = useStore((s) => s.scope)
  const ref = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  async function submit(form: FormData) {
    const origins = { ...scope.origins }
    for (const env of ENVIRONMENTS) {
      origins[env] = String(form.get(env)).split(/[\s,]+/).filter(Boolean)
    }
    let next
    try {
      next = normalizeScope({ origins, mini: form.has('mini') })
    } catch {
      setError('请填写完整的 http(s) 来源，不带路径、通配符或重复项。')
      return
    }
    const { filters, sidebarWidth, recording, setScope } = useStore.getState()
    try {
      await saveSettings({ filters, sidebarWidth, recording, scope: next })
      setScope(next)
      close()
    } catch {
      setError('无法保存设置，请检查 Chrome 扩展存储。')
    }
  }

  return <dialog ref={ref} onCancel={close} aria-label="采集范围" className="scope">
    <form onSubmit={e => { e.preventDefault(); void submit(new FormData(e.currentTarget)) }}>
      <h2>采集范围</h2>
      <p>按协议、域名和端口精确匹配。每行一个来源，留空停用该环境。</p>
      {ENVIRONMENTS.map(env => <label key={env} className="env-edit">
        <span>{env}</span>
        <textarea name={env} rows={2} placeholder="https://example.com" defaultValue={scope.origins[env].join('\n')} />
      </label>)}
      <label className="flex items-center gap-2">
        <input type="checkbox" name="mini" defaultChecked={scope.mini}/> 兼容 /mini/ · GET 和 POST
      </label>
      <p>始终记录 POST /gl/api 的元数据。保存后清空当前列表，刷新被调试页面即可重新采集。</p>
      {error && <div role="alert" className="text-red-300">{error}</div>}
      <footer className="flex justify-end gap-2">
        <button type="button" onClick={close}>取消</button>
        <button className="primary" type="submit">保存范围</button>
      </footer>
    </form>
  </dialog>
}
