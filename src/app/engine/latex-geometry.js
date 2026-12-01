function profileRadius(s){if(s<=LATEX_PROFILE[0][0])return 0;for(let i=1;i<LATEX_PROFILE.length;i++){const a=LATEX_PROFILE[i-1],b=LATEX_PROFILE[i];if(s<=b[0])return a[1]+(b[1]-a[1])*(s-a[0])/(b[0]-a[0])}return LATEX_PROFILE[LATEX_PROFILE.length-1][1]}
const LATEX_TANGENTS=LATEX_PROFILE.map((point,i)=>{
 const n=LATEX_PROFILE.length;
 if(i===0||i===n-1){
  const a=LATEX_PROFILE[i===0?0:n-2],b=LATEX_PROFILE[i===0?1:n-1],h=b[0]-a[0],delta=(b[1]-a[1])/h;
  const c=LATEX_PROFILE[i===0?2:n-3],other=i===0?(LATEX_PROFILE[2][1]-b[1])/(LATEX_PROFILE[2][0]-b[0]):(a[1]-c[1])/(a[0]-c[0]);
  const hOther=i===0?LATEX_PROFILE[2][0]-b[0]:a[0]-c[0];
  const t=((2*h+hOther)*delta-h*other)/(h+hOther);
  return t*delta<=0?0:Math.abs(t)>3*Math.abs(delta)?3*delta:t;
 }
 const a=LATEX_PROFILE[i-1],b=LATEX_PROFILE[i+1],h0=point[0]-a[0],h1=b[0]-point[0],d0=(point[1]-a[1])/h0,d1=(b[1]-point[1])/h1;
 if(d0*d1<=0)return 0;
 const w0=2*h1+h0,w1=h1+2*h0;
 return (w0+w1)/(w0/d0+w1/d1);
});
function smoothProfileRadius(s){
 if(s<=0)return LATEX_PROFILE[0][1];
 if(s>=1)return LATEX_PROFILE.at(-1)[1];
 let i=1;while(i<LATEX_PROFILE.length-1&&s>LATEX_PROFILE[i][0])i++;
 const a=LATEX_PROFILE[i-1],b=LATEX_PROFILE[i],h=b[0]-a[0],t=(s-a[0])/h,t2=t*t,t3=t2*t;
 return Math.max(0,(2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*h*LATEX_TANGENTS[i-1]+(-2*t3+3*t2)*b[1]+(t3-t2)*h*LATEX_TANGENTS[i]);
}
function createBalloonGeometry(){
 const pts=[];for(let i=0;i<=192;i++){const s=i/192;pts.push(new THREE.Vector2(smoothProfileRadius(s),.52-.97*s))}
 const n=LATEX_PROFILE.at(-1)[1],y=-.45;
 for(const p of [[n*.94,y-.009],[n*.77,y-.028],[n*.77,y-.052],[n*1.24,y-.058],[n*1.32,y-.065],[n*1.05,y-.072],[n*.7,y-.079],[0,y-.084]])pts.push(new THREE.Vector2(...p));
 const geometry=new THREE.LatheGeometry(pts.reverse(),96);geometry.computeBoundingBox();
 const bb=geometry.boundingBox,center=(bb.min.y+bb.max.y)*.5;geometry.translate(0,-center,0);
 geometry.computeBoundingBox();geometry.scale(.30,.385/(geometry.boundingBox.max.y-geometry.boundingBox.min.y),.30);geometry.computeBoundingBox();
 tieY=geometry.boundingBox.min.y+.004;topY=geometry.boundingBox.max.y;
 let unitVol=0;for(let i=0;i<160;i++){const s0=i/160,s1=(i+1)/160,rad0=profileRadius(s0)*.30,rad1=profileRadius(s1)*.30;unitVol+=Math.PI*(rad0*rad0+rad0*rad1+rad1*rad1)/3*(.385*.97/1.054)/160}
 volume=unitVol;buoyantForceN=AIR_DENSITY*volume*GRAVITY;return geometry;
}