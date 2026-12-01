// Заставка «E · Обводка PRO» (утверждена 29.11.2026, design/constructor-loader).
// Обычный скрипт в начале <body>: стартует сразу, пока скачивается и разбирается большой модуль движка.
// Логотип ставится на экран ровно туда, где окажется логотип 3D-стены при стартовой камере,
// поэтому при передаче кадра движку шва нет. Математика проекции повторяет камеру движка (без Three.js).
// Персонажа нет: медленная сеть — тихое предупреждение, ошибка — текст и «Повторить».
(function(){
 if(/[?&]lab(=|&|$)/.test(location.search))return; // старая лабораторная панель — без заставки
 const L=CS_LOGO,root=document.getElementById('csl');if(!root)return;root.hidden=false;
 const FOV=44,TARGET=[0,1.2,0],PUSH=1.05,LAG=.38,FILL=1.35,LINE=1.35;
 const desk=()=>innerWidth>=900;
 const pose=()=>desk()?{yaw:0,pitch:.24,distance:3.7}:{yaw:0,pitch:.28,distance:6};
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
 // центральная стена: текстура 2000×1200 на 5×3 м, плоскость z = −2,499, смотрит на +z
 const wall=(u,v)=>[u/2000*5-2.5,3-v/1200*3,-2.499];
 // Логотип на стене-картине стоит правее и выше центра кадра. На заставке камера (с того же места) смотрит
 // прямо в центр логотипа — он ровно посередине экрана; при отъезде взгляд плавно возвращается к центру комнаты.
 // По горизонтали — визуальный центр (надпись весит вдвое больше подписи), по вертикали — середина блока «надпись + подпись».
 const LOOK=(()=>{const m=L.crop.main,s=L.crop.sub,u=(2*(m[0]+m[2]/2)+(s[0]+s[2]/2))/3,top=Math.min(m[1],s[1]),bot=Math.max(m[1]+m[3],s[1]+s[3]);return wall(u,(top+bot)/2)})();
 function project(pts,o,W,H){
  const p=[TARGET[0]+o.distance*Math.sin(o.yaw)*Math.cos(o.pitch),TARGET[1]+o.distance*Math.sin(o.pitch),TARGET[2]+o.distance*Math.cos(o.yaw)*Math.cos(o.pitch)];
  const f=norm(sub(LOOK,p)),r=norm(cross(f,[0,1,0])),u=cross(r,f),t=Math.tan(FOV*Math.PI/360),asp=W/H;
  return pts.map(X=>{const v=sub(X,p),z=dot(v,f);return [(dot(v,r)/(z*t*asp)+1)/2*W,(1-dot(v,u)/(z*t))/2*H]});
 }
 // прямоугольник w×h → четырёхугольник q (гомография → CSS matrix3d)
 function m3d(w,h,q){
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3,den=dx1*dy2-dx2*dy1;
  const g=(dx3*dy2-dx2*dy3)/den,hh=(dx1*dy3-dx3*dy1)/den;
  const a=(x1-x0+g*x1)/w,b=(x3-x0+hh*x3)/h,c=x0,d=(y1-y0+g*y1)/w,e=(y3-y0+hh*y3)/h,f=y0;
  return `matrix3d(${a},${d},0,${g/w},${b},${e},0,${hh/h},0,0,1,0,${c},${f},0,1)`;
 }
 const svg=(w,h,inner)=>`<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block;overflow:visible">${inner}</svg>`;
 const [mw,mh]=[L.crop.main[2],L.crop.main[3]],[sw,shh]=[L.crop.sub[2],L.crop.sub[3]];
 root.innerHTML=`<div class="csl-bg"></div><div class="csl-scrim"></div>
  <div class="csl-word" style="width:${mw}px;height:${mh}px">${svg(mw,mh,`<defs><clipPath id="cslClip"><path clip-rule="evenodd" d="${L.vec.pink}${L.vec.mint}"/></clipPath></defs><path class="csl-vf pink" fill-rule="evenodd" d="${L.vec.pink}"/><path class="csl-vf mint" fill-rule="evenodd" d="${L.vec.mint}"/><image class="csl-tex" href="${L.tex.main}" x="0" y="0" width="${mw}" height="${mh}" clip-path="url(#cslClip)" preserveAspectRatio="none"/>`)}</div>
  <div class="csl-lines" style="width:${mw}px;height:${mh}px">${svg(mw,mh,L.outer.map(o=>o.h.map(d=>`<path class="csl-pl ${o.g}" data-x="${o.x}" data-x2="${o.x2}" pathLength="1" d="${d}"/>`).join('')).join(''))}</div>
  <div class="csl-subw"><div class="csl-sub" style="width:${sw}px;height:${shh}px">${svg(sw,shh,`<defs><clipPath id="cslClipS"><path clip-rule="evenodd" d="${L.vec.sub}"/></clipPath></defs><path class="csl-vf sub" fill-rule="evenodd" d="${L.vec.sub}"/><image class="csl-tex" href="${L.tex.sub}" x="0" y="0" width="${sw}" height="${shh}" clip-path="url(#cslClipS)" preserveAspectRatio="none"/>`)}</div></div>
  <p class="csl-text" role="status">Загружаем конструктор</p><button type="button" class="csl-retry" hidden>Повторить</button>`;
 const $=s=>root.querySelector(s),word=$('.csl-word'),lines=$('.csl-lines'),subEl=$('.csl-sub'),text=$('.csl-text');
 let center=[innerWidth/2,innerHeight*.42],scale=1;
 function place(){
  const W=innerWidth,H=innerHeight,o={...pose()};o.distance/=PUSH;
  const quad=(c)=>project([[c[0],c[1]],[c[0]+c[2],c[1]],[c[0]+c[2],c[1]+c[3]],[c[0],c[1]+c[3]]].map(([u,v])=>wall(u,v)),o,W,H);
  const qm=quad(L.crop.main),qs=quad(L.crop.sub);
  word.style.transform=lines.style.transform=m3d(mw,mh,qm);subEl.style.transform=m3d(sw,shh,qs);
  center=[(qm[0][0]+qm[2][0])/2,(qm[0][1]+qm[2][1])/2];scale=Math.hypot(qm[1][0]-qm[0][0],qm[1][1]-qm[0][1])/mw;
  root.style.setProperty('--cx',center[0]+'px');root.style.setProperty('--cy',center[1]+'px');
  root.style.setProperty('--sw',(1.5/scale).toFixed(2)); // обводка ~1,5 px на экране
 }
 place();addEventListener('resize',place);
 // задержки линий: слева направо, каждая — двумя половинами контура
 const pls=[...root.querySelectorAll('.csl-pl')],xs=pls.map(e=>[+e.dataset.x,+e.dataset.x2]),bl=Math.min(...xs.map(x=>x[0])),bw=Math.max(1,Math.max(...xs.map(x=>x[1]))-bl);
 pls.forEach((e,i)=>{const f0=(xs[i][0]-bl)/bw,f1=(xs[i][1]-bl)/bw;e.style.setProperty('--d',(f0*LINE*.7).toFixed(3)+'s');e.style.setProperty('--t',Math.max(.3,(f1-f0)*LINE*.7+.35).toFixed(3)+'s')});
 word.style.setProperty('--fs',LAG+'s');word.style.setProperty('--fd',FILL+'s');
 const later=(ms,fn)=>setTimeout(fn,ms);
 let logoDone,failed=false,handed=false;const logo=new Promise(r=>logoDone=r);
 requestAnimationFrame(()=>requestAnimationFrame(()=>{root.classList.add('draw');
  later((LAG+FILL*.8)*1000,()=>root.classList.add('subon'));
  later((LAG+FILL*.9)*1000,()=>root.classList.add('tex'));
  later((LAG+FILL+.55+.4)*1000,()=>logoDone()); // ~0,4 с паузы на готовом логотипе
  later((LAG+FILL+.55+6.5)*1000,()=>{if(!handed&&!failed)text.textContent='Медленное соединение — загрузка займёт больше времени'});
 }));
 window.CSLoader={
  pose,PUSH,LOOK,logo,
  // стена проявляется в темноте: фон уходит, остаётся тень-виньетка вокруг логотипа
  reveal(){handed=true;text.textContent='Загружаем конструктор';root.classList.add('wall')},
  dropLogo(){root.classList.add('nologo')},
  scrimOff(){root.classList.add('lit')},
  remove(){root.classList.add('gone');later(700,()=>root.remove());delete window.CSLoader},
  fail(msg){failed=true;root.classList.add('err');text.textContent='Не получилось загрузить конструктор. '+(msg||'');const b=$('.csl-retry');b.hidden=false;b.onclick=()=>location.reload()},
 };
})();
