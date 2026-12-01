function fitFoilReplacement(b,spec,length,allowEntry=true){
 const anchor=getRing(b),oldTie=getTie(b),current=b.body.rotation(),identity=new THREE.Quaternion();
 const groups=balloons.filter(other=>other!==b).map(other=>{
  const s=productSpec(other.product),p=other.body.translation(),r=other.body.rotation(),q=new THREE.Quaternion(r.x,r.y,r.z,r.w);
  if(!s.geometry.boundingSphere)s.geometry.computeBoundingSphere();const sphere=s.geometry.boundingSphere,center=sphere.center.clone(),radius=s.kind==='latex'?Math.max(...s.parts.map(part=>center.distanceTo(new THREE.Vector3(part.x,part.y,part.z))+part.r)):sphere.radius;
  return {center:center.applyQuaternion(q).add(vec(p)),radius,colliders:Array.from({length:other.body.numColliders()},(_,i)=>other.body.collider(i))};
 });
 const balloonBodies=new Set(balloons.map(item=>item.body.handle)),obstacles=[];
 world.colliders.forEach(c=>{if(!c.isSensor()&&!balloonBodies.has(c.parent()?.handle))obstacles.push(c)});
 if(!spec.geometry.boundingSphere)spec.geometry.computeBoundingSphere();const localSphere=spec.geometry.boundingSphere.clone(),probes=[];if(spec.kind==='latex')localSphere.radius=Math.max(localSphere.radius,...spec.parts.map(p=>localSphere.center.distanceTo(new THREE.Vector3(p.x,p.y,p.z))+p.r));
 try{
  const shapes=spec.kind==='latex'?spec.parts.map(p=>new RAPIER.Ball(p.r)):spec.hulls.map(vertices=>{const desc=RAPIER.ColliderDesc.convexHull(vertices);if(!desc)throw Error('Не удалось проверить форму фигуры');return desc.shape});
  const zero=spec.kind==='latex'?spec.parts.map(p=>({x:p.x,y:p.y,z:p.z})):shapes.map(()=>({x:0,y:0,z:0})),partRotations=shapes.map(()=>({x:0,y:0,z:0,w:1}));
  probes.push(world.createCollider(new RAPIER.ColliderDesc(new RAPIER.Compound(shapes,zero,partRotations)).setSensor(true)));
  let bestGap=-Infinity,bestPose=null,candidateGap=0;
  const margin=.0001,sphereCenter=new THREE.Vector3(),offset=new THREE.Vector3(),root=new THREE.Vector3();
  const collides=c=>{for(const probe of probes){const contact=c.contactCollider(probe,margin);if(contact){candidateGap=Math.min(candidateGap,contact.distance);if(candidateGap<bestGap)return true}}return false};
  const tryPose=(tie,q)=>{candidateGap=margin;
   offset.set(spec.tieX||0,spec.tie,0).applyQuaternion(q);root.copy(tie).sub(offset);
   sphereCenter.copy(localSphere.center).applyQuaternion(q).add(root);
   for(const probe of probes){probe.setTranslation(root);probe.setRotation(q)}
   for(const c of obstacles){const shape=c.shape,p=c.translation();if(shape.type===RAPIER.ShapeType.Cuboid){const h=shape.halfExtents;const d=Math.hypot(Math.max(0,Math.abs(sphereCenter.x-p.x)-h.x),Math.max(0,Math.abs(sphereCenter.y-p.y)-h.y),Math.max(0,Math.abs(sphereCenter.z-p.z)-h.z));if(d>localSphere.radius+margin)continue}if(collides(c))return null}
   for(const group of groups){if(sphereCenter.distanceTo(group.center)>localSphere.radius+group.radius+margin)continue;for(const c of group.colliders)if(collides(c))return null}
   const pose={x:root.x,y:root.y,z:root.z,rotation:{x:q.x,y:q.y,z:q.z,w:q.w}};if(candidateGap>bestGap){bestGap=candidateGap;bestPose=pose}return candidateGap>=margin?pose:null;
  };
  const direction=oldTie.clone().sub(anchor),radial=Math.atan2(direction.z,direction.x),vertical=new THREE.Vector3(0,1,0);
  const rotations=[new THREE.Quaternion(current.x,current.y,current.z,current.w),identity];
  for(const yaw of [Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2,Math.PI])rotations.push(new THREE.Quaternion().setFromAxisAngle(vertical,yaw));
  for(const tilt of [.25,.5,.8,1.1])for(const azimuth of [radial,radial+Math.PI/2,radial-Math.PI/2,radial+Math.PI]){
   const lean=new THREE.Quaternion().setFromUnitVectors(vertical,new THREE.Vector3(Math.sin(tilt)*Math.cos(azimuth),Math.cos(tilt),Math.sin(tilt)*Math.sin(azimuth)));
   rotations.push(lean,lean.clone().multiply(new THREE.Quaternion().setFromAxisAngle(vertical,Math.PI/2)));
  }
  for(const roll of [Math.PI/10,-Math.PI/10,Math.PI/5,-Math.PI/5,Math.PI/3,-Math.PI/3])for(const yaw of [0,Math.PI/4,Math.PI/2,3*Math.PI/4])rotations.push(new THREE.Quaternion().setFromAxisAngle(vertical,yaw).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),roll)));
  const ties=[];if(direction.length()<=length+.000001)ties.push(oldTie);if(direction.lengthSq()>1e-12)for(const fraction of [1,.8,.6,.4])ties.push(anchor.clone().add(direction.clone().normalize().multiplyScalar(length*fraction)));ties.push(anchor.clone());
  for(const tie of ties)for(const q of rotations){const pose=tryPose(tie,q);if(pose)return pose}
  // Refine a near miss continuously instead of requiring it to land on a coarse grid.
  const refine=()=>{if(!bestPose)return null;const axes=[new THREE.Vector3(1,0,0),vertical,new THREE.Vector3(0,0,1)];
   for(const step of [.03,.015,.0075,.003])for(let sweep=0;sweep<4;sweep++){
    const previous=bestGap,base=bestPose,q=new THREE.Quaternion(base.rotation.x,base.rotation.y,base.rotation.z,base.rotation.w),tie=new THREE.Vector3(spec.tieX||0,spec.tie,0).applyQuaternion(q).add(new THREE.Vector3(base.x,base.y,base.z));
    for(const axis of axes)for(const sign of [-1,1]){
     const moved=tie.clone().addScaledVector(axis,step*sign),delta=moved.clone().sub(anchor);if(delta.length()>length)moved.copy(anchor).add(delta.normalize().multiplyScalar(length));const translated=tryPose(moved,q);if(translated)return translated;
     const turn=new THREE.Quaternion().setFromAxisAngle(axis,step*10*sign).multiply(q),rotated=tryPose(tie,turn);if(rotated)return rotated;
    }if(bestGap-previous<.000001)break;
   }return null;
  };
  const refined=refine();if(refined)return refined;
  const angle0=Math.atan2(Math.hypot(direction.x,direction.z),Math.max(0,direction.y));
  const angles=[angle0,0,.25,.5,.8,1.1,1.4,Math.PI/2,1.8,2.1].filter((a,i,list)=>list.findIndex(x=>Math.abs(x-a)<.01)===i);
  const azimuths=[0,Math.PI/12,-Math.PI/12,Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2,2*Math.PI/3,-2*Math.PI/3,Math.PI].map(a=>radial+a);
  for(const angle of angles)for(const azimuth of azimuths){const tie=new THREE.Vector3(anchor.x+length*Math.sin(angle)*Math.cos(azimuth),anchor.y+length*Math.cos(angle),anchor.z+length*Math.sin(angle)*Math.sin(azimuth));for(const q of rotations){const pose=tryPose(tie,q);if(pose)return pose}}
  for(let i=0;i<1024;i++){
   const y=1-2*(i+.5)/1024,azimuth=i*2.399963229728653,rad=Math.sqrt(1-y*y),fraction=[1,.85,.65,.4,.15][i%5],tie=new THREE.Vector3(rad*Math.cos(azimuth),y,rad*Math.sin(azimuth)).multiplyScalar(length*fraction).add(anchor);
   const u=(i+.5)/1024,v=(i*.6180339887498949)%1,w=(i*.7548776662466927)%1,q=new THREE.Quaternion(Math.sqrt(1-u)*Math.sin(2*Math.PI*v),Math.sqrt(1-u)*Math.cos(2*Math.PI*v),Math.sqrt(u)*Math.sin(2*Math.PI*w),Math.sqrt(u)*Math.cos(2*Math.PI*w));
   const pose=tryPose(tie,q);if(pose)return pose;
  }
  const lastRefined=refine();if(lastRefined)return lastRefined;
  if(allowEntry){const entryLength=Math.min(.75,Math.max(.45,length+.12)),pose=fitFoilReplacement(b,spec,entryLength,false);return {...pose,placementLength:entryLength}}
  throw Error('Фигура не помещается в этой позиции. Освободи место рядом или выбери другой шар яруса.');
 }finally{for(const probe of probes)world.removeCollider(probe,false)}
}

function reelFoilPlacements(){for(const b of balloons){
 if(!Number.isFinite(b.placementTarget)||drag?.kind==='balloon'&&drag.id===b.id)continue;
 b.length=Math.max(b.placementTarget,b.length-.002);
 if(typeof b.joint?.setLimits==='function')b.joint.setLimits(0,b.length);
 else{if(b.joint)world.removeImpulseJoint(b.joint,true);const j=getFountain(b.fountainId)?.junctions[b.junctionKey];b.joint=world.createImpulseJoint(RAPIER.JointData.rope(b.length,{x:b.tieX||0,y:b.tieY,z:0},{x:0,y:0,z:0}),b.body,j.body,true)}
 b.ribbon.segmentLength=b.length/(b.ribbon.nodes.length-1);b.body.wakeUp();
 if(Math.abs(b.length-b.placementTarget)<.000001){delete b.placementTarget;b.body.setAdditionalSolverIterations(isLargeTopProduct(b.product)?32:0);if(selectedId===b.id){renderBalloonEditor();el('editorStatus').textContent='Шар размещён.'}requestDraftSave()}
}}

function fitReplacement(b,spec,length=b.length){return fitFoilReplacement(b,spec,length)}