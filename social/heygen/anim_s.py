# Presenter layout: animated graphics on top, presenter box (~35%) below, subtitles on the box.
import math
from PIL import Image,ImageDraw,ImageFont,ImageFilter
P='/home/claude/heygen/'
SER,SERI,SB,MD=[P+x+'.ttf' for x in('cormorant-garamond-latin-500-normal','cormorant-garamond-latin-500-italic','inter-latin-600-normal','inter-latin-500-normal')]
_c={}
def F(p,s):
    k=(p,s)
    if k not in _c:_c[k]=ImageFont.truetype(p,s)
    return _c[k]
GOLD=(222,184,106);WH=(245,246,248);MUT=(170,180,200);TEAL=(98,208,190);RED=(240,120,110);INK=(20,30,56);PAPER=(247,243,234);CARD=(30,44,76)
W,H=1080,1920
BX=(175,1040,905,1532)  # presenter box
LN=['lnum','tnum']
clamp=lambda x,a=0,b=1:max(a,min(b,x))
def ease(t,s,d=.45):
    x=clamp((t-s)/d);return 1-(1-x)**3
def back(t,s,d=.45):
    x=clamp((t-s)/d);c=1.70158
    return 0 if x<=0 else 1+(c+1)*(x-1)**3+c*(x-1)**2
R=lambda d,b,r,f,**k:d.rounded_rectangle([int(v) for v in b],r,fill=f,**k)
def tw(d,t,f):return d.textlength(t,font=f,features=['lnum'])
def T(d,x,y,t,f,c,a='l'):
    w=tw(d,t,f);x=x-w/2 if a=='c' else x-w if a=='r' else x
    d.text((x,y),t,font=f,fill=c,features=['lnum']);return w
def alpha(im,a):
    if a>=1:return im
    im=im.copy();im.putalpha(im.getchannel('A').point(lambda v:int(v*a)));return im
def put(base,im,cx,cy,sc=1,a=1,rot=0):
    if a<=0 or sc<=.02:return
    if rot:im=im.rotate(rot,expand=True,resample=Image.BICUBIC)
    if abs(sc-1)>.003:im=im.resize((max(1,int(im.width*sc)),max(1,int(im.height*sc))),Image.LANCZOS)
    base.alpha_composite(alpha(im,a),(int(cx-im.width/2),int(cy-im.height/2))) if cx-im.width/2>=0 and cy-im.height/2>=0 else base.paste(im,(int(cx-im.width/2),int(cy-im.height/2)),alpha(im,a))
def new(w,h):
    im=Image.new('RGBA',(w,h),(0,0,0,0));return im,ImageDraw.Draw(im)
# ---- drawn assets
def form(code,sub,hi,w=400,h=440):
    im,d=new(w,h);R(d,(0,0,w-1,h-1),20,PAPER);d.rectangle([0,24,8,h-24],fill=GOLD)
    T(d,36,26,'Form',F(MD,24),(110,110,120));T(d,36,50,code,F(SB,50),INK)
    d.line([(36,122),(w-36,122)],fill=(200,192,176),width=3)
    T(d,36,136,sub,F(SB,28),(70,80,110))
    for i,y in enumerate((196,250,304,358)):
        c=(255,226,160) if i==hi else (232,226,212)
        R(d,(36,y,w-36,y+40),8,c)
        if i==hi:T(d,48,y+5,'$2,000 or more',F(SB,25),INK)
        else:R(d,(48,y+14,48+[150,210,120,180][i],y+26),6,(206,198,182))
    return im
def person(c,sz=170,hat=False):
    im,d=new(sz,sz);d.ellipse([sz*.3,sz*.16,sz*.7,sz*.56],fill=c);d.pieslice([sz*.12,sz*.58,sz*.88,sz*1.34],180,360,fill=c)
    if hat:
        d.pieslice([sz*.26,sz*.06,sz*.74,sz*.54],180,360,fill=GOLD);R(d,(sz*.2,sz*.28,sz*.8,sz*.34),4,GOLD)
    return im
def house(c,sz=170):
    im,d=new(sz,sz);d.polygon([(sz*.5,sz*.1),(sz*.95,sz*.5),(sz*.05,sz*.5)],fill=GOLD);d.rectangle([sz*.17,sz*.5,sz*.83,sz*.92],fill=c);d.rectangle([sz*.42,sz*.62,sz*.58,sz*.92],fill=INK)
    for x in(.24,.65):d.rectangle([sz*x,sz*.58,sz*(x+.11),sz*.69],fill=(255,226,160))
    return im
def tower(c,w=230,h=330):
    im,d=new(w,h);d.rectangle([20,20,w-20,h],fill=c);d.rectangle([10,8,w-10,28],fill=GOLD)
    for r in range(5):
        for k in range(4):d.rectangle([42+k*40,52+r*46,64+k*40,80+r*46],fill=(255,226,160) if (r*3+k)%4 else INK)
    d.rectangle([w/2-22,h-46,w/2+22,h],fill=INK);return im
def ccard(w=430,h=270):
    im,d=new(w,h);R(d,(0,0,w-1,h-1),26,(52,84,150));R(d,(0,50,w-1,104),0,(18,28,54));R(d,(34,136,104,186),10,GOLD)
    for i in range(4):
        for j in range(4):d.ellipse([36+i*96+j*16,212,46+i*96+j*16,222],fill=WH)
    return im
def check(sz=64,c=TEAL):
    im,d=new(sz,sz);d.ellipse([0,0,sz-1,sz-1],fill=c);d.line([(sz*.26,sz*.52),(sz*.44,sz*.7),(sz*.76,sz*.32)],fill=INK,width=max(5,sz//9),joint='curve');return im
def cross(sz=64):
    im,d=new(sz,sz);d.ellipse([0,0,sz-1,sz-1],fill=RED)
    for a,b in(((.3,.3),(.7,.7)),((.7,.3),(.3,.7))):d.line([(sz*a[0],sz*a[1]),(sz*b[0],sz*b[1])],fill=INK,width=sz//9)
    return im
def stamp(t):
    f=F(SB,66);w=int(ImageDraw.Draw(Image.new('L',(1,1))).textlength(t,font=f))+76;im,d=new(w,120);R(d,(4,4,w-5,115),18,(12,22,46,255),outline=GOLD,width=6);T(d,w/2,20,t,f,GOLD,'c');return im
NEC=form('1099-NEC','Services',0);MISC=form('1099-MISC','Rent',1)
A=dict(con=person(TEAL,190,True),lan=house((150,170,214),190),you=person(WH,150),tower=tower((84,110,168)),card=ccard(),ok=check(72),no=cross(72),ok2=check(56),sn=stamp('1099-NEC'),sm=stamp('1099-MISC'))
def arrow(d,x0,y0,x1,y1,p,c=GOLD,w=7):
    if p<=0:return
    x,y=x0+(x1-x0)*p,y0+(y1-y0)*p;d.line([(x0,y0),(x,y)],fill=c,width=w);a=math.atan2(y1-y0,x1-x0)
    d.polygon([(x+math.cos(a)*14,y+math.sin(a)*14)]+[(x+math.cos(a+s)*22,y+math.sin(a+s)*22) for s in(2.3,-2.3)],fill=c)
def kick(d,t,s,txt,c=GOLD):
    a=ease(t,s,.3);T(d,60,262-14*(1-a),txt,F(SB,34),c)
# ---- background
bg=Image.new('RGB',(W,H));_d=ImageDraw.Draw(bg)
for y in range(H):
    k=1-y/H;_d.line([(0,y),(W,y)],fill=(int(12+14*k),int(20+20*k),int(42+34*k)))
for x in range(0,W,60):_d.line([(x,240),(x,850)],fill=(30,46,80))
for y in range(250,851,60):_d.line([(0,y),(W,y)],fill=(30,46,80))
_l=Image.open('/home/claude/mfa-website/social/assets/mfa-logo-white.png').convert('RGBA');_l.thumbnail((76,76));bg.paste(_l,(60,146),_l)
T(_d,154,166,'Merchant Financial Advisory',F(MD,27),WH);T(_d,1020,168,'2026 PAYMENTS',F(SB,24),GOLD,'r');_d.line([(60,238),(1020,238)],fill=(120,104,70),width=2)
R(_d,(BX[0]-5,BX[1]-5,BX[2]+5,BX[3]+5),34,GOLD)
T(_d,540,1556,'General information, not tax advice',F(MD,25),MUT,'c')
bg=bg.convert('RGBA')
# ---- scenes: fn(im,d,t) with t in absolute seconds; K = cue times
def money(d,x,y,v,f,c):T(d,x,y,'$'+format(int(v),','),f,c,'c')
def s_hook(im,d,t,K):
    a=back(t,K['nec']-.95,.5) if K['nec']>1.2 else 1
    b=back(t,K['misc'],.5);wob=3*math.sin(t*2)
    kick(d,t,-1,'WHICH FORM DO YOU SEND?')
    put(im,NEC,290,575,1,1,4+wob*.4)
    if b>0:put(im,MISC,790,575,b,1,-4-wob*.4)
    else:
        R(d,(600,365,980,785),20,None,outline=(90,106,146),width=4);T(d,790,520,'?',F(SER,130),(130,146,186),'c')
    q=back(t,K['misc']+.3,.4)
    if q>0:
        o,dd=new(130,130);dd.ellipse([0,0,129,129],fill=GOLD);T(dd,65,26,'OR',F(SB,60),INK,'c');put(im,o,540,575,q)
def s_two(im,d,t,K):
    kick(d,t,K['two'],'TWO PAYMENTS, TWO FORMS')
    for k,(ic,l,fm,y,s) in enumerate((('con','Contractor','1099-NEC',430,K['two']+.9),('lan','Landlord','1099-MISC',690,K['two']+1.7))):
        a=back(t,s,.45)
        if a>0:
            put(im,A[ic],170,y-6,a);T(d,300,y-32,l,F(SB,46),WH)
            arrow(d,560,y,640,y,ease(t,K['forms']+k*.25,.35))
            put(im,A['sn' if k==0 else 'sm'],845,y,back(t,K['forms']+.25+k*.25,.4)*.82)
def s_pay(ic,lab,frm,st,k0,k1,line):
    def f(im,d,t,K):
        s=K[k0];kick(d,t,s,lab)
        put(im,A[ic],190,440,back(t,s,.45)*1.15)
        p=ease(t,s+.5,1.35);v=2000*p
        money(d,680,340,v,F(SB,150),WH if v<2000 else GOLD)
        T(d,680,520,'or more, paid in 2026',F(MD,34),MUT,'c')
        R(d,(80,606,1000,642),18,CARD);
        if p>.03:R(d,(80,606,80+920*p,642),18,TEAL if p>=1 else GOLD)
        if p>=1:put(im,A['ok2'],1000,624,back(t,s+1.85,.35))
        if t<K[k1]:T(d,540,700,line,F(SB,42),WH,'c')
        else:put(im,A[st],540,742,1+.7*(1-ease(t,K[k1],.22)),ease(t,K[k1],.15),-3)
    return f
def s_card(im,d,t,K):
    s=K['card'];kick(d,t,s,'PAID BY CREDIT CARD')
    x=-240+530*ease(t,s,.5);put(im,A['card'],x,470,.92,1,-6)
    c=K['cc'];arrow(d,540,470,620,470,ease(t,c,.3));a=back(t,c+.2,.4)
    if a>0:
        o,dd=new(360,220);R(dd,(0,0,359,219),20,CARD,outline=TEAL,width=4);T(dd,180,30,'Card company',F(SB,38),WH,'c');T(dd,180,86,'reports it on',F(MD,28),MUT,'c');T(dd,180,124,'1099-K',F(SB,56),TEAL,'c');put(im,o,835,470,a)
    n=K['ny'];b=back(t,n,.4)
    if b>0:
        o,dd=new(700,130);R(dd,(0,0,699,129),20,CARD);T(dd,150,38,'You: no 1099 for this',F(SB,44),WH);o.alpha_composite(A['no'],(40,29));put(im,o,540,735,b)
def s_corp(im,d,t,K):
    s=K['corp'];kick(d,t,s,'PAID A CORPORATION')
    g=ease(t,s,.5);im.alpha_composite(A['tower'].crop((0,0,230,max(1,int(330*g)))),(110,int(800-330*g)))
    for i,(x,ic,s0,b) in enumerate((('Most payments','ok2',s+.55,'No 1099 needed'),('Attorney fees','no',s+1.35,'Still reported'))):
        a=ease(t,s0,.4)
        if a>0:
            o,dd=new(620,180);R(dd,(0,0,619,179),20,CARD);dd.rectangle([0,24,7,156],fill=TEAL if i==0 else GOLD);T(dd,40,30,x,F(MD,36),MUT);T(dd,40,82,b,F(SB,50),WH);put(im,o,700+60*(1-a),440+i*220,1,a)
def s_due(im,d,t,K):
    s=K['due'];kick(d,t,s,'1099-NEC DUE DATE')
    a=back(t,s,.45);fl=ease(t,s+1.35,.4)
    o,dd=new(420,440);R(dd,(0,0,419,439),24,PAPER);R(dd,(0,0,419,104),24,(196,72,64));dd.rectangle([0,70,419,104],fill=(196,72,64))
    m,n,w=('JANUARY','31','Sunday') if fl<.5 else('FEBRUARY','1','Monday')
    T(dd,210,28,m,F(SB,44),WH,'c');T(dd,210,116,n,F(SB,190),INK,'c');T(dd,210,352,w,F(SB,34),(90,96,120),'c')
    if 0<fl<1:
        k=abs(1-2*fl);o=o.resize((420,max(6,int(440*k))))
    put(im,o,290,575,a)
    w9=K['w9']
    for i,(x,s0) in enumerate((('Ask for every W-9',w9),('Check name and tax ID',w9+.45),('File by Feb 1',w9+.9))):
        y=400+i*130;b=ease(t,s0-.0,.3)
        T(d,640,y+6,x,F(SB,31),WH if b>0 else (120,132,164));put(im,A['ok2'],585,y+26,back(t,s0,.35)) if b>0 else d.ellipse([557,y-2,613,y+54],outline=(90,106,146),width=4)
SC=lambda K:[(0,s_hook),(K['two'],s_two),(K['con'],s_pay('con','CONTRACTOR, FOR SERVICES','','sn','con','cn','Paid for services')),(K['lan'],s_pay('lan','LANDLORD, FOR RENT','','sm','lan','lm','Paid straight to the landlord')),(K['card'],s_card),(K['corp'],s_corp),(K['due'],s_due)]
def cap(im,text):
    d=ImageDraw.Draw(im);f=F(SB,46);ws=text.split();L=[text]
    if tw(d,text,f)>900:
        b=min(range(1,len(ws)),key=lambda i:abs(tw(d,' '.join(ws[:i]),f)-tw(d,' '.join(ws[i:]),f)));L=[' '.join(ws[:b]),' '.join(ws[b:])]
    h=58*len(L)+28;w=max(tw(d,l,f) for l in L)+60;y=BX[3]-26-h
    o,dd=new(int(w),h);R(dd,(0,0,w-1,h-1),18,(10,18,38,225))
    for i,l in enumerate(L):T(dd,w/2,12+58*i,l,f,WH,'c')
    im.alpha_composite(o,(int(540-w/2),y))
def tag(im):
    d=ImageDraw.Draw(im);R(d,(BX[0]+20,BX[1]+20,BX[0]+262,BX[1]+64),22,(12,22,46));T(d,BX[0]+38,BX[1]+27,'AI version of Zain',F(SB,24),WH)
def frame(t,K,caps,face):
    im=bg.copy()
    if face is not None:im.paste(face,(BX[0],BX[1]),MASK)
    S=SC(K);i=max(j for j,(s,_) in enumerate(S) if t>=s);s,fn=S[i]
    lay=Image.new('RGBA',(W,860),(0,0,0,0));fn(lay,ImageDraw.Draw(lay),t,K)
    nx=S[i+1][0] if i+1<len(S) else 1e9
    a=clamp((nx-t)/.12)
    im.alpha_composite(alpha(lay,a) if a<1 else lay)
    for s0,e0,x in caps:
        if s0<=t<e0:cap(im,x)
    return im.convert('RGB')
MASK=Image.new('L',(BX[2]-BX[0],BX[3]-BX[1]),0);ImageDraw.Draw(MASK).rounded_rectangle([0,0,BX[2]-BX[0]-1,BX[3]-BX[1]-1],28,fill=255)
