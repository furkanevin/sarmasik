import {write} from './el-yazisi.js'

// Atölye, revir ve seranın Canvas ile çizilen levhaları. Üst kattaki herbaryumun ve aşı kilidinin işaretleri
// (çiçek, diken, çift yaprak, meyve, eğrelti, palamut) ve rakam burada geçmez: ipucu sanılmasın.
const {sin,cos,PI,max,min,abs}=Math
const dice=s=>()=>(s=s*48271%2147483647)/2147483647
const path=(c,pts,close)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));if(close)c.closePath()}
const line=(c,pts,w,col)=>{c.lineWidth=w;c.strokeStyle=col;path(c,pts);c.stroke()}

// Eski baskı kâğıdı: lif, rutubet, kararmış kenar, kat izi.
function paper(c,w,h,r,tone,edge='#4a2f14'){
 c.fillStyle=tone;c.fillRect(0,0,w,h);c.lineCap=c.lineJoin='round'
 for(let i=0;i<5200;i++){c.fillStyle=i%2?'#6b4a2212':'#fff3d514';c.fillRect(r()*w,r()*h,1+r()*9,1+r()*1.6)}
 // Rutubet: kıyısı girintili, kenarında tortu kalmış lekeler. Çoğu levhanın kenarından içeri yürür.
 for(let i=0;i<20;i++){
  const t=r(),d=r()**3*.42,[x,y]=[[t*w,d*h],[t*w,h-d*h],[d*w,t*h],[w-d*w,t*h]][i%4],q=16+r()**2*w*.15,a=r()*6,f=r()*6,pts=Array.from({length:40},(_,j)=>{const u=j/40*2*PI,s=q*(1+.2*sin(u*2+a)+.13*sin(u*5+f)+.06*sin(u*11+a));return [x+cos(u)*s*1.25,y+sin(u)*s*.85]})
  path(c,pts,true);c.fillStyle='#6d451a16';c.fill();c.lineWidth=2.4;c.strokeStyle='#5f39151c';c.stroke();c.lineWidth=.9;c.strokeStyle='#4f2e1030';c.stroke()}
 for(let i=0;i<90;i++){c.fillStyle=i%3?'#7b48204a':'#5b331466';c.beginPath();c.arc(r()*w,r()*h,.6+r()**3*3.4,0,7);c.fill()}
 for(let i=0;i<620;i++){const t=r(),k=r()**3*26,q=5+r()**2*46,[x,y]=[[t*w,k],[t*w,h-k],[k,t*h],[w-k,t*h]][i%4],g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,edge+'1c');g.addColorStop(1,edge+'00');c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)}
}
function fold(c,w,h,r){
 for(const [a,b,d,e] of [[0,h*.5,w,h*.503],[w*.5,0,w*.497,h]]){
  line(c,[[a,b],[d,e]],5,'#3a24100f');line(c,[[a,b],[d,e]],1.6,'#3a241038');line(c,[[a+2,b+2],[d+2,e+2]],1.2,'#fff4d83a')}
 c.fillStyle='#5b3d1c30';c.beginPath();c.arc(w*.5,h*.5,5+r()*4,0,7);c.fill()
}
function caption(c,w,y,latin,name,ink){
 c.fillStyle=ink;c.textAlign='center';c.globalAlpha=.86;c.font='italic 31px Georgia';c.fillText(latin,w/2,y);c.font='17px Georgia';c.fillText([...name].join('\u200a'),w/2,y+29);c.globalAlpha=1
}
// Kabuklu dal: gölgeli yüzü altta, boğumlu.
function twig(c,pts,a,b,r,[dark,body,light]){
 for(const [k,col,o] of [[1,dark,1.4],[.78,body,0],[.24,light,-.26]])for(let i=1;i<pts.length;i++){const w=a+(b-a)*i/pts.length;line(c,[[pts[i-1][0],pts[i-1][1]+o*w*.3],[pts[i][0],pts[i][1]+o*w*.3]],w*k,col)}
 for(let i=2;i<pts.length-1;i+=1){const w=(a+(b-a)*i/pts.length)*.42,[x,y]=pts[i];if(r()<.7)line(c,[[x-w*.3,y-w],[x+w*.5,y+w]],1.1,dark+'aa')}
}
const curve=(p,q,s,t,n=26)=>Array.from({length:n+1},(_,i)=>{const u=i/n,v=1-u;return [0,1].map(k=>v*v*v*p[k]+3*v*v*u*q[k]+3*v*u*u*s[k]+u*u*u*t[k])})

// Mabet ağacı: yelpaze yaprak, ortası yarık; damarı dipten kenara çatallanır.
export function ginkgo(c,w,h){
 const r=dice(1931);paper(c,w,h,r,'#bda471')
 function leaf(x,y,a,l,gold,far){
  const wide=1.02+r()*.16,notch=.16+r()*.2,ph=r()*6,edge=[]
  for(let i=0;i<=70;i++){const t=i/35-1,rim=l*(.9+.1*cos(t*1.5)-.18*abs(t)**3+.022*sin(t*17+ph)+.014*sin(t*41+ph*2)-notch*Math.exp(-(((t-.03)/.05)**2))-.05*Math.exp(-(((t-.52)/.03)**2)));edge.push([sin(t*wide)*rim,-cos(t*wide)*rim])}
  c.save();c.translate(x,y);c.rotate(a)
  const shape=()=>{c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-l*.2,-l*.12,...edge[0]);for(const p of edge)c.lineTo(...p);c.quadraticCurveTo(l*.2,-l*.12,0,0);c.closePath()}
  if(!far){c.save();c.translate(5,7);shape();c.fillStyle='#4a351a30';c.fill();c.restore()}
  const g=c.createRadialGradient(0,0,l*.05,0,0,l),q=gold?['#7c6a22','#c19a34','#d9b650','#b07f2a']:far?['#59683c','#83905a','#9aa36c','#7d8450']:['#33491f','#5f7d34','#86a04a','#a3a550'];q.forEach((v,i)=>g.addColorStop([0,.42,.82,1][i],v));shape();c.fillStyle=g;c.fill()
  c.save();shape();c.clip()
  // Bir yarısı gölgede: gravürün paralel taraması
  c.fillStyle=gold?'#6b48124a':'#1c30144c';c.beginPath();c.moveTo(0,0);for(const p of edge.slice(36))c.lineTo(...p);c.closePath();c.fill()
  for(let i=0;i<74;i++){const t=(i+.5)/37-1+(r()-.5)*.012,b=.16+.3*r(),[s,k]=[sin(t*wide),-cos(t*wide)];line(c,[[s*l*b*.5,k*l*b],[s*l*.55,k*l*.56],[sin(t*wide*1.012)*l,-cos(t*wide*1.012)*l]],i%3?.8:1.25,i%2?(gold?'#5d430f88':'#1f331488'):(gold?'#f2dc8a66':'#cfd99166'))}
  for(let i=0;i<9;i++){c.fillStyle='#6b431c50';const t=r()*2-1,k=.72+.26*r();c.beginPath();c.ellipse(sin(t*wide)*l*k,-cos(t*wide)*l*k,1.5+r()*4,1+r()*2.4,r()*3,0,7);c.fill()}
  c.restore();shape();c.lineWidth=far?1.1:1.9;c.strokeStyle=gold?'#4c3410':'#223015';c.globalAlpha=far?.6:.9;c.stroke();c.restore()
 }
 // Kısa sürgün: sapların hepsi aynı tomurcuktan çıkar.
 function spur(x,y,a,list,far){
  const tip=[x+sin(a)*20,y-cos(a)*20]
  for(const [b,s,l,gold] of list){
   const e=[tip[0]+sin(b)*s,tip[1]-cos(b)*s],m=[tip[0]+sin(a)*s*.55,tip[1]-cos(a)*s*.55]
   const p=curve(tip,m,[(m[0]+e[0])/2,(m[1]+e[1])/2],e,14);line(c,p,far?3:4.2,far?'#6d6b3e':'#3c431d');line(c,p,1.4,far?'#9a9562':'#a3a35a');leaf(...e,b+(r()-.5)*.3,l,gold,far)}
  if(!far)for(let i=0;i<4;i++){const k=i*5.5;line(c,[[x+sin(a)*k-cos(a)*6,y-cos(a)*k-sin(a)*6],[x+sin(a)*k+cos(a)*6,y-cos(a)*k+sin(a)*6]],4.4,i%2?'#4a341d':'#765634')}
 }
 const k=w/768,main=curve([70,880],[250,790],[330,520],[520,150],40),side=curve([286,664],[420,610],[520,590],[668,520],24),low=curve([170,812],[110,690],[140,610],[112,480],22)
 c.save();c.scale(k,k)
 spur(395,470,-.4,[[-1.1,70,120],[-.2,80,132]],true);spur(560,560,.3,[[.2,74,128],[1.3,60,104]],true);spur(150,650,.4,[[.9,70,110]],true);spur(490,230,.8,[[1.1,70,116]],true)
 twig(c,low,13,6,r,['#33220f','#6f5232','#a98d5e']);twig(c,side,15,6,r,['#33220f','#6f5232','#a98d5e']);twig(c,main,30,8,r,['#2d1d0d','#6a4d2e','#ab8f62'])
 spur(666,520,1.2,[[2.2,50,104],[.25,64,122],[1.25,66,132]]);spur(478,596,2.7,[[3.5,44,112],[2.4,58,128]])
 spur(112,482,-.2,[[-1.15,48,86],[.75,60,112],[-.2,72,120]]);spur(318,600,-1.3,[[-2,50,98],[-1.05,62,116]])
 spur(420,372,-1.2,[[-1.9,44,102],[-.95,70,130]]);spur(462,284,1.3,[[2,46,108],[1.05,78,136]]);spur(520,152,.3,[[-1.2,58,118],[1.35,56,112],[.1,52,92]])
 spur(236,746,2.4,[[2.5,58,118]])
 leaf(600,858,-.5,104,true);line(c,curve([600,858],[616,880],[640,890],[668,886],10),3.6,'#6e5418')
 c.restore();caption(c,w,h-46,'Ginkgo biloba L.','MABET AĞACI','#3b2814');fold(c,w,h,r)
}

// Okaliptüs: aşağı sarkan orak yapraklar, mumlu ve maviye çalan.
export function eucalyptus(c,w,h){
 const r=dice(4177);paper(c,w,h,r,'#b5a67f')
 function leaf(x,y,a,l,far,young){
  const bow=(r()<.5?-1:1)*(.16+.2*r()),b=l*(.082+.022*r()),N=30,mid=[],L=[],R=[]
  for(let i=0;i<=N;i++){const t=i/N,p=[bow*l*(t*t-.2*t),l*t];mid.push(p)}
  for(let i=0;i<=N;i++){const t=i/N,[u,v]=mid[max(0,i-1)],[m,n]=mid[min(N,i+1)],q=Math.hypot(m-u,n-v),s=b*(max(0,sin(PI*t**.62))**.85)*(1+.04*sin(t*23));L.push([mid[i][0]-(n-v)/q*s,mid[i][1]+(m-u)/q*s]);R.push([mid[i][0]+(n-v)/q*s,mid[i][1]-(m-u)/q*s])}
  const all=[...L,...R.reverse()],half=[...mid,...R];c.save();c.translate(x,y);c.rotate(a)
  if(!far){c.save();c.translate(5,6);path(c,all,true);c.fillStyle='#46341d2e';c.fill();c.restore()}
  const g=c.createLinearGradient(0,0,0,l),q=young?['#8d8f63','#a39a6a','#a9704c']:far?['#8b997f','#9aa68a','#a5a585']:['#3f5a4b','#6d8a74','#8d9f7c'];q.forEach((v,i)=>g.addColorStop(i/2,v));path(c,all,true);c.fillStyle=g;c.fill()
  c.save();path(c,all,true);c.clip();path(c,half,true);c.fillStyle='#17302852';c.fill()
  for(let i=2;i<N*2;i++){const t=i/N/2,m=mid[Math.floor(t*N)];for(const s of [-1,1])line(c,[m,[m[0]+s*b*.9,m[1]+l*.055]],.8,i%2?'#1d352b66':'#dfe5c44a')}
  // Kenara koşut damar bu türün işaretidir.
  for(const e of [L,R])line(c,e.map((p,i)=>{const m=mid[e===L?i:N-i];return [m[0]+(p[0]-m[0])*.82,m[1]+(p[1]-m[1])*.82]}),.9,'#e4e4c25c')
  c.restore();path(c,all,true);c.lineWidth=far?1:1.7;c.strokeStyle='#1d2c22';c.globalAlpha=far?.5:.88;c.stroke();c.globalAlpha=1
  line(c,mid,far?1.4:2.6,far?'#b9a582':'#8c5238');line(c,mid.map(([u,v])=>[u-1,v]),1,'#e3cf9f9c');c.restore()
 }
 const k=w/768;c.save();c.scale(k,k)
 const main=curve([610,40],[470,120],[420,300],[330,700],44),one=curve([474,206],[330,190],[220,240],[150,330],26),two=curve([415,390],[520,420],[590,470],[640,560],24)
 const hang=(pts,l0,l1,far,n)=>{for(let i=0;i<n;i++){const t=(i+.6)/n,[x,y]=pts[Math.round(t*(pts.length-1))],s=i%2?1:-1,a=-s*(.62-.3*t+(r()-.5)*.34),q=16+r()*12,e=[x+s*q,y+q*.7];if(!far)line(c,[[x,y],e],4,'#7d4630');leaf(...e,a,l0+(l1-l0)*t+r()*22,far)}}
 c.globalAlpha=.8;hang(main.map(([x,y])=>[x+34,y-10]),250,190,true,9);hang(one.map(([x,y])=>[x+16,y+4]),190,150,true,5);c.globalAlpha=1
 const bark=['#3d2117','#8a5138','#c79a72'];twig(c,one,11,4,r,bark);twig(c,two,11,4,r,bark);twig(c,main,19,5,r,bark)
 hang(one,226,176,false,7);hang(two,214,170,false,6);hang(main,238,176,false,10)
 for(const [p,a] of [[main,.1],[one,.35],[two,-.3]]){const [x,y]=p.at(-1);leaf(x,y,a,118,false,true);leaf(x,y,a+.42,74,false,true)}
 c.restore();caption(c,w,h-44,'Eucalyptus globulus Labill.','OKALİPTÜS','#33291c');fold(c,w,h,r)
}

// Limonluğun kesiti: çini mürekkebi, sararmış eskiz kâğıdı. Ölçü ve yazı yok.
export function section(c,w,h){
 const r=dice(887);paper(c,w,h,r,'#a3956d');const ink='#17191cf0',thin='#17191cb0',m=w/2,y0=h*.79,s=w*.36,eave=h*.45,top=h*.15
 const shake=(a,b,l,col)=>{l*=1.35;const n=12;line(c,Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n+(r()-.5)*.9,a[1]+(b[1]-a[1])*i/n+(r()-.5)*.9]),l,col)}
 const arch=(q,d=0)=>Array.from({length:49},(_,i)=>{const a=PI*(1-i/48);return [m+cos(a)*(q+d),eave-(max(0,sin(a))**.92)*(eave-top)*(q+d)/s]})
 // Sulu boya: cam mavisi, toprak
 c.fillStyle='#3f676e3c';path(c,[[m-s,y0],...arch(s),[m+s,y0]],true);c.fill();c.fillStyle='#5c3b1c52';c.fillRect(w*.06,y0,w*.88,h*.07)
 shake([w*.05,y0],[w*.95,y0],3.4,ink);for(let x=w*.06;x<w*.94;x+=11)shake([x,y0+3],[x-13,y0+19],1,thin)
 line(c,arch(s),6.4,ink);line(c,arch(s,-13),2.8,ink)
 // Uçtaki camlı alın: kemerin içinde kayıtlar
 {const q=s*.62,yb=y0-10,rim=x=>eave-max(0,1-((x-m)/q)**2)**.46*(eave-top)*q/s;line(c,arch(q),3,ink);for(const d of [-1,1])shake([m+d*q,eave],[m+d*q,yb],2,ink);shake([m-q,yb],[m+q,yb],1.6,ink)
  for(let i=-4;i<=4;i++){const x=m+i*q/5;shake([x,rim(x)],[x,yb],1.1,thin)}
  for(let y=eave-(eave-top)*.4;y<yb;y+=46){const k=y<eave?q*Math.sqrt(max(0,1-((eave-y)/((eave-top)*.62))**2)):q;shake([m-k,y],[m+k,y],y>eave-20&&y<eave+26?2.4:1.1,thin)}}
 const A=arch(s),B=arch(s,-13);for(let i=0;i<48;i+=2){line(c,[A[i],B[i+1],A[i+2]],1.1,ink)}
 for(let i=6;i<=42;i+=6)shake(A[i],[m+(A[i][0]-m)*.62,eave-(eave-A[i][1])*.62],1.4,thin)
 for(const q of [-1,1]){
  for(const d of [0,-13])shake([m+q*(s+d),eave],[m+q*(s+d),y0],d?2:4.2,ink)
  for(let y=eave;y<y0-8;y+=26)shake([m+q*s,y],[m+q*(s-13),y+13],1.1,ink)
  // Tuğla subasman ve saksı sekisi
  c.fillStyle='#8f523634';c.fillRect(m+(q<0?-s-9:s-9),y0-46,18,46);for(let y=y0-46;y<=y0;y+=9)shake([m+q*s-9,y],[m+q*s+9,y],1,ink)
  const a=m+q*s*.86,b=m+q*s*.5;shake([a,y0-58],[b,y0-58],3,ink);shake([a,y0-51],[b,y0-51],1.2,ink);for(const x of [a,b])shake([x,y0-51],[x-q*4,y0],2,ink)
  for(let i=0;i<4;i++){const x=a+(b-a)*(i+.5)/4,g=18+r()*26;line(c,[[x-9,y0-76],[x-6,y0-59],[x+6,y0-59],[x+9,y0-76],[x-9,y0-76]],1.6,ink);for(let j=0;j<7;j++){const t=(j/6-.5)*2;line(c,curve([x,y0-76],[x+t*4,y0-76-g*.6],[x+t*g*.5,y0-76-g],[x+t*g*.8,y0-70-g*.55],8),1.1,'#20361ee0')}}
 }
 // Fener penceresi ve kapı
 shake([m-46,top+6],[m-46,top-26],2.6,ink);shake([m+46,top+6],[m+46,top-26],2.6,ink);line(c,curve([m-56,top-26],[m-30,top-58],[m+30,top-58],[m+56,top-26],20),3,ink);for(let i=-2;i<=2;i++)shake([m+i*15,top],[m+i*15,top-36],1,thin)
 for(const q of [-1,1]){shake([m+q*40,y0],[m+q*40,y0-132],2.4,ink);shake([m+q*36,y0-6],[m+q*36,y0-128],1,thin);for(let i=1;i<4;i++)shake([m,y0-i*33],[m+q*40,y0-i*33],1,thin)}
 shake([m-40,y0-132],[m+40,y0-132],2.4,ink);shake([m,y0],[m,y0-132],1.6,ink)
 for(let i=0;i<5;i++)shake([m,h*.04+i*h*.19],[m,h*.04+i*h*.19+h*.13],.9,'#8b2f1f90')
 c.fillStyle='#5a38162a';c.beginPath();c.ellipse(w*.86,h*.17,44,42,0,0,7);c.fill();c.strokeStyle='#5a381655';c.lineWidth=4;c.stroke()
 fold(c,w,h,r)
}

// Alet çizelgesi: basılı cetvel, satırları Bahçıvan'ın kurşunkaleminden. Yanındaki küçük resimler de onun.
const TOOLS=[
 ['Çekiç','sapı yeni',c=>{c.rect(-7,-14,11,46);c.moveTo(-20,-24);c.lineTo(14,-24);c.quadraticCurveTo(26,-22,28,-10);c.quadraticCurveTo(18,-15,8,-13);c.lineTo(-20,-13);c.closePath()}],
 ['Boru anahtarı','dişi temizlendi',c=>{c.rect(-5,-8,10,42);c.moveTo(-14,-26);c.lineTo(12,-26);c.lineTo(12,-19);c.lineTo(-4,-19);c.lineTo(-4,-14);c.lineTo(12,-14);c.lineTo(9,-6);c.lineTo(-14,-6);c.closePath()}],
 ['El testeresi','bilendi',c=>{c.moveTo(-46,-6);c.lineTo(22,-14);c.lineTo(22,10);for(let i=0;i<14;i++){c.lineTo(20-i*4.8,8-i*.4);c.lineTo(17-i*4.8,2-i*.4)}c.closePath();c.moveTo(24,-16);c.quadraticCurveTo(50,-18,46,8);c.quadraticCurveTo(38,18,24,12);c.closePath();c.moveTo(31,-7);c.quadraticCurveTo(41,-6,38,4);c.lineTo(31,5);c.closePath()}],
 ['Kerpeten','yağlandı',c=>{c.arc(0,-14,13,2.2,.9);c.moveTo(-3,-4);c.quadraticCurveTo(-18,12,-13,32);c.moveTo(3,-4);c.quadraticCurveTo(18,12,13,32);c.moveTo(3,-3);c.arc(0,-3,3,0,7)}],
 ['Rende','ağzı alıştırıldı',c=>{c.rect(-40,2,80,15);c.moveTo(-6,2);c.lineTo(8,-22);c.lineTo(15,-18);c.lineTo(5,2);c.moveTo(20,2);c.quadraticCurveTo(20,-18,34,-14);c.quadraticCurveTo(30,-6,33,2);c.moveTo(-22,2);c.arc(-26,-4,7,.6,2.6,true)}],
 ['Eğe takımı','keçesinde',c=>{for(const x of [-24,-3,18]){c.rect(x-4,-26,8,38);c.rect(x-2.4,12,4.8,20)}}],
 ['El matkabı','kolu sıkıldı',c=>{c.moveTo(-40,0);c.lineTo(-14,0);c.lineTo(-14,-18);c.lineTo(12,-18);c.lineTo(12,0);c.lineTo(42,0);c.moveTo(-46,-9);c.lineTo(-46,9);c.moveTo(42,-4);c.lineTo(48,0);c.lineTo(42,4);c.moveTo(-6,-24);c.lineTo(5,-24)}],
 ['Yağdanlık','dolu',c=>{c.moveTo(-20,28);c.lineTo(20,28);c.lineTo(12,2);c.lineTo(-12,2);c.closePath();c.moveTo(-3,2);c.quadraticCurveTo(-1,-18,24,-30);c.moveTo(3,2);c.quadraticCurveTo(5,-14,24,-28);c.moveTo(-14,8);c.quadraticCurveTo(-34,10,-19,24)}]
]
export function toolList(c,w,h){
 const r=dice(2711),ink='#20272c',x0=w*.055,x1=w*.945,y0=h*.205,dy=h*.0905,col=[x0,w*.185,w*.47,w*.735,w*.84,x1];paper(c,w,h,r,'#a5976f','#2c1f10')
 c.fillStyle=ink;c.textAlign='center';c.globalAlpha=.88;c.font='bold 45px Georgia';c.fillText('ALET ÇİZELGESİ',w/2,h*.105);c.fillRect(w*.3,h*.127,w*.4,2.5)
 c.font='bold 20px Georgia';for(const [i,t] of [[1,'Alet'],[2,'Durumu'],[3,'Alındı'],[4,'Yerinde']])c.fillText(t,(col[i]+col[i+1])/2,y0-11)
 for(let i=0;i<=TOOLS.length;i++)line(c,[[x0,y0+i*dy],[x1,y0+i*dy+1]],i?1.4:2.8,ink+'a8');for(const x of col)line(c,[[x,y0-34],[x+1,y0+TOOLS.length*dy]],x===x0||x===x1?2.8:1.4,ink+'a8');line(c,[[x0,y0-34],[x1,y0-34]],2.8,ink+'a8');c.globalAlpha=1
 // Elin en çok değdiği yer: sağ alt köşe ve işaret sütunları
 for(let i=0;i<13;i++){const x=w*(.70+.26*r()),y=h*(.3+.66*r());c.save();c.translate(x,y);c.rotate(r()*3);c.strokeStyle='#1f171024';c.lineWidth=1.3;for(let j=1;j<6;j++){c.beginPath();c.ellipse(0,0,j*2.6,j*3.7,0,.3,5.6);c.stroke()}c.fillStyle='#1f171014';c.beginPath();c.ellipse(0,0,15,20,0,0,7);c.fill();c.restore()}
 TOOLS.forEach(([name,note,draw],i)=>{
  const y=y0+(i+.5)*dy;c.save();c.translate((col[0]+col[1])/2,y);c.rotate((r()-.5)*.1);c.scale(.98,.98);c.beginPath();draw(c);c.fillStyle='#3a2a1a30';c.fill('evenodd');c.strokeStyle='#33241a';c.lineWidth=2.6;c.globalAlpha=.84;c.stroke();c.translate(1.4,.9);c.globalAlpha=.3;c.stroke();c.restore()
  write(c,'bahce',name,col[1]+16,y+13,35,{wide:col[2]-col[1]-30,seed:i*5});write(c,'bahce',note,col[2]+14,y+11,28,{wide:col[3]-col[2]-26,seed:i*9+3})
  // Alındı ve yerinde: her satır ikisi de çekilmiş, hepsi yerli yerinde.
  for(const s of [3,4]){const x=(col[s]+col[s+1])/2+(r()-.5)*14,q=y+(r()-.5)*7;for(let k=0;k<2;k++)line(c,s<4?[[x-9+k,q+11],[x+10+r()*4,q-13]]:[[x-13+k,q],[x-4,q+12+k],[x+17+r()*5,q-17]],3.6,'#33241ab4')}
 })
 // Yağ lekesi, raptiye pası
 const o=c.createRadialGradient(w*.2,h*.9,4,w*.2,h*.9,h*.17);o.addColorStop(0,'#2d1d0a6e');o.addColorStop(.7,'#3b270f42');o.addColorStop(1,'#3b270f00');c.fillStyle=o;c.fillRect(0,h*.68,w*.5,h*.32)
 for(const [x,y] of [[.022,.03],[.978,.03],[.022,.97],[.978,.97]]){c.fillStyle='#6b2f1466';c.beginPath();c.arc(x*w,y*h,13,0,7);c.fill();c.fillStyle='#2b2622';c.beginPath();c.arc(x*w,y*h,6.5,0,7);c.fill();c.fillStyle='#b8ac94';c.beginPath();c.arc(x*w-2,y*h-2,2,0,7);c.fill()}
 fold(c,w,h,r)
}
