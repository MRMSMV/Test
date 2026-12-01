const PRESETS=Object.freeze({
 1:{name:'Одиночный шар',lowerMin:.05,lowerMax:2.3,lowerDefault:1.2,tiers:[]},
 7:{name:'1+3+3',lowerMin:.05,lowerMax:.85,lowerDefault:.55,tiers:[{key:'upper',count:3,radius:.18,phase:0},{key:'lower',count:3,radius:.18,phase:Math.PI/3}]},
 11:{name:'1+3+3+4',lowerMin:.05,lowerMax:.85,lowerDefault:.55,tiers:[{key:'upper',count:3,radius:.18,phase:0},{key:'middle',count:3,radius:.18,phase:Math.PI/3},{key:'lower',count:4,radius:.22,phase:Math.PI/4}]},
 13:{name:'1+3+4+5',lowerMin:.05,lowerMax:.85,lowerDefault:.55,tiers:[{key:'upper',count:3,radius:.18,phase:0},{key:'middle',count:4,radius:.22,phase:Math.PI/4},{key:'lower',count:5,radius:.265,phase:Math.PI/5}]},
 15:{name:'1+3+3+4+4',lowerMin:.05,lowerMax:.60,lowerDefault:.55,tiers:[{key:'crown',count:3,radius:.18,phase:0},{key:'upper',count:3,radius:.18,phase:Math.PI/3},{key:'middle',count:4,radius:.22,phase:Math.PI/4},{key:'lower',count:4,radius:.22,phase:0}]}
});
const TOP_LENGTH=.51,MIDDLE_LENGTH=.27,SIDE_LENGTH=.27,STAR_SIDE_LENGTH=.36,STAR_TOP_LENGTH=.58,LARGE_STAR_TOP_LENGTH=.64,MEDIUM_STAR_TOP_LENGTH=.61,MEDIUM_HEART_TOP_LENGTH=.56,LARGE_HEART_TOP_LENGTH=.59;
const FOUNTAIN_BASES=Object.freeze([23,25,30,45]);
const FOUNTAIN_RULES=Object.freeze({23:{top:[23,25,30,45,60,91.5],side:[23,25,30]},25:{top:[25,30,45,60,91.5],side:[23,25,30,45]},30:{top:[30,45,60,91.5],side:[23,25,30,45]},45:{top:[45,60,91.5],side:[23,25,30,45]}});
function defaultFountainProduct(base=30){return {kind:'latex',sizeCm:base,finish:'fashion'}}
function fountainProductAllowed(base,p,top){
 const product=p||defaultFountainProduct(),rule=FOUNTAIN_RULES[base];if(!rule)return false;
 if(product.kind==='latex')return rule[top?'top':'side'].includes(product.sizeCm);
 if(product.kind==='foilDigit')return top;
 return !!FOIL_SHAPES[product.kind]&&(top||product.sizeCm===FOIL_SHAPES[product.kind].sizeCm);
}
function inferFountainBase(products){
 const counts=new Map(FOUNTAIN_BASES.map(s=>[s,0]));for(const p of (products||[]).slice(1))if(p?.kind==='latex'&&counts.has(p.sizeCm))counts.set(p.sizeCm,counts.get(p.sizeCm)+1);
 return [...counts].sort((a,b)=>b[1]-a[1]||(a[0]===30?-1:b[0]===30?1:a[0]-b[0]))[0][0];
}
function fountainBodyMeasure(spec){
 const ref=productSpec(defaultFountainProduct());
 if(spec.kind==='latex'){const main=spec.parts.reduce((a,b)=>b.r>a.r?b:a);return {width:spec.sizeCm/100,heightScale:(spec.top-spec.tie)/(ref.top-ref.tie),center:main.y-spec.tie,radius:main.r}}
 return {width:(spec.width||spec.radius*2)*.82,heightScale:Math.max(.65,(spec.top-spec.tie)/(ref.top-ref.tie)),center:(spec.geometry.boundingBox.max.y+spec.geometry.boundingBox.min.y)/2-spec.tie,radius:Math.max(spec.width||spec.radius*2,spec.height||spec.radius*2)/2};
}
function fountainLayout(base,type,products){
 const preset=PRESETS[type],specs=products.map(productSpec),measures=specs.map(fountainBodyMeasure),lengths=[],relative=[],links={},tierData={};let cursor=1;
 for(const tier of preset.tiers){
  const ids=Array.from({length:tier.count},(_,i)=>cursor+i);cursor+=tier.count;
  const scale=Math.max(...ids.map(i=>measures[i].heightScale)),center=Math.max(...ids.map(i=>measures[i].center)),refUp=Math.sqrt(Math.max(0,SIDE_LENGTH**2-tier.radius**2));
  for(let j=0;j<ids.length;j++){
   const i=ids[j],m=measures[i],radius=tier.radius*m.width/.30,up=Math.max(.015,refUp*scale+center-m.center),extra=specs[i].kind==='foilStar'?(STAR_SIDE_LENGTH-SIDE_LENGTH)*scale:0;
   const length=Math.hypot(radius,up)+extra,angle=2*Math.PI*j/tier.count+tier.phase;
   lengths[i]=length;relative[i]={x:radius*Math.cos(angle),y:Math.sqrt(Math.max(.0001,length*length-radius*radius)),z:radius*Math.sin(angle)};
  }
  tierData[tier.key]={ids,scale};
 }
 const keys=preset.tiers.map(t=>t.key).reverse();for(let k=1;k<keys.length;k++)links[keys[k]]=MIDDLE_LENGTH*Math.max(tierData[keys[k]].scale,tierData[keys[k-1]].scale);
 const crown=tierData[preset.tiers[0].key],top=products[0],reference=fountainBodyMeasure(productSpec(defaultFountainProduct()));
 const contactLength=(topMeasure,ids=null)=>{
  if(!ids){const up=Math.sqrt(SIDE_LENGTH**2-preset.tiers[0].radius**2),rad=preset.tiers[0].radius;return up+reference.center+Math.sqrt(Math.max(0,(reference.radius+topMeasure.radius)**2-rad*rad))-topMeasure.center}
  return Math.max(...ids.map(i=>{const p=relative[i],m=measures[i],radius=Math.hypot(p.x,p.z);return p.y+m.center+Math.sqrt(Math.max(0,(m.radius+topMeasure.radius)**2-radius*radius))-topMeasure.center}));
 };
 const uniform=specs[0].kind==='latex'&&crown.ids.every(i=>specs[i].kind==='latex'&&specs[i].sizeCm===specs[0].sizeCm);
 const topLength=uniform?TOP_LENGTH*measures[0].heightScale:specs[0].kind==='latex'&&!isLargeTopProduct(top)?TOP_LENGTH+contactLength(measures[0],crown.ids)-contactLength(reference):topRibbonLength(top)+contactLength(measures[0],crown.ids)-contactLength(measures[0]);
 lengths[0]=THREE.MathUtils.clamp(topLength,.12,1.5);relative[0]={x:0,y:lengths[0],z:0};
 return {lengths,links,relative};
}
function fountainLowerMax(f,layout=f.layout,products=f.balloons.map(b=>b.product)){
 if(f.mode)return looseMaxLength(products[0],f.mode);if(!layout)return f.preset.lowerMax;
 const s=productSpec(products[0]),rise=Object.values(layout.links).reduce((a,b)=>a+b,0),clearance=ROOM_HEIGHT-WEIGHT_ANCHOR_Y-rise-layout.lengths[0]+s.tie-s.top-.025;
 return Math.max(f.preset.lowerMin,Math.min(f.preset.lowerMax,clearance));
}
function setBalloonRopeLimit(b,length){
 if(typeof b.joint?.setLimits==='function')b.joint.setLimits(0,length);
 else{if(b.joint)world.removeImpulseJoint(b.joint,true);const j=getFountain(b.fountainId).junctions[b.junctionKey];b.joint=world.createImpulseJoint(RAPIER.JointData.rope(length,{x:b.tieX||0,y:b.tieY,z:0},{x:0,y:0,z:0}),b.body,j.body,true)}
}
function setTierRopeLimit(seg,length){
 if(typeof seg.joint?.setLimits==='function')seg.joint.setLimits(0,length);
 else{if(seg.joint)world.removeImpulseJoint(seg.joint,true);const f=getFountain(seg.fountainId),child=f.junctions[seg.toKey].body,parent=f.junctions[seg.fromKey].body;seg.joint=world.createImpulseJoint(RAPIER.JointData.rope(length,{x:0,y:0,z:0},{x:0,y:0,z:0}),child,parent,true)}
}
function updateFountainSolver(f){
 if(f.mode)return;const large=f.baseSize===45||f.balloons.some(b=>b.product?.kind==='latex'&&b.product.sizeCm===45),heavyTop=f.balloons[0]?.product?.kind==='latex'&&f.balloons[0].product.sizeCm===91.5,iterations=heavyTop?96:large?48:12;
 for(const j of Object.values(f.junctions))j.body.setAdditionalSolverIterations(iterations);
}
function applyFountainLayout(f,layout,changed=null){
 f.layout=layout;f.legacyLayout=false;
 for(let i=0;i<f.balloons.length;i++){
  const b=f.balloons[i],length=layout.lengths[i];if(b===changed)continue;
  if(b.length>length+.000001)b.placementTarget=length;
  else if(Math.abs(b.length-length)>.000001){b.length=length;setBalloonRopeLimit(b,length);b.ribbon.segmentLength=length/(b.ribbon.nodes.length-1);delete b.placementTarget}
  b.body.wakeUp();
 }
 for(const seg of f.segments)if(seg.fromKey!=='weight'&&Math.abs(seg.length-layout.links[seg.toKey])>.000001)seg.targetLength=layout.links[seg.toKey];
 f.targetHeight=Math.min(f.targetHeight,fountainLowerMax(f));updateFountainSolver(f);
 f.legacyRules=!f.balloons.every((b,i)=>fountainProductAllowed(f.baseSize,b.product,i===0));
}
function reelFountainLayouts(){
 for(const seg of segments){if(seg.targetLength===undefined)continue;const diff=seg.targetLength-seg.length;if(Math.abs(diff)<.000001){delete seg.targetLength;continue}
  seg.length+=Math.sign(diff)*Math.min(.002,Math.abs(diff));setTierRopeLimit(seg,seg.length);seg.ribbon.segmentLength=seg.length/(seg.ribbon.nodes.length-1);
 }
}
function initialFountainLayout(base,type,products,ribbonLengths=null,tierLengths=null){
 const layout=fountainLayout(base,type,products);
 if(ribbonLengths)layout.lengths=ribbonLengths.slice();if(tierLengths)layout.links={...tierLengths};
 return layout;
}
function validateFountainLayoutRecord(f,isNum){
 const count=Number(f.type),keys=PRESETS[f.type].tiers.map(t=>t.key),isLength=n=>isNum(n)&&n>=.01&&n<=1.5;
 if(f.baseSize!==undefined&&!FOUNTAIN_BASES.includes(f.baseSize))throw Error('Неизвестная база фонтана');
 if(f.ribbonLengths!==undefined&&(!Array.isArray(f.ribbonLengths)||f.ribbonLengths.length!==count||!f.ribbonLengths.every(isLength)))throw Error('Повреждены длины лент');
 for(const field of ['tierLengths','tierPlacementLengths'])if(f[field]!==undefined){if(!f[field]||typeof f[field]!=='object'||Array.isArray(f[field]))throw Error('Повреждены длины ярусов');for(const [key,length]of Object.entries(f[field]))if(!keys.includes(key)||!isLength(length))throw Error('Повреждены длины ярусов')}
 if(f.junctionPositions!==undefined){if(!f.junctionPositions||typeof f.junctionPositions!=='object')throw Error('Повреждены узлы');for(const [key,p]of Object.entries(f.junctionPositions))if(!keys.includes(key)||!p||![p.x,p.y,p.z].every(isNum)||Math.abs(p.x)>2.5||Math.abs(p.z)>2.5||p.y<0||p.y>ROOM_HEIGHT+.01)throw Error('Повреждены узлы')}
}
function migrateFountainBases(s){
 if(s.schema===4)return s;const copy=structuredClone(s);copy.schema=4;
 for(const f of copy.fountains){if(f.mode)continue;f.baseSize=inferFountainBase(f.products);f.legacyLayout=true;f.legacyRules=true;
  const products=f.products||Array(Number(f.type)).fill(null);f.ribbonLengths=products.map((p,i)=>i===0?topRibbonLength(p):p?.kind==='foilStar'?STAR_SIDE_LENGTH:SIDE_LENGTH);
  const keys=PRESETS[f.type].tiers.map(t=>t.key).reverse();f.tierLengths=Object.fromEntries(keys.slice(1).map(key=>[key,MIDDLE_LENGTH]));
 }
 return copy;
}

function topRibbonLength(product){return product?.kind==='foilHeart'?(product.sizeCm===61?MEDIUM_HEART_TOP_LENGTH:product.sizeCm===75?LARGE_HEART_TOP_LENGTH:TOP_LENGTH):product?.kind==='foilStar'?(product.sizeCm===64?MEDIUM_STAR_TOP_LENGTH:product.sizeCm===86?LARGE_STAR_TOP_LENGTH:STAR_TOP_LENGTH):product?.kind==='latex'&&product.sizeCm===60?.57:product?.kind==='latex'&&product.sizeCm===91.5?.586:TOP_LENGTH}
function balloonRibbonLength(b,product=b.product){if(b.placementMode)return b.length;const f=getFountain(b.fountainId),index=f?.balloons.indexOf(b);if(f?.layout&&index>=0)return f.layout.lengths[index];return b.fountainRole==='top'?topRibbonLength(product):product?.kind==='foilStar'?STAR_SIDE_LENGTH:SIDE_LENGTH}
function updateTopRibbonHint(){const f=selectedFountain(),b=chosen();if(!f||f.mode||!b){el('topRibbonHint').hidden=true;return}el('topRibbonHint').hidden=false;const sizes=FOUNTAIN_RULES[f.baseSize][b.fountainRole==='top'?'top':'side'];el('topRibbonHint').textContent='База '+f.baseSize+' см. '+(b.fountainRole==='top'?'Наверху: латекс '+sizes.join(', ')+' см, цифры и фигурки всех размеров каталога.':'Сбоку: латекс '+sizes.join(', ')+' см и маленькие фигурки.')}