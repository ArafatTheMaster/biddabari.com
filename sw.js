// Premium Classroom service worker
// - পেজ (index.html): সবসময় network-first, তাই নতুন ভার্সন কখনো cache এ আটকে থাকে না; অফলাইনে cache থেকে খোলে
// - ?cv=... (আপডেট চেক): সরাসরি network
// - আইকন, Firebase, ফন্ট: cache থেকে দ্রুত, ব্যাকগ্রাউন্ডে রিফ্রেশ
const V='classroom-v1';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const CDN=['www.gstatic.com','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  const same=u.origin===location.origin;
  if(!same&&!CDN.includes(u.hostname))return;
  if(same&&u.searchParams.has('cv'))return;
  const isPage=r.mode==='navigate'||(same&&(u.pathname.endsWith('/')||u.pathname.endsWith('index.html')));
  if(same&&isPage){
    e.respondWith(fetch(new Request(r.url,{cache:'no-store'})).then(res=>{
      if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put('index.html',cp))}
      return res;
    }).catch(()=>caches.open(V).then(c=>c.match('index.html',{ignoreSearch:true})).then(h=>h||Response.error())));
    return;
  }
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:same});
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>null);
    if(hit){net.catch(()=>{});return hit}
    const res=await net;
    return res||Response.error();
  }));
});
