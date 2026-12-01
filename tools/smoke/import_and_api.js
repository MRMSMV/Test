// 1) Черновик v53 подхватывается v55 (тот же origin, новая БД v55).
// 2) v55 работает без папки assets/ рядом (потолок и 4-я стена встроены).
// 3) Фасад api: добавление, замена, перемещение грузика, цвет лент, удаление, события.
//   node tools/smoke/import_and_api.js <папка> <vendor-node_modules> <старая.html> <новая.html>
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const [,,dir,vendor,OLD='v53.html',NEW='v55.html']=process.argv;
const TYPES={'.html':'text/html','.webp':'image/webp','.mjs':'text/javascript','.js':'text/javascript'};
const server=http.createServer((q,r)=>{const p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':TYPES[path.extname(p)]||'application/octet-stream'});r.end(d)})});
const CDN={'three@0.164.1':'three/build/three.module.js','rapier3d-compat@0.21.0':'@dimforge/rapier3d-compat/dist/rapier.mjs'};
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:390,height:844}});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>{const k=Object.keys(CDN).find(k=>r.request().url().includes(k));return k?r.fulfill({path:path.join(vendor,CDN[k]),contentType:'text/javascript'}):r.abort()});
 const page=await ctx.newPage();const errors=[],missing=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('response',r=>{if(r.status()===404)missing.push(r.url())});
 const ready=async()=>{await page.waitForFunction(()=>window.__candyMultiDiagnostics&&window.__candyMultiDiagnostics().ready,null,{timeout:240000});await page.waitForTimeout(1500)};
 const sum=()=>page.evaluate(()=>{const d=window.__candyMultiDiagnostics();return d.fountains.map(f=>f.type+':'+f.products[0]?.kind+(f.products[0]?.digit??''))});
 const res={};
 await page.goto(base+OLD,{timeout:180000,waitUntil:'domcontentloaded'});await ready();
 await page.evaluate(()=>{document.getElementById('presetSelect').value='13';document.getElementById('addFountain').click()});await page.waitForTimeout(1500);
 await page.evaluate(()=>document.getElementById('saveDraft').click());await page.waitForTimeout(1500);res.oldSaved=await sum();console.error('старая сохранена',res.oldSaved);
 await page.goto(base+NEW,{timeout:180000,waitUntil:'domcontentloaded'});await ready();res.newImported=await sum();console.error('новая загружена',res.newImported);
 res.missing404=missing;
 console.error('api…');res.api=await page.evaluate(async()=>{const api=window.__candyApi,log=[];const off=api.on('change',()=>log.push('change'));
  const n0=api.fountains().length;const f=await api.addFountain(7,{baseSize:30});const n1=api.fountains().length;
  const top=f.balloons[0];const ok=await api.replaceProduct(top.id,{kind:'foilStar',sizeCm:42},top.color);
  await new Promise(r=>setTimeout(r,2500));
  api.moveWeight(f.weight.id,1.0,1.0);await new Promise(r=>setTimeout(r,2500));const w=f.weight.body.translation();
  api.setRibbonStyle(f.id,'gold');api.removeFountain(f.id);off();
  return {added:n1-n0,replaced:ok,topKind:top.product?.kind,weightMoved:Math.hypot(w.x-1,w.z-1)<.05,ribbon:f.ribbonStyle,removed:api.fountains().length===n0,changeEvents:log.length>0}});
 res.errors=errors;console.log(JSON.stringify(res,null,1));await browser.close();server.close()})().catch(e=>{console.error(e);process.exit(1)});
