import subprocess,numpy as np
from scipy.ndimage import binary_dilation,gaussian_filter
N=1280*720*3
rd=subprocess.Popen(['ffmpeg','-v','error','-i','graded.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
wr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','25','-i','-','-i','graded.mp4','-map','0:v','-map','1:a','-c:v','libx264','-preset','veryfast','-crf','14','-pix_fmt','yuv420p','-c:a','copy','fixed.mp4'],stdin=subprocess.PIPE)
y0,y1,x0,x1=55,102,462,508;n=c=0;worst=(0,0)
while True:
    b=rd.stdout.read(N)
    if len(b)<N: break
    im=np.frombuffer(b,'uint8').reshape(720,1280,3).copy(); p=im[y0:y1,x0:x1].astype(float)
    r,g,bl=p[...,0],p[...,1],p[...,2]
    m=(np.minimum(r,g)-bl>28)&(g>95)&(r-g<45)
    if m.sum()>3:
        c+=1; worst=max(worst,(int(m.sum()),n)); k=gaussian_filter(binary_dilation(m,iterations=2).astype(float),1)[...,None]
        ref=im[y0:y1,x0-40:x0-20].reshape(-1,3).mean(0); lum=np.minimum(p.mean(-1,keepdims=True),ref.mean())/ref.mean()
        im[y0:y1,x0:x1]=np.clip(p*(1-k)+ref*lum*k,0,255)
    wr.stdin.write(im.tobytes()); n+=1
wr.stdin.close();wr.wait();print(n,'frames',c,'fixed; worst',worst)
