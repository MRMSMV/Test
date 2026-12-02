// Test products: illustrative physical estimates, not commercial SKUs.
const PRODUCT_RULES={latex:{topOnly:false},foilDigit:{topOnly:true},foilStar:{topOnly:false},foilHeart:{topOnly:false}};
// Agura-inspired contours. Dimensions and gas volumes: agreed Grabo references.
const FOIL_SHAPES=Object.freeze({
 // v66.6: размеры — надутые, для Agura/Flexmetal (номинал × доля надутого: звезда ≈0,84–0,88, сердце ≈0,77–0,80, цифра ≈0,80–0,84;
 // Agura 21″ звезда 45×43, Flexmetal цифра 40″ Slim → 81 см, цифры 40″ других марок 85–86, Qualatex 36″ звезда 80×76 / сердце 70×69). Ключ sizeCm — прежний (код товара).
 foilStar:{label:'Звезда',sizeCm:42,nominalInches:18,width:.40,height:.38,depth:.20,volume:.013,shellMass:.010,source:'Agura/Flexmetal 18″: номинал 46 см × 0,87',reference:'Grabo 192S00G 42×40×21'},
 foilHeart:{label:'Сердечко',sizeCm:37,nominalInches:18,width:.37,height:.36,depth:.20,volume:.013,shellMass:.010,source:'Grabo 183000MSPK',reference:'Agura 940387'}
});
const LARGE_FOIL_STAR=Object.freeze({label:'Звезда 36″',sizeCm:86,nominalInches:36,width:.79,height:.75,depth:.36,volume:.065,shellMass:.010*(.79*.75)/(.42*.40),inflatedSource:'Agura 36″ (91 см) × 0,87; Qualatex 36″ star 80×76 см, 0,060–0,071 м³',source:'Grabo 362S01WH',sourceUrl:'https://www.grabo-balloons.com/en/362s01wh-balloon-star-36inc-satin-white-white',massIsEstimate:true});
const MEDIUM_FOIL_STAR=Object.freeze({label:'Звезда Agura 30″',sizeCm:64,nominalInches:30,width:.64,height:.605,depth:.30,volume:.047,shellMass:.010*(.64*.605)/(.42*.40),source:'Agura 30″; inflated dimensions estimated by agreed midpoint',sourceUrl:'research/helium-correction-2026-11-14/sources.json',heliumSource:'ОПТШАР.РФ; rashod_geliya.xlsx, Замеры по моделям',measuredSpanCm:66,massIsEstimate:true,dimensionsAreEstimate:true});
const MEDIUM_FOIL_HEART=Object.freeze({label:'Сердечко Agura 30″',sizeCm:61,nominalInches:30,width:.61,height:.60,depth:.33,volume:.053,shellMass:.010*(.61*.60)/(.37*.36),source:'Agura 30″; inflated dimensions estimated by volume scaling',sourceUrl:'research/helium-correction-2026-11-14/sources.json',heliumSource:'ОПТШАР.РФ; rashod_geliya.xlsx, Замеры по моделям',measuredSpanCm:62,massIsEstimate:true,dimensionsAreEstimate:true});
const LARGE_FOIL_HEART=Object.freeze({label:'Сердечко 36″',sizeCm:75,nominalInches:36,width:.70,height:.69,depth:.38,volume:.111,shellMass:.010*(.70*.69)/(.37*.36),inflatedSource:'Agura 36″ (90 см) × 0,78; Qualatex 36″ heart 70×69 см, 4 cu ft',source:'Grabo 360S01WH',sourceUrl:'https://www.grabo-balloons.com/en/360s01wh-balloon-heart-36inc-satin-white-white',massIsEstimate:true});
const FOIL_SHAPE_SIZES=Object.freeze({foilStar:[42,64,86],foilHeart:[37,61,75]});
function foilShapeSpec(kind,sizeCm=FOIL_SHAPES[kind]?.sizeCm){if(kind==='foilHeart'&&sizeCm===61)return MEDIUM_FOIL_HEART;if(kind==='foilHeart'&&sizeCm===75)return LARGE_FOIL_HEART;if(kind==='foilStar'&&sizeCm===64)return MEDIUM_FOIL_STAR;if(kind==='foilStar'&&sizeCm===86)return LARGE_FOIL_STAR;const spec=FOIL_SHAPES[kind];if(!spec||spec.sizeCm!==sizeCm)throw Error('Неизвестный размер фигуры');return spec}
function foilSizeLabel(kind,sizeCm){const spec=foilShapeSpec(kind,sizeCm);return (spec.nominalInches?spec.nominalInches+'″ · ':'')+[spec.width,spec.height,spec.depth].map(v=>(v*100).toLocaleString('ru-RU',{maximumFractionDigits:1})).join('×')+' см'}
function isLargeTopProduct(p){return p?.kind==='latex'&&[60,91.5].includes(p.sizeCm)||p?.kind==='foilStar'&&[64,86].includes(p.sizeCm)||p?.kind==='foilHeart'&&[61,75].includes(p.sizeCm)}
const foilShapeCache=new Map();
function foilShapeData(kind,sizeCm=FOIL_SHAPES[kind]?.sizeCm){
 const key=kind+':'+sizeCm;if(foilShapeCache.has(key))return foilShapeCache.get(key);
 const spec=foilShapeSpec(kind,sizeCm),path=new THREE.Path();
 if(kind==='foilStar'){
  const points=Array.from({length:10},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,r=i%2?.48:1;return new THREE.Vector2(Math.cos(a)*r,Math.sin(a)*r)});
  for(let i=0;i<10;i++){const prev=points[(i+9)%10],v=points[i],next=points[(i+1)%10],a=v.clone().lerp(prev,.13),b=v.clone().lerp(next,.13);if(i===0)path.moveTo(a.x,a.y);else path.lineTo(a.x,a.y);path.quadraticCurveTo(v.x,v.y,b.x,b.y)}path.closePath();
 }else{
  path.moveTo(0,-.52);path.bezierCurveTo(-.12,-.39,-.50,-.12,-.50,.17);path.bezierCurveTo(-.50,.46,-.20,.58,0,.31);path.bezierCurveTo(.20,.58,.50,.46,.50,.17);path.bezierCurveTo(.50,-.12,.12,-.39,0,-.52);path.closePath();
 }
 let outline=path.getPoints(48);if(outline[0].distanceTo(outline.at(-1))<1e-8)outline.pop();
 const normalize=points=>{const xs=points.map(p=>p.x),ys=points.map(p=>p.y),xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);return points.map(p=>new THREE.Vector2((p.x-(xmin+xmax)/2)*spec.width/(xmax-xmin),(p.y-(ymin+ymax)/2)*spec.height/(ymax-ymin)))};
 outline=normalize(outline);
 const N=160,R=16,boundary=[];
 // Radial intersection retains the star valleys and the heart's upper notch.
 for(let n=0;n<N;n++){const a=2*Math.PI*n/N,dx=Math.cos(a),dy=Math.sin(a);let best=Infinity;
  for(let i=0;i<outline.length;i++){const p=outline[i],q=outline[(i+1)%outline.length],ex=q.x-p.x,ey=q.y-p.y,den=dx*ey-dy*ex;if(Math.abs(den)<1e-10)continue;const t=(p.x*ey-p.y*ex)/den,u=(p.x*dy-p.y*dx)/den;if(t>0&&u>=-1e-8&&u<=1+1e-8)best=Math.min(best,t)}
  if(!Number.isFinite(best))throw Error('Не удалось построить контур фигуры');boundary.push(new THREE.Vector2(dx*best,dy*best));
 }
 const edge=normalize(boundary),positions=[],indices=[];
 // Solve a membrane height field across the silhouette to avoid radial ridges.
 const G=80,field=new Float64Array(G*G),inside=new Uint8Array(G*G),sx=spec.width/(G-1),sy=spec.height/(G-1);
 for(let y=1;y<G-1;y++)for(let x=1;x<G-1;x++){const px=x*sx-spec.width/2,py=y*sy-spec.height/2;let hit=false;for(let a=0,b=edge.length-1;a<edge.length;b=a++){const p=edge[a],q=edge[b];if((p.y>py)!==(q.y>py)&&px<(q.x-p.x)*(py-p.y)/(q.y-p.y)+p.x)hit=!hit}inside[y*G+x]=hit?1:0}
 const wx=1/(sx*sx),wy=1/(sy*sy),den=2*(wx+wy);
 for(let iteration=0;iteration<350;iteration++)for(let y=1;y<G-1;y++)for(let x=1;x<G-1;x++){const i=y*G+x;if(inside[i]){const target=(1+wx*(field[i-1]+field[i+1])+wy*(field[i-G]+field[i+G]))/den;field[i]+=1.6*(target-field[i])}}
 const maxField=Math.max(...field);
 const rawHeight=(x,y)=>{const gx=THREE.MathUtils.clamp((x+spec.width/2)/sx,0,G-1.00001),gy=THREE.MathUtils.clamp((y+spec.height/2)/sy,0,G-1.00001),ix=Math.floor(gx),iy=Math.floor(gy),tx=gx-ix,ty=gy-iy,i=iy*G+ix;return Math.sqrt(Math.max(0,(field[i]*(1-tx)*(1-ty)+field[i+1]*tx*(1-ty)+field[i+G]*(1-tx)*ty+field[i+G+1]*tx*ty)/maxField))};
 let maxSample=rawHeight(0,0);for(let r=1;r<R;r++){const t=Math.sin(r/R*Math.PI/2);for(const e of edge)maxSample=Math.max(maxSample,rawHeight(e.x*t,e.y*t))}
 const heightAt=(x,y)=>spec.depth/2*rawHeight(x,y)/maxSample;
 for(let side=0;side<2;side++){
  const sign=side===0?1:-1,offset=positions.length/3;positions.push(0,0,sign*heightAt(0,0));
  for(let r=1;r<=R;r++){const angle=r/R*Math.PI/2,t=Math.sin(angle),z=sign*spec.depth/2*Math.cos(angle);for(let n=0;n<N;n++){const x=edge[n].x*t,y=edge[n].y*t;positions.push(x,y,r===R?0:sign*heightAt(x,y))}}
  const tri=(a,b,c)=>{if(side===0)indices.push(a,b,c);else indices.push(a,c,b)};
  for(let n=0;n<N;n++)tri(offset,offset+1+n,offset+1+(n+1)%N);
  for(let r=1;r<R;r++)for(let n=0;n<N;n++){const a=offset+1+(r-1)*N+n,b=offset+1+(r-1)*N+(n+1)%N,c=offset+1+r*N+n,d=offset+1+r*N+(n+1)%N;tri(a,c,b);tri(b,c,d)}
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
 // Twenty convex sectors follow the same puff surface; unlike a single hull they retain concavities.
 const hulls=[],parts=[];
 for(let sector=0;sector<20;sector++){const verts=[],lo={x:Infinity,y:Infinity,z:Infinity},hi={x:-Infinity,y:-Infinity,z:-Infinity};
  const push=(x,y,z)=>{verts.push(x,y,z);for(const [k,v] of Object.entries({x,y,z})){lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)}};
  push(0,0,heightAt(0,0));push(0,0,-heightAt(0,0));
  for(let n=sector*8;n<=sector*8+8;n++)for(let r=1;r<=R;r++){const t=Math.sin(r/R*Math.PI/2),e=edge[n%N],z=r===R?0:heightAt(e.x*t,e.y*t);push(e.x*t,e.y*t,z);push(e.x*t,e.y*t,-z)}
  hulls.push(new Float32Array(verts));const c={x:(lo.x+hi.x)/2,y:(lo.y+hi.y)/2,z:(lo.z+hi.z)/2};parts.push({...c,r:Math.hypot(hi.x-lo.x,hi.y-lo.y,hi.z-lo.z)/2});
 }
 const seamCurve=new THREE.CatmullRomCurve3(edge.map(p=>new THREE.Vector3(p.x,p.y,0)),true),seamGeometry=new THREE.TubeGeometry(seamCurve,160,.0012,4,true);
 const tie=edge[N*3/4].y-.012;
 const data={...spec,geometry,seamGeometry,hulls,parts,tie,top:spec.height/2,radius:spec.width/2,mass:spec.shellMass+.1786*spec.volume};foilShapeCache.set(key,data);return data;
}
function createFoilShapeVisual(b,spec,material){
 const shell=new THREE.Mesh(spec.geometry,material);shell.userData={picker:'balloon',balloonId:b.id};b.visual.add(shell);
 const seamMaterial=new THREE.MeshStandardMaterial({color:new THREE.Color(b.color).multiplyScalar(.76),metalness:.45,roughness:.48}),seam=new THREE.Mesh(spec.seamGeometry,seamMaterial);seam.userData={picker:'balloon',balloonId:b.id};b.visual.add(seam);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.007,.003,.012,8),material);neck.position.set(0,spec.tie+.006,0);neck.scale.z=.3;neck.userData={picker:'balloon',balloonId:b.id,ownedGeometry:true};b.visual.add(neck);
}

const EDITOR_COLORS=[['Розовый',0xf0bbc8],['Мятный',0xa5daca],['Золотой',0xf3cf84],['Сиреневый',0xb9b1e9],['Голубой',0xa8d1ed],['Белый',0xfaf7f2]];

const FOIL_CHROME_COLORS=Object.freeze([['Золото · Хром',0xffbf40],['Серебро · Хром',0xffffff],['Красный · Хром',0xe51d2b]]);
let foilChromeEnvironment=null;
function getFoilChromeEnvironment(){
 if(foilChromeEnvironment)return foilChromeEnvironment;
 const room=new THREE.Scene();room.background=new THREE.Color(0xb2b5b9);
 for(const [pos,size,color,power]of [[[-3,2,4],[2.5,5],0xffffff,2.8],[[3,1.2,3],[1.4,4.5],0xffffff,2.1],[[0,5,-1],[4,3],0xffffff,2.4],[[3,0,4],[1.8,4.5],0x35393d,1],[[0,-3,4],[4,1],0xbcb7ae,1]]){
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(...size),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));panel.material.color.multiplyScalar(power);panel.position.set(...pos);panel.lookAt(0,0,0);room.add(panel);
 }
 const pmrem=new THREE.PMREMGenerator(renderer);foilChromeEnvironment=pmrem.fromScene(room,.02,.1,20).texture;pmrem.dispose();for(const o of room.children){o.geometry.dispose();o.material.dispose()}return foilChromeEnvironment;
}
function applyFoilChrome(b){
 const red=b.color===0xe51d2b,env=getFoilChromeEnvironment();
 b.visual.traverse(o=>{if(!o.isMesh)return;const m=o.material,body=o===b.visual.children[0];m.metalness=1;m.roughness=body?(red?.25:.24):(red?.31:.30);m.envMap=env;m.envMapIntensity=red?1.10:1.05;if('clearcoat'in m){m.clearcoat=.16;m.clearcoatRoughness=.14}if(m.bumpMap)m.bumpScale=red?.0035:.005;if(body)m.color.setHex(b.color);m.needsUpdate=true});
}

const foilReflectionStates=new Map();
let foilPmrem=null,foilReflectionCards=null,foilReflectionNext=0,foilReflectionCursor=0;
const foilReflectionMobile=()=>window.matchMedia('(pointer:coarse)').matches||innerWidth<=750;
function releaseFoilReflection(id){const state=foilReflectionStates.get(id);if(!state)return;scene.remove(state.camera);state.pmrem?.dispose();state.target.texture.dispose();state.target.dispose();foilReflectionStates.delete(id)}
function releaseFountainFoilReflections(id){for(const [key,state]of foilReflectionStates)if(state.fountainId===id)releaseFoilReflection(key)}
function getFoilReflectionCards(){
 if(foilReflectionCards)return foilReflectionCards;
 foilReflectionCards=[];for(const [offset,size,color,power]of [[[-1.4,.7,2.1],[1,2],0xffffff,2.8],[[1.7,.3,1.6],[.65,2],0xffffff,2.1],[[0,1.3,1.6],[2,.35],0x30343b,1],[[0,1.5,0],[2,1],0xffffff,2.4]]){const mesh=new THREE.Mesh(new THREE.PlaneGeometry(...size),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));mesh.material.color.multiplyScalar(power);mesh.visible=false;scene.add(mesh);foilReflectionCards.push({mesh,offset:new THREE.Vector3(...offset)})}return foilReflectionCards;
}
function updateFoilReflections(now){
 if(document.hidden||now<foilReflectionNext)return;
 foilReflectionNext=now+(foilReflectionMobile()?500:160);
 const active=[...balloons.filter(b=>b.product?.foilFinish==='chrome'&&b.visual),...weights.filter(w=>w.visual).map(w=>({id:'weight:'+w.id,fountainId:w.fountainId,visual:w.visual,weight:w}))];
 for(const id of [...foilReflectionStates.keys()])if(!active.some(b=>b.id===id))releaseFoilReflection(id);
 if(!active.length){if(foilReflectionCards){for(const {mesh}of foilReflectionCards){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()}foilReflectionCards=null}return}
 // A recreated visual reuses only its own cached map, never a neighbour's map.
 for(const b of active){const cached=foilReflectionStates.get(b.id);if(cached?.captures)b.visual.traverse(o=>{if(o.isMesh&&(!b.weight||o.material.metalness===1))o.material.envMap=cached.pmrem.texture})}
 const signature=balloons.map(b=>{const p=b.body.translation(),q=b.body.rotation(),product=b.product;return [b.id,b.color,product?.kind,product?.sizeCm,product?.digit,product?.foilFinish,...[p.x,p.y,p.z].map(v=>Math.round(v*1000)),...[q.x,q.y,q.z,q.w].map(v=>Math.round(v*100))].join(',')}).join(';')+'|weights:'+weights.map(w=>{const p=w.body.translation();return [w.id,p.x.toFixed(3),p.y.toFixed(3),p.z.toFixed(3)].join(',')}).join(';');
 let owner=null;for(let i=0;i<active.length;i++){const index=(foilReflectionCursor+i)%active.length,candidate=active[index],cached=foilReflectionStates.get(candidate.id);if(cached?.retryAfter&&now<cached.retryAfter)continue;if(!cached||cached.signature!==signature){owner=candidate;foilReflectionCursor=(index+1)%active.length;break}}
 if(!owner)return;
 let state=foilReflectionStates.get(owner.id);if(!state){const size=foilReflectionMobile()?64:owner.weight?128:256,target=new THREE.WebGLCubeRenderTarget(size,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cube=new THREE.CubeCamera(.02,15,target);scene.add(cube);state={target,camera:cube,signature:null,captures:0,size,fountainId:owner.fountainId};foilReflectionStates.set(owner.id,state)}
 const center=owner.weight?vec(owner.weight.body.translation()).add(new THREE.Vector3(0,.01264,0)):new THREE.Box3().setFromObject(owner.visual).getCenter(new THREE.Vector3()),cards=getFoilReflectionCards(),backup=[],seen=new Set(),wasVisible=owner.visual.visible;
 // Single reflection bounce: every other chrome figure remains visible with its static environment.
 for(const b of active)b.visual.traverse(o=>{if(o.isMesh&&(!b.weight||o.material.metalness===1)&&!seen.has(o.material)){seen.add(o.material);backup.push([o.material,o.material.envMap]);o.material.envMap=getFoilChromeEnvironment()}});
 let ok=false;const start=performance.now();
 try{owner.visual.visible=false;for(const {mesh,offset}of cards){mesh.position.copy(center).add(offset);mesh.lookAt(center);const bounds=new THREE.Box3(),half=new THREE.Vector3();for(let i=0;i<4;i++){mesh.updateMatrixWorld(true);bounds.setFromObject(mesh).getSize(half).multiplyScalar(.5);mesh.position.x=THREE.MathUtils.clamp(mesh.position.x,-ROOM_HALF+.04+half.x,ROOM_HALF-.04-half.x);mesh.position.y=THREE.MathUtils.clamp(mesh.position.y,.04+half.y,ROOM_HEIGHT-.04-half.y);mesh.position.z=THREE.MathUtils.clamp(mesh.position.z,-ROOM_HALF+.04+half.z,ROOM_HALF-.04-half.z);mesh.lookAt(center)}mesh.visible=true}state.camera.position.copy(center);scene.updateMatrixWorld(true);state.camera.update(renderer,scene);state.target.texture.needsPMREMUpdate=true;ok=true}
 catch(error){state.retryAfter=now+5000;state.lastError=String(error?.message||error)}
 finally{owner.visual.visible=wasVisible;for(const {mesh}of cards)mesh.visible=false;for(const [material,env]of backup)material.envMap=env}
 if(ok){
  // v66.5: снимок сразу переводим в карту отражения сами (а не Three.js «на лету» посреди многопроходного кадра —
  // так часть хрома выходила чёрной: на компьютере звезда, на телефоне грузик)
  if(!foilPmrem)foilPmrem=new THREE.PMREMGenerator(renderer);/* целевой буфер не переиспользуем: Three.js 0.164 тогда не пересоздаёт промежуточный под другой размер */const prev=state.pmrem;state.pmrem=foilPmrem.fromCubemap(state.target.texture);prev?.dispose();
  owner.visual.traverse(o=>{if(o.isMesh&&(!owner.weight||o.material.metalness===1))o.material.envMap=state.pmrem.texture});state.signature=signature;state.captures++;state.ownerId=owner.id;state.center=center.toArray();state.lastCaptureCpuMs=performance.now()-start;state.retryAfter=0;delete state.lastError}
}