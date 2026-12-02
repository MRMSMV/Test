async function replaceBalloonProduct(b,product,color){
 if(!ready||testing||restoringDraft||!b)return false;
 const spec=productSpec(product);if(b.placementMode)return replaceLooseProduct(b,product,color);
 const f=getFountain(b.fountainId),index=f.balloons.indexOf(b);
 {const why=!f.mode&&fountainFitReason(f.baseSize,f.presetKey,product,index===0);if(why){bus.emit('editorStatus',why+'.');return false}}
 if(!fountainProductAllowed(f.baseSize,product,index===0)){
  bus.emit('editorStatus','Этот шар недоступен '+(index===0?'наверху':'сбоку')+' у базы '+f.baseSize+' см.');bus.emit('useTopSlot',!fountainProductAllowed(f.baseSize,product,true));return false;
 }
 await ensureProductAssets(product);if(!balloons.includes(b)||restoringDraft||testing)return false;
 if(productSpec(b.product).geometry===spec.geometry){
  disposeBalloonVisual(b);b.product={...product};b.color=color;createBalloonVisual(b,spec);syncBalloon(b);applyRibbonMaterial(b.ribbon.mesh.material,f.ribbonStyle,color);bus.emit('editor');requestDraftSave();bus.emit('editorStatus','Обновлён '+slotLabel(b)+': '+productLabel(b)+'.');bus.emit('useTopSlot',true);return true;
 }
 return replaceWithPackedLayout(b,product,color);
}
