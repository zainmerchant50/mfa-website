import subprocess,numpy as np,onnxruntime as ort,time,cv2,sys
W,H=1280,720; w,h=768,432; TEST=len(sys.argv)>1
vf='colorchannelmixer=rr=1.009:gg=1.04:bb=1.102,eq=gamma=1.12:saturation=0.92,scale=1280:720:flags=lanczos'
def frames(extra=''):
    p=subprocess.Popen(['ffmpeg','-v','error','-i','src.mp4','-vf',vf+extra,'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
    while True:
        b=p.stdout.read(W*H*3)
        if len(b)<W*H*3: return
        yield np.frombuffer(b,'uint8').reshape(H,W,3)
s=ort.InferenceSession('/home/claude/heygen/m/rvmr.onnx',providers=['CPUExecutionProvider'])
def matte():
    r=[np.zeros((1,1,1,1),'float32')]*4
    def f(im,k=1):
        nonlocal r
        x=(cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA).astype('float32')/255).transpose(2,0,1)[None]
        for _ in range(k): F,P,*r=s.run(None,{'src':x,'r1i':r[0],'r2i':r[1],'r3i':r[2],'r4i':r[3],'downsample_ratio':np.array([.5],'float32')})
        return P[0,0]
    return f
B=lambda x,q:cv2.GaussianBlur(x,(0,0),q)
# background plate: average the cafe where he is not, over sampled frames
acc=np.zeros((h,w,3),'float32');wt=np.zeros((h,w,1),'float32');m=matte()
for i,im in enumerate(frames(',select=not(mod(n\\,45))' )):
    a=m(im,3); k=(cv2.dilate(a,np.ones((15,15)))<.03).astype('float32')[...,None]
    acc+=cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA).astype('float32')/255*k; wt+=k
src=acc/np.maximum(wt,1); k=(wt>0).astype('float32'); fill=src*k; known=k.copy()
for q in (6,15,35,75,160):
    n=B(src*k,q);d=B(k[...,0],q)[...,None]; e=np.where(d>.02,n/np.maximum(d,1e-6),0); add=(known<.5)&(d>.02); fill=np.where(add,e,fill); known=np.maximum(known,add)
c=B((fill**2.2).astype('float32'),11)**(1/2.2); g=c.mean(-1,keepdims=True); c=(g+(c-g)*.62)*np.array([.97,.99,1.03],'float32')*.97
bg=cv2.resize(c.astype('float32'),(W,H),interpolation=cv2.INTER_CUBIC)
WB=np.array([.992,1,1.012],'float32')*1.03; LW=np.array([.299,.587,.114],'float32'); FT=np.array([.985,1,1.02],'float32')
rng=np.random.default_rng(3); noise=[rng.normal(0,.006,(H,W,1)).astype('float32') for _ in range(4)]
def light(c):
    c=c*WB; c=np.where(c>.8,.8+(1-np.exp(-(c-.8)/.2))*.2,c); c=np.clip(c,0,1)**(1/1.11); l=(c@LW)[...,None]
    return np.clip(l+(c-l)*1.06,0,1)
wr=None
if not TEST: wr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','25','-i','-','-i','src.mp4','-map','0:v','-map','1:a','-c:v','libx264','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-c:a','copy','graded.mp4'],stdin=subprocess.PIPE)
m=matte();t=time.time()
for i,im in enumerate(frames()):
    a=m(im,4 if i==0 else 1); a=np.clip((cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC)-.12)/.82,0,1)[...,None]
    f=im.astype('float32')/255*FT
    # remove cafe colour spill on soft edges
    if True:
        edge=(a>0)&(a<.98); est=(f-(1-a)*0.0); f=np.where(edge,np.minimum(f,f*a+ (f.mean(-1,keepdims=True)*.75)*(1-a)),f)
    o=(light(f*a+bg*(1-a)+noise[i%4])*255).astype('uint8')
    if TEST:
        if i in (0,20): cv2.imwrite(f't{i}.png',np.hstack([im,o])[...,::-1])
        if i==20: print('per frame',(time.time()-t)/21); break
    else: wr.stdin.write(o.tobytes())
if wr: wr.stdin.close();wr.wait();print('done',i+1)
