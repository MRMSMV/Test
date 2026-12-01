function newRibbonData(mesh){return {nodes:[],previous:[],wind:{x:0,z:0},baseSide:null,segmentLength:0,maxError:0,maxOffset:0,tension:0,mesh,weights:null,stretch:null,bend:null}}
function createJunction(f,key,y,x,z){
 const desc=RAPIER.RigidBodyDesc.dynamic().setTranslation(x,y,z).setLinearDamping(1.45).setAngularDamping(2.7).setCcdEnabled(true);
 if(typeof desc.setAdditionalSolverIterations==='function')desc.setAdditionalSolverIterations(12);
 const body=world.createRigidBody(desc);
 world.createCollider(RAPIER.ColliderDesc.ball(.008).setMass(.0015).setSensor(true),body);
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(.004,12,9),new THREE.MeshStandardMaterial({color:0x9e798e,roughness:.55}));
 mesh.position.set(x,y,z);scene.add(mesh);f.junctions[key]={key,body,mesh};
}
function createConnector(f,fromKey,toKey,length){
 const child=f.junctions[toKey].body,parent=fromKey==='weight'?f.weight.body:f.junctions[fromKey].body;
 const parentAnchor=fromKey==='weight'?{x:0,y:WEIGHT_TIE_Y,z:0}:{x:0,y:0,z:0};
 const mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({color:0xc89aaa,roughness:.72,metalness:0,side:THREE.DoubleSide}));mesh.frustumCulled=false;scene.add(mesh);
 const segment={role:'connector',fromKey,toKey,fountainId:f.id,weightId:f.weight.id,length,ribbon:newRibbonData(mesh)};
 segment.joint=world.createImpulseJoint(RAPIER.JointData.rope(length,{x:0,y:0,z:0},parentAnchor),child,parent,true);
 f.segments.push(segment);segments.push(segment);initializeRibbon(segment);return segment;
}
function createFountainJunctions(f){if(f.mode)return;const p=f.weight.body.translation(),keys=f.preset.tiers.map(t=>t.key).reverse();let y=p.y+WEIGHT_TIE_Y+f.height;
 keys.forEach((key,i)=>{if(i)y+=f.tierPlacementLengths?.[key]??f.layout.links[key];const saved=f.junctionPositions?.[key];createJunction(f,key,saved?.y??y,saved?.x??f.weight.x,saved?.z??f.weight.z)});
 createConnector(f,'weight',keys[0],f.height);
 for(let i=1;i<keys.length;i++){const key=keys[i],length=f.tierPlacementLengths?.[key]??f.layout.links[key],seg=createConnector(f,keys[i-1],key,length);if(Math.abs(length-f.layout.links[key])>.000001)seg.targetLength=f.layout.links[key]}
}
function reelFountain(f){if(f.mode){const b=f.balloons[0];if(b&&Math.abs(b.length-f.targetHeight)>.000001){b.length+=Math.sign(f.targetHeight-b.length)*Math.min(.015,Math.abs(f.targetHeight-b.length));f.height=b.length;if(b.joint){if(typeof b.joint.setLimits==="function")b.joint.setLimits(0,b.length);else{world.removeImpulseJoint(b.joint,true);b.joint=world.createImpulseJoint(RAPIER.JointData.rope(b.length,{x:b.tieX||0,y:b.tieY,z:0},{x:0,y:WEIGHT_TIE_Y,z:0}),b.body,f.weight.body,true)}}b.ribbon.segmentLength=b.length/(b.ribbon.nodes.length-1);b.body.wakeUp()}return}if(Math.abs(f.targetHeight-f.height)<.000001)return;
 const segment=f.segments[0],diff=f.targetHeight-f.height;
 f.height+=Math.sign(diff)*Math.min(.015,Math.abs(diff));
 if(typeof segment.joint?.setLimits==='function')segment.joint.setLimits(0,f.height);
 else{
  if(segment.joint)world.removeImpulseJoint(segment.joint,true);
  const lower=f.junctions[segment.toKey].body,parent=f.weight.body;
  segment.joint=world.createImpulseJoint(RAPIER.JointData.rope(f.height,{x:0,y:0,z:0},{x:0,y:WEIGHT_TIE_Y,z:0}),lower,parent,true);
 }
 segment.length=f.height;segment.ribbon.segmentLength=f.height/(segment.ribbon.nodes.length-1);
 for(const j of Object.values(f.junctions))j.body.wakeUp();
}
function fountainMetadata(f,index){const tiers=f.preset.tiers;
 if(index===0)return {length:TOP_LENGTH,junctionKey:tiers[0].key,fountainRole:'top',fountainSlot:-1,fountainTierCount:1};
 let cursor=1;for(const tier of tiers){if(index<cursor+tier.count)return {length:SIDE_LENGTH,junctionKey:tier.key,fountainRole:tier.key,fountainSlot:index-cursor,fountainTierCount:tier.count};cursor+=tier.count}
 throw Error('Ошибка топологии фонтана '+f.presetKey+' при шаре '+index);
}
function spawnPosition(b){if(b.placementMode){if(b.spawn)return b.spawn;const f=getFountain(b.fountainId),spec=productSpec(b.product);return {x:f.weight.x,y:b.placementMode==='ceiling'?Math.max(.5,ROOM_HEIGHT-spec.top-.35):WEIGHT_ANCHOR_Y+b.length-spec.tie,z:f.weight.z}}const f=getFountain(b.fountainId),j=junctionPoint(f,b.junctionKey),top=b.fountainRole==='top';
 if(b.spawn&&[b.spawn.x,b.spawn.y,b.spawn.z].every(Number.isFinite))return b.spawn;
 if(f.layout&&!f.legacyLayout){const i=f.balloons.indexOf(b),v=f.layout.relative[i],spec=productSpec(b.product);return {x:j.x+v.x,y:j.y+v.y-spec.tie,z:j.z+v.z}}
 if(top)return {x:j.x,y:Math.min(ROOM_HEIGHT-(b.topY??topY)-.015,j.y+b.length-.009-(b.tieY??tieY)),z:j.z};
 const tier=f.preset.tiers.find(t=>t.key===b.junctionKey);
 const angle=2*Math.PI*b.fountainSlot/tier.count+tier.phase,rad=tier.radius,up=Math.sqrt(Math.max(0,b.length*b.length-rad*rad));
 return {x:j.x+rad*Math.cos(angle),y:Math.min(ROOM_HEIGHT-(b.topY??topY)-.015,j.y+up-(b.tieY??tieY)),z:j.z+rad*Math.sin(angle)};
}
function placeForNextFountain(){const candidates=[{x:-1.15,z:0},{x:1.15,z:0},{x:0,z:-1.15},{x:0,z:1.15},{x:-1.15,z:-1.15},{x:1.15,z:1.15},{x:1.15,z:-1.15},{x:-1.15,z:1.15},{x:0,z:0}];
 const score=p=>fountains.length?Math.min(...fountains.map(f=>Math.hypot(f.weight.x-p.x,f.weight.z-p.z))):99;
 const ordered=candidates.map(p=>({...p,score:score(p)})).sort((a,b)=>b.score-a.score);
 return ordered[0];
}
function addFountain(type,coords=null,{height=null,colors=null,positions=null,id=null,products=null,restorePlacement=false,mode=null,ribbonStyle=null,baseSize=30,ribbonLengths=null,tierLengths=null,tierPlacementLengths=null,junctionPositions=null,legacyLayout=false,legacyRules=false,lowerPlacementLength=null,planned=false,packingRise=null}={}){
 if(!PRESETS[type])throw Error('Неизвестный фонтан: '+type);if(!mode&&!FOUNTAIN_BASES.includes(baseSize))throw Error('Неизвестная база фонтана');
 if(!mode&&fountains.filter(f=>!f.mode).length>=MAX_FOUNTAINS)throw Error('Максимум '+MAX_FOUNTAINS+' фонтана в сцене.');
 if(balloons.length+Number(type)>MAX_BALLOONS)throw Error('В сцене максимум '+MAX_BALLOONS+' шаров. Свободно: '+(MAX_BALLOONS-balloons.length)+'.');
 const pos=coords||placeForNextFountain(),preset=PRESETS[type];if(![pos.x,pos.z].every(Number.isFinite)||Math.abs(pos.x)>2.3||Math.abs(pos.z)>2.3)throw Error('Грузик вне комнаты');
 if(!restorePlacement&&mode!=='ceiling'&&fountains.some(f=>f.mode!=='ceiling'&&Math.hypot(f.weight.x-pos.x,f.weight.z-pos.z)<.60))throw Error('Между грузиками недостаточно места');
 const actualProducts=Array.from({length:Number(type)},(_,i)=>products?.[i]?{...products[i]}:mode?null:defaultFountainProduct(baseSize));
 if(!mode&&!legacyRules&&actualProducts.some((p,i)=>!fountainProductAllowed(baseSize,p,i===0)))throw Error('Состав не соответствует правилам базы '+baseSize+' см');
 const fid=id===null?nextFountainId++:id;nextFountainId=Math.max(nextFountainId,fid+1);const weight={id:nextWeightId++,fountainId:fid,x:pos.x,z:pos.z};
 const f={mode,ribbonStyle,id:fid,presetKey:Number(type),preset,weight,baseSize,legacyLayout,legacyRules,tierPlacementLengths,junctionPositions,junctions:{},segments:[],balloons:[],height:height===null?preset.lowerDefault:THREE.MathUtils.clamp(height,preset.lowerMin,preset.lowerMax),targetHeight:0};
 if(!mode){f.layout=initialFountainLayout(baseSize,type,actualProducts,ribbonLengths,tierLengths);if(!restorePlacement&&!planned)f.height=Math.min(f.height,fountainLowerMax(f,f.layout,actualProducts))}
 if(f.layout&&Number.isFinite(packingRise))f.layout.packingRise=packingRise;f.targetHeight=f.height;if(lowerPlacementLength!==null)f.height=lowerPlacementLength;fountains.push(f);if(mode!=='ceiling')weights.push(weight);
 try{
  if(mode!=='ceiling')createWeightPhysics(weight);createFountainJunctions(f);
  for(let i=0;i<Number(type);i++){
   const b={id:nextBalloonId++,fountainId:fid,weightId:weight.id,color:Array.isArray(colors)?Number(colors[i])>>>0:COLORS[(i+fid-1)%COLORS.length],...(mode?{placementMode:mode,length:f.height,fountainRole:'top',junctionKey:null}:fountainMetadata(f,i))};
   if(actualProducts[i])b.product={...actualProducts[i]};if(positions?.[i]&&[positions[i].x,positions[i].y,positions[i].z].every(Number.isFinite))b.spawn=positions[i];f.balloons.push(b);balloons.push(b);createBalloonPhysics(b);
  }
  updateFountainSolver(f);
  const top=f.balloons[0];if(!mode&&!positions&&!legacyLayout&&(isLargeTopProduct(top.product)||top.product.kind!=='latex')){
   const pose=fitReplacement(top,productSpec(top.product),top.length);top.body.setTranslation(pose,true);top.body.setRotation(pose.rotation,true);if(pose.placementLength>top.length){top.placementTarget=top.length;top.length=pose.placementLength;setBalloonRopeLimit(top,top.length)}initializeRibbon(top);syncBalloon(top);
  }
 }catch(error){removeFountain(f,false);throw error}
 applyCompositionRibbonStyle(f);selectedFountainId=fid;selectedId=f.balloons[0]?.id||null;bus.emit('change');requestDraftSave();return f;
}
function removeFountain(f,announce=true){if(!f||!fountains.includes(f))return;cancelFountainPacking(f);releaseFountainFoilReflections(f.id);
 for(const seg of f.segments){if(seg.joint){world.removeImpulseJoint(seg.joint,true);seg.joint=null}
  if(seg.ribbon?.mesh){scene.remove(seg.ribbon.mesh);seg.ribbon.mesh.geometry.dispose();seg.ribbon.mesh.material.dispose()}}
 segments=segments.filter(seg=>seg.fountainId!==f.id);
 for(const b of f.balloons)disposeBalloon(b);
 balloons=balloons.filter(b=>b.fountainId!==f.id);
 for(const j of Object.values(f.junctions)){if(j.body)world.removeRigidBody(j.body);if(j.mesh){scene.remove(j.mesh);j.mesh.geometry.dispose();j.mesh.material.dispose()}}
 disposeWeight(f.weight);weights=weights.filter(w=>w.fountainId!==f.id);fountains=fountains.filter(item=>item!==f);
 if(selectedFountainId===f.id){selectedFountainId=fountains[0]?.id||null;selectedId=selectedFountain()?.balloons[0]?.id||null}
 if(announce){bus.emit('change');requestDraftSave();notify('Фонтан №'+f.id+' удалён. Остальные продолжают движение.')}
}
function resetSelectedFountain(){if(!ready||testing)return;const f=selectedFountain();if(!f)return;
 const {x,z}=f.weight,kind=f.presetKey,id=f.id,colors=f.balloons.map(b=>b.color),products=f.balloons.map(b=>b.product||null),height=f.targetHeight,baseSize=f.baseSize,legacyRules=f.legacyRules;
 removeFountain(f,false);addFountain(kind,{x,z},{id,height,colors,products,baseSize,legacyRules,mode:f.mode,ribbonStyle:f.ribbonStyle,restorePlacement:true});bus.emit('controls');requestDraftSave();notify('Сброшен только фонтан №'+id+'. Остальные не пересоздавались.');
}
function changeFountainHeight(target){const f=selectedFountain();if(!ready||testing||!f)return;
 f.targetHeight=THREE.MathUtils.clamp(target,f.preset.lowerMin,f.mode?looseMaxLength(f.balloons[0].product,f.mode):fountainLowerMax(f));
 bus.emit('controls');requestDraftSave();
}
