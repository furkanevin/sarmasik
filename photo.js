import * as T from 'three'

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
function front(){
 const t=texture(PX,PY,(x,w,h)=>{x.fillStyle='#b7a47e';x.fillRect(0,0,w,h)})
 new T.ImageLoader().load(window.embedded?.['salon-1950-resimler.jpg']||'/salon-1950-resimler.jpg',img=>{
  const x=t.image.getContext('2d'),k=img.width/1448,m=24
  // side: kaynağın sol üstü [sx,sy], hedefte dx'ten başlar; aileye bakan kenarı fade kadar erir.
  const side=(sx,sw,dx,fade,left)=>{
   const c=document.createElement('canvas');c.width=sw;c.height=542;const p=c.getContext('2d')
   p.filter='grayscale(1) contrast(1.05) brightness(1.02) sepia(.42)';p.drawImage(img,sx*k,0,sw*k,542*k,0,0,sw,542);p.filter='none'
   p.globalCompositeOperation='destination-in';const g=p.createLinearGradient(left?sw-fade:0,0,left?sw:fade,0)
   g.addColorStop(0,left?'#000':'#0000');g.addColorStop(1,left?'#0000':'#000');p.fillStyle=g;p.fillRect(0,0,sw,542);x.drawImage(c,dx,m)
  }
  const at=m+262
  x.filter='brightness(1.16)';x.drawImage(img,724*k,0,724*k,542*k,at,m,724,542);x.filter='none';side(108,290,m,34,true);side(376,276,at+700,40,false)
  // Baskının ortak tonu, kenarlara doğru solma ve yılların izi
  x.globalCompositeOperation='multiply';x.fillStyle='#e6d2aa';x.fillRect(0,0,PX,PY);x.globalCompositeOperation='source-over'
  const v=x.createRadialGradient(PX/2,PY/2,PY*.5,PX/2,PY/2,PX*.56);v.addColorStop(0,'#d9c08a00');v.addColorStop(1,'#c9ae763c');x.fillStyle=v;x.fillRect(0,0,PX,PY)
  let n=1957;const r=()=>(n=n*16807%2147483647)/2147483647
  for(let i=0;i<2600;i++){x.fillStyle=i%2?'#2a1d1018':'#fff6de1a';x.fillRect(r()*PX,r()*PY,1+r()*2,1+r()*2)}
  x.lineCap='round';for(let i=0;i<22;i++){const a=r()*PX,b=r()*PY,l=20+r()*90,q=(r()-.5)*1.6;x.strokeStyle=`rgba(244,232,204,${.15+r()*.4})`;x.lineWidth=.6+r()*1.2;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+l*.5,b+l*q*.3,a+l,b+l*q);x.stroke()}
  // Ortadan bir kez katlanmış
  for(const [o,c,w] of [[-2,'#1c120850',2],[0,'#f0e4c6c0',1.6],[2,'#fff3d440',3]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();for(let y=0;y<=PY;y+=12)x.lineTo(PX*.527+o+2*Math.sin(y*.13),y);x.stroke()}
  x.strokeStyle='#ece0c4';x.lineWidth=m*2;x.strokeRect(0,0,PX,PY);x.strokeStyle='#8f7a5455';x.lineWidth=1.5;x.strokeRect(m,m,PX-2*m,PY-2*m)
  for(const [a,b,q] of [[PX-30,PY-14,60],[12,18,34]]){const g=x.createRadialGradient(a,b,2,a,b,q);g.addColorStop(0,'#7a52287a');g.addColorStop(1,'#7a522800');x.fillStyle=g;x.fillRect(a-q,b-q,2*q,2*q)}
  t.needsUpdate=true
 })
 return t
}

// Fotoğrafın arkası: el yazısıyla tarih ve not.
function back(){
 return texture(512,236,x=>{
  x.fillStyle='#e2d6ba';x.fillRect(0,0,512,236)
  let n=7;const r=()=>(n=n*16807%2147483647)/2147483647
  for(let i=0;i<900;i++){x.fillStyle=i%2?'#8a744f1a':'#ffffff22';x.fillRect(r()*512,r()*236,2+r()*4,2)}
  x.strokeStyle='#8a744f40';x.lineWidth=3;x.beginPath();x.moveTo(272,0);x.lineTo(274,236);x.stroke()
  x.fillStyle='#3a2d1f';x.font='italic 34px "Segoe Print", Georgia'
  x.fillText('Ağustos 1957',26,54);x.font='italic 26px "Segoe Print", Georgia';x.fillText('Sera kurulurken.',26,104);x.fillText('Hepimiz buradayız.',26,148)
  x.font='italic 23px "Segoe Print", Georgia';x.fillText('İlk yıl özde.',300,54);x.fillText('Her yeni yıl',300,88);x.fillText('bir dış halkada.',300,122)
  x.strokeStyle='#70563e';x.lineWidth=2;for(let k=1;k<=4;k++){x.beginPath();x.ellipse(384+k,180,11*k,9*k,-.4,0,Math.PI*2);x.stroke()}
  x.strokeStyle='#7a5a8a70';x.lineWidth=3;x.strokeRect(28,176,150,38);x.fillStyle='#7a5a8a90';x.font='bold 19px Georgia';x.fillText('FOTO  LÂLE',42,202)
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
 const group=new T.Group(),print=front()
 group.add(new T.Mesh(sheet(1),new T.MeshStandardMaterial({map:print,roughness:.42,emissive:0xffffff,emissiveMap:print,emissiveIntensity:.3})),new T.Mesh(sheet(-1),new T.MeshStandardMaterial({map:back(),roughness:.85})))
 return group
}

// Dönem tabloları: aynı köşe, o on yılın üslubunda. 1950'ler fidan, 2010'lar bankı yutan kök.
export const PAINTINGS={
 1950:{text:"Yağlıboya tablo, 1950'ler: seranın köşesi. Pirinç halkalı bir saksıda genç bir fidan, dibinde küçük bir teneke kutu. Yanında demir kollu bir bank."},
 1970:{text:"Yağlıboya tablo, 1970'ler: aynı köşe. Fidan büyümüş, saksı çatlamış. Bank yerinde."},
 1990:{text:"Pastel tablo, 1990'lar: aynı köşe. Saksı kırılmış; gövde kalınlaşmış, bankın ayağına dayanmış."},
 2010:{text:"Baskı tablo, 2010'lar: aynı köşe. Kalın bir gövde bankı yutmuş."}
}
