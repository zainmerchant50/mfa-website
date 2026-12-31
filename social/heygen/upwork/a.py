# Upwork consultation intro, 1920x1080: animated panel left, presenter right, subtitles below the panel.
import sys;sys.path.insert(0,'/home/claude/heygen/v3')
import re
src=open('/home/claude/heygen/v3/anim_s.py').read().split('# ---- background')[0]
exec(src)
W,H=1920,1080
BX=(1090,90,1840,990)
LX=90
bg=Image.new('RGB',(W,H));_d=ImageDraw.Draw(bg)
for y in range(H):
    k=1-y/H;_d.line([(0,y),(W,y)],fill=(int(12+14*k),int(20+20*k),int(42+34*k)))
_l=Image.open('/home/claude/mfa-website/social/assets/mfa-logo-white.png').convert('RGBA');_l.thumbnail((70,70));bg.paste(_l,(LX,88),_l)
T(_d,LX+92,104,'Merchant Financial Advisory',F(MD,30),WH)
_d.line([(LX,182),(1010,182)],fill=(120,104,70),width=2)
R(_d,(BX[0]-5,BX[1]-5,BX[2]+5,BX[3]+5),34,GOLD)
bg=bg.convert('RGBA')
MASK=Image.new('L',(BX[2]-BX[0],BX[3]-BX[1]),0);ImageDraw.Draw(MASK).rounded_rectangle([0,0,BX[2]-BX[0]-1,BX[3]-BX[1]-1],28,fill=255)
CK=check(60);CK2=check(60,GOLD)
def head(d,t,s,x):
    a=ease(t,s,.35);T(d,LX-20*(1-a),222,x,F(SER,72),WH)
def row(im,t,s,y,big,ic=CK,sz=44,c=WH):
    a=ease(t,s,.4)
    if a<=0:return
    o,dd=new(900,96);R(dd,(0,0,899,95),18,CARD);o.alpha_composite(ic,(20,18));T(dd,104,18,big,F(SB,sz),c)
    im.alpha_composite(alpha(o,a),(int(LX+40*(1-a)),y))
def s1(im,d,t,K):
    T(d,LX,222,'Zain Merchant',F(SER,104),WH)
    T(d,LX,350,'ACCA-qualified accountant',F(SB,42),GOLD)
    a=ease(t,K['ten']-.5,.9)
    if a>0:
        o,dd=new(420,300);R(dd,(0,0,419,299),22,CARD);T(dd,210,14,'10',F(SER,170),GOLD,'c');T(dd,210,226,'years of experience',F(SB,34),WH,'c');im.alpha_composite(alpha(o,min(1,a*2)),(LX,460))
    b=ease(t,K['pwc']-.7,.5)
    if b>0:
        o,dd=new(450,300);R(dd,(0,0,449,299),22,CARD);T(dd,225,34,'Audit work at',F(MD,34),MUT,'c');T(dd,225,92,'PwC',F(SER,120),WH,'c');T(dd,225,226,'New York',F(SB,34),WH,'c');im.alpha_composite(alpha(o,b),(LX+450,int(460+30*(1-b))))
def s2(im,d,t,K):
    head(d,t,K['help'],'Your books and taxes')
    for i,(k,x) in enumerate((('qb','QuickBooks cleanup'),('mo','Month-end close'),('au','Audit preparation'),('pr','Profit and cash, explained'))):row(im,t,K[k],350+i*114,x)
def fcard(code,sub,w=280,h=330):
    im,d=new(w,h);R(d,(0,0,w-1,h-1),18,PAPER);d.rectangle([0,22,8,h-22],fill=GOLD);T(d,34,24,'Form',F(MD,28),(110,110,120));T(d,34,58+(58-(z:=58 if len(code)<6 else 48))//2,code,F(SB,z),INK);d.line([(34,142),(w-34,142)],fill=(200,192,176),width=3);T(d,34,158,sub,F(SB,28),(70,80,110))
    for i,y in enumerate((216,248,280)):R(d,(34,y,34+[200,150,180][i],y+12),6,(214,206,190))
    return im
FC=[fcard('1040','Schedule C'),fcard('1065','Partnership'),fcard('1040-ES','Estimated tax')]
def s3(im,d,t,K):
    head(d,t,K['tax'],'US tax forms')
    for i,k in enumerate(('f1','f2','f3')):put(im,FC[i],LX+142+i*308,560,back(t,K[k]-.1,.45),1,(-2,1.5,-1.5)[i])
def s4(im,d,t,K):
    head(d,t,K['ai'],'AI in accounting')
    row(im,t,K['ai']+.5,380,'Where it helps',CK2,50);row(im,t,K['chk'],510,'What a person checks',CK,50)
def s5(im,d,t,K):
    head(d,t,K['send'],'How the call works')
    N=[new(60,60) for _ in range(3)]
    for i,(k,x) in enumerate((('send','Send your question and reports'),('time','Use the time on answers'),('next','Leave with clear next steps'))):
        o,dd=N[i];dd.ellipse([0,0,59,59],fill=GOLD);T(dd,30,8,str(i+1),F(SB,36),INK,'c');row(im,t,K[k],370+i*124,x,o,44)
SC=lambda K:[(-9,s1),(K['help'],s2),(K['tax'],s3),(K['ai'],s4),(K['send'],s5)]
def cap(im,t,C):
    i=max([j for j,c in enumerate(C) if t>=c[0][1]-.1],default=0);c=C[i]
    d=ImageDraw.Draw(im);f=F(SB,40);sp=tw(d,' ',f);wd=lambda q:sum(tw(d,w,f) for w,_ in q)+sp*(len(q)-1)
    L=[c]
    if wd(c)>860:b=min(range(1,len(c)),key=lambda k:abs(wd(c[:k])-wd(c[k:])));L=[c[:b],c[b:]]
    cur=max([s for _,s in c if t>=s-.04],default=None)
    y=916-27*len(L)
    for n,l in enumerate(L):
        x=LX
        for wo,s in l:x+=T(d,x,y+54*n,wo,f,GOLD if s==cur else WH)+sp
def frame(t,K,C,face):
    im=bg.copy()
    if face is not None:im.paste(face,BX[:2],MASK)
    S=SC(K);i=max(j for j,(s,_) in enumerate(S) if t>=s);fn=S[i][1]
    lay=Image.new('RGBA',(1080,850),(0,0,0,0));fn(lay,ImageDraw.Draw(lay),t,K)
    nx=S[i+1][0] if i+1<len(S) else 1e9;a=clamp((nx-t)/.12)
    im.alpha_composite(alpha(lay,a) if a<1 else lay)
    cap(im,t,C);return im.convert('RGB')
