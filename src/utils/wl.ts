import type { BodyState, CapturedRequest, Header } from '../types'

export const ENVIRONMENTS = ['DEV', 'TEST', 'PROD'] as const
type Environment = typeof ENVIRONMENTS[number]
export interface Scope {
  mini: boolean
  origins: Record<Environment, string[]>
}
export const DEFAULT_SCOPE: Scope = {
  mini: true,
  origins: {
    DEV: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    TEST: [],
    PROD: ['https://luckyfizz.com'],
  },
}

export function normalizeScope(scope: Scope): Scope {
  const origins: Scope['origins'] = { DEV: [], TEST: [], PROD: [] }
  const seen = new Set<string>()
  for (const env of ENVIRONMENTS) {
    for (const input of scope.origins[env]) {
      // Chrome can serialize '*' as '%2A'. Validate the supplied origin before normalization.
      if (typeof input !== 'string' || !/^https?:\/\/[^\s/?#@*%\\]+\/?$/i.test(input)) {
        throw new Error('Expected an exact HTTP(S) origin')
      }
      const u = new URL(input)
      if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password ||
          u.pathname !== '/' || u.search || u.hash || u.hostname.includes('*') || seen.has(u.origin)) {
        throw new Error('Invalid or duplicate origin')
      }
      seen.add(u.origin)
      origins[env].push(u.origin)
    }
  }
  return { mini: scope.mini === true, origins }
}

export interface WlInfo {
  env: Environment
  protocol: 'mini' | 'gl'
  service: string
  command: string
  appCode?: string
  appId?: number
  trace?: string
  code?: number
  message?: string
}

// Reverse the 26-character dictionary used by Next's encodeAppid.
function appId(code: string) {
  let value = 0
  for (const char of code) {
    const index = 'fgHijUvWXAbcdEyzKLMnOpqRst'.indexOf(char)
    if (index < 0) return undefined
    value = value * 26 + index
  }
  return value || undefined
}

export function matchRoute(raw: string, method: string, scope: Scope): WlInfo | null {
  let url: URL
  try { url = new URL(raw) } catch { return null }
  const env = ENVIRONMENTS.find((key) => scope.origins[key].includes(url.origin))
  if (!env || url.username || url.password) return null
  if (url.pathname === '/gl/api' && method === 'POST') {
    return { env, protocol: 'gl', service: 'gl', command: '/gl/api' }
  }
  if (!scope.mini || (method !== 'GET' && method !== 'POST')) return null
  const route = /^\/mini\/_([A-Za-z]{1,5})\/([\w-]+)(?:\/\d+)?\/?$/.exec(url.pathname)
  const command = url.searchParams.get('_func')?.trim()
  if (!route || !command) return null
  return { env, protocol: 'mini', service: route[2], command, appCode: route[1], appId: appId(route[1]) }
}

export function responseInfo(info: WlInfo, body: BodyState): WlInfo {
  if (info.protocol !== 'mini' || body.status !== 'ready' || !body.isJson || body.truncated) return info
  let obj: Record<string, unknown>
  try { obj = JSON.parse(body.text) } catch { return info }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return info
  const trace = [obj.trace, obj._trace].find((v): v is string => typeof v === 'string' && !!v)
  const message = typeof obj._errstr === 'string' ? obj._errstr : undefined
  // conn omits zero _errno. Never infer success from a bare HTTP 200 or arbitrary JSON.
  const raw = obj._errno
  let code: number | undefined
  if ((typeof raw === 'number' || (typeof raw === 'string' && /^-?\d+$/.test(raw))) &&
      Number.isSafeInteger(Number(raw))) code = Number(raw)
  else if (raw === undefined && !message && ('_param' in obj || obj._func === info.command)) code = 0
  return { ...info, trace: trace ?? info.trace, code, message }
}

export function hasBusinessError(info?: WlInfo) {
  return info?.code !== undefined && info.code !== 0
}

const COMMON = new Set(['_func', '_check', '_filters', 'token', 'lang', 'os', 'at', 'cp', 'm', 'v', 'apiv', 'proj', 'adtp', 'adid', 'adex'])
export function businessQuery(params: Header[]) {
  return params.filter(({ name }) => !COMMON.has(name))
}

// Extract only from the already redacted view, retaining the full envelope for inspection.
export function paramText(body: CapturedRequest['requestBody'] | BodyState) {
  if (!body || !('text' in body) || !body.isJson || body.truncated) return
  try {
    const value = JSON.parse(body.text)
    if (value && Object.hasOwn(value, '_param')) return JSON.stringify(value._param, null, 2)
  } catch { return }
}
