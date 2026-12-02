function createBalloonPhysics(b){
 b.length=balloonRibbonLength(b);const spec=productSpec(b.product);delete b.placementTarget;if(Number.isFinite(b.spawn?.placementLength)&&b.spawn.placementLength>b.length){b.placementTarget=b.length;b.length=b.spawn.placementLength;}b.tieX=spec.tieX||0;b.tieY=spec.tie;b.topY=spec.top;b.buoyancy=AIR_DENSITY*spec.volume*GRAVITY;
 const contactFriction=FOUNTAIN_BALLOON_FRICTION;
 const linearDamping=AIR_MODEL?AIR_LINEAR_DAMPING:FOUNTAIN_LINEAR_DAMPING; /* v66: вместо затухания — воздух (air.js) */
 b.air=AIR_MODEL?airParams(spec):null;b.addedMass=b.air?b.air.added:0;
 const angularDamping=FOUNTAIN_ANGULAR_DAMPING;
 const start=spawnPosition(b);b.body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(start.x,start.y,start.z).setLinearDamping(linearDamping).setAngularDamping(angularDamping).setCcdEnabled(true));
 if(start.rotation)b.body.setRotation(start.rotation,true);
 if(b.fountainRole==='top'&&isLargeTopProduct(spec))b.body.setAdditionalSolverIterations(32);if(Number.isFinite(b.placementTarget))b.body.setAdditionalSolverIterations(isLargeTopProduct(spec)?32:16);
 if(spec.kind==='latex'){
  let properties=latexMassProperties.get(spec.series);
  if(!properties){
   // Preserve v27 mass distribution/inertia; change only contact geometry.
   const desc=RAPIER.ColliderDesc.convexHull(spec.hulls[0]);if(!desc)throw Error('Не удалось рассчитать инерцию латекса');
   const reference=world.createCollider(desc.setMass(spec.mass),b.body);b.body.recomputeMassPropertiesFromColliders();
   properties={com:b.body.localCom(),inertia:b.body.principalInertia(),frame:b.body.principalInertiaLocalFrame()};latexMassProperties.set(spec.series,properties);world.removeCollider(reference,true);
  }
  for(const sphere of spec.parts)world.createCollider(RAPIER.ColliderDesc.ball(sphere.r).setTranslation(sphere.x,sphere.y,sphere.z).setMass(0).setRestitution(.04).setFriction(contactFriction),b.body);
  b.body.setAdditionalMassProperties(spec.mass+b.addedMass,properties.com,properties.inertia,properties.frame,true);b.body.recomputeMassPropertiesFromColliders(); /* присоединённая масса — в центр масс, инерция вращения та же */
 }
 else if(spec.hulls)for(const vertices of spec.hulls){const desc=RAPIER.ColliderDesc.convexHull(vertices);if(!desc)throw Error('Не удалось создать коллайдер фигуры');world.createCollider(desc.setMass(spec.mass/spec.hulls.length).setRestitution(.04).setFriction(contactFriction),b.body)}
 else if(spec.kind==='latex')for(const part of spec.parts)world.createCollider(RAPIER.ColliderDesc.ball(part.r).setTranslation(part.x,part.y,part.z).setMass(spec.mass*part.mass).setRestitution(.04).setFriction(contactFriction),b.body);
 if(b.addedMass&&spec.kind!=='latex'){b.body.recomputeMassPropertiesFromColliders();b.body.setAdditionalMassProperties(b.addedMass,b.body.localCom(),{x:0,y:0,z:0},{x:0,y:0,z:0,w:1},true);b.body.recomputeMassPropertiesFromColliders()} /* фольга: присоединённая масса в центр масс */

 createBalloonVisual(b,spec);
 b.ribbon=newRibbonData(new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({color:b.color,roughness:.72,metalness:0,side:THREE.DoubleSide})));
 b.ribbon.mesh.frustumCulled=false;scene.add(b.ribbon.mesh);
 b.joint=null;b.anchorBody=null;if(b.junctionKey){const j=getFountain(b.fountainId)?.junctions[b.junctionKey];if(j?.body)b.anchorBody=getFountain(b.fountainId)?.weight?.body||j.body; /* затухание — относительно грузика композиции: гасит и раскачивание фонтана целиком */if(j?.body)b.joint=world.createImpulseJoint(RAPIER.JointData.rope(b.length,{x:b.tieX||0,y:b.tieY??tieY,z:0},{x:0,y:0,z:0}),b.body,j.body,true)}else if(b.weightId!==null){const w=getWeight(b.weightId);if(w?.body)b.anchorBody=w.body;if(w?.body)b.joint=world.createImpulseJoint(RAPIER.JointData.rope(b.length,{x:b.tieX||0,y:b.tieY??tieY,z:0},{x:0,y:WEIGHT_TIE_Y,z:0}),b.body,w.body,true)}
 applyRibbonMaterial(b.ribbon.mesh.material,getFountain(b.fountainId)?.ribbonStyle,b.color);initializeRibbon(b);syncBalloon(b);delete b.spawn;
}
function createBalloonVisual(b,spec){
 if(b.product?.foilFinish!=='chrome')releaseFoilReflection(b.id);
 b.visual=new THREE.Group();
 if(spec.kind==='latex')createLatexVisual(b,spec);
 else{const material=new THREE.MeshPhysicalMaterial({color:b.color,roughness:.22,metalness:.65,clearcoat:.16,clearcoatRoughness:.45,specularIntensity:.58});
  if(FOIL_SHAPES[spec.kind])createWrinkledFoilShapeVisual(b,spec,material);else createFoilDigitVisual(b,spec,material);
 }if(spec.kind!=='latex'&&b.product?.foilFinish==='chrome')applyFoilChrome(b);scene.add(b.visual);

}
function disposeBalloonVisual(b){if(b.visual){scene.remove(b.visual);b.visual.children.forEach(mesh=>{mesh.material?.dispose();if(mesh.userData.ownedGeometry)mesh.geometry.dispose()});b.visual=null}}
function disposeBalloon(b){
 if(b.joint){world.removeImpulseJoint(b.joint,true);b.joint=null}
 if(b.body){world.removeRigidBody(b.body);b.body=null}
 disposeBalloonVisual(b);
 if(b.ribbon?.mesh){scene.remove(b.ribbon.mesh);b.ribbon.mesh.geometry.dispose();b.ribbon.mesh.material.dispose();b.ribbon.mesh=null}
}