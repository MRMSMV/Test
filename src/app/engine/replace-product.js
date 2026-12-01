async function replaceBalloonProduct(b,product,color){
 if(!ready||testing||restoringDraft||!b)return false;
 const spec=productSpec(product);if(b.placementMode)return replaceLooseProduct(b,product,color);
 const f=getFountain(b.fountainId),index=f.balloons.indexOf(b);
 if(!fountainProductAllowed(f.baseSize,product,index===0)){
  el('editorStatus').textContent='Этот шар недоступен '+(index===0?'наверху':'сбоку')+' у базы '+f.baseSize+' см.';el('useTopSlot').hidden=!fountainProductAllowed(f.baseSize,product,true);return false;
 }
 await ensureProductAssets(product);if(!balloons.includes(b)||restoringDraft||testing)return false;
 if(productSpec(b.product).geometry===spec.geometry){
  disposeBalloonVisual(b);b.product={...product};b.color=color;createBalloonVisual(b,spec);syncBalloon(b);applyRibbonMaterial(b.ribbon.mesh.material,f.ribbonStyle,color);renderBalloonEditor();requestDraftSave();el('editorStatus').textContent='Обновлён '+slotLabel(b)+': '+productLabel(b)+'.';el('useTopSlot').hidden=true;return true;
 }
 const products=f.balloons.map(item=>item.product||defaultFountainProduct()),nextProducts=products.slice();nextProducts[index]={...product};const nextLayout=fountainLayout(f.baseSize,f.presetKey,nextProducts),nextLength=nextLayout.lengths[index];
 const start=fitReplacement(b,spec,nextLength),p=b.body.translation(),q=b.body.rotation(),v=b.body.linvel(),w=b.body.angvel();
 const backup={layout:f.layout,legacyLayout:f.legacyLayout,length:b.length,product:b.product?{...b.product}:null,color:b.color,position:{x:p.x,y:p.y,z:p.z,...(Number.isFinite(b.placementTarget)?{placementLength:b.length}:{})},q:{...q},v:{...v},w:{...w}};
 disposeBalloon(b);f.layout=nextLayout;f.legacyLayout=false;b.product={...product};b.color=color;b.length=nextLength;b.spawn=start;
 try{createBalloonPhysics(b)}catch(error){disposeBalloon(b);f.layout=backup.layout;f.legacyLayout=backup.legacyLayout;b.product=backup.product;b.color=backup.color;b.length=backup.length;b.spawn=backup.position;createBalloonPhysics(b);b.body.setRotation(backup.q,true);b.body.setLinvel(backup.v,true);b.body.setAngvel(backup.w,true);throw error}
 applyFountainLayout(f,nextLayout,b);b.body.wakeUp();renderControls();requestDraftSave();el('editorStatus').textContent=Number.isFinite(b.placementTarget)?'Размещаю шар: лента плавно подтягивается к узлу.':'Заменён '+slotLabel(b)+': '+productLabel(b)+'.';el('useTopSlot').hidden=true;return true;
}