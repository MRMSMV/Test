// Стенд физики: прогоняет опыты из src/app/engine/bench.js в Chromium и пишет JSON с результатами.
//   node tools/bench/physics.js <файл.html> <vendor-node_modules> <out.json> [опыт,опыт…] [секунд для endurance]
// Three.js/Rapier берутся из локального vendor-каталога (CDN подменяется), как в smoke-тестах.
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const [,,file,vendor,out,only,seconds]=process.argv;
const root=path.resolve(path.dirname(file)),page_name=path.basename(file);
const TYPES={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp','.wasm':'application/wasm','.json':'application/json'};
const server=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':TYPES[path.extname(p)]||'application/octet-stream'});r.end(d)})});
const CDN={'three@0.164.1/build/three.module.js':'three/build/three.module.js','@dimforge/rapier3d-compat@0.21.0/dist/rapier.mjs':'@dimforge/rapier3d-compat/rapier.mjs'};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/${page_name}?lab${process.env.BENCH_QUERY||''}`; /* BENCH_QUERY='&ropeDamp=1' — подбор параметров */
 const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:640,height:480}});
 await ctx.route('https://cdn.jsdelivr.net/**',async route=>{const u=route.request().url();const key=Object.keys(CDN).find(k=>u.includes(k));
  let p=key?path.join(vendor,CDN[key]):null;if(p&&!fs.existsSync(p))p=path.join(vendor,'@dimforge/rapier3d-compat/dist/rapier.mjs');
  if(!p)return route.abort();route.fulfill({path:p,contentType:'text/javascript'})});
 const page=await ctx.newPage();const errors=[];
 page.on('pageerror',e=>errors.push('pageerror: '+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
 await page.goto(url,{timeout:180000,waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__candyApi&&window.__candyApi.isReady(),null,{timeout:240000});await page.waitForTimeout(1500);
 const names=only?only.split(','):await page.evaluate(()=>window.__candyApi.benchExperiments());
 const result={file:page_name,startedAt:new Date().toISOString(),experiments:{}};
 for(const n of names){process.stdout.write('опыт '+n+' … ');const t0=Date.now();
  const r=await page.evaluate(([n,s])=>window.__candyApi.bench([n],{endurance:{seconds:s}}),[n,Number(seconds)||120]);
  Object.assign(result,{real:r.real,engine:r.engine,version:r.version});result.experiments[n]=r.experiments[n];
  console.log(r.experiments[n].error?'ОШИБКА '+r.experiments[n].error:'готово за '+Math.round((Date.now()-t0)/1000)+' с');
  fs.writeFileSync(out,JSON.stringify({...result,errors},null,1));
 }
 result.errors=errors;fs.writeFileSync(out,JSON.stringify(result,null,1));console.log('ошибок JS:',errors.length);
 await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
