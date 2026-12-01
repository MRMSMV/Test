const sempertexCache=new Map();
function sempertexBody(data){
 if(sempertexCache.has(data.series))return sempertexCache.get(data.series);
 const vertices=[],indices=[],rows=[],S=96;
 for(const [r,y] of data.profile){const row=[];if(r<1e-9){row.push(vertices.length/3);vertices.push(0,y,0)}else for(let j=0;j<S;j++){const a=2*Math.PI*j/S;row.push(vertices.length/3);vertices.push(r*Math.sin(a),y,r*Math.cos(a))}rows.push(row)}
 for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];for(let j=0;j<S;j++){const k=(j+1)%S;if(a.length===1)indices.push(a[0],b[j],b[k]);else if(b.length===1)indices.push(a[j],b[0],a[k]);else indices.push(a[j],b[j],a[k],a[k],b[j],b[k])}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeBoundingBox();const d=data.maxDiameterCm/100,f=d/(g.boundingBox.max.x-g.boundingBox.min.x);g.scale(f,1,f);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();sempertexCache.set(data.series,g);return g;
}
const LATEX_FINISHES={
 fashion:{label:'Fashion',color:0xdc102a,roughness:.24,metalness:0,clearcoat:.18,clearcoatRoughness:.3,specularIntensity:.65,envMapIntensity:.45},
 pastel:{label:'Pastel Mate',color:0xf5cedb,roughness:.48,metalness:0,clearcoat:.025,clearcoatRoughness:.5,specularIntensity:.43,envMapIntensity:.3},
 reflex:{label:'Reflex',color:0xba8298,roughness:.16,metalness:.72,clearcoat:.32,clearcoatRoughness:.18,specularIntensity:.85,envMapIntensity:1.05},
 cristal:{label:'Cristal / прозрачный',color:0xfff8e7,roughness:.065,metalness:0,transmission:0,transparent:true,opacity:.16,depthWrite:false,thickness:.00015,ior:1.48,clearcoat:.12,clearcoatRoughness:.25,envMapIntensity:.5}
};
// Thin latex shells blend back-to-front with the other transparent shells.
// Native transmission samples the opaque-only buffer in Three r164 and hides them.
function configureCristalShell(material){
 material.side=THREE.DoubleSide;
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float shellView=abs(dot(normal,normalize(vViewPosition)));
   float shellSpecular=dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.2126,.7152,.0722));
   diffuseColor.a=clamp(mix(.075,.42,pow(1.0-shellView,2.0))+.75*shellSpecular,.075,.85);
   #include <opaque_fragment>
  `);
 };
 material.customProgramCacheKey=()=> 'candysky-cristal-shell-v1';
}
function createSempertexVisual(series,finish='fashion',color=null){
 const data=SEMPERTEX_DATA.find(s=>s.series===series);if(!data)throw Error('Unknown Sempertex size');const f=LATEX_FINISHES[finish],{label,...properties}=f,material=new THREE.MeshPhysicalMaterial(properties),g=new THREE.Group(),body=new THREE.Mesh(sempertexBody(data),material);body.name='sempertex-body';g.add(body);
 if(color!==null)material.color.setHex(color);if(finish==='cristal')configureCristalShell(material);
 const r=data.neckRadiusM,knotY=data.knotCenterY,neckMaterial=material.clone();neckMaterial.roughness=Math.max(material.roughness,.34);neckMaterial.clearcoat=.05;neckMaterial.metalness*=.5;if(finish==='cristal'){neckMaterial.transmission=0;neckMaterial.opacity=.55;neckMaterial.thickness=.001}
 // A soft overhand latex knot, not the old axisymmetric flange.
 const knotPoints=[[-.55,-.1,0],[-1,.25,.3],[-.6,.66,.58],[.3,.66,.32],[1,.05,-.3],[.58,-.48,-.48],[-.35,-.5,-.25],[-.9,.1,.25],[0,.22,.6],[.65,-.12,.2],[.18,-.6,0]].map(([x,y,z])=>new THREE.Vector3(x*r*.85,knotY+y*r*.8,z*r*.8));
 const knot=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(knotPoints),80,r*.32,10,false),neckMaterial);knot.name='latex-knot';g.add(knot);const core=new THREE.Mesh(new THREE.SphereGeometry(r*.76,24,16),neckMaterial.clone());core.scale.set(1,.65,.8);core.position.set(0,knotY,0);core.name='compressed-knot-core';g.add(core);
 // A deflated, thin rubber tail and its small rolled mouth.
 const rows=24,cols=20,p=[],idx=[];
 for(let side=0;side<2;side++)for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const t=j/rows,u=i/cols*2-1,w=r*(.32+.56*t*t),y=knotY-.003-data.tailLengthM*t+.0016*t**8*(1-u*u),z=(side?1:-1)*.00010+.00035*Math.sin(u*Math.PI*2)*Math.sin(Math.PI*t);p.push(u*w,y,z)}
 const count=(rows+1)*(cols+1);for(let side=0;side<2;side++)for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=side*count+j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;if(side)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c)}
 const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));tg.setIndex(idx);tg.computeVertexNormals();const tail=new THREE.Mesh(tg,neckMaterial.clone());tail.material.side=THREE.DoubleSide;tail.name='deflated-latex-tail';g.add(tail);
 const edge=[];for(let i=0;i<=30;i++){const u=i/30*2-1;edge.push(new THREE.Vector3(u*r*.88,knotY-.003-data.tailLengthM+.0016*(1-u*u),0))}g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge),30,.00035,7,false),neckMaterial.clone()));g.userData={series,finish,diameterCm:data.maxDiameterCm,referenceFamily:data.referenceFamily};return g;
}
function setupSempertexStudio(){
 const environment=new THREE.Scene();environment.background=new THREE.Color(0x6f6f6f);environment.add(new THREE.Mesh(new THREE.SphereGeometry(8,32,16),new THREE.MeshBasicMaterial({color:0x6f6f6f,side:THREE.BackSide})));
 for(const [position,size,color] of [[[-3,3,4],[2.8,5],0xffffff],[[3,1.2,3],[1.7,4.5],0xffffff],[[0,5,-1],[4,3],0xffffff],[[0,-2.5,4],[3,.5],0xb8b8b8]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(...size),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));m.position.set(...position);m.lookAt(0,0,0);environment.add(m)}
 const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(environment,.035,.1,20).texture;pmrem.dispose();for(const o of environment.children){o.geometry?.dispose();o.material?.dispose()}
 for(const light of scene.children.filter(o=>o.isLight)){if(light.isHemisphereLight)light.intensity=1.15;else light.intensity*=.65}renderer.toneMappingExposure=1.1;
}

const LATEX_COLLIDERS={"R-5":[{"x":0,"y":0.026983559588050994,"z":0,"r":0.027259720918770085},{"x":0,"y":0.052658619258759976,"z":0,"r":0.04461096401280354},{"x":0,"y":0.08523274828172075,"z":0,"r":0.062455019920817596},{"x":0,"y":0.10063702168646574,"z":0,"r":0.06499999999999999},{"x":0,"y":0.11114631972086754,"z":0,"r":0.05991916854683426}],"R-9":[{"x":0,"y":0.04774021977508164,"z":0,"r":0.048228809205298435},{"x":0,"y":0.09316525059804923,"z":0,"r":0.07892709090673299},{"x":0,"y":0.1507964010321313,"z":0,"r":0.11049734304214107},{"x":0,"y":0.1780501154590887,"z":0,"r":0.11499999999999999},{"x":0,"y":0.1966434909372394,"z":0,"r":0.10601083495594774}],"R-10":[{"x":0,"y":0.05189155181326264,"z":0,"r":0.05242262686316461},{"x":0,"y":0.10126657686440967,"z":0,"r":0.08579031628454284},{"x":0,"y":0.16390913158360138,"z":0,"r":0.12010580766704329},{"x":0,"y":0.1935327342130856,"z":0,"r":0.12499999999999999},{"x":0,"y":0.2137429251820235,"z":0,"r":0.11522916823628647}],"R-12":[{"x":0,"y":0.06311253393438003,"z":0,"r":0.06371947125938576},{"x":0,"y":0.1251702193756222,"z":0,"r":0.10514158464148281},{"x":0,"y":0.19864741211937206,"z":0,"r":0.14488607931055406},{"x":0,"y":0.23281621455110055,"z":0,"r":0.14999999999999997},{"x":0,"y":0.2567117874122182,"z":0,"r":0.13805747260223336}],"R-18":[{"x":0,"y":0.08029796320292379,"z":0,"r":0.05354004123594338},{"x":0,"y":0.15179398787718792,"z":0,"r":0.15307801733248494},{"x":0,"y":0.22664249546478193,"z":0,"r":0.20595746933905876},{"x":0,"y":0.2677893839791282,"z":0,"r":0.22499999999999998},{"x":0,"y":0.2890797626989983,"z":0,"r":0.21800876698296986}],"R-24":[{"x":0,"y":0.20635769834211531,"z":0,"r":0.20759809982551627},{"x":0,"y":0.24615831945122257,"z":0,"r":0.2431318077329573},{"x":0,"y":0.2942894839689753,"z":0,"r":0.2793801547909613},{"x":0,"y":0.33122591413409486,"z":0,"r":0.29970724591209263},{"x":0,"y":0.33590574372745813,"z":0,"r":0.29692579613868386}],"R-36":[{"x":0,"y":0.152130121854471,"z":0,"r":0.027592001492881317},{"x":0,"y":0.329110877887958,"z":0,"r":0.33077299454491016},{"x":0,"y":0.4362847267644554,"z":0,"r":0.4183443258425826},{"x":0,"y":0.5078279550337347,"z":0,"r":0.4571593320291058},{"x":0,"y":0.5588749933385915,"z":0,"r":0.3531930783969997}]};
const latexMassProperties=new Map();
const sempertexSpecs=new Map();
function sempertexSpec(p){
 const data=SEMPERTEX_DATA.find(d=>d.maxDiameterCm===p.sizeCm);if(!data||!LATEX_FINISHES[p.finish||'fashion'])throw Error('Неизвестный Sempertex');
 if(!sempertexSpecs.has(data.series)){
  const geometry=sempertexBody(data),verts=[],parts=[],profile=data.profile;
  // A convex collider sampled from this size's approved body, excluding its soft knot/tail.
  for(let i=0;i<profile.length;i+=8){const [r,y]=profile[i];for(let j=0;j<24;j++){const a=j*Math.PI/12;verts.push(r*Math.cos(a),y,r*Math.sin(a))}}
  verts.push(0,geometry.boundingBox.max.y,0);
  // Conservative placement bounds from short sections; never use a whole giant bounding sphere for a pear.
  for(let i=0;i<profile.length-1;i+=20){const slice=profile.slice(i,Math.min(i+21,profile.length)),lo=Math.min(...slice.map(v=>v[1])),hi=Math.max(...slice.map(v=>v[1])),r=Math.max(...slice.map(v=>v[0]));parts.push({x:0,y:(lo+hi)/2,z:0,r:Math.hypot(r,(hi-lo)/2)})}
  const volume=data.visualGasVolumeM3,gas=data.series==='R-5'?'air':'helium',shellMass=.003*(data.maxDiameterCm/30)**1.8;
  sempertexSpecs.set(data.series,{geometry,series:data.series,hulls:[new Float32Array(verts)],parts:LATEX_COLLIDERS[data.series],tie:data.knotCenterY,top:geometry.boundingBox.max.y,radius:data.maxDiameterCm/200,volume,gas,mass:shellMass+(gas==='air'?AIR_DENSITY:.1786)*volume});
 }
 return {...sempertexSpecs.get(data.series),...p,brand:'Sempertex',finish:p.finish||'fashion'};
}
function createLatexVisual(b,spec){
 const group=createSempertexVisual(spec.series,spec.finish,b.color);
 for(const mesh of [...group.children]){mesh.userData={...mesh.userData,picker:'balloon',balloonId:b.id,ownedGeometry:mesh.geometry!==spec.geometry};b.visual.add(mesh)}
}

function productSpec(product=null){
 const p=product||{kind:'latex',sizeCm:30,finish:'fashion'};if(p.kind!=='latex'&&p.foilFinish!==undefined&&p.foilFinish!=='chrome')throw Error('Неизвестное покрытие фольги');
 if(FOIL_SHAPES[p.kind])return {...foilShapeData(p.kind,p.sizeCm),kind:p.kind,sizeCm:p.sizeCm}
 if(p.kind==='latex')return sempertexSpec(p);
 if(p.kind!=='foilDigit'||p.sizeCm!==102||!Number.isInteger(p.digit)||p.digit<0||p.digit>9)throw Error('Неизвестный товар');
 return foilDigitData(p);
}