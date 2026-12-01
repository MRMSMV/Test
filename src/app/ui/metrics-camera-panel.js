function metrics(){if(!ready)return;const f=selectedFountain();
 const nodes=fountains.reduce((sum,f)=>sum+Object.keys(f.junctions).length,0);
 el('metricFountains').textContent=String(fountains.length);el('metricBalloons').textContent=String(balloons.length);el('metricNodes').textContent=nodes+' / '+(segments.length+balloons.length);
 const overlap=overlapMetric();el('metricDistance').textContent=Number.isFinite(overlap.min)?fmtCm(overlap.min):'—';el('metricDistance').style.color=overlap.maxOverlap>.025?'#bd6d56':'';
 el('metricTime').textContent=elapsed.toFixed(1)+' с';
 if(f?.segments.length){const seg=f.segments[0],a=getRing(seg),b=getTie(seg),d=a&&b?a.distanceTo(b):0;el('fountainActual').textContent='Фактически '+fmtCm(d)+' · задано '+fmtCm(f.height)}else el('fountainActual').textContent='—';
}

function updateCamera(){const target=new THREE.Vector3(0,1.2,0),a=orbit.yaw,p=orbit.pitch,dist=orbit.distance;
 camera.position.set(target.x+dist*Math.sin(a)*Math.cos(p),target.y+dist*Math.sin(p),target.z+dist*Math.cos(a)*Math.cos(p));camera.lookAt(orbit.look?new THREE.Vector3(...orbit.look):target)} /* look — взгляд камеры на время заставки, иначе центр комнаты */
function resize(){if(!renderer)return;const r=el('view').getBoundingClientRect(),w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();applyViewInset()}
function updateSceneViewport(){resize()}
window.addEventListener('resize',updateSceneViewport);window.addEventListener('orientationchange',()=>requestAnimationFrame(updateSceneViewport));window.visualViewport?.addEventListener('resize',updateSceneViewport);
let panelOpen=false;
function setPanelOpen(open,restoreFocus=false){
 panelOpen=open;el('app').classList.toggle('panel-open',open);
 const panel=el('labPanel');panel.classList.toggle('is-open',open);panel.inert=!open;panel.setAttribute('aria-hidden',String(!open));
 el('panelToggle').setAttribute('aria-expanded',String(open));
 if(open){panel.scrollTop=0;el('closePanel').focus({preventScroll:true})}
 else if(restoreFocus)el('panelToggle').focus({preventScroll:true});
}
el('panelToggle').addEventListener('click',()=>setPanelOpen(true));
el('closePanel').addEventListener('click',()=>setPanelOpen(false,true));
el('panelBackdrop').addEventListener('click',()=>setPanelOpen(false,true));
document.addEventListener('keydown',e=>{if(panelOpen&&e.key==='Escape'){e.preventDefault();setPanelOpen(false,true)}});
let panelSwipe=null;
for(const region of [el('panelGrabber'),el('labPanel').querySelector('.panel-head')]){
 region.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||e.target.closest('button'))return;panelSwipe={id:e.pointerId,y:e.clientY};try{region.setPointerCapture(e.pointerId)}catch(_){}});
 region.addEventListener('pointerup',e=>{if(panelSwipe?.id!==e.pointerId)return;const down=e.clientY-panelSwipe.y;panelSwipe=null;if(down>65&&panelOpen)setPanelOpen(false,true)});
 region.addEventListener('pointercancel',()=>{panelSwipe=null});
}
el('toggleDetails').addEventListener('click',()=>{const p=el('labPanel'),expanded=p.classList.toggle('expanded');el('toggleDetails').setAttribute('aria-expanded',String(expanded));el('toggleDetailsText').textContent=expanded?'Скрыть':'Показатели'});
updateSceneViewport();
