function renderControls(){el('ceilingCount').max=String(Math.max(0,MAX_BALLOONS-balloons.length));renderRibbonStyleControls();renderBalloonEditor();updateTopRibbonHint();const f=selectedFountain(),p=f?.preset;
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
function renderRibbonStyleControls(){
 const f=selectedFountain(),select=el('ribbonColor');select.disabled=!ready||testing||!f;select.value=f?.ribbonStyle||'';
 const legacy=select.querySelector('[value=""]');if(legacy)legacy.disabled=!!f?.ribbonStyle;
 el('ribbonStyleHint').textContent=f?.mode==='ceiling'?'Свободная лента шириной 5 мм. Цвет относится только к этому шару.':'Все ленты шириной 5 мм, точки узлов, перехват и хвостики грузика — одного цвета.';
}
function setupRibbonStyleControls(){
 const select=el('ribbonColor'),legacy=document.createElement('option');legacy.value='';legacy.textContent='Текущие цвета';select.append(legacy);
 for(const [key,style] of Object.entries(RIBBON_STYLES)){const o=document.createElement('option');o.value=key;o.textContent=style.label;select.append(o)}
 select.addEventListener('change',()=>{if(!ready||testing)return;try{setCompositionRibbonStyle(selectedFountain(),select.value)}catch(e){msg(e.message,true)}});
}
function updateTopRibbonHint(){const f=selectedFountain(),b=chosen();if(!f||f.mode||!b){el('topRibbonHint').hidden=true;return}el('topRibbonHint').hidden=false;const sizes=FOUNTAIN_RULES[f.baseSize][b.fountainRole==='top'?'top':'side'];el('topRibbonHint').textContent='База '+f.baseSize+' см. '+(b.fountainRole==='top'?'Наверху: латекс '+sizes.join(', ')+' см, цифры и фигурки всех размеров каталога.':'Сбоку: латекс '+sizes.join(', ')+' см и маленькие фигурки.')}
// Подписки интерфейса на события движка.
bus.on('message',({text,problem})=>msg(text,problem));
bus.on('loading',text=>{el('loadText').textContent=text});
bus.on('draftStatus',text=>{el('draftStatus').textContent=text});
if(LAB){
 bus.on('change',()=>{renderControls();metrics()});
 bus.on('controls',()=>renderControls());
 bus.on('editor',()=>renderBalloonEditor());
 bus.on('ribbonControls',()=>renderRibbonStyleControls());
 bus.on('editorStatus',text=>{el('editorStatus').textContent=text});
 bus.on('useTopSlot',hidden=>{el('useTopSlot').hidden=hidden});
 bus.on('metricsTick',()=>metrics());
}