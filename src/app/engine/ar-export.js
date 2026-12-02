// AR (v65.5, хром — v65.6): снимок композиции в USDZ для просмотра в комнате на iPhone (Quick Look), масштаб 1:1 закреплён.
// Берём то, что сейчас стоит в сцене (шары, грузики, ленты), в текущей позе — без комнаты, подсветки и выделения.
// Экспорт — штатный USDZExporter из Three.js 0.164.1; он импортирует 'three' по имени, поэтому подключаем его
// через подмену адресов на ту же копию Three.js, что у конструктора (иначе была бы вторая библиотека).
let usdzExporterModule=null;
async function loadUSDZExporter(){
 if(usdzExporterModule)return usdzExporterModule;
 const threeUrl=THREE_SOURCES[0][1],base=threeUrl.replace(/build\/three\.module\.js$/,'examples/jsm/');
 const get=async p=>{const r=await fetch(base+p);if(!r.ok)throw Error('Не удалось загрузить модуль AR ('+p+')');return r.text()};
 const fix=s=>s.replace(/from\s+'three'/g,`from '${threeUrl}'`);
 const asUrl=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}));
 const textureUtils=asUrl(fix(await get('utils/TextureUtils.js')));
 const src=fix(await get('exporters/USDZExporter.js')).replace(`'../libs/fflate.module.js'`,`'${base}libs/fflate.module.js'`).replace(`'./../utils/TextureUtils.js'`,`'${textureUtils}'`);
 usdzExporterModule=await import(asUrl(src));return usdzExporterModule;
}
// USDZ не знает двусторонних материалов: замкнутую поверхность, смотрящую наружу, оставляем; смотрящую внутрь — переворачиваем;
// открытую (ленты, швы, клапаны) — дублируем обратной стороной. Работаем на копиях, сцену не трогаем.
function arOneSided(g,cache){
 if(cache.has(g.uuid))return cache.get(g.uuid);
 let geo=g.index?g:g.clone().setIndex([...Array(g.attributes.position.count).keys()]);if(!geo.attributes.normal){geo=geo.clone();geo.computeVertexNormals()}
 const pos=geo.attributes.position,nor=geo.attributes.normal,n=pos.count;if(!geo.boundingBox)geo.computeBoundingBox();const c=geo.boundingBox.getCenter(new THREE.Vector3());
 let out=0,cnt=0;const step=Math.max(1,Math.floor(n/2000));for(let i=0;i<n;i+=step){const d=(pos.getX(i)-c.x)*nor.getX(i)+(pos.getY(i)-c.y)*nor.getY(i)+(pos.getZ(i)-c.z)*nor.getZ(i);out+=Math.sign(d);cnt++}
 const score=out/Math.max(1,cnt),idx=Array.from(geo.index.array),flip=a=>{const r=[];for(let i=0;i<a.length;i+=3)r.push(a[i],a[i+2],a[i+1]);return r};
 let res;
 if(score>.85)res=geo;
 else{const flipped=score<-.85,res2=new THREE.BufferGeometry();
  for(const name of ['position','normal','uv']){const at=geo.attributes[name];if(!at)continue;const src=Array.from(at.array),k=at.itemSize;
   const arr=name==='normal'?(flipped?src.map(v=>-v):src.concat(src.map(v=>-v))):(flipped?src:src.concat(src));res2.setAttribute(name,new THREE.Float32BufferAttribute(arr,k))}
  res2.setIndex(flipped?flip(idx):idx.concat(flip(idx).map(v=>v+n)));res=res2}
 cache.set(g.uuid,res);return res;
}
// Карты шероховатости/металличности в Three.js умножаются на число материала; USDZ/Quick Look берёт только карту,
// и хром (0,25 × карта ≈ 0,1) выходил матовым (≈ 0,37). Запекаем в одно число: среднее карты × коэффициент.
function arMapMean(tex,ch){try{const c=new OffscreenCanvas(16,16),g=c.getContext('2d');g.drawImage(tex.image,0,0,16,16);const d=g.getImageData(0,0,16,16).data;let s=0;for(let i=ch;i<d.length;i+=4)s+=d[i];return s/(d.length/4)/255}catch(_){return .4}}
function arMaterial(src){
 const m=src.clone();if(m.side===THREE.DoubleSide)m.side=THREE.FrontSide;
 if(m.roughnessMap){m.roughness=THREE.MathUtils.clamp(m.roughness*arMapMean(m.roughnessMap,1),.02,1);m.roughnessMap=null}
 if(m.metalnessMap){m.metalness=THREE.MathUtils.clamp(m.metalness*arMapMean(m.metalnessMap,2),0,1);m.metalnessMap=null}
 return m;
}
// Сцена для AR: копии видимых объектов, центр композиции — в начале координат на полу (там Quick Look её и поставит).
function arSnapshot(){
 const root=new THREE.Group(),objects=[],geoCache=new Map(),matCache=new Map();
 for(const w of weights)if(w.visual)objects.push(w.visual);
 for(const b of balloons){if(b.visual)objects.push(b.visual);if(b.ribbon?.mesh)objects.push(b.ribbon.mesh)}
 for(const s of segments)if(s.ribbon?.mesh)objects.push(s.ribbon.mesh);
 if(!objects.length)throw Error('Сцена пустая — добавьте композицию');
 const box=new THREE.Box3();for(const o of objects){o.updateMatrixWorld(true);box.expandByObject(o)}
 const cx=(box.min.x+box.max.x)/2,cz=(box.min.z+box.max.z)/2;
 for(const o of objects){const c=o.clone(true);
  // без служебного: контур выделения, тень-подложка грузика, всё не PBR (подсветка, линии)
  const drop=[];c.traverse(x=>{if(x.userData?.focusHull||x.userData?.contactShadow||(x.isMesh&&!(x.material?.isMeshStandardMaterial)))drop.push(x)});drop.forEach(x=>x.parent?.remove(x));
  c.traverse(x=>{if(!x.isMesh)return;const two=x.material.side===THREE.DoubleSide;if(two)x.geometry=arOneSided(x.geometry,geoCache);
   if(!matCache.has(x.material.uuid))matCache.set(x.material.uuid,arMaterial(x.material));x.material=matCache.get(x.material.uuid)});
  c.matrixAutoUpdate=false;c.matrix.copy(o.matrixWorld);root.add(c)}
 root.position.set(-cx,0,-cz);root.updateMatrixWorld(true);
 return {root,size:{x:box.max.x-box.min.x,y:box.max.y,z:box.max.z-box.min.z}};
}
// v66.8: Android — GLB (glTF) для WebXR в Chrome (model-viewer). glTF знает двусторонние материалы и PBR,
// но берём тот же снимок, что для iPhone, чтобы картинка совпадала. Масштаб 1:1, центр композиции — на полу.
let gltfExporterModule=null;
async function loadGLTFExporter(){
 if(gltfExporterModule)return gltfExporterModule;
 const threeUrl=THREE_SOURCES[0][1],base=threeUrl.replace(/build\/three\.module\.js$/,'examples/jsm/');
 const get=async p=>{const r=await fetch(base+p);if(!r.ok)throw Error('Не удалось загрузить модуль AR ('+p+')');return r.text()};
 const fix=s=>s.replace(/from\s+'three'/g,`from '${threeUrl}'`);
 const asUrl=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}));
 const textureUtils=asUrl(fix(await get('utils/TextureUtils.js')));
 const src=fix(await get('exporters/GLTFExporter.js')).replace(`'./../utils/TextureUtils.js'`,`'${textureUtils}'`);
 gltfExporterModule=await import(asUrl(src));return gltfExporterModule;
}
async function exportGLBBlob(){
 const {GLTFExporter}=await loadGLTFExporter(),{root,size}=arSnapshot();
 const data=await new GLTFExporter().parseAsync(root,{binary:true,maxTextureSize:1024,onlyVisible:true});
 return {blob:new Blob([data],{type:'model/gltf-binary'}),bytes:data.byteLength,size};
}
async function exportARBlob(){
 const {USDZExporter}=await loadUSDZExporter(),{root,size}=arSnapshot();
 const data=await new USDZExporter().parseAsync(root,{quickLookCompatible:true,maxTextureSize:1024,ar:{anchoring:{type:'plane'},planeAnchoring:{alignment:'horizontal'}}});
 return {blob:new Blob([data],{type:'model/vnd.usdz+zip'}),bytes:data.byteLength,size};
}
