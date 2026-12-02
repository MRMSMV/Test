// Новый интерфейс конструктора (v56). Работает только через api и события bus.
// Панель показывает то, что выбрано: Композиция › Фонтан › Шар | Грузик. Табов нет.
// ?lab в адресе — старая лабораторная панель вместо этого интерфейса.
const UI2=(()=>{if(LAB)return null;
 const PHONE=()=>innerWidth<900;
 const NAMES_KIND={latex:'Латекс',foilStar:'Звезда',foilHeart:'Сердце',foilDigit:'Цифра'};
 // Палитры студии: цвета по кругу сверху вниз (верхушка, затем ярусы). Индексы — EDITOR_COLORS.
 const PALETTES=[['Классика',[0,1,2,3,4,5]],['Нежная',[0,5]],['Мята',[1,5,2]],['Небо',[4,5,1]]];
 const state={level:'composition',fountainId:null,balloonId:null,catalog:null,snap:'peek',confirm:null,busy:false,
  fountainType:7,fountainBase:30,ceilingCount:3,figure:'foilStar',digit:5};
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const hex=c=>'#'+c.toString(16).padStart(6,'0');
 const ICON={
  ar:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 1.8 13.5 5v6L8 14.2 2.5 11V5z"/><path d="M2.5 5 8 8.2 13.5 5M8 8.2v6"/></svg>',
  back:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>',
  up:'<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 12V2M3 6l4-4 4 4"/></svg>',
  chev:'<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true" class="cs-chev"><path d="m4 2 4 4-4 4"/></svg>',
  close:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
  plus:'<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M7 2v10M2 7h10"/></svg>',
  face:'<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="2.2"/><path d="M8 1.5v2.5M8 12v2.5M1.5 8H4M12 8h2.5"/></svg>',
  del:'<svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h12M7 5V3.5h4V5M5 5l.8 10h6.4L13 5"/></svg>',
 };
 const ic=b=>`<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
 const CAT=[
  ['fountain','Фонтан','5–15 шаров на грузике',ic('<circle cx="14" cy="5.5" r="3.5"/><circle cx="9" cy="10.5" r="3.5"/><circle cx="19" cy="10.5" r="3.5"/><circle cx="14" cy="12" r="3.5"/><path d="M14 15.5V25M11 25h6"/>')],
  ['single','Шар на грузике','латекс',ic('<ellipse cx="14" cy="9" rx="5.5" ry="6.5"/><path d="M14 15.5V25M11 25h6"/>')],
  ['ceiling','Под потолок','гелиевый латекс',ic('<path d="M2 3h24"/><circle cx="7" cy="8" r="3.5"/><circle cx="14" cy="7" r="3.5"/><circle cx="21" cy="8.5" r="3.5"/><path d="M7 11.5v12M14 10.5v15M21 12v10"/>')],
  ['figure','Фигура','звезда или сердце',ic('<path d="M14 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L14 16.4l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/><path d="M14 19v6M11 25h6"/>')],
  ['digit','Цифра','фольга 40″',ic('<path d="M18 3h-8l-1 8c1.5-1 3-1.3 4.5-1.3a4.5 4.5 0 0 1 0 9 4.6 4.6 0 0 1-4.2-2.6"/><path d="M14 19v6M11 25h6"/>')],
 ];

 // ---------- каркас ----------
 const INTRO=!!window.CSLoader; // заставка идёт — интерфейс спрятан до конца отъезда камеры
 if(INTRO)document.body.classList.add('cs-intro');
 document.body.classList.add('cs-new');
 const root=document.createElement('div');root.id='cs';
 root.innerHTML=`<div class="cs-top"><a class="cs-icon" href="#" aria-label="Назад в магазин">${ICON.back}</a><span class="cs-title">Конструктор</span></div>
  <button type="button" class="cs-icon cs-undo" data-act="undo" aria-label="Отменить" title="Нечего отменять" disabled><svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4 2.5 7.5 6 11"/><path d="M3 7.5h7.5a4.5 4.5 0 0 1 0 9H8"/></svg></button>
  <div class="cs-hint" aria-live="polite" hidden></div>
  <div class="cs-toast" role="status" hidden></div>
  <button type="button" class="cs-icon cs-panel-toggle" aria-expanded="true" aria-label="Скрыть панель" title="Скрыть панель"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M10 2.5v11"/></svg></button>
  <div class="cs-shell" aria-hidden="true"><i class="s-bot"></i><i class="s-mid"></i><i class="s-top"></i></div>
  <div class="cs-capsule" role="region" aria-label="Свёрнутая панель"></div>
  <section class="cs-sheet" aria-label="Панель конструктора"><div class="cs-handle" role="button" tabindex="0" aria-label="Изменить высоту панели"><span></span></div><div class="cs-body"></div><div class="cs-foot"></div></section>`;
 document.getElementById('app').append(root);
 const $=s=>root.querySelector(s),sheet=$('.cs-sheet'),body=$('.cs-body'),foot=$('.cs-foot'),toastEl=$('.cs-toast'),hintEl=$('.cs-hint'),capsule=$('.cs-capsule'),shell=$('.cs-shell');

 // ---------- шторка (телефон) / правая панель (компьютер) ----------
 // Телефон: 4 высоты — свёрнута (только шапка), низкая, средняя, полная. Тянуть можно за шапку целиком и за список,
 // когда он прокручен до верха; быстрый флик переключает на одну высоту. Компьютер: панель убирается вправо.
 const SNAPS=['peek','low','mid','full'];
 const snapHeight=snap=>{const h=innerHeight;return snap==='peek'?72:snap==='low'?Math.min(300,h*.42):snap==='full'?Math.round(h*.88):Math.round(Math.min(h*.58,560))};
 let dragH=null,lastOpenH=0,wasCap=null,morphTok=0;const CAP_INSET=124; /* высота капсулы с отступами: кадр поднят над ней */
 const MORPH=270; /* капсула ↔ шторка и кадр — одна кривая; длительность выбрана на макете (0,30 с на форму) */
 const bezier=(x1,y1,x2,y2)=>t=>{let u=t;for(let i=0;i<6;i++){const x=3*(1-u)**2*u*x1+3*(1-u)*u*u*x2+u**3-t,dx=3*(1-u)**2*x1+6*(1-u)*u*(x2-x1)+3*u*u*(1-x2);if(Math.abs(dx)<1e-6)break;u=Math.max(0,Math.min(1,u-x/dx))}return 3*(1-u)**2*u*y1+3*(1-u)*u*u*y2+u**3};
 const easeSheet=bezier(.32,.72,0,1);
 function setSnap(snap){state.snap=snap;layout()}
 let insetNow={bottom:0,right:0},insetTween=0;
 function applyInset(target,ms=0){
  if(document.body.classList.contains('cs-intro')){insetNow={bottom:0,right:0};api.setViewInset(insetNow);return}
  cancelAnimationFrame(insetTween);if(!ms){insetNow={...target};api.setViewInset(insetNow);return}
  const from={...insetNow},t0=performance.now();const step=now=>{const k=Math.min(1,(now-t0)/ms),e=easeSheet(k);insetNow={bottom:from.bottom+(target.bottom-from.bottom)*e,right:from.right+(target.right-from.right)*e};api.setViewInset(insetNow);if(k<1)insetTween=requestAnimationFrame(step)};insetTween=requestAnimationFrame(step);
 }
 function layout(){
  const collapsed=!PHONE()&&!!state.desktopHidden; /* !! обязательно: toggle(класс, undefined) переключает, а не выключает */ document.body.classList.toggle('cs-panel-hidden',collapsed);
  capsule.style.transition=PHONE()&&dragH!=null?'none':''; /* сначала снять запрет анимации, потом показывать — иначе капсула появляется мгновенно */
  const capOn=PHONE()?(state.snap==='peek'&&dragH==null&&state.level!=='catalog'):collapsed;document.body.classList.toggle('cs-capsule-on',capOn);
  const capH=capOn?capsule.getBoundingClientRect().height+28:0;
  if(PHONE()){
   // свёрнутая шторка держит свою последнюю высоту (форма сжимается с того места, где её отпустили)
   const h=dragH??(capOn?(lastOpenH||snapHeight('low')):snapHeight(state.snap==='peek'?'low':state.snap));if(!capOn)lastOpenH=h;
   // подложка: свёрнута — по размеру капсулы, открыта — по высоте шторки
   const capBot=parseFloat(getComputedStyle(capsule).bottom)||14,W=innerWidth;document.body.classList.toggle('cs-sheet-drag',dragH!=null);
   shell.style.setProperty('--sh',capOn?capsule.offsetHeight:h+24);shell.style.setProperty('--sb',capOn?capBot:-24); /* открытая шторка: низ подложки на 24 px за краем экрана — без скруглённых нижних углов */shell.style.setProperty('--sx',capOn?(W-24)/W:1);
   const opening=wasCap&&!capOn&&dragH==null;
   if(opening){sheet.classList.add('dragging');sheet.style.height=h+'px';void sheet.offsetHeight;sheet.classList.remove('dragging')} /* раскрытие: высота встаёт сразу, пока содержимое скрыто, — растёт только форма */
   sheet.style.height=h+'px';sheet.dataset.snap=dragH!=null?'drag':state.snap;sheet.classList.toggle('dragging',dragH!=null);
   // содержимое показываем через кадр: сначала оно отрисуется, иначе тяжёлый кадр «съедает» начало перехода
   const tok=++morphTok;if(opening)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(tok===morphTok)sheet.classList.remove('is-cap')}));else sheet.classList.toggle('is-cap',capOn);wasCap=capOn;
   if(dragH==null)applyInset({bottom:capOn?CAP_INSET:Math.min(snapHeight(state.snap),snapHeight('mid')),right:0},MORPH); /* кадр следует только за высотой, которую выбрал пользователь; выбор объекта высоту не меняет, поэтому скачков нет */
   const above=capOn?capH:h;hintEl.style.bottom=(above+12)+'px';toastEl.style.bottom=(above+12)+'px'}
  else{morphTok++;sheet.classList.remove('is-cap');wasCap=null;document.body.classList.remove('cs-sheet-drag');sheet.style.height='';sheet.dataset.snap='side';applyInset({bottom:collapsed?CAP_INSET:0,right:collapsed?0:400});hintEl.style.bottom=collapsed?(capH+12)+'px':'';toastEl.style.bottom=collapsed?(capH+12)+'px':''}
 }
 // жест: шапка (ручка + крошки) — всегда; содержимое — только вниз и только если прокручено до верха
 let gesture=null;
 const inHeader=t=>!!t.closest('.cs-handle,.cs-head,.cs-headrow');
 function gestureStart(y,target){if(!PHONE())return;gesture={y0:y,h0:sheet.getBoundingClientRect().height,header:inHeader(target),body:!!target.closest('.cs-body'),active:false,moved:false,track:[[performance.now(),y]],target}}
 function gestureMove(y,e){
  if(!gesture)return;const dy=y-gesture.y0;if(Math.abs(dy)>6)gesture.moved=true;
  if(!gesture.active){if(!gesture.moved)return;if(gesture.header||(gesture.body&&dy>0&&body.scrollTop<=0))gesture.active=true;else{gesture=null;return}}
  e.cancelable&&e.preventDefault();dragH=Math.max(snapHeight('peek'),Math.min(innerHeight*.92,gesture.h0-dy));gesture.track.push([performance.now(),y]);if(gesture.track.length>6)gesture.track.shift();layout();
 }
 function gestureEnd(){
  if(!gesture)return;const g=gesture;gesture=null;
  if(!g.active)return;
  const h=dragH;dragH=null;const [t0,y0]=g.track[0],[t1,y1]=g.track.at(-1),v=(y1-y0)/Math.max(1,t1-t0); // px/мс, плюс — вниз
  const from=SNAPS.indexOf(state.snap);let next;
  if(Math.abs(v)>.45)next=SNAPS[Math.max(0,Math.min(SNAPS.length-1,from+(v>0?-1:1)))];
  else next=SNAPS.reduce((a,b)=>Math.abs(snapHeight(b)-h)<Math.abs(snapHeight(a)-h)?b:a);
  if(next==='peek')lastOpenH=h; /* сжимаемся в капсулу с той высоты, где отпустили палец */
  setSnap(next);
 }
 sheet.addEventListener('touchstart',e=>gestureStart(e.touches[0].clientY,e.target),{passive:true});
 sheet.addEventListener('touchmove',e=>gestureMove(e.touches[0].clientY,e),{passive:false});
 sheet.addEventListener('touchend',gestureEnd);sheet.addEventListener('touchcancel',gestureEnd);
 // мышь (и эмуляция в тестах) — за шапку
 sheet.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||!PHONE()||!inHeader(e.target)&&!(state.snap==='peek'))return;gestureStart(e.clientY,e.target);gesture.header=true;
  const mv=ev=>gestureMove(ev.clientY,ev),up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);gestureEnd()};addEventListener('pointermove',mv);addEventListener('pointerup',up)});
 const handle=$('.cs-handle');
 handle.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSnap(SNAPS[(SNAPS.indexOf(state.snap)+1)%SNAPS.length])}});
 // компьютер: убрать/показать панель
 root.querySelector('.cs-panel-toggle').addEventListener('click',()=>{state.desktopHidden=!state.desktopHidden;layout();syncPanelToggle()});
 function syncPanelToggle(){const b=root.querySelector('.cs-panel-toggle'),hidden=!!state.desktopHidden;b.setAttribute('aria-expanded',String(!hidden));b.setAttribute('aria-label',hidden?'Показать панель':'Скрыть панель');b.title=b.getAttribute('aria-label')}
 addEventListener('resize',()=>layout());

 // ---------- сообщения ----------
 let toastTimer=0;
 function toast(text,actions=[],ms=actions.length?7000:4500){clearTimeout(toastTimer);toastEl.innerHTML=`<span>${esc(text)}</span>`+actions.map((a,i)=>`<button type="button" data-toast="${i}">${esc(a[0])}</button>`).join('');toastEl.hidden=false;
  toastEl.onclick=e=>{const b=e.target.closest('[data-toast]');if(!b)return;toastEl.hidden=true;actions[Number(b.dataset.toast)][1]()};
  toastTimer=setTimeout(()=>{toastEl.hidden=true},ms)}
 let hintTimer=0;function hint(text,ms=4000){clearTimeout(hintTimer);hintEl.textContent=text;hintEl.hidden=!text;if(text)hintTimer=setTimeout(()=>{hintEl.hidden=true},ms)}
 let lastProblem=0;
 bus.on('message',({text,problem})=>{if(problem){lastProblem=performance.now();toast(text)}});
 // «недоступно» показываем, только если движок сам не сообщил причину
 const refused=(ok,text,t0)=>{if(ok===false&&lastProblem<t0)toast(text)};
 bus.on('editorStatus',text=>{if(state.busy&&text)hint(text,6000)});

 // ---------- данные ----------
 const scene=()=>api.scene();
 const group=id=>api.group(id);
 const findBalloon=id=>{for(const g of scene()){const b=g.balloons.find(x=>x.id===id);if(b)return {g,b}}return null};
 const groupTitle=g=>g.kind==='fountain'?`Фонтан №${g.id}`:g.kind==='single'?'Шар на грузике':'Под потолком';
 const groupSub=g=>g.kind==='fountain'?`${g.preset} шаров · ${g.presetName} · база ${g.baseSize} см`:g.balloons[0]?.productLabel||'';
 const colorName=(kind,color)=>api.palette(kind==='latex'?'latex':'foil').find(p=>p.color===color)?.name||'свой цвет';
 const dots=cols=>`<span class="cs-sw" aria-hidden="true">${cols.slice(0,6).map(c=>`<i style="background:${hex(c)}"></i>`).join('')}</span>`;

 // ---------- навигация ----------
 function go(level,ids={}){const prevLevel=state.level;Object.assign(state,{level,catalog:null,confirm:null},ids);
  // Высоту шторки выбирает пользователь. Исключения: каталог открывается во весь экран и при закрытии
  // возвращает прежнюю высоту. Свёрнутая шторка (капсула) при выборе сама не разворачивается.
  if(level==='catalog'&&prevLevel!=='catalog'){state.snapBeforeCatalog=state.snap;state.snap='full'}
  else if(prevLevel==='catalog'&&level!=='catalog')state.snap=state.snapBeforeCatalog||'low';
  if(level==='catalog'&&state.desktopHidden){state.desktopHiddenBeforeCatalog=true;state.desktopHidden=false;syncPanelToggle()}
  else if(prevLevel==='catalog'&&level!=='catalog'&&state.desktopHiddenBeforeCatalog){state.desktopHiddenBeforeCatalog=false;state.desktopHidden=true;syncPanelToggle()}
  syncEngine();render();layout()}
 function syncEngine(){
  if(state.level==='balloon')api.select({balloonId:state.balloonId});
  else if(state.level==='fountain'||state.level==='weight')api.select({fountainId:state.fountainId});
  else api.select(null);
  const g=state.fountainId!=null?group(state.fountainId):null;
  // шар — контур и затемнение остального; фонтан — фонтан поверх затемнения; грузик — кольцо и своя композиция
  const ids=g?g.balloons.map(b=>b.id):[];
  api.focus(state.level==='balloon'?{balloonIds:[state.balloonId],outline:true}:state.level==='fountain'?{balloonIds:ids}:state.level==='weight'&&g?{balloonIds:ids,weightId:g.weightId}:{});
  hideHover();
 }
 function up(){
  if(state.level==='catalog')return go('composition');
  if(state.level==='balloon'){const g=group(state.fountainId);return g&&g.kind==='fountain'?go('fountain',{balloonId:null}):go('composition',{fountainId:null,balloonId:null})}
  if(state.level==='weight'){const g=group(state.fountainId);return g&&g.kind==='fountain'?go('fountain'):go('composition',{fountainId:null})}
  if(state.level==='fountain')return go('composition',{fountainId:null});
  // на верхнем уровне тап по пустой сцене ничего не делает: свернуть шторку — свайпом, скрыть панель — кнопкой
 }
 bus.on('pick',t=>{
  if(!t)return up();
  if(t.balloonId!=null){const f=findBalloon(t.balloonId);if(f){const again=state.level==='balloon'&&state.balloonId===t.balloonId;go('balloon',{fountainId:f.g.id,balloonId:t.balloonId});if(!again)hint('Тяните выделенный шар — сдвинуть')}}
  else if(t.weightId!=null){const g=scene().find(x=>x.weightId===t.weightId);if(g){go('weight',{fountainId:g.id,balloonId:null});hint('Тяните грузик — двигать, по кольцу — повернуть')}}
 });
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.target.closest?.('input,select,textarea')){e.preventDefault();up()}});

 // ---------- отрисовка ----------
 let renderQueued=false;
 function scheduleRender(){if(renderQueued)return;renderQueued=true;requestAnimationFrame(()=>{renderQueued=false;render()})}
 for(const ev of ['change','controls','editor','ribbonControls'])bus.on(ev,scheduleRender);
 function crumbs(items){return `<nav class="cs-crumbs" aria-label="Где вы">${items.map((it,i)=>(i?'<i aria-hidden="true">›</i>':'')+(it[1]?`<button type="button" data-act="${it[1]}">${esc(it[0])}</button>`:`<b aria-current="page">${esc(it[0])}</b>`)).join('')}</nav>`}
 function sec(label,inner){return `<div class="cs-sec"><span class="cs-lbl">${label}</span>${inner}</div>`}
 let lastHtml='';
 function render(){
  if(!api.isReady())return;
  // выбранное могло исчезнуть (удалили, восстановили черновик)
  if(state.fountainId!=null&&!group(state.fountainId)){state.level='composition';state.fountainId=null;state.balloonId=null}
  if(state.level==='balloon'&&!findBalloon(state.balloonId)){state.level=state.fountainId!=null?'fountain':'composition'}
  const html=state.level==='catalog'?renderCatalog():state.level==='fountain'?renderFountain():state.level==='balloon'?renderBalloon():state.level==='weight'?renderWeight():renderComposition();
  // DOM заменяем только при реальном изменении: иначе кнопки пересоздаются во время фонового расчёта и нажатия теряются
  const key=html+'|'+state.busy;if(key!==lastHtml){lastHtml=key;body.innerHTML=html;body.querySelectorAll('button').forEach(b=>{if(state.busy&&!b.dataset.keep)b.disabled=true})}
  const s=scene(),f=`<span>${s.length} ${s.length===1?'объект':'объекта'} · ${s.reduce((n,g)=>n+g.balloons.length,0)} шаров</span>`;if(foot.innerHTML!==f)foot.innerHTML=f;
  renderCapsule();
 }
 // ---------- капсула с инструментами ----------
 let lastCap='';
 function renderCapsule(){
  const s=scene(),cnt=n=>n+' '+(n===1?'объект':n>1&&n<5?'объекта':'объектов');
  const EXP=`<button type="button" class="cs-capx" data-act="cap-open" aria-label="${PHONE()?'Развернуть панель':'Показать панель'}">${PHONE()?ICON.up:'<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M10 2.5v11"/></svg>'}</button>`;
  let title='',row='';
  const g=state.fountainId!=null?group(state.fountainId):null;
  if(state.level==='balloon'){const f=findBalloon(state.balloonId);if(f){const {g:gg,b}=f,name=gg.kind!=='fountain'?groupTitle(gg):b.top?'Верхушка':'Ярус '+b.tierIndex;
    title=`${name} · ${colorName(b.product.kind,b.color)}${gg.kind==='fountain'?' · '+groupTitle(gg):''}`;
    row=api.palette(b.product.kind==='latex'?'latex':'foil').slice(0,9).map(c=>`<button type="button" class="cs-dot sm${c.color===b.color?' on':''}" data-act="color" data-v="${c.color}" aria-label="${esc(c.name)}" aria-pressed="${c.color===b.color}" style="background:${hex(c.color)}"></button>`).join('')}}
  else if(state.level==='weight'&&g){title=`Грузик · ${groupTitle(g)}`;row=`<button type="button" class="cs-opt" data-act="face-camera">${ICON.face}Лицом к камере</button><span class="cs-caphint">${PHONE()?'кольцо — повернуть':'Q / E — повернуть'}</span>`}
  else if(state.level==='fountain'&&g){title=`${groupTitle(g)} · ${groupSub(g)}`;const pal=api.palette('latex');
    row=PALETTES.map(([n,idx],i)=>`<button type="button" class="cs-opt" data-act="palette" data-v="${i}"><span class="cs-sw" aria-hidden="true">${idx.slice(0,3).map(k=>`<i style="background:${hex(pal[k].color)}"></i>`).join('')}</span>${n}</button>`).join('')}
  else {title=`Композиция · ${cnt(s.length)} · ${s.reduce((n,x)=>n+x.balloons.length,0)} шаров`;row=`<button type="button" class="cs-opt" data-act="catalog">${ICON.plus}Добавить</button>`}
  const html=`<span class="cs-capgrab" aria-hidden="true"></span><div class="cs-caprow1"><button type="button" class="cs-captitle" data-act="cap-open">${esc(title)}</button>${EXP}</div><div class="cs-caprow2">${row}</div>`;
  const key=html+'|'+state.busy;if(key!==lastCap){lastCap=key;capsule.innerHTML=html;capsule.querySelectorAll('button').forEach(b=>{if(state.busy&&b.dataset.act!=='cap-open')b.disabled=true})}
 }
 // развернуть: телефон — до низкой шторки, компьютер — показать панель
 function capOpen(){if(PHONE())setSnap('low');else{state.desktopHidden=false;layout();syncPanelToggle()}}
 let capTouch=null;
 capsule.addEventListener('touchstart',e=>{capTouch={y:e.touches[0].clientY}},{passive:true});
 capsule.addEventListener('touchmove',e=>{if(capTouch&&capTouch.y-e.touches[0].clientY>24){capTouch=null;e.cancelable&&e.preventDefault();capOpen()}},{passive:false});
 capsule.addEventListener('touchend',()=>{capTouch=null});
 function renderComposition(){
  const s=scene();
  const rows=s.map(g=>`<button type="button" class="cs-line" data-act="open-group" data-id="${g.id}">${dots(g.balloons.map(b=>b.color))}<span><b>${esc(groupTitle(g))}</b><small>${esc(groupSub(g))}</small></span>${ICON.chev}</button>`).join('');
  return `<div class="cs-head">${crumbs([['Композиция']])}<span class="cs-headtools"><small>${s.length} ${s.length===1?'объект':s.length<5&&s.length?'объекта':'объектов'}</small><button type="button" class="cs-icon ghost cs-mini" data-act="catalog" aria-label="Добавить">${ICON.plus}</button></span></div>
   <div class="cs-list">${rows||'<p class="cs-empty">Комната пустая — добавьте первый объект.</p>'}</div>
   <button type="button" class="cs-add" data-act="catalog">${ICON.plus}Добавить</button>
   ${s.length?`<button type="button" class="cs-opt cs-ar${state.arPulse?' pulse':''}" data-act="ar">${ICON.ar}Посмотреть у себя в комнате</button>`:''}
   <p class="cs-note">Нажмите на шар в сцене, чтобы изменить его. Грузик можно тянуть.</p>`;
 }
 function renderCatalog(){
  const head=`<div class="cs-head"><h2>Добавить</h2><button type="button" class="cs-icon ghost" data-act="up" aria-label="Закрыть">${ICON.close}</button></div>`;
  const lim=api.limits();
  if(!state.catalog)return head+`<div class="cs-tiles">${CAT.map(([k,n,d,i])=>`<button type="button" class="cs-tile" data-act="cat" data-k="${k}">${i}<span>${n}<small>${d}</small></span></button>`).join('')}</div>
   <p class="cs-note">Фонтанов ${lim.fountainCount} из ${lim.fountains}, шаров ${lim.balloonCount} из ${lim.balloons}. Связка и баблс появятся позже.</p>`;
  const back=`<button type="button" class="cs-up" data-act="cat" data-k="">${ICON.up}Все виды</button>`;
  if(state.catalog==='fountain')return head+back+sec('Сколько шаров',`<div class="cs-opts">${api.presets().map(p=>`<button type="button" class="cs-opt${p.type===state.fountainType?' on':''}" data-act="set" data-k="fountainType" data-v="${p.type}">${p.type}<small>${esc(p.name)}</small></button>`).join('')}</div>`)
   +sec('Размер шаров (база)',`<div class="cs-opts">${api.bases().map(b=>`<button type="button" class="cs-opt${b===state.fountainBase?' on':''}" data-act="set" data-k="fountainBase" data-v="${b}">${b} см</button>`).join('')}</div>`)
   +`<button type="button" class="cs-cta" data-act="add-fountain">Добавить фонтан</button>`;
  if(state.catalog==='ceiling')return head+back+sec('Сколько шаров',`<div class="cs-step"><button type="button" data-act="ceil" data-v="-1" aria-label="Меньше">−</button><b>${state.ceilingCount}</b><button type="button" data-act="ceil" data-v="1" aria-label="Больше">+</button></div>`)
   +sec('Цвет',`<div class="cs-dots">${api.palette('latex').map((p,i)=>`<button type="button" class="cs-dot${i===0?' on':''}" data-act="ceil-color" data-v="${p.color}" aria-label="${esc(p.name)}" style="background:${hex(p.color)}"></button>`).join('')}</div>`)
   +`<button type="button" class="cs-cta" data-act="add-ceiling" data-color="${api.palette('latex')[0].color}">Добавить под потолок</button>`;
  if(state.catalog==='figure')return head+back+sec('Фигура',`<div class="cs-opts">${['foilStar','foilHeart'].map(k=>`<button type="button" class="cs-opt${k===state.figure?' on':''}" data-act="set" data-k="figure" data-v="${k}">${NAMES_KIND[k]}</button>`).join('')}</div>`)
   +`<button type="button" class="cs-cta" data-act="add-figure">Добавить ${state.figure==='foilStar'?'звезду':'сердце'}</button>`;
  if(state.catalog==='digit')return head+back+sec('Цифра',`<div class="cs-keys">${[1,2,3,4,5,6,7,8,9,0].map(d=>`<button type="button" class="cs-key${d===state.digit?' on':''}" data-act="set" data-k="digit" data-v="${d}">${d}</button>`).join('')}</div>`)
   +`<button type="button" class="cs-cta" data-act="add-digit">Добавить цифру ${state.digit}</button>`;
  return head;
 }
 // Схема фонтана: верхушка и ярусы кружками. Так выбирается любой шар, даже закрытый другими в 3D.
 const KIND_MARK={foilStar:'★',foilHeart:'♥'};
 function schema(g,selectedId){
  if(g.kind!=='fountain')return '';
  const tiers=Math.max(0,...g.balloons.map(b=>b.top?0:b.tierIndex)),rows=[g.balloons.filter(b=>b.top)];
  for(let t=1;t<=tiers;t++)rows.push(g.balloons.filter(b=>!b.top&&b.tierIndex===t));
  const W=260,R=13,STEP=31,ROW=34,H=rows.length*ROW+6;
  let out=`<svg class="cs-schema" viewBox="0 0 ${W} ${H}" role="group" aria-label="Схема шаров фонтана">`;
  rows.forEach((row,ri)=>{const y=ri*ROW+R+5,span=(row.length-1)*STEP;
   out+=`<text x="2" y="${y+4}" class="cs-schema-lbl">${ri===0?'Верх':'Ярус '+ri}</text>`;
   row.forEach((b,i)=>{const x=W/2+10-span/2+i*STEP,on=b.id===selectedId,name=(b.top?'Верхушка':'Ярус '+b.tierIndex)+' · '+colorName(b.product.kind,b.color);
    out+=`<g data-act="open-balloon" data-id="${b.id}" role="button" tabindex="0" aria-label="${esc(name)}" aria-pressed="${on}"><title>${esc(name)}</title><circle cx="${x}" cy="${y}" r="${R}" fill="${hex(b.color)}" stroke="${on?'#fff':'rgba(255,255,255,.3)'}" stroke-width="${on?3:1}"/>`
     +(b.product.kind==='foilDigit'?`<text x="${x}" y="${y+4.5}" class="cs-schema-mark">${b.product.digit}</text>`:KIND_MARK[b.product.kind]?`<text x="${x}" y="${y+4.5}" class="cs-schema-mark">${KIND_MARK[b.product.kind]}</text>`:'')+'</g>'});
  });
  return out+'</svg>';
 }
 function ribbonSection(g){
  const styles=api.ribbonStyles();
  return sec('Цвет лент',`<div class="cs-dots">${styles.map(s=>`<button type="button" class="cs-dot sm${g.ribbonStyle===s.key?' on':''}" data-act="ribbon" data-v="${s.key}" aria-label="${esc(s.label)}" style="background:${hex(s.color)}"></button>`).join('')}</div>`);
 }
 function heightSection(g,label){
  const cm=v=>Math.round(v*100);
  return sec(`${label} · <em data-out="h">${cm(g.height)} см</em>`,`<input type="range" class="cs-range" data-act="height" min="${cm(g.heightMin)}" max="${cm(g.heightMax)}" value="${cm(g.height)}" aria-label="${esc(label)}">`);
 }
 function deleteButton(g){
  return state.confirm===g.id?`<div class="cs-confirm"><span>Удалить ${g.kind==='fountain'?'фонтан':'шар'}?</span><button type="button" class="cs-opt danger" data-act="delete" data-keep="1">Удалить</button><button type="button" class="cs-opt" data-act="confirm-cancel">Нет</button></div>`
   :`<button type="button" class="cs-opt danger" data-act="confirm-delete">${ICON.del}Удалить</button>`;
 }
 function renderFountain(){
  const g=group(state.fountainId);if(!g)return renderComposition();
  const pal=api.palette('latex');
  const cards=PALETTES.map(([n,idx],i)=>`<button type="button" class="cs-pal" data-act="palette" data-v="${i}"><span aria-hidden="true">${idx.slice(0,3).map(k=>`<i style="background:${hex(pal[k].color)}"></i>`).join('')}</span>${n}</button>`).join('');
  return `<div class="cs-head">${crumbs([['Композиция','to-composition'],[groupTitle(g)]])}</div>
   <div class="cs-title2"><b>${esc(groupTitle(g))}</b><small>${esc(groupSub(g))}</small></div>
   ${sec('Шары · нажмите, чтобы выбрать',schema(g,null))}
   ${sec('Палитра студии',`<div class="cs-pals">${cards}</div>`)}
   <p class="cs-note">Свои цвета — нажмите на шар в сцене. После смены цвета можно применить его ко всему ярусу или фонтану.</p>
   ${heightSection(g,'Нижняя лента')}
   ${ribbonSection(g)}
   <div class="cs-row"><button type="button" class="cs-opt" data-act="reset">Сбросить позу</button>${deleteButton(g)}</div>`;
 }
 function renderBalloon(){
  const f=findBalloon(state.balloonId);if(!f)return renderComposition();const {g,b}=f,p=b.product,loose=g.kind!=='fountain';
  const fam=p.kind==='latex'?'latex':'foil',pal=api.palette(fam);
  const colors=`<div class="cs-dots">${pal.map(c=>`<button type="button" class="cs-dot${c.color===b.color?' on':''}" data-act="color" data-v="${c.color}" aria-label="${esc(c.name)}" aria-pressed="${c.color===b.color}" style="background:${hex(c.color)}"></button>`).join('')}</div>`;
  const sizes=api.sizes(p.kind,b.id).filter(s=>s.allowed||s.reason); /* недоступный по высоте — виден приглушённым, по тапу подсказка */
  const sizeRow=p.kind==='foilDigit'?'':sec('Размер',`<div class="cs-opts">${sizes.map(s=>s.allowed?`<button type="button" class="cs-opt${s.sizeCm===p.sizeCm?' on':''}" data-act="size" data-v="${s.sizeCm}">${String(s.label??s.sizeCm).replace('.',',')} см</button>`:`<button type="button" class="cs-opt off" data-act="size-off" data-v="${esc(s.reason)}" aria-disabled="true" title="${esc(s.reason)}">${String(s.label??s.sizeCm).replace('.',',')} см</button>`).join('')}</div>`);
  const canType=(b.top||g.kind==='single');
  const typeRow=canType?sec(b.top?'Верхушка':'Вид',`<div class="cs-seg">${['latex','foilStar','foilHeart','foilDigit'].map(k=>{const prod=defaultProduct(k,b.id);const ok=prod&&api.productAllowed(b.id,prod);return `<button type="button" class="${k===p.kind?'on':''}" data-act="kind" data-v="${k}"${ok?'':' disabled'}>${NAMES_KIND[k]}</button>`}).join('')}</div>`):'';
  const digitRow=p.kind==='foilDigit'?sec('Цифра',`<div class="cs-keys">${[1,2,3,4,5,6,7,8,9,0].map(d=>`<button type="button" class="cs-key${d===p.digit?' on':''}" data-act="digit" data-v="${d}">${d}</button>`).join('')}</div>`):'';
  const upBtn=loose?'':`<button type="button" class="cs-up" data-act="to-fountain">${ICON.up}${esc(groupTitle(g))}</button>`;
  const title=loose?groupTitle(g):b.top?'Верхушка':`Ярус ${b.tierIndex}`;
  return `<div class="cs-head">${crumbs(loose?[['Композиция','to-composition'],[title]]:[['Композиция','to-composition'],[groupTitle(g),'to-fountain'],[title]])}</div>
   <div class="cs-headrow">${upBtn}<div class="cs-title2 r"><b>${esc(title)}</b><small>${esc(b.productLabel)}</small></div></div>
   ${g.busy?'<div class="cs-row"><span class="cs-note">Рассчитываю посадку шаров…</span><button type="button" class="cs-opt" data-act="cancel-layout" data-keep="1">Отменить расчёт</button></div>':''}
   ${sec(`Цвет · <em>${esc(colorName(p.kind,b.color))}</em>`,colors)}
   ${typeRow}${digitRow}${sizeRow}
   ${loose?'':sec('Другой шар фонтана',schema(g,b.id))}
   ${loose?heightSection(g,g.kind==='ceiling'?'Длина ленты':'Лента до грузика')+ribbonSection(g)+`<div class="cs-row">${deleteButton(g)}</div>`:''}`;
 }
 function renderWeight(){
  const g=group(state.fountainId);if(!g)return renderComposition();
  const upBtn=g.kind==='fountain'?`<button type="button" class="cs-up" data-act="to-fountain">${ICON.up}${esc(groupTitle(g))}</button>`:`<button type="button" class="cs-up" data-act="open-balloon" data-id="${g.balloons[0].id}">${ICON.up}Шар</button>`;
  return `<div class="cs-head">${crumbs([['Композиция','to-composition'],[groupTitle(g),g.kind==='fountain'?'to-fountain':''],['Грузик']].map(x=>x[1]===''?[x[0]]:x))}</div>
   <div class="cs-headrow">${upBtn}<div class="cs-title2 r"><b>Грузик</b><small>стандартный, фольга</small></div></div>
   <p class="cs-note">Тяните грузик — ${g.kind==='fountain'?'фонтан':'шар'} едет. Ведите по кольцу или за ⟲ — поворачивается вокруг грузика.</p>
   <div class="cs-row"><button type="button" class="cs-opt" data-act="face-camera">${ICON.face}Лицом к камере</button></div>`;
 }
 function defaultProduct(kind,balloonId){
  const sizes=api.sizes(kind,balloonId).filter(s=>s.allowed);if(!sizes.length)return null;
  const pick=pref=>sizes.find(s=>s.sizeCm===pref)?.sizeCm??sizes[0].sizeCm;
  if(kind==='latex')return {kind,sizeCm:pick(30),finish:'fashion'};
  if(kind==='foilDigit')return {kind,sizeCm:102,digit:0};
  return {kind,sizeCm:pick(kind==='foilStar'?42:37)};
 }

 // ---------- отмена ----------
 const history=[];let undoing=false;
 function remember(label,undo){if(undoing)return;history.push({label,undo});if(history.length>30)history.shift();syncUndo()}
 function syncUndo(){const b=root.querySelector('.cs-undo');b.disabled=!history.length||state.busy;b.title=history.length?'Отменить: '+history.at(-1).label:'Нечего отменять'}
 async function undo(){const h=history.pop();syncUndo();if(!h)return;undoing=true;try{await run(h.undo)}finally{undoing=false;syncUndo()}toast('Отменено: '+h.label)}
 const snapBalloons=ids=>ids.map(id=>{const f=findBalloon(id);return f&&{id,product:{...f.b.product},color:f.b.color}}).filter(Boolean);
 const restoreBalloons=snap=>async()=>{for(const x of snap)await api.replaceProduct(x.id,x.product,x.color)};
 // поворот: плавно маленькими шагами (физика между шагами работает)
 function rotateSmooth(id,theta,ms=450){return new Promise(res=>{let done=0;const t0=performance.now();
  const tick=now=>{const k=Math.min(1,(now-t0)/ms),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,target=theta*e;api.rotateGroup(id,target-done);done=target;if(k<1)requestAnimationFrame(tick);else res()};requestAnimationFrame(tick)})}
 bus.on('groupRotated',({fountainId,theta})=>remember('поворот',()=>rotateSmooth(fountainId,-theta)));
 // компьютер: Q / E — плавно крутят, пока зажаты
 let keyRot=null;
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();if((k!=='q'&&k!=='e'&&k!=='й'&&k!=='у')||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea')||state.fountainId==null||state.level==='composition'||state.level==='catalog')return;
  if(keyRot)return;const dir=(k==='q'||k==='й')?1:-1,id=state.fountainId;keyRot={id,dir,total:0,last:performance.now()};
  const tick=now=>{if(!keyRot)return;const dt=Math.min(.05,(now-keyRot.last)/1000);keyRot.last=now;const th=keyRot.dir*1.6*dt;if(api.rotateGroup(keyRot.id,th))keyRot.total+=th;keyRot.raf=requestAnimationFrame(tick)};keyRot.raf=requestAnimationFrame(tick)});
 addEventListener('keyup',e=>{if(!keyRot)return;const k=e.key.toLowerCase();if(!['q','e','й','у'].includes(k))return;cancelAnimationFrame(keyRot.raf);const {id,total}=keyRot;keyRot=null;if(Math.abs(total)>.01)remember('поворот',()=>rotateSmooth(id,-total))});
 bus.on('weightMoved',({weightId,from})=>remember('перемещение',()=>api.moveWeight(weightId,from.x,from.z,{smooth:true})));
 bus.on('balloonMoved',({balloonId,from})=>remember('перемещение шара',()=>api.moveBalloon(balloonId,from)));
 addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&!e.target.closest?.('input,textarea')){e.preventDefault();undo()}});
 root.addEventListener('keydown',e=>{const t=e.target.closest?.('g[data-act]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});

 // ---------- действия ----------
 // AR-пробник: композиция в настоящем размере у себя в комнате (iPhone — Quick Look; масштаб закреплён 1:1)
 // iPhone/iPad (iPadOS выдаёт себя за Mac, но с касаниями)
 const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
 const AR_QUICKLOOK=(()=>{try{return document.createElement('a').relList.supports('ar')}catch(_){return false}})();
 // v66.5: на iPhone, но не в Safari (Telegram, Instagram…) — Quick Look недоступен: переводим в Safari ссылкой с композицией.
 // x-safari-https:// открывает Safari из приложения на iOS 17+; на старых — подсказка про «•••», композиция уже в адресе.
 async function openInSafari(){const url=await api.shareUrl({ar:true});window.history.replaceState(null,'',url.slice(url.indexOf('#')));
  toast('AR открывается только в Safari. Композиция перейдёт вместе со ссылкой.',[['Открыть в Safari',()=>{location.href=url.replace(/^https?:\/\//,m=>'x-safari-'+m);setTimeout(()=>{if(!document.hidden)hint('Не открылось? Нажмите ••• → «Открыть в Safari»',8000)},1500)}]],12000)}
 // v66.8: Android — WebXR в Chrome через model-viewer (Google): ищет пол, ставит модель 1:1. Scene Viewer не подходит —
 // ему нужна модель по публичной https-ссылке, а у нас файл собирается в телефоне. Из встроенных браузеров (Telegram,
 // Instagram…) и других браузеров — «Открыть в Chrome» через intent://, композиция в ?s=… (в intent нельзя «#»).
 const ANDROID=/Android/i.test(navigator.userAgent);
 const ANDROID_CHROME=ANDROID&&/Chrome\/\d/.test(navigator.userAgent)&&!/; wv\)|SamsungBrowser|EdgA|OPR|YaBrowser|Firefox|Telegram|Instagram|FBAN|FBAV|MiuiBrowser/i.test(navigator.userAgent);
 const MODEL_VIEWER_URL='https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js';
 let modelViewerReady=null;
 function loadModelViewer(){if(customElements.get('model-viewer'))return Promise.resolve();if(!modelViewerReady)modelViewerReady=new Promise((ok,fail)=>{const s=document.createElement('script');s.type='module';s.src=MODEL_VIEWER_URL;s.onload=()=>customElements.whenDefined('model-viewer').then(ok);s.onerror=()=>{modelViewerReady=null;fail(Error('Не удалось загрузить AR для Android — проверьте интернет'))};document.head.append(s)});return modelViewerReady}
 async function androidXR(){try{return !!(await navigator.xr?.isSessionSupported?.('immersive-ar'))}catch(_){return false}}
 async function openInChrome(){const url=await api.shareUrl({ar:true,query:true}),bare=url.replace(/^https?:\/\//,'');
  toast('AR на Android открывается в Chrome. Композиция перейдёт вместе со ссылкой.',[['Открыть в Chrome',()=>{location.href='intent://'+bare+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(url)+';end';setTimeout(()=>{if(!document.hidden)hint('Не открылось? Нажмите ⋮ → «Открыть в Chrome»',8000)},1500)}]],12000)}
 async function openAndroidAR(){
  if(!(await androidXR()))return ANDROID_CHROME?toast('Этот телефон не умеет AR в браузере: нужны «Сервисы Google Play для AR» (ARCore). Проверьте их в Google Play.'):openInChrome();
  hint('Готовим AR…',12000);const [{blob,size}]=await Promise.all([api.exportGLB(),loadModelViewer()]);
  document.querySelector('model-viewer.cs-mv')?.remove();
  const url=URL.createObjectURL(blob),mv=document.createElement('model-viewer');
  mv.className='cs-mv';Object.assign(mv,{src:url});for(const [k,v] of Object.entries({ar:'','ar-modes':'webxr','ar-scale':'fixed','ar-placement':'floor','environment-image':'neutral','shadow-intensity':'1','alt':'Композиция CandySky'}))mv.setAttribute(k,v);
  document.body.append(mv);
  const done=()=>{mv.remove();URL.revokeObjectURL(url)};
  mv.addEventListener('ar-status',e=>{if(e.detail.status==='failed'){toast('AR не запустился. Обновите Chrome и «Сервисы Google Play для AR».');done()}else if(e.detail.status==='not-presenting'&&mv.dataset.started)done()});
  await new Promise((ok,fail)=>{mv.addEventListener('load',ok,{once:true});mv.addEventListener('error',()=>fail(Error('Модель для AR не открылась')),{once:true})});hint('');
  // запуск AR — только по нажатию (требование WebXR): модель уже готова, вторым касанием открываем камеру
  toast(`Композиция готова (${size.x.toFixed(2)}×${size.z.toFixed(2)}×${size.y.toFixed(2)} м, масштаб 1:1).`,[['Открыть AR',()=>{if(!mv.canActivateAR){toast('AR в этом браузере недоступен.');done();return}mv.dataset.started='1';mv.activateAR()}]],30000);
 }
 function openAR(){if(IOS&&!AR_QUICKLOOK)return run(openInSafari);if(ANDROID)return run(openAndroidAR);return run(async()=>{hint('Готовим AR…',8000);const {blob,bytes,size}=await api.exportAR();hint('');
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  if(a.relList?.supports?.('ar')){a.rel='ar';a.href=url+'#allowsContentScaling=0';a.appendChild(document.createElement('img'));document.body.append(a);a.click();a.remove()}
  else{a.href=url;a.download='candysky-ar.usdz';document.body.append(a);a.click();a.remove();toast(`Файл AR скачан (${(bytes/1048576).toFixed(1)} МБ, ${size.x.toFixed(2)}×${size.z.toFixed(2)}×${size.y.toFixed(2)} м). В комнате его покажет iPhone (Safari).`)}
  setTimeout(()=>URL.revokeObjectURL(url),60000)})}
 async function run(fn){if(state.busy)return;state.busy=true;render();syncUndo();try{return await fn()}catch(e){toast(String(e?.message||e))}finally{state.busy=false;render();syncUndo()}}
 async function recolor(ids,color,offer){
  const before=snapBalloons(ids),done=await run(()=>api.recolor(ids,color));if(done)remember('цвет',restoreBalloons(before));
  if(offer&&done){const {g,b}=offer;const tier=g.balloons.filter(x=>x.tierKey===b.tierKey&&x.id!==b.id&&x.product.kind===b.product.kind).map(x=>x.id),all=g.balloons.filter(x=>x.id!==b.id&&x.product.kind==='latex'&&b.product.kind==='latex').map(x=>x.id);
   const acts=[];if(tier.length)acts.push(['Весь ярус',()=>recolor(tier,color)]);if(all.length)acts.push(['Весь фонтан',()=>recolor(all,color)]);
   if(acts.length)toast('Цвет изменён. Так же:',acts)}
 }
 async function applyPalette(i){
  const g=group(state.fountainId);if(!g)return;const pal=api.palette('latex'),idx=PALETTES[i][1],by=new Map();
  g.balloons.forEach((b,k)=>{if(b.product.kind!=='latex')return;const c=pal[idx[k%idx.length]].color;if(!by.has(c))by.set(c,[]);by.get(c).push(b.id)});
  const before=snapBalloons([...by.values()].flat());await run(async()=>{for(const [c,ids] of by)await api.recolor(ids,c)});remember('палитра',restoreBalloons(before));
  toast('Палитра «'+PALETTES[i][0]+'» применена.');
 }
 async function addAndSelect(fn,level){const g=await run(fn);if(!g)return;const v=group(g.id);if(!v)return;remember('добавление',()=>api.removeFountain(v.id));
  if(level==='balloon')go('balloon',{fountainId:v.id,balloonId:v.balloons[0].id});else go('fountain',{fountainId:v.id,balloonId:null});
  hint(v.kind==='ceiling'?'Шар поднимется к потолку':'Тяните грузик, чтобы передвинуть')}
 root.addEventListener('click',e=>{
  const t=e.target.closest('[data-act]');if(!t||t.disabled)return;const a=t.dataset.act,v=t.dataset.v;
  if(a==='up')return up();
  if(a==='catalog')return go('catalog');
  if(a==='ar'){if(state.arPulse){state.arPulse=false;render()}return openAR()}
  if(a==='to-composition')return go('composition',{fountainId:null,balloonId:null});
  if(a==='to-fountain')return go('fountain',{balloonId:null});
  if(a==='open-group'){const g=group(Number(t.dataset.id));if(!g)return;return g.kind==='fountain'?go('fountain',{fountainId:g.id,balloonId:null}):go('balloon',{fountainId:g.id,balloonId:g.balloons[0].id})}
  if(a==='open-balloon')return go('balloon',{balloonId:Number(t.dataset.id)});
  if(a==='cat'){state.catalog=t.dataset.k||null;return render()}
  if(a==='set'){state[t.dataset.k]=t.dataset.k==='figure'?v:Number(v);return render()}
  if(a==='ceil'){state.ceilingCount=Math.max(1,Math.min(40,state.ceilingCount+Number(v)));return render()}
  if(a==='ceil-color'){body.querySelectorAll('[data-act="ceil-color"]').forEach(x=>x.classList.toggle('on',x===t));body.querySelector('[data-act="add-ceiling"]').dataset.color=v;return}
  if(a==='add-fountain')return addAndSelect(()=>api.addFountain(state.fountainType,{baseSize:state.fountainBase}),'fountain');
  if(a==='add-figure')return addAndSelect(()=>api.addLoose('single',{kind:state.figure,sizeCm:state.figure==='foilStar'?42:37,foilFinish:'chrome'},0xffbf40),'balloon');
  if(a==='add-digit')return addAndSelect(()=>api.addLoose('single',{kind:'foilDigit',sizeCm:102,digit:state.digit,foilFinish:'chrome'},0xffbf40),'balloon');
  if(a==='add-ceiling'){const color=Number(t.dataset.color);return run(async()=>{let n=0;const ids=[];for(let i=0;i<state.ceilingCount;i++){const f=await api.addLoose('ceiling',{kind:'latex',sizeCm:30,finish:'fashion'},color);if(f)ids.push(f.id);n++}if(ids.length)remember('под потолок',()=>ids.forEach(id=>api.removeFountain(id)));return n}).then(n=>{if(n){go('composition',{fountainId:null,balloonId:null});hint('Добавлено под потолок: '+n)}})}
  const f=state.balloonId!=null?findBalloon(state.balloonId):null;
  if(a==='color'&&f){const g=f.g;return recolor([f.b.id],Number(v),g.kind==='fountain'?f:null)}
  if(a==='size-off')return hint(v,3500);
  if(a==='size'&&f){const t0=performance.now(),before=snapBalloons([f.b.id]);return run(()=>api.replaceProduct(f.b.id,{...f.b.product,sizeCm:Number(v)},f.b.color)).then(ok=>{refused(ok,'Этот размер здесь недоступен.',t0);if(ok)remember('размер',restoreBalloons(before))})}
  if(a==='kind'&&f){const prod=defaultProduct(v,f.b.id);if(!prod)return;if(v==='foilDigit'&&PHONE()&&(state.snap==='low'||state.snap==='peek'))setSnap('mid'); // клавиши цифр должны быть видны
const color=v==='latex'?api.palette('latex')[0].color:0xffbf40;if(v!=='latex')prod.foilFinish='chrome';
   const t0=performance.now(),before=snapBalloons([f.b.id]);return run(()=>api.replaceProduct(f.b.id,prod,f.b.product.kind===v?f.b.color:color)).then(ok=>{refused(ok,'Здесь такой вид недоступен.',t0);if(ok)remember('вид шара',restoreBalloons(before))})}
  if(a==='digit'&&f){const before=snapBalloons([f.b.id]);return run(()=>api.replaceProduct(f.b.id,{...f.b.product,digit:Number(v)},f.b.color)).then(ok=>{if(ok)remember('цифра',restoreBalloons(before))})}
  if(a==='cancel-layout'){api.cancelLayout(state.fountainId);return}
  if(a==='palette')return applyPalette(Number(v));
  if(a==='ribbon'){const id=state.fountainId,prev=group(id)?.ribbonStyle;return run(()=>api.setRibbonStyle(id,v)).then(()=>{if(prev&&prev!==v)remember('цвет лент',()=>api.setRibbonStyle(id,prev))})}
  if(a==='reset'){api.resetFountain(state.fountainId);return}
  if(a==='confirm-delete'){state.confirm=state.fountainId;return render()}
  if(a==='confirm-cancel'){state.confirm=null;return render()}
  if(a==='delete'){const id=state.fountainId,snap=api.snapshot();api.removeFountain(id);remember('удаление',()=>api.restoreSnapshot(snap));toast('Удалено.',[['Отменить',undo]]);return go('composition',{fountainId:null,balloonId:null})}
  if(a==='undo')return undo();
  if(a==='cap-open')return capOpen();
  if(a==='face-camera'){const id=state.fountainId,th=api.faceCameraTheta(id);if(Math.abs(th)<.02){hint('Уже смотрит в камеру',2500);return}return rotateSmooth(id,th).then(()=>remember('поворот',()=>rotateSmooth(id,-th)))}
 });
 // добавление шара на грузике — из плитки сразу, без подшага
 root.addEventListener('click',e=>{const t=e.target.closest('[data-act="cat"][data-k="single"]');if(!t)return;e.stopImmediatePropagation();
  addAndSelect(()=>api.addLoose('single',{kind:'latex',sizeCm:30,finish:'fashion'},api.palette('latex')[0].color),'balloon')},true);
 root.addEventListener('input',e=>{const t=e.target.closest('[data-act="height"]');if(t){const o=body.querySelector('[data-out="h"]');if(o)o.textContent=t.value+' см'}});
 root.addEventListener('change',e=>{const t=e.target.closest('[data-act="height"]');if(!t)return;const id=state.fountainId,prev=group(id)?.height;api.setHeight(id,Number(t.value)/100);if(prev!=null)remember('длина ленты',()=>api.setHeight(id,prev))});

 // ---------- компьютер: выноска при наведении (вариант 4) ----------
 const view=document.getElementById('view');
 const hover=document.createElement('div');hover.className='cs-hover';hover.hidden=true;hover.innerHTML='<svg class="cs-hover-line" aria-hidden="true"><path/></svg><span class="cs-hover-dot" aria-hidden="true"></span><div class="cs-hover-card" role="tooltip"><b></b><small></small><em>Клик — выбрать</em></div>';root.append(hover);
 let hoverTarget=null,hoverFrame=0,lastMove=null;
 function hideHover(){hoverTarget=null;hover.hidden=true;view.style.cursor=''}
 function hoverText(t){
  if(t.weightId!=null){const g=scene().find(x=>x.weightId===t.weightId);return g?['Грузик · '+groupTitle(g),'Тяните, чтобы передвинуть','']:null}
  const f=findBalloon(t.balloonId);if(!f)return null;const {g,b}=f;
  const name=g.kind!=='fountain'?groupTitle(g):b.top?'Верхушка':'Ярус '+b.tierIndex;
  return [name+' · '+colorName(b.product.kind,b.color),b.productLabel,'Клик — выбрать'];
 }
 function placeHover(){
  if(!hoverTarget)return;
  // v66.5: точка выноски — на самом шаре (центр), а не на узелке; если центр закрыт другим шаром — там, где курсор
  let p=hoverTarget.balloonId!=null?api.screenPoint({...hoverTarget,center:true}):api.screenPoint(hoverTarget);
  if(p&&hoverTarget.balloonId!=null&&lastMove){const r0=view.getBoundingClientRect(),h=api.hit(r0.left+p.x,r0.top+p.y);if(h?.balloonId!==hoverTarget.balloonId)p={x:lastMove.clientX-r0.left,y:lastMove.clientY-r0.top,visible:true}}
  if(!p||!p.visible){hover.hidden=true;return}
  const r=view.getBoundingClientRect(),x=r.left+p.x,y=r.top+p.y,left=x>(innerWidth-400)/2;
  const cx=left?x-250:x+60,cy=Math.max(70,y-86);
  hover.querySelector('.cs-hover-dot').style.transform=`translate(${x-6}px,${y-6}px)`;
  const card=hover.querySelector('.cs-hover-card');card.style.transform=`translate(${cx}px,${cy}px)`;
  const ex=left?cx+190:cx,ey=cy+22;hover.querySelector('.cs-hover-line path').setAttribute('d',`M${x} ${y}L${left?ex+18:ex-18} ${ey}H${ex}`);
  hover.hidden=false;
 }
 function hoverLoop(){hoverFrame=0;if(!hoverTarget)return;placeHover();hoverFrame=requestAnimationFrame(hoverLoop)}
 view.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||PHONE()||e.buttons){if(!e.buttons)hideHover();return}
  lastMove=e;if(lastMove.queued)return;lastMove.queued=true;
  requestAnimationFrame(()=>{const m=lastMove;if(!m||!api.isReady())return;const t=api.hit(m.clientX,m.clientY);
   const selected=t&&((t.balloonId!=null&&state.level==='balloon'&&t.balloonId===state.balloonId)||(t.weightId!=null&&state.level==='weight'));
   if(!t||selected){hideHover();if(t?.weightId!=null)view.style.cursor='grab';return}
   view.style.cursor=t.weightId!=null?'grab':'pointer';
   if(hoverTarget&&hoverTarget.balloonId===t.balloonId&&hoverTarget.weightId===t.weightId)return;
   const txt=hoverText(t);if(!txt){hideHover();return}hoverTarget=t;
   const card=hover.querySelector('.cs-hover-card');card.querySelector('b').textContent=txt[0];card.querySelector('small').textContent=txt[1];card.querySelector('em').textContent=txt[2];card.querySelector('em').hidden=!txt[2];
   placeHover();if(!hoverFrame)hoverFrame=requestAnimationFrame(hoverLoop)});
 });
 view.addEventListener('pointerleave',hideHover);view.addEventListener('pointerdown',hideHover);

 // ---------- заставка: передача кадра движку ----------
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),frames=n=>new Promise(r=>{const f=()=>--n<=0?r():requestAnimationFrame(f);requestAnimationFrame(f)});
 const easeIO=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2; // ≈ cubic-bezier(.65,0,.35,1)
 const tween=(ms,fn)=>new Promise(r=>{const t0=performance.now();const step=now=>{const k=Math.min(1,(now-t0)/ms);fn(easeIO(k),k);if(k<1)requestAnimationFrame(step);else r()};requestAnimationFrame(step)});
 async function intro(){
  const L=window.CSLoader;if(!L)return;
  await L.logo;
  const t0=performance.now();while(!api.scene().length&&performance.now()-t0<8000)await wait(100); // первая композиция строится в фоне
  const P=L.pose(),d1=P.distance/L.PUSH,d2=d1/1.05,view=document.getElementById('view');
  api.setViewInset({bottom:0,right:0});api.setOrbit({yaw:P.yaw,pitch:P.pitch,distance:d1,look:L.LOOK});await frames(3);
  L.reveal();await wait(650);L.dropLogo();await wait(300);                       // стена в темноте, логотип уже настоящий (3D)
  await tween(1000,e=>api.setOrbit({distance:d1+(d2-d1)*e}));                    // едва заметный наезд на 5 %
  L.scrimOff();                                                                  // отъезд: тень уходит, комната высветляется
  await tween(1400,(e,k)=>{api.setOrbit({distance:d2+(P.distance-d2)*e,look:L.LOOK.map((v,i)=>v+([0,1.2,0][i]-v)*e)});const b=k<.45?k/.45*5:k<.8?5-(k-.45)/.35*4.5:.5*(1-(k-.8)/.2);view.style.filter=b>.05?`blur(${b.toFixed(2)}px)`:''});
  api.setOrbit({look:null});view.style.filter='';L.remove();document.body.classList.remove('cs-intro');
  applyInset(PHONE()?{bottom:CAP_INSET,right:0}:{bottom:state.desktopHidden?CAP_INSET:0,right:state.desktopHidden?0:400},550);layout();
 }
 bus.on('ready',()=>{go('composition',{fountainId:null,balloonId:null});intro();
  // пришли по ссылке «Открыть в Safari» из приложения: подсвечиваем AR (запустить сам его нельзя — Apple требует касания)
  if(api.takeSharedAr())setTimeout(()=>{state.arPulse=true;render();hint('Композиция открыта. Нажмите «Посмотреть у себя в комнате»',8000)},2500)});
 return {state,render,go};
})();
