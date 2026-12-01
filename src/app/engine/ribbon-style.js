const RIBBON_STYLES=Object.freeze({
 white:{label:'Белый',color:0xffffff,metalness:0,roughness:.68},
 pink:{label:'Розовый',color:0xe9a2b8,metalness:0,roughness:.64},
 red:{label:'Красный',color:0xcf2235,metalness:0,roughness:.60},
 gold:{label:'Золотистый',color:0xd8ac42,metalness:.45,roughness:.42},
 silver:{label:'Серебристый',color:0xe4e7eb,metalness:.45,roughness:.42},
 black:{label:'Чёрный',color:0x202026,metalness:0,roughness:.66}
});
function applyRibbonMaterial(material,key,fallback=null){
 const style=RIBBON_STYLES[key];if(!style){if(fallback!==null)material.color.setHex(fallback);return}
 material.color.setHex(style.color);material.metalness=style.metalness;material.roughness=style.roughness;
 material.envMap=style.metalness?getFoilChromeEnvironment():null;material.envMapIntensity=.85;material.needsUpdate=true;
}
function applyCompositionRibbonStyle(f){
 if(!f||!RIBBON_STYLES[f.ribbonStyle])return;
 for(const b of f.balloons)applyRibbonMaterial(b.ribbon.mesh.material,f.ribbonStyle);
 for(const seg of f.segments)applyRibbonMaterial(seg.ribbon.mesh.material,f.ribbonStyle);
 for(const j of Object.values(f.junctions))applyRibbonMaterial(j.mesh.material,f.ribbonStyle);
 const seen=new Set();f.weight.visual?.traverse(o=>{if(o.isMesh&&o.material.userData.ribbonAccent&&!seen.has(o.material)){seen.add(o.material);applyRibbonMaterial(o.material,f.ribbonStyle)}});
 // Only vertex strip width and visual node radius change; bodies, sensor radii and rope lengths stay as in v53.
 for(const b of f.balloons){b.ribbon.frozen=false;drawRibbon(b)}for(const seg of f.segments)drawRibbon(seg);
}
function setCompositionRibbonStyle(f,key){
 if(!f||!Object.hasOwn(RIBBON_STYLES,key))throw Error('Неизвестный цвет лент');f.ribbonStyle=key;applyCompositionRibbonStyle(f);for(const state of foilReflectionStates.values())state.signature=null;bus.emit('ribbonControls');requestDraftSave();
}