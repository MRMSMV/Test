
const el=id=>document.getElementById(id),fmtCm=m=>(m*100).toFixed(1)+' см';
let THREE,RAPIER,world,balloonGeometry,weightGeometry,weightMaterial,ringGeometry,ringMaterial,scene,camera,renderer,raycaster,ndc,dragPlane,dragOffset;
let orbit={yaw:.65,pitch:.28,distance:6.0},volume=0,tieY=-.19,topY=.19,buoyantForceN=0;
let fountains=[],weights=[],balloons=[],segments=[],selectedFountainId=null,selectedId=null,nextFountainId=1,nextWeightId=1,nextBalloonId=1;
let elapsed=0,accumulator=0,lastFrame=0,paused=false,testing=false,ready=false,drag=null,orbitDrag=null,frameReq=0,lastMetrics=0,booting=false;
let controlsBound=false,pointersBound=false;
const vec=v=>new THREE.Vector3(v.x,v.y,v.z);
const getFountain=id=>fountains.find(f=>f.id===id)||null;
const selectedFountain=()=>getFountain(selectedFountainId)||fountains[0]||null;
const chosen=()=>balloons.find(b=>b.id===selectedId)||selectedFountain()?.balloons[0]||null;
const getWeight=id=>weights.find(w=>w.id===id)||null;
const activeWeight=()=>selectedFountain()?.weight||null;
function msg(s,problem=false){el('log').textContent=s;el('quickline').textContent=s.replace(/\s*\n\s*/g,' · ');el('quickline').classList.toggle('error',problem);el('statusText').textContent=problem?'Ошибка':ready?(paused?'Пауза':'Rapier активен'):'Загрузка';el('status').className='state'+(problem?' bad':ready?' ok':'')}
const junctionPoint=(f,key)=>f?.junctions[key]?.body?vec(f.junctions[key].body.translation()):null;
function getRing(b){const f=getFountain(b.fountainId);if(!f)return null;
 if(b.role==='connector'){if(b.fromKey!=='weight')return junctionPoint(f,b.fromKey);const p=f.weight.body.translation();return new THREE.Vector3(p.x,p.y+WEIGHT_TIE_Y,p.z)}
 if(b.placementMode==='ceiling')return null;if(b.placementMode==='single'){const p=f.weight.body.translation();return new THREE.Vector3(p.x,p.y+WEIGHT_TIE_Y,p.z)}return junctionPoint(f,b.junctionKey);
}
function getTie(b){if(b.role==='connector')return junctionPoint(getFountain(b.fountainId),b.toKey);
 const p=b.body.translation(),q=b.body.rotation();return new THREE.Vector3(b.tieX||0,b.tieY??tieY,0).applyQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w)).add(vec(p))}
