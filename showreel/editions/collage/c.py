import math,os; from PIL import Image,ImageDraw,ImageFilter,ImageChops
C=dict(ink='#161113',paper='#f8f6f0',red='#e5412b',blue='#2a57d6',yellow='#f6b91c',pink='#f39ab9',green='#1c7a52')
W,Hh=1502,2500; me=Image.open(os.path.dirname(os.path.abspath(__file__))+'/../../assets/source/collage/portrait.webp').convert('RGBA')
T=(0,0,0,0); new=lambda c=T:Image.new('RGBA',(W,Hh),c)
def shift(al,sh): n=Image.new('L',al.size,0); n.paste(al,sh); return n
def put(cv,L,sh=(11,14),a=85):
    S=Image.new('RGBA',(W,Hh),(22,17,19,0)); S.putalpha(shift(L.getchannel('A'),sh).point(lambda v:v*a//255).filter(ImageFilter.GaussianBlur(4))); cv.alpha_composite(S); cv.alpha_composite(L)
def poly(pts,c,edge=0):
    s=2; L=Image.new('RGBA',(W*s,Hh*s),T); d=ImageDraw.Draw(L); q=[(x*s,y*s) for x,y in pts]
    if edge: d.line(q+q[:2],fill=C['paper'],width=edge*2*s,joint='curve')
    d.polygon(q,fill=C[c]); return L.resize((W,Hh),Image.LANCZOS)
def img(src,w,x,y,rot=0,flip=False):
    m=(src if isinstance(src,Image.Image) else Image.open(src)).convert('RGBA')
    if flip: m=m.transpose(Image.FLIP_LEFT_RIGHT)
    m=m.resize((w,round(m.height*w/m.width)),Image.LANCZOS).rotate(rot,Image.BICUBIC,expand=True); L=new(); L.paste(m,(round(x-m.width/2),round(y-m.height/2))); return L
def mask(pts): M=Image.new('L',(W,Hh),0); ImageDraw.Draw(M).polygon(pts,fill=255); return M
def clip(L,M): r=L.copy(); r.putalpha(ImageChops.multiply(L.getchannel('A'),M)); return r
DY=Hh-2000; P=new(); P.paste(me,(0,DY))
