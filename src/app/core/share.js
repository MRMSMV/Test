// v66.5: композиция в ссылке (#s=…): сжатый снимок сцены. Нужен, чтобы из встроенного браузера (Telegram, Instagram…)
// перейти в Safari с той же сборкой — AR (Quick Look) на iPhone открывается только там. Заодно — «поделиться ссылкой».
const SHARE_PREFIX='#s=';let sharedArPending=false;
const b64url={enc:u8=>{let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode(...u8.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
 dec:t=>{const s=atob(t.replace(/-/g,'+').replace(/_/g,'/'));const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}};
async function pipeBytes(bytes,stream){return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())}
async function encodeSharedScene(snap){const {createdAt,...rest}=snap;return b64url.enc(await pipeBytes(new TextEncoder().encode(JSON.stringify(rest)),new CompressionStream('deflate-raw')))}
async function decodeSharedScene(text){return JSON.parse(new TextDecoder().decode(await pipeBytes(b64url.dec(text),new DecompressionStream('deflate-raw'))))}
// разбор адреса: {scene, ar} или null
// v66.8: на Android ссылка в Chrome уходит через intent://, а там нельзя «#» — композиция идёт в ?s=…&ar=1
async function readSharedScene(hash,search=''){
 if(hash?.startsWith(SHARE_PREFIX)){const [data,...flags]=hash.slice(SHARE_PREFIX.length).split('&');return {scene:await decodeSharedScene(data),ar:flags.includes('ar=1')}}
 const q=new URLSearchParams(search||'');if(!q.get('s'))return null;return {scene:await decodeSharedScene(q.get('s')),ar:q.get('ar')==='1'}}
function sharedCleanSearch(search){const q=new URLSearchParams(search||'');q.delete('s');q.delete('ar');const s=q.toString();return s?'?'+s:''}
async function sharedSceneUrl(base,{ar=false,query=false}={}){const data=await encodeSharedScene(snapshotScene());
 if(query){const u=new URL(base);u.searchParams.delete('s');u.searchParams.delete('ar');u.searchParams.set('s',data);if(ar)u.searchParams.set('ar','1');u.hash='';return u.toString()}
 return base+SHARE_PREFIX+data+(ar?'&ar=1':'')}
