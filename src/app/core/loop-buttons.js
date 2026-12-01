function animate(now){frameReq=requestAnimationFrame(animate);if(!ready)return;
 const delta=lastFrame?Math.min((now-lastFrame)/1000,.07):DT;lastFrame=now;
 if(!paused&&!testing){accumulator+=delta;let count=0;while(accumulator>=DT&&count<5){step();accumulator-=DT;count++}if(count===5)accumulator=0}
 syncBody();for(const b of balloons)drawRibbon(b);for(const seg of segments)drawRibbon(seg);if(now-lastMetrics>180){lastMetrics=now;metrics()}updateFoilReflections(now);renderer.render(scene,camera);
}
function setupButtons(){setupBalloonEditor();setupLooseButtons();setupRibbonStyleControls();el('presetSelect').addEventListener('change',renderControls);
 el('addFountain').addEventListener('click',()=>{if(!ready||testing)return;try{const kind=Number(el('presetSelect').value),f=addFountain(kind,null,{baseSize:Number(el('baseSelect').value)});msg('Добавлен фонтан №'+f.id+': '+kind+' шаров. Общая сцена: '+fountains.length+' фонтана, '+balloons.length+' шаров.')}catch(e){msg(String(e.message||e),true)}});
 el('fountainList').addEventListener('click',e=>{const btn=e.target.closest('[data-fountain-id]');if(!btn)return;const id=Number(btn.dataset.fountainId),f=getFountain(id);if(!f)return;selectedFountainId=id;selectedId=f.balloons[0]?.id;renderControls();metrics()});
 el('deleteFountain').addEventListener('click',()=>{const f=selectedFountain();if(!ready||testing||!f)return;if(!confirm('Удалить '+(f.mode?'шар':'фонтан')+' №'+f.id+'? Остальные сохранятся.'))return;removeFountain(f)});
 el('resetFountain').addEventListener('click',()=>{const f=selectedFountain();if(!ready||testing||!f)return;if(!confirm('Вернуть '+(f.mode?'шар':'фонтан')+' №'+f.id+' в начальное положение? Остальные не изменятся.'))return;resetSelectedFountain()});
 el('fountainHeight').addEventListener('input',e=>changeFountainHeight(Number(e.target.value)/100));
 el('gust').addEventListener('click',()=>{if(!ready||testing)return;for(const b of balloons){const angle=b.id*2.399963;b.body.applyImpulse({x:.008*Math.cos(angle),y:0,z:.008*Math.sin(angle)},true);b.ribbon.wind={x:3*Math.cos(angle),z:3*Math.sin(angle)}}msg('Порыв действует на все '+fountains.length+' фонтанов.')});
 el('pause').addEventListener('click',()=>{if(!ready||testing)return;paused=!paused;el('pause').textContent=paused?'Продолжить':'Пауза';msg(paused?'Сцена остановлена.':'Физика продолжается.')});
 el('saveDraft').addEventListener('click',()=>saveDraftNow(true));el('restoreDraft').addEventListener('click',()=>restoreDraft());
}

