function pointerNdc(e){const r=el('view').getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));raycaster.setFromCamera(ndc,camera)}
function hitTest(e){
 pointerNdc(e);const objects=[...weights.map(w=>w.visual),...balloons.map(b=>b.visual)].filter(Boolean),hits=raycaster.intersectObjects(objects,true);
 for(const hit of hits){const tag=hit.object.userData.picker;if(tag==='weight'){const w=getWeight(hit.object.userData.weightId);if(w)return {kind:'weight',weight:w}}
  if(tag==='balloon'){const balloon=balloons.find(b=>b.id===hit.object.userData.balloonId);if(balloon)return {kind:'balloon',balloon}}}
 if(e.pointerType==='touch'){
  const distanceToRay=p=>{const offset=p.clone().sub(raycaster.ray.origin),t=offset.dot(raycaster.ray.direction);return t>0?raycaster.ray.at(t,new THREE.Vector3()).distanceTo(p):Infinity};
  let best=null,dist=.24;for(const b of balloons){const d=distanceToRay(b.visual.position);if(d<dist){dist=d;best={kind:'balloon',balloon:b}}}if(best)return best;
  for(const w of weights)if(distanceToRay(w.visual.position)<.08)return {kind:'weight',weight:w};
 }
 return null;
}
function clampTarget(v){v.x=THREE.MathUtils.clamp(v.x,-2.24,2.24);v.y=THREE.MathUtils.clamp(v.y,.29,ROOM_HEIGHT-.26);v.z=THREE.MathUtils.clamp(v.z,-2.24,2.24);return v}
const touchPoints=new Map();let pinch=null;let tapStart=null;
function setupPointer(){const canvas=el('view');
 canvas.addEventListener('pointerdown',e=>{
  if(!ready||testing)return;try{canvas.setPointerCapture(e.pointerId)}catch(_){ }
  if(e.pointerType==='touch'){touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touchPoints.size>=2){tapStart=null;if(drag?.kind==='weight'){const w=getWeight(drag.id);if(w)delete w.moveTarget}drag=null;orbitDrag=null;const pts=[...touchPoints.values()];pinch={gap:Math.max(5,Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)),distance:orbit.distance};return}}
  // Поворот: касание кольца выбранного грузика (0,22–0,5 м от центра) — вращать группу вокруг грузика.
  // v66.5: если палец попал в сам грузик — это перенос, не поворот (при низкой камере луч через грузик упирается в пол далеко позади и попадал в зону кольца)
  if(!LAB&&focus.weightId!=null&&hitTest(e)?.kind!=='weight'){const w=getWeight(focus.weightId),f=w&&getFountain(w.fountainId),fp=floorPointAt(e.clientX,e.clientY);
   if(w?.body&&f&&!f.layoutBusy&&fp){const c=w.body.translation(),d=Math.hypot(fp.x-c.x,fp.z-c.z);
    if(d>.2&&d<.52){const phi=Math.atan2(fp.z-c.z,fp.x-c.x),front=Math.atan2(camera.position.z-c.z,camera.position.x-c.x);
     drag={kind:'rotate',fountainId:f.id,pointerId:e.pointerId,lastPhi:phi,total:0};setRingRotate({phi0:front,phi:front});return}}}
  const hit=hitTest(e);
  // Новый интерфейс: шар выбирается касанием; драг по уже выделенному шару двигает его (v65.3), по остальному — камера; грузик тянется всегда.
  if(!LAB){tapStart={id:e.pointerId,x:e.clientX,y:e.clientY,target:hit?.kind==='balloon'?{balloonId:hit.balloon.id}:null};
   if(hit?.kind==='weight')bus.emit('pick',{weightId:hit.weight.id});}
  const grabBalloon=!LAB&&hit?.kind==='balloon'&&focus.outline&&focus.ids.has(hit.balloon.id);
  if(hit&&(LAB||hit.kind==='weight'||grabBalloon)){
   const b=hit.balloon,w=hit.weight;if(b&&LAB)selectBalloon(b.id);if(w)selectWeight(w.id);
   const p=hit.kind==='balloon'?vec(b.body.translation()):vec(w.body.translation());drag={kind:hit.kind,id:b?.id??w?.id??null,pointerId:e.pointerId,goal:LAB||hit.kind==='weight'?p.clone():null,from:{x:p.x,y:p.y,z:p.z},sx:e.clientX,sy:e.clientY,live:LAB&&hit.kind!=='weight'};pointerNdc(e);
   if(hit.kind==='weight')dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0,1,0),new THREE.Vector3(0,WEIGHT_BODY_Y,0));
   else{const normal=new THREE.Vector3();camera.getWorldDirection(normal);dragPlane.setFromNormalAndCoplanarPoint(normal,p);
    // v65.3.1: под потолком — не горизонтальная плоскость (камера почти на высоте потолочных шаров, луч её не пересекает),
    // а обращённая к камере: палец вбок — шар вбок, палец вверх/вниз — шар дальше/ближе, высота не меняется
    if(b?.placementMode==='ceiling'){const right=new THREE.Vector3().crossVectors(normal,new THREE.Vector3(0,1,0)).normalize(),fwd=new THREE.Vector3(normal.x,0,normal.z).normalize(),up=new THREE.Vector3().crossVectors(right,normal).normalize();drag.ceil={start:p.clone(),right,fwd,up}}}
   const point=new THREE.Vector3();raycaster.ray.intersectPlane(dragPlane,point);dragOffset.copy(p).sub(point);
   if(b)b.body.wakeUp();else balloons.filter(item=>item.weightId===w.id).forEach(item=>item.body.wakeUp());
  }else orbitDrag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:orbit.yaw,pitch:orbit.pitch};
 });
 canvas.addEventListener('pointermove',e=>{
  if(touchPoints.has(e.pointerId))touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&touchPoints.size>=2){const pts=[...touchPoints.values()],gap=Math.max(5,Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y));orbit.distance=THREE.MathUtils.clamp(pinch.distance*pinch.gap/gap,2.0,9.5);updateCamera();return}
  if(drag?.kind==='rotate'&&drag.pointerId===e.pointerId){const w=getWeight(focus.weightId),fp=floorPointAt(e.clientX,e.clientY);if(w?.body&&fp){const c=w.body.translation(),phi=Math.atan2(fp.z-c.z,fp.x-c.x);let d=phi-drag.lastPhi;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;drag.lastPhi=phi;if(Math.abs(d)>1e-4&&rotateGroupBy(getFountain(drag.fountainId),-d)){drag.total+=d;if(ringRotate)ringRotate.phi+=d}}return}
  if((drag?.kind==='weight'||drag?.kind==='balloon')&&drag.pointerId===e.pointerId&&!drag.live){if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<10)return;drag.live=true} // случайное касание грузика или шара ничего не сдвигает
  if(drag?.pointerId===e.pointerId){pointerNdc(e);const point=new THREE.Vector3();if(raycaster.ray.intersectPlane(dragPlane,point)){point.add(dragOffset);if(drag.kind==='weight'){point.y=WEIGHT_BODY_Y;point.x=THREE.MathUtils.clamp(point.x,-2.3,2.3);point.z=THREE.MathUtils.clamp(point.z,-2.3,2.3)}else if(drag.ceil){const c=drag.ceil,d=point.clone().sub(c.start);point.copy(c.start).addScaledVector(c.right,d.dot(c.right)).addScaledVector(c.fwd,d.dot(c.up)*2);point.x=THREE.MathUtils.clamp(point.x,-2.3,2.3);point.z=THREE.MathUtils.clamp(point.z,-2.3,2.3);point.y=c.start.y}else clampTarget(point);drag.goal=point}}
  else if(orbitDrag?.id===e.pointerId){orbit.yaw=orbitDrag.yaw-(e.clientX-orbitDrag.x)*.007;orbit.pitch=THREE.MathUtils.clamp(orbitDrag.pitch+(e.clientY-orbitDrag.y)*.005,-.36,1.22);updateCamera()}
 });
 const release=e=>{if(drag?.kind==='rotate'&&drag.pointerId===e.pointerId){if(Math.abs(drag.total)>.01){bus.emit('groupRotated',{fountainId:drag.fountainId,theta:-drag.total});requestDraftSave()}setRingRotate(null);drag=null;touchPoints.delete(e.pointerId);if(tapStart?.id===e.pointerId)tapStart=null;return}if(!LAB&&tapStart?.id===e.pointerId){const moved=Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y);if(e.type==='pointerup'&&moved<8&&!(drag?.kind==='weight'))bus.emit('pick',tapStart.target);tapStart=null}touchPoints.delete(e.pointerId);if(touchPoints.size<2)pinch=null;if(drag?.pointerId===e.pointerId){if(drag.kind==='weight'&&drag.goal){const w=getWeight(drag.id);if(w?.body){if(e.type==='pointercancel'||paused)delete w.moveTarget;else{queueWeightMove(w,drag.goal);if(Math.hypot(drag.goal.x-drag.from.x,drag.goal.z-drag.from.z)>.02)bus.emit('weightMoved',{weightId:w.id,from:drag.from,to:{x:drag.goal.x,z:drag.goal.z}})}}}const b=drag.kind==='balloon'?balloons.find(item=>item.id===drag.id):null;if(b&&!LAB&&drag.live&&drag.goal&&e.type==='pointerup'&&Math.hypot(drag.goal.x-drag.from.x,drag.goal.y-drag.from.y,drag.goal.z-drag.from.z)>.03)bus.emit('balloonMoved',{balloonId:b.id,from:drag.from,to:{x:drag.goal.x,y:drag.goal.y,z:drag.goal.z}});drag=null;if(b)b.body.wakeUp();requestDraftSave()}if(orbitDrag?.id===e.pointerId)orbitDrag=null};
 canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
 canvas.addEventListener('wheel',e=>{e.preventDefault();orbit.distance=THREE.MathUtils.clamp(orbit.distance+e.deltaY*.002,2.0,9.5);updateCamera()},{passive:false});
}

