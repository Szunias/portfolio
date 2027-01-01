from cut import *
import time
K=lambda f,*a,**k:Clip(f,*a,**k)
full=lambda c:np.ones((H,W,3),np.float32)*C[c]
step=lambda t:int(t*12)/12   # paper moves twelve times a second
STRIPRAY=None
def drop(t,frm=700): # falls in three hard poses
    i=int(t*18); return [frm,frm*.32,-26][i] if 0<=i<3 else 0
class Still:
    """a lossless frame of the film, sharper than any copy of the film itself"""
    def __init__(s,f,gamma=1,crop=None,pal=None):
        m=cv2.imread(RT+'old/public/assets/images/projects-ray/'+f); m=cv2.LUT(m,(255*(np.arange(256)/255)**gamma).astype(np.uint8))
        if crop: cx,cy,cw=crop; w,h=int(cw*1920),int(cw*1080); x=int(np.clip(cx*1920-w/2,0,1920-w)); y=int(np.clip(cy*1080-h/2,0,1080-h)); m=m[y:y+h,x:x+w]
        s.m=cv2.resize(m,(W,H),interpolation=cv2.INTER_LANCZOS4); s.pal=pal
        if pal: s.m=np.clip(dots(s.m,10,*pal),0,255).astype(np.uint8)
    def get(s,t,w=W,h=H): return s.m if (w,h)==(W,H) else cv2.resize(s.m,(w,h),interpolation=cv2.INTER_AREA)
print('reading film')
wm=RT+'showreel/assets/source/tailwater-walk.mp4'; fk=A+'frankenstahl/preview.mp4'; fkf=A+'frankenstahl/frankenstahl.mp4'
strips=[(K(SRC+'omw-breaker.mp4',2.9,3,gamma=.72,crop=(.5,.4,.72)),0),(K(fk,4.3,1.7,speed=.6),4),(K(A+'nottoday/nottoday-loop-shelves.mp4',3.6,4),0),(STRIPRAY,0)]
rounds=[None,(K(A+'one-means-wait/door-loop.mp4',.96,.3,speed=.25),.715,.82,190),'dial',(K(fk,.1,.35),.47,.5,68),
 (K(REEL,89.9,.3,speed=.12),.39,.68,150),(K(REEL,126,.35),.456,.5,92),(K(REEL,118.5,.35),.677,.54,136),(K(REEL,140.45,.35),.588,.29,165)]
words=[('Sound','yellow',K(SRC+'omw-pipe.mp4',5.2,.8,gamma=.62,crop=(.56,.47,.8))),('Music','pink',K(A+'ray/ray-loop-dance.mp4',.2,.8,gamma=.45)),('Games','paper',K(A+'nottoday/nottoday-loop-shelves.mp4',4,.8)),('Film','blue',K(REEL,122.6,1.5,crop=(.64,.4,.72)))]
# beat, film, slow move (from, to), point it moves about
FACE_CUTS=[(16,None,(1,1.05),(.5,.5)),(17,K(fkf,21.2,.8,gamma=.72,crop=(.5,.5,.74)),(1,1.07),(.5,.5)),(18,Still('raycredits.png',.8,(.77,.25,.45),('ink','pink')),(1.03,1.0),(.05,.4)),(18.5,K(A+'wwiseprojects/optboo.mp4',67,.5,crop=(.507,.44,.25)),(1,1.08),(.5,.45)),(19,K(A+'hushabye/hushabye-hero-loop.mp4',3.4,1,speed=6,gamma=.74),(1.0,1.05),(.5,.7))]
ray=K(A+'ray/ray-loop-dance.mp4',0,3,gamma=.7)
class Pic:
    def __init__(s,f): s.m=cv2.resize(np.array(Image.open(A+f).convert('RGB'))[...,::-1],(W,H),interpolation=cv2.INTER_AREA)
    def get(s,t): return s.m
# film, centre of the figure, height of the crop, colours or None, drift
mixed=[(K(A+'wwiseprojects/optboo.mp4',67,2),(.3,.5),.62,None,1),
 (K(A+'dark-side-approaching/prologue.mp4',14.4,2,gamma=.8),(.5,.47),.62,None,-1),
 (K(REEL,124.95,1.7),(.46,.47),.9,None,1),
 (Pic('nottoday/nottoday-penny-wins-1920.webp'),(.5,.46),.72,('ink','yellow'),-1),
 (K(A+'frankenstahl/frankenstahl-picture.mp4',37.6,2,gamma=.5),(.475,.43),.84,None,1),
 (K(SRC+'omw-root.mp4',4.6,2,gamma=.75),(.47,.42),.62,None,-1)]
RY=RT+'old/public/assets/videos/ray-animation-h264.mp4'
beam=K(RY,88.9,2.1,gamma=.72); hand=K(RY,92.9,.5,gamma=.85); look=K(RY,97.7,.5,gamma=.8)
def crisp(m): m=m.astype(np.float32); return np.clip(m+.55*(m-cv2.GaussianBlur(m,(0,0),2.2)),0,255)
dialimg=Image.open(A+'cut/audioq.webp').convert('RGBA')
tIntro=Tape([(1480,700),(1592,758),(1700,790),(1815,700),(1850,480),(1810,250),(1660,90),(1470,40),(1290,70),(1130,200),(1090,360),(1190,420),(1265,300),(1170,110),(900,40),(600,60),(200,30),(-80,70),(-300,70)],26)
tWeave=Tape([(-300,290),(-60,275),(60,420),(200,700),(480,640),(700,400),(960,330),(1180,520),(1400,740),(1660,680),(1800,430),(1990,380),(2200,300)],44)
tRing=Tape([(-300,400),(-60,372),(300,160),(620,90),(960,62),(1290,200),(1438,540),(1290,880),(960,1018),(630,880),(482,540),(600,240),(900,40),(1300,60),(1620,260),(1800,640),(1990,860),(2200,880)],38)
tWord=Tape([(-300,880),(-60,860),(300,930),(700,880),(1000,960),(1250,870),(1180,760),(1080,850),(1250,980),(1600,900),(1990,940),(2200,900)],38)
tEnd=Tape([(-400,420),(-60,470),(200,560),(430,500),(510,330),(400,200),(260,270),(290,450),(500,480),(680,280),(960,60),(1280,50),(1560,150),(1660,350),(1560,500),(1410,430),(1440,250),(1600,90),(1400,20),(1120,24),(975,60),(960,130),(960,240)],30)
def name(cv,y=0):
    paste(cv,C['paper'],mask([(-30,-30+y),(985,-30+y),(905,1110+y),(-30,1110+y)]),0,(14,0))
SHEET=[(-30,-30),(985,-30),(890,1110),(-30,1110)]
import PIL.ImageFont as IF, PIL.ImageDraw as ID
def text(t,px,x,y):
    F=IF.truetype(HERE+'in/pol.ttf',px); I=Image.new('L',(W,H)); ID.Draw(I).text((x,y),t,font=F,fill=255); return np.array(I).astype(np.float32)/255
M_igor=word('Igor',66,330,3.95); M_sz=word('Szuniewicz',66,560,830/LT['words']['Szuniewicz']['w']); M_line=text('Sound design and music',62,70,640)
# the radio microphone, hanging by the tape as if it were its cable
def micro():
    m=cv2.imread(PH+'c_mic.png'); k=cv2.imread(PH+'m_mic.png',0); k=cv2.resize(k,(m.shape[1],m.shape[0]))
    P=np.zeros_like(k); cv2.fillPoly(P,[np.array([(352,0),(500,0),(520,110),(575,170),(600,230),(960,770),(900,880),(740,880),(470,330),(455,235),(395,110)])],255); k=cv2.bitwise_and(k,P)
    s=1.0; A=cv2.getRotationMatrix2D((415,20),-30.3,s); A[:,2]+=(300-415,40-20); m=cv2.warpAffine(m,A,(600,1060),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT); k=cv2.warpAffine(k,A,(600,1060))
    k=cv2.GaussianBlur(k,(0,0),4); c,_=cv2.findContours((k>127).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(c,key=cv2.contourArea); c=cv2.approxPolyDP(c,3,True); K=np.zeros_like(k); cv2.fillPoly(K,[c],255,cv2.LINE_AA)
    g=cv2.cvtColor(m,cv2.COLOR_BGR2GRAY); v=g[K>0]; a,b=np.percentile(v,(2,98)); g=np.clip((g.astype(np.float32)-a)*255/(b-a),0,255).astype(np.uint8); g=cv2.createCLAHE(2.2,(5,8)).apply(g); return g,K
MG,MK=micro(); SCR=screen(H,W,9)
def mic(cv,ax,ay,ang,s,dy=0):
    A=cv2.getRotationMatrix2D((300,40),ang,s); A[:,2]+=(ax-300,ay-40+dy); g=cv2.warpAffine(MG,A,(W,H),flags=cv2.INTER_CUBIC).astype(np.float32)/255; M=cv2.warpAffine(MK,A,(W,H)).astype(np.float32)/255
    a=np.clip(((g**.72)*1.16-.08-(1-SCR)*.999)*3.2+.5,0,1)[...,None]; paste(cv,C['ink']*(1-a)+C['paper']*a,M,9,(12,17))
# the studio arm from the same photograph, cut at its joints like a paper puppet
def parts():
    m=cv2.imread(PH+'studio.png')[430:960,520:1170]; m=cv2.resize(m,None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC); g=cv2.cvtColor(m,cv2.COLOR_BGR2GRAY).astype(np.float32); g=255*np.clip((g-14)/150,0,1)**.75
    def M(lines,discs):
        k=np.zeros(g.shape,np.uint8)
        for a,b,w in lines:
            d=np.array(b,float)-a; n=np.array([-d[1],d[0]])/np.hypot(*d)*w/2; cv2.fillPoly(k,[np.round([a+n*1.08,b+n*.95,b-n*1.05,a-n]).astype(np.int32)],255,cv2.LINE_AA)
        for (x,y),r in discs: cv2.fillPoly(k,[np.round([(x+r*(1+.03*(-1)**q)*math.cos(q*math.pi/8),y+r*(1+.03*(-1)**q)*math.sin(q*math.pi/8)) for q in range(16)]).astype(np.int32)],255,cv2.LINE_AA)
        return k
    lo=M([((200,1325),(545,735),34),((262,1335),(592,752),30)],[((195,1390),62)]); up=M([((650,658),(1400,607),34),((655,712),(1410,664),32)],[((602,684),70),((1443,632),62)])
    return g,lo,up
AG,ALO,AUP=parts()
def piece(cv,G,K,p,q,P,Q,edge=8):
    """lay a piece so that its points p, q fall on P, Q"""
    p,q,P,Q=[complex(*v) for v in(p,q,P,Q)]; z=(Q-P)/(q-p); t=P-z*p; A=np.float32([[z.real,-z.imag,t.real],[z.imag,z.real,t.imag]])
    g=cv2.warpAffine(G,A,(W,H),flags=cv2.INTER_LINEAR).astype(np.float32)/255; M=cv2.warpAffine(K,A,(W,H),flags=cv2.INTER_LINEAR).astype(np.float32)/255
    a=np.clip(((g**.72)*1.16-.08-(1-SCR)*.999)*3.2+.5,0,1)[...,None]; paste(cv,C['ink']*(1-a)+C['paper']*a,M,edge,(10,14))
def me():
    m=cv2.imread(PH+'c_me.png'); k=cv2.imread(PH+'m_me_inst1.png',0); g=cv2.cvtColor(m,cv2.COLOR_BGR2GRAY); g=cv2.GaussianBlur(g,(0,0),1.5)
    b=cv2.GaussianBlur(k,(0,0),3); c,_=cv2.findContours((b>140).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); K=np.zeros_like(k); cv2.fillPoly(K,[cv2.approxPolyDP(max(c,key=cv2.contourArea),3.5,True)],255,cv2.LINE_AA)
    v=g[K>0]; a,z=np.percentile(v,(1,99)); f=np.clip((g.astype(np.float32)-a)/(z-a),0,1)**.62; g0=g; g=cv2.createCLAHE(1.8,(8,5)).apply((f*255).astype(np.uint8)).astype(np.float32)
    # the head has its own exposure, or the lamp above it eats the face and the glasses
    H_=np.zeros_like(k); cv2.fillPoly(H_,[np.array([(290,40),(490,40),(490,230),(465,300),(420,345),(360,345),(310,290),(290,210)])],255); v=g0[(H_>0)&(K>0)]; a,z=np.percentile(v,(2,97)); h=np.clip((g0.astype(np.float32)-a)/(z-a),0,1); d=h-cv2.GaussianBlur(h,(0,0),14); h=np.clip(h**.62*.95+d*1.0,0,1)*255
    w=(cv2.GaussianBlur(H_,(0,0),5)/255.)[...]; g=(g*(1-w)+h*w).astype(np.uint8); return g,K
GG,GK=me(); SC7=screen(H,W,5)
def person(cv,x,y,s,ang=0):
    """x, y: where the top of the head lies"""
    A=cv2.getRotationMatrix2D((390,1100),ang,s); q=A@np.array([390,70,1.]); q0=cv2.getRotationMatrix2D((390,1100),0,s)@np.array([390,70,1.]); A[:,2]+=(x-q0[0],y-q0[1])
    g=cv2.warpAffine(GG,A,(W,H),flags=cv2.INTER_AREA).astype(np.float32)/255; M=cv2.warpAffine(GK,A,(W,H),flags=cv2.INTER_LINEAR).astype(np.float32)/255
    a=np.clip(((g**.8)*1.16-.08-(1-SC7)*.999)*2.6+.5,0,1)[...,None]; paste(cv,C['ink']*(1-a)+C['paper']*a,M,8,(12,15))
def polar(P,a,r): a=math.radians(a); return(P[0]+r*math.cos(a),P[1]-r*math.sin(a))
def studio(cv,base,a1,a2,a3,s,cable,who=None):
    """a1, a2, a3: directions of the lower arm, the upper arm and the microphone, in degrees"""
    E=polar(base,a1,813*s); J=polar(E,a2,847*s); m=s*.92
    pl=polar(J,a3+180,250*m); cable(cv,pl,a3)
    if who: person(cv,*who)
    piece(cv,MG,MK,(300,290),(300,890),J,polar(J,a3,600*m)); piece(cv,AG,ALO,(195,1390),(602,684),base,E); piece(cv,AG,AUP,(602,684),(1443,632),E,J)
def sway(b,a): # one way per beat, in hard steps
    return a*math.cos(math.pi*int(b*6+1e-3)/6)
def cab1(cv,p,a):
    u=polar(p,a+180,60); Tape([polar(p,a,120),polar(p,a,25),u,(u[0]+70,20),(1560,70),(1700,210),(1810,300),(1880,200),(1800,80),(1680,120),(1740,270),(1880,330),(1990,300),(2200,260)],28).draw(cv,1)
def settle(b): # the arm swings in and comes to rest in hard steps
    k=int(max(0,b)*6+1e-3)/6; return math.exp(-2.1*k)*math.cos(math.pi*k*1.5) if k<2.5 else 0
def intro(b,t):
    q=settle(b); u=max(0,t)/beat(4); cv=full('red'); studio(cv,(1790,1130),82+2*q,151+6*q,258+20*q,.74,cab1,(1535,548,.86,0)); cv=zoom(cv,1+.06*u,(.8,.62))
    paste(cv,C['paper'],mask(SHEET),0,(14,4)); mix(cv,C['ink'],M_igor); mix(cv,C['ink'],M_sz); mix(cv,C['ink'],M_line); return zoom(cv,1+.012*u,(0,.4))
SX=[(70,470),(520,905),(960,1410),(1455,1850)]
strips[3]=(Still('rayinlight.png',.7),0)
def weave(b,t):
    cv=full('yellow'); part=(step(t)-beat(4))/(3.2*T)
    order=[0,2,1,3]
    def one(i):
        k=order.index(i); dt=t-beat(4+k)
        if dt<0: return
        dy=drop(dt,-900 if i%2 else 900); x0,x1=SX[i]; s=[16,-20,12,-14][i]; top=[60,120,40,110][i]; bot=[960,1030,1000,1040][i]
        M=mask([(x0+s,top+dy),(x1+s*.3,top-12+dy),(x1-s,bot+dy),(x0-s*.4,bot+14+dy)])
        clip,_=strips[i]; cx=[.5,.5,.52,.5][i]; im=clip.get(t-beat(4),W,H).astype(np.float32); sh=int((x0+x1)/2-cx*W); im=cv2.warpAffine(im,np.float32([[1,0,sh],[0,1,dy]]),(W,H),borderMode=cv2.BORDER_REPLICATE); paste(cv,im,M,10)
    for i in(0,2): one(i)
    tWeave.draw(cv,part)
    for i in(1,3): one(i)
    return cv
RF=['red','pink','green','yellow','blue','pink','green','red']
hole=np.zeros((H,W),np.float32); th=[2*math.pi*i/26 for i in range(26)]; hole=mask([(960+(392+(7 if i%2 else -6))*math.cos(a),540+(392+(7 if i%2 else -6))*math.sin(a)) for i,a in enumerate(th)])
def round_(b,t):
    k=min(7,int((b-8)*2)); dt=t-beat(8+k/2); cv=full(RF[k]); r=rounds[k]
    if r is None:
        d=np.array(reel_disc(190,int(t*12)*10,384,900))[...,::-1].astype(np.float32); im=full('ink'); im[90:990,510:1410]=d
    elif r=='dial':
        d=dialimg.resize((800,round(800*dialimg.height/dialimg.width)),Image.LANCZOS).rotate([40,12,-20,-32][min(3,int(dt*12))],Image.BICUBIC); I=Image.new('RGBA',(W,H),(22,17,19,255)); I.alpha_composite(d,(560,540-d.height//2)); im=np.array(I)[...,2::-1].astype(np.float32)
    else:
        clip,cx,cy,rr=r; m=clip.get(dt); z=300/rr; im=cv2.warpAffine(m,np.float32([[z,0,960-cx*W*z],[0,z,540-cy*H*z]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
        g=im[150:930,570:1350]; a=np.percentile(g,(3,97)); im=dots(np.clip((im.astype(np.float32)-a[0])*255/max(1,a[1]-a[0]),0,255).astype(np.uint8),10)
    paste(cv,im,hole,12,(12,17)); tRing.draw(cv,(step(t)-beat(8)+.1)/(2.6*T)); return cv
def words_(b,t):
    k=min(3,int(b-12)); w,f,clip=words[k]; dt=t-beat(12+k); cv=full(f); d=LT['words'][w]; s=1740/d['w']; s=min(s,8.4); x=(W-d['w']*s)/2
    tWord.draw(cv,(step(t)-beat(12)+.15)/(3*T)); i=int(dt*18); dy=[46,-14,0][min(2,i)]
    left=beat(16)-t
    if k<3 or left>.2: M=word(w,x,540+32*s+dy-20,s)
    else: # the letters open until the cat fills the picture
        z=1+22*((.2-left)/.2)**2.6; px,py=x+13*s,540+32*s-20-45*s; M=word(w,px-(px-x)*z,py+(540+32*s-20-py)*z,s*z)
    im=clip.get(dt); im=dots(im,11,'ink','yellow') if w=='Music' else im.astype(np.float32); paste(cv,im,M,8,(12,17),.5); return cv
def zoom(im,z,c=(.5,.5)): return cv2.warpAffine(im,np.float32([[z,0,c[0]*W*(1-z)],[0,z,c[1]*H*(1-z)]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
def faces_(b,t):
    k=[i for i,f in enumerate(FACE_CUTS) if b>=f[0]][-1]; b0,clip,(z0,z1),c=FACE_CUTS[k]; b1=FACE_CUTS[k+1][0] if k<4 else 20; u=(b-b0)/(b1-b0)
    im=words[3][2].get(t-beat(15)) if clip is None else clip.get(t-beat(b0)); im=np.clip(dots(im,10,'ink','yellow'),0,255).astype(np.uint8) if k==3 else im; punch=.10*max(0,1-(t-beat(b0))/.14)**2 if k in(1,2) else 0
    return zoom(im,z0+(z1-z0)*u+punch,c).astype(np.float32)
PAL=[('ink','paper'),('ink','pink'),('blue','yellow'),('red','paper'),('ink','yellow'),('green','pink'),('ink','red'),('blue','pink')]
def grid(b,t):
    n=min(3,int(b-20))+1; cv=full('paper'); g=14 if n>1 else 0; w=(W-g*(n+1))//n if n>1 else W; h=(H-g*(n+1))//n if n>1 else H; half=int(b-20); cache={}
    for r in range(n):
        for c in range(n):
            dl=(r+c)*.1; key=round(dl,2); pal=PAL[(r*3+c*2+half)%8] if n>1 else PAL[1]
            if key not in cache: cache[key]=ray.get(t-beat(20)+dl,w,h)
            m=cache[key]; m=m[:,::-1].copy() if (r+c)%2 else m
            x=g+c*(w+g) if n>1 else 0; y=g+r*(h+g) if n>1 else 0; cv[y:y+h,x:x+w]=dots(m,[13,10,9,8][n-1],*pal)
    return cv
FALL=[.75,1.25,1.5,1.75,2,2.17,2.33]
X=[0,330,640,965,1290,1600,1920]; ORD=[0,5,1,4,2,3]   # from the edges in, the light comes last
def strip(k,t,a,z):
    clip,(cx,cy),h,pal,way=mixed[k]; m=clip.get(t); q=H/(h*H)*(1+.05*t); cy+=way*.03*(t-.6)
    lo=h/2/(1+.05*t); cy=min(1-lo,max(lo,cy)); im=cv2.warpAffine(m,np.float32([[q,0,(a+z)/2-cx*W*q],[0,q,540-cy*H*q]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    return dots(im,9,*pal) if pal else im.astype(np.float32)
def splice(b,t):
    n=6; e=sum(b-24>=q-1e-6 for q in FALL)-1; 
    if b>=27: # two quick cuts out of the light
        k=b>=27.5; return crisp(zoom((look if k else hand).get(t-beat(27.5 if k else 27)),1.03+.08*max(0,1-(t-beat(27.5 if k else 27))/.16)**2,(.55,.5)))
    final=crisp(zoom(beam.get(t-beat(24)),1+.03*(b-24),(.5,.45)))
    if e>=n: return final
    cv=full('paper')
    for i in range(n):
        o=ORD.index(i); done=e>=o; dt=t-beat(24+FALL[o]); s=(12 if i%2 else -12); a,z=X[i],X[i+1]; dy=drop(dt,(-1 if i%2 else 1)*500) if done else 0
        P=[(a+(s if i else -20)+5,-20),(z+((-s) if i<n-1 else 20)-5,-20),(z+(s if i<n-1 else 20)-5,1100),(a-(s if i else 20)+5,1100)]; M=mask(P)
        if not done or dy: mix(cv,strip(i,t-beat(24),a,z),M)
        if done: mix(cv,move3(final,dy),M*mask([(x,y+dy) for x,y in P]) if dy else M)   # the new piece slides over the old one
    return cv
move3=lambda m,dy:cv2.warpAffine(m,np.float32([[1,0,0],[0,1,dy]]),(W,H),borderMode=cv2.BORDER_REFLECT)
E_i=word('Igor',0,0,1)
def end(b,t):
    dt=t-beat(28); cv=full('red'); k=max(0,b-29); f=max(.3,1-k/8); dy=drop(dt-T,900) if dt>=T else 2000
    def cab(cv,p,a):
        p=(p[0],p[1]-dy); u=polar(p,a+180,50); Tape([(-400,420),(-60,470),(200,560),(430,500),(510,330),(400,200),(260,270),(290,450),(480,480),(640,330),(720,120),(u[0]-60,30),u,polar(p,a,25),polar(p,a,120)][:],28).draw(cv,(step(dt)+.12)/T)
    q=settle(k); studio(cv,(1610,900+dy),70+2*q,156+5*q,232+16*q,.62,cab,(745,305+dy,.84,0))
    y=drop(dt-T,420) if dt>=T else 900
    if y<800:
        paste(cv,C['paper'],mask([(-30,812+y),(1950,776+y),(1950,1110+y),(-30,1110+y)]),0,(0,-12),.3)
        for w,x in(('Igor',0),('Szuniewicz',1)): mix(cv,C['ink'],move(EM[x],0,y))
        mix(cv,C['ink'],move(EL,0,y))
    return cv
s=2.35; wi=LT['words']['Igor']['w']*s; ws=LT['words']['Szuniewicz']['w']*s; x0=(W-wi-ws-40)/2; EM=[word('Igor',x0,962,s),word('Szuniewicz',x0+wi+40,962,s)]; EL=text('igorszuniewicz.com',50,0,0); ww=np.where(EL.max(0)>0)[0].max(); EL=text('igorszuniewicz.com',50,(W-ww)//2,985)
SCN=((4,intro),(8,weave),(12,round_),(16,words_),(20,faces_),(24,grid),(28,splice),(99,end))
def raw(b,t): return [f for lim,f in SCN if b<lim][0](b,t)
PAN=.15
def frame(t):
    b=(t-T0)/T+1e-4
    for edge in(4,8,12):   # the camera runs after the tape into the next picture and lands on the beat
        d=beat(edge)-t
        if 1e-4<d<=PAN:
            u=1-d/PAN; p=u*u*(3-2*u); n=int(6*u*(1-u)/PAN/FPS*W*.55); a=raw(b,t); z=raw(edge+2e-4,beat(edge)); off=int(round(p*W))
            out=np.concatenate([a[:,off:],z[:,:off]],1); out=cv2.blur(out.astype(np.float32),(n,1)) if n>2 else out
            return np.clip(out,0,255).astype(np.uint8)
    return np.clip(raw(b,t),0,255).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='sheet':
        o=[]
        for b in [0,2,3.9,4.5,6.5,7.9]+[8.2+i/2 for i in range(8)]+[12.5,13.5,14.5,15.5,16.5,17.5,18.5,19.5,20.5,21.5,22.5,23.5,24.3,25.8,27.2,28.5,29.5,33]: o.append(cv2.resize(frame(beat(b)),(480,270),interpolation=cv2.INTER_AREA))
        while len(o)%4:o.append(o[0]*0)
        cv2.imwrite('st.jpg',np.vstack([np.hstack(o[i:i+4]) for i in range(0,len(o),4)]))
    else:
        v=cv2.VideoWriter('pic.mp4',cv2.VideoWriter_fourcc(*'avc1'),FPS,(W,H)); print('opened',v.isOpened()); t0=time.time()
        for i in range(N): v.write(frame(i/FPS))
        v.release(); print(N,time.time()-t0)
