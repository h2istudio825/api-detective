import { useEffect } from 'react'
import type { HarEntry } from '../types'
import { parseEntry, readBody } from '../utils/parser'
import { matchRoute } from '../utils/wl'
import { useStore } from './store'

export function capture(entry: HarEntry) {
  const state = useStore.getState()
  if (!state.settingsLoaded || !state.recording) return
  const wl = matchRoute(entry.request.url, entry.request.method, state.scope)
  if (!wl) return
  const row = parseEntry(entry, wl)
  state.addRequest(row)
  if (row.body.status === 'loading') {
    // Preserve arrival order even when getContent callbacks finish out of order.
    void readBody(entry).then((body) => state.setBody(row.id, body))
  }
}

export function useNetworkCapture() {
  useEffect(() => {
    const handler = (entry: chrome.devtools.network.Request) => {
      try {
        capture(entry as unknown as HarEntry)
      } catch {
        console.warn('WL Network could not read this request.')
      }
    }
    chrome.devtools.network.onRequestFinished.addListener(handler)
    return () => chrome.devtools.network.onRequestFinished.removeListener(handler)
  }, [])
}
