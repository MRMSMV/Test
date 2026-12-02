function applyForces(){for(const b of balloons){
 b.body.resetForces(false);if(b.placementMode==='ceiling'&&b.body.isSleeping()&&drag?.id!==b.id)continue;const buoyancy=b.buoyancy??buoyantForceN,lift=buoyancy+(b.addedMass||0)*GRAVITY;let f={x:0,y:lift,z:0}; /* v66: +ma·g — присоединённая масса утяжеляет разгон, но не вес */
 const held=drag?.kind==='balloon'&&drag.id===b.id&&drag.goal?drag.goal:null;
 // «Отменить» перемещение шара: ведём той же силой, что и палец, пока не дойдёт (или 2,5 с)
 if(!held&&b.moveGoal){const p=b.body.translation(),g=b.moveGoal;if((elapsed-b.moveGoal.t0>2.5)||Math.hypot(g.x-p.x,g.y-p.y,g.z-p.z)<.01)delete b.moveGoal;else b.body.wakeUp()}
 const goalNow=held||b.moveGoal;
 if(goalNow){const p=b.body.translation(),v=b.body.linvel(),goal=goalNow,mass=b.body.mass(),kp=38,kd=13;
  const control={x:mass*(kp*(goal.x-p.x)-kd*v.x),y:mass*(kp*(goal.y-p.y)-kd*v.y),z:mass*(kp*(goal.z-p.z)-kd*v.z)};
  const norm=Math.hypot(control.x,control.y,control.z),scale=norm>.85?.85/norm:1;
  // A held balloon needs the hand to balance net lift; limit only the movement force.
  const holdingForce=mass*GRAVITY-lift;
  f={x:control.x*scale,y:lift+holdingForce+control.y*scale,z:control.z*scale};
 }if(b.placementMode==='ceiling'){b.body.resetTorques(false);const load=.00025*b.length*GRAVITY,attach=getTie(b),com=b.body.worldCom(),q=b.body.rotation(),up=new THREE.Vector3(0,1,0).applyQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w)),moment=buoyancy*.025;f.y-=load;b.body.addTorque({x:(attach.z-com.z)*load-up.z*moment,y:0,z:-(attach.x-com.x)*load+up.x*moment},false)}if(!goalNow){const fd=airDragForce(b);if(fd){f.x+=fd.x;f.y+=fd.y;f.z+=fd.z}
  if(AIR_MODEL&&b.joint&&b.anchorBody&&ROPE_DAMPING>0){const v=b.body.linvel(),va=b.anchorBody.linvel(),c=b.body.mass()*ROPE_DAMPING;f.x-=c*(v.x-va.x);f.y-=c*(v.y-va.y);f.z-=c*(v.z-va.z)}} /* v66.1: затухание ленты */ /* v66: сопротивление воздуха (палец и «Отменить» ведут шар сами) */b.body.addForce(f,false);
}}
// Под пальцем грузик идёт без сглаживания; плавно (≈2 м/с) — только когда двигает программа, например «Отменить».
function queueWeightMove(w,goal,smooth=false){w.moveTarget={x:goal.x,z:goal.z,smooth}}
function moveWeights(){
 if(drag?.kind==='weight'&&drag.goal){const w=getWeight(drag.id);if(w?.body)queueWeightMove(w,drag.goal)}
 for(const w of weights){if(!w.body||!w.moveTarget)continue;const target=w.moveTarget,p=w.body.translation(),dx=target.x-p.x,dz=target.z-p.z,distance=Math.hypot(dx,dz),scale=target.smooth&&distance>2*DT?2*DT/distance:1;
  w.x=p.x+dx*scale;w.z=p.z+dz*scale;w.body.setNextKinematicTranslation({x:w.x,y:WEIGHT_BODY_Y,z:w.z});
  if(scale===1){delete w.moveTarget;if(drag?.id!==w.id||drag?.kind!=='weight')requestDraftSave()}
 }
}
function step(){for(const f of fountains)reelFountain(f);reelFoilPlacements();reelFountainLayouts();
 moveWeights();
 applyForces();world.step();elapsed+=DT;
 for(const b of balloons)simulateRibbon(b);for(const seg of segments)simulateRibbon(seg);
}
function overlapMetric(){let min=Infinity,maxOverlap=0;for(let i=0;i<balloons.length;i++)for(let j=i+1;j<balloons.length;j++){
 const a=balloons[i].body.translation(),b=balloons[j].body.translation(),d=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 min=Math.min(min,d);maxOverlap=Math.max(maxOverlap,Math.max(0,.30-d));}return {min,maxOverlap}}