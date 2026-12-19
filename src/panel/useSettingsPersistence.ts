import { useEffect } from 'react'
import { loadSettings, saveSettings } from '../utils/settings'
import { useStore } from './store'

// Loads saved settings once, then saves them whenever they change.
export function useSettingsPersistence() {
  useEffect(() => {
    let cancelled = false
    loadSettings().then((settings) => {
      if (!cancelled) useStore.getState().applySettings(settings)
    })

    let timer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = useStore.subscribe((s, prev) => {
      // Don't overwrite saved settings before they have been loaded.
      if (!s.settingsLoaded || !prev.settingsLoaded) return
      if (s.scope !== prev.scope) {
        clearTimeout(timer)
        return
      }
      if (
        s.filters.status === prev.filters.status && s.filters.methods === prev.filters.methods &&
        s.sidebarWidth === prev.sidebarWidth &&
        s.recording === prev.recording
      ) {
        return
      }
      // Wait until the user stops typing or dragging before saving.
      clearTimeout(timer)
      timer = setTimeout(() => {
        const { filters, sidebarWidth, recording, scope } = useStore.getState()
        saveSettings({ filters, sidebarWidth, recording, scope }).catch(() => console.warn('WL Network could not save preferences.'))
      }, 400)
    })

    return () => {
      cancelled = true
      clearTimeout(timer)
      unsubscribe()
    }
  }, [])
}