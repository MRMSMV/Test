// Единственная дверь интерфейса в движок. Новый интерфейс (v56+) работает только через api.
const api=Object.freeze({
 on:bus.on,
 isReady:()=>ready&&!testing,
 // выделение
 selection:()=>({fountainId:selectedFountainId,balloonId:selectedId}),
 selectBalloon:id=>selectBalloon(id),
 selectWeight:id=>selectWeight(id),
 // добавление и удаление
 addFountain:(type,{baseSize=30,coords=null}={})=>addFountain(type,coords,{baseSize}),
 addLoose:(mode,product,color)=>addLoose(mode,product,color),
 removeFountain:id=>removeFountain(getFountain(id)),
 resetFountain:id=>{selectedFountainId=id;resetSelectedFountain()},
 // изменение
 replaceProduct:(balloonId,product,color)=>replaceBalloonProduct(balloons.find(b=>b.id===balloonId),product,color),
 setRibbonStyle:(fountainId,key)=>setCompositionRibbonStyle(getFountain(fountainId),key),
 setHeight:(fountainId,meters)=>{selectedFountainId=fountainId;changeFountainHeight(meters)},
 moveWeight:(weightId,x,z)=>{const w=getWeight(weightId);if(w)queueWeightMove(w,{x,z})},
 // черновик
 saveDraft:()=>saveDraftNow(true),
 restoreDraft:()=>restoreDraft(),
 // чтение
 fountains:()=>fountains,
 balloons:()=>balloons,
 diagnostics:()=>window.__candyMultiDiagnostics(),
});
window.__candyApi=api; // для автотестов, как __candyMultiDiagnostics