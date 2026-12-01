// CandySky v53: единый экспериментальный мир для нескольких независимых фонтанов.
// Оригинальные v16 / v17 / v18 / v19 остаются неизменными файлами.
// Реальная физика Rapier + XPBD локально, библиотеки тестово загружаются с CDN (не production/offline).
const THREE_SOURCES=[['jsDelivr · Three.js 0.164.1','https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js']];
const RAPIER_SOURCES=[['jsDelivr · Rapier 0.21.0 (WASM внутри)','https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.21.0/dist/rapier.mjs']];
let lastLoadReport='',loadAttempt=0;
const describeError=err=>String(err?.message||err||'Ошибка без описания');
async function loadLibrary(label,sources,verify){
 const [provider,url]=sources[0];el('loadText').textContent='Загрузка '+label+' — '+provider+'…';
 try{const lib=await verify(await import(url));lastLoadReport+='\n'+label+': '+provider+' — OK';return lib}
 catch(err){lastLoadReport+='\n'+label+': '+describeError(err);throw new Error(label+': '+describeError(err)+' (проверьте интернет и HTTPS-доступ к библиотеке)')}
}
const loadThree=()=>loadLibrary('Three.js',THREE_SOURCES,async m=>{
 const lib=typeof m.Scene==='function'?m:m.default;
 if(typeof lib?.Scene!=='function'||typeof lib?.WebGLRenderer!=='function')throw Error('Некорректный API Three.js');return lib;
});
const loadRapier=()=>loadLibrary('Rapier',RAPIER_SOURCES,async m=>{
 const lib=typeof m.World==='function'?m:m.default;if(typeof lib?.init==='function')await lib.init();
 if(typeof lib?.World!=='function'||typeof lib?.JointData?.rope!=='function')throw Error('Некорректный API Rapier / JointData.rope');return lib;
});
