import subprocess,sys
from PIL import Image,ImageDraw,ImageFont
P='/home/claude/heygen/'
SER,SERI,SB=[P+x+'.ttf' for x in('cormorant-garamond-latin-500-normal','cormorant-garamond-latin-500-italic','inter-latin-600-normal')]
F=lambda p,s:ImageFont.truetype(p,s)
GOLD=(222,184,106);WH=(245,246,248);NAVY=(12,22,46,232);MUT=(190,198,214)
W,H=1080,1920;T0=.95;END=35.75;ov=[]
def layer(n,s,e,fn,fade=True):
    im=Image.new('RGBA',(W,H),(0,0,0,0));fn(ImageDraw.Draw(im));im.save(n+'.png');ov.append((n+'.png',s,e,fade))
X0,X1,Y0,Y1=60,W-60,1236,1446
def card(kick,parts,size=84):
    def g(d):
        d.rounded_rectangle([X0,Y0,X1,Y1],22,fill=NAVY);d.rectangle([X0,Y0+26,X0+7,Y1-26],fill=GOLD)
        d.text((X0+44,Y0+24),kick,font=F(SB,29),fill=GOLD)
        w=sum(d.textlength(t,F(SERI if i else SER,size),features=['lnum']) for t,i in parts); assert w<X1-X0-80,(parts,w)
        x=X0+44
        for t,i in parts:
            f=F(SERI if i else SER,size);d.text((x,Y0+78),t,font=f,fill=GOLD if i else WH,features=['lnum']);x+=d.textlength(t,f,features=['lnum'])
    return g
S=[('1099-NEC VS 1099-MISC',[('1099-NEC or ',0),('1099-MISC?',1)],0,9.8),
('CONTRACTOR, $2,000+ FOR SERVICES',[('Generally a ',0),('1099-NEC',1)],9.8,17.0),
('LANDLORD, $2,000+ IN RENT',[('Generally a ',0),('1099-MISC',1)],17.0,22.9),
('PAID BY CREDIT CARD',[('Card company ',0),('reports it',1)],22.9,26.5),
('PAID A CORPORATION',[('Mostly ',0),('not needed',1)],26.5,29.2),
('1099-NEC DUE DATE',[('Feb 1, 2027. ',0),('Get W-9s now',1)],29.2,99)]
for i,(k,p,s,e) in enumerate(S): layer(f's{i}',s,e,card(k,p))
caps=[(0,2.95,'1099-NEC'),(2.95,5.1,'or 1099-MISC?'),(5.1,8.1,'If you paid a contractor and a landlord in 2026,'),(8.1,9.8,'that can be two different forms.'),(9.8,13.3,'Paid a contractor $2,000 or more for services?'),(13.3,17.0,"That's generally a 1099-NEC."),(17.0,19.0,'Paid $2,000 or more in rent,'),(19.0,20.3,'straight to the landlord?'),(20.3,22.9,"That's generally a 1099-MISC."),(22.9,24.15,'Paid by credit card?'),(24.15,26.5,'The card company reports that, not you.'),(26.5,29.2,"And most payments to corporations don't count."),(29.2,33.9,'Your 1099-NECs are due February 1st, 2027.'),(33.9,99,'So get those W-9s now.')]
def cap(t):
    def g(d):
        f=F(SB,44);ws=t.split();L=[t]
        if d.textlength(t,f)>W-190:
            b=min(range(1,len(ws)),key=lambda i:abs(d.textlength(' '.join(ws[:i]),f)-d.textlength(' '.join(ws[i:]),f)));L=[' '.join(ws[:b]),' '.join(ws[b:])]
        y=1472
        for l in L: d.text(((W-d.textlength(l,f))/2,y),l,font=f,fill=WH,stroke_width=5,stroke_fill=(8,14,30));y+=58
    return g
for i,(s,e,t) in enumerate(caps): layer(f'c{i}',s,e,cap(t),False)
def tag(d):
    f=F(SB,24);t='AI version of Zain';w=d.textlength(t,f);d.rounded_rectangle([X0,1178,X0+w+36,1222],22,fill=NAVY);d.text((X0+18,1185),t,font=f,fill=WH)
    f=F(SB,24);t='General information, not tax advice';w=d.textlength(t,f);d.text(((W-w)/2,1606),t,font=f,fill=WH,stroke_width=3,stroke_fill=(8,14,30))
layer('tag',0,99,tag,False)
D=END-T0;src=sys.argv[1]
cmd=['ffmpeg','-v','error','-y','-ss',str(T0),'-t',str(D),'-i',src]
for f,*_ in ov: cmd+=['-loop','1','-r','25','-t',str(D),'-i',f]
fc='';prev='0:v'
for i,(f,s,e,fd) in enumerate(ov):
    s=max(0,s-T0);e=min(D+1,e-T0);en=f"enable='between(t,{s:.2f},{e-.02:.2f})'"
    if fd and s>0: fc+=f"[{i+1}:v]format=rgba,fade=in:st={s:.2f}:d=0.2:alpha=1[l{i}];[{prev}][l{i}]overlay=0:0:{en}[b{i}];"
    else: fc+=f"[{prev}][{i+1}:v]overlay=0:0:{en}[b{i}];"
    prev=f'b{i}'
fc+=f"[{prev}]format=yuv420p[o];[0:a]loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=out:st={D-.25:.2f}:d=0.25[a]"
subprocess.run(cmd+['-filter_complex',fc,'-map','[o]','-map','[a]','-t',str(D),'-c:v','libx264','-preset','medium','-crf','20','-c:a','aac','-b:a','160k','-ar','48000','-movflags','+faststart',sys.argv[2]],check=True)
