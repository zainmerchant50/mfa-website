import subprocess,os
from fontTools.ttLib import TTFont
from PIL import Image,ImageDraw,ImageFont,ImageFilter
R='/home/claude/mfa-website/social/'
def ttf(n):
    o=f'{n}.ttf'
    if not os.path.exists(o):
        f=TTFont(R+f'fonts/{n}.woff2'); f.flavor=None; f.save(o)
    return o
SER=ttf('cormorant-garamond-latin-500-normal');SERI=ttf('cormorant-garamond-latin-500-italic');SB=ttf('inter-latin-600-normal');MD=ttf('inter-latin-500-normal')
F=lambda p,s:ImageFont.truetype(p,s)
GOLD=(222,184,106);WH=(245,246,248);MUT=(170,180,200);RED=(240,120,110);TEAL=(98,208,190)
W,H=1080,1920; X=84
PY,PH=760,682
T0=1.0; END=33.0
# background
bg=Image.new('RGB',(W,H));d=ImageDraw.Draw(bg)
for y in range(H):
    t=y/H; d.line([(0,y),(W,y)],fill=(int(12+14*(1-t)),int(20+20*(1-t)),int(42+34*(1-t))))
glow=Image.new('RGB',(W,H));ImageDraw.Draw(glow).ellipse([500,-250,1400,650],fill=(38,66,110))
bg=Image.blend(bg,Image.composite(glow,bg,Image.new('L',(W,H),255)).filter(ImageFilter.GaussianBlur(220)),.45)
d=ImageDraw.Draw(bg)
logo=Image.open(R+'assets/mfa-logo-white.png').convert('RGBA'); logo.thumbnail((92,92)); bg.paste(logo,(X,196),logo)
t='AI + YOUR BOOKS'; f=F(SB,26); d.text((W-X-d.textlength(t,f),224),t,font=f,fill=GOLD)
d.line([(X,308),(W-X,308)],fill=(120,104,70),width=2)
d.rectangle([0,PY-4,W,PY+PH+4],fill=GOLD)
f=F(MD,25); t='General information, not tax advice.'; d.text(((W-d.textlength(t,f))/2,1606),t,font=f,fill=MUT)
bg.save('bg.png')
ov=[]  # (file,start,end)
def layer(name,s,e,fn):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); fn(ImageDraw.Draw(im)); im.save(name+'.png'); ov.append((name+'.png',s,e))
def rich(d,y,parts,size,center=False):
    x=X
    w=sum(d.textlength(t,F(SERI if it else SER,size)) for t,it in parts)
    if center:x=(W-w)/2
    for t,it in parts:
        f=F(SERI if it else SER,size); d.text((x,y),t,font=f,fill=GOLD if it else WH); x+=d.textlength(t,f)
def kick(t,c=GOLD): return lambda d:d.text((X,344),t,font=F(SB,32),fill=c)
def row(i,t,c=TEAL,n=None):
    y=406+i*108
    def g(d):
        d.rounded_rectangle([X,y,W-X,y+90],18,fill=(30,44,76,255)); d.rectangle([X,y+14,X+6,y+76],fill=c)
        x=X+34
        if n: d.text((x,y+20),n,font=F(SB,42),fill=GOLD); x+=52
        d.text((x,y+23),t,font=F(SB,38),fill=WH)
    return g
def hook(d): rich(d,372,[('Can AI do your',0)],122); rich(d,506,[('bookkeeping?',1)],138)
layer('a',0,4.5,hook)
layer('b0',4.5,10.45,kick('AI IS GOOD AT THE FIRST PASS',TEAL))
layer('b1',6.4,10.45,row(0,'Sorting transactions')); layer('b2',7.7,10.45,row(1,'Reading receipts')); layer('b3',8.85,10.45,row(2,'Drafting payment reminders'))
layer('c0',10.45,18.65,kick('BUT IT CAN GUESS WRONG',RED))
layer('c1',12.2,18.65,row(0,'You move $2,000 to checking')); layer('c2',14.95,18.65,row(1,'AI books it as a sale',RED)); layer('c3',16.85,18.65,row(2,'Your profit looks too high',RED))
layer('d0',18.65,27.9,kick('CHECK THREE THINGS EVERY MONTH'))
layer('d1',20.6,27.9,row(0,'Anything uncategorized',GOLD,'1')); layer('d2',22.75,27.9,row(1,'Transfers counted as income',GOLD,'2')); layer('d3',25.1,27.9,row(2,'Bank balance matches books',GOLD,'3'))
def fin(d): rich(d,372,[('AI sorts.',0)],122); rich(d,506,[('You check.',1)],138); d.text((X,676),'mfa-advisory.com',font=F(SB,34),fill=MUT)
layer('e',27.9,99,fin)
caps=[(1.1,3.5,'Can AI do your small business bookkeeping?'),(3.6,4.5,'Part of it.'),(4.55,6.4,'AI is good at the first pass.'),(6.4,8.8,'It can sort transactions, read receipts,'),(8.8,10.45,'and draft payment reminders.'),(10.45,12.2,'But it can also guess wrong.'),(12.2,14.9,'Say you move $2,000 from savings to checking.'),(14.9,16.8,'If AI books that as a sale,'),(16.8,18.65,'your profit looks higher than it is.'),(18.65,20.55,'So check three things every month.'),(20.55,22.7,'One, anything uncategorized.'),(22.7,25.05,'Two, transfers counted as income.'),(25.05,27.9,'Three, does your bank balance match your books?'),(27.9,29.3,'Let AI do the sorting.'),(29.3,30.25,'You do the checking.'),(30.25,99,'Follow MFA for more on AI and your books.')]
def cap(t):
    def g(d):
        f=F(SB,42); ws=t.split(); L=['']
        for w in ws:
            c=(L[-1]+' '+w).strip()
            if d.textlength(c,f)>W-2*X: L.append(w)
            else: L[-1]=c
        if len(L)==2: # balance
            best=min(range(1,len(ws)),key=lambda i:abs(d.textlength(' '.join(ws[:i]),f)-d.textlength(' '.join(ws[i:]),f))); L=[' '.join(ws[:best]),' '.join(ws[best:])]
        y=1466 if len(L)==2 else 1492
        for l in L: d.text(((W-d.textlength(l,f))/2,y),l,font=f,fill=WH); y+=56
    return g
for i,(s,e,t) in enumerate(caps): layer(f'cap{i}',s if i else 0,e,cap(t))
def ai(d):
    f=F(SB,24);t='AI version of Zain'; w=d.textlength(t,f); d.rounded_rectangle([24,PY+22,24+w+36,PY+66],22,fill=(10,18,36,190)); d.text((42,PY+29),t,font=f,fill=WH)
layer('ai',0,99,ai)
D=END-T0
cmd=['ffmpeg','-v','error','-y','-ss',str(T0),'-t',str(D),'-i','fixed.mp4','-loop','1','-r','25','-t',str(D),'-i','bg.png']
for f,_,_ in ov: cmd+=['-loop','1','-r','25','-t',str(D),'-i',f]
fc=f'[0:v]crop=1140:720:90:0,scale=1080:{PH}:flags=lanczos,unsharp=5:5:0.3[v];[1:v][v]overlay=0:{PY}[b0];'
for i,(f,s,e) in enumerate(ov):
    s=max(0,s-T0); e=min(D+1,e-T0)
    cs='cap' in f or f=='ai.png' or s==0
    if cs: fc+=f"[b{i}][{i+2}:v]overlay=0:0:enable='between(t,{s:.2f},{e-0.02:.2f})'[b{i+1}];"
    else: fc+=f"[{i+2}:v]format=rgba,fade=in:st={s:.2f}:d=0.25:alpha=1[l{i}];[b{i}][l{i}]overlay=x=0:y='24*max(0,1-(t-{s:.2f})/0.25)':enable='between(t,{s:.2f},{e-0.02:.2f})'[b{i+1}];"
n=len(ov); fc+=f"[b{n}]drawbox=x=0:y=0:w=1:h=1,format=yuv420p[o];[0:a]loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=out:st={D-.3:.2f}:d=0.3[a]"
cmd+=['-filter_complex',fc,'-map','[o]','-map','[a]','-t',str(D),'-c:v','libx264','-preset','medium','-crf','20','-c:a','aac','-b:a','160k','-ar','48000','-movflags','+faststart','out.mp4']
subprocess.run(cmd,check=True)
