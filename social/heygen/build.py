import subprocess,sys,numpy as np
import anim as A
from PIL import Image,ImageDraw
T0,END=.9,36.0
K=dict(nec=.2,misc=2.44,two=5.0,forms=8.0,con=9.75,cn=13.95,lan=17.0,lm=20.95,card=22.88,cc=24.15,ny=25.6,corp=26.5,due=29.2,w9=33.7)
W='''1099-NEC@1.06
or@2.44 1099-MISC?@2.94
If@5.09 you@5.2 paid@5.3 a@5.46 contractor@5.53 and@6.14 a@6.31 landlord@6.34 in@6.92 2026,@7.03
that@8.01 can@8.24 be@8.33 two@8.44 different@8.62 forms.@8.89
Paid@9.77 a@9.97 contractor@10 $2,000@10.76 or@11.73 more@11.8 for@12.14 services?@12.24
That's@13.3 generally@13.55 a@14.08 1099-NEC.@14.21
Paid@17.03 $2,000@17.3 or@18.05 more@18.14 in@18.4 rent,@18.47
straight@18.96 to@19.38 the@19.45 landlord?@19.53
That's@20.25 generally@20.53 a@21.01 1099-MISC.@21.09
Paid@22.89 by@23.1 credit@23.24 card?@23.52
The@24.14 card@24.22 company@24.44 reports@24.77 that,@25.17 not@25.68 you.@25.92
And@26.55 most@26.72 payments@26.99 to@27.36 corporations@27.44 don't@28.25 count.@28.54
Your@29.23 1099-NECs@29.4 are@31.13 due@31.25 February@31.54 1st,@32.09 2027.@32.64
So@33.95 get@34.08 those@34.23 W-9s@34.42 now.@35.14'''
C=[[(x.rsplit('@',1)[0],float(x.rsplit('@',1)[1])) for x in l.split()] for l in W.split('\n')]
def cap(im,t):
    i=max([j for j,c in enumerate(C) if t>=c[0][1]-.1],default=0);c=C[i]
    d=ImageDraw.Draw(im);f=A.F(A.SB,46);sp=A.tw(d,' ',f)
    wd=lambda q:sum(A.tw(d,w,f) for w,_ in q)+sp*(len(q)-1)
    L=[c]
    if wd(c)>860:b=min(range(1,len(c)),key=lambda k:abs(wd(c[:k])-wd(c[k:])));L=[c[:b],c[b:]]
    h=58*len(L)+28;w=int(max(map(wd,L))+60);y=A.BX[3]-26-h
    o,dd=A.new(w,h);A.R(dd,(0,0,w-1,h-1),18,(10,18,38,228))
    cur=max([s for _,s in c if t>=s-.04],default=None)
    for n,l in enumerate(L):
        x=w/2-wd(l)/2
        for wo,s in l:x+=A.T(dd,x,12+58*n,wo,f,A.GOLD if s==cur else A.WH)+sp
    im.alpha_composite(o,(540-w//2,y))
_f=A.cap;A.cap=lambda im,t:cap(im,t)
caps=lambda t:[(0,99,t)]
def face(b):return Image.fromarray(np.frombuffer(b,'uint8').reshape(720,1280,3)).crop((107,0,1174,720)).resize((1032,696),Image.LANCZOS)
if sys.argv[1]=='test':
    fr=face(open('f.rgb','rb').read());ts=[1,3.4,6.6,9.3,11.4,14.6,19.6,22.2,23.3,26.2,28.4,30.9,32.8,35.3]
    S=Image.new('RGB',(7*380,2*640))
    for i,t in enumerate(ts):S.paste(A.frame(t,K,caps(t),fr).crop((0,120,1080,1640)).resize((380,535)),((i%7)*380,(i//7)*545))
    S.save('prev.png');sys.exit()
D=END-T0
rd=subprocess.Popen(['ffmpeg','-v','error','-ss',str(T0),'-i','graded.mp4','-t',str(D),'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
wr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','25','-i','-','-ss',str(T0),'-t',str(D),'-i','src.mp4','-map','0:v','-map','1:a','-af',f'loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=out:st={D-.25:.2f}:d=0.25','-c:v','libx264','-b:v','7M','-maxrate','9M','-bufsize','14M','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','48000','-movflags','+faststart','-shortest',sys.argv[1]],stdin=subprocess.PIPE)
n=0
while True:
    b=rd.stdout.read(1280*720*3)
    if len(b)<1280*720*3:break
    t=T0+n/25;wr.stdin.write(A.frame(t,K,caps(t),face(b)).tobytes());n+=1
wr.stdin.close();wr.wait();print('frames',n)
