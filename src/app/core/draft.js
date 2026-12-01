async function readPreviousDraft(name='candysky-3d-multifountain-v23-drafts'){return new Promise((resolve,reject)=>{const req=indexedDB.open(name,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('scenes'))req.result.createObjectStore('scenes')};req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('scenes','readonly'),read=tx.objectStore('scenes').get('current');let result;read.onsuccess=()=>{result=read.result};tx.oncomplete=()=>{db.close();resolve(result)};tx.onabort=()=>{db.close();reject(tx.error)}}})}
const DRAFT_DB='candysky-3d-multifountain-v63-drafts',DRAFT_STORE='scenes',DRAFT_SCHEMA=4;
let draftSaveTimer=null,dbPromise=null,restoringDraft=false,draftWritesBlocked=false;
function openDraftDb(){if(!('indexedDB' in window))return Promise.reject(Error('IndexedDB недоступен'));
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open(DRAFT_DB,1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(DRAFT_STORE))req.result.createObjectStore(DRAFT_STORE)};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('Ошибка IndexedDB'));
 }).catch(err=>{dbPromise=null;throw err});return dbPromise;
}
async function draftRecord(mode,value){const db=await openDraftDb();return new Promise((resolve,reject)=>{
 const tx=db.transaction(DRAFT_STORE,mode==='get'?'readonly':'readwrite'),store=tx.objectStore(DRAFT_STORE);
 const req=mode==='get'?store.get('current'):store.put(value,'current');
 let result;req.onsuccess=()=>{result=req.result};
 req.onerror=()=>reject(req.error||Error('Ошибка сохранения'));
 tx.oncomplete=()=>resolve(result);
 tx.onerror=()=>reject(tx.error||Error('Ошибка транзакции'));
 tx.onabort=()=>reject(tx.error||Error('Транзакция отменена'));
})}
function snapshotScene(){return {schema:DRAFT_SCHEMA,contactLayoutVersion:1,roomHeight:ROOM_HEIGHT,weightAnchorHeight:WEIGHT_ANCHOR_Y,createdAt:new Date().toISOString(),nextFountainId,selectedFountainId,orbit:{...orbit},
 fountains:fountains.map(f=>({id:f.id,type:f.presetKey,height:f.targetHeight,...(Math.abs(f.height-f.targetHeight)>.000001?{lowerPlacementLength:f.height}:{}),...(f.ribbonStyle?{ribbonStyle:f.ribbonStyle}:{}),...(f.mode?{mode:f.mode}:{baseSize:f.baseSize,...(Number.isFinite(f.layout?.packingRise)?{packingRise:f.layout.packingRise}:{}),legacyLayout:!!f.legacyLayout,legacyRules:!!f.legacyRules,ribbonLengths:f.balloons.map(b=>b.placementTarget??b.length),tierLengths:Object.fromEntries(f.segments.filter(s=>s.fromKey!=='weight').map(s=>[s.toKey,s.targetLength??s.length])),tierPlacementLengths:Object.fromEntries(f.segments.filter(s=>s.targetLength!==undefined).map(s=>[s.toKey,s.length])),junctionPositions:Object.fromEntries(Object.entries(f.junctions).map(([key,j])=>[key,{...j.body.translation()}]))}),weight:{x:f.weight.body?.translation().x??f.weight.x,z:f.weight.body?.translation().z??f.weight.z},products:f.balloons.map(b=>b.product||null),colors:f.balloons.map(b=>b.color),positions:f.balloons.map(b=>{const p=b.body.translation(),q=b.body.rotation();return {x:p.x,y:p.y,z:p.z,rotation:{x:q.x,y:q.y,z:q.z,w:q.w},...(Number.isFinite(b.placementTarget)?{placementLength:b.length}:{})}})}))}}
async function saveDraftNow(explicit=false){if(!ready||testing||restoringDraft||(draftWritesBlocked&&!explicit))return;if(draftSaveTimer){clearTimeout(draftSaveTimer);draftSaveTimer=null}
 try{await draftRecord('put',snapshotScene());draftWritesBlocked=false;bus.emit('draftStatus','Сцена сохранена на устройстве · '+new Date().toLocaleTimeString('ru-RU'))}
 catch(err){bus.emit('draftStatus','Не удалось сохранить: '+String(err.message||err));console.warn(err)}
}
function requestDraftSave(){if(!ready||testing||restoringDraft||draftWritesBlocked)return;clearTimeout(draftSaveTimer);draftSaveTimer=setTimeout(saveDraftNow,1300)}
function migrateLegacySnapshot(raw){
 if(!raw||raw.schema===3)return raw;
 if(![1,2].includes(raw.schema)||!Array.isArray(raw.fountains))return raw;
 const copy=structuredClone(raw);copy.schema=3;let changed=false;
 for(const f of copy.fountains){if(!Array.isArray(f.products))continue;f.products=f.products.map((p,i)=>{
  if(!p)return null;const next={...p};
  if(p.kind==='latex'){const sizes={20:23,30:30,40:45,60:60,61:60};if(Object.hasOwn(sizes,p.sizeCm)){next.sizeCm=sizes[p.sizeCm];next.finish='fashion';changed=true}}
  if(p.kind==='foilDigit'&&[40,86].includes(p.sizeCm)){next.sizeCm=102;changed=true}
  return next;
 });
 // Old centers belonged to differently shaped shells. Keep weights/composition/lengths, respawn the changed geometry.
 f.rebuildPositions=true;
 }
 copy.migratedFromSchema=raw.schema;return copy;
}
function migrateSnapshot(raw){const s=migrateLegacySnapshot(raw);return migrateCompactFountainSnapshot(s&&[1,2,3].includes(s.schema)?migrateFountainBases(s):s)}
function validateSnapshot(s){if(!s||![1,2,3,4].includes(s.schema)||!Array.isArray(s.fountains)||s.fountains.length>MAX_FOUNTAINS+MAX_LOOSE)throw Error('Неверный формат черновика');if(s.fountains.reduce((sum,f)=>sum+Number(f.type),0)>MAX_BALLOONS)throw Error('Превышен лимит шаров');
 const isNum=n=>typeof n==='number'&&Number.isFinite(n);
 if(s.weightAnchorHeight!==undefined&&(!isNum(s.weightAnchorHeight)||s.weightAnchorHeight<.02||s.weightAnchorHeight>.3))throw Error('Неверное крепление грузика');const savedRoomHeight=s.roomHeight??3.2;if(!isNum(savedRoomHeight)||savedRoomHeight<2.5||savedRoomHeight>3.2)throw Error('Неверная высота комнаты в черновике');
 for(const f of s.fountains)if(f.ribbonStyle!==undefined&&!Object.hasOwn(RIBBON_STYLES,f.ribbonStyle))throw Error('Неизвестный цвет лент');const ids=new Set();for(const f of s.fountains){if(!Number.isSafeInteger(f.id)||f.id<1||ids.has(f.id)||!PRESETS[f.type]||!isNum(f.height)||(f.mode!==undefined&&!['single','ceiling'].includes(f.mode))||(f.type===1&&!f.mode)||(f.mode&&f.type!==1)||!f.weight||![f.weight.x,f.weight.z].every(isNum)||
 Math.abs(f.weight.x)>2.3||Math.abs(f.weight.z)>2.3||!Array.isArray(f.colors)||f.colors.length!==Number(f.type)||!f.colors.every(isNum)||!Array.isArray(f.positions)||f.positions.length!==Number(f.type)||!f.positions.every(p=>p&&[p.x,p.y,p.z].every(isNum)&&Math.abs(p.x)<=2.5&&Math.abs(p.z)<=2.5&&p.y>=0&&p.y<=savedRoomHeight))throw Error('Повреждённые данные фонтана');ids.add(f.id)}
 for(const f of s.fountains){if(f.packingRise!==undefined&&(!isNum(f.packingRise)||f.packingRise<0||f.packingRise>3.1))throw Error('Повреждена высота сборки');if(!f.mode)validateFountainLayoutRecord(f,isNum);if(f.lowerPlacementLength!==undefined&&(!isNum(f.lowerPlacementLength)||f.lowerPlacementLength<.05||f.lowerPlacementLength>2.3))throw Error('Повреждена нижняя лента');for(let i=0;i<f.positions.length;i++){const p=f.positions[i],target=f.ribbonLengths?.[i]??(i===0?TOP_LENGTH:SIDE_LENGTH);if(p.placementLength!==undefined&&(!isNum(p.placementLength)||p.placementLength<target||p.placementLength>1.5))throw Error('Повреждена длина размещения');}
 for(const p of f.positions){if(p.rotation){const q=p.rotation,values=[q.x,q.y,q.z,q.w];if(!values.every(isNum)||Math.abs(Math.hypot(...values)-1)>.01)throw Error('Повреждённая ориентация шара')}}if(f.products!==undefined){if(!Array.isArray(f.products)||f.products.length!==Number(f.type))throw Error('Повреждённый состав шаров');f.products.forEach((p,i)=>{if(p){const spec=productSpec(p);if(!f.mode&&!f.legacyRules&&!fountainProductAllowed(f.baseSize,p,i===0))throw Error('Неверная позиция товара')}})}}
 for(const f of s.fountains)if(f.mode){const product=f.products?.[0]||null,spec=productSpec(product);if(f.height<.05||f.height>looseMaxLength(product,f.mode)+.001)throw Error('Неверная длина одиночной ленты');if(f.mode==='ceiling'&&(spec.kind!=='latex'||spec.gas!=='helium'))throw Error('Под потолком доступен только гелиевый латекс')}if(s.fountains.filter(f=>!f.mode).length>MAX_FOUNTAINS||s.fountains.filter(f=>f.mode).length>MAX_LOOSE)throw Error('Превышено количество объектов');return s;
}
function adaptSnapshotToRoom(s){
 if((s.roomHeight??3.2)<=ROOM_HEIGHT)return s;
 const copy=structuredClone(s);copy.roomHeight=ROOM_HEIGHT;copy.roomAdjustedFountains=[];
 for(const f of copy.fountains){let excess=0;for(let i=0;i<f.positions.length;i++){const pos=f.positions[i],spec=productSpec(f.products?.[i]||null),q=pos.rotation?new THREE.Quaternion(pos.rotation.x,pos.rotation.y,pos.rotation.z,pos.rotation.w):new THREE.Quaternion();const matrix=new THREE.Matrix4().compose(new THREE.Vector3(pos.x,pos.y,pos.z),q,new THREE.Vector3(1,1,1)),box=spec.geometry.boundingBox.clone().applyMatrix4(matrix);excess=Math.max(excess,box.max.y-(ROOM_HEIGHT-.015))}if(excess>.001){f.height=THREE.MathUtils.clamp(f.height-excess,PRESETS[f.type].lowerMin,PRESETS[f.type].lowerMax);f.rebuildPositions=true;copy.roomAdjustedFountains.push(f.id)}}
 return copy;
}
function adaptSnapshotWeightAnchor(s){
 const previous=s.weightAnchorHeight??.153,delta=WEIGHT_ANCHOR_Y-previous;if(Math.abs(delta)<1e-6)return s;
 const copy=structuredClone(s);copy.weightAnchorHeight=WEIGHT_ANCHOR_Y;
 for(const f of copy.fountains){if(f.mode==='ceiling'||f.rebuildPositions)continue;for(let i=0;i<f.positions.length;i++){const pos=f.positions[i],spec=productSpec(f.products?.[i]||null),q=pos.rotation?new THREE.Quaternion(pos.rotation.x,pos.rotation.y,pos.rotation.z,pos.rotation.w):new THREE.Quaternion(),box=spec.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));pos.y=Math.max(pos.y+delta,.005-box.min.y)}}
 return copy;
}
async function restoreDraft(preloaded=null){if(!ready||testing||restoringDraft)return false;clearTimeout(draftSaveTimer);draftSaveTimer=null;restoringDraft=true;try{const raw=preloaded??await draftRecord('get');if(!raw){bus.emit('draftStatus','Нет сохранённой сцены');return false}const s=adaptSnapshotWeightAnchor(adaptSnapshotToRoom(validateSnapshot(migrateSnapshot(raw))));if(!s){bus.emit('draftStatus','Нет сохранённой сцены');return false}
 await Promise.all(s.fountains.flatMap(f=>(f.products||[]).map(ensureProductAssets)));
 cancelAllPacking();const backup=snapshotScene();try{
  for(const f of fountains.slice())removeFountain(f,false);
  for(const saved of s.fountains)addFountain(saved.type,saved.weight,{height:saved.height,colors:saved.colors,products:saved.products,positions:saved.rebuildPositions?null:saved.positions,id:saved.id,mode:saved.mode,ribbonStyle:saved.ribbonStyle||null,baseSize:saved.baseSize??30,ribbonLengths:saved.ribbonLengths,tierLengths:saved.tierLengths,tierPlacementLengths:saved.tierPlacementLengths,junctionPositions:saved.rebuildPositions?null:saved.junctionPositions,legacyLayout:!!saved.legacyLayout,legacyRules:!!saved.legacyRules,lowerPlacementLength:saved.lowerPlacementLength??null,restorePlacement:true,packingRise:saved.packingRise});
  nextFountainId=Math.max(nextFountainId,s.nextFountainId||1);
  selectedFountainId=getFountain(s.selectedFountainId)?.id||fountains[0]?.id||null;
  selectedId=selectedFountain()?.balloons[0]?.id||null;
  if(s.orbit&&[s.orbit.yaw,s.orbit.pitch,s.orbit.distance].every(Number.isFinite)){orbit={yaw:s.orbit.yaw,pitch:THREE.MathUtils.clamp(s.orbit.pitch,-.36,1.22),distance:THREE.MathUtils.clamp(s.orbit.distance,2,9.5)};updateCamera()}
 }catch(error){for(const f of fountains.slice())removeFountain(f,false);for(const old of backup.fountains)addFountain(old.type,old.weight,{height:old.height,colors:old.colors,products:old.products,positions:old.positions,id:old.id,mode:old.mode,ribbonStyle:old.ribbonStyle||null,baseSize:old.baseSize??30,ribbonLengths:old.ribbonLengths,tierLengths:old.tierLengths,tierPlacementLengths:old.tierPlacementLengths,junctionPositions:old.rebuildPositions?null:old.junctionPositions,legacyLayout:!!old.legacyLayout,legacyRules:!!old.legacyRules,lowerPlacementLength:old.lowerPlacementLength??null,restorePlacement:true,packingRise:old.packingRise});throw error}
 draftWritesBlocked=false;bus.emit('change');bus.emit('draftStatus','Сцена восстановлена · '+s.createdAt+(s.roomAdjustedFountains?.length?' · высокие фонтаны пересобраны под потолок 3 м':''));notify('Восстановлено '+fountains.length+' фонтана из локального черновика.');return true;
 }catch(err){draftWritesBlocked=true;bus.emit('draftStatus','Ошибка восстановления: '+String(err.message||err)+'. Исходный черновик сохранён. Автосохранение выключено до нажатия «Сохранить сцену». ');console.warn(err);return false}finally{restoringDraft=false}
}