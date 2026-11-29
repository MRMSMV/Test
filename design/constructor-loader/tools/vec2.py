import cv2,numpy as np,json,sys
S='/tmp/claude-0/-home-user/73383949-84a5-53b7-b021-72b824d68a79/scratchpad'
EPS=float(sys.argv[1]) if len(sys.argv)>1 else 1.8     # polygon tolerance, texture px (main)
CT=float(sys.argv[2]) if len(sys.argv)>2 else 32.0     # vertices turning more than this stay sharp
BLUR=float(sys.argv[3]) if len(sys.argv)>3 else 1.0
HOLEMIN=float(sys.argv[4]) if len(sys.argv)>4 else 25
C=json.load(open(S+'/clean.json'))
cross2=lambda a,b:a[...,0]*b[...,1]-a[...,1]*b[...,0]
def resample(p,step):
    q=np.vstack([p,p[:1]]);d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];n=max(8,int(d[-1]/step));t=np.linspace(0,d[-1],n,endpoint=False)
    return np.stack([np.interp(t,d,q[:,0]),np.interp(t,d,q[:,1])],1)
def gsmooth(p,sig):
    k=max(1,int(sig*3));w=np.exp(-0.5*(np.arange(-k,k+1)/sig)**2);w/=w.sum();pad=np.concatenate([p[-k:],p,p[:k]])
    return np.stack([np.convolve(pad[:,i],w,'valid') for i in range(2)],1)
def poly(p,eps):
    a=cv2.approxPolyDP(p.astype(np.float32).reshape(-1,1,2),eps,True)[:,0,:].astype(float)
    return a
def rounded_path(v,ct):
    n=len(v)
    if n<3:return ''
    ang=[]
    for i in range(n):
        a=v[i]-v[i-1];b=v[(i+1)%n]-v[i];ang.append(abs(np.degrees(np.arctan2(cross2(a,b),np.dot(a,b)))))
    corner=[x>ct for x in ang]
    mid=lambda i:(v[i]+v[(i+1)%n])/2
    start=corner.index(True) if any(corner) else None
    order=list(range(n)) if start is None else [(start+k)%n for k in range(n)]
    f=lambda q:f'{q[0]:.2f} {q[1]:.2f}'
    if start is None:s='M'+f(mid(n-1))
    else:s='M'+f(v[start])
    for k,i in enumerate(order):
        if start is not None and k==0:continue
        s+=('L'+f(v[i])) if corner[i] else ('Q'+f(v[i])+' '+f(mid(i)))
    if start is not None:s+='L'+f(v[start])
    return s+'Z'
def vectorize(a,minarea,eps):
    UP=4;f=cv2.GaussianBlur(cv2.resize(a,None,fx=UP,fy=UP,interpolation=cv2.INTER_CUBIC),(0,0),UP*BLUR)
    cs,hier=cv2.findContours((f>.5).astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);res=[]
    for ci,(c,h) in enumerate(zip(cs,hier[0])):
        if abs(cv2.contourArea(c))/UP/UP<(minarea if h[3]==-1 else min(minarea,HOLEMIN)):continue
        p=gsmooth(resample(c[:,0,:].astype(float)/UP,0.5),1.2)
        v=poly(p,eps)
        if len(v)<3:continue
        res.append((rounded_path(v,CT),p,h[3]==-1,v,ci,h[3]))
    return res
out={};olines=[]
for part in ('main','sub'):
    im=cv2.imread(f'{S}/key5-{part}.png',cv2.IMREAD_UNCHANGED);a=im[...,3].astype(np.float32)/255
    hue=cv2.medianBlur(cv2.cvtColor(im[...,:3],cv2.COLOR_BGR2HSV)[...,0],7);groups={}
    vs=vectorize(a,25 if part=='main' else 4,EPS if part=='main' else EPS*.5);gof={}
    for d,p,isout,v,ci,par in vs:                     # classify outer contours by the colour inside them
        if isout and part=='main':
            m=np.zeros(a.shape,np.uint8);cv2.fillPoly(m,[p.astype(np.int32)],1);hv=hue[(m>0)&(a>0.9)]
            gof[ci]='mint' if len(hv) and 40<np.median(hv)<110 else 'pink'
    for d,p,isout,v,ci,par in vs:
        g='sub'
        if part=='main':
            g=gof.get(ci if isout else par,'pink')      # a hole belongs to the letter that contains it
            if isout:
                # outline as two halves, both running from the leftmost to the rightmost point
                iL=int(np.argmin(p[:,0]));q=np.roll(p,-iL,axis=0);iR=int(np.argmax(q[:,0]))
                halves=[q[:iR+1],np.vstack([q[:1],q[iR:][::-1]])]
                hd=[]
                for hf in halves:
                    hf=cv2.approxPolyDP(hf.astype(np.float32).reshape(-1,1,2),0.7,False)[:,0,:]
                    if len(hf)>1:hd.append('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in hf))
                olines.append({'g':g,'h':hd,'x':float(q[:,0].min()),'x2':float(q[:,0].max())})
        groups.setdefault(g,[]).append(d)
    out[part]={g:''.join(x) for g,x in groups.items()}
    print(part,{g:len(x) for g,x in groups.items()})
C['vec']=out;C['vecOuter']=olines;json.dump(C,open(S+'/clean.json','w'),separators=(',',':'))
cx,cy,w,h=C['sprites']['main']['crop']
svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w*2}" height="{h*2}" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="#2f2c2b"/><path fill-rule="evenodd" fill="#f3bdbb" d="{out["main"].get("pink","")}"/><path fill-rule="evenodd" fill="#a2dacd" d="{out["main"].get("mint","")}"/></svg>'
open(S+'/vecprev.svg','w').write(svg)
