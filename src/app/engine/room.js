
const ROOM_WALL_PANORAMA='data:image/webp;base64,@@ASSET_B64 room-walls.webp@@';
let roomWallMeshes=[],roomWallTextures=[];
function addRoomWallSurfaces(){
 const placements=[{side:'left',position:[-ROOM_HALF+.001,ROOM_HEIGHT/2,0],angle:Math.PI/2},{side:'center',position:[0,ROOM_HEIGHT/2,-ROOM_HALF+.001],angle:0},{side:'right',position:[ROOM_HALF-.001,ROOM_HEIGHT/2,0],angle:-Math.PI/2}];
 for(const item of placements){const mesh=new THREE.Mesh(new THREE.PlaneGeometry(ROOM_HALF*2,ROOM_HEIGHT),new THREE.MeshBasicMaterial({color:0x686e75,toneMapped:false}));mesh.position.set(...item.position);mesh.rotation.y=item.angle;mesh.name='room-wall-'+item.side;mesh.userData.roomWall=item.side;scene.add(mesh);roomWallMeshes.push(mesh)}
}
async function setupRoomWallTextures(){
 const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Не удалось загрузить оформление стен'));img.src=ROOM_WALL_PANORAMA});
 if(image.naturalWidth!==6000||image.naturalHeight!==1200)throw Error('Неверный размер панорамы стен');
 const preferred=foilReflectionMobile()?1000:2000,width=Math.max(5,Math.floor(Math.min(preferred,renderer.capabilities.maxTextureSize)/5)*5),height=width*3/5;
 for(let i=0;i<3;i++){const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');ctx.drawImage(image,i*2000,0,2000,1200,0,0,width,height);const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());roomWallTextures.push(map);const material=roomWallMeshes[i].material;material.color.setHex(0xffffff);material.map=map;material.needsUpdate=true}
}

const ROOM_FLOOR_IMAGE='data:image/webp;base64,@@ASSET_B64 room-floor.webp@@';
let roomFloorMesh=null,roomFloorTexture=null;
async function setupRoomFloorTexture(){
 const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Не удалось загрузить оформление пола'));img.src=ROOM_FLOOR_IMAGE});
 if(image.naturalWidth!==2000||image.naturalHeight!==2000)throw Error('Неверный размер текстуры пола');
 const size=Math.min(foilReflectionMobile()?1000:2000,renderer.capabilities.maxTextureSize),canvas=document.createElement('canvas');canvas.width=canvas.height=size;canvas.getContext('2d').drawImage(image,0,0,2000,2000,0,0,size,size);const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());roomFloorTexture=map;roomFloorMesh.material.map=map;roomFloorMesh.material.color.setHex(0xffffff);roomFloorMesh.material.needsUpdate=true;
}
const ROOM_CEILING_IMAGE='data:image/webp;base64,@@ASSET_B64 room-ceiling.webp@@';
let roomCeilingMesh=null,roomCeilingTexture=null;
async function setupRoomCeilingTexture(){
 const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Не удалось загрузить оформление потолка'));img.src=ROOM_CEILING_IMAGE});
 if(image.naturalWidth!==2000||image.naturalHeight!==2000)throw Error('Неверный размер текстуры потолка');
 const size=Math.min(foilReflectionMobile()?1000:2000,renderer.capabilities.maxTextureSize),canvas=document.createElement('canvas');canvas.width=canvas.height=size;canvas.getContext('2d').drawImage(image,0,0,size,size);const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());roomCeilingTexture=map;roomCeilingMesh.material.map=map;roomCeilingMesh.material.needsUpdate=true;
}
const ROOM_FOURTH_WALL_IMAGE='data:image/webp;base64,@@ASSET_B64 room-fourth-wall.webp@@';
let roomFourthWallMesh=null,roomFourthWallTexture=null;
async function setupFourthWallTexture(){
 const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Не удалось загрузить четвёртую стену'));img.src=ROOM_FOURTH_WALL_IMAGE});
 if(image.naturalWidth!==2000||image.naturalHeight!==1200)throw Error('Неверный размер четвёртой стены');
 const preferred=foilReflectionMobile()?1000:2000,width=Math.max(5,Math.floor(Math.min(preferred,renderer.capabilities.maxTextureSize)/5)*5),height=width*3/5,canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;canvas.getContext('2d').drawImage(image,0,0,2000,1200,0,0,width,height);const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());roomFourthWallTexture=map;roomFourthWallMesh.material.map=map;roomFourthWallMesh.material.color.setHex(0xffffff);roomFourthWallMesh.material.needsUpdate=true;roomWallTextures.push(map);
}
function addRoom(){
 const ceiling=new THREE.Mesh(new THREE.PlaneGeometry(5,5),new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0}));ceiling.rotation.x=Math.PI/2;ceiling.position.y=ROOM_HEIGHT+.001;ceiling.name='room-ceiling-greige';roomCeilingMesh=ceiling;scene.add(ceiling);

 addRoomWallSurfaces();
 const wall04=new THREE.Mesh(new THREE.PlaneGeometry(ROOM_HALF*2,ROOM_HEIGHT),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}));wall04.position.set(0,ROOM_HEIGHT/2,ROOM_HALF-.001);wall04.rotation.y=Math.PI;wall04.name='room-wall-front';wall04.userData.roomWall='front';scene.add(wall04);roomFourthWallMesh=wall04;roomWallMeshes.push(wall04);

 const floor=new THREE.Mesh(new THREE.PlaneGeometry(5,5),new THREE.MeshStandardMaterial({color:0x7d8187,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.001;floor.name='room-floor-dark-oak';roomFloorMesh=floor;scene.add(floor);
 const mat=new THREE.LineBasicMaterial({color:0xb0c2c0,transparent:true,opacity:.52}),corners=[[-2.5,-2.5],[2.5,-2.5],[2.5,2.5],[-2.5,2.5]];
 for(let i=0;i<4;i++){const [x,z]=corners[i],n=corners[(i+1)%4];for(const a of [[x,0,z,x,ROOM_HEIGHT,z],[x,ROOM_HEIGHT,z,n[0],ROOM_HEIGHT,n[1]]])scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a[0],a[1],a[2]),new THREE.Vector3(a[3],a[4],a[5])]),mat))}
 function cuboid(x,y,z,hx,hy,hz){const rigid=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x,y,z));world.createCollider(RAPIER.ColliderDesc.cuboid(hx,hy,hz).setFriction(.55).setRestitution(0),rigid)}
 cuboid(0,-.08,0,2.5,.08,2.5);cuboid(0,ROOM_HEIGHT+.08,0,2.5,.08,2.5);
 cuboid(-2.58,ROOM_HEIGHT/2,0,.08,ROOM_HEIGHT/2,2.5);cuboid(2.58,ROOM_HEIGHT/2,0,.08,ROOM_HEIGHT/2,2.5);
 cuboid(0,ROOM_HEIGHT/2,-2.58,2.5,ROOM_HEIGHT/2,.08);cuboid(0,ROOM_HEIGHT/2,2.58,2.5,ROOM_HEIGHT/2,.08);
}