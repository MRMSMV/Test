function setupBalloonEditor(){
 updateEditorColors();
 for(let i=0;i<=9;i++){const o=document.createElement('option');o.value=i;o.textContent=i;el('productDigit').append(o)}
 for(const [key,value] of Object.entries(LATEX_FINISHES)){const option=document.createElement('option');option.value=key;option.textContent=value.label;el('productFinish').append(option)}
 updateProductSizes();el('productKind').addEventListener('change',updateProductSizes);el('productDigit').addEventListener('change',updateSizeReference);el('productSize').addEventListener('change',updateSizeReference);
 el('balloonSlots').addEventListener('click',e=>{const btn=e.target.closest('[data-slot-id]');if(btn){selectBalloon(Number(btn.dataset.slotId));el('useTopSlot').hidden=true;el('editorStatus').textContent=''}});
 el('replaceBalloon').addEventListener('click',async()=>{el('replaceBalloon').disabled=true;try{await replaceBalloonProduct(chosen(),editorProduct(),Number(el('productColor').value))}catch(e){el('editorStatus').textContent=e.message}finally{el('replaceBalloon').disabled=false}});
 el('useTopSlot').addEventListener('click',async()=>{const top=selectedFountain()?.balloons[0];if(!top)return;if(!confirm('Заменить верхний шар выбранного фонтана?'))return;try{await replaceBalloonProduct(top,editorProduct(),Number(el('productColor').value));selectBalloon(top.id)}catch(e){el('editorStatus').textContent=e.message}});
}


let looseAdding=false;