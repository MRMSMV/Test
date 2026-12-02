// Сценарий нового интерфейса (v56+): касания, уровни, перекраска, грузик, каталог. Скриншоты телефон/компьютер.
//   node tools/smoke/ui2.js <файл.html> <vendor-node_modules> <папка для скриншотов>
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const [,,file,vendor,shots]=process.argv;fs.mkdirSync(shots,{recursive:true});
const root=path.resolve(path.dirname(file)),name=path.basename(file);
const server=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':/\.m?js$/.test(p)?'text/javascript':p.endsWith('.webp')?'image/webp':'application/octet-stream'});r.end(d)})});
const CDN={'three@0.164.1':'three/build/three.module.js','rapier3d-compat@0.21.0':'@dimforge/rapier3d-compat/dist/rapier.mjs'};
const ok=(c,m)=>{if(!c)throw Error('ПРОВАЛ: '+m);console.log('ok —',m)};
async function open(browser,viewport,dsf){const ctx=await browser.newContext({viewport,deviceScaleFactor:dsf,hasTouch:false});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>{const k=Object.keys(CDN).find(k=>r.request().url().includes(k));return k?r.fulfill({path:path.join(vendor,CDN[k]),contentType:'text/javascript'}):r.abort()});
 const page=await ctx.newPage();page.setDefaultTimeout(8000);current=page;page.errors=[];page.on('pageerror',e=>page.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')page.errors.push(m.text())});
 // Заставка: логотип по центру экрана; при уходе логотипа гаснет и надпись, и подпись «Студия воздушных шаров».
 await page.addInitScript(()=>{const R=window.__loaderCheck={};const t=setInterval(()=>{const root=document.getElementById('csl');if(!root||root.hidden)return;
  const w=root.querySelector('.csl-word'),s=root.querySelector('.csl-sub');if(!w||!s)return;
  if(root.classList.contains('tex')&&!R.center){const a=w.getBoundingClientRect(),b=s.getBoundingClientRect();R.center={dx:(Math.min(a.left,b.left)+Math.max(a.right,b.right))/2-innerWidth/2,dy:(Math.min(a.top,b.top)+Math.max(a.bottom,b.bottom))/2-innerHeight/2}}
  if(root.classList.contains('nologo')&&!R.gone){R.gone=true;const sw=root.querySelector('.csl-subw');w.style.transition=sw.style.transition='none';R.word=+getComputedStyle(w).opacity;R.sub=+getComputedStyle(sw).opacity;w.style.transition=sw.style.transition='';clearInterval(t) /* конечное состояние без перехода: в программном рендере время анимаций идёт рывками */}},40)});
 await page.goto(base+name,{timeout:180000,waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__candyApi&&window.__candyApi.isReady()&&window.__candyApi.scene().length>0&&!document.body.classList.contains('cs-intro'),null,{timeout:240000});
 await page.evaluate(()=>{window.__events=[];for(const ev of['message','editorStatus'])window.__candyApi.on(ev,d=>window.__events.push(ev+': '+JSON.stringify(d)));
  new MutationObserver(()=>{const t=document.querySelector('.cs-toast');if(t&&!t.hidden)window.__events.push('toast: '+t.innerText.replace(/\s+/g,' '))}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']})});
 const lc=await page.evaluate(()=>window.__loaderCheck);
 ok(lc.center&&Math.abs(lc.center.dx)<=12&&Math.abs(lc.center.dy)<=12,'заставка: логотип по центру экрана '+JSON.stringify(lc.center&&{dx:Math.round(lc.center.dx),dy:Math.round(lc.center.dy)}));
 ok(lc.word===0&&lc.sub===0,'заставка: подпись гаснет вместе с логотипом '+JSON.stringify({надпись:lc.word,подпись:lc.sub}));
 await page.waitForTimeout(2500);return page}
let base,current=null;
const level=p=>p.evaluate(()=>document.querySelector('.cs-crumbs')?.innerText.replace(/\s+/g,' ').trim());
const pt=(p,t)=>p.evaluate(t=>window.__candyApi.screenPoint(t),t);
const scene=p=>p.evaluate(()=>window.__candyApi.scene());
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));base=`http://127.0.0.1:${server.address().port}/`;
 const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 // ---------- телефон ----------
 const p=await open(browser,{width:390,height:844},2);
 ok(!(await p.evaluate(()=>!!document.querySelector('.panel')?.offsetParent)),'старая панель скрыта');
 ok((await level(p))==='Композиция','старт: уровень «Композиция»');
 await p.screenshot({path:shots+'/phone-1-composition.png',timeout:120000});
 // капсула: по умолчанию шторка свёрнута; выбор её не разворачивает; инструменты прямо в капсуле
 // v65: свёрнутая шторка стоит на месте под маской по форме капсулы — её «видимая» высота 0
 const sheetH=()=>p.evaluate(()=>{const s=document.querySelector('.cs-sheet');return s.classList.contains('is-cap')?0:s.getBoundingClientRect().height});
 const sheetWait=(lt,gt)=>p.waitForFunction(([lt,gt])=>{const s=document.querySelector('.cs-sheet'),h=s.classList.contains('is-cap')?0:s.getBoundingClientRect().height;return (lt==null||h<lt)&&(gt==null||h>gt)},[lt,gt],{timeout:15000}).then(()=>true,()=>false);
 const capOn=()=>p.evaluate(()=>document.body.classList.contains('cs-capsule-on')&&document.querySelector('.cs-capsule').getBoundingClientRect().height>0);
 const sheetUp=()=>p.evaluate(()=>{const s=document.querySelector('.cs-sheet'),r=s.getBoundingClientRect();return !s.classList.contains('is-cap')&&r.top<innerHeight-100});
 const capWait=on=>p.waitForFunction(on=>document.body.classList.contains('cs-capsule-on')===on,on,{timeout:15000}).then(()=>true,()=>false);
 ok(await capOn()&&!(await sheetUp()),'по умолчанию шторка свёрнута в капсулу');
 ok(await p.evaluate(()=>!!document.querySelector('.cs-body [data-act="ar"]')&&typeof window.__candyApi.exportAR==='function'),'в композиции есть «Посмотреть у себя в комнате» (AR)');
 // v66.5: композиция в ссылке (для перехода из Telegram и т.п. в Safari) — короткая и читается обратно
 {const u=await p.evaluate(()=>window.__candyApi.shareUrl({ar:true}));ok(/#s=[\w-]+&ar=1$/.test(u)&&u.length<20000,'ссылка с композицией ('+u.length+' символов)')}
 await p.waitForTimeout(800);ok(await p.evaluate(()=>{const s=document.querySelector('.cs-sheet'),c=document.querySelector('.cs-capsule').getBoundingClientRect(),cs=getComputedStyle(s),t=document.querySelector('.cs-shell .s-top').getBoundingClientRect(),b=document.querySelector('.cs-shell .s-bot').getBoundingClientRect();
  return Math.abs(t.top-c.top)<2&&Math.abs(b.bottom-c.bottom)<2&&Math.abs(t.left-c.left)<2&&cs.opacity==='0'&&cs.pointerEvents==='none'}),'подложка свёрнута ровно по капсуле, шторка скрыта и не ловит касания');
 ok((await p.textContent('.cs-captitle')).startsWith('Композиция'),'капсула показывает композицию');
 await p.screenshot({path:shots+'/phone-1b-capsule.png',timeout:120000});
 {const s0=await scene(p),id0=s0[0].balloons[0].id,q0=await pt(p,{balloonId:id0});await p.mouse.click(q0.x,q0.y-16);await p.waitForTimeout(800);
  ok(await capOn()&&!(await sheetUp()),'выбор шара не разворачивает капсулу');
  ok((await p.textContent('.cs-captitle')).startsWith('Верхушка'),'капсула называет выбранный шар');
  await p.click('.cs-capsule .cs-dot[aria-label="Голубой"]');
  ok(await p.waitForFunction(id=>window.__candyApi.scene()[0].balloons.find(b=>b.id===id).color===0xa8d1ed,id0,{timeout:20000}).then(()=>true,()=>false),'цвет меняется прямо из капсулы');
  await p.screenshot({path:shots+'/phone-1c-capsule-balloon.png',timeout:120000});
  await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(300)}
 await p.click('.cs-capx');ok(await capWait(false)&&await sheetWait(null,200),'капсула разворачивается в шторку');
 await p.waitForFunction(()=>!document.querySelector('.cs-sheet').classList.contains('is-cap'),null,{timeout:15000});await p.waitForTimeout(1200);ok(await p.evaluate(()=>{const q=s=>document.querySelector('.cs-shell '+s).getBoundingClientRect(),b=q('.s-bot'),m=q('.s-mid'),t=q('.s-top'),sh=document.querySelector('.cs-sheet').getBoundingClientRect();
  return b.bottom>innerHeight+10&&m.bottom>b.top+2&&m.top<t.bottom-2&&Math.abs(t.top-sh.top)<2}),'открытая шторка: низ подложки за краем экрана, куски внахлёст, верх по краю шторки');
 ok(await p.evaluate(()=>[...document.querySelectorAll('.cs-body>*')].every(e=>e.getBoundingClientRect().height>=Math.min(e.scrollHeight,30)-1)),'элементы в шторке не сжаты (кнопки целые)');
 const settled=()=>p.waitForFunction(()=>{const s=document.querySelector('.cs-sheet'),r=s.getBoundingClientRect();return Math.abs(r.bottom-innerHeight)<2&&!s.classList.contains('is-cap')&&getComputedStyle(s).transform==='none'},null,{timeout:15000}).then(()=>p.waitForTimeout(200)); /* v65: ждём, пока шторка доедет (сдвиг закончился) */
 const handleAt=async()=>{await settled();return p.evaluate(()=>{const b=document.querySelector('.cs-handle').getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})};
 {let r=await handleAt();await p.mouse.move(r.x,r.y);await p.mouse.down();await p.mouse.move(r.x,r.y+220,{steps:12});await p.mouse.up();
  ok(await capWait(true),'свайп за шапку вниз свернул шторку в капсулу');
  await p.click('.cs-captitle');ok(await capWait(false)&&await sheetWait(null,200),'тап по капсуле развернул шторку');
  const h0=await sheetH();await p.mouse.click(30,140);await p.waitForTimeout(900);ok(Math.abs((await sheetH())-h0)<4&&!(await capOn()),'тап по пустой сцене не трогает шторку');
  r=await handleAt();await p.mouse.move(r.x,r.y);await p.mouse.down();await p.mouse.move(r.x,r.y-190,{steps:12});await p.mouse.up();
  ok(await sheetWait(null,420),'свайп вверх поднял шторку');const hm=await sheetH();
  const top0=(await scene(p))[0].balloons[0];const qq=await pt(p,{balloonId:top0.id});await p.mouse.click(qq.x,qq.y-12);await p.waitForTimeout(900);
  ok(Math.abs((await sheetH())-hm)<6,'выбор шара не меняет высоту шторки');
  await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(300);
  r=await handleAt();await p.mouse.move(r.x,r.y);await p.mouse.down();await p.mouse.move(r.x,r.y+150,{steps:10});await p.mouse.up();await sheetWait(360,200)}
 let s=await scene(p);const f=s[0],top=f.balloons[0];
 let q=await pt(p,{balloonId:top.id});await p.mouse.click(q.x,q.y-16);await p.waitForTimeout(600);
 ok((await level(p)).endsWith('Верхушка'),'тап по верхнему шару → уровень шара');
 await p.screenshot({path:shots+'/phone-2-balloon.png',timeout:120000});
 await p.click('.cs-body .cs-dot[aria-label="Мятный"]');await p.waitForSelector('.cs-toast button',{state:'visible',timeout:8000});
 ok(true,'после смены цвета — «Так же: …»');
 await p.click('.cs-toast button:has-text("Весь фонтан")');await p.waitForTimeout(4000);
 s=await scene(p);ok(s[0].balloons.every(b=>b.color===0xa5daca),'«Весь фонтан» перекрасил все 7 шаров');
 // драг по шару крутит камеру и не меняет выбор
 q=await pt(p,{balloonId:s[0].balloons[2].id});await p.mouse.move(q.x,q.y);await p.mouse.down();await p.mouse.move(q.x+120,q.y,{steps:8});await p.mouse.up();await p.waitForTimeout(500);
 ok((await level(p)).endsWith('Верхушка'),'драг по шару не меняет выделение (камера)');
 // v65.3: выделенный шар тянется пальцем; «Отменить» возвращает его
 {const top=s[0].balloons[0].id;await p.evaluate(()=>{window.__events=[]});q=await pt(p,{balloonId:top});await p.mouse.move(q.x,q.y-16);await p.mouse.down();await p.mouse.move(q.x+70,q.y-16,{steps:10});await p.waitForTimeout(1500);await p.mouse.up();await p.waitForTimeout(800);
  ok((await level(p)).endsWith('Верхушка'),'драг по выделенному шару: выбор остался');
  await p.click('.cs-undo');ok(await p.waitForFunction(()=>window.__events.some(e=>/Отменено: перемещение шара/.test(e)),null,{timeout:15000}).then(()=>true,()=>false),'выделенный шар сдвинут пальцем, «Отменить» вернул его');}
 // v65.4: шар под потолком — камера почти на его высоте; ведётся по потолку, а не стоит на месте
 {const cid=await p.evaluate(async()=>{const api=window.__candyApi,f=await api.addLoose('ceiling',{kind:'latex',sizeCm:30,finish:'fashion'},0xf3bdbb);return api.scene().find(g=>g.id===f.id).balloons[0].id});await p.waitForTimeout(5000);
  let c0=await pt(p,{balloonId:cid});await p.mouse.click(c0.x,c0.y);await p.waitForTimeout(1500);c0=await pt(p,{balloonId:cid});
  await p.mouse.move(c0.x,c0.y);await p.mouse.down();await p.mouse.move(c0.x+80,c0.y-30,{steps:10});await p.waitForTimeout(2500);await p.mouse.up();await p.waitForTimeout(1500);
  const c1=await pt(p,{balloonId:cid});ok(Math.hypot(c1.x-c0.x,c1.y-c0.y)>30,'шар под потолком тянется пальцем ('+Math.round(Math.hypot(c1.x-c0.x,c1.y-c0.y))+' px)');
  await p.evaluate(id=>{const api=window.__candyApi,g=api.scene().find(x=>x.balloons.some(b=>b.id===id));if(g)api.removeFountain(g.id)},cid);await p.waitForTimeout(1500);
  {const tq=await pt(p,{balloonId:s[0].balloons[0].id});await p.mouse.click(tq.x,tq.y-16);await p.waitForTimeout(1200)} /* вернуть выделение верхушки, как было до этого блока */
  ok((await level(p)).endsWith('Верхушка'),'после проверки потолка снова выбрана верхушка')}
 // тап в пустоту — на уровень выше
 await p.mouse.click(30,140);await p.waitForTimeout(600);
 ok((await level(p))==='Композиция › Фонтан №'+f.id,'тап в пустоту → уровень фонтана');
 await p.click('.cs-pal:has-text("Небо")');await p.waitForTimeout(5000);
 s=await scene(p);ok(new Set(s[0].balloons.map(b=>b.color)).size>1,'палитра «Небо» применена');
 // схема: выбрать шар второго яруса (в 3D он может быть закрыт)
 await p.click('.cs-schema g[aria-label^="Ярус 2"] >> nth=0');await p.waitForTimeout(500);
 ok((await level(p)).endsWith('Ярус 2'),'схема: выбран шар второго яруса');
 const sel=await p.evaluate(()=>window.__candyApi.selection().balloonId),c0=(await scene(p))[0].balloons.find(b=>b.id===sel).color;
 await p.click('.cs-body .cs-dot[aria-label="Розовый"]');await p.waitForTimeout(1200);
 ok((await scene(p))[0].balloons.find(b=>b.id===sel).color!==c0,'цвет сменился');
 await p.click('.cs-undo');await p.waitForFunction(([id,c])=>window.__candyApi.scene()[0].balloons.find(b=>b.id===id).color===c,[sel,c0],{timeout:30000});
 ok(true,'отмена вернула цвет');
 await p.screenshot({path:shots+'/phone-4b-schema.png',timeout:120000});
 await p.keyboard.press('Escape');await p.waitForTimeout(400);
 await p.screenshot({path:shots+'/phone-4-fountain.png',timeout:120000});
 // верхушка → цифра 7
  s=await scene(p);q=await pt(p,{balloonId:s[0].balloons[0].id});await p.mouse.click(q.x,q.y-18);await p.waitForTimeout(500);
 ok((await level(p)).endsWith('Верхушка'),'тап по видимой части верхушки');
 await p.waitForSelector('.cs-seg button:has-text("Цифра"):not([disabled])',{timeout:120000}); /* пока идёт фоновый пересчёт фонтана, панель неактивна */
 await p.click('.cs-seg button:has-text("Цифра")',{timeout:120000});
 // замена может идти через фоновый расчёт раскладки — ждём, пока панель снова станет активной
 await p.waitForSelector('.cs-key:not([disabled])',{timeout:120000}).catch(async e=>{throw Error('цифра не встала; сообщение: '+await p.evaluate(()=>document.querySelector('.cs-toast')?.innerText))});await p.evaluate(()=>document.querySelector('.cs-keys').scrollIntoView({block:'center'}));await p.click('.cs-key:has-text("7")',{timeout:120000});
 await p.waitForFunction(()=>{const b=window.__candyApi.scene()[0].balloons[0].product;return b.kind==='foilDigit'&&b.digit===7},null,{timeout:120000});
 s=await scene(p);ok(s[0].balloons[0].product.kind==='foilDigit'&&s[0].balloons[0].product.digit===7,'верхушка заменена на цифру 7');
 await p.screenshot({path:shots+'/phone-8-digit.png',timeout:120000});
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 // грузик: тап выбирает, драг двигает
 // шторка сама не опускается (её высоту выбирает пользователь) — опускаем свайпом, чтобы грузик был виден
 await p.waitForTimeout(800);if(await p.evaluate(()=>document.querySelector('.cs-sheet').getBoundingClientRect().height>330)){const r=await handleAt();
  await p.mouse.move(r.x,r.y);await p.mouse.down();await p.mouse.move(r.x,r.y+190,{steps:10});await p.mouse.up()}
 await p.waitForFunction(()=>{const h=document.querySelector('.cs-sheet').getBoundingClientRect().height;return h<330&&h>200},null,{timeout:15000});await p.waitForTimeout(300);
 // кадр плавно подстраивается под высоту шторки — ждём, пока точка грузика на экране перестанет двигаться
 for(let i=0,prev=null,calm=0;i<60;i++){const c=await pt(p,{weightId:f.weightId});calm=prev&&Math.hypot(c.x-prev.x,c.y-prev.y)<.5?calm+1:0;if(calm>=2)break;prev=c;await p.waitForTimeout(600)} // программный рендер медленный: ждём, пока кадр точно встал
 const w0=await p.evaluate(()=>window.__candyMultiDiagnostics().fountains[0].weight);
 console.log('  [диагностика грузика]',JSON.stringify(await p.evaluate(id=>{const q=window.__candyApi.screenPoint({weightId:id}),e=document.elementFromPoint(q.x,q.y),sh=document.querySelector('.cs-sheet');return {q,el:e.tagName+'.'+e.className,snap:sh.dataset.snap,top:Math.round(sh.getBoundingClientRect().top),hit:window.__candyApi.hit(q.x,q.y)}},f.weightId)));
 q=await pt(p,{weightId:f.weightId});await p.mouse.move(q.x,q.y);await p.mouse.down();
 const dd=async()=>p.evaluate(()=>{const d=window.__candyMultiDiagnostics(),f=d.fountains[0];return {drag:d.drag,orbit:d.orbitDrag,w:f.weight,busy:window.__candyApi.scene()[0].busy}});
 const d0=await dd();await p.mouse.move(q.x+70,q.y+20,{steps:10});const d1=await dd();await p.mouse.up();await p.waitForTimeout(2500);console.log('  [драг грузика] после down',JSON.stringify(d0),'после move',JSON.stringify(d1));
 const w1=await p.evaluate(()=>window.__candyMultiDiagnostics().fountains[0].weight);
 ok(Math.hypot(w1.x-w0.x,w1.z-w0.z)>.1,'драг за грузик передвинул фонтан');
 ok((await level(p)).endsWith('Грузик'),'выбран грузик');
 await p.click('.cs-undo');
 ok(await p.waitForFunction(w0=>{const w=window.__candyMultiDiagnostics().fountains[0].weight;return Math.hypot(w.x-w0.x,w.z-w0.z)<.05},w0,{timeout:30000}).then(()=>true,()=>false),'отмена плавно вернула грузик на место');
 // поворот за кольцо грузика (v63+): протяжка по кольцу, отмена, «Лицом к камере»
 if(await p.evaluate(()=>!!window.__candyApi.rotateGroup)){
  const g0=(await scene(p))[0];q=await pt(p,{weightId:g0.weightId});await p.mouse.click(q.x,q.y);await p.waitForTimeout(600);
  ok((await level(p)).endsWith('Грузик'),'грузик выбран для поворота');
  const ang=()=>p.evaluate(()=>{const f=window.__candyMultiDiagnostics().fountains[0],w=f.weight,q=f.positions[1];return Math.atan2(q.z-w.z,q.x-w.x)}),a0=await ang(); // поворот группы — по одному шару яруса вокруг грузика (ярусы симметричны, среднее не годится; верхушка на ленте крутится сама)
  const c=await p.evaluate(()=>window.__candyMultiDiagnostics().fountains[0].weight);
  const sp=phi=>p.evaluate(([x,z])=>window.__candyApi.floorScreenPoint(x,z),[c.x+.36*Math.cos(phi),c.z+.36*Math.sin(phi)]);
  let r=await sp(Math.PI/2);await p.mouse.move(r.x,r.y);await p.mouse.down();
  for(let i=1;i<=14;i++){r=await sp(Math.PI/2-i*.08);await p.mouse.move(r.x,r.y);await p.waitForTimeout(40)}
  await p.screenshot({path:shots+'/phone-5b-rotate.png',timeout:120000});await p.mouse.up();await p.waitForTimeout(1500);
  const a1=await ang();const dA=Math.abs(Math.atan2(Math.sin(a1-a0),Math.cos(a1-a0)));ok(dA>.5,'протяжка по кольцу повернула композицию ('+dA.toFixed(2)+' рад)');
  ok((await level(p)).endsWith('Грузик'),'после поворота выбран тот же грузик');
  await p.click('.cs-undo');ok(await p.waitForFunction(()=>/Отменено: поворот/.test(document.querySelector('.cs-toast')?.innerText||''),null,{timeout:20000}).then(()=>true,()=>false),'отмена откатила поворот'); // шары яруса свободно проворачиваются на узле — угол отдельного шара не мерка
  await p.waitForTimeout(1500);
  await p.click('.cs-body [data-act="face-camera"]');await p.waitForTimeout(2500);
  ok(Math.abs(await p.evaluate(id=>window.__candyApi.faceCameraTheta(id),g0.id))<.3,'«Лицом к камере» развернул верхушку к зрителю');
  await p.screenshot({path:shots+'/phone-5c-face.png',timeout:120000});
 }
 await p.screenshot({path:shots+'/phone-5-weight.png',timeout:120000});
 // каталог: звезда на грузике
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(300);
 await p.click('.cs-add');await p.waitForTimeout(400);await p.screenshot({path:shots+'/phone-6-catalog.png',timeout:120000});
 await p.click('.cs-tile:has-text("Фигура")');await p.click('.cs-cta');await p.waitForTimeout(4000);
 s=await scene(p);ok(s.some(g=>g.kind==='single'&&g.balloons[0].product.kind==='foilStar'),'добавлена звезда на грузике');
 ok((await level(p)).endsWith('Шар на грузике'),'новый объект сразу выбран');
 await p.screenshot({path:shots+'/phone-7-new-star.png',timeout:120000});
 // удаление и отмена удаления
 await p.click('.cs-crumbs button:has-text("Композиция")');await p.click('.cs-line >> nth=0');await p.waitForTimeout(400);
 const n0=(await scene(p)).length;await p.click('[data-act="confirm-delete"]');await p.click('[data-act="delete"]');await p.waitForTimeout(800);
 ok((await scene(p)).length===n0-1,'фонтан удалён');
 await p.click('.cs-undo');await p.waitForFunction(n=>window.__candyApi.scene().length===n,n0,{timeout:90000});ok(true,'отмена удаления вернула фонтан');
 ok(!p.errors.length,'ошибок JS на телефоне нет '+JSON.stringify(p.errors));
 // ---------- компьютер ----------
 const d=await open(browser,{width:1440,height:900},1);
 ok(await d.evaluate(()=>{const r=document.querySelector('.cs-sheet').getBoundingClientRect();return r.x<1100&&r.right<=1441&&!document.body.classList.contains('cs-panel-hidden')}),'компьютер: панель видна сразу после загрузки');
 s=await scene(d);q=await pt(d,{balloonId:s[0].balloons[0].id});await d.mouse.click(q.x,q.y);await d.waitForTimeout(800);
 ok(q.x<1040,'на компьютере фонтан в левой части, не под панелью (x='+Math.round(q.x)+')');
 await d.screenshot({path:shots+'/desktop-balloon.png',timeout:120000});
 await d.keyboard.press('Escape');await d.waitForTimeout(400);await d.screenshot({path:shots+'/desktop-fountain.png',timeout:120000});
 // наведение на другой шар — выноска (вариант 4)
 s=await scene(d);{let a0=await pt(d,{balloonId:s[0].balloons[0].id});for(let i=0;i<30;i++){await d.waitForTimeout(600);const a1=await pt(d,{balloonId:s[0].balloons[0].id});if(Math.hypot(a1.x-a0.x,a1.y-a0.y)<1.5)break;a0=a1}} /* v66: шары дольше покачиваются — ждём, пока верхушка встанет */
 q=await pt(d,{balloonId:s[0].balloons[0].id});await d.mouse.move(q.x,q.y-16);await d.waitForTimeout(800);
 ok(await d.isVisible('.cs-hover-card'),'компьютер: выноска при наведении на шар');
 ok((await d.textContent('.cs-hover-card b')).includes('Верхушка'),'выноска называет шар');
 await d.screenshot({path:shots+'/desktop-hover.png',timeout:120000});
 await d.mouse.move(20,880);await d.waitForTimeout(500);ok(!(await d.isVisible('.cs-hover-card')),'выноска прячется, когда мышь ушла');
 // компьютер: панель убирается и возвращается
 await d.keyboard.press('Escape');await d.waitForTimeout(300);
 const fx0=(await pt(d,{balloonId:(await scene(d))[0].balloons[0].id})).x;
 await d.click('.cs-panel-toggle');await d.waitForTimeout(700);
 ok(await d.evaluate(()=>document.body.classList.contains('cs-panel-hidden')),'компьютер: панель скрыта');
 ok(await d.evaluate(()=>document.body.classList.contains('cs-capsule-on')&&document.querySelector('.cs-capsule').getBoundingClientRect().height>0),'компьютер: при скрытой панели внизу капсула');
 await d.screenshot({path:shots+'/desktop-capsule.png',timeout:120000});
 const fx1=(await pt(d,{balloonId:(await scene(d))[0].balloons[0].id})).x;ok(fx1>fx0+100,'кадр расширился на весь экран');
 await d.screenshot({path:shots+'/desktop-panel-hidden.png',timeout:120000});
 await d.click('.cs-panel-toggle');await d.waitForTimeout(500);ok(!(await d.evaluate(()=>document.body.classList.contains('cs-panel-hidden'))),'панель вернулась');
 ok(!d.errors.length,'ошибок JS на компьютере нет '+JSON.stringify(d.errors));
 await browser.close();server.close();console.log('ВСЁ ПРОШЛО');
})().catch(async e=>{console.error(String(e.message||e).split('\n')[0]);if(current){try{console.error('уровень:',await level(current));console.error('события:',(await current.evaluate(()=>window.__events.slice(-15))).join('\n  '));await current.screenshot({path:shots+'/FAIL.png',timeout:120000})}catch{}}process.exit(1)});
