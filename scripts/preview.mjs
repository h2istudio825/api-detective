// Offline demo only. Inline the built UI with a synthetic DevTools event source.
// No sample records, mocks or preview JS ship in the extension.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'

function fixtures() {
  const origins = { DEV:['http://localhost:3000'], TEST:['https://qa.example.test'], PROD:['https://luckyfizz.com'] }
  const requests = [
    ['front','NA.GetFrontCfgV2',32,2219,'PROD',0],
    ['loginV2','NA.ReportPackVisit',58,128,'PROD',0],
    ['front','NA.GetGameList',243,28390,'TEST',0],
    ['front','GetUserInfo',125,3912,'PROD',0],
    ['activity','GetActivityList',87,352,'TEST',10023],
    ['front','GetUserPointV2',190,650,'DEV',0],
    ['front','NA.GetFrontCfgV2',1108,4609,'TEST',0],
    ['front','NA.GetSysConfigV2',102,2114,'TEST',0],
    ['loginV2','NA.ReportPackVisit',47,153,'DEV',0],
    ['front','NA.GetActivityConfig',284,15203,'PROD',0],
    ['gl','/gl/api',74,923,'TEST',null],
    ['front','NA.GetPageV3',69,14250,'PROD',0],
  ]
  const prefs = { 'wl-network-settings': {scope:{origins,mini:true}} }
  let listener
  const publish = () => {
    requests.forEach(([service,command,time,size,env,code], i) => {
      const gl = service === 'gl'
      const get = command.startsWith('NA.Get')
      const mimeType = gl ? 'application/octet-stream' : 'application/json'
      const url = origins[env][0] + (gl ? '/gl/api' :
        '/mini/_gizW/' + service + '?_func=' + command + '&lang=1&token=pass&os=1&at=0&cp=-1&apiv=1&proj=x' +
        (get ? '&v=1797681903&keys=' + (i===0 ? 'ReportConfig' : 'GameConfig') + '&tags=' : '&m=1797694236072'))
      const param = service === 'loginV2' ? {url:'https://example.test/?ch=10001',ua:'Demo Browser',device:'example'} : {page:1}
      listener({
        startedDateTime:new Date(Date.UTC(2026,11,19,8,18,20+i)).toISOString(),time,
        request:{method:get?'GET':'POST',url,headers:[{name:'Content-Type',value:mimeType}, ...(gl?[{name:'X-Aid',value:'sample'}]:[])],
          postData:get?undefined:{mimeType,text:gl?'':JSON.stringify({_param:param,_check:'sample'})}},
        response:{status:200,statusText:'OK',headers:[{name:'Content-Type',value:mimeType}],content:{mimeType,size}},
        timings:{blocked:1,dns:-1,connect:-1,send:2,wait:time-8,receive:5},
        getContent:cb=>cb(JSON.stringify({_mod:service,_func:command,
          trace:'demo-41fc33a1-0' + (10+i),_errno:code,
          ...(code ? {_errstr:'当前活动暂未开放'} : {_param:i===0 ? {list:[{key:'ReportConfig', data:{enabled:true, sampleRate:0.3}}]} : {ok:true}})}),'')
      })
    })
  }
  window.chrome ??= {}
  window.chrome.storage = {local:{ get:async()=>prefs, set:async data=>Object.assign(prefs,data) }}
  window.chrome.devtools = {network:{onRequestFinished:{
    addListener(fn) {listener=fn}, removeListener() { listener=undefined }
  }}}
  const observer = new MutationObserver(() => {
    if (!listener || !document.querySelector('.rec:enabled')) return
    observer.disconnect()
    document.querySelector('.brand').append(' · DEMO')
    publish()
    requestAnimationFrame(()=>document.querySelector('.rpc-row')?.click())
  })
  observer.observe(document.body,{childList:true,subtree:true,attributes:true})
}

const asset = (ext) => {
  const name = readdirSync('dist/assets').find(f=>f.startsWith('panel-') && f.endsWith(ext))
  return readFileSync('dist/assets/'+name,'utf8')
}
const js = asset('.js').replace(/^import"\.\/modulepreload-polyfill-.*?";/, '')
if (!process.argv[2]) mkdirSync('dist-ssr', {recursive:true})
writeFileSync(process.argv[2] || 'dist-ssr/preview.html',
  '<!doctype html><html class="dark"><meta charset="utf-8"><title>WL Network · DEMO</title><style>' +
  asset('.css') + '</style><body><div id="root"></div><script>(' + fixtures.toString() +
  ')()</script><script type="module">' + js.replaceAll('</script', '<\\/script') + '</script></body></html>')
