// Смещение кадра под панель и подсветка выбранного. Без DOM: только камера и материалы.
let viewInset={bottom:0,right:0};
function applyViewInset(){
 if(!camera||!renderer)return;const size=renderer.getSize(new THREE.Vector2()),w=size.x,h=size.y;
 if(viewInset.bottom||viewInset.right)camera.setViewOffset(w,h,Math.round(viewInset.right/2),Math.round(viewInset.bottom/2),w,h);else camera.clearViewOffset();
}
function setViewInset(inset){viewInset={bottom:Math.max(0,inset.bottom||0),right:Math.max(0,inset.right||0)};applyViewInset()}
// Временная подсветка (до контура и затемнения в следующей версии): лёгкое свечение выбранных шаров.
function highlightBalloons(ids){const set=new Set(ids);
 for(const item of balloons){const mat=item.visual?.children[0]?.material;if(mat?.emissive){mat.emissive.setHex(set.has(item.id)?0x3a1c28:0);mat.emissiveIntensity=set.has(item.id)?.32:.18}}
}
// Точка объекта на экране (в пикселях холста) — для выносок и автотестов.
function screenPointOf(position){const p=position.clone().project(camera),s=renderer.getSize(new THREE.Vector2());return {x:(p.x+1)/2*s.x,y:(1-p.y)/2*s.y,visible:p.z<1}}

// ---- Выделение (v61): остальное затемняется, выбранное рисуется поверх с белым контуром; кольцо грузика ----
// Три прохода только когда что-то выбрано: сцена → полупрозрачный тёмный слой → выбранное (слой 1) поверх.
const FOCUS_LAYER=1,RING_LAYER=2; /* кольцо грузика — свой проход: с проверкой глубины, чтобы шары его закрывали */
let focus={ids:new Set(),outline:false,weightId:null},focusApplied=new Map(),focusWeightVisual=null;
let dimScene=null,dimCamera=null,outlineMaterial=null,weightRing=null,ringArc=null,ringKnob=null;
let ringRotate=null; // {phi0, phi} во время поворота: угол на полу atan2(z,x)
function setRingRotate(state){ringRotate=state}
function ensureFocusKit(){
 if(dimScene)return;
 dimScene=new THREE.Scene();dimCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 dimScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({color:0x0a090c,transparent:true,opacity:.5,depthTest:false,depthWrite:false,toneMapped:false})));
 // Контур постоянной толщины в пикселях: задние грани, сдвинутые по нормали в экранных координатах.
 outlineMaterial=new THREE.ShaderMaterial({uniforms:{resolution:{value:new THREE.Vector2(1,1)},thickness:{value:2.5}},side:THREE.BackSide,
  vertexShader:'uniform vec2 resolution;uniform float thickness;void main(){vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.0);vec2 dir=(projectionMatrix*vec4(normalize(normalMatrix*normal),0.0)).xy;float len=length(dir);dir=len>1e-5?dir/len:vec2(0.0);clip.xy+=dir*thickness*2.0*clip.w/resolution;gl_Position=clip;}',
  fragmentShader:'void main(){gl_FragColor=vec4(1.0);}'});
 const flat=(geo,opacity)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,toneMapped:false,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.renderOrder=10;return m};
 // Кольцо грузика (v63): центр — двигать, кольцо — поворачивать, ручка спереди (к камере).
 weightRing=new THREE.Group();
 weightRing.add(flat(new THREE.RingGeometry(.118,.126,56),.55),flat(new THREE.RingGeometry(.272,.281,72),.5),flat(new THREE.RingGeometry(.352,.366,96),.95));
 ringArc=flat(new THREE.RingGeometry(.35,.372,8,1,0,.01),1);ringArc.material=ringArc.material.clone();ringArc.material.color.set(0xf3bdbb);ringArc.visible=false;weightRing.add(ringArc);
 ringKnob=new THREE.Group();const disc=flat(new THREE.CircleGeometry(.09,40),1);disc.renderOrder=11;ringKnob.add(disc);
 const arrowMat=new THREE.MeshBasicMaterial({color:0x2a1a1c,transparent:true,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8,toneMapped:false,side:THREE.DoubleSide});
 const arrow=new THREE.Mesh(new THREE.RingGeometry(.034,.05,28,1,.5,4.4),arrowMat);arrow.rotation.x=-Math.PI/2;arrow.renderOrder=12;ringKnob.add(arrow);
 const tip=new THREE.Shape();tip.moveTo(0,0);tip.lineTo(.026,.004);tip.lineTo(.008,.024);tip.closePath();const tipMesh=new THREE.Mesh(new THREE.ShapeGeometry(tip),arrowMat);tipMesh.rotation.x=-Math.PI/2;tipMesh.position.set(.04,.002,-.022);tipMesh.renderOrder=12;ringKnob.add(tipMesh);
 weightRing.add(ringKnob);
 weightRing.traverse(o=>o.layers.set(RING_LAYER));weightRing.visible=false;scene.add(weightRing);
 scene.traverse(o=>{if(o.isLight)o.layers.enable(FOCUS_LAYER)});
}
function markFocus(visual,outline){
 const meshes=[];visual.traverse(o=>{if(o.isMesh&&!o.userData.focusHull)meshes.push(o)});
 for(const o of meshes){o.layers.enable(FOCUS_LAYER);if(outline&&o.geometry?.attributes?.normal){const hull=new THREE.Mesh(o.geometry,outlineMaterial);hull.userData.focusHull=true;hull.layers.set(FOCUS_LAYER);hull.renderOrder=-1;o.add(hull)}}
}
function unmarkFocus(visual){
 const hulls=[];visual.traverse(o=>{if(o.userData.focusHull)hulls.push(o);else if(o.isMesh)o.layers.disable(FOCUS_LAYER)});for(const h of hulls)h.parent?.remove(h);
}
function setFocus({balloonIds=[],outline=false,weightId=null}={}){
 for(const v of focusApplied.values())unmarkFocus(v);focusApplied.clear();if(focusWeightVisual){unmarkFocus(focusWeightVisual);focusWeightVisual=null}
 focus={ids:new Set(balloonIds),outline,weightId};highlightBalloons([]);
}
function renderFrame(){
 if(!focus.ids.size&&focus.weightId==null){if(weightRing)weightRing.visible=false;renderer.render(scene,camera);return}
 ensureFocusKit();
 for(const id of focus.ids){const b=balloons.find(x=>x.id===id);if(b?.visual&&focusApplied.get(id)!==b.visual){const old=focusApplied.get(id);if(old)unmarkFocus(old);markFocus(b.visual,focus.outline);focusApplied.set(id,b.visual)}}
 const w=focus.weightId!=null?getWeight(focus.weightId):null;
 if(w?.visual&&focusWeightVisual!==w.visual){if(focusWeightVisual)unmarkFocus(focusWeightVisual);markFocus(w.visual,false);focusWeightVisual=w.visual}
 weightRing.visible=!!w?.visual;
 if(w?.visual){const wx=w.visual.position.x,wz=w.visual.position.z;weightRing.position.set(wx,.004,wz);
  const front=Math.atan2(camera.position.z-wz,camera.position.x-wx),phi=ringRotate?ringRotate.phi:front,R=.36;
  ringKnob.position.set(R*Math.cos(phi),.001,R*Math.sin(phi));ringKnob.children[0].material.color.set(ringRotate?0xf3bdbb:0xffffff);
  ringArc.visible=!!ringRotate;if(ringRotate){const a0=-ringRotate.phi0,a1=-ringRotate.phi,len=Math.abs(a1-a0);if(len>.01){ringArc.geometry.dispose();ringArc.geometry=new THREE.RingGeometry(.35,.372,Math.max(8,Math.ceil(len*24)),1,Math.min(a0,a1),len)}else ringArc.visible=false}}
 renderer.getDrawingBufferSize(outlineMaterial.uniforms.resolution.value);outlineMaterial.uniforms.thickness.value=2.5*renderer.getPixelRatio();
 renderer.render(scene,camera);
 const autoClear=renderer.autoClear,background=scene.background;renderer.autoClear=false;
 renderer.render(dimScene,dimCamera);
 // кольцо — поверх затемнения, но по глубине сцены: шар, стоящий над грузиком, его закрывает
 if(weightRing.visible){scene.background=null;camera.layers.set(RING_LAYER);renderer.render(scene,camera);scene.background=background}
 renderer.clearDepth();
 scene.background=null;camera.layers.set(FOCUS_LAYER);renderer.render(scene,camera);
 camera.layers.set(0);scene.background=background;renderer.autoClear=autoClear;
}
