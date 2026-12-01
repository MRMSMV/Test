function initializeRibbon(b){
 const r=b.ribbon,attach=getTie(b),anchor=getRing(b),free=!anchor;
 const segments=THREE.MathUtils.clamp(Math.ceil(b.length/.03),12,64);
 r.segmentLength=b.length/segments;r.nodes=[];r.previous=[];r.wind={x:0,z:0};r.maxError=0;r.maxOffset=0;r.tension=0;
 const span=free?b.length:anchor.distanceTo(attach),slack=Math.max(0,b.length-span),sag=free?0:Math.min(.18,Math.sqrt(Math.max(0,b.length*b.length-span*span))*.2);
 for(let i=0;i<=segments;i++){
  const t=i/segments,p=free?attach.clone().add(new THREE.Vector3(0,-b.length*(1-t),0)):anchor.clone().lerp(attach,t);
  if(!free){const arch=Math.sin(Math.PI*t);p.y=Math.max(.008,p.y-sag*arch);p.z+=Math.min(.015,slack*.05)*arch}else p.y=Math.max(.008,p.y);
  r.nodes.push(p);r.previous.push(p.clone())
 }
 camera.updateMatrixWorld();r.baseSide=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0).normalize();
 const geometry=new THREE.BufferGeometry(),positions=new Float32Array((segments+1)*6),indices=[];
 for(let i=0;i<segments;i++){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2)}
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geometry.setIndex(indices);
 r.mesh.geometry.dispose();r.mesh.geometry=geometry;r.weights=new Float32Array(segments+1);r.weights.fill(1);r.weights[segments]=0;if(!free)r.weights[0]=0;
 r.stretch=new Float32Array(segments);r.bend=new Float32Array(segments-1);drawRibbon(b);
}
function solveRibbonDistance(nodes,i,j,rest,weights,compliance,lambdas,index){
 const p=nodes[i],q=nodes[j],dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,d=Math.hypot(dx,dy,dz);
 if(d<1e-8)return;
 const wi=weights[i],wj=weights[j],alpha=compliance/(DT*DT),denom=wi+wj+alpha;
 if(denom<=0)return;
 const lambda=-(d-rest+alpha*lambdas[index])/denom;lambdas[index]+=lambda;
 const scale=lambda/d;p.x-=wi*scale*dx;p.y-=wi*scale*dy;p.z-=wi*scale*dz;q.x+=wj*scale*dx;q.y+=wj*scale*dy;q.z+=wj*scale*dz;
}
function simulateRibbon(b){
 const r=b.ribbon,nodes=r.nodes,prev=r.previous,last=nodes.length-1;if(last<1)return;
 if(b.placementMode==='ceiling'){const still=b.body.isSleeping()&&Math.hypot(r.wind.x,r.wind.z)<.001&&nodes[last].distanceToSquared(getTie(b))<1e-12;if(!still){r.restFrames=0;r.frozen=false}else{r.restFrames=(r.restFrames||0)+1;if(r.restFrames>90){r.frozen=true;return}}}
 const anchor=getRing(b),attach=getTie(b),free=!anchor;
 const span=free?0:anchor.distanceTo(attach),ratio=span/Math.max(b.length,.00001);
 const tension=free?0:THREE.MathUtils.smoothstep(ratio,.95,.995);r.tension=tension;
 const damping=Math.exp(-RIBBON_AIR_DAMPING*DT),wind={x:r.wind.x,z:r.wind.z};
 if(!free)nodes[0].copy(anchor);nodes[last].copy(attach);
 for(let i=free?0:1;i<last;i++){
  const p=nodes[i],old=prev[i],vx=THREE.MathUtils.clamp((p.x-old.x)*damping,-.04,.04),vy=THREE.MathUtils.clamp((p.y-old.y)*damping,-.04,.04),vz=THREE.MathUtils.clamp((p.z-old.z)*damping,-.04,.04);
  old.copy(p);
  const before=nodes[Math.max(0,i-1)],after=nodes[Math.min(last,i+1)],tx=after.x-before.x,ty=after.y-before.y,tz=after.z-before.z,td=Math.max(1e-6,Math.hypot(tx,ty,tz));
  const projection=(wind.x*tx+wind.z*tz)/(td*td);
  p.x+=vx+(wind.x-tx*projection)*DT*DT;p.y+=vy+(-GRAVITY-ty*projection)*DT*DT;p.z+=vz+(wind.z-tz*projection)*DT*DT;
 }
 const decay=Math.exp(-RIBBON_WIND_DECAY*DT);r.wind.x*=decay;r.wind.z*=decay;
 r.stretch.fill(0);r.bend.fill(0);
 for(let iteration=0;iteration<32;iteration++){
  if(iteration%2===0){for(let i=0;i<last;i++)solveRibbonDistance(nodes,i,i+1,r.segmentLength,r.weights,0,r.stretch,i)}
  else{for(let i=last-1;i>=0;i--)solveRibbonDistance(nodes,i,i+1,r.segmentLength,r.weights,0,r.stretch,i)}
  for(let i=0;i<last-1;i++)solveRibbonDistance(nodes,i,i+2,r.segmentLength*2,r.weights,RIBBON_BEND_COMPLIANCE,r.bend,i);
  for(let i=free?0:1;i<last;i++){const p=nodes[i];p.x=THREE.MathUtils.clamp(p.x,-ROOM_HALF+.012,ROOM_HALF-.012);p.y=THREE.MathUtils.clamp(p.y,.008,ROOM_HEIGHT-.012);p.z=THREE.MathUtils.clamp(p.z,-ROOM_HALF+.012,ROOM_HALF-.012)}
 }
 let maxOffset=0;
 if(!free){
  const d=new THREE.Vector3().subVectors(attach,anchor),linePoint=new THREE.Vector3();
  for(let i=1;i<last;i++){
   const p=nodes[i],t=i/last;linePoint.copy(anchor).addScaledVector(d,t);p.lerp(linePoint,tension);
   if(tension>.98)prev[i].copy(p);else if(tension>.1)prev[i].lerp(p,tension*.9);
   const projection=new THREE.Vector3().subVectors(p,anchor),scale=d.lengthSq()>1e-12?THREE.MathUtils.clamp(projection.dot(d)/d.lengthSq(),0,1):0;
   projection.copy(anchor).addScaledVector(d,scale);maxOffset=Math.max(maxOffset,p.distanceTo(projection));
  }
  nodes[0].copy(anchor);prev[0].copy(anchor);
 }
 nodes[last].copy(attach);prev[last].copy(attach);r.maxOffset=maxOffset;
 if(b.placementMode==='ceiling')for(let i=last-1;i>=0;i--){const d=nodes[i].clone().sub(nodes[i+1]);if(d.lengthSq()<1e-12)d.set(0,-1,0);nodes[i].copy(nodes[i+1]).addScaledVector(d.normalize(),r.segmentLength)}
 let maxError=0;for(let i=0;i<last;i++)maxError=Math.max(maxError,Math.abs(nodes[i].distanceTo(nodes[i+1])-r.segmentLength));r.maxError=maxError;
}
function drawRibbon(b){
 const r=b.ribbon;if(!r?.mesh||r.nodes.length<2||r.frozen)return;
 const positions=r.mesh.geometry.attributes.position,nodes=visualRibbonNodes(b,r.nodes),last=nodes.length-1;
 const tangent=new THREE.Vector3(),side=r.baseSide.clone(),beforeSide=new THREE.Vector3(),fallback=new THREE.Vector3(),width=.005;
 for(let i=0;i<=last;i++){
  const p=nodes[i],before=nodes[Math.max(0,i-1)],after=nodes[Math.min(last,i+1)];tangent.subVectors(after,before).normalize();
  beforeSide.copy(side);side.addScaledVector(tangent,-side.dot(tangent));
  if(side.lengthSq()<1e-6){fallback.set(Math.abs(tangent.z)<.85?0:1,0,Math.abs(tangent.z)<.85?1:0);side.copy(fallback).addScaledVector(tangent,-fallback.dot(tangent))}
  side.normalize();if(side.dot(beforeSide)<0)side.negate();const half=width*.5;
  positions.setXYZ(i*2,p.x-side.x*half,p.y-side.y*half,p.z-side.z*half);
  positions.setXYZ(i*2+1,p.x+side.x*half,p.y+side.y*half,p.z+side.z*half);
 }
 positions.needsUpdate=true;r.mesh.geometry.computeVertexNormals();r.mesh.geometry.computeBoundingSphere();
}

