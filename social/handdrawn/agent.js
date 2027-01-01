// "Build an AI agent for your business" : music only, words are written on screen
const OWNER={skin:'#b97f55',shirt:GOLD,pants:INK};
const floor=()=>ink('M40 1300C300 1292 700 1306 1040 1298');
const sheet=(w,h)=>{X.fillStyle='rgba(60,45,20,.16)';X.fillRect(-w/2+12,-h/2+14,w,h);ink(R(-w/2,-h/2,w,h),{fill:WHITE,off:0,w:6,j:1.6})};
const tick=(x,y,t0,s=1)=>ink(`M${x-26*s} ${y}L${x-6*s} ${y+22*s}L${x+34*s} ${y-34*s}`,{p:pr(t0,.3),col:GREEN,w:13});
const step=(n,a,b,t)=>{const q=back(pr(t,.3));if(q>0)at(140,330,q,0,()=>{ink(EL(0,0,62,62),{fill:GOLD,off:3});txt(n,0,30,88)});wr(a,225,330,a.length>19?84:96,t+.1,.5,{al:'left'});if(b)wr(b,225,425,64,t+.7,.5,{al:'left',col:'#5b6474'})};
const LINES=['Read the bank file','Sort every row','Show me the total','Not sure? Ask me'];
const S=[
{s:0,x:0,y:0,f(){
 txt('Build an AI agent',540,330,142,{r:-.02});txt('for your business',540,465,142,{r:-.02});ink('M210 505C400 484 700 492 880 480',{col:GOLD,w:14,p:pr(1.2,.6)});
 wr('No code',540,600,100,2,.4,{r:-.03,col:RED});
 X.save();X.translate(0,90);at(540,1330,1.16,0,()=>person({...OWNER,look:Math.sin(T*1.6),mouth:'flat',brow:8,legs:0,L:[-120,-262+Math.sin(T*5)*10],Le:[-150,-330],Rh:[120,-262-Math.sin(T*5)*10],Re:[150,-330]}));
 ink('M150 1230L160 1380M930 1230L920 1380',{w:26,col:'#a9835a'});ink('M40 1122C300 1112 780 1118 1040 1124L1040 1230L40 1230Z',{fill:'#c9a47a'});
 for(let i=0;i<7;i++){const p=out(pr(.3+i*.16,.35));at(210+nz(i,4)*14,1110-i*26-(1-p)*420,1,nz(i,8)*.09,()=>p>0&&ink(R(-120,-14,240,26),{fill:i%2?WHITE:'#e9e2d0',off:0,w:5,j:1}));}
 for(let i=0;i<5;i++){const p=out(pr(.5+i*.16,.35));at(870+nz(i,14)*14,1110-i*26-(1-p)*420,1,nz(i,18)*.09,()=>p>0&&ink(R(-120,-14,240,26),{fill:i%2?'#e9e2d0':WHITE,off:0,w:5,j:1}));}X.restore();
}},
{s:3.6,x:1500,y:60,f(){
 step('1','Pick one weekly job','Not the whole business',3.9);
 [['Receipts',300,690,-.05],['Invoices',780,760,.05],['Emails',320,1040,.04],['Payroll',790,1110,-.04]].forEach(([n,x,y,r],i)=>{const q=back(pr(4.5+i*.22,.35));if(q>0)at(x,y,q*(i?1:1+.06*pr(6,.3)),r,()=>{X.globalAlpha*=i?1-.55*pr(6,.4):1;sheet(370,230);txt(n,0,22,86)})});
 circ(300,690,200,120,5.95);
}},
{s:7.5,x:1500,y:1900,f(){
 step('2','Write it like a note','to a new hire on day one',7.8);
 at(560,900,1,-.015,()=>{sheet(800,640);LINES.forEach((l,i)=>{txt(i+1+'.',-340,-180+i*130,80,{a:pr(8.9+i*.75,.1),al:'left'});wr(l,-260,-180+i*130,80,8.95+i*.75,.6,{al:'left',col:i==3?RED:'#2b4c9b'})});});
 const k=cl((T-8.95)/3),i=Math.min(3,Math.floor(k*4)),u=cl((T-8.95-i*.75)/.6);
 if(T>8.9&&T<12)at(330+u*430,720+i*130,1,.5,()=>{ink('M0 0L16 -40L120 -230L160 -208L54 -20Z',{fill:GOLD,w:6});hand(90,-110,OWNER.skin)});
 wr('Paste it into Claude or ChatGPT',540,1330,76,11.9,.6);
}},
{s:13.2,x:0,y:1900,f(){
 step('3','Show a finished one','so it knows what good is',13.2);
 at(540,900,1,.015,()=>{sheet(760,640);X.fillStyle=INK;X.fillRect(-377,-317,754,92);txt('November',0,-250,72,{col:WHITE});
  [['Sales','7,893'],['Costs','2,857'],['Profit','5,036']].forEach(([a,b],i)=>{const y=-120+i*130;wr(a,-320,y,84,13.9+i*.4,.3,{al:'left'});X.save();txt(b,320,y,84,{al:'right',a:pr(14.1+i*.4,.2),col:'#2b4c9b'});X.restore();ink(`M-340 ${y+34}L340 ${y+36}`,{w:4,j:1})});});
 tick(880,1130,15.6,1.9);
}},
{s:16.6,x:0,y:3800,f(){
 step('4','Set hard limits',null,16.9);
 [['Never pay',17.5],['Never send',18.2],['Never guess',18.9]].forEach(([l,t],i)=>{const q=back(pr(t,.3));if(q>0)at(660,610+i*210,q,(i%2?1:-1)*.02,()=>{ink(R(-290,-92,580,160),{fill:WHITE,off:4,col:RED,w:10});txt(l,0,26,100,{col:RED})})});
 at(200,1310,1.06,0,()=>person({...OWNER,look:1,mouth:'flat',L:[-104,-236],Rh:[150,-430+Math.sin(T*6)*6],Re:[150,-330]}));floor();
}},
{s:20.4,x:1500,y:3800,f(){
 step('5','Test it on last month','You already know the answer',20.7);
 at(290,830,1,-.03,()=>{sheet(400,420);txt('My books',0,-110,76);txt('5,036',0,60,120,{col:'#2b4c9b'})});
 const q=back(pr(21.9,.35));if(q>0)at(790,830,q,.03,()=>{sheet(400,420);txt('The agent',0,-110,76);txt('5,036',0,60,120,{col:'#2b4c9b'})});
 wr('=',540,870,170,22.5,.2);tick(540,1120,22.9,2.2);
 wr('No match? Fix the note, run again',540,1290,68,23.5,.6);
}},
{s:25.3,x:3000,y:3800,f(){
 wr('You check.',540,360,150,25.6,.4,{r:-.02});wr('It does the typing.',540,505,112,26.2,.6,{r:-.02});
 at(560,1300,1.18,0,()=>{person({...OWNER,look:-.6,L:[-150,-300],Le:[-150,-300],Rh:[112,-236]});at(-190,-330,.62,-.06,()=>{sheet(300,380);for(let i=0;i<4;i++)ink(`M-110 ${-110+i*64}L70 ${-110+i*64}`,{w:7,j:1});tick(40,110,27,1.6)})});floor();
 wr('Save this for Monday',540,1420,84,27.6,.5,{col:RED});
}}];
// paper: warm, a little uneven, no pattern
const PG=document.createElement('canvas');PG.width=1080;PG.height=1920;{const g=PG.getContext('2d'),d=g.createImageData(1080,1920);for(let i=0;i<1080*1920;i++){const x=i%1080,y=(i/1080)|0,m=nz(x/170,2)*nz(y/210,5)*3.5,f=(rnd(i*.013)+rnd(i*.0271)-1)*6;d.data[i*4]=244+m+f;d.data[i*4+1]=237+m+f;d.data[i*4+2]=223+m+f;d.data[i*4+3]=255}g.putImageData(d,0,0)}
const LG=new Image();LG.src='logo.png';
function cam(){let i=0;S.forEach((s,k)=>{if(T>=s.s)i=k});const c=S[i];if(!i)return[c.x,c.y,i,1];const p=S[i-1],u=ez(cl((T-c.s)/.55));return[p.x+(c.x-p.x)*u,p.y+(c.y-p.y)*u,i,u]}
window.draw=t=>{T=t;BO=Math.floor(t*7)%4;X.setTransform(1,0,0,1,0,0);X.globalAlpha=1;const[cx,cy,i,u]=cam();X.drawImage(PG,0,0);X.save();const z=1+.015*Math.sin(t*.55);X.translate(540,900);X.scale(z,z);X.translate(-540,-900);X.translate(-cx,-cy+70);
 for(const k of u<1?[i-1,i]:[i]){X.save();X.translate(S[k].x,S[k].y);S[k].f();X.restore()}X.restore();X.save();X.filter='brightness(0)';X.globalAlpha=.75;X.drawImage(LG,56,120,72,72*LG.height/LG.width);X.restore()};
window.ready=Promise.all([document.fonts.load('72px PH'),document.fonts.load('72px CB'),document.fonts.load('600 20px IN'),LG.decode()]);
