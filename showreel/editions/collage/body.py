from film import *
import film
REELS=RT+'showreel/output/igor-szuniewicz-showreel-2026-'; V3=REELS+'editorial-v3.mp4'; PF=REELS+'paper.mp4'
OPEN=round(beat(28)*60)/60
class Src:
    """reads forward, one frame at a time"""
    def __init__(s,f): s.c=cv2.VideoCapture(f); s.fps=s.c.get(5); s.i=-1; s.m=None
    def at(s,t):
        k=int(t*s.fps+.01)
        if k<s.i or k>s.i+90: s.c.set(1,k); s.i=k-1
        while s.i<k:
            ok,m=s.c.read(); s.i+=1
            if ok: s.m=m
            else: break
        m=s.m; return m if m.shape[:2]==(H,W) else cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA if m.shape[1]>W else cv2.INTER_LANCZOS4)
_S={}
def src(f,t):
    if f not in _S: _S[f]=Src(f)
    return _S[f].at(t)
FK=A+'frankenstahl/frankenstahl.mp4'; RY=RT+'old/public/assets/videos/ray-animation-h264.mp4'
def lut(m,g): return cv2.LUT(m,(255*(np.arange(256)/255)**g).astype(np.uint8))
def omw(t,full): return lut(src(SRC+'omw-wheel.mp4',t),.72)
def fra(t,full): return lut(src(FK,13.5+t-16),.8)
def wipe(m): # the previous edition's small captions, hidden for the few frames in which the window opens
    m=m.copy()
    for x0,x1,y0,y1 in((1590,1850,862,912),(90,880,842,1060)):
        a=m[y0-6:y0].mean(0)[x0:x1]; b=m[y1:y1+6].mean(0)[x0:x1]; k=np.linspace(0,1,y1-y0)[:,None,None]; m[y0:y1,x0:x1]=cv2.GaussianBlur((a[None]*(1-k)+b[None]*k).astype(np.float32),(0,0),6)
    return m
def old(g,w=True): return lambda t,full: lut(src(PF,t) if full else wipe(src(V3,t)) if w else src(V3,t),g)
RAYCUT=[('ink','pink'),('ink','yellow'),('blue','pink'),('ink','red'),('green','paper')]
def rayp(t,full):
    m=src(RY,74+t-131.25)
    if full and t>=142.4: return film.crisp(lut(m,.75)).astype(np.uint8)
    k=0 if t<136.35 else 1 if t<138 else 2 if t<139.7 else 3 if t<141.1 else 4
    return np.clip(dots(m,10 if full else 9,*RAYCUT[k]),0,255).astype(np.uint8)
def sheet_(x0,y0,x1,y1,k=0): s=[9,-12,8,-10][k%4]; return [(x0+s,y0+6),(x1-s*.5,y0-7),(x1+s,y1+5),(x0-s,y1-6)]
def scale(P,z,c): return [(c[0]+(x-c[0])*z,c[1]+(y-c[1])*z) for x,y in P]
def ring(cx,cy,rx,ry,n,rot=0,j=.018):
    o=[]
    for i in range(n):
        a=2*math.pi*i/n; r=1+j*(-1)**i; x,y=rx*r*math.cos(a),ry*r*math.sin(a); o.append((cx+x*math.cos(rot)-y*math.sin(rot),cy+x*math.sin(rot)+y*math.cos(rot)))
    return o
hs=lambda u,f=12:int(u*f+1e-4)/f
# windows: u = seconds since the page landed
def w_hatch(u): return [(ring(1385,540,478,478,22,hs(u,2)*.06),0,0)]
def w_slabs(u): # three pieces of the robot, pulled together by the stitches
    k=max(0,1-hs(u,8)/1.6); return [(sheet_(892,70,1206,990,0),0,int(-70*k)),(sheet_(1226,95,1546,1015,1),0,int(85*k)),(sheet_(1566,62,1876,985,2),0,int(-95*k))]
def w_photo(u): return [([(938,112),(1812,104),(1822,848),(930,856)],0,0)]
def w_race(u): # slats that race past each other
    o=[]
    for i in range(4):
        q=int(u*2)+i; d=[34,-26,12,-40][q%4]; o.append((sheet_(900+d,64+i*242,1850+d,64+i*242+220,i),0,0))
    return o
def w_pause(u): d=14 if int(u*2)%2 else 0; return [(sheet_(925,70-d,1335,1000-d,0),0,0),(sheet_(1450,70+d,1860,1000+d,1),0,0)]
def w_lane(u): # on every beat of the song
    q=(u+85.8-86.9)%.4688; z=1+.035*max(0,1-q/.16); return [(scale([(1150,70),(1620,62),(1800,1000),(985,1010)],z,(1385,540)),0,0)]
TURN=[97.8,99.6,101.4,102.9,104.4,106.15]; OFF=[[0]*8,[40,-30,60,-50,20,-60,45,-25],[-50,35,-20,55,-45,30,-60,40],[0]*8,[60,0,-60,0,60,0,-60,0],[-30,50,-45,25,-55,60,-20,35]]
def w_chop(u):
    t=97.8+u; k=max(i for i,x in enumerate(TURN) if t>=x-1e-3); q=min(1,(hs(t-TURN[k],18)+.06)/.17); o=[]
    for i in range(8):
        a=OFF[k-1][i] if k else 0; d=a+(OFF[k][i]-a)*q; x=742+i*145; o.append((sheet_(x+3,150+d,x+139,918+d,i),0,int(d)))
    return o
def w_eye(u): return [(ring(1385,540,505,415,20,-.2+.02*(int(u*2)%2)),0,0)]
def w_beams(u): k=max(0,1-hs(u,10)/.9); return [([(x+190,-30),(x+190+w,-30),(x+w-60,1110),(x-60,1110)],0,int(s*300*k)) for x,w,s in((880,255,1),(1180,300,-1),(1530,300,1))]
S=dict
PAGES=[
 S(n='one-means-wait',a=1.35,b=13.35,p=5.2,c='yellow',title=[['One','Means'],['Wait']],line=['I’m making this game','and its sound on my own.'],credit=[],fig='one-means-wait-2',pic=omw,win=w_hatch,f=(.5,.5),z=1.02,ink='ink',cov=(0,0)),
 S(n='frankenstahl',a=16.0,b=26.95,p=5.0,c='red',title=[['Frankenstahl']],line=['I made the music and','the sound for this film.'],credit=[],fig='frankenstahl',pic=fra,win=w_slabs,f=(.47,.5),z=1.1,ink='ink',cov=(0,0)),
 S(n='shadowframes',a=30.05,b=42.0,p=5.3,c='ink',title=[['Shadow'],['Frames']],line=['I was the only sound','designer on this game.'],credit=['The game’s music is by a student of','the Royal Conservatory of Ghent.'],fig='shadowframes-2',pic=old(.66),win=w_photo,f=(.5,.38),z=1.15,ink='paper',tc='yellow',cov=(850,330)),
 S(n='nottoday',a=46.0,b=59.45,p=6.0,c='pink',title=[['Not','Today,'],['Darling!']],line=['I did the sound design','and recorded the grannies.'],credit=['The team did the voices.','The music isn’t mine.'],fig='nottoday',pic=old(.9),win=w_race,f=(.5,.38),z=1.28,ink='ink',cov=(820,190)),
 S(n='pausedeserve',a=73.7,b=85.6,p=5.0,c='red',title=[['Pause','&'],['Deserve']],line=['I made this horror game','and its sound effects.'],credit=['The music is from a library.'],fig='pausedeserve',pic=old(.62),win=w_pause,f=(.5,.43),z=1.22,ink='ink',cov=(740,240)),
 S(n='transientica',a=85.8,b=95.8,p=99,c='pink',title=[['Transientica']],line=['I made this game.','You play it by beatboxing.'],credit=['The song, “The Hand That','Feeds”, isn’t mine.'],fig='transientica',pic=old(.85,False),win=w_lane,f=(.505,.5),z=.95,ink='ink',cov=(0,0)),
 S(n='audioq',a=97.8,b=107.45,p=99,c='yellow',title=[['AudioQ']],line=['My plug-in that','chops up sound.','I designed and','programmed it.'],credit=[],fig='audioq',pic=old(.72,False),win=w_chop,f=(.5,.3875),z=.975,ink='ink',cov=(0,0),at=(1322,534),colw=620),
 S(n='akantilado',a=111.8,b=126.75,p=5.3,c='green',title=[['Akantilado']],line=['I did the sound design','and the mix for this film.'],credit=['Music by Noah Bots.'],fig='akantilado-2',pic=old(.85),win=w_eye,f=(.68,.42),z=1.3,ink='paper',cov=(600,260)),
 S(n='ray',a=131.3,b=145.05,p=5.05,c='pink',title=[['Ray']],line=['I wrote the disco-funk','music for this film.'],credit=['Sound design by Tijn Valcke','and Charlie Vervaecke.'],fig='ray-3',pic=rayp,win=w_beams,f=(.5,.5),z=1.0,ink='ink',cov=(0,0)),
]
t_=OPEN
for s_ in PAGES: s_['d']=round((s_['b']-s_['a'])*60)/60; s_['t']=t_; t_+=s_['d']
CLOSE=t_; END=CLOSE+round((21.2-OPEN)*60)/60; NF=round(END*60)
def title(cv,lines,x,y,wmax,smax,col):
    """top edge y; returns the lower edge"""
    gap=20; w=max(sum(LT['words'][q]['w'] for q in l)+gap*(len(l)-1) for l in lines); s=min(wmax/w,smax)
    for l in lines:
        xx=x
        for q in l: mix(cv,C[col],word(q,xx,y+66*s,s)); xx+=(LT['words'][q]['w']+gap)*s
        y+=82*s
    return y
FIG={}
def fig(name,w,h):
    k=(name,w,h)
    if k not in FIG:
        m=Image.open(A+f'cut/{name}.webp').convert('RGBA'); q=min(w/m.width,h/m.height); m=m.resize((round(m.width*q),round(m.height*q)),Image.LANCZOS); FIG[k]=np.array(m).astype(np.float32)
    return FIG[k]
def stamp(cv,a,x,y):
    h,w=a.shape[:2]; M=np.zeros((H,W),np.float32); I=np.zeros((H,W,3),np.float32); x,y=int(x),int(y); x0,y0,x1,y1=max(0,x),max(0,y),min(W,x+w),min(H,y+h)
    if x1<=x0 or y1<=y0: return
    M[y0:y1,x0:x1]=a[y0-y:y1-y,x0-x:x1-x,3]/255; I[y0:y1,x0:x1]=a[y0-y:y1-y,x0-x:x1-x,2::-1]; mix(cv,C['ink'],move(M,10,14)*.4); mix(cv,I,M)
BASE={}
def base(s):
    if s['n'] in BASE: return BASE[s['n']]
    cv=full(s['c']); cw=s.get('colw',700); y=title(cv,s['title'],80,84,cw,2.5,s.get('tc',s['ink'])); y+=26
    for l in s['line']: mix(cv,C[s['ink']],text(l,56,80,y)); y+=70
    y+=18
    for l in s['credit']: mix(cv,C[s['ink']],text(l,42,82,y)); y+=54
    BASE[s['n']]=(cv,y+26); return BASE[s['n']]
TAPES=[Tape(p,38) for p in(
 [(700,-300),(790,-60),(860,160),(1010,60),(1380,22),(1800,140),(1905,540),(1780,960),(1380,1052),(1000,1010),(850,860),(1000,800),(1300,1060),(1700,1040),(2000,960),(2200,900)],
 [(1000,-300),(930,-60),(850,260),(990,520),(1400,560),(1880,480),(1905,250),(1800,210),(1740,330),(1880,420),(1990,380),(2200,300)],
 [(2200,160),(1980,90),(1700,40),(1200,50),(880,110),(840,400),(920,640),(850,900),(1000,1040),(1500,1000),(1880,920),(1990,1000),(2200,1100)])]
def figure(cv,s,u,y):
    n=s['n']; h=int(1080-y-30); dx=dy=0; name=s['fig']; w=640
    if n=='transientica':
        q=int((85.8+u-86.9)/.4688+8); name=['transientica-2','transientica-3','transientica-2','transientica'][q%4]; a=fig(name,520,min(h,420)); stamp(cv,a,340-a.shape[1]/2,y+h/2-a.shape[0]/2); return
    if n=='audioq':
        t=97.8+u; k=max(i for i,x in enumerate(TURN) if t>=x-1e-3); an=[0,-45,30,-20,60,10]; p=an[k-1] if k else 0; g=p+(an[k]-p)*min(1,(hs(t-TURN[k],18)+.06)/.17)
        a=fig(name,w,h); q=Image.fromarray(a.astype(np.uint8)).rotate(g,Image.BICUBIC); stamp(cv,np.array(q).astype(np.float32),110,y); return
    if n=='nottoday': dx=[0,18,34,18][int(u*6)%4]; dy=-[0,7][int(u*6)%2]; y-=0
    a=fig(name,w,h); stamp(cv,a,100+dx,1080-a.shape[0]-14+dy)
def tab(cv,s,k):
    cw=max(s['cov'][0],0); lines=[[q for l in s['title'] for q in l]]; sz=1.08; gap=20; w=sum(LT['words'][q]['w'] for q in lines[0])*sz+gap*sz*(len(lines[0])-1)
    F=IF.truetype(HERE+'in/pol.ttf',40); w=max([w]+[F.getlength(l) for l in s['credit']])+150; w=max(w,cw); h=max(128+50*len(s['credit'])+(8 if s['credit'] else 0),s['cov'][1]); dx=-int(w*1.1*k); top=1080-h
    paste(cv,C[s['c']],mask([(-40+dx,top+8),(w+18+dx,top-10),(w-22+dx,1120),(-40+dx,1120)]),0,(12,-10),.35)
    if s['c']=='ink': L=mask([(-40+dx,top+8),(w+18+dx,top-10),(w+17+dx,top-4),(-40+dx,top+14)]); mix(cv,C['paper'],L)
    xx=70+dx; y=top+30+(h-(128+50*len(s['credit'])))//3
    for q in lines[0]: mix(cv,C[s.get('tc',s['ink'])],word(q,xx,y+66*sz,sz)); xx+=(LT['words'][q]['w']+gap)*sz
    y+=88
    for l in s['credit']: mix(cv,C[s['ink']],text(l,40,72+dx,y)); y+=50
TABM={}
def page(s,u):
    t=s['a']+u; p=s['p']; GR=.24
    if u>=p+GR: # the film alone with a small tab
        im=s['pic'](t,True).astype(np.float32); 
        if s['n'] not in TABM:
            a=np.zeros((H,W,3),np.float32); b=a+255; tab(a,s,0); tab(b,s,0); TABM[s['n']]=(a,1-(b-a)/255)
        a,al=TABM[s['n']]; return im*(1-al)+a
    cv,y=base(s); cv=cv.copy(); i=PAGES.index(s); TAPES[i%3].draw(cv,(hs(u)+.0-.25)/1.5)
    g=max(0,(u-p)/GR); big=u>=p; im=s['pic'](t,big and s['n']=='ray'); q=g**.5; c=s.get('at',(1385,540)); z=s['z']+(1-s['z'])*q; X=c[0]*(1-q)+960*q; Y=c[1]*(1-q)+540*q; fx=s['f'][0]*(1-q)+.5*q; fy=s['f'][1]*(1-q)+.5*q
    if s['n']=='shadowframes': paste(cv,C['paper'],mask(scale([(884,56),(1862,46),(1874,1012),(876,1024)],1+5*g**2.4,(1375,500))),0,(14,18))
    shots={}
    for P,ox,oy in s['win'](u if not big else p):
        ox,oy=ox*(1-q),oy*(1-q); key=(ox,oy)
        if key not in shots: shots[key]=cv2.warpAffine(im,np.float32([[z,0,X-fx*W*z+ox],[0,z,Y-fy*H*z+oy]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT).astype(np.float32)
        m=mask(P) if not big else mask(scale(P,1+9*g**2.2,(sum(x for x,_ in P)/len(P),sum(y for _,y in P)/len(P)))) 
        if s['n']=='shadowframes': mix(cv,shots[key],m)
        else: paste(cv,shots[key],m,9,(13,18))
    if s['n']=='frankenstahl' and not big and u>1.2:
        for x in(1216,1556):
            for j in range(5):
                if u<1.2+.1*j: continue
                yy=190+j*170; e=[12,-16,8,-10,14][j]; paste(cv,C['ink'],mask([(x-58,yy+e),(x+56,yy-e-12),(x+60,yy-e+14),(x-54,yy+e+24)]),6,(6,9))
    if not big: figure(cv,s,u,y)
    if g>.3: tab(cv,s,.3 if g<.5 else 0)
    return cv
LAST={}
def slam(new,key,prev,k,way):
    """a sheet of paper thrown over the picture in hard poses"""
    if key not in LAST: LAST[key]=prev()
    o=[.62,.2,.045][k]; cv=LAST[key].copy(); dx,dy=[(W,0),(0,H),(-W,0),(0,-H)][way]; A_=np.float32([[1,0,dx*o],[0,1,dy*o]]); sk=26
    P={0:[(-sk,-20),(W+40,-20),(W+40,H+20),(sk,H+20)],1:[(-20,sk),(W+20,-sk),(W+20,H+40),(-20,H+40)],2:[(-40,-20),(W+sk,-20),(W-sk,H+20),(-40,H+20)],3:[(-20,-40),(W+20,-40),(W+20,H-sk),(-20,H+sk)]}[way]
    im=cv2.warpAffine(new,A_,(W,H),borderMode=cv2.BORDER_REPLICATE); paste(cv,im,mask([(x+dx*o,y+dy*o) for x,y in P]),7,(-16 if way==0 else 16 if way==2 else 0,-16 if way==1 else 16 if way==3 else 0)); return cv
def shot(i,t): # picture of part i without the change into it
    if i<0: return np.clip(film.raw((t-T0)/T+1e-4,t),0,255).astype(np.float32)
    if i==len(PAGES): return film.raw((OPEN+t-CLOSE-T0)/T+2e-3,OPEN+t-CLOSE+.001).astype(np.float32)
    return page(PAGES[i],t-PAGES[i]['t'])
def frame_all(n):
    t=n/60
    if t<OPEN-1e-6: return film.frame(t)
    i=len(PAGES) if t>=CLOSE-1e-6 else max(j for j,s in enumerate(PAGES) if t>=s['t']-1e-6); st=CLOSE if i==len(PAGES) else PAGES[i]['t']; cv=shot(i,t+1e-5); k=int((t-st)*18+1e-3)
    if k<3: cv=slam(cv,i,lambda:np.clip(shot(i-1,st-1/60),0,255),k,[0,1,2,0,3,1,0,2,1,0][i])
    return np.clip(cv,0,255).astype(np.uint8)
if __name__=='__main__':
    m=sys.argv[1]
    if m=='times':
        for s in PAGES: print(s['n'],round(s['t'],3),s['d'])
        print('close',CLOSE,'end',END,NF)
    elif m=='sheet':
        o=[]
        for s in PAGES:
            if len(sys.argv)>2 and s['n'] not in sys.argv[2:]: continue
            p=min(s['p'],s['d']-.3)
            for u in(.03,.12,1.0,p-.4,p+.1,p+.2,p+.9,s['d']-.1):
                f=frame_all(round((s['t']+min(u,s['d']-.05))*60)); o.append(cv2.resize(f,(480,270),interpolation=cv2.INTER_AREA))
        cv2.imwrite('bs.jpg',np.vstack([np.hstack(o[i:i+4]) for i in range(0,len(o),4)]))
    elif m=='part':
        a,b,f=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; v=cv2.VideoWriter(f,cv2.VideoWriter_fourcc(*'jpeg'),60,(W,H)); v.set(cv2.VIDEOWRITER_PROP_QUALITY,97)
        for n in range(a,min(b,NF)): v.write(frame_all(n))
        v.release(); print(f,'done')
