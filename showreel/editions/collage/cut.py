import cv2,numpy as np,math,json,re,sys,os
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
W,H,FPS=1920,1080,60; T=60/104; T0=.165; N=int(20.6*FPS)
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; RT=os.path.abspath(HERE+'../../..')+'/'; SRC=RT+'showreel/assets/source/'; PH=SRC+'collage/'; A=RT+'src/assets/'; REEL=RT+'showreel/output/igor-szuniewicz-showreel-2026-paper.mp4'
hx=lambda h:np.array([int(h[i:i+2],16) for i in(5,3,1)],np.float32)
C={k:hx(v) for k,v in dict(ink='#161113',paper='#f8f6f0',red='#e5412b',blue='#2a57d6',yellow='#f6b91c',pink='#f39ab9',green='#1c7a52').items()}
beat=lambda b:T0+b*T
# ---------- film
class Clip:
    """a stretch of film, read once; get(t) in seconds from its start"""
    def __init__(s,*a,**k): s.args=(a,k); s.fr=None
    def load(s,f,t,d,speed=1,gamma=.8,crop=None):
        c=cv2.VideoCapture(f); fps=c.get(5); c.set(0,t*1000); s.fr=[]; s.fps=fps*speed
        for _ in range(max(1,int(d*fps*speed)+2)):
            ok,m=c.read()
            if not ok: break
            h,w=m.shape[:2]
            if crop: cx,cy,cw=crop; hh=cw*w*9/16; x=int(np.clip(cx*w-cw*w/2,0,w-cw*w)); y=int(np.clip(cy*h-hh/2,0,max(0,h-hh))); m=m[y:int(y+hh),x:int(x+cw*w)]
            else:
                if w/h>16/9+.01: q=int(h*16/9); m=m[:,(w-q)//2:(w-q)//2+q]
            s.fr.append(m)
        s.lut=(255*(np.arange(256)/255)**gamma).astype(np.uint8)
    def get(s,t,w=W,h=H):
        if s.fr is None: s.load(*s.args[0],**s.args[1])
        m=s.fr[min(len(s.fr)-1,max(0,int(t*s.fps)))]; return cv2.LUT(cv2.resize(m,(w,h),interpolation=cv2.INTER_CUBIC if w>m.shape[1] else cv2.INTER_AREA),s.lut)
def levels(g,lo=3,hi=98):
    a,b=np.percentile(g,(lo,hi)); return np.clip((g.astype(np.float32)-a)/max(1,b-a),0,1)
def screen(h,w,cell):
    y,x=np.mgrid[0:h,0:w].astype(np.float32); u=(x+y)*.7071*2*math.pi/cell; v=(x-y)*.7071*2*math.pi/cell; return (2+np.cos(u)+np.cos(v))/4
SC={}
def dots(m,cell=9,dark='ink',light='paper',gam=.8):
    """the newspaper print of the site"""
    g=levels(cv2.cvtColor(m,cv2.COLOR_BGR2GRAY))**gam; k=(g.shape,cell)
    if k not in SC: SC[k]=screen(*g.shape,cell)
    a=np.clip((g*1.16-.08-(1-SC[k])*.999)*3.2+.5,0,1)[...,None]; return C[dark]*(1-a)+C[light]*a
# ---------- paper
def mask(pts,ss=2):
    p=np.array(pts,np.float32)*ss*16; M=np.zeros((H*ss,W*ss),np.uint8); cv2.fillPoly(M,[p.round().astype(np.int32)],255,cv2.LINE_AA,4); return cv2.resize(M,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def mix(cv,src,M): M=M[...,None]; cv*=1-M; cv+=(src*M)
def move(M,dx,dy): return cv2.warpAffine(M,np.float32([[1,0,dx],[0,1,dy]]),(W,H))
def grow(M,r): return cv2.dilate(M,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)))
def paste(cv,src,M,edge=9,drop=(9,13),dark=.42):
    """a cut-out with its pale scissor edge and hard shadow"""
    E=grow(M,edge) if edge else M
    mix(cv,C['ink'],move(E,*drop)*dark)
    if edge: mix(cv,C['paper'],E)
    mix(cv,src,M)
def spline(p,n=30):
    o=[]
    for i in range(1,len(p)-2):
        for k in range(n):
            t=k/n; o.append(tuple(.5*((2*p[i][j])+(-p[i-1][j]+p[i+1][j])*t+(2*p[i-1][j]-5*p[i][j]+4*p[i+1][j]-p[i+2][j])*t*t+(-p[i-1][j]+3*p[i][j]-3*p[i+1][j]+p[i+2][j])*t**3) for j in(0,1)))
    return o
class Tape:
    """the uneven scissor-cut tape of the portrait; part 0..1 of it is out"""
    def __init__(s,p,w=30):
        q=spline(p); c=q[::5]+[q[-1]]; s.A=[];s.B=[]
        for i,(x,y) in enumerate(c):
            a=c[max(0,i-1)];b=c[min(len(c)-1,i+1)]; t=math.atan2(b[1]-a[1],b[0]-a[0]); ww=w*(.55+.45*abs(math.sin(i*.16+.6))); s.A.append((x-math.sin(t)*ww/2,y+math.cos(t)*ww/2)); s.B.append((x+math.sin(t)*ww/2,y-math.cos(t)*ww/2))
    def draw(s,cv,part,dark=.35):
        n=int((len(s.A)-1)*min(1,part))
        if n<1: return
        ss=2; L=np.zeros((H*ss,W*ss),np.uint8); E=np.zeros_like(L); f=lambda p:(int(p[0]*ss*16),int(p[1]*ss*16)); lag=4
        for i in range(n+lag):
            if i<n:
                q=np.array([f(s.A[i]),f(s.A[i+1]),f(s.B[i+1]),f(s.B[i])]); 
                for a,b in((s.A[i],s.A[i+1]),(s.B[i],s.B[i+1])):
                    g=lambda p:(int(p[0]*ss),int(p[1]*ss)); cv2.line(E,g(a),g(b),255,13*ss,cv2.LINE_AA); cv2.line(L,g(a),g(b),0,13*ss,cv2.LINE_AA)
            j=i-lag
            if j>=0: cv2.fillPoly(L,[np.array([f(s.A[j]),f(s.A[j+1]),f(s.B[j+1]),f(s.B[j])])],255,cv2.LINE_AA,4)
        d=lambda M:cv2.resize(M,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255; E,L=d(np.maximum(E,L)),d(L)
        mix(cv,C['ink'],move(E,8,11)*dark); mix(cv,C['paper'],E); mix(cv,C['ink'],L)
LT=json.load(open(RT+'src/data/letters.json'))
def word(t,x,y,s):
    """mask of a scissor-cut word; y = baseline"""
    d=LT['words'][t]; polys=[np.array([[x+(float(a)-d['x'])*s,y+float(b)*s] for a,b in re.findall(r'(-?[\d.]+) (-?[\d.]+)',p)]) for p in d['d'].split('Z') if p.strip()]
    M=np.zeros((H*2,W*2),np.uint8); cv2.fillPoly(M,[(p*32).round().astype(np.int32) for p in polys],255,cv2.LINE_AA,4); return cv2.resize(M,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
# ---------- portrait
import c as col
def portrait():
    P=col.P.copy(); M=col.mask([(80,0),(95,2060),(210,2500),(1350,2500),(1440,2120),(1450,0)]); return col.clip(P,M)
LL=[(300,1168),(480,1158),(606,1178),(664,1240),(657,1330),(587,1440),(470,1454),(370,1442),(302,1388),(282,1240)]
RL=[(870,1182),(1010,1163),(1162,1170),(1214,1213),(1203,1330),(1148,1434),(1030,1454),(910,1446),(854,1372),(833,1262)]
def reel_disc(R,rot,wound,size):
    from PIL import ImageDraw
    k=3; L=Image.new('RGB',(size*k,size*k),col.C['yellow']); d=ImageDraw.Draw(L); x=y=size*k/2; R*=k; wound*=k
    e=lambda r,**a:d.ellipse((x-r,y-r,x+r,y+r),**a)
    e(wound,fill=col.C['ink']); 
    for r in range(int(R*1.13),int(wound),int(R*.115)): e(r,outline='#3a3234',width=max(2,int(R*.025)))
    e(R,fill=col.C['paper']); e(R*.56,fill=col.C['ink'])
    for q in range(6):
        t=math.radians(rot+60*q); u=(math.cos(t),math.sin(t)); v=(-u[1],u[0]); d.polygon([(x+u[0]*r*R+v[0]*w*R,y+u[1]*r*R+v[1]*w*R) for r,w in((.62,-.115),(.3,-.09),(.3,.09),(.62,.115))],fill=col.C['paper'])
    return L.resize((size,size),Image.LANCZOS)
FACE=None; faces={}
def face(step,scale,ox,oy,fill=0):
    """Igor with the reels at a turn of `step`; (ox,oy) = where the photo's corner lies"""
    global FACE
    if FACE is None: FACE=portrait()
    key=(step%6,scale,ox,oy,round(fill,2))
    if key in faces: return faces[key]
    F=FACE.copy()
    for px,x,y,w,s in((LL,472,1305,170-50*fill,1),(RL,1026,1308,112+50*fill,1)):
        D=Image.new('RGBA',F.size); D.paste(reel_disc(78,10+10*(step%6)*s,w,420),(x-210,y+col.DY-210)); F.alpha_composite(col.clip(D,col.mask([(a,b+col.DY) for a,b in px])))
    F=F.crop((0,col.DY,col.W,col.Hh)).resize((round(col.W*scale),round(2000*scale)),Image.LANCZOS)
    L=Image.new('RGBA',(W,H)); L.paste(F,(ox,oy)); a=np.array(L).astype(np.float32); M=a[...,3]/255
    faces[key]=(a[...,2::-1].copy(),M); return faces[key]
