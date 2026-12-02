// Smoke-прогон конструктора в Chromium: тот же сценарий для разных сборок,
// результат — JSON для сравнения. Three.js/Rapier берутся из локального
// vendor-каталога (CDN подменяется), страница отдаётся локальным HTTP-сервером.
//   node tools/smoke/smoke.js <файл.html> <vendor-node_modules> [out.json]
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const [,,file,vendor,out]=process.argv;
const root=path.resolve(path.dirname(file)),page_name=path.basename(file);
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp','.wasm':'application/wasm','.json':'application/json'};
const server=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':TYPES[path.extname(p)]||'application/octet-stream'});r.end(d)})});
const CDN={'three@0.164.1/build/three.module.js':'three/build/three.module.js','@dimforge/rapier3d-compat@0.21.0/dist/rapier.mjs':'@dimforge/rapier3d-compat/rapier.mjs'};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/${page_name}`;
 const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:390,height:844}});
 await ctx.route('https://cdn.jsdelivr.net/**',async route=>{const u=route.request().url();const key=Object.keys(CDN).find(k=>u.includes(k));
  let p=key?path.join(vendor,CDN[key]):null;if(p&&!fs.existsSync(p))p=path.join(vendor,'@dimforge/rapier3d-compat/dist/rapier.mjs');
  if(!p)return route.abort();route.fulfill({path:p,contentType:'text/javascript'})});
 const page=await ctx.newPage();const errors=[];
 page.on('pageerror',e=>errors.push('pageerror: '+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
 const diag=()=>page.evaluate(()=>{const d=window.__candyMultiDiagnostics();return {ready:d.ready,fountains:d.fountains.map(f=>({type:f.type,balloons:f.balloons,products:f.products.map(p=>p&&[p.kind,p.sizeCm,p.digit??null].join(':'))})),total:d.totalBalloons,joints:d.totalJoints}});
 const waitReady=async()=>{await page.waitForFunction(()=>window.__candyMultiDiagnostics&&window.__candyMultiDiagnostics().ready,null,{timeout:240000});await page.waitForTimeout(1500)};
 const steps={};const t0=Date.now();
 await page.goto(url,{timeout:180000,waitUntil:'domcontentloaded'});await waitReady();steps.boot=await diag();
 const ui=async(fn)=>{await page.evaluate(()=>{const p=document.getElementById('labPanel');if(p)p.classList.add('open')});await fn();await page.waitForTimeout(1200)};
 await ui(async()=>{await page.evaluate(()=>{document.getElementById('presetSelect').value='11';document.getElementById('presetSelect').dispatchEvent(new Event('change'));document.getElementById('addFountain').click()})});steps.addFountain11=await diag();
 await ui(async()=>{await page.evaluate(()=>document.getElementById('addSingle').click())});await page.waitForTimeout(1500);steps.addSingle=await diag();
 await ui(async()=>{await page.evaluate(()=>{document.getElementById('ceilingCount').value='3';document.getElementById('addCeiling').click()})});await page.waitForTimeout(2500);steps.addCeiling3=await diag();
 await ui(async()=>{await page.evaluate(()=>{const fb=document.querySelector('[data-fountain-id]');fb&&fb.click();const k=document.getElementById('productKind');k.value='foilDigit';k.dispatchEvent(new Event('change'));const d=document.getElementById('productDigit');d.value='5';d.dispatchEvent(new Event('change'));document.getElementById('replaceBalloon').click()})});await page.waitForFunction(()=>window.__candyApi.snapshot().fountains[0]?.products?.[0]?.kind==='foilDigit',null,{timeout:15000}).catch(()=>{});await page.waitForTimeout(1500);steps.replaceTopDigit5=await diag();
 steps.editorStatus=await page.evaluate(()=>document.getElementById('editorStatus').textContent);
 await page.evaluate(()=>document.getElementById('saveDraft').click());await page.waitForTimeout(1500);steps.draftStatus=await page.evaluate(()=>document.getElementById('draftStatus').textContent.replace(/\d\d:\d\d:\d\d/,'ВРЕМЯ'));
 await page.reload({timeout:180000,waitUntil:'domcontentloaded'});await waitReady();steps.afterReload=await diag();
 steps.errors=errors;steps.seconds=Math.round((Date.now()-t0)/1000);
 const json=JSON.stringify(steps,null,1);if(out)fs.writeFileSync(out,json);console.log(json);
 await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
