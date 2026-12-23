import * as T from 'three'
import {lines} from './el-yazisi.js'
import {stamp} from './kagit.js'

// Aile fotoğrafı ve dönem tabloları aynı köşeyi gösterir: 1957'de seranın içi. Önde pirinç
// halkalı bir saksıda yeni dikilmiş fidan, dibinde küçük bir teneke kutu, sağda demir kollu bir
// bank. Tablolarda fidan on yıllar boyunca büyür ve sonunda bankı yutar; bugünkü serada o kök,
// gövdesinden çıkan demir kolla ve dibindeki pirinç halkayla tanınır (fidan bulmacası).
const W=.178,H=.0815,PX=1290,PY=590
const texture=(w,h,draw)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}

// Üç bölümlü geniş baskı: solda saksıdaki fidan ve kutu, ortada altı kişi, sağda bank. İki yan,
// 1950 tablosunun sepyaya çevrilmiş parçalarıdır; aileyle aynı camekânın önünde birleşirler.
// Önde bir karış fazla döşeme vardır: makineyi kullananın gölgesi oraya düşer.
const TONE='grayscale(1) contrast(1.05) brightness(1.02) sepia(.42)',FIT=.885,FLOOR=500 // ailenin ayak ucundan sonraki satır
function front(){
 const t=texture(PX,PY,(x,w,h)=>{x.fillStyle='#b7a47e';x.fillRect(0,0,w,h)})
 new T.ImageLoader().load(window.embedded?.['salon-1950-resimler.jpg']||'/salon-1950-resimler.jpg',img=>{
  const x=t.image.getContext('2d'),k=img.width/1448,m=24
  // Resim FLOOR satırına kadar olduğu gibi, altındaki döşeme öne doğru uzayarak basılır.
  const put=(src,sx,sw,dx)=>{const s=src.width/sw
   x.drawImage(src,sx*s,0,sw*s,FLOOR*s,dx,m,sw*FIT,FLOOR*FIT)
   // İki bant: öndeki taşlar daha iri.
   const y=m+FLOOR*FIT,rest=PY-m-y;x.drawImage(src,sx*s,(FLOOR-1)*s,sw*s,19*s,dx,y-1,sw*FIT,rest*.34+1);x.drawImage(src,sx*s,(FLOOR+18)*s,sw*s,24*s,dx,y+rest*.34-1,sw*FIT,rest*.66+1)}
  // side: kaynağın soldan sx'inden sw kadarı, hedefte dx'ten başlar; aileye bakan kenarı fade kadar erir.
  const side=(sx,sw,dx,fade,left)=>{
   const c=document.createElement('canvas');c.width=sw;c.height=542;const p=c.getContext('2d')
   p.filter=TONE;p.drawImage(img,sx*k,0,sw*k,542*k,0,0,sw,542);p.filter='none'
   p.globalCompositeOperation='destination-in';const g=p.createLinearGradient(left?sw-fade:0,0,left?sw:fade,0)
   g.addColorStop(0,left?'#000':'#0000');g.addColorStop(1,left?'#0000':'#000');p.fillStyle=g;p.fillRect(0,0,sw,542);put(c,0,sw,dx)
  }
  const at=m+338*FIT,family=document.createElement('canvas');family.width=724;family.height=542;family.getContext('2d').drawImage(img,724*k,0,724*k,542*k,0,0,724,542)
  x.filter=TONE+' brightness(1.14)';put(family,0,724,at);x.filter='none';side(32,372,m,40,true);side(358,366,at+700*FIT,24,false)
  shadow(x,at+268*FIT,PY-m,146,.52)
  // Baskının ortak tonu, kenarlara doğru solma ve yılların izi
  x.globalCompositeOperation='multiply';x.fillStyle='#e6d2aa';x.fillRect(0,0,PX,PY);x.globalCompositeOperation='source-over'
  const v=x.createRadialGradient(PX/2,PY/2,PY*.5,PX/2,PY/2,PX*.56);v.addColorStop(0,'#d9c08a00');v.addColorStop(1,'#c9ae763c');x.fillStyle=v;x.fillRect(0,0,PX,PY)
  let n=1957;const r=()=>(n=n*16807%2147483647)/2147483647
  for(let i=0;i<2600;i++){x.fillStyle=i%2?'#2a1d1018':'#fff6de1a';x.fillRect(r()*PX,r()*PY,1+r()*2,1+r()*2)}
  x.lineCap='round';for(let i=0;i<22;i++){const a=r()*PX,b=r()*PY,l=20+r()*90,q=(r()-.5)*1.6;x.strokeStyle=`rgba(244,232,204,${.15+r()*.4})`;x.lineWidth=.6+r()*1.2;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+l*.5,b+l*q*.3,a+l,b+l*q);x.stroke()}
  // Ortadan bir kez katlanmış
  for(const [o,c,w] of [[-2,'#1c120850',2],[0,'#f0e4c6c0',1.6],[2,'#fff3d440',3]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();for(let y=0;y<=PY;y+=12)x.lineTo(PX*.517+o+2*Math.sin(y*.13),y);x.stroke()}
  x.strokeStyle='#ece0c4';x.lineWidth=m*2;x.strokeRect(0,0,PX,PY);x.strokeStyle='#8f7a5455';x.lineWidth=1.5;x.strokeRect(m,m,PX-2*m,PY-2*m)
  for(const [a,b,q] of [[PX-30,PY-14,60],[12,18,34]]){const g=x.createRadialGradient(a,b,2,a,b,q);g.addColorStop(0,'#7a52287a');g.addColorStop(1,'#7a522800');x.fillStyle=g;x.fillRect(a-q,b-q,2*q,2*q)}
  t.needsUpdate=true
 })
 return t
}
// Altı kişiden birini (soldan) baskıdan makasla ayırır. Kesik, kasetteki izle aynı biçimdedir.
const CUT=[[97,62,72],[211,87,57],[327,59,62],[452,92,62],[552,112,57],[648,148,56]]
export function snip(c,i,dark='#0d0a07'){
 const [x,y,w]=CUT[i],ox=24+338*FIT,p=[[-.96,512],[-1,344],[-1.03,y+100],[-.5,y+67],[-.54,y+29],[-.25,y],[.28,y-1],[.53,y+24],[.48,y+69],[1,y+101],[.96,366],[1,512]].map(([a,b])=>[ox+(x+a*w)*FIT,24+Math.min(b,FLOOR)*FIT+Math.max(0,b-FLOOR)*2])
 const path=(a=0,b=0)=>{c.beginPath();p.forEach(([u,v])=>c.lineTo(u+a,v+b));c.closePath()}
 c.save();path();c.fillStyle=dark;c.fill();c.clip();c.shadowColor='#000';c.shadowBlur=14;c.shadowOffsetX=5;c.shadowOffsetY=6;c.lineWidth=9;c.strokeStyle='#050403';path(-4,-4);c.stroke();c.restore()
 path();c.strokeStyle='#efe4c6';c.lineWidth=2.6;c.stroke()
}
// Güneş fotoğrafı çekenin arkasındadır: döşemede etekli, geniş kenarlı şapkalı birinin gölgesi ve
// sağında üç ayağın bacakları; ters-fotograf.jpg aynı anı öbür yandan gösterir. Alt kenardan başlar,
// aileye doğru incelir. Karede kimse ondan söz etmez.
// x: gölgenin ortası, y: baskının alt kenarı, h: gölgenin boyu (piksel).
export function shadow(c,x,y,h,strong=.4){
 const s=document.createElement('canvas');s.width=c.canvas.width;s.height=c.canvas.height
 const p=s.getContext('2d');p.fillStyle=p.strokeStyle='#170e06';p.lineCap=p.lineJoin='round'
 // u: yana (gövde eni 1), t: alttan üste 0-1. Uzaktaki uç perspektifle daralır.
 const at=(u,t)=>[x-u*h*.36*(1-.34*t)+t*h*.1,y-h*t]
 const shape=(pts)=>{p.beginPath();pts.forEach((q,i)=>i?p.lineTo(...at(...q)):p.moveTo(...at(...q)));p.closePath();p.fill()}
 // Etek, bel, omuz, boyun
 shape([[-.98,-.06],[-.9,.1],[-.62,.3],[-.34,.47],[-.4,.58],[-.56,.69],[-.44,.75],[-.13,.775],[-.11,.82],[.11,.82],[.13,.775],[.44,.75],[.56,.69],[.4,.58],[.34,.47],[.62,.3],[.9,.1],[.98,-.06]])
 // Baş ve şapka: geniş kenar, alçak tepe
 p.beginPath();const [hx,hy]=at(0,.865);p.ellipse(hx,hy,h*.062,h*.052,0,0,7);p.fill()
 p.beginPath();const [bx,by]=at(0,.905);p.ellipse(bx,by,h*.172,h*.025,-.04,0,7);p.fill()
 shape([[-.36,.905],[-.31,.985],[-.12,1.005],[.14,1.003],[.32,.98],[.36,.905]])
 // Deklanşöre uzanan kol
 p.lineWidth=h*.06;p.beginPath();p.moveTo(...at(-.46,.69));p.quadraticCurveTo(...at(-.95,.6),...at(-1.26,.72));p.stroke()
 // Üç ayak ve körüklü makine
 p.lineWidth=h*.026;for(const u of [-2.25,-1.5,-.98]){p.beginPath();p.moveTo(...at(u,-.06));p.lineTo(...at(-1.55,.7));p.stroke()}
 shape([[-1.85,.7],[-1.82,.87],[-1.26,.87],[-1.28,.7]])
 c.save();c.globalAlpha=strong;c.globalCompositeOperation='multiply'
 // Uzaklaştıkça kenarı yumuşar
 c.beginPath();c.rect(0,y-h*.5,c.canvas.width,h*.5);c.clip();c.filter=`blur(${(h*.011).toFixed(2)}px)`;c.drawImage(s,0,0);c.restore()
 c.save();c.globalAlpha=strong*.92;c.globalCompositeOperation='multiply';c.beginPath();c.rect(0,0,c.canvas.width,y-h*.5);c.clip();c.filter=`blur(${(h*.019).toFixed(2)}px)`;c.drawImage(s,0,0);c.restore()
}

// Arka yüzü iki kişi yazmış. Sol yarı fotoğrafı çekenin, sağ yarı Bahçıvan'ın.
function back(){
 return texture(1100,504,x=>{
  x.fillStyle='#dccfaf';x.fillRect(0,0,1100,504)
  let n=7;const r=()=>(n=n*16807%2147483647)/2147483647
  for(let i=0;i<1500;i++){x.fillStyle=i%2?'#8a744f1a':'#ffffff22';x.fillRect(r()*1100,r()*504,3+r()*8,3)}
  x.strokeStyle='#8a744f50';x.lineWidth=5;x.beginPath();x.moveTo(640,0);x.lineTo(643,504);x.stroke()
  lines(x,'hala',['11 Ağustos 1957','Sera bitti. Hepimiz buradayız.','Bir tek küçük yok, ateşi var.'],50,92,48,74,{wide:556})
  lines(x,'bahce',['İlk yıl özde.','Her yeni yıl','bir dış halkada.'],700,92,43,64,{wide:350})
  x.strokeStyle='#5c4630';x.lineWidth=3.6;for(let k=1;k<=4;k++){x.beginPath();x.ellipse(870+2*k,388,24*k,19*k,-.4,0,Math.PI*2);x.stroke()}
  // Banyoyu yapan dükkânın mührü
  stamp(x,232,410,-.05,'#8f3f2c',q=>{q.globalAlpha=.7;q.lineWidth=5;q.strokeRect(-178,-44,356,88);q.lineWidth=1.6;q.strokeRect(-168,-34,336,68);q.font='bold 20px Georgia';q.fillText('BANYO',0,-14);q.font='bold 31px Georgia';q.fillText('FOTO  LÂLE',0,16)},5)
 })
}

// Hafifçe kıvrılmış, kenarı tırtıklı kart. Yüzü yukarı bakar.
export function photoPrint(){
 const sheet=side=>{
  const g=new T.PlaneGeometry(W,H,89,41),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i);const u=2*x/W,v=2*y/H,j=Math.round((x/W+.5)*89),e=Math.round((y/H+.5)*41)
   if(Math.abs(v)>.999&&j%2)y-=Math.sign(v)*.0009
   if(Math.abs(u)>.999&&e%2)x-=Math.sign(u)*.0009
   p.setXYZ(i,x,y,.0017*u*u+.0016*Math.max(0,u*.6+v*.7-.55)**2*3-.0007*Math.exp(-(((u+.064)/.03)**2)))
  }
  g.computeVertexNormals();g.rotateX(-Math.PI/2)
  if(side<0){
   // Arka yüz aynı eğriyi izler; yazısı ters çevrilince düz okunur.
   const a=g.index.array,uv=g.attributes.uv;for(let i=0;i<a.length;i+=3)[a[i],a[i+1]]=[a[i+1],a[i]]
   for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))
   g.translate(0,-.0005,0);g.computeVertexNormals()
  }
  return g
 }
 // Saksı ve bank loş odada da seçilsin: baskı, tablolar gibi kendi ışığından az bir pay taşır.
 const group=new T.Group(),print=front(),note=back()
 group.add(new T.Mesh(sheet(1),new T.MeshStandardMaterial({map:print,roughness:.42,emissive:0xffffff,emissiveMap:print,emissiveIntensity:.3})),new T.Mesh(sheet(-1),new T.MeshStandardMaterial({map:note,roughness:.85})))
 // Günlük ve son sahne aynı iki yüzü kullanır.
 group.userData.pages=[print.image,note.image];group.userData.near={value:0}
 return group
}

// Dönem tabloları: aynı köşe, o on yılın üslubunda. 1950'ler fidan, 2010'lar bankı yutan kök.
export const PAINTINGS={
 1950:{text:"Yağlıboya tablo, 1950'ler: seranın köşesi. Pirinç halkalı bir saksıda genç bir fidan, dibinde küçük bir teneke kutu. Yanında demir kollu bir bank."},
 1970:{text:"Yağlıboya tablo, 1970'ler: aynı köşe. Fidan büyümüş, saksı çatlamış. Bank yerinde."},
 1990:{text:"Pastel tablo, 1990'lar: aynı köşe. Saksı kırılmış; gövde kalınlaşmış, bankın ayağına dayanmış."},
 2010:{text:"Baskı tablo, 2010'lar: aynı köşe. Kalın bir gövde bankı yutmuş."}
}
