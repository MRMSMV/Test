// AR на Android (v66.8) в эмуляции Pixel 7: Chrome с WebXR (заглушка navigator.xr) — модель GLB открывается в model-viewer;
// Chrome без ARCore — понятное сообщение; Telegram (WebView) — «Открыть в Chrome» и ссылка ?s=… с той же композицией.
//   node tools/smoke/android-ar.js <папка> <vendor-node_modules> <model-viewer.min.js> <файл.html>   (ONLY=chrome|telegram — часть)
// Настоящий AR (камера, ARCore) здесь не проверить — только на телефоне.
const {chromium,devices}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const [,,dir,vendor,mv,name]=process.argv;
const server=http.createServer((q,r)=>{const p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':/\.m?js$/.test(p)?'text/javascript':p.endsWith('.webp')?'image/webp':'application/octet-stream'});r.end(d)})});
const CDN={'three@0.164.1/':'three/','rapier3d-compat@0.21.0':'@dimforge/rapier3d-compat/dist/rapier.mjs'};
const UA={chrome:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
 telegram:'Mozilla/5.0 (Linux; Android 14; Pixel 7; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.0.0 Mobile Safari/537.36 Telegram-Android/11.0.0'};
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const res={};
 for(const [label,ua,xr] of (process.env.ONLY==='chrome'?[['chrome-xr',UA.chrome,true],['chrome-noxr',UA.chrome,false]]:process.env.ONLY?[['telegram',UA.telegram,false]]:[['chrome-xr',UA.chrome,true],['chrome-noxr',UA.chrome,false],['telegram',UA.telegram,false]])){
  const ctx=await b.newContext({...devices['Pixel 7'],userAgent:ua});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>{const u=r.request().url();if(u.includes('@google/model-viewer'))return r.fulfill({path:mv,contentType:'text/javascript'});
   const k=Object.keys(CDN).find(k=>u.includes(k));if(!k)return r.abort();let p=CDN[k].endsWith('/')?path.join(vendor,CDN[k],u.split(k)[1]):path.join(vendor,CDN[k]);return r.fulfill({path:p,contentType:'text/javascript'})});
  await ctx.addInitScript(xr=>{Object.defineProperty(navigator,'xr',{value:{isSessionSupported:async m=>xr&&m==='immersive-ar',requestSession:async()=>{throw new Error('no xr in test')},addEventListener(){},removeEventListener(){}},configurable:true})},xr);
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});p.setDefaultTimeout(0);
  await p.goto(`http://127.0.0.1:${port}/${name}`,{timeout:180000,waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__candyApi&&window.__candyApi.isReady()&&window.__candyApi.scene().length>0&&!document.body.classList.contains('cs-intro'),null,{timeout:240000});await p.waitForTimeout(2000);
  await p.evaluate(()=>document.querySelector('.cs-ar')?.click()||document.querySelector('[data-act="ar"]')?.click());
  // если кнопки AR нет в капсуле — развернуть шторку
  const t0=Date.now();let toast='';
  for(let i=0;i<120;i++){await p.waitForTimeout(500);toast=await p.evaluate(()=>[...document.querySelectorAll('.cs-toast,[class*=toast]')].map(e=>e.textContent).join(' | '));if(/готова|Chrome|не умеет/.test(toast))break}
  const r={toast,ms:Date.now()-t0,errs};
  if(label==='chrome-xr'){r.mv=await p.evaluate(()=>{const m=document.querySelector('model-viewer.cs-mv');return m?{loaded:m.loaded,src:m.src.slice(0,5),canAR:m.canActivateAR,box:m.getDimensions?(()=>{const d=m.getDimensions();return [d.x,d.y,d.z].map(v=>+v.toFixed(3))})():null}:null});
   r.size=await p.evaluate(async()=>{const {size,bytes}=await window.__candyApi.exportGLB();return {size,bytes}})}
  if(label==='telegram'){const btn=await p.$('text=Открыть в Chrome');r.btn=!!btn;
   r.url=await p.evaluate(()=>window.__candyApi.shareUrl({ar:true,query:true}));
   // открыть «как Chrome» эту ссылку: композиция и подсветка AR
   r.orig=await p.evaluate(()=>JSON.stringify(window.__candyApi.snapshot().fountains.map(f=>f.products)));await p.close({runBeforeUnload:false});const u=r.url.replace(/^https?:\/\/[^/]+/,`http://127.0.0.1:${port}`);const p2=await ctx.newPage();const e2=[];p2.on('pageerror',e=>e2.push(e.message));p2.on('console',m=>e2.push(m.type()+': '+m.text().slice(0,200)));r.u=u.slice(0,120);console.log('REOPEN',u.slice(0,150));await p2.goto(u,{timeout:180000,waitUntil:'domcontentloaded'});
   try{await p2.waitForFunction(()=>window.__candyApi&&window.__candyApi.isReady()&&!document.body.classList.contains('cs-intro'),null,{timeout:120000})}catch(e){console.log('E2',JSON.stringify(e2.slice(-15)),await p2.evaluate(()=>({href:location.href,api:!!window.__candyApi,ready:window.__candyApi?.isReady?.(),intro:document.body.className})))};await p2.waitForTimeout(3000);
   r.reopened=await p2.evaluate(()=>({href:location.href,scene:window.__candyApi.scene().length,pulse:!!document.querySelector('.cs-ar.pulse'),same:JSON.stringify(window.__candyApi.snapshot().fountains.map(f=>f.products))}));
   r.sameScene=r.reopened.same===r.orig;await p2.close({runBeforeUnload:false})}
  if(!p.isClosed())await p.close({runBeforeUnload:false});res[label]=r;console.log(label,JSON.stringify(r).slice(0,700));await ctx.close().catch(()=>{})}
 console.log(JSON.stringify(res,null,1));await b.close();server.close()})().catch(e=>{console.error(e);process.exit(1)});
