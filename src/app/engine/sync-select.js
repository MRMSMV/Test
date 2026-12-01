function syncBalloon(b){if(!b.body||!b.visual)return;const p=b.body.translation(),q=b.body.rotation();b.visual.position.set(p.x,p.y,p.z);b.visual.quaternion.set(q.x,q.y,q.z,q.w)}
function syncBody(){for(const w of weights)if(w.body&&w.visual){const p=w.body.translation();w.visual.position.set(p.x,p.y,p.z)}
 for(const f of fountains)for(const j of Object.values(f.junctions))if(j.body&&j.mesh)j.mesh.position.copy(vec(j.body.translation()));
 for(const b of balloons)syncBalloon(b)
}
function selectWeight(id){const f=fountains.find(f=>f.weight.id===id);if(!f)return;selectedFountainId=f.id;selectedId=f.balloons[0]?.id||null;renderControls();metrics()}
function selectBalloon(id){const b=balloons.find(x=>x.id===id);if(!b)return;selectedId=id;selectedFountainId=b.fountainId;renderControls();metrics()}
function renderControls(){renderRibbonStyleControls();renderBalloonEditor();updateTopRibbonHint();const f=selectedFountain(),p=f?.preset;
 el('compositionInfo').textContent=fountains.filter(f=>!f.mode).length+' фонтан(ов) · '+balloons.length+' шар(ов) · '+segments.length+' лент';
 el('panelToggleCount').textContent=String(fountains.length);
 el('addFountain').disabled=!ready||testing||looseAdding||fountains.filter(f=>!f.mode).length>=MAX_FOUNTAINS||balloons.length+Number(el('presetSelect').value)>MAX_BALLOONS;el('sceneLimits').textContent='Фонтаны: '+fountains.filter(f=>!f.mode).length+'/'+MAX_FOUNTAINS+' · Шары: '+balloons.length+'/'+MAX_BALLOONS;
 el('deleteFountain').disabled=!ready||testing||!f;
 el('resetFountain').disabled=!ready||testing||!f;
 const input=el('fountainHeight');input.disabled=!ready||testing||!f;
 if(f){input.min=String(Math.round(p.lowerMin*100));input.max=String(Math.round((f.mode?looseMaxLength(f.balloons[0].product,f.mode):fountainLowerMax(f))*100));input.value=String(Math.round(f.targetHeight*100));el('fountainHeightOut').textContent=Math.round(f.targetHeight*100)+' см';
  el('fountainSummary').textContent='Фонтан №'+f.id+' · '+f.presetKey+' шаров ('+p.name+') · '+p.tiers.length+' узла · '+(f.balloons.length+p.tiers.length)+' лент. Перемещается отдельным грузиком.';
  el('heightHint').textContent='Допустимый диапазон '+Math.round(p.lowerMin*100)+'–'+Math.round(fountainLowerMax(f)*100)+' см. Внутренние ленты сохраняют длины после перемещения.';
 }else{el('fountainSummary').textContent='Добавь фонтан из каталога. Все добавленные композиции будут видны одновременно.';el('fountainHeightOut').textContent='—';el('heightHint').textContent='Сначала выбери фонтан.'}
 if(f?.mode){el('fountainSummary').textContent=(f.mode==='ceiling'?'Шар под потолком · без грузика':'Одиночный шар · собственный грузик')+' · '+productLabel(f.balloons[0]);el('heightHint').textContent=f.mode==='ceiling'?'Длина свободно свисающей ленты. Перетаскивай шар, чтобы разместить его.':'Длина ленты от грузика до узла шара.'}el('fountainHeight').previousElementSibling.querySelector('label').textContent=f?.mode?'Длина ленты':'Нижняя лента выбранного';el('addSingle').disabled=el('addCeiling').disabled=!ready||testing||looseAdding||balloons.length>=MAX_BALLOONS;
 const list=el('fountainList');list.replaceChildren();for(const item of fountains){const btn=document.createElement('button');btn.type='button';btn.className='fountain-chip';btn.dataset.fountainId=String(item.id);btn.setAttribute('aria-pressed',String(item.id===selectedFountainId));btn.disabled=testing;const title=document.createElement('strong');title.textContent=item.mode?(item.mode==='ceiling'?'☁ Под потолком':'◉ С грузиком')+' · №'+item.id:'№'+item.id+' · '+item.presetKey+' шаров · '+item.baseSize+' см';const detail=document.createElement('small');detail.textContent=(item.mode==='ceiling'?'Свободная лента':item.preset.name)+' · '+Math.round(item.targetHeight*100)+' см';btn.append(title,detail);list.append(btn)}
}