export function platformWorker(prefix: string, baseLibVersion = '3.18.2', h5Origin = '') {
  return `const prefix=${JSON.stringify(prefix)},baseLibVersion=${JSON.stringify(baseLibVersion)},h5Origin=${JSON.stringify(h5Origin)};
self.addEventListener('install', e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e=>e.waitUntil((async()=>{await caches.delete('wxa-platform-baselibs-v1');await self.clients.claim();})()));
self.addEventListener('fetch', event=>{
 const request=event.request,url=new URL(request.url);
 if(url.origin===self.location.origin){
  const device=prefix.match(/^\\/__devices__\\/([^/]+)/)[1];
  const old=url.pathname.match(/^\\/__devices__\\/([^/]+)\\/session\\/[^/]+(\\/.*)$/);
  if(old&&old[1]!==device){event.respondWith(Promise.resolve(new Response('禁止跨设备请求',{status:403})));return;}
  if(old&&!url.pathname.startsWith(prefix+'/')){event.respondWith(fetch(new Request(prefix+old[2]+url.search,request)));return;}
  if(!url.pathname.startsWith(prefix+'/')){if(url.pathname.startsWith('/api/platform/')){event.respondWith(Promise.resolve(new Response('业务预览不能调用管理接口',{status:403})));return;}const target=prefix+url.pathname+url.search;event.respondWith(request.mode==='navigate'?Promise.resolve(Response.redirect(self.location.origin+target,307)):fetch(new Request(target,request)));return;}
  if(request.method==='GET'&&url.pathname.startsWith(prefix+'/__baselib__/')){event.respondWith((async()=>{let cache;try{cache=await caches.open('wxa-platform-baselibs-private-sources-v2');const key=new Request(self.location.origin+'/__platform_static__/baselib/'+baseLibVersion+url.pathname.slice((prefix+'/__baselib__').length));const saved=await cache.match(key);if(saved){const headers=new Headers(saved.headers);if(headers.has('SourceMap')){const map=new URL(request.url);map.search='';map.pathname+='.map';headers.set('SourceMap',map.href);}return new Response(saved.body,{status:saved.status,headers});}const response=await fetch(request,{cache:'reload'});if(response.ok)await cache.put(key,response.clone());return response;}catch{return fetch(request,{cache:'reload'});}})());return;}
  if(request.destination==='script'&&url.pathname.includes('/__wxa__/proxy/')){const headers=new Headers(request.headers);headers.set('x-wxa-resource-destination','script');if(request.integrity)headers.set('x-wxa-resource-integrity','1');event.respondWith(fetch(new Request(request,{headers})));return;}
  const mockId=request.headers.get('x-wxa-mock-id');
  if(mockId&&url.pathname.includes('/__wxa__/mock/')){event.respondWith((async()=>{const client=await self.clients.get(event.clientId);if(!client)return Response.error();const reply=await new Promise(resolve=>{const channel=new MessageChannel();const timer=setTimeout(()=>{channel.port1.close();resolve(null)},10000);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data)};client.postMessage({type:'wxa-mock-response',id:mockId},[channel.port2]);});if(!reply)return Response.error();return new Response([204,205,304].includes(reply.statusCode)?null:reply.body,{status:reply.statusCode,headers:reply.header});})());return;}
  return;
 }
 if(!['http:','https:'].includes(url.protocol))return;
 if(url.origin===(h5Origin||self.location.origin.replace('://wxa-','://wxa-h5-').replace('.localhost','.'+prefix.split('/session/')[1].replace(/-/g,'')+'.localhost'))&&url.pathname.startsWith(prefix+'/__h5__/'))return;
 if(request.mode==='navigate'){event.respondWith(Promise.resolve(new Response('设备预览不允许打开未接管的外部网页',{status:403})));return;}
 event.respondWith((async()=>{
  const headers=new Headers();for(const key of ['range','if-range','accept','content-type']){const value=request.headers.get(key);if(value)headers.set(key,value)}
  headers.set('x-wxa-resource-destination',request.destination);if(request.integrity)headers.set('x-wxa-resource-integrity','1');
  const response=await fetch(prefix+'/__platform__/resource?url='+encodeURIComponent(url.href),{method:request.method,headers,body:['GET','HEAD'].includes(request.method)?undefined:await request.arrayBuffer(),credentials:'same-origin',redirect:'error'});
  const out=new Headers(response.headers);out.delete('content-security-policy');return new Response(response.body,{status:response.status,statusText:response.statusText,headers:out});
 })().catch(()=>Response.error()));
});`;
}
