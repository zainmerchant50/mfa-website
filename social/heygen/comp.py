import numpy as np
from PIL import Image,ImageFilter,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter
def bl(x,s): return gaussian_filter(x.astype('float32'),(s,s,0),mode='nearest')
a=np.load('pha.npy')[...,None].astype(float); a=np.clip((a-.06)/.9,0,1)
f=np.load('fgr.npy').transpose(1,2,0).astype(float)
src=np.asarray(Image.open('n.png').convert('RGB')).astype(float)/255
H,W=720,1280; yy,xx=np.mgrid[0:H,0:W]/np.array([H,W]).reshape(2,1,1); rng=np.random.default_rng(3)
# A: plain painted wall, window light from the left, soft shadow of him on the right
base=np.array([.80,.795,.775]); L=1.10-.34*xx-.10*yy+.05*np.exp(-((xx-.1)**2+(yy-.25)**2)/.08)
tex=gaussian_filter(rng.normal(0,1,(H,W)),14);tex=tex/tex.std()*.004
sh=bl(np.roll(np.roll(a,70,1),25,0),55)[...,0]
wall=base*(L+tex)[...,None]*(1-.20*sh[...,None]); wall=np.clip(wall,0,1)
# B: same cafe, person removed, lens blur, calmer colour
m=(a<.02).astype(float); m=(bl(m,3)>.97).astype(float)
fill=np.zeros_like(src);wt=np.zeros((H,W,1))
fill=src*m; known=m.copy()
for s in (12,30,70,150):
    n=bl(src*m,s);d=bl(m,s); e=np.where(d>.02,n/np.maximum(d,1e-6),0); add=(known<.5)&(d>.02); fill=np.where(add,e,fill); known=np.maximum(known,add)
cafe=bl(fill**2.2,17)**(1/2.2); g=cafe.mean(-1,keepdims=True); cafe=(g+(cafe-g)*.62)*np.array([.97,.99,1.03])*.97
w=np.load('wm.npy'); w=(w>.95).astype(float); w[:18]=0
WM=np.zeros((H,W,1)); WM[550:720,1050:1280,0]=w; WM=bl(WM,.6)
def comp(b,name):
    ff=f*np.array([.985,1,1.02]); c=ff*a+b*(1-a); c=c+rng.normal(0,.007,(H,W))[...,None]
    k=WM*(1-a)*.5; c=c*(1-k)+k*.98
    return Image.fromarray((np.clip(c,0,1)*255).astype('uint8'))
ims=[comp(wall,'A'),comp(cafe,'B')]
ft=ImageFont.truetype('inter-latin-600-normal.ttf',34)
S=Image.new('RGB',(1280,1600),(10,18,40));d=ImageDraw.Draw(S)
for i,(im,t) in enumerate(zip(ims,('A: plain wall, daylight','B: same café, out of focus'))):
    d.text((24,800*i+20),t,font=ft,fill='white'); S.paste(im,(0,800*i+76))
S.save('/mnt/user-data/outputs/heygen-still-background-options.png')
# whole-frame light only: brighter exposure, softer contrast, neutral daylight. No skin-only edits.
def light(im,g,e,sat,wb):
    c=np.asarray(im).astype(float)/255*np.array(wb)*e
    c=np.where(c>.8,.8+(1-np.exp(-(c-.8)/.2))*.2,c); c=np.clip(c,0,1)**(1/g)
    l=(c*[.299,.587,.114]).sum(-1,keepdims=True); c=l+(c-l)*sat
    return Image.fromarray((np.clip(c,0,1)*255).astype('uint8'))
now=ims[1]; new=light(now,1.22,1.06,.90,(.985,1.0,1.025))
S=Image.new('RGB',(1280,1600),(10,18,40));d=ImageDraw.Draw(S)
for i,(im,t) in enumerate(((now,'Last version'),(new,'New: brighter daylight'))):
    d.text((24,800*i+20),t,font=ft,fill='white'); S.paste(im,(0,800*i+76))
S.save('/mnt/user-data/outputs/heygen-still-brighter-light.png')
mid=light(now,1.11,1.03,1.06,(.992,1.0,1.012)); mid.save('mid.png')
S=Image.new('RGB',(1280,796),(10,18,40));d=ImageDraw.Draw(S)
d.text((24,20),'Middle version, more color',font=ft,fill='white'); S.paste(mid,(0,76))
S.save('/mnt/user-data/outputs/heygen-still-middle.png')
