import { DEFAULT_FILTERS, STATUS_FILTERS, type Filters } from './filter'
import { DEFAULT_SCOPE, normalizeScope, type Scope } from './wl'

export interface Settings {
  filters: Filters
  sidebarWidth: number
  recording: boolean
  scope: Scope
}

export const DEFAULT_SETTINGS: Settings = {
  filters: DEFAULT_FILTERS,
  sidebarWidth: 54,
  recording: true,
  scope: DEFAULT_SCOPE,
}

const KEY = 'wl-network-settings'

export function sanitizeSettings(raw: unknown): Settings {
  const r = (raw ?? {}) as Partial<Settings>
  const f = r.filters
  let scope = DEFAULT_SCOPE
  if (r.scope !== undefined) {
    try { scope = normalizeScope(r.scope) } catch {
      scope = { mini: false, origins: { DEV: [], TEST: [], PROD: [] } }
    }
  }
  return {
    scope,
    filters: {
      methods: Array.isArray(f?.methods) ? f.methods.filter((m) => typeof m === 'string') : [],
      status: f && STATUS_FILTERS.includes(f.status) ? f.status : 'all',
      search: '', // A search may include a trace ID. Keep it in the current panel only.
    },
    sidebarWidth: typeof r.sidebarWidth === 'number' ? Math.min(70, Math.max(20, r.sidebarWidth)) : DEFAULT_SETTINGS.sidebarWidth,
    recording: typeof r.recording === 'boolean' ? r.recording : true,
  }
}

export async function loadSettings(): Promise<Settings> {
  try {
    const data = await chrome.storage.local.get(KEY)
    return sanitizeSettings(data[KEY])
  } catch {
    console.warn('WL Network could not load settings. Recording paused.')
    return { ...DEFAULT_SETTINGS, recording: false }
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.local.set({ [KEY]: { ...settings, filters: { ...settings.filters, search: '' } } })
}
