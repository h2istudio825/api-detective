# Changelog

## 0.1.0

First public release.

- Live request capture in a custom DevTools panel
- Request details: Overview, Headers, Payload, Response, Timing
- JSON explorer with search and copy
- Filters by method, status and URL
- Response analyzer: failed, empty, malformed, slow and large responses
- Redaction of tokens, cookies and passwords before display or export
- JSON and HAR export
- Copy as cURL
- Response comparison (JSON diff)
- API documentation generator (Markdown)
- Schema detection (TypeScript and JSON Schema)
- Resizable layout, keyboard navigation and saved settings

## 0.2.0

- Performance insights dialog

## Unreleased — WL Network

- Renamed the DevTools panel to WL Network and added configurable DEV, TEST and PROD origins.
- Filter requests before storing them. Capture metadata for POST `/gl/api` and optionally inspect GET and POST `/mini/` calls.
- Show the service, command, AppID, business parameters, trace ID and business errors alongside HTTP status.
- Add filters for business failures, unknown results and slow requests.
- Redact sensitive fields before display and export, and remove the cache of raw network entries.
- Add an offline preview with synthetic requests and automated tests for WL capture and parsing.
