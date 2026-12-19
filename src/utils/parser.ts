import type { BodyState, CapturedRequest, HarEntry, Header, Timings } from '../types'
import type { WlInfo } from './wl'
import { redactHeaders, redactParams, redactText, redactUrl } from './redactor'

// Bodies longer than this are cut off to keep the UI fast.
const MAX_BODY_CHARS = 1_000_000

function limit(text: string) {
  return text.length > MAX_BODY_CHARS
    ? { text: text.slice(0, MAX_BODY_CHARS), truncated: true }
    : { text, truncated: false }
}

// Chrome uses -1 for "not applicable"
function normaliseTimings(t: Partial<Timings> | undefined): Timings {
  return {
    blocked: t?.blocked ?? -1,
    dns: t?.dns ?? -1,
    connect: t?.connect ?? -1,
    ssl: t?.ssl ?? -1,
    send: t?.send ?? -1,
    wait: t?.wait ?? -1,
    receive: t?.receive ?? -1,
  }
}

// Reads one response body from Chrome. Never throws: always resolves
// with a BodyState the UI can show.
export function readBody(entry: HarEntry): Promise<BodyState> {
  return new Promise((resolve) => {
    try {
      entry.getContent((content, encoding) => {
        if (content === null || content === undefined || content === '') {
          resolve({
            status: 'unavailable',
            reason:
              'No body available. The response may be empty, a redirect, or Chrome no longer has it.',
          })
          return
        }
        if (encoding === 'base64') {
          resolve({ status: 'unavailable', reason: 'Binary content (image, font, video...) is not shown.' })
          return
        }
        const redacted = redactText(content, entry.response.content?.mimeType ?? '')
        if (!redacted.isJson) {
          resolve({ status: 'unavailable', reason: 'Non-JSON response hidden.' })
          return
        }
        const limited = limit(redacted.text)
        resolve({
          status: 'ready',
          text: limited.text,
          isJson: redacted.isJson,
          truncated: limited.truncated,
        })
      })
    } catch {
      resolve({ status: 'unavailable', reason: 'Could not read the body.' })
    }
  })
}

// Converts Chrome's raw entry into our own redacted structure.
export function parseEntry(entry: HarEntry, wl: WlInfo): CapturedRequest {
  const id = crypto.randomUUID()
  const mime = entry.response.content?.mimeType ?? ''
  const size = entry.response.content?.size ?? 0
  const metadataOnly = wl.protocol === 'gl'
  const header = (headers: Header[], name: string) =>
    headers.find((h) => h.name.toLowerCase() === name)?.value
  const trace = header(entry.response.headers ?? [], 'x-trace-id') ||
    header(entry.response.headers ?? [], 'x-request-id')
  const appCode = metadataOnly ? header(entry.request.headers ?? [], 'x-aid') : wl.appCode
  const url = redactUrl(entry.request.url)
  let host = ''
  let path = url
  try {
    const u = new URL(url)
    host = u.host
    path = u.pathname + u.search
  } catch {
    // Keep the raw URL if it can't be parsed
  }

  const requestMimeType = entry.request.postData?.mimeType ?? ''
  const rawBody = metadataOnly ? undefined : entry.request.postData?.text
  let requestBody: CapturedRequest['requestBody'] = null
  if (rawBody) {
    const redacted = redactText(rawBody, requestMimeType)
    const limited = limit(redacted.isJson ? redacted.text : '[Non-JSON body hidden]')
    requestBody = { text: limited.text, isJson: redacted.isJson, truncated: limited.truncated }
  }

  return {
    id,
    wl: { ...wl, appCode, trace },
    url,
    host,
    path,
    method: entry.request.method,
    status: entry.response.status,
    statusText: entry.response.statusText ?? '',
    time: Math.round(entry.time),
    startedAt: entry.startedDateTime,
    requestHeaders: redactHeaders(entry.request.headers ?? []),
    responseHeaders: redactHeaders(entry.response.headers ?? []),
    queryParams: redactParams(Array.from(new URL(entry.request.url).searchParams, ([name, value]) => ({ name, value }))),
    requestBody,
    requestMimeType,
    responseMimeType: mime,
    responseSize: size,
    timings: normaliseTimings(entry.timings),
    body: metadataOnly
      ? { status: 'unavailable', reason: 'GL · Metadata only. Binary payloads are not read.' }
      : { status: 'loading' },
  }
}
