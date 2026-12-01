function looseMaxLength(product,mode){const s=productSpec(product);return mode==='ceiling'?Math.max(.05,Math.min(2.3,ROOM_HEIGHT-s.top+s.tie-.08)):Math.max(.05,Math.min(2.3,ROOM_HEIGHT-WEIGHT_ANCHOR_Y-s.top+s.tie-.025))}
function loosePosition(product,mode,length,preferred=null,ignore=null){
 const spec=productSpec(product),box=spec.geometry.boundingBox,poses=[],shapes=spec.kind==='latex'?spec.parts.map(p=>({shape:new RAPIER.Ball(p.r+.006),offset:p})):spec.hulls.map(v=>({shape:new RAPIER.ConvexPolyhedron(v),offset:{x:0,y:0,z:0}}));
 if(preferred)poses.push(preferred);
 for(let z=-1.9;z<=1.91;z+=.38)for(let x=-1.9;x<=1.91;x+=.38)poses.push({x,z});
 poses.sort((a,b)=>((a.x-(preferred?.x||0))**2+(a.z-(preferred?.z||0))**2)-((b.x-(preferred?.x||0))**2+(b.z-(preferred?.z||0))**2));
 for(const p of poses){const y=mode==='ceiling'?ROOM_HEIGHT-spec.top-.04:WEIGHT_ANCHOR_Y+length-spec.tie;
  const candidate={x:p.x,y,z:p.z};if(p.x+box.min.x< -2.47||p.x+box.max.x>2.47||p.z+box.min.z< -2.47||p.z+box.max.z>2.47||y+box.max.y>ROOM_HEIGHT-.015)continue;
  if(mode==='single'&&fountains.some(f=>f!==getFountain(ignore?.fountainId)&&f.mode!=='ceiling'&&Math.hypot(f.weight.x-p.x,f.weight.z-p.z)<.35))continue;
  // Real collider queries avoid overlapping existing bodies of any shape.
  let clear=true;for(const b of balloons){if(b===ignore)continue;for(const part of shapes){const center={x:p.x+part.offset.x,y:y+part.offset.y,z:p.z+part.offset.z};for(let i=0;i<b.body.numColliders();i++)if(b.body.collider(i).intersectsShape(part.shape,center,{x:0,y:0,z:0,w:1})){clear=false;break}if(!clear)break}if(!clear)break}
  if(clear)return candidate;
 }throw Error('Нет свободного места. Перемести соседние шары или выбери меньший размер.');
}
async function addLoose(mode,product,color){
 const spec=productSpec(product);if(mode==='ceiling'&&(spec.kind!=='latex'||spec.gas!=='helium'))throw Error('Под потолок выбери гелиевый латекс: R-5 наполнен воздухом.');
 await ensureProductAssets(product);const length=Math.min(mode==='ceiling'?.65:1.2,looseMaxLength(product,mode)),pos=loosePosition(product,mode,length);
 return addFountain(1,pos,{mode,height:length,products:[product],colors:[color],positions:[pos],restorePlacement:true});
}
async function replaceLooseProduct(b,product,color){
 const mode=b.placementMode,spec=productSpec(product);if(mode==='ceiling'&&(spec.kind!=='latex'||spec.gas!=='helium'))throw Error('Под потолком доступен только гелиевый латекс.');
 await ensureProductAssets(product);if(!balloons.includes(b))return false;const f=getFountain(b.fountainId),length=Math.min(b.length,looseMaxLength(product,mode)),p=b.body.translation(),preferred=mode==='single'?f.weight:p;
 const spawn=loosePosition(product,mode,length,preferred,b);if(mode==='single'&&(Math.hypot(spawn.x-f.weight.x,spawn.z-f.weight.z)>.001))throw Error('Новый шар не помещается над грузиком. Сначала перемести грузик.');
 const old={product:b.product,color:b.color,length:b.length,spawn:{...p,rotation:{...b.body.rotation()}}};disposeBalloon(b);b.product={...product};b.color=color;b.length=length;b.spawn=spawn;
 try{createBalloonPhysics(b)}catch(e){disposeBalloon(b);Object.assign(b,old);createBalloonPhysics(b);throw e}f.height=f.targetHeight=length;renderControls();requestDraftSave();el('editorStatus').textContent='Шар обновлён.';return true;
}