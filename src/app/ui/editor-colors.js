function updateEditorColors(){
 const select=el('productColor'),family=el('productKind').value==='latex'?'latex':'foil',previous=select.value,same=select.dataset.family===family;
 select.replaceChildren();for(const [name,color]of family==='foil'?[...FOIL_CHROME_COLORS,...EDITOR_COLORS]:EDITOR_COLORS){const o=document.createElement('option');o.value=String(color);o.textContent=name;select.append(o)}if(same&&[...select.options].some(o=>o.value===previous))select.value=previous;select.dataset.family=family;
}