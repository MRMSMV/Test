// Frozen user-approved visual references. Embedded data; no additional asset requests.
let DIGIT_MODELS,FOIL_MAP_DATA,SHAPE_FOIL_MAP_DATA;
const digitCache=new Map();
async function decodeModelAttribute(encoded,stride,integer=false){const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),planes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),count=planes.length/4,rows=count/stride,buffer=new ArrayBuffer(planes.length),view=new DataView(buffer),values=new Array(count);for(let c=0;c<stride;c++)for(let j=0;j<4;j++)for(let row=0;row<rows;row++)view.setUint8((row*stride+c)*4+j,planes[(c*4+j)*rows+row]);for(let i=0;i<count;i++)values[i]=integer?view.getUint32(i*4,true):view.getFloat32(i*4,true);return values}
async function loadDigitModels(){if(DIGIT_MODELS)return;const res=await fetch('@@ASSET_URL digits.bin@@');if(!res.ok)throw Error('Не удалось загрузить модели цифр');const bytes=new Uint8Array(await res.arrayBuffer()), /* v65.1: 11 МБ отдельным файлом, качается только когда нужна цифра */data=JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).text());await Promise.all(data.digits.map(async(model,digit)=>{const [vertices,normals,indices]=await Promise.all([decodeModelAttribute(model.vertices,3),decodeModelAttribute(model.normals,3),decodeModelAttribute(model.indices,1,true)]),height=DIGIT_SOURCE_HEIGHTS[digit]/100;model.vertices=vertices.map(v=>v/height);model.normals=normals;model.indices=indices}));DIGIT_MODELS=data.digits;FOIL_MAP_DATA=data.digitTextures;SHAPE_FOIL_MAP_DATA=data.shapeTextures}
// v66.6: надутая высота 40″ цифр — ≈84 см в среднем (Flexmetal Slim 81, другие марки 85–86; было 89–94), разница между цифрами сохранена
const DIGIT_HEIGHTS=[83,82,82,86,84,83,85,84,86,85];
// v66.8: модели в digits.bin записаны в метрах при прежних высотах — нормируем по ним, иначе тело оставалось прежнего размера, а шов уменьшался и выходил из тела
const DIGIT_SOURCE_HEIGHTS=[90,89,89,94,92,90,93,91,94,93];
function foilDigitData(p){
 const key=p.digit+':'+p.sizeCm;if(digitCache.has(key))return {...digitCache.get(key),...p};
 const model=DIGIT_MODELS[p.digit],h=DIGIT_HEIGHTS[p.digit]/100,positions=new Float32Array(model.vertices.map(v=>v*h)),geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setIndex(model.indices);geometry.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(model.normals),3));geometry.computeBoundingBox();
 const cells=new Map(),N=positions.length/6;
 for(let t=0;t<model.indices.length/2;t+=3){const ids=model.indices.slice(t,t+3);let x=0,y=0;for(const i of ids){x+=model.vertices[i*3]/3;y+=model.vertices[i*3+1]/3}const k=Math.floor((x+1)*12)+':'+Math.floor((y+1)*16);if(!cells.has(k))cells.set(k,new Set());for(const i of ids)cells.get(k).add(i)}
 const hulls=[],parts=[];for(const ids of cells.values()){const verts=[];for(const i of ids)for(const j of [i,i+N])verts.push(positions[j*3],positions[j*3+1],positions[j*3+2]);if(Math.max(...verts.filter((_,i)=>i%3===2))-Math.min(...verts.filter((_,i)=>i%3===2))<1e-6)continue;hulls.push(new Float32Array(verts));const c=new THREE.Vector3();for(let i=0;i<verts.length;i+=3)c.add(new THREE.Vector3(...verts.slice(i,i+3)));c.multiplyScalar(3/verts.length);let r=0;for(let i=0;i<verts.length;i+=3)r=Math.max(r,c.distanceTo(new THREE.Vector3(...verts.slice(i,i+3))));parts.push({x:c.x,y:c.y,z:c.z,r})}
 const bb=geometry.boundingBox,bottom=model.paths[0].reduce((a,b)=>a[1]<b[1]?a:b),volume=model.volume*h**3;
 const spec={geometry,hulls,parts,bodyHeightCm:DIGIT_HEIGHTS[p.digit],tie:bb.min.y-.020,tieX:(model.valveX??bottom[0])*h,neckX:(model.valveX??bottom[0])*h,top:bb.max.y,radius:Math.max(Math.abs(bb.min.x),bb.max.x),volume,mass:volume*.1786+.0025*(h/.4)**2};digitCache.set(key,spec);return {...spec,...p};
}

const foilSurfaceMaps=[],shapeFoilMaps={},surfaceMapPromises=new Map();
async function ensureProductAssets(product){
 const p=product||{kind:'latex',sizeCm:30};if(p.kind==='latex')return;
 const key=p.kind==='foilDigit'?'digit:'+p.digit:p.kind;
 if(!surfaceMapPromises.has(key))surfaceMapPromises.set(key,(async()=>{
  const data=p.kind==='foilDigit'?FOIL_MAP_DATA[p.digit]:SHAPE_FOIL_MAP_DATA[p.kind];if(!data)throw Error('Неизвестная фактура');
  const loader=new THREE.TextureLoader(),[bump,roughness,color]=await Promise.all([loader.loadAsync(data.bump),loader.loadAsync(data.roughness),loader.loadAsync(data.color)]);
  for(const map of [bump,roughness]){map.colorSpace=THREE.NoColorSpace;map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())}color.colorSpace=THREE.SRGBColorSpace;
  const maps={bump,roughness,color};if(p.kind==='foilDigit')foilSurfaceMaps[p.digit]=maps;else shapeFoilMaps[p.kind]=maps;
 })().catch(error=>{surfaceMapPromises.delete(key);throw error}));
 await surfaceMapPromises.get(key);
}
function createFoilDigitVisual(b,spec,material){
 const geometry=spec.geometry,bb=geometry.boundingBox,position=geometry.attributes.position;
 if(!geometry.attributes.uv){const uv=new Float32Array(position.count*2);for(let i=0;i<position.count;i++){uv[i*2]=(position.getX(i)-bb.min.x)/(bb.max.x-bb.min.x);uv[i*2+1]=(position.getY(i)-bb.min.y)/(bb.max.y-bb.min.y)}geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2))}
 const maps=foilSurfaceMaps[spec.digit];material.bumpMap=maps.bump;material.bumpScale=.006;material.map=maps.color;material.roughnessMap=maps.roughness;material.roughness=1;material.metalness=.22;material.envMapIntensity=.7;material.clearcoat=.08;material.needsUpdate=true;
 const shell=new THREE.Mesh(geometry,material);shell.userData={picker:'balloon',balloonId:b.id};b.visual.add(shell);
 const h=DIGIT_HEIGHTS[spec.digit]/100,model=DIGIT_MODELS[spec.digit];
 // A narrow, flattened welded band; shallow pressing marks, never a rope outline.
 for(const path of model.paths){const vertices=[],normals=[],colors=[],indices=[];
  for(let i=0;i<path.length;i++){const prev=path[(i+path.length-1)%path.length],next=path[(i+1)%path.length],p=path[i],dx=next[0]-prev[0],dy=next[1]-prev[1],len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
   for(const side of [-1,1])for(const offset of [-.0012,.0012]){vertices.push(p[0]*h+nx*offset,p[1]*h+ny*offset,side*(.00022+.0003*(.5+.5*Math.sin(i*2.7))));normals.push(0,0,side);const shade=.91+.035*Math.sin(i*2.7);colors.push(shade,shade,shade)}
  }
  for(let i=0;i<path.length;i++){const a=i*4,c=((i+1)%path.length)*4;indices.push(a,a+1,c,a+1,c+1,c,a+2,c+2,a+3,a+3,c+2,c+3)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);
  const seam=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({color:new THREE.Color(b.color).multiplyScalar(.98),metalness:.5,roughness:.42,side:THREE.DoubleSide,vertexColors:true}));seam.userData={picker:'balloon',balloonId:b.id,ownedGeometry:true};b.visual.add(seam);
 }
 // A flat welded foil tab: two film faces, no cylindrical nozzle.
 const valveMaterial=new THREE.MeshPhysicalMaterial({color:b.color,metalness:.22,roughness:.4,envMapIntensity:.7,side:THREE.DoubleSide}),rows=28,cols=10,positions=[],uv=[],indices=[];
 const bottom=bb.min.y-.025,top=bb.min.y+.009;
 for(let side=0;side<2;side++)for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const t=j/rows,u=i/cols,w=.0045+.008*t*t,x=spec.neckX+(u*2-1)*w,y=bottom+(top-bottom)*t;
  // Sub-millimetre soft film folds do not turn the valve into a solid tube.
  const z=(side?1:-1)*.00010+.00022*Math.sin(u*Math.PI*4)*Math.sin(Math.PI*t);
  positions.push(x,y,z);uv.push(u,t);
 }
 const count=(rows+1)*(cols+1);
 for(let side=0;side<2;side++)for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=side*count+j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;indices.push(a,b,c,b,d,c)}
 const valveGeometry=new THREE.BufferGeometry();valveGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));valveGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));valveGeometry.setIndex(indices);valveGeometry.computeVertexNormals();
 const valve=new THREE.Mesh(valveGeometry,valveMaterial);valve.userData={picker:'balloon',balloonId:b.id,ownedGeometry:true};valve.name='flat-foil-valve';b.visual.add(valve);
 for(const side of [-1,1]){const points=[];for(let j=0;j<=rows;j++){const t=j/rows;points.push(new THREE.Vector3(spec.neckX+side*(.0045+.008*t*t),bottom+(top-bottom)*t,0))}const edge=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),40,.0002,4,false),new THREE.MeshStandardMaterial({color:b.color,roughness:.48,metalness:.4}));edge.userData={picker:'balloon',balloonId:b.id,ownedGeometry:true};b.visual.add(edge)}

}
function createWrinkledFoilShapeVisual(b,spec,material,textured=true){
 const geometry=spec.geometry,box=geometry.boundingBox,p=geometry.attributes.position;
 if(!geometry.attributes.uv){const uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){uv[i*2]=(p.getX(i)-box.min.x)/(box.max.x-box.min.x);uv[i*2+1]=(p.getY(i)-box.min.y)/(box.max.y-box.min.y)}geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2))}
 material.metalness=.22;material.envMapIntensity=.7;material.clearcoat=.08;material.roughness=.38;
 if(textured){const maps=shapeFoilMaps[spec.kind];material.map=maps.color;material.bumpMap=maps.bump;material.bumpScale=.006;material.roughnessMap=maps.roughness;material.roughness=1}
 createFoilShapeVisual(b,spec,material);
 // Keep the approved neck mesh and avoid projecting the complete body map onto it.
 const neck=b.visual.children.at(-1);neck.material=material.clone();neck.material.map=null;neck.material.bumpMap=null;neck.material.roughnessMap=null;neck.material.roughness=.38;
}