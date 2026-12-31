import anim as A
from PIL import Image
K=dict(nec=.2,misc=2,two=4.2,forms=7.2,con=8.9,cn=12.4,lan=16.1,lm=19.4,card=22,cc=23.2,ny=24.7,corp=25.6,due=28.3,w9=33)
f=Image.open('../mid.png').convert('RGB').crop((107,0,1173,720)).resize((1032,696))
ts=[1,3.3,6,8.2,10,13,19,21,25.2,27.8,29.2,34.2]
S=Image.new('RGB',(6*360,2*640))
for i,t in enumerate(ts):S.paste(A.frame(t,K,[(0,99,'If you paid a contractor and a landlord in 2026,')],f).resize((360,640)),((i%6)*360,(i//6)*640))
S.save('prev.png')
