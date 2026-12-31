import subprocess,sys,numpy as np
import a as A
from PIL import Image
T0,END=.95,39.4
K=dict(ten=4.63,pwc=7.23,help=8.71,qb=13.32,mo=14.57,au=15.59,pr=17.02,tax=19.93,f1=23.16,f2=24.94,f3=26.22,ai=27.89,chk=30.42,send=32.52,time=34.99,next=37.02)
W='''Hi,@1.14 I'm@1.71 Zain.@1.9
I'm@2.6 an@2.74 ACCA-qualified@2.84 accountant@3.97
with@4.49 10@4.63 years@4.92 of@5.16 experience,@5.22
including@6.12 audit@6.5 work@6.84 at@7.1 PwC@7.23 New@7.82 York.@7.93
I@8.71 help@8.81 small@9 businesses@9.32 get@9.87 clear@10.1 answers@10.42
on@10.83 their@10.93 books@11.05 and@11.49 taxes.@11.75
That@12.75 can@12.93 mean@13.09 cleaning@13.32 up@13.65 QuickBooks,@13.79
closing@14.57 the@14.94 month,@15.01 getting@15.59 ready@15.85 for@16.06 an@16.22 audit,@16.3
or@16.81 understanding@17.02 what@17.59 your@17.72 profit@17.87 and@18.26 cash@18.4 are@18.7 telling@18.77 you.@19.1
I@19.93 also@20.04 work@20.35 on@20.54 U.S.@20.71 tax@21.93 forms,@22.29
like@22.91 the@23.09 1040@23.16 with@23.72 Schedule@23.87 C,@24.2
the@24.85 1065,@24.94 and@25.99 estimated@26.22 taxes.@26.7
And@27.89 I@28 can@28.06 show@28.2 you@28.39 where@28.59 AI@28.77 helps@29.19 with@29.45 accounting,@29.55
and@30.0 what@30.42 still@30.67 needs@31 a@31.2 person@31.24 to@31.58 check.@31.66
Send@32.52 me@32.74 your@32.81 question@32.95 and@33.46 any@33.81 reports@34.05 first,@34.45
so@34.99 we@35.2 can@35.33 use@35.47 our@35.71 time@35.83 on@36.09 answers.@36.22
You'll@37.02 leave@37.22 with@37.48 clear@37.62 next@38 steps.@38.23'''
C=[[(x.rsplit('@',1)[0],float(x.rsplit('@',1)[1])) for x in l.split()] for l in W.split('\n')]
bw,bh=A.BX[2]-A.BX[0],A.BX[3]-A.BX[1];cw=int(720*bw/bh);cx=620
def face(b):return Image.fromarray(np.frombuffer(b,'uint8').reshape(720,1280,3)).crop((cx-cw//2,0,cx-cw//2+cw,720)).resize((bw,bh),Image.LANCZOS)
if sys.argv[1]=='test':
    b=subprocess.run(['ffmpeg','-v','error','-ss','6','-i','src.mp4','-frames:v','1','-vf','scale=1280:720','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    fr=face(b);ts=[1,4.5,8.3,14.2,19.5,23.3,27.5,31,33.6,38.9];S=Image.new('RGB',(1920,2700))
    for i,t in enumerate(ts):S.paste(A.frame(t,K,C,fr).resize((960,540)),((i%2)*960,(i//2)*540))
    S.save('prev.png');sys.exit()
D=END-T0
rd=subprocess.Popen(['ffmpeg','-v','error','-ss',str(T0),'-i','graded.mp4','-t',str(D),'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
wr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','25','-i','-','-ss',str(T0),'-t',str(D),'-i','src.mp4','-map','0:v','-map','1:a','-af',f'loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=out:st={D-.25:.2f}:d=0.25','-c:v','libx264','-crf','15','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-shortest',sys.argv[1]],stdin=subprocess.PIPE)
n=0
while True:
    b=rd.stdout.read(1280*720*3)
    if len(b)<1280*720*3:break
    t=T0+n/25;wr.stdin.write(A.frame(t,K,C,face(b)).tobytes());n+=1
wr.stdin.close();wr.wait();print('frames',n)
