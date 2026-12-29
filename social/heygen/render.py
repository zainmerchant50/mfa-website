import re,subprocess,numpy as np,onnxruntime as ort,sys
src_=open('comp.py').read().split("ims=[comp(")[0]   # masks, cafe background, comp()
exec(src_)
exec("def light"+open('comp.py').read().split("def light")[1].split("now=ims")[0])
fps=sys.argv[1]
rd=subprocess.Popen(['ffmpeg','-v','error','-i','src.mp4','-vf','colorchannelmixer=rr=1.009:gg=1.04:bb=1.102,eq=gamma=1.12:saturation=0.92','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
wr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r',fps,'-i','-','-i','src.mp4','-map','0:v','-map','1:a','-c:v','libx264','-preset','veryfast','-crf','14','-pix_fmt','yuv420p','-c:a','copy','graded.mp4'],stdin=subprocess.PIPE)
s=ort.InferenceSession('m/rvmr.onnx',providers=['CPUExecutionProvider'])
r=[np.zeros((1,1,1,1),'float32')]*4;n=0;first=True
bg=cafe
while True:
    b=rd.stdout.read(1280*720*3)
    if len(b)<1280*720*3: break
    x=(np.frombuffer(b,'uint8').reshape(720,1280,3).astype('float32')/255).transpose(2,0,1)[None]
    for _ in range(4 if first else 1):
        F,P,*r=s.run(None,{'src':x,'r1i':r[0],'r2i':r[1],'r3i':r[2],'r4i':r[3],'downsample_ratio':np.array([.5],'float32')})
    first=False
    a=np.clip((P[0,0][...,None].astype(float)-.06)/.9,0,1); f=F[0].transpose(1,2,0).astype(float)
    wr.stdin.write(np.asarray(light(comp(bg,'B'),1.11,1.03,1.06,(.992,1.0,1.012))).tobytes()); n+=1
    if n%50==0: print(n,flush=True)
wr.stdin.close();wr.wait();print('done',n,flush=True)
