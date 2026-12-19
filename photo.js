import * as T from 'three'
import {card,samples} from './graft.js'

// Aile fotoğrafı ve dönem tabloları aynı köşeyi gösterir: 1957'de seranın içi. Önde pirinç
// halkalı bir saksıda yeni dikilmiş fidan, dibinde küçük bir teneke kutu, sağda demir kollu bir
// bank. Tablolarda fidan on yıllar boyunca büyür ve sonunda bankı yutar; bugünkü serada o kök,
// gövdesinden çıkan demir kolla ve dibindeki pirinç halkayla tanınır (fidan bulmacası).
const texture=(w,h,draw)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
// Tohumlu gürültü: her çağrıda aynı leke, fotoğraf kopyaları birbirinin aynısı kalsın.
const noise=(x,w,h,n,colors,size=2,seed=7)=>{
 let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647
 for(let i=0;i<n;i++){x.fillStyle=colors[i%colors.length];x.fillRect(r()*w,r()*h,size*(.5+r()),size*(.5+r()))}
}

// Seranın camı: dikmeler ve kayıtlar, üstte çatı eğimi.
function glassWall(x,w,h,ground,{glass,bar,sky}){
 x.fillStyle=sky;x.fillRect(0,0,w,ground)
 x.fillStyle=glass;x.fillRect(0,h*.08,w,ground-h*.08)
 x.strokeStyle=bar;x.lineWidth=Math.max(2,w/160)
 for(let k=0;k<=w;k+=w/7){x.beginPath();x.moveTo(k,h*.08);x.lineTo(k,ground);x.stroke()}
 for(const y of [h*.08,h*.3,ground*.82]){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke()}
}
// Demir kollu bank. lean: devrilme açısı; arm: yalnız kol (gövde yutmuş).
function bench(x,bx,by,s,{wood,iron},lean=0,arm=false){
 x.save();x.translate(bx,by);x.rotate(lean)
 x.strokeStyle=iron;x.lineWidth=4*s;x.lineCap='round'
 // Kıvrık demir kol: bankın fidana bakan ucunda
 x.beginPath();x.moveTo(0,0);x.lineTo(0,-34*s);x.quadraticCurveTo(0,-46*s,12*s,-44*s);x.quadraticCurveTo(22*s,-40*s,14*s,-32*s);x.stroke()
 if(!arm){
  x.fillStyle=wood;for(let k=0;k<3;k++)x.fillRect(2*s,-14*s-k*6*s,110*s,4*s)
  x.fillRect(4*s,-40*s,104*s,5*s);x.fillRect(4*s,-31*s,104*s,5*s)
  x.beginPath();x.moveTo(112*s,0);x.lineTo(112*s,-34*s);x.stroke()
  x.beginPath();x.moveTo(6*s,0);x.lineTo(6*s,-14*s);x.moveTo(108*s,0);x.lineTo(108*s,-14*s);x.stroke()
 }
 x.restore()
}
// Fidan ya da ağaç. stage 0 fidan, 1 genç ağaç, 2 kalın gövde, 3 bankı yutan kök.
function tree(x,tx,ground,s,stage,{bark,leaf,pot,ring,tin}){
 const potTop=ground-38*s
 if(stage<2){
  // Saksı: pirinç halka üst kenarın altında
  x.fillStyle=pot;x.beginPath();x.moveTo(tx-22*s,potTop);x.lineTo(tx+22*s,potTop);x.lineTo(tx+16*s,ground);x.lineTo(tx-16*s,ground);x.fill()
  x.fillStyle=ring;x.fillRect(tx-22*s,potTop+5*s,44*s,6*s)
  if(stage===1){x.strokeStyle='#00000066';x.lineWidth=1.5*s;x.beginPath();x.moveTo(tx+6*s,potTop+12*s);x.lineTo(tx+1*s,potTop+22*s);x.lineTo(tx+7*s,ground-3*s);x.stroke()}
 }else{
  // Kırık saksı parçaları ve gövdeye oturmuş pirinç halka
  x.fillStyle=pot;for(const [dx,dy] of [[-34,-4],[28,-3],[40,-6]])x.fillRect(tx+dx*s,ground+dy*s,10*s,5*s)
 }
 const trunk=[3,7,22,46][stage]*s,top=ground-[44,110,150,175][stage]*s
 x.fillStyle=bark;x.beginPath()
 x.moveTo(tx-trunk/2,stage<2?potTop:ground);x.lineTo(tx-trunk*.3,top);x.lineTo(tx+trunk*.3,top);x.lineTo(tx+trunk/2,stage<2?potTop:ground);x.fill()
 if(stage>=2){x.fillStyle=ring;x.fillRect(tx-trunk/2-3*s,ground-8*s,trunk+6*s,5*s)}
 // Taç
 const crown=[16,40,64,80][stage]*s
 x.fillStyle=leaf
 for(let k=0;k<9;k++){const a=k*2.4;x.beginPath();x.arc(tx+Math.cos(a)*crown*.55,top-crown*.35+Math.sin(a)*crown*.35,crown*.42,0,7);x.fill()}
 if(stage===0&&tin){
  // Saksının dibinde teneke kutu
  x.fillStyle=tin;x.fillRect(tx+20*s,ground-11*s,18*s,11*s);x.fillStyle='#00000055';x.fillRect(tx+20*s,ground-8*s,18*s,1.5*s)
 }
}

// Altı kişilik aile fotoğrafı. cut: kesilip çıkarılan kişinin sırası (-1: eksiksiz asıl kopya).
export function familyPhoto(cut=-1){
 return texture(512,360,(x,w,h)=>{
  const ground=262
  glassWall(x,w,h,ground,{sky:'#cbb894',glass:'#c2ad86',bar:'#7d6a4a'})
  x.fillStyle='#8a7550';x.fillRect(0,ground,w,h-ground)
  bench(x,420,ground+6,1,{wood:'#5e4a31',iron:'#2e241a'})
  for(let k=0;k<6;k++){
   const px=170+k*46,s=k<2?1.12:k<4?1:.78,py=ground-[150,146,132,128,104,100][k]
   x.fillStyle=['#4c3d2a','#5a4834','#463826','#544230','#4f3f2c','#5d4b36'][k]
   x.beginPath();x.arc(px,py,15*s,0,7);x.fill();x.fillRect(px-19*s,py+14*s,38*s,ground-py-8*s)
   if(k===0){x.fillRect(px-20,py-16,40,5);x.fillRect(px-12,py-27,24,12)}           // şapka
   if(k===1){x.fillRect(px+12,py,5,34)}                                          // örgü
  }
  tree(x,92,ground+8,1.15,0,{bark:'#3d3022',leaf:'#4f4a30',pot:'#7a5536',ring:'#e1c886',tin:'#8f8a7a'})
  noise(x,w,h,1600,['#3a2d1f10','#ffffff14'],2)
  for(let k=0;k<6;k++)if(k===cut){
   const px=170+k*46,py=ground-[150,146,132,128,104,100][k]
   x.fillStyle='#e9e2d0';x.beginPath();x.moveTo(px-28,py-30);x.lineTo(px+25,py-36);x.lineTo(px+27,h);x.lineTo(px-25,h);x.fill()
  }
  x.strokeStyle='#e8dfc8';x.lineWidth=18;x.strokeRect(0,0,w,h)
 })
}

// Fotoğrafın arkası: el yazısıyla tarih ve not.
export function photoBack(){
 return texture(256,180,(x)=>{
  x.fillStyle='#e6dcc4';x.fillRect(0,0,256,180)
  noise(x,256,180,400,['#8a744f12','#ffffff18'],2)
  x.fillStyle='#3a2d1f';x.font='italic 19px Georgia'
  x.fillText('Ağustos 1957',24,48)
  x.fillText('Sera kurulurken.',24,80)
  x.fillText('Hepimiz buradayız.',24,112)
  x.font='italic 16px Georgia'
  x.fillText('İlk yıl, ağacın özünde.',24,154)
  x.strokeStyle='#70563e'
  for(let k=1;k<=4;k++){
   x.beginPath();x.ellipse(213+k,143,6*k,5*k,-.4,0,Math.PI*2);x.stroke()
  }
 })
}

// Dönem tablosu: aynı köşe, o on yılın üslubunda. 1950'ler fidan, 2010'lar bankı yutan kök.
export const PAINTINGS={
 1950:{stage:0,frame:0xa8823c,metal:.7,text:"Yağlıboya tablo, 1950'ler: seranın köşesi. Pirinç halkalı bir saksıda genç bir fidan, dibinde küçük bir teneke kutu. Yanında demir kollu bir bank.",
  pal:{sky:'#6f6a4c',glass:'#7c7656',bar:'#3a3624',floor:'#4a3a26',bark:'#3a2a1a',leaf:'#4f6a2c',pot:'#9a5a32',ring:'#d9b24a',tin:'#8f8f86',wood:'#6b4a2a',iron:'#1d1b18'}},
 1970:{stage:1,frame:0x6b4424,metal:0,text:"Yağlıboya tablo, 1970'ler: aynı köşe. Fidan büyümüş, saksı çatlamış. Bank yerinde.",
  pal:{sky:'#c47a36',glass:'#d1914c',bar:'#6a3e1c',floor:'#7a4a24',bark:'#4a2e18',leaf:'#7a7a26',pot:'#b2582a',ring:'#e8b84a',wood:'#8a5a2a',iron:'#2a1c12'}},
 1990:{stage:2,frame:0x8d9196,metal:.6,text:"Pastel tablo, 1990'lar: aynı köşe. Saksı kırılmış; gövde kalınlaşmış, bankın ayağına dayanmış.",
  pal:{sky:'#a9c2c0',glass:'#b9d0cc',bar:'#6f8a8a',floor:'#b59a9a',bark:'#6e5a5a',leaf:'#7fa08a',pot:'#c08a7a',ring:'#d8c07a',wood:'#9a7a6a',iron:'#3a3a40'}},
 2010:{stage:3,frame:0xf2f2ee,metal:0,text:"Baskı tablo, 2010'lar: aynı köşe. Kalın bir gövde bankı yutmuş.",
  pal:{sky:'#8e9692',glass:'#a3aba6',bar:'#5b625e',floor:'#5f5a50',bark:'#3b302a',leaf:'#4e5a44',pot:'#7a6050',ring:'#c9ad62',wood:'#6a5a4a',iron:'#1c1c1c'}},
}
export function painting(era){
 const {stage,pal}=PAINTINGS[era]
 return texture(384,288,(x,w,h)=>{
  const ground=212,s=.95
  glassWall(x,w,h,ground,pal)
  x.fillStyle=pal.floor;x.fillRect(0,ground,w,h-ground)
  // Bank sağda; ağaç büyüdükçe banka yaklaşır, 1990'larda eğilir, 2010'larda yalnızca kolu kalır.
  if(stage<3)bench(x,stage===2?176:212,ground+4,1.05,pal,stage===2?-.12:0)
  tree(x,stage<2?140:166,ground+6,s,stage,pal)
  if(stage===3)bench(x,186,ground-10,1.05,pal,0,true)
  // Çerçevenin camına sıkıştırılmış tarihli aşı örneği.
  card(x,samples[stage],58,219,1.14,-.09)
  // Üslup: 50'ler ve 70'ler fırça dokusu, 90'lar pastel tozu, 2010'lar baskı noktası
  if(stage<2)for(let i=0;i<900;i++){const a=(i*37)%w,b=(i*91)%h;x.fillStyle=i%2?'#00000014':'#ffffff12';x.fillRect(a,b,9,2)}
  else noise(x,w,h,stage===2?2600:1200,stage===2?['#ffffff22','#00000010']:['#0000001a','#ffffff10'],stage===2?3:1.5,era)
 })
}
