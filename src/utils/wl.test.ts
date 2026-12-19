import { beforeEach, describe, expect, it, vi } from 'vitest'
import { capture } from '../panel/useNetworkCapture'
import { useStore } from '../panel/store'
import type { HarEntry } from '../types'
import { DEFAULT_FILTERS, filterRequests } from './filter'
import { buildHar, buildJsonExport } from './export'
import { DEFAULT_SETTINGS, sanitizeSettings } from './settings'
import { businessQuery, DEFAULT_SCOPE, matchRoute, normalizeScope, paramText } from './wl'

const origin = 'https://luckyfizz.com'
const get = origin + '/mini/_gizW/front?_func=NA.GetFrontCfgV2&lang=1&token=sensitive&keys=ReportConfig&tags='
function fixture(url = get, method = 'GET', result = '{"_param":{},"trace":"trace-12"}'): HarEntry {
  return {
    startedDateTime: new Date().toISOString(), time: 34, timings: {},
    request: { url, method, headers: [{ name: 'Cookie', value: 'sensitive' }], queryString: [] },
    response: { status: 200, statusText: 'OK', headers: [], content: { mimeType: 'application/json' } },
    getContent: vi.fn((callback) => callback(result, '')),
  }
}

const rows = () => useStore.getState().requests
beforeEach(() => {
  useStore.getState().clear()
  useStore.getState().applySettings(DEFAULT_SETTINGS)
})

describe('WL capture scope', () => {
  it.each([
    ['https://luckyfizz.com.evil.test/mini/_gizW/front?_func=X', 'GET'],
    [get.replace('https:', 'http:'), 'GET'], [get.replace('.com/', '.com:8888/'), 'GET'],
    [get.replace('/mini/', '/other/mini/'), 'GET'], [get.split('?')[0], 'GET'],
    [get, 'OPTIONS'], [origin + '/gl/api', 'GET'], [origin + '/gl/api/sub', 'POST'],
    ['invalid', 'GET'], [origin + '/img.png', 'GET'],
  ])('ignores %s (%s) before reading any body', (url, method) => {
    const entry = fixture(url, method)
    capture(entry)
    expect(entry.getContent).not.toHaveBeenCalled()
    expect(rows()).toHaveLength(0)
  })
  it('supports exact DEV/TEST origins and rejects duplicate or wildcard domains', () => {
    const origins = { ...DEFAULT_SCOPE.origins, TEST: ['https://qa.example.test/'] }
    const scope = normalizeScope({ mini: true, origins })
    expect(matchRoute(get.replace(origin, 'https://qa.example.test'), 'GET', scope)?.env).toBe('TEST')
    expect(matchRoute(get.replace(origin, 'http://localhost:3000'), 'GET', scope)?.env).toBe('DEV')
    for (const invalid of [origin, 'https://*.test', 'https://%2A.test', 'https://a.test/xyz', 'https:a.test', 'https://a.test/a/..']) {
      expect(() => normalizeScope({ mini: true, origins: { ...origins, TEST: [invalid] } })).toThrow()
    }
    expect(sanitizeSettings({ scope: { origins: {} } }).scope.origins.PROD).toEqual([])
  })
  it('keeps credentials in encoded landing URLs out of the stored URL and exports', async () => {
    capture(fixture(get + '&landing=' + encodeURIComponent('https://a.test/?token=private-value')))
    await Promise.resolve()
    expect(JSON.stringify(rows())).not.toContain('private-value')
    expect(buildHar(rows())).not.toContain('private-value')
  })
  it('handles the GL-only switch without saving binary bodies', () => {
    useStore.getState().setScope({ ...DEFAULT_SCOPE, mini: false })
    capture(fixture())
    const e = fixture(origin + '/gl/api', 'POST')
    e.request.headers.push({ name: 'X-Aid', value: 'brand' })
    e.request.postData = { text: 'raw-gl-body', mimeType: 'application/octet-stream' }
    capture(e)
    expect(e.getContent).not.toHaveBeenCalled()
    expect(rows()).toHaveLength(1)
    expect(rows()[0].wl).toMatchObject({ appCode: 'brand', protocol: 'gl' })
    expect(rows()[0].requestBody).toBeNull()
    expect(rows()[0].wl?.code).toBeUndefined()
  })
  it('does not collect while paused or waiting for settings', () => {
    useStore.setState({settingsLoaded: false})
    capture(fixture())
    useStore.getState().applySettings({ ...DEFAULT_SETTINGS, recording: false })
    capture(fixture())
    expect(rows()).toHaveLength(0)
  })
})

describe('mini RPC', () => {
  it('decodes the client app code, GET params, implicit zero and trace before selection', async () => {
    capture(fixture())
    await Promise.resolve()
    const row = rows()[0]
    expect(row.wl).toMatchObject({ env:'PROD', appId: 20001, service:'front', command:'NA.GetFrontCfgV2', code:0, trace:'trace-12' })
    expect(businessQuery(row.queryParams)).toEqual([{name:'keys', value:'ReportConfig'}, {name:'tags',value:''}])
    expect(filterRequests(rows(), { ...DEFAULT_FILTERS, status:'success', search:'20001' })).toHaveLength(1)
  })
  it('flags a 200 business error and sanitizes capture, JSON and HAR', async () => {
    const e = fixture(get.replace('token=', '%74oken=').replace('front', 'loginV2').replace('GetFrontCfgV2','ReportPackVisit'),
      'POST','{"_errno":10023,"_errstr":"Invalid","_trace":"tr-err","_param":{"access_token":"sensitive"}}')
    e.request.postData = { text: JSON.stringify({_param:{ device:'sensitive', url:'https://example.org/?token=sensitive', ch:2 },_check:'1'}) }
    capture(e)
    await Promise.resolve()
    const row = rows()[0]
    expect(row.wl).toMatchObject({code:10023,message:'Invalid',trace:'tr-err'})
    expect(JSON.parse(paramText(row.requestBody)!)).toMatchObject({device:'[REDACTED]',ch:2})
    expect(filterRequests(rows(),{...DEFAULT_FILTERS,status:'business',search:'TR-ERR'})).toHaveLength(1)
    expect(filterRequests(rows(),{...DEFAULT_FILTERS,status:'failed'})).toHaveLength(1)
    for (const text of [JSON.stringify(rows()),buildJsonExport(rows()),buildHar(rows())]) expect(text).not.toContain('sensitive')
  })
  it.each(['{}','{"other":0}','{"_errno":"oops"}','{not JSON',''])('does not assume success from %s', async result => {
    capture(fixture(get,'GET',result))
    await Promise.resolve()
    expect(rows()[0].wl?.code).toBeUndefined()
  })
  it('ignores late callbacks after clearing and keeps HTTP errors distinct', async () => {
    const entry = fixture()
    let done!: Parameters<HarEntry['getContent']>[0]
    entry.getContent = callback => { done = callback }
    capture(entry)
    useStore.getState().clear()
    const second = fixture(get,'GET','{"_errno":0}')
    second.response.status = 502
    capture(second)
    done('{"_errno":42}', '')
    await Promise.resolve()
    expect(rows()).toHaveLength(1)
    expect(rows()[0].wl?.code).toBe(0)
    expect(filterRequests(rows(),{...DEFAULT_FILTERS,status:'success'})).toHaveLength(0)
    expect(filterRequests(rows(),{...DEFAULT_FILTERS,status:'failed'})).toHaveLength(1)
  })
})
