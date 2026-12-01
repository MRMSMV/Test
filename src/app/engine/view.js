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
const FOCUS_LAYER=1;
let focus={ids:new Set(),outline:false,weightId:null},focusApplied=new Map(),focusWeightVisual=null;
let dimScene=null,dimCamera=null,outlineMaterial=null,weightRing=null;
function ensureFocusKit(){
 if(dimScene)return;
 dimScene=new THREE.Scene();dimCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 dimScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({color:0x0a090c,transparent:true,opacity:.5,depthTest:false,depthWrite:false,toneMapped:false})));
 // Контур постоянной толщины в пикселях: задние грани, сдвинутые по нормали в экранных координатах.
 outlineMaterial=new THREE.ShaderMaterial({uniforms:{resolution:{value:new THREE.Vector2(1,1)},thickness:{value:2.5}},side:THREE.BackSide,
  vertexShader:'uniform vec2 resolution;uniform float thickness;void main(){vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.0);vec2 dir=(projectionMatrix*vec4(normalize(normalMatrix*normal),0.0)).xy;float len=length(dir);dir=len>1e-5?dir/len:vec2(0.0);clip.xy+=dir*thickness*2.0*clip.w/resolution;gl_Position=clip;}',
  fragmentShader:'void main(){gl_FragColor=vec4(1.0);}'});
 const flat=(geo,opacity)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity,depthTest:false,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.renderOrder=10;return m};
 weightRing=new THREE.Group();weightRing.add(flat(new THREE.RingGeometry(.15,.163,72),.95),flat(new THREE.RingGeometry(.2,.206,72),.35));
 const tri=new THREE.Shape();tri.moveTo(0,.034);tri.lineTo(-.028,0);tri.lineTo(.028,0);tri.closePath();const triGeo=new THREE.ShapeGeometry(tri);
 for(let i=0;i<4;i++){const holder=new THREE.Group();holder.rotation.y=i*Math.PI/2;const t=flat(triGeo,.95);t.position.z=-.228;holder.add(t);weightRing.add(holder)}
 weightRing.traverse(o=>o.layers.set(FOCUS_LAYER));weightRing.visible=false;scene.add(weightRing);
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
 weightRing.visible=!!w?.visual;if(w?.visual)weightRing.position.set(w.visual.position.x,.004,w.visual.position.z);
 renderer.getDrawingBufferSize(outlineMaterial.uniforms.resolution.value);outlineMaterial.uniforms.thickness.value=2.5*renderer.getPixelRatio();
 renderer.render(scene,camera);
 const autoClear=renderer.autoClear,background=scene.background;renderer.autoClear=false;
 renderer.render(dimScene,dimCamera);renderer.clearDepth();
 scene.background=null;camera.layers.set(FOCUS_LAYER);renderer.render(scene,camera);
 camera.layers.set(0);scene.background=background;renderer.autoClear=autoClear;
}
