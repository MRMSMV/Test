// Поворот композиции вокруг оси грузика (v63). Угол свободный, без шага.
// Поворачиваются все тела группы (шары, узлы ярусов), их скорости и точки лент — иначе ленты дёрнутся.
// Вызывается маленькими шагами за пальцем: физика между шагами продолжает работать, соседи отталкиваются.
function rotateGroupBy(f,theta){
 if(!f||!theta||f.layoutBusy||!f.weight?.body)return false;
 const p=f.weight.body.translation(),cx=p.x,cz=p.z,c=Math.cos(theta),s=Math.sin(theta);
 const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),theta);
 const rotXZ=(x,z)=>{const dx=x-cx,dz=z-cz;return [cx+dx*c+dz*s,cz-dx*s+dz*c]};
 const rotVec=v=>({x:v.x*c+v.z*s,y:v.y,z:-v.x*s+v.z*c});
 const moveBody=body=>{if(!body)return;const t=body.translation(),[x,z]=rotXZ(t.x,t.z);body.setTranslation({x,y:t.y,z},true);
  const r=body.rotation(),nq=q.clone().multiply(new THREE.Quaternion(r.x,r.y,r.z,r.w));body.setRotation({x:nq.x,y:nq.y,z:nq.z,w:nq.w},true);
  body.setLinvel(rotVec(body.linvel()),true);body.setAngvel(rotVec(body.angvel()),true)};
 const moveNodes=r=>{if(!r)return;for(const arr of [r.nodes,r.previous])for(const v of arr||[]){const [x,z]=rotXZ(v.x,v.z);v.x=x;v.z=z}};
 for(const b of f.balloons){moveBody(b.body);moveNodes(b.ribbon);if(b.visualTransition)b.visualTransition=null}
 for(const j of Object.values(f.junctions))moveBody(j.body);
 for(const sgm of f.segments)moveNodes(sgm.ribbon);
 if(f.weight.visual)f.weight.visual.rotation.y+=theta; // цилиндр симметричен — поворачиваем только обёртку
 return true;
}
// Угол, на который надо повернуть группу, чтобы верхушка (цифра, фигура) смотрела в камеру.
function faceCameraTheta(f){
 const top=f?.balloons[0];if(!top?.body||!f.weight?.body)return 0;
 const r=top.body.rotation(),fwd=new THREE.Vector3(0,0,1).applyQuaternion(new THREE.Quaternion(r.x,r.y,r.z,r.w));fwd.y=0;if(fwd.lengthSq()<1e-6)return 0;
 const p=f.weight.body.translation(),toCam=new THREE.Vector3(camera.position.x-p.x,0,camera.position.z-p.z);if(toCam.lengthSq()<1e-6)return 0;
 let d=Math.atan2(toCam.x,toCam.z)-Math.atan2(fwd.x,fwd.z);while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;
}
// Точка пола под указателем (для жеста поворота).
function floorPointAt(clientX,clientY){
 const r=renderer.domElement.getBoundingClientRect();ndc.set((clientX-r.left)/r.width*2-1,-((clientY-r.top)/r.height*2-1));raycaster.setFromCamera(ndc,camera);
 const hit=new THREE.Vector3();return raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),hit)?hit:null;
}
