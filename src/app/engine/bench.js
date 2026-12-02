// Стенд физики (v65). Ничего не меняет в физике: ставит опыты в том же мире Rapier, что и сцена,
// и сравнивает с эталоном, посчитанным из первых принципов (плавучесть, вес, присоединённая масса,
// квадратичное сопротивление воздуха, вес ленты). Эталон — коридор «мин…макс» по реальному разбросу параметров.
// Слой движка: страницу не трогает. Запуск — через api.bench (tools/bench/physics.js).

// Реальный разброс параметров. Источники: справочные таблицы плотности воздуха/гелия,
// сопротивление сферы при Re 1e4–1e5 (Cd≈0,47) и опыты со свободно всплывающими шарами (вихревой след, Cd до ~0,6),
// присоединённая масса сферы = ½·ρ·V, плоского диска поперёк потока = 8/3·ρ·a³.
const BENCH_REAL=Object.freeze({
 air:{lo:1.188,mid:1.196,hi:1.204,note:'воздух в помещении 20–24 °C, 101 кПа'},
 helium:{lo:.170,mid:.185,hi:.215,note:'баллонный гелий 95–99 % + избыточное давление латекса 1–3 кПа'},
 cdLatex:{lo:.45,mid:.5,hi:.6,note:'капля/сфера, Re 1e4–1e5; при всплытии вихревой след'},
 cdFoil:{lo:1.0,mid:1.15,hi:1.3,note:'плоская фигура поперёк потока'},
 shell:{lo:.85,mid:1,hi:1.25,note:'масса оболочки относительно табличной (партия, Hi-Float)'},
 ribbon:{lo:.00020,mid:.00028,hi:.00035,note:'лента 5 мм, кг на метр'},
 g:9.81,
});
const benchClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const benchTick=()=>new Promise(r=>setTimeout(r,0));

// --- эталонная модель товара ---
function benchProductList(){
 const list=SEMPERTEX_DATA.map(d=>({kind:'latex',sizeCm:d.maxDiameterCm,finish:'fashion'}));
 for(const kind of Object.keys(FOIL_SHAPE_SIZES))for(const sizeCm of FOIL_SHAPE_SIZES[kind])list.push({kind,sizeCm});
 list.push({kind:'foilDigit',sizeCm:102,digit:8});return list;
}
function benchLabel(p){return p.kind==='latex'?'Латекс '+p.sizeCm+' см':p.kind==='foilDigit'?'Цифра '+p.digit+' · '+p.sizeCm+' см':(FOIL_SHAPES[p.kind]?.label||p.kind)+' '+p.sizeCm+' см'}
// Геометрия и массы товара так, как их знает движок (объём газа, масса оболочки, габариты).
function benchGeometry(p){
 const s=productSpec(p),box=s.geometry.boundingBox,w=box.max.x-box.min.x,h=box.max.y-box.min.y,d=box.max.z-box.min.z,foil=s.kind!=='latex';
 const gasDensity=s.gas==='air'?AIR_DENSITY:.1786,shellEngine=Math.max(0,s.mass-gasDensity*s.volume);
 // Площадь сечения поперёк движения: латекс — круг по наибольшему диаметру, фольга — силуэт (≈80 % габарита).
 const area=foil?.8*w*h:Math.PI*(Math.max(w,d)/2)**2;
 // Присоединённая масса: латекс — ½ρV; фольга поперёк потока — как диск равной площади.
 const aEq=Math.sqrt(area/Math.PI),addedK=foil?(8/3)*aEq**3:.5*s.volume;
 // Центр шара от узла (для длины маятника).
 const tieToCenter=foil?h/2:Math.max(.02,(box.max.y+box.min.y)/2-s.tie+(box.max.y-box.min.y)/2*0+0);
 return {spec:s,w,h,d,foil,air:s.gas==='air',volume:s.volume,shellEngine,engineMass:s.mass,area,addedK,tieToCenter:Math.abs(tieToCenter)};
}
// Чистая подъёмная сила, масса для разгона и сопротивление при заданном наборе параметров.
function benchReal(g,k,ribbonM=0){
 const R=BENCH_REAL,rho=R.air[k],gas=g.air?rho:R.helium[k==='lo'?'hi':k==='hi'?'lo':'mid'],shell=g.shellEngine*R.shell[k==='lo'?'hi':k==='hi'?'lo':'mid'];
 const cd=(g.foil?R.cdFoil:R.cdLatex)[k==='lo'?'hi':k==='hi'?'lo':'mid'],ribbon=ribbonM*R.ribbon[k==='lo'?'hi':k==='hi'?'lo':'mid'];
 const mass=shell+gas*g.volume,lift=(rho-gas)*g.volume*R.g-shell*R.g-ribbon*R.g,added=rho*g.addedK;
 // Cd зависит от числа Рейнольдса (Клифт–Говен для сферы): на малых скоростях воздух «вязче».
 // Для латекса нормируем так, чтобы при 2 м/с был Cd из коридора; плоская фольга от Re почти не зависит.
 const D=Math.max(g.w,g.d),nu=1.5e-5,cdRe=v=>{const Re=Math.max(1,v*D/nu);return 24/Re*(1+.15*Re**.687)+.42/(1+42500*Re**-1.16)},norm=cd/cdRe(2);
 const cdAt=v=>g.foil?cd:norm*cdRe(Math.max(v,1e-4));
 return {rho,gas,shell,cd,mass,added,inertial:mass+added,lift,dragK:.5*rho*cd*g.area,dragAt:v=>.5*rho*cdAt(v)*g.area};
}
// «lo» — самый вялый реальный шар (меньше подъём, больше сопротивление), «hi» — самый бодрый.
function benchBand(fn){const lo=fn('lo'),mid=fn('mid'),hi=fn('hi');return {lo:Math.min(lo,hi),mid,hi:Math.max(lo,hi)}}

// Эталонный маятник на ленте в вертикальной плоскости: шар на расстоянии L от узла на грузике,
// грузик может двигаться по x по закону ax(t). Силы: подъём, квадратичное сопротивление, инерция с присоединённой массой.
function benchPendulum(r,L,{theta0=0,anchor=null,duration=20,dt=1/1200}={}){
 let th=theta0,om=0,t=0,ax=0,vx=0;const out=[];const every=Math.round(1/60/dt);let n=0;
 const acc=(th,om,vx,ax)=>{const vt=L*om,v={x:vx+vt*Math.cos(th),y:-vt*Math.sin(th)},sp=Math.hypot(v.x,v.y),k=r.dragAt(sp),D={x:-k*sp*v.x,y:-k*sp*v.y},tan={x:Math.cos(th),y:-Math.sin(th)};
  return (-r.lift*Math.sin(th)+D.x*tan.x+D.y*tan.y)/(r.inertial*L)-ax*Math.cos(th)/L};
 while(t<duration){
  if(anchor){const a=anchor(t);ax=a.ax;vx=a.vx}
  // RK4 по (th, om) при постоянных vx, ax на шаге
  const k1o=acc(th,om,vx,ax),k1t=om,k2o=acc(th+k1t*dt/2,om+k1o*dt/2,vx,ax),k2t=om+k1o*dt/2,k3o=acc(th+k2t*dt/2,om+k2o*dt/2,vx,ax),k3t=om+k2o*dt/2,k4o=acc(th+k3t*dt,om+k3o*dt,vx,ax),k4t=om+k3o*dt;
  th+=dt*(k1t+2*k2t+2*k3t+k4t)/6;om+=dt*(k1o+2*k2o+2*k3o+k4o)/6;t+=dt;if(++n%every===0)out.push([t,th]);
 }return out;
}
// Эталонное всплытие: m_i·dv/dt = F − k·v², до потолка.
function benchRise(r,distance,dt=1/1200){let v=0,y=0,t=0;while(y<distance&&t<30){v+=dt*(r.lift-r.dragAt(v)*v*v)/r.inertial;y+=v*dt;t+=dt}return {time:t,speed:v,terminal:(()=>{let v=1;for(let i=0;i<40;i++)v=Math.sqrt(Math.max(0,r.lift)/r.dragAt(v));return v})()}}

// --- разбор кривой угла ---
function benchSwing(series,{from=0}={}){
 const s=series.filter(([t])=>t>=from),cross=[],peaks=[];
 for(let i=1;i<s.length;i++){if(Math.sign(s[i][1])!==Math.sign(s[i-1][1])&&s[i-1][1]!==0){const [t0,a0]=s[i-1],[t1,a1]=s[i];cross.push(t0+(t1-t0)*a0/(a0-a1))}}
 for(let i=1;i<s.length-1;i++)if(Math.abs(s[i][1])>=Math.abs(s[i-1][1])&&Math.abs(s[i][1])>Math.abs(s[i+1][1]))peaks.push([s[i][0],Math.abs(s[i][1])]);
 const halves=cross.slice(1).map((c,i)=>c-cross[i]),period=halves.length?2*halves.slice(0,6).reduce((a,b)=>a+b,0)/Math.min(6,halves.length):null;
 const ratio=peaks.length>1?peaks[1][1]/peaks[0][1]:null;
 const limit=2*Math.PI/180;let settle=null;for(let i=s.length-1;i>=0;i--)if(Math.abs(s[i][1])>limit){settle=i===s.length-1?null:s[i][0]-from;break}if(settle===null&&Math.abs(s[s.length-1]?.[1]??0)<=limit)settle=0;
 return {period,halfDecay:ratio,peaks:peaks.slice(0,6).map(([t,a])=>[+(t-from).toFixed(2),+(a*180/Math.PI).toFixed(1)]),settle};
}
const deg=a=>a==null?null:+(a*180/Math.PI).toFixed(1),fix=(v,n=3)=>v==null||!Number.isFinite(v)?null:+v.toFixed(n);

// --- работа с живым миром ---
function benchClear(){for(const f of [...fountains])removeFountain(f,false);selectedFountainId=null}
async function benchRun(seconds,each=null){const n=Math.round(seconds/DT);for(let i=0;i<n;i++){step();if(each)each(i*DT+DT);if(i%90===89)await benchTick()}}
function benchAnchor(b){const w=getWeight(b.weightId),p=w.body.translation();return {x:p.x,y:p.y+WEIGHT_TIE_Y,z:p.z}}
function benchAngle(b){const a=benchAnchor(b),c=b.body.worldCom();return Math.atan2(c.x-a.x,c.y-a.y)}
async function benchSingle(product,length,x=0,z=0){
 benchClear();await ensureProductAssets(product);const pos=loosePosition(product,'single',Math.min(length,looseMaxLength(product,'single')),{x,z});
 const f=await addFountain(1,pos,{mode:'single',height:length,products:[product],colors:['#f3bdbb'],positions:[pos],restorePlacement:true});
 f.targetHeight=length;await benchRun(4);return {f,b:f.balloons[0],w:f.weight};
}
function benchRotateAbout(b,anchor,theta){
 const p=b.body.translation(),dx=p.x-anchor.x,dy=p.y-anchor.y,c=Math.cos(theta),s=Math.sin(theta);
 b.body.setTranslation({x:anchor.x+dx*c+dy*s,y:anchor.y-dx*s+dy*c,z:p.z},true);
 const q=b.body.rotation(),r=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),-theta).multiply(new THREE.Quaternion(q.x,q.y,q.z,q.w));
 b.body.setRotation({x:r.x,y:r.y,z:r.z,w:r.w},true);b.body.setLinvel({x:0,y:0,z:0},true);b.body.setAngvel({x:0,y:0,z:0},true);
}
function benchEngineParams(b){const m=b.body.mass(),ma=b.addedMass||0;return {mass:m-ma,addedMass:ma,buoyancy:b.buoyancy,lift:b.buoyancy-(m-ma)*GRAVITY,linDamp:b.body.linearDamping(),angDamp:b.body.angularDamping(),airModel:!!b.air}}
function benchVerdict(value,band,tol=.1){if(value==null||!band)return 'нет данных';const lo=band.lo*(1-tol),hi=band.hi*(1+tol);return value<lo?'ниже реальности':value>hi?'выше реальности':'в коридоре'}
const bandFix=(b,n=2)=>({lo:fix(b.lo,n),mid:fix(b.mid,n),hi:fix(b.hi,n)});

// --- опыты ---
const BENCH_EXPERIMENTS={
 // 1. Подъёмная сила и массы всех товаров: движок против реальности.
 async lift(){
  const rows=[];for(const p of benchProductList()){await ensureProductAssets(p);const g=benchGeometry(p),engLift=(AIR_DENSITY-(g.air?AIR_DENSITY:.1786))*g.volume*GRAVITY-g.shellEngine*GRAVITY;
   const lift=benchBand(k=>benchReal(g,k).lift/BENCH_REAL.g*1000),lift1m=benchBand(k=>benchReal(g,k,1).lift/BENCH_REAL.g*1000),added=benchBand(k=>benchReal(g,k).added*1000);
   rows.push({product:benchLabel(p),volumeL:fix(g.volume*1000,1),shellG:fix(g.shellEngine*1000,1),areaM2:fix(g.area,3),
    engine:{massG:fix(g.engineMass*1000,1),liftG:fix(engLift/GRAVITY*1000,1),addedG:0},
    real:{liftG:bandFix(lift,1),liftWith1mRibbonG:bandFix(lift1m,1),addedG:bandFix(added,1)},
    verdict:benchVerdict(engLift/GRAVITY*1000,lift)});await benchTick()}
  return {title:'Подъёмная сила и масса',rows};
 },
 // 2. Всплытие без ленты от пола до потолка.
 async rise(){
  const out=[];for(const sizeCm of [23,30,45]){const p={kind:'latex',sizeCm,finish:'fashion'},{b}=await benchSingle(p,.6),g=benchGeometry(p);
   if(b.joint){world.removeImpulseJoint(b.joint,true);b.joint=null}
   const start=.05-g.spec.geometry.boundingBox.min.y;b.body.setTranslation({x:0,y:start,z:0},true);b.body.setRotation({x:0,y:0,z:0,w:1},true);b.body.setLinvel({x:0,y:0,z:0},true);b.body.setAngvel({x:0,y:0,z:0},true);
   const distance=ROOM_HEIGHT-.05-(g.spec.geometry.boundingBox.max.y-g.spec.geometry.boundingBox.min.y);let t=0,vmax=0,hit=null;
   await benchRun(6,tt=>{const p=b.body.translation(),v=b.body.linvel().y;vmax=Math.max(vmax,v);if(hit==null&&p.y-start>=distance-.01)hit=tt;t=tt});
   const time=benchBand(k=>benchRise(benchReal(g,k),distance).time),speed=benchBand(k=>benchRise(benchReal(g,k),distance).speed),terminal=benchBand(k=>benchRise(benchReal(g,k),distance).terminal);
   out.push({product:benchLabel(p),distanceM:fix(distance,2),engine:{timeS:fix(hit,2),maxSpeed:fix(vmax,2)},real:{timeS:bandFix(time),speedAtCeiling:bandFix(speed),terminalSpeed:bandFix(terminal)},verdict:{time:benchVerdict(hit,time,.15),speed:benchVerdict(vmax,speed,.15)}})}
  benchClear();return {title:'Всплытие к потолку без ленты',rows:out};
 },
 // 3. Качание на ленте: отклонить на 30° и отпустить.
 async swing(){
  const out=[];for(const [sizeCm,len] of [[30,.5],[30,1.2],[45,1.0]]){const p={kind:'latex',sizeCm,finish:'fashion'},{b}=await benchSingle(p,len),g=benchGeometry(p),anchor=benchAnchor(b),L=Math.hypot(...['x','y','z'].map(k=>b.body.worldCom()[k]-anchor[k]));
   benchRotateAbout(b,anchor,30*Math.PI/180);const series=[];await benchRun(20,t=>series.push([t,benchAngle(b)]));const e=benchSwing(series);
   const ref=['lo','mid','hi'].map(k=>benchSwing(benchPendulum(benchReal(g,k,len),L,{theta0:30*Math.PI/180})));
   const band=key=>({lo:fix(Math.min(...ref.map(r=>r[key]??Infinity)),2),mid:fix(ref[1][key],2),hi:fix(Math.max(...ref.map(r=>r[key]??-Infinity)),2)});
   out.push({product:benchLabel(p),ribbonM:len,pendulumM:fix(L,2),engine:{periodS:fix(e.period,2),secondPeakRatio:fix(e.halfDecay,2),settleS:fix(e.settle,1),peaksDeg:e.peaks},real:{periodS:band('period'),secondPeakRatio:band('halfDecay'),settleS:band('settle'),peaksDeg:ref[1].peaks},
    verdict:{period:benchVerdict(e.period,band('period')),settle:benchVerdict(e.settle,band('settle'),.2)},engineParams:benchEngineParams(b)})}
  benchClear();return {title:'Качание на ленте (отпустили с 30°)',rows:out};
 },
 // 4–5. Ведём грузик ровно, потом резко останавливаем: угол отставания, заброс, успокоение.
 async carry(){
  const out=[];for(const speed of [.5,1.0]){const p={kind:'latex',sizeCm:30,finish:'fashion'},len=1.0,{b,w}=await benchSingle(p,len,-1.6,0),g=benchGeometry(p),anchor0=benchAnchor(b),L=Math.hypot(...['x','y','z'].map(k=>b.body.worldCom()[k]-anchor0[k]));
   const dist=Math.min(2.8,speed*4),moveT=dist/speed,x0=w.body.translation().x,series=[];let t=0;
   const n=Math.round((moveT+12)/DT);for(let i=0;i<n;i++){t=i*DT;const x=x0+Math.min(dist,speed*t);queueWeightMove(w,{x,z:0});step();series.push([t+DT,benchAngle(b)]);if(i%90===89)await benchTick()}
   const steady=series.filter(([tt])=>tt>moveT-1&&tt<moveT).map(s=>s[1]),lag=steady.reduce((a,v)=>a+v,0)/Math.max(1,steady.length),after=benchSwing(series,{from:moveT});
   const overshoot=Math.max(...series.filter(([tt])=>tt>moveT).map(([,a])=>Math.sign(-lag)*a),0);
   const anchorFn=tt=>tt<moveT?{ax:0,vx:speed}:{ax:0,vx:0};
   const ref=['lo','mid','hi'].map(k=>{const r=benchReal(g,k,len),s=benchPendulum(r,L,{anchor:anchorFn,duration:moveT+12}),st=s.filter(([tt])=>tt>moveT-1&&tt<moveT).map(v=>v[1]),lg=st.reduce((a,v)=>a+v,0)/Math.max(1,st.length);
    return {lag:Math.abs(lg),over:Math.max(...s.filter(([tt])=>tt>moveT).map(([,a])=>Math.sign(-lg)*a),0),settle:benchSwing(s,{from:moveT}).settle,steadyLag:Math.atan(r.dragAt(speed)*speed*speed/r.lift)}});
   const band=(key,f=v=>v)=>({lo:fix(f(Math.min(...ref.map(r=>r[key]??Infinity))),1),mid:fix(f(ref[1][key]),1),hi:fix(f(Math.max(...ref.map(r=>r[key]??-Infinity))),1)}),d=v=>v*180/Math.PI;
   out.push({product:benchLabel(p),speed,ribbonM:len,engine:{lagDeg:deg(Math.abs(lag)),overshootDeg:deg(overshoot),settleS:fix(after.settle,1)},real:{lagDeg:band('lag',d),steadyLagDeg:band('steadyLag',d),overshootDeg:band('over',d),settleS:band('settle')},
    verdict:{lag:benchVerdict(d(Math.abs(lag)),band('lag',d),.15),settle:benchVerdict(after.settle,band('settle'),.2)}})}
  benchClear();return {title:'Перенос грузика и резкая остановка',rows:out};
 },
 // 6. Фонтан 1+3+3 в покое и после переноса на 1 м.
 async fountain(){
  benchClear();const f=await createFountainPlanned(7,{x:-.5,z:0},{baseSize:30});await benchRun(10);const w=f.weight,wp=w.body.translation();
  const shape=f.balloons.map(b=>{const c=b.body.worldCom();return {role:b.fountainRole||'',heightM:fix(c.y,2),radiusM:fix(Math.hypot(c.x-wp.x,c.z-wp.z),2)}});
  const jitter=Math.max(...f.balloons.map(b=>{const v=b.body.linvel();return Math.hypot(v.x,v.y,v.z)}));
  const series=[];let t=0;const x0=wp.x;for(let i=0;i<Math.round(14/DT);i++){t=i*DT;queueWeightMove(w,{x:x0+Math.min(1,t),z:0});step();series.push([t,Math.max(...f.balloons.map(b=>{const v=b.body.linvel();return Math.hypot(v.x,v.y,v.z)}))]);if(i%90===89)await benchTick()}
  let settle=null;for(let i=series.length-1;i>=0;i--)if(series[i][1]>.03){settle=series[i][0]-1;break}
  benchClear();return {title:'Фонтан 1+3+3',rows:[{restJitterMs:fix(jitter,4),shape,afterMove1m:{settleS:fix(settle,1),note:'время, пока любой шар быстрее 3 см/с, после остановки'},real:{settleS:{lo:2,mid:3,hi:5},note:'ориентир по эталонному маятнику; фото фонтанов студии — для формы'}}]};
 },
 // 7. 40 шаров под потолком: дрожь и засыпание.
 async ceiling(){
  benchClear();for(let i=0;i<40;i++)await addLoose('ceiling',{kind:'latex',sizeCm:30,finish:'fashion'},'#f3bdbb');await benchRun(12);
  const v=balloons.map(b=>{const l=b.body.linvel();return Math.hypot(l.x,l.y,l.z)});const sleeping=balloons.filter(b=>b.body.isSleeping()).length;
  const r={title:'40 шаров под потолком',rows:[{count:balloons.length,maxSpeedMs:fix(Math.max(...v),4),meanSpeedMs:fix(v.reduce((a,b)=>a+b,0)/v.length,4),sleeping,verdict:Math.max(...v)<.01?'спокойно':'дрожат'}]};benchClear();return r;
 },
 // 8. 100 шаров надолго с порывом раз в 15 с: энергия не копится, нет «взрывов», время шага.
 async endurance({seconds=120}={}){
  benchClear();for(let i=0;i<4;i++)await createFountainPlanned(7,{x:[-1.2,1.2,-1.2,1.2][i],z:[-1.2,-1.2,1.2,1.2][i]},{baseSize:30});
  while(balloons.length<100)await addLoose('ceiling',{kind:'latex',sizeCm:30,finish:'fashion'},'#f3bdbb');
  const energy=[],t0=performance.now();let maxV=0,steps=0;
  await benchRun(seconds,t=>{steps++;if(steps%900===0)for(const b of balloons){const k=b.id*2.399963+steps;b.body.applyImpulse({x:.006*Math.cos(k),y:0,z:.006*Math.sin(k)},true)}/* порыв раз в 15 с */if(steps%60===0){let e=0;for(const b of balloons){const v=b.body.linvel();const s=v.x*v.x+v.y*v.y+v.z*v.z;e+=.5*b.body.mass()*s;maxV=Math.max(maxV,Math.sqrt(s))}energy.push(fix(e*1e6,3))}});
  const ms=(performance.now()-t0)/steps,late=energy.slice(-10),early=energy.slice(10,20);
  const r={title:'100 шаров, '+seconds+' с',rows:[{balloons:balloons.length,msPerStep:fix(ms,2),maxSpeedMs:fix(maxV,3),energyMicroJ:{early:early,late:late},verdict:maxV>1.5?'взрыв':(late.reduce((a,b)=>a+b,0)>early.reduce((a,b)=>a+b,0)*1.5+1?'энергия растёт':'стабильно')}]};benchClear();return r;
 },
};
// Модель «как в жизни» в цифрах для одного товара — пригодится и при правке физики.
function benchRealParams(product){const g=benchGeometry(product),r=benchReal(g,'mid');return {volume:g.volume,area:g.area,addedMass:r.added,dragK:r.dragK,lift:r.lift,mass:r.mass}}
async function runPhysicsBench(names=Object.keys(BENCH_EXPERIMENTS),opts={}){
 if(testing)throw Error('Стенд уже идёт');testing=true;const results={version:'v66',airModel:AIR_MODEL,real:BENCH_REAL,engine:{air:AIR_DENSITY,helium:.1786,linearDamping:FOUNTAIN_LINEAR_DAMPING,angularDamping:FOUNTAIN_ANGULAR_DAMPING,friction:FOUNTAIN_BALLOON_FRICTION,dt:DT},experiments:{}};
 try{for(const n of names){const t0=performance.now();try{results.experiments[n]=await BENCH_EXPERIMENTS[n](opts[n]||{})}catch(e){results.experiments[n]={error:String(e?.message||e)}}results.experiments[n].ms=Math.round(performance.now()-t0);bus.emit('benchProgress',{name:n})}}
 finally{benchClear();testing=false}return results;
}
