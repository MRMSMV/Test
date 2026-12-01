# Contour → corners kept sharp; every run between corners fitted with the fewest smooth cubic Béziers
# (Schneider's algorithm, as in Illustrator/potrace auto-trace). Holes inherit their parent letter's colour.
import cv2,numpy as np,json,sys
S='/tmp/claude-0/-home-user/73383949-84a5-53b7-b021-72b824d68a79/scratchpad'
TOL=float(sys.argv[1]) if len(sys.argv)>1 else 1.1    # max deviation, texture px
CT=float(sys.argv[2]) if len(sys.argv)>2 else 34.0    # corner angle, degrees
PRE=float(sys.argv[3]) if len(sys.argv)>3 else 1.6    # pre-smoothing sigma (kills pixel/brush noise)
FAIR=float(sys.argv[4]) if len(sys.argv)>4 else 0     # fairing sigma between corners, px
WIN=int(sys.argv[5]) if len(sys.argv)>5 else 8         # corner detection half-window, samples
C=json.load(open(S+'/clean.json'))
cross2=lambda a,b:a[...,0]*b[...,1]-a[...,1]*b[...,0]
def resample(p,step):
    q=np.vstack([p,p[:1]]);d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];n=max(8,int(d[-1]/step));t=np.linspace(0,d[-1],n,endpoint=False)
    return np.stack([np.interp(t,d,q[:,0]),np.interp(t,d,q[:,1])],1)
def gsmooth(p,sig):
    k=max(1,int(sig*3));w=np.exp(-0.5*(np.arange(-k,k+1)/sig)**2);w/=w.sum();pad=np.concatenate([p[-k:],p,p[:k]])
    return np.stack([np.convolve(pad[:,i],w,'valid') for i in range(2)],1)
def corners(p,win=8,thr=34):
    n=len(p);i=np.arange(n);v1=p-p[(i-win)%n];v2=p[(i+win)%n]-p
    ang=np.degrees(np.abs(np.arctan2(cross2(v1,v2),np.sum(v1*v2,1))))
    c=[k for k in range(n) if ang[k]>thr and ang[k]>=ang[[(k+j)%n for j in range(-win,win+1)]].max()]
    out=[]
    for k in c:
        if not out or k-out[-1]>win:out.append(k)
    if len(out)>1 and (out[0]+n-out[-1])<=win:out.pop()
    return out
# ---------- Schneider curve fitting ----------
def bez(ctrl,t):
    t=np.asarray(t)[:,None];mt=1-t
    return mt**3*ctrl[0]+3*mt**2*t*ctrl[1]+3*mt*t**2*ctrl[2]+t**3*ctrl[3]
def bez1(c,t):t=np.asarray(t)[:,None];mt=1-t;return 3*mt**2*(c[1]-c[0])+6*mt*t*(c[2]-c[1])+3*t**2*(c[3]-c[2])
def bez2(c,t):t=np.asarray(t)[:,None];return 6*(1-t)*(c[2]-2*c[1]+c[0])+6*t*(c[3]-2*c[2]+c[1])
def chord(p):d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];return d/d[-1] if d[-1]>0 else np.linspace(0,1,len(p))
def gen(p,u,t1,t2):
    p0,p3=p[0],p[-1];A1=np.outer(3*(1-u)**2*u,1)*t1;A2=np.outer(3*(1-u)*u**2,1)*t2
    c00=np.sum(A1*A1);c01=np.sum(A1*A2);c11=np.sum(A2*A2)
    tmp=p-bez(np.array([p0,p0,p3,p3]),u);x0=np.sum(A1*tmp);x1=np.sum(A2*tmp)
    det=c00*c11-c01*c01;seg=np.hypot(*(p3-p0))
    if abs(det)>1e-12:a1=(x0*c11-c01*x1)/det;a2=(c00*x1-c01*x0)/det
    else:a1=a2=seg/3
    if a1<seg*1e-6 or a2<seg*1e-6:a1=a2=seg/3
    return np.array([p0,p0+t1*a1,p3+t2*a2,p3])
def reparam(c,p,u):
    d=bez(c,u)-p;n=np.sum(d*bez1(c,u),1);dd=np.sum(bez1(c,u)**2,1)+np.sum(d*bez2(c,u),1)
    return np.clip(u-np.where(np.abs(dd)>1e-12,n/dd,0),0,1)
def fit(p,t1,t2,tol,depth=0):
    if len(p)==2:
        dist=np.hypot(*(p[1]-p[0]))/3;return [np.array([p[0],p[0]+t1*dist,p[1]+t2*dist,p[1]])]
    u=chord(p);c=gen(p,u,t1,t2)
    for _ in range(6):
        err=np.hypot(*(bez(c,u)-p).T);i=int(np.argmax(err))
        if err[i]<tol:return [c]
        u=reparam(c,p,u);c=gen(p,u,t1,t2)
    err=np.hypot(*(bez(c,u)-p).T);i=int(np.argmax(err))
    if err[i]<tol or depth>12 or len(p)<6:return [c]
    i=min(max(i,2),len(p)-3);tc=p[i-1]-p[i+1];tc/=np.hypot(*tc)+1e-12
    return fit(p[:i+1],t1,tc,tol,depth+1)+fit(p[i:],-tc,t2,tol,depth+1)
def tan(p,i,dirn,k=4):
    j=min(len(p)-1,max(0,i+dirn*k));v=p[j]-p[i];return v/(np.hypot(*v)+1e-12)
def fit_closed(p,tol,ct):
    cid=corners(p,WIN,ct);n=len(p)
    if len(cid)==0:cid=[0,n//2];sharp=False
    else:sharp=True
    curves=[]
    for k in range(len(cid)):
        i,j=cid[k],cid[(k+1)%len(cid)];seg=p[i:j+1] if j>i else np.vstack([p[i:],p[:j+1]])
        if len(seg)<2:continue
        if FAIR>0 and len(seg)>6:
            sig=min(FAIR/0.5,len(seg)/5)            # samples are 0.5 px apart
            k=max(1,int(sig*3));w=np.exp(-0.5*(np.arange(-k,k+1)/sig)**2);w/=w.sum()
            if sharp:pad=np.concatenate([2*seg[:1]-seg[k:0:-1],seg,2*seg[-1:]-seg[-2:-k-2:-1]])   # odd reflection keeps ends fixed and straight
            else:pad=np.concatenate([p[(np.arange(i-k,i))%n],seg,p[(np.arange(j+1,j+k+1))%n]])
            sm=np.stack([np.convolve(pad[:,q],w,'valid') for q in range(2)],1)
            if sharp:sm[0]=seg[0];sm[-1]=seg[-1]
            seg=sm
        if sharp:t1,t2=tan(seg,0,1,8),tan(seg,len(seg)-1,-1,8)
        else:  # smooth closed: tangent continuous at both split points
            a=p[(i+3)%n]-p[(i-3)%n];a/=np.hypot(*a);b=p[(j+3)%n]-p[(j-3)%n];b/=np.hypot(*b);t1,t2=a,-b
        curves+=fit(seg,t1,t2,tol)
    return curves
def to_d(curves):
    f=lambda q:f'{q[0]:.2f} {q[1]:.2f}';s='M'+f(curves[0][0])
    for c in curves:s+='C'+f(c[1])+' '+f(c[2])+' '+f(c[3])
    return s+'Z'
def sample(curves,step=.5):
    pts=[]
    for c in curves:
        L=np.sum(np.hypot(*np.diff(bez(c,np.linspace(0,1,12)),axis=0).T));pts.append(bez(c,np.linspace(0,1,max(3,int(L/step)),endpoint=False)))
    return np.vstack(pts)
def vectorize(a,minarea,holemin,tol):
    UP=4;f=cv2.GaussianBlur(cv2.resize(a,None,fx=UP,fy=UP,interpolation=cv2.INTER_CUBIC),(0,0),UP*.7)
    cs,hier=cv2.findContours((f>.5).astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);res=[]
    for ci,(c,h) in enumerate(zip(cs,hier[0])):
        if abs(cv2.contourArea(c))/UP/UP<(minarea if h[3]==-1 else holemin):continue
        p=gsmooth(resample(c[:,0,:].astype(float)/UP,0.5),PRE)
        cv=fit_closed(p,tol,CT)
        if cv:res.append((to_d(cv),p,h[3]==-1,ci,h[3],cv))
    return res
out={};olines=[];nseg=0
for part in ('main','sub'):
    im=cv2.imread(f'{S}/key5-{part}.png',cv2.IMREAD_UNCHANGED);a=im[...,3].astype(np.float32)/255
    hue=cv2.medianBlur(cv2.cvtColor(im[...,:3],cv2.COLOR_BGR2HSV)[...,0],7)
    vs=vectorize(a,25 if part=='main' else 4,6 if part=='main' else 3,TOL if part=='main' else TOL*.6);gof={};groups={}
    for d,p,isout,ci,par,cv in vs:
        nseg+=len(cv)
        if isout and part=='main':
            m=np.zeros(a.shape,np.uint8);cv2.fillPoly(m,[p.astype(np.int32)],1);hv=hue[(m>0)&(a>0.9)]
            gof[ci]='mint' if len(hv) and 40<np.median(hv)<110 else 'pink'
    for d,p,isout,ci,par,cv in vs:
        g='sub' if part=='sub' else gof.get(ci if isout else par,'pink')
        groups.setdefault(g,[]).append(d)
        if isout and part=='main':
            q=sample(cv);iL=int(np.argmin(q[:,0]));q=np.roll(q,-iL,axis=0);iR=int(np.argmax(q[:,0]))
            hd=[]
            for hf in (q[:iR+1],np.vstack([q[:1],q[iR:][::-1]])):
                hf=cv2.approxPolyDP(hf.astype(np.float32).reshape(-1,1,2),0.3,False)[:,0,:]
                if len(hf)>1:hd.append('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in hf))
            olines.append({'g':g,'h':hd,'x':float(q[:,0].min()),'x2':float(q[:,0].max())})
    out[part]={g:''.join(x) for g,x in groups.items()}
print('bezier segments',nseg,{p:{g:len(v) for g,v in out[p].items()} for p in out})
C['vec']=out;C['vecOuter']=olines;json.dump(C,open(S+'/clean.json','w'),separators=(',',':'))
