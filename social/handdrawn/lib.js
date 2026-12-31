const cv=document.getElementById('c'),X=cv.getContext('2d');
const INK='#22304a',PAPER='#f4eddf',GOLD='#e0a93b',RED='#c8432f',BLUE='#7fa3b8',GREEN='#7d9a6b',WHITE='#fffdf7',BRICK='#c9785a';
let T=0,BO=0;
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ez=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,out=x=>1-Math.pow(1-x,3);
const pr=(s,d=.4)=>cl((T-s)/d),back=x=>x<=0?0:x>=1?1:1+2.2*Math.pow(x-1,3)+1.2*Math.pow(x-1,2);
const rnd=n=>{let s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const nz=(x,s)=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return (rnd(i+s*57)*(1-u)+rnd(i+1+s*57)*u)*2-1};
const PC={};function pts(d){if(!PC[d]){const e=document.createElementNS('http://www.w3.org/2000/svg','path');e.setAttribute('d',d);const L=e.getTotalLength(),n=Math.max(8,Math.ceil(L/9)),a=[];for(let i=0;i<=n;i++){const p=e.getPointAtLength(L*i/n);a.push([p.x,p.y])}PC[d]={a,L}}return PC[d]}
function hash(s){let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))%9973;return h}
function wob(d,j){const {a}=pts(d),h=hash(d)+BO*13;return a.map((p,i)=>[p[0]+nz(i/4.5,h)*j,p[1]+nz(i/4.5,h+31)*j])}
// ink outline with uneven pen pressure; fill printed slightly off the line
function ink(d,o={}){const ms=d.split(/(?=M)/);if(ms.length>1){ms.forEach(m=>ink(m,o));return}const {fill,w=7,col=INK,p=1,j=2.4,off=5,a=1}=o;if(p<=0)return;const q=wob(d,j);X.save();X.globalAlpha*=a;
 if(fill){const fa=cl((p-.45)/.4);if(fa>0){X.save();X.globalAlpha*=fa;X.fillStyle=fill;X.beginPath();q.forEach((c,i)=>i?X.lineTo(c[0]+off,c[1]+off):X.moveTo(c[0]+off,c[1]+off));X.closePath();X.fill();X.restore()}}
 if(w){X.strokeStyle=col;X.lineCap=X.lineJoin='round';const n=Math.max(1,Math.floor((q.length-1)*cl(p)));const h=hash(d);
  for(let i=0;i<n;i+=3){X.lineWidth=w*(1+.28*nz(i/9,h+5));X.beginPath();X.moveTo(...q[i]);for(let k=1;k<=3&&i+k<=n;k++)X.lineTo(...q[i+k]);X.stroke()}}
 X.restore()}
const at=(x,y,s,r,f,a=1)=>{X.save();X.translate(x,y);X.rotate(r||0);X.scale(s,s);X.globalAlpha*=a;f();X.restore()};
function txt(s,x,y,z,o={}){const {f='CB',col=INK,al='center',r=0,a=1,wt=''}=o;if(a<=0)return;X.save();X.translate(x,y);X.rotate(r);X.globalAlpha*=a;X.font=`${wt} ${z}px ${f}`;X.textAlign=al;X.fillStyle=col;X.fillText(s,nz(BO,z)*1.2,nz(BO+9,z)*1.2);X.restore()}
// written on, left to right
function wr(s,x,y,z,t0,d=.5,o={}){const p=pr(t0,d);if(p<=0)return;X.save();X.font=`${z}px CB`;const w=X.measureText(s).width+40;const l=(o.al==='left'?x:x-w/2);X.beginPath();X.rect(l-20,y-z*1.2,(w+40)*p,z*1.8);X.clip();txt(s,x,y,z,o);X.restore()}
const R=(x,y,w,h)=>`M${x} ${y}L${x+w} ${y+1}L${x+w-1} ${y+h}L${x+1} ${y+h-1}Z`;
const EL=(x,y,a,b)=>`M${x-a} ${y}C${x-a} ${y-b*1.33} ${x+a} ${y-b*1.33} ${x+a} ${y}C${x+a} ${y+b*1.33} ${x-a} ${y+b*1.33} ${x-a} ${y}Z`;
function limb(a,b,c,col,w=44){const J=()=>nz(BO*3.3+a[0],w)*1.5;const go=(W,cc)=>{X.strokeStyle=cc;X.lineWidth=W;X.lineCap='round';X.beginPath();X.moveTo(...a);X.quadraticCurveTo(b[0]+J(),b[1]+J(),...c);X.stroke()};go(w+13,INK);go(w,col)}
function hand(x,y,skin){ink(EL(x,y,23,24),{fill:skin,off:0,w:6,j:1.5})}
// person: feet at 0,0, about 620 tall
function person(o){const {skin='#c98f62',shirt=BLUE,pants=INK,hair='#2b2320',L=[-120,-250],Rh=[120,-250],Le=[-130,-340],Re=[130,-340],look=0,hat,beard,glasses,mouth='smile',legs=1,bob=1,apron}=o;
 const b=bob*Math.sin(T*2.1)*4;
 if(legs){limb([-36,-210],[-42,-110],[-44,-14],pants,50);limb([36,-210],[42,-110],[46,-14],pants,50);ink('M-78 2C-76 -22 -34 -26 -20 -6L-20 4Z',{fill:INK,off:0});ink('M20 -6C34 -26 80 -22 82 2L20 4Z',{fill:INK,off:0})}
 X.save();X.translate(0,b);
 if(o.backArm!=='L')0;
 ink('M-84 -400C-60 -440 60 -440 84 -400C96 -330 90 -240 84 -196C40 -184 -40 -184 -84 -196C-92 -250 -96 -330 -84 -400Z',{fill:shirt,off:4});
 if(apron){ink('M-50 -372L50 -372L64 -200L-64 -200Z',{fill:apron,off:2,w:5});ink('M-28 -300L28 -300L28 -256L-28 -256Z',{w:4})}
 ink('M-22 -440L-20 -416L22 -416L22 -440',{fill:skin,off:0,w:5});
 X.save();X.translate(look*6,0);
 ink('M-66 -520C-70 -600 70 -604 68 -520C68 -468 36 -432 0 -432C-36 -432 -64 -468 -66 -520Z',{fill:skin,off:3});
 ink('M-66 -512C-80 -520 -86 -492 -66 -484',{fill:skin,off:0,w:5});ink('M67 -512C82 -520 88 -492 67 -484',{fill:skin,off:0,w:5});
 if(beard)ink('M-64 -498C-60 -440 -34 -424 0 -424C34 -424 62 -440 66 -498C46 -470 30 -474 0 -474C-30 -474 -46 -470 -64 -498Z',{fill:hair,off:0,w:4});
 if(hat==='cap'){ink('M-72 -540C-72 -620 72 -622 72 -540Z',{fill:WHITE,off:3});ink('M20 -540C60 -548 120 -540 128 -528C90 -520 50 -526 20 -528Z',{fill:WHITE,off:0})}
 else if(o.bun){ink(EL(0,-606,30,26),{fill:hair,off:0});ink('M-70 -510C-90 -620 90 -622 70 -510C56 -560 20 -572 -10 -570C-40 -566 -58 -550 -70 -510Z',{fill:hair,off:0,w:5})}
 else ink('M-70 -520C-92 -600 -30 -628 10 -616C60 -622 92 -580 70 -520C60 -556 30 -566 -6 -562C-36 -560 -58 -552 -70 -520Z',{fill:hair,off:0,w:5});
 const bl=(T%3.1)>2.98?0.15:1,ex=look*9;X.fillStyle=INK;for(const s of[-26,26]){X.beginPath();X.ellipse(s+ex,-512,6.5,8.5*bl,0,0,7);X.fill()}
 const br=o.brow||0;ink(`M${-40+ex} ${-536-br}L${-16+ex} ${-540-br*.3}`,{w:6,j:1});ink(`M${16+ex} ${-540-br*.3}L${40+ex} ${-536-br}`,{w:6,j:1});
 if(glasses){ink(EL(-26+ex,-511,19,18),{w:4,j:1});ink(EL(26+ex,-511,19,18),{w:4,j:1})}
 ink(`M${2+ex} -504C${12+ex} -492 ${8+ex} -486 ${-3+ex} -486`,{w:5,j:1});
 ink(mouth==='smile'?`M${-20+ex} -464C${-8+ex} -450 ${12+ex} -450 ${22+ex} -466`:mouth==='o'?EL(ex,-460,8,8):`M${-16+ex} -460C${-6+ex} -466 ${8+ex} -454 ${18+ex} -460`,{w:6,j:1});
 X.restore();
 limb([-74,-388],Le,L,shirt,40);hand(...L,skin);limb([74,-388],Re,Rh,shirt,40);hand(...Rh,skin);
 X.restore()}
// a sheet that reads like the real form: printed boxes, not an icon
function form(k,o={}){const w=380,h=470,nec=k==='NEC',w9=k==='W-9';X.fillStyle='rgba(60,45,20,.16)';X.fillRect(-w/2+12,-h/2+14,w,h);ink(R(-w/2,-h/2,w,h),{fill:WHITE,off:0,w:5,j:1.6});
 const P=(s,x,y,z,al='left')=>{X.font=`600 ${z}px IN`;X.textAlign=al;X.fillStyle=INK;X.fillText(s,x,y)},ln=(a,b,c,d)=>{X.strokeStyle=INK;X.lineWidth=2;X.beginPath();X.moveTo(a,b);X.lineTo(c,d);X.stroke()};
 P('Form',-w/2+20,-h/2+38,18);P(w9?'W-9':'1099-'+k,-w/2+20,-h/2+92,w9?64:50);ln(-w/2+16,-h/2+112,w/2-16,-h/2+112);
 if(w9){[['1  Name',0],['2  Business name',1],['5  Address',2]].forEach(([s,i])=>{P(s,-w/2+20,-h/2+142+i*62,17);ln(-w/2+16,-h/2+176+i*62,w/2-16,-h/2+176+i*62)});P('Taxpayer ID number',-w/2+20,h/2-112,17);for(let i=0;i<9;i++)X.strokeRect(-w/2+22+i*37,h/2-98,33,40);P('Sign here',-w/2+20,h/2-22,17);ln(-w/2+112,h/2-20,w/2-16,h/2-20)}
 else{ln(20,-h/2+112,20,h/2-20);P("PAYER'S name",-w/2+20,-h/2+138,16);ln(-w/2+16,-h/2+212,20,-h/2+212);P("RECIPIENT'S name",-w/2+20,-h/2+238,16);ln(-w/2+16,-h/2+312,20,-h/2+312);P('Address',-w/2+20,-h/2+338,16);P(nec?'1 Nonemployee':'1 Rents',32,-h/2+138,17);if(nec)P('compensation',46,-h/2+160,17);ln(20,-h/2+230,w/2-16,-h/2+230);P(nec?'4 Federal tax':'2 Royalties',32,-h/2+256,17);if(nec)P('withheld',46,-h/2+278,17);ln(20,-h/2+330,w/2-16,-h/2+330);ln(-w/2+16,h/2-20,w/2-16,h/2-20);
 if(o.amt!=null&&o.amt>0)wr('$2,000',106,-h/2+212,46,o.t,.35,{col:'#2b4c9b'});
 if(o.names){wr(o.names[0],-w/2+30,-h/2+190,34,o.t-.3,.4,{al:'left',col:'#2b4c9b'});wr(o.names[1],-w/2+30,-h/2+290,34,o.t-.1,.4,{al:'left',col:'#2b4c9b'})}}}
const circ=(x,y,a,b,t0,col=RED,w=9)=>ink(`M${x+a*.7} ${y-b*.85}C${x-a*.6} ${y-b*1.6} ${x-a*1.5} ${y+b*.3} ${x-a*.5} ${y+b*.95}C${x+a*.5} ${y+b*1.5} ${x+a*1.6} ${y+b*.2} ${x+a*.5} ${y-b*1.05}`,{p:out(pr(t0,.4)),col,w,j:1.5});
const cross=(s,t0)=>{ink(`M${-s} ${-s*1.1}L${s} ${s*1.1}`,{p:pr(t0,.18),col:RED,w:18});ink(`M${s} ${-s*1.1}L${-s} ${s*1.1}`,{p:pr(t0+.18,.18),col:RED,w:18})};
function bill(w=210){ink(R(-w/2,-w*.24,w,w*.48),{fill:'#b9cba3',off:0,w:5,j:1.5});ink(EL(0,0,w*.14,w*.15),{w:4,j:1});txt('$',0,w*.075,w*.22,{})}
