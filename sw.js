const base=self.registration.scope,app='hs12:'+base+':',version=app+'0.12',pdf=new URL('Curvas_caracteristicas_KSB.pdf',base).href;
const shell=['./','manifest.webmanifest','hidro-192.png','hidro-512.png','hidro-180.png'].map(x=>new URL(x,base).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const store=await caches.open(version);
 await store.addAll(shell.map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(app)&&k!==version)await caches.delete(k);
 await self.clients.claim()
})()));
async function document12(req){
 const c=await caches.open(version);
 try{
 const r=await fetch(req,{cache:'no-cache',signal:AbortSignal.timeout(5000)});
 if(r.ok&&r.headers.get('Content-Type')?.includes('text/html')&&!r.redirected){
 const copy=r.clone();try{await c.put(base,copy)}catch{}return r
 }
 return (await c.match(base))||r
 }catch{return (await c.match(base))||Response.error()}
}
async function readPDF(req){
 const res=await (await caches.open('ksb:'+base)).match(pdf);
 if(!res)return fetch(req);
 const range=req.headers.get('range');
 if(!range)return res;
 const a=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!a)return res;
 const file=await res.blob(),n=file.size,start=a[1]?+a[1]:Math.max(0,n-Number(a[2])),end=a[1]&&a[2]?Math.min(n-1,+a[2]):n-1;
 if(start>=n||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
 return new Response(file.slice(start,end+1),{status:206,headers:{'Content-Type':'application/pdf','Content-Length':String(end-start+1),'Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+n}})
}
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);if(req.method!=='GET'||!u.href.startsWith(base))return;
 u.search='';u.hash='';
 if(u.href===pdf)e.respondWith(readPDF(req));
 else if((u.href===base||u.href===base+'index.html')&&req.mode==='navigate')e.respondWith(document12(req));
 else if(shell.includes(u.href))e.respondWith(caches.open(version).then(async c=>(await c.match(u.href))||fetch(req)))
})
