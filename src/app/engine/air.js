// Воздух (v66): настоящее сопротивление и присоединённая масса вместо одинакового для всех «затухания» скорости.
// Стенд v65: шар всплывал в ~2,5 раза быстрее жизни, качался на ~40 % чаще и почти не отставал при переносе.
// Положение равновесия (посадка фонтанов, раскладка фонового расчёта) от этого не меняется — меняется только движение.
// Сравнение со старой физикой: ?physics=old (флаг ставит init.js).
let AIR_MODEL=true;
// Лента и узлы гасят качание (в жизни — ещё трение и сжатие воздуха между соседними шарами): сила против скорости шара
// относительно грузика композиции (у одиночного — его грузик; у фонтана гасит и раскачивание всей связки). На подъём без ленты и на равномерный перенос почти не влияет. ?ropeDamp= — подбор.
let ROPE_DAMPING=1.2;
const AIR_CD_LATEX=.5,AIR_CD_FOIL=1.15,AIR_CD_FOIL_EDGE=.9,AIR_NU=1.5e-5,AIR_LINEAR_DAMPING=.02;
const airCache=new Map();
// Сопротивление сферы зависит от числа Рейнольдса (Клифт–Говен); нормируем так, чтобы при 2 м/с был AIR_CD_LATEX.
const airCdRe=Re=>24/Re*(1+.15*Re**.687)+.42/(1+42500*Re**-1.16);
function airParams(spec){
 const key=spec.kind+':'+(spec.series||spec.sizeCm)+':'+(spec.digit??'');if(airCache.has(key))return airCache.get(key);
 const box=spec.geometry.boundingBox,w=box.max.x-box.min.x,h=box.max.y-box.min.y,d=box.max.z-box.min.z,foil=spec.kind!=='latex';
 let p;
 if(foil){
  // фольга плоская: поперёк (вдоль z) — большая площадь, ребром — малая; площадь силуэта ≈ 80 % габарита
  const broad=.8*w*h,aEq=Math.sqrt(broad/Math.PI);
  // присоединённая масса диска поперёк потока 8/3·ρ·a³, ребром ≈ 0; движок знает одну массу на тело — берём среднее по трём осям
  p={foil:true,D:Math.max(w,h),area:[.8*h*d,.8*w*d,broad],cd:[AIR_CD_FOIL_EDGE,AIR_CD_FOIL_EDGE,AIR_CD_FOIL],added:AIR_DENSITY*(8/3)*aEq**3/3};
 }else{
  const D=Math.max(w,d),A=Math.PI*(D/2)**2,norm=AIR_CD_LATEX/airCdRe(2*D/AIR_NU);
  p={foil:false,D,area:[A,A,A],cdAt:v=>norm*airCdRe(Math.max(1,v*D/AIR_NU)),added:.5*AIR_DENSITY*spec.volume};
 }
 airCache.set(key,p);return p;
}
// Сила сопротивления воздуха в мировых координатах: −½·ρ·Cd·A·|v|·v по осям самого шара.
let airQ=null,airQi=null,airV=null; /* THREE загружается при запуске — создаём при первом вызове */
function airDragForce(b){
 const a=b.air;if(!a)return null;if(!airQ){airQ=new THREE.Quaternion();airQi=new THREE.Quaternion();airV=new THREE.Vector3()}const v=b.body.linvel(),sp=Math.hypot(v.x,v.y,v.z);if(sp<1e-4)return null;
 const q=b.body.rotation();airQ.set(q.x,q.y,q.z,q.w);airQi.copy(airQ).invert();airV.set(v.x,v.y,v.z).applyQuaternion(airQi);
 const k=.5*AIR_DENSITY*sp,cdl=a.foil?null:a.cdAt(sp);
 airV.set(-k*(cdl??a.cd[0])*a.area[0]*airV.x,-k*(cdl??a.cd[1])*a.area[1]*airV.y,-k*(cdl??a.cd[2])*a.area[2]*airV.z).applyQuaternion(airQ);
 // явная схема: сила не должна за шаг развернуть скорость
 const lim=.9*b.body.mass()*sp/DT,fm=airV.length();if(fm>lim)airV.multiplyScalar(lim/fm);
 return airV;
}
