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
