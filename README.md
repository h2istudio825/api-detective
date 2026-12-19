# WL Network

基于 [API Detective](https://github.com/OmkarMadchetti5758/api-detective) 的 Chrome DevTools 面板。在本地识别 WL 的请求和业务状态，无需改动 conn 或前端 SDK。

## 在 Chrome 中试用

1. 已有构建包时，解压到固定目录。使用源码时，建议使用 Node.js 24，在项目根目录运行 `npm ci` 和 `npm run build`。
2. 打开 `chrome://extensions/`，开启开发者模式。选择「加载已解压的扩展程序」，指向包含 `manifest.json` 的目录，源码构建时选 `dist/`。
3. 在目标页面重新打开 DevTools，选择 **WL Network**。在「采集范围」中核对 **API 请求的来源**，然后刷新目标页面。保存新范围会清空当前列表。
4. 试试搜索 `GetFrontCfgV2` 或 `ReportPackVisit`。点击记录查看详情，按 ↑ 和 ↓ 切换，按 Esc 收起。

想先离线体验，可在构建后运行 `node scripts/preview.mjs`，打开 `dist-ssr/preview.html`。预览只使用模拟数据，刷新即可重置。模拟接口和调试代码不会打入扩展。

## 采集范围

| 环境 | 默认 API 来源 |
| --- | --- |
| DEV | `http://localhost:3000`、`http://127.0.0.1:3000` |
| TEST | 留空，按需填写 |
| PROD | `https://luckyfizz.com` |

按协议、主机和端口精确匹配。每行一个来源，不填路径或通配符。扩展通过 DevTools 接收当前标签页已完成的网络事件，先过滤再读取响应和存入列表。

- 默认兼容 GET 和 POST 的 `/mini/_<App编码>/<服务>`，需有 `_func`。例如 `/mini/_gizW/front?_func=NA.GetFrontCfgV2&keys=ReportConfig` 对应 AppID 20001。详情显示完整方法名、GET 业务参数、POST 和响应的 `_param`、Trace ID 和业务错误。
- HTTP 和业务状态独立显示。非零 `_errno` 计入失败。省略 `_errno` 时，只有识别到 `_param` 或匹配的 `_func` 且无错误信息才推断为 0。空响应、截断响应和未识别的内容显示未知。
- POST `/gl/api` 仅显示元数据，跳过请求体和响应体。关闭「兼容 /mini/」即可只观察这个入口。当前版本没有解密功能。
- 仅在面板加载后采集，保留最近 1000 条。正文展示上限为格式化后 100 万字符。配置存入 Chrome 本地扩展存储，列表和搜索词不会自动持久化。
- Cookie、Token、设备标识等常见敏感字段按名称脱敏。复制的 cURL 也使用脱敏值。未识别的字段仍可能含有隐私信息，分享导出文件前请复核。

## 开发验证

```sh
npm run lint
npm test
npm run build
npm run check-version
npm run check-dist
```

修改源码后重新构建，在扩展管理页重新加载插件，再重新打开 DevTools。

## Tech stack

React, TypeScript, Vite, Tailwind CSS, Zustand, Chrome Manifest V3, Vitest.

## Project structure

```
src/
  devtools/    Registers the DevTools panel
  panel/       React UI (list, details, tabs, filters)
  utils/       Redactor, parser, analyzer, filters, export, settings
public/        manifest.json and icons
```

## License

MIT. See [LICENSE](LICENSE).
