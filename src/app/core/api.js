// Единственная дверь интерфейса в движок. Новый интерфейс работает только через api.
function productWithColor(product,color){
 const p={...(product||defaultFountainProduct())};
 if(p.kind!=='latex'){if(FOIL_CHROME_COLORS.some(([,c])=>c===color))p.foilFinish='chrome';else delete p.foilFinish}
 return p;
}
function groupKind(f){return f.mode==='ceiling'?'ceiling':f.mode==='single'?'single':'fountain'}
function balloonView(b,f){
 const top=!f.mode&&b.fountainRole==='top',tierIndex=f.mode?0:top?0:f.preset.tiers.findIndex(t=>t.key===b.junctionKey)+1;
 return {id:b.id,fountainId:f.id,color:b.color,product:b.product||defaultFountainProduct(),top,tierKey:top?'top':(b.junctionKey||null),tierIndex,
  label:slotLabel(b),productLabel:productLabel(b)};
}
function groupView(f){
 const p=f.preset;
 return {id:f.id,kind:groupKind(f),preset:f.presetKey,presetName:p?.name||'',baseSize:f.baseSize,weightId:f.weight?.id??null,
  ribbonStyle:f.ribbonStyle||null,height:f.targetHeight,busy:!!f.layoutBusy,
  heightMin:p.lowerMin,heightMax:f.mode?looseMaxLength(f.balloons[0].product,f.mode):fountainLowerMax(f),
  balloons:f.balloons.map(b=>balloonView(b,f))};
}
const api=Object.freeze({
 on:bus.on,
 isReady:()=>ready&&!testing,
 limits:()=>({fountains:MAX_FOUNTAINS,balloons:MAX_BALLOONS,fountainCount:fountains.filter(f=>!f.mode).length,balloonCount:balloons.length}),
 // данные для интерфейса (копии, а не внутренние объекты)
 scene:()=>fountains.map(groupView),
 group:id=>{const f=getFountain(id);return f?groupView(f):null},
 palette:kind=>kind==='latex'?EDITOR_COLORS.map(([name,color])=>({name,color})):[...FOIL_CHROME_COLORS,...EDITOR_COLORS].map(([name,color])=>({name,color})),
 ribbonStyles:()=>Object.entries(RIBBON_STYLES).map(([key,s])=>({key,label:s.label,color:s.color})),
 presets:()=>Object.entries(PRESETS).filter(([k])=>k!=='1').map(([k,p])=>({type:Number(k),name:p.name})),
 bases:()=>[...FOUNTAIN_BASES],
 sizes:(kind,balloonId=null)=>{
  const b=balloonId!=null?balloons.find(x=>x.id===balloonId):null,f=b?getFountain(b.fountainId):null;
  const list=FOIL_SHAPES[kind]?FOIL_SHAPE_SIZES[kind]:kind==='latex'?SEMPERTEX_DATA.map(d=>d.maxDiameterCm):[102];
  return list.map(sizeCm=>{const reason=f&&!f.mode?fountainFitReason(f.baseSize,f.presetKey,{kind,sizeCm},b.fountainRole==='top'):null;const label=FOIL_SHAPES[kind]?Math.round(foilShapeSpec(kind,sizeCm).width*100):sizeCm;return {sizeCm,label,allowed:!reason&&!(f&&!f.mode&&!fountainProductAllowed(f.baseSize,{kind,sizeCm},b.fountainRole==='top')),reason}}); /* reason — не помещается по высоте */
 },
 productAllowed:(balloonId,product)=>{const b=balloons.find(x=>x.id===balloonId),f=b&&getFountain(b.fountainId);return !!b&&(!!f.mode||!fountainFitReason(f.baseSize,f.presetKey,product,b.fountainRole==='top')&&fountainProductAllowed(f.baseSize,product,b.fountainRole==='top'))},
 // выделение: null — ничего, {fountainId} | {balloonId} | {weightId}
 selection:()=>({fountainId:selectedFountainId,balloonId:selectedId}),
 select:target=>{
  if(!target){selectedFountainId=null;selectedId=null}
  else if(target.balloonId!=null){const b=balloons.find(x=>x.id===target.balloonId);if(!b)return;selectedId=b.id;selectedFountainId=b.fountainId}
  else if(target.weightId!=null){const f=fountains.find(x=>x.weight?.id===target.weightId);selectedFountainId=f?.id??null;selectedId=null}
  else if(target.fountainId!=null){selectedFountainId=target.fountainId;selectedId=null}
 },
 selectBalloon:id=>selectBalloon(id),
 selectWeight:id=>selectWeight(id),
 highlight:ids=>setFocus({balloonIds:ids}),
 focus:opts=>setFocus(opts),
 hit:(clientX,clientY)=>{const h=hitTest({clientX,clientY,pointerType:'mouse'});return h?.kind==='balloon'?{balloonId:h.balloon.id}:h?.kind==='weight'?{weightId:h.weight.id}:null},
 setViewInset:inset=>setViewInset(inset),
 getOrbit:()=>({...orbit}),
 setOrbit:o=>{Object.assign(orbit,o);updateCamera()},
 screenPoint:target=>{const b=target.balloonId!=null?balloons.find(x=>x.id===target.balloonId):null,w=target.weightId!=null?getWeight(target.weightId):null,o=b?.visual||w?.visual;if(!o)return null;
  // центр самого шара (у латекса начало координат — узелок внизу): для выносок
  if(target.center){const c=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());return screenPointOf(c)}
  return screenPointOf(o.position)},
 // добавление и удаление
 addFountain:(type,{baseSize=30,coords=null}={})=>createFountainPlanned(type,coords,{baseSize}),
 cancelLayout:fountainId=>{const f=getFountain(fountainId);if(f)cancelFountainPacking(f)},
 addLoose:(mode,product,color)=>addLoose(mode,product,color),
 removeFountain:id=>removeFountain(getFountain(id)),
 resetFountain:id=>{selectedFountainId=id;resetSelectedFountain()},
 // изменение
 replaceProduct:(balloonId,product,color)=>replaceBalloonProduct(balloons.find(b=>b.id===balloonId),product,color),
 recolor:async(balloonIds,color)=>{let done=0;for(const id of balloonIds){const b=balloons.find(x=>x.id===id);if(!b)continue;if(await replaceBalloonProduct(b,productWithColor(b.product,color),color))done++}return done},
 setRibbonStyle:(fountainId,key)=>setCompositionRibbonStyle(getFountain(fountainId),key),
 setHeight:(fountainId,meters)=>{selectedFountainId=fountainId;changeFountainHeight(meters)},
 moveWeight:(weightId,x,z,{smooth=false}={})=>{const w=getWeight(weightId);if(w)queueWeightMove(w,{x,z},smooth)},
 moveBalloon:(balloonId,{x,y,z})=>{const b=balloons.find(i=>i.id===balloonId);if(b?.body){b.moveGoal={x,y,z,t0:elapsed};b.body.wakeUp()}},
 rotateGroup:(fountainId,theta)=>{const f=getFountain(fountainId);const ok=rotateGroupBy(f,theta);if(ok)requestDraftSave();return ok},
 faceCameraTheta:fountainId=>faceCameraTheta(getFountain(fountainId)),
 floorScreenPoint:(x,z)=>screenPointOf(new THREE.Vector3(x,0,z)),
 projectPoint:(x,y,z)=>screenPointOf(new THREE.Vector3(x,y,z)),
 weightAngle:fountainId=>{const f=getFountain(fountainId),b=f?.balloons[0]?.body;if(!b)return null;const r=b.rotation(),v=new THREE.Vector3(0,0,1).applyQuaternion(new THREE.Quaternion(r.x,r.y,r.z,r.w));return Math.atan2(v.x,v.z)},
 // снимок сцены — для отмены удаления (полная пересборка, поэтому только для редких действий)
 snapshot:()=>snapshotScene(),
 takeSharedAr:()=>{const v=sharedArPending;sharedArPending=false;return v},
 shareUrl:opts=>sharedSceneUrl(location.origin+location.pathname+sharedCleanSearch(location.search),opts),
 restoreSnapshot:snap=>restoreDraft(snap),
 weightPosition:id=>{const w=getWeight(id),p=w?.body?.translation();return p?{x:p.x,z:p.z}:null},
 // черновик
 saveDraft:()=>saveDraftNow(true),
 restoreDraft:()=>restoreDraft(),
 // чтение внутренностей — только для старой лабораторной панели и автотестов
 fountains:()=>fountains,
 balloons:()=>balloons,
 diagnostics:()=>window.__candyMultiDiagnostics(),
 // Стенд физики: опыты в том же мире и эталон «как в жизни». Меняет сцену — только для проверки.
 bench:(names,opts)=>runPhysicsBench(names,opts),
 // AR-пробник: USDZ текущей композиции (масштаб 1:1) для Quick Look на iPhone
 exportAR:()=>exportARBlob(),exportGLB:()=>exportGLBBlob(),benchExperiments:()=>Object.keys(BENCH_EXPERIMENTS),
});
window.__candyApi=api; // для автотестов, как __candyMultiDiagnostics
