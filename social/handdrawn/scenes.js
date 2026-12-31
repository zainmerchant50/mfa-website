const K={misc:2.44,two:5.0,forms:8.0,con:9.75,cn:13.95,lan:17.0,lm:20.95,card:22.88,cc:24.15,corp:26.45,due:29.2,feb:31.3,w9:33.85};
const W=`1099-NEC@1.06 or@2.44 1099-MISC?@2.94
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
So@33.95 get@34.08 those@34.23 W-9s@34.42 now.@35.14`.split('\n').map(l=>l.split(' ').map(x=>{const i=x.lastIndexOf('@');return[x.slice(0,i),+x.slice(i+1)]}));
const PAINTER={skin:'#c98f62',shirt:WHITE,pants:'#d9d2c2',hat:'cap',beard:1,hair:'#3a2a22'},LORD={skin:'#e2b48e',shirt:'#8a5a6a',pants:INK,bun:1,hair:'#6d4a34',glasses:1},OWNER={skin:'#b97f55',shirt:GOLD,pants:INK};
function house(p){ink('M-190 0L-190 -260L190 -260L190 0Z',{fill:BRICK,p});ink('M-236 -250L0 -440L236 -250Z',{fill:'#5a6b80',p});ink('M-40 0L-40 -150C-30 -176 40 -176 46 -150L46 0Z',{fill:INK,p,off:0});for(const x of[-118,118]){ink(R(x-38,-200,76,84),{fill:'#ffe3a0',p,off:0});ink(`M${x} -200L${x} -116M${x-38} -158L${x+38} -158`,{w:4,p,j:1})}ink('M110 -350L110 -424L156 -424L156 -312',{fill:BRICK,p,off:0});ink('M24 -76L25 -75',{w:12,col:GOLD,p})}
const S=[
{s:0,x:0,y:0,f(){ // which form
 const lk=T<2.3?-1:T<3.9?1:Math.sin(T*3);
 txt('1099-NEC or',540,330,150,{r:-.025});txt('1099-MISC?',560,470,150,{r:-.025});ink('M300 505C480 482 700 490 850 478',{col:GOLD,w:14,p:pr(1.2,.6)});
 const l=T<2.3?Math.sin(T*5)*14:0,r=T>=2.5&&T<4.3?Math.sin(T*5)*14:0;
 at(540,1290,1.12,0,()=>{person({...OWNER,look:lk,mouth:'flat',brow:9,L:[-125,-272+l],Le:[-150,-330],Rh:[125,-272+r],Re:[150,-330],legs:0})});
 at(262,890+l,.82,-.1+l*.002,()=>form('NEC'));at(818,890+r,.82,.1+r*.002,()=>form('MISC'));
 at(400,985+l,1,0,()=>hand(0,0,OWNER.skin));at(680,985+r,1,0,()=>hand(0,0,OWNER.skin));
 ink('M150 1190L160 1290M930 1190L920 1290',{w:26,col:'#a9835a'});ink('M40 1082C300 1072 780 1078 1040 1084L1040 1190L40 1190Z',{fill:'#c9a47a'});
}},
{s:4.75,x:1500,y:80,f(){ // two people
 wr('Contractor',290,420,96,5.5,.5,{r:-.03});wr('Landlord',800,420,96,6.35,.5,{r:.02});
 const h=Math.sin(T*6)*10;
 at(270,1240,1.12,0,()=>{limb([150,-300],[190,-330],[170,-470],'#9b8f7a',10);ink(R(110,-540,130,56),{fill:GOLD});person({...PAINTER,look:.5,Rh:[158,-330+h*.4],Re:[130,-300],L:[-108,-236]})});
 at(790,1240,1.12,0,()=>{person({...LORD,look:-.5,Rh:[150,-420+h],Re:[150,-320],L:[-100,-236]});at(158,-470+h,1,h*.02,()=>{ink(EL(0,0,22,22),{col:GOLD,w:9});ink('M4 22L14 92M12 74L34 70M9 56L28 52',{col:GOLD,w:10})})});
 ink('M40 1246C300 1238 700 1250 1040 1242',{p:pr(4.9,.6)});
 const b=(x0,x1,s)=>{const p=ez(pr(s,.6));if(p>0&&p<1.01)at(540+(x1-540)*p,1330-420*p+Math.sin(p*3.14)*-120,.9,(1-p)*.8*(x1<540?-1:1),()=>bill())};b(300,250,7);b(0,830,7.35);
}},
{s:9.45,x:1500,y:1900,f(){ // contractor
 const p=ez(cl((T-9.8)/3.2)),st=Math.sin(T*3.4)*(1-cl((T-13.1)/.4));
 X.save();X.beginPath();X.moveTo(70,250);const yE=1235,px=395+245*p,xE=px-215;X.fillStyle='#e9b75a';X.globalAlpha=.95;X.beginPath();X.moveTo(70,570);for(let y=570;y<=1230;y+=30)X.lineTo(Math.max(74,xE+nz(y/60,3)*22),y);X.lineTo(70,1230);X.closePath();X.fill();X.restore();
 ink('M60 564C300 556 420 568 700 560',{w:6});ink('M40 1240C300 1232 700 1246 1040 1238');
 const ry=-478+st*42,rx=-10;
 at(860,1236,1.18,0,()=>ink('M0 0L10 -60L100 -60L112 0Z',{fill:'#e9b75a',off:0}));at(px,1236,1.18,0,()=>{limb([-150,-310+st*30],[-165,-380+st*36],[-190,ry+20],'#9b8f7a',12);ink(R(-250,ry-34,116,56),{fill:'#e9b75a'});person({...PAINTER,look:-1,L:[-150,-322+st*30],Le:[-150,-290+st*14],Rh:[112,-236]})});
 const q=back(pr(10.7,.35));if(q>0)at(400,400,q,-.03,()=>{txt('$2,000',0,0,190,{});});
 wr('or more, for services',470,500,66,11.75,.6,{r:-.02});
 const f=out(pr(13.35,.45));if(f>0)at(330,1500-560*f,.98,-.06,()=>{form('NEC',{amt:1,t:14.3,names:['Your business','The painter']})});if(f>0)at(330,940,1,-.06,()=>circ(-72,-160,150,48,14.75));
}},
{s:16.75,x:3000,y:1900,f(){ // landlord
 ink('M40 1240C300 1232 700 1246 1040 1238');at(700,1240,1.35,0,()=>house(1));
 const h=Math.sin(T*5)*8;at(285,1240,1.12,0,()=>{person({...LORD,look:.4,Rh:[128,-300+h],Re:[140,-330],L:[-100,-236]});at(138,-318+h,.62,.1,()=>bill())});
 const q=back(pr(17.25,.35));if(q>0)at(420,400,q,-.03,()=>txt('$2,000 rent',0,0,160));
 wr('paid straight to the landlord',450,500,62,18.95,.7,{r:-.02});
 const f=out(pr(20.3,.45));if(f>0)at(740,1560-640*f,.98,.05,()=>form('MISC',{amt:1,t:21.2,names:['Your business','The landlord']}));if(f>0)at(740,920,1,.05,()=>circ(-62,-160,160,48,21.6));
}},
{s:22.62,x:3000,y:3800,f(){ // card
 wr('Paid by card?',540,400,150,22.9,.5,{r:-.02});
 const d=ez(pr(23.2,.45));
 at(800,1240,1.12,0,()=>person({...OWNER,look:-1,L:[-196-60*(1-d)*0,-318-60*(1-d)],Le:[-170,-300],Rh:[108,-236],legs:1}));
 at(345,965,1.05,0,()=>{ink('M-120 -150C-116 -176 116 -176 120 -150L128 200C120 226 -120 226 -128 200Z',{fill:'#5a6b80'});ink(R(-92,-128,184,96),{fill:'#dfe8d4',off:0,w:5});txt(T>23.75?'Paid':'Tap card',0,-66,44,{});for(let i=0;i<9;i++)ink(R(-88+(i%3)*64,2+Math.floor(i/3)*56,48,40),{fill:WHITE,off:0,w:4,j:1})});
 at(425+20*(1-d),705-30*(1-d),.95,-.22+.1*(1-d),()=>{ink('M-150 -80C-150 -96 -140 -96 -130 -96L140 -96C150 -96 152 -90 152 -80L152 82C152 94 146 96 136 96L-134 96C-146 96 -150 92 -150 82Z',{fill:BLUE});X.fillStyle=INK;X.fillRect(-145,-62,296,34);ink(R(-118,0,48,38),{fill:GOLD,off:0,w:4});txt('4417',90,70,40,{})});
 const f=out(pr(24.1,.4));ink('M40 1180C300 1172 700 1186 1040 1178L1040 1266L40 1266Z',{fill:'#c9a47a'});if(f>0)at(800,1700-770*f,.92,.07,()=>{form('NEC');cross(150,25.65)});
 wr('The card company reports it',540,510,66,24.75,.6,{r:-.02});
}},
{s:26.2,x:1500,y:3800,f(){ // corporations
 at(330,1240,1.2,0,()=>{ink('M-170 0L-170 -560L170 -560L170 0Z',{fill:'#8fa0b3'});for(let r=0;r<5;r++)for(let c=0;c<3;c++)ink(R(-130+c*96,-520+r*88,60,56),{fill:(r*3+c+Math.floor(T*1.5))%4?'#ffe3a0':'#5a6b80',off:0,w:4,j:1});ink(R(-44,-74,88,74),{fill:INK,off:0});});
 at(330,540,1,-.03,()=>{ink(R(-170,-60,340,92),{fill:WHITE});txt('Acme, Inc.',0,6,72)});
 ink('M40 1246C300 1238 700 1250 1040 1242');
 at(770,900,.92,.05,()=>{form('NEC');cross(150,28.2)});wr('Most corporations:',560,330,96,26.6,.5,{r:-.02});wr('no 1099',800,430,96,28.3,.3,{r:-.02,col:RED});
 wr('Lawyers are an exception',770,1200,50,28.5,.4);
}},
{s:28.95,x:1500,y:5700,f(){ // calendar
 wr('1099-NEC due date',540,350,124,29.35,.6,{r:-.02});
 const feb=T>30.55;at(540,870,1.25,-.02,()=>{X.fillStyle='rgba(60,45,20,.16)';X.fillRect(-286,-262,600,590);
  const page=(m,off,n,b)=>{ink(R(-300,-280,600,590),{fill:WHITE,off:0});X.fillStyle=b;X.fillRect(-297,-277,594,112);txt(m,0,-196,86,{col:WHITE});'SMTWTFS'.split('').forEach((c,i)=>txt(c,-246+i*82,-112,42,{f:'PH',col:'#8a8371'}));for(let i=1;i<=n;i++){const k=i+off-1;txt(''+i,-246+(k%7)*82,-44+Math.floor(k/7)*68,48,{f:'PH'})}};
  page('February 2027',1,28,INK);
  const u=ez(cl((T-30.3)/.55));if(u<1){X.save();X.translate(0,-280);X.transform(1,0,-u*.5,1-u*1.25,0,0);X.translate(0,280);X.globalAlpha=1-cl((u-.8)*5);page('January 2027',5,31,'#5a6b80');X.restore()}
  for(const x of[-180,0,180])ink(`M${x} -300C${x-16} -330 ${x+16} -330 ${x+4} -262`,{w:9});
  circ(-164,-60,40,34,31.7,RED,10)});
}},
{s:33.6,x:3000,y:5700,f(){ // W-9
 wr('Ask for the W-9 now',540,350,128,33.95,.5,{r:-.02});
 ink('M40 1240C300 1232 700 1246 1040 1238');
 at(790,1240,1.12,0,()=>{person({...PAINTER,look:-1,mouth:'smile',L:[-190,-330+Math.sin(T*5)*6],Le:[-150,-280],Rh:[108,-236]})});
 at(255,1240,1.12,0,()=>{person({...OWNER,look:1,L:[-104,-236],Rh:[168,-320],Re:[150,-280]})});
 const f=ez(pr(34.3,.6));at(560-40*f,900-20*Math.sin(f*3.14),.62,-.05,()=>form('W-9'));
 at(560-170*f+20,930,1,0,()=>f>.9&&hand(0,0,OWNER.skin));
}}];
// paper: warm, a little uneven, no pattern
const PG=document.createElement('canvas');PG.width=1080;PG.height=1920;{const g=PG.getContext('2d'),d=g.createImageData(1080,1920);for(let i=0;i<1080*1920;i++){const x=i%1080,y=(i/1080)|0,m=nz(x/170,2)*nz(y/210,5)*3.5,f=(rnd(i*.013)+rnd(i*.0271)-1)*6;d.data[i*4]=244+m+f;d.data[i*4+1]=237+m+f;d.data[i*4+2]=223+m+f;d.data[i*4+3]=255}g.putImageData(d,0,0)}
const LG=new Image();LG.src='logo.png';
function subs(){let i=0;W.forEach((c,k)=>{if(T>=c[0][1]-.1)i=k});const c=W[i];X.font='72px PH';const sp=20,m=w=>X.measureText(w).width,wd=q=>q.reduce((a,[w])=>a+m(w)+sp,-sp);let L=[c];if(wd(c)>900){let b=1,bd=1e9;for(let k=1;k<c.length;k++){const e=Math.abs(wd(c.slice(0,k))-wd(c.slice(k)));if(e<bd){bd=e;b=k}}L=[c.slice(0,b),c.slice(b)]}
 let cur=null;c.forEach(([,s])=>{if(T>=s-.04)cur=s});const y0=1440-(L.length-1)*0;const bw=Math.max(...L.map(wd))+70,bh=88*L.length+30;X.save();X.fillStyle=PAPER;X.globalAlpha=.94;X.fillRect(540-bw/2,y0-78,bw,bh);X.restore();
 L.forEach((l,n)=>{let x=540-wd(l)/2,y=y0+n*88;l.forEach(([w,s])=>{const ww=m(w);if(s===cur){X.save();X.fillStyle=GOLD;X.globalAlpha=.55;X.translate(x-8,y-44);X.rotate(-.012);X.fillRect(0,0,(ww+16)*cl((T-s+.04)/.12),50);X.restore()}X.fillStyle=INK;X.textAlign='left';X.font='72px PH';X.fillText(w,x,y);x+=ww+sp})})}
function cam(){let i=0;S.forEach((s,k)=>{if(T>=s.s)i=k});const c=S[i];if(!i)return[c.x,c.y,i,1];const p=S[i-1],u=ez(cl((T-c.s)/.55));return[p.x+(c.x-p.x)*u,p.y+(c.y-p.y)*u,i,u]}
window.draw=t=>{T=t;BO=Math.floor(t*7)%4;X.setTransform(1,0,0,1,0,0);X.globalAlpha=1;const[cx,cy,i,u]=cam();X.drawImage(PG,0,0);
 X.save();const z=1+.02*Math.sin(t*.55);X.translate(540,900);X.scale(z,z);X.translate(-540,-900);X.translate(-cx,-cy);
 for(const k of u<1?[i-1,i]:[i]){X.save();X.translate(S[k].x,S[k].y);S[k].f();X.restore()}X.restore();
 subs();X.save();X.filter='brightness(0)';X.globalAlpha=.75;X.drawImage(LG,56,120,72,72*LG.height/LG.width);X.restore();X.font='30px PH';X.textAlign='center';X.fillStyle='#7d7666';X.fillText('General information, not tax advice',540,1610)};
window.ready=Promise.all([document.fonts.load('72px PH'),document.fonts.load('72px CB'),document.fonts.load('600 20px IN'),LG.decode()]);
