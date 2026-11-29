import cv2,numpy as np,json,subprocess
S='/tmp/claude-0/-home-user/73383949-84a5-53b7-b021-72b824d68a79/scratchpad'
C=json.load(open(S+'/clean.json'));cx,cy,w,h=C['sprites']['main']['crop']
svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w*2}" height="{h*2}" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="#000"/><path fill-rule="evenodd" fill="#fff" d="{C["vec"]["main"].get("pink","")}"/><path fill-rule="evenodd" fill="#fff" d="{C["vec"]["main"].get("mint","")}"/></svg>'
open(S+'/vmask.svg','w').write(svg)
subprocess.run(['node',S+'/svgshot2.js',S+'/vmask.svg',S+'/vmask.png',str(w*2),str(h*2)],check=True)
vm=cv2.imread(S+'/vmask.png',0).astype(np.float32)/255;vm=cv2.resize(vm,(w,h),interpolation=cv2.INTER_AREA)
a=cv2.imread(S+'/key5-main.png',cv2.IMREAD_UNCHANGED)[...,3].astype(np.float32)/255
extra=((vm>0.6)&(a<0.25)).astype(np.uint8);lost=((vm<0.4)&(a>0.75)).astype(np.uint8)
def blobs(m):
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((2,2),np.uint8));n,l,st,_=cv2.connectedComponentsWithStats(m,8)
    return sorted([(int(st[i,4]),int(st[i,0]+cx),int(st[i,1]+cy)) for i in range(1,n) if st[i,4]>=12],reverse=True)
e,lo=blobs(extra),blobs(lost)
print('filled-but-empty blobs (lost gaps):',len(e),e[:8]);print('empty-but-filled blobs:',len(lo),lo[:8])
pv=np.dstack([a*255]*3).astype(np.uint8);pv[extra>0]=(0,0,255);pv[lost>0]=(255,0,0);cv2.imwrite(S+'/vcheck.png',pv)
