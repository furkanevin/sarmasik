import {write} from './el-yazisi.js'

// Atölyenin Canvas ile çizilen levhası. Rakam ve makas burada geçmez: ipucu sanılmasın.
const {sin,cos,PI}=Math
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
