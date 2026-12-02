// v66.5: композиция в ссылке (#s=…): сжатый снимок сцены. Нужен, чтобы из встроенного браузера (Telegram, Instagram…)
// перейти в Safari с той же сборкой — AR (Quick Look) на iPhone открывается только там. Заодно — «поделиться ссылкой».
const SHARE_PREFIX='#s=';let sharedArPending=false;
const b64url={enc:u8=>{let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode(...u8.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
 dec:t=>{const s=atob(t.replace(/-/g,'+').replace(/_/g,'/'));const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}};
async function pipeBytes(bytes,stream){return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())}
async function encodeSharedScene(snap){const {createdAt,...rest}=snap;return b64url.enc(await pipeBytes(new TextEncoder().encode(JSON.stringify(rest)),new CompressionStream('deflate-raw')))}
async function decodeSharedScene(text){return JSON.parse(new TextDecoder().decode(await pipeBytes(b64url.dec(text),new DecompressionStream('deflate-raw'))))}
// разбор адреса: {scene, ar} или null
async function readSharedScene(hash){if(!hash?.startsWith(SHARE_PREFIX))return null;const [data,...flags]=hash.slice(SHARE_PREFIX.length).split('&');
 return {scene:await decodeSharedScene(data),ar:flags.includes('ar=1')}}
async function sharedSceneUrl(base,{ar=false}={}){return base+SHARE_PREFIX+await encodeSharedScene(snapshotScene())+(ar?'&ar=1':'')}
