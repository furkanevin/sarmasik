import {salon1950,clockFace} from './salon1950.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {periods} from './period-rooms.js'

// Kaba yerleşim (graybox). Antrenin (A) arkasında 3×3'lük bir ızgara var: ortada sera (E),
// çevresinde bir halka. Halkanın altı hücresi (B1–B6) aynı sarı salonun kopyaları:
// aynı iskelet (7,2 m kare, 3,6 m aralıklı dört kolon, duvar ortasında kapılar) ama katil
// her birini başka bir kurbanın evinden, başka bir on yıldan getirdiği eşyalarla döşemiş.
// İçeri girdikçe zaman geriye akar: B1 2010'lar → B2 1990'lar → B3 1970'ler → B4 1950'ler,
// halkanın öbür yarısı ters sırayla geri döner (B5 1970'ler, B6 1990'lar). Aynı on yıla ait
// hücreler birbirinin döndürülmüş kopyasıdır; onları yalnızca küçük farklar ayırır.
// Batı −x, kuzey −z (cam kapının arkası). Tüm ölçüler oda içi, metre.
const PITCH=7.4,HALF=3.6,PILLAR=.6
const col=i=>(i-1)*PITCH,row=j=>-8.86-j*PITCH
const cell=(i,j,h,extra={})=>({x:[col(i)-HALF,col(i)+HALF],z:[row(j)-HALF,row(j)+HALF],h,...extra})
export const ROOMS={
 A:{name:'A · Antre',x:[-3.8,3.8],z:[-5,5],h:4.4},
 B1:cell(1,0,2.65,{name:"B1 · 2010'lar",era:2010,rot:0,cut:0}),
 B2:cell(0,0,2.65,{name:"B2 · 1990'lar",era:1990,rot:0,cut:1}),
 B3:cell(0,1,2.65,{name:"B3 · 1970'ler",era:1970,rot:0,cut:2}),
 B4:cell(0,2,2.65,{name:"B4 · 1950'ler",era:1950,rot:0,cut:3}),
 B5:cell(1,2,2.65,{name:"B5 · 1970'ler",era:1970,rot:-Math.PI/2,cut:4}),
 B6:cell(2,2,2.65,{name:"B6 · 1990'lar",era:1990,rot:Math.PI,cut:5,shift:true}),
 C:cell(2,0,3.0,{name:'C · Atölye'}),
 D:{name:'D · Revir',x:[4.06,10.0],z:[-5.06,3.0],h:3.0},
 E:cell(1,1,4.2,{name:'E · Sera'}),
 F:cell(2,1,3.0,{name:'F · Pompa'}),
}
// Geçitler: duvar ekseni ve konumu, açıklığın ortası, genişliği, yüksekliği. gate: oyunda
// açılması gereken geçit (cam kapı, sarmaşık perdesi); kaba yerleşimde G tuşu ikisini de açar.
const door=(id,axis,at,c,extra={})=>({id,axis,at,c,w:1.2,top:2.2,...extra})
const xa=3.7,xb=-3.7,z1=-12.56,z2=-19.96
export const DOORS=[
 door('A-B1','z',-5.16,0,{w:2.2,top:2.65,gate:'glass',reach:1.0}),
 door('A-D','x',3.98,1.5),
 door('D-C','z',-5.16,8.7),
 door('B1-C','x',xa,row(0)),
 door('B1-B2','x',xb,row(0)),
 door('B2-B3','z',z1,col(0)),
 door('B3-B4','z',z2,col(0)),
 door('B4-B5','x',xb,row(2)),
 door('B5-B6','x',xa,row(2)),
 door('B6-F','z',z2,col(2)),
 door('F-C','z',z1,col(2)),
 door('F-E','x',xa,row(1)),
 door('E-B1','z',z1,0,{w:2.0,gate:'curtain'}),
]
// Görünür camlar: seranın iki yanı ve camın ardında süren sahte salonlar (B3 batı, B5 kuzey).
const GLASS=[
 {axis:'x',at:xb,from:row(1)-HALF,to:row(1)+HALF,upper:4.2},
 {axis:'z',at:z2,from:-HALF,to:HALF,upper:4.2},
 {axis:'x',at:col(0)-HALF-.05,from:row(1)-HALF,to:row(1)+HALF,beyond:-1},
 {axis:'z',at:row(2)-HALF-.05,from:-HALF,to:HALF,beyond:-1},
]
const SKIP={B3:['w','e'],B5:['n','s'],E:['w','n']}
// Seradaki üç kök [x,z]: kova sapı gömülü, 1957'nin fidanı (bank kolu ve pirinç halka), sulama kabı ağzı gömülü.
export const ROOTS=[[-2,-18.6],[2.2,-18.7],[-2.5,-14.2]]
// 1. bulmaca: her on yılın saati başka bir saatte durmuş. Çerçevenin malzemesi, atölyedeki
// kutunun kadranlarıyla aynı; oyuncu kadranı malzemesinden tanır, rakamı saatten okur.
// İkiz hücreler aynı on yıldan olduğu için saatleri de aynı.
export const CLOCKS={
 1950:{hour:7,rim:0x3a2216,rough:.35,metal:0,name:'koyu bakalit'},
 1970:{hour:2,rim:0xd06a1c,rough:.4,metal:0,name:'turuncu'},
 1990:{hour:9,rim:0x6c7075,rough:.55,metal:0,name:'gri'},
 2010:{hour:3,rim:0xf0f0ea,rough:.22,metal:0,name:'beyaz'}}

export function house(scene,surfaces){
 const groups=new Map()
 const put=(m,g)=>{if(!groups.has(m))groups.set(m,[]);groups.get(m).push(g.index?g.toNonIndexed():g)}
 // Kutu, dünya ölçüsünde UV ile: doku metre başına tekrar eder, uzayan duvarda esnemez.
 function box(m,x0,x1,y0,y1,z0,z1,tile=1){
  const w=x1-x0,h=y1-y0,d=z1-z0,g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv
  for(let i=0;i<24;i++){
   const face=Math.floor(i/4),[a,b]=face<2?[d,h]:face<4?[w,d]:[w,h]
   uv.setXY(i,uv.getX(i)*a/tile,uv.getY(i)*b/tile)
  }
  g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);put(m,g)
 }
 const add=(g,m,x,y,z)=>{g.translate(x,y,z);put(m,g)}
 const solid=(color,roughness=.9,extra={})=>new T.MeshStandardMaterial({color,roughness,...extra})
 let seed=7
 const rnd=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 function canvasMap(w,h,draw,repeat=true){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  return t
 }
 const tiles=solid(0x574c37)
 const beyond={wall:solid(0x96753c),floor:solid(0x58402c)}
 const plenum=solid(0x0d0c09,1)
 const tones={C:solid(0x7d8a8f),D:solid(0x8c9488),E:solid(0x4f6346),F:solid(0x6c6c66)}
 const floors={C:solid(0x4d4b47),D:solid(0x9aa39a),E:solid(0x3a3328),F:solid(0x55534e,.6)}
 const lamp=new T.MeshBasicMaterial({color:0xfff2c4})
 const frame=solid(0x2b2b27,.5,{metalness:.5})
 // Cam: kir lekeleri ve dikey akıntılar onu görünür yapar; çıplak bir saydam düzlem
 // oyuncuya gidilebilir bir yer gibi görünüyordu.
 const glass=new T.MeshStandardMaterial({map:canvasMap(256,256,(c,w,h)=>{
  c.fillStyle='rgba(205,215,200,.13)';c.fillRect(0,0,w,h)
  for(let i=0;i<40;i++){const x=rnd()*w,y=rnd()*h,r=8+rnd()*30,g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,'rgba(190,190,170,.22)');g.addColorStop(1,'rgba(190,190,170,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  for(let i=0;i<26;i++){c.fillStyle='rgba(170,165,140,.16)';c.fillRect(rnd()*w,h*.55+rnd()*h*.2,1+rnd()*2,h)}
 }),roughness:.12,metalness:0,transparent:true,depthWrite:false,side:T.DoubleSide})

 // Duvar: sabit eksen üzerinde from→to boyunca, açıklıkları bırakarak. lower: alt kuşak
 // (lambri, ahşap kaplama) farklı malzemeyle.
 function wall(m,axis,at,from,to,h,side,lower){
  const cut=DOORS.filter(o=>o.axis===axis&&Math.abs(o.at-at)<.2).map(o=>[o.c-o.w/2,o.c+o.w/2,o.top]).sort((a,b)=>a[0]-b[0])
  const piece=(mat,a,b,y0,y1)=>{if(b-a<.001||y1-y0<.001)return
   const [w0,w1]=side>0?[at,at+.1]:[at-.1,at]
   axis==='x'?box(mat,w0,w1,y0,y1,a,b):box(mat,a,b,y0,y1,w0,w1)}
  const seg=(a,b,y0,y1)=>{
   if(!lower){piece(m,a,b,y0,y1);return}
   piece(lower.m,a,b,y0,Math.min(y1,lower.y));piece(m,a,b,Math.max(y0,lower.y),y1)
  }
  const clamp=v=>Math.min(to,Math.max(from,v))
  let s=from
  for(const [a,b,top] of cut){
   const a1=Math.max(s,clamp(a)),b1=clamp(b)
   if(b1<=a1)continue
   seg(s,a1,0,h);seg(a1,b1,Math.min(top,h),h);s=b1
  }
  seg(s,to,0,h)
 }
 function shell(key,wallMat,floorMat,ceilMat,lower){
  const r=ROOMS[key],[x0,x1]=r.x,[z0,z1]=r.z,H=r.h,skip=SKIP[key]??[]
  box(floorMat,x0,x1,-.13,0,z0,z1)
  if(ceilMat)box(ceilMat,x0,x1,H,H+.08,z0,z1)
  if(!skip.includes('w'))wall(wallMat,'x',x0,z0,z1,H,-1,lower)
  if(!skip.includes('e'))wall(wallMat,'x',x1,z0,z1,H,1,lower)
  if(!skip.includes('n'))wall(wallMat,'z',z0,x0,x1,H,-1,lower)
  if(!skip.includes('s'))wall(wallMat,'z',z1,x0,x1,H,1,lower)
 }
 const obstacles=[],pillars=[],clocks=[],paintings=[]
 const block=(m,x0,x1,y0,y1,z0,z1)=>{box(m,x0,x1,y0,y1,z0,z1);obstacles.push([x0,x1,z0,z1])}
 const prop=solid(0x8a6a44,.8),metal=solid(0x5c6266,.45,{metalness:.6}),root=solid(0x3b2a1a,.95),
  mark=solid(0xa0402c,.7),dark=solid(0x1d1c1a,.5),pipe=new T.MeshStandardMaterial({color:0x9fc8c8,roughness:.1,transparent:true,opacity:.35})
 // Duvar saati: on yılın malzemesinden çerçeve, tam bir saatte durmuş akrep, 12'de yelkovan.
 const clockMats={}
 for(const [era,c] of Object.entries(CLOCKS)){
  const face=era==='1950'?canvasMap(512,512,x=>clockFace(x,c.hour),false):canvasMap(512,512,x=>{
   x.scale(2,2)
   const old=era==='1970',grey=era==='1990'
   const porcelain=x.createRadialGradient(128,134,58,128,128,129)
   porcelain.addColorStop(0,old?'#f8d691':grey?'#d6ddd3':'#f2f1e8')
   porcelain.addColorStop(.83,old?'#eaba73':grey?'#afc4c4':'#e5e2db')
   porcelain.addColorStop(1,'#544c39')
   x.fillStyle=porcelain;x.fillRect(0,0,256,256)
   x.strokeStyle=old?'#561e0a':'#172023';x.fillStyle=x.strokeStyle;x.textAlign='center';x.textBaseline='middle'
   for(let i=0;i<60;i++){
    x.save();x.translate(128,128);x.rotate(i*Math.PI/30)
    x.fillRect(-.8,-117,1.6,7);x.restore()
   }
   x.font=old?'bold 24px Georgia':grey?'bold 23px Arial':'25px Arial'
   for(let k=1;k<=12;k++){const a=k/12*Math.PI*2-Math.PI/2
    x.lineWidth=k%3?3:7;x.beginPath();x.moveTo(128+Math.cos(a)*112,128+Math.sin(a)*112);x.lineTo(128+Math.cos(a)*(k%3?100:92),128+Math.sin(a)*(k%3?100:92));x.stroke()
    if(old||grey||k%3===0)x.fillText(String(k),128+Math.cos(a)*78,128+Math.sin(a)*78)}
   x.font='10px Arial';x.fillText(old?'GÜNEŞ':grey?'QUARTZ':'',128,163)
   const hand=(a,len,wid)=>{x.lineWidth=wid;x.lineCap='round';x.beginPath();x.moveTo(128-Math.cos(a)*14,128-Math.sin(a)*14);x.lineTo(128+Math.cos(a)*len,128+Math.sin(a)*len);x.stroke()}
   hand(c.hour/12*Math.PI*2-Math.PI/2,58,10);hand(-Math.PI/2,92,6)
   x.strokeStyle='#8b2111';hand(-Math.PI/2,109,1.6)
   x.beginPath();x.arc(128,128,9,0,7);x.fill()
  },false)
  clockMats[era]={rim:solid(c.rim,c.rough,{metalness:c.metal}),face:solid(0xffffff,.5,{map:face})}
 }
 // Yerel koordinat (u,v) → dünya: hücre ortası ve dönüşü. Aynı on yılın kopyaları
 // döndürüldüğünde kapılarına göre aynı görünür.
 function local(r){
  const cx=(r.x[0]+r.x[1])/2,cz=(r.z[0]+r.z[1])/2,c=Math.round(Math.cos(r.rot)),s=Math.round(Math.sin(r.rot))
  const at=(u,v)=>[cx+u*c+v*s,cz-u*s+v*c]
  return {
   at,
   // Kuzey duvarına saat (yüzü yerel +v yönüne bakar)
   clock(era,u,y){
    const [x,z]=at(u,-HALF+.04),m=clockMats[era]
    add(new T.CylinderGeometry(.2,.2,.06,32).rotateX(Math.PI/2).rotateY(r.rot),m.rim,x,y,z)
    const [fx,fz]=at(u,-HALF+.0705);add(new T.CircleGeometry(.175,32).rotateY(r.rot),m.face,fx,y,fz)
   },
  }
 }

 // Sarı hücreler
 let salon
 for(const [key,r] of Object.entries(ROOMS)){
  if(!r.era)continue
  const L=local(r)
  if(r.era===1950){
   salon=salon1950({scene,surfaces,local:L,room:r,doors:DOORS,obstacles,pillars,half:HALF,pillar:PILLAR})
  }else{
   for(const u of [-1.8,1.8])for(const v of [-1.8,1.8])pillars.push(L.at(u,v))
  }
  L.clock(r.era,-1.45,2)
  clocks.push({key,era:r.era,at:L.at(-1.45,-HALF+.1),stand:L.at(-1.45,-HALF+.93)})
  paintings.push({key,era:r.era,at:L.at(-2.65,-HALF+.11),stand:L.at(-2.65,-HALF+(key==='B1'?.82:1.5))})
 }
 const periodFloors=periods({scene,surfaces,salon,obstacles,rooms:ROOMS,local})
 // Ortak açıklığın tek iç kasası. Duvarın kesiti ve iki pervazdan önde biter.
 const jamb=surfaces.oak.clone()
 jamb.color.setHex(0xb8906c)
 const stop=surfaces.trim.clone()
 stop.color.setHex(0x835b3c)
 for(const d of DOORS){
  if(d.id==='A-B1')continue
  const depth=d.id==='A-D'?.36:.2,mid=d.id==='A-D'?3.93:d.at
  const strip=(m,u,v,low,high,w,l=0)=>{
   const a=mid+l-w/2,b=a+w
   if(d.axis==='x')box(m,a,b,low,high,d.c+u,d.c+v,1.15)
   else box(m,d.c+u,d.c+v,low,high,a,b,1.15)
  }
  const h=d.top,gap=d.w/2
  for(const side of [-1,1]){
   const x=side*gap
   strip(jamb,x-.016,x+.016,0,h-.018,depth+.032)
   strip(stop,x-.029,x+.029,0,h-.031,.041,.016)
   strip(stop,x-.023,x+.023,.009,.171,depth+.052)
  }
  strip(jamb,-gap-.018,gap+.018,h-.018,h+.027,depth+.032)
  strip(stop,-gap-.031,gap+.031,h-.031,h+.028,.041,.016)
 }

 // Camlar: ince çerçeve, 1,2 m'de bir dikme, alt süpürgelik. Seranın camı yalnız 2,65 m'ye
 // kadar; üstü seranın duvarı (sarı hücrelerin tavanı onu gizler).
 for(const g of GLASS){
  const len=g.to-g.from,mid=(g.from+g.to)/2,H=2.65
  const pane=new T.Mesh(new T.PlaneGeometry(len,H-.1),glass);pane.renderOrder=2
  if(g.axis==='x'){pane.rotation.y=Math.PI/2;pane.position.set(g.at,.1+(H-.1)/2,mid)}else pane.position.set(mid,.1+(H-.1)/2,g.at)
  scene.add(pane)
  const bar=(a,b,y0,y1,t=.025)=>g.axis==='x'?box(frame,g.at-t,g.at+t,y0,y1,a,b):box(frame,a,b,y0,y1,g.at-t,g.at+t)
  const n=Math.round(len/1.2)
  bar(g.from,g.to,0,.1,.05);bar(g.from,g.to,H-.05,H);bar(g.from,g.to,.95,1.0)
  for(let k=0;k<=n;k++){const p=g.from+k*len/n;bar(p-.025,p+.025,0,H)}
  if(g.upper)g.axis==='x'?box(tones.E,g.at-.1,g.at+.1,H,g.upper,g.from,g.to):box(tones.E,g.from,g.to,H,g.upper,g.at-.1,g.at+.1)
  if(g.beyond){
   // Camın ardında süren salon: geçilemez; yalnızca kolonlar, tavan ışıkları ve karanlık.
   const era=beyond,D=22,a0=g.from-7.4,a1=g.to+7.4,far=g.at+g.beyond*D
   const R=(u0,u1,y0,y1,w0,w1,m)=>g.axis==='x'?box(m,Math.min(w0,w1),Math.max(w0,w1),y0,y1,u0,u1):box(m,u0,u1,y0,y1,Math.min(w0,w1),Math.max(w0,w1))
   R(a0,a1,-.13,0,g.at,far,era.floor);R(a0,a1,H,H+.04,g.at,far,tiles);R(a0,a1,0,H,far,far+g.beyond*.1,plenum)
   R(a0-.1,a0,0,H,g.at,far,era.wall);R(a1,a1+.1,0,H,g.at,far,era.wall)
   for(let d=1.8;d<D;d+=3.6)for(let u=mid-9;u<a1;u+=3.6){
    const w=g.at+g.beyond*(d+.25),wl=g.at+g.beyond*(d+2.05)
    if(u>a0+.3&&u<a1-.3)R(u-.3,u+.3,0,H,w-.3,w+.3,era.wall)
    if(u+2.1<a1)R(u+1.5,u+2.1,H-.01,H+.005,wl-.6,wl+.6,lamp)
   }
  }
 }

 // İşlevli odalar
 shell('C',tones.C,floors.C,tones.C)
 shell('D',tones.D,floors.D,tones.D)
 shell('E',tones.E,floors.E,null)
 shell('F',tones.F,floors.F,tones.F)
 const E=ROOMS.E
 const roof=new T.Mesh(new T.PlaneGeometry(E.x[1]-E.x[0],E.z[1]-E.z[0]).rotateX(Math.PI/2),glass)
 roof.position.set(0,E.h,(E.z[0]+E.z[1])/2);roof.renderOrder=2;scene.add(roof)
 for(let x=E.x[0];x<=E.x[1]+.01;x+=1.2)box(frame,x-.03,x+.03,E.h,E.h+.06,E.z[0],E.z[1])

 // C: doğu duvarı boyunca tezgâh. Makas kutusu, düğmeler ve besleme çarkı puzzles.js'te.
 block(prop,10.05,11.0,0,.9,-10.4,-7.4)
 box(metal,10.94,11.0,0,2.6,-11.56,-11.44)
 // D: saklanma dolabı (açılan kapaklı gövde) ve iğnenin durduğu masa
 for(const b of [[9.95,10,0,2.1,-1,0],[8.8,10,0,.05,-1,0],[8.8,10,2.05,2.1,-1,0],[8.8,10,0,2.1,-1,-.97],[8.8,10,0,2.1,-.03,0]])box(prop,...b)
 box(dark,9.3,9.95,1.82,1.84,-.97,-.03)
 obstacles.push([8.8,10,-1,0])
 const leaf=new T.Group();leaf.position.set(8.785,0,0)
 const leafMesh=new T.Mesh(new T.BoxGeometry(.03,2.06,1).translate(0,1.05,-.5),prop);leafMesh.castShadow=leafMesh.receiveShadow=true
 const pull=new T.Mesh(new T.BoxGeometry(.03,.14,.03).translate(-.03,1.05,-.88),metal);leaf.add(leafMesh,pull);scene.add(leaf)
 block(prop,5.0,6.2,0,.8,-4.6,-3.9);box(mark,5.5,5.7,.8,.84,-4.3,-4.2)
 // E: etrafı dolaşılabilen tezgâh ve birbirine benzeyen üç kalın kök (puzzles.js).
 // Biri 1957'de dikilen fidan: gövdesinden bankın demir kolu çıkar, dibinde saksının pirinç halkası.
 block(prop,-.4,2.4,0,.9,-16.8,-15.8)
 for(const [x,z] of ROOTS)obstacles.push([x-.6,x+.6,z-.6,z+.6])
 // F: pompa, depo, cam boru, tahliye vanası, katilin servis kapısı (doğu dış duvarı)
 add(new T.CylinderGeometry(.5,.5,1.2,16),metal,5.8,.6,-17.4);obstacles.push([5.3,6.3,-17.9,-16.9])
 add(new T.CylinderGeometry(.9,.9,2.4,20),metal,9.6,1.2,-14.2);obstacles.push([8.7,10.5,-15.1,-13.3])
 add(new T.CylinderGeometry(.06,.06,4.6,10).rotateX(Math.PI/2),pipe,10.85,2.4,-16.3)
 box(metal,9.17,9.23,0,1.5,-19.86,-19.8)
 box(solid(0x241a12,.7),10.98,11.02,0,2.1,-17.6,-16.6)

 // Eşikler: iki odanın döşemesi arasındaki duvar boşluğunu kapatır.
 const floorOf=k=>ROOMS[k].era?periodFloors[ROOMS[k].era]:floors[k]
 for(const d of DOORS){
  const [a,b]=[d.c-d.w/2,d.c+d.w/2],k=d.id.split('-')[1]
  const r=d.id==='A-B1'?[-5.27,-5.09]:d.id==='A-D'?[3.8,4.1]:[d.at-.11,d.at+.11]
  d.axis==='x'?box(floorOf(k),r[0],r[1],-.13,.004,a,b):box(floorOf(k),a,b,-.13,.004,r[0],r[1])
 }

 // Sarmaşık perdesi (E–B1): çapraz lifli örgü, iki boğum. Kesme mekaniği gelene kadar G ile gizlenir.
 const weave=canvasMap(256,288,(c,w,h)=>{
  c.lineCap='round'
  for(let i=0;i<34;i++){const x=rnd()*w*1.4-w*.2,d=(rnd()<.5?1:-1)*(60+rnd()*120)
   c.strokeStyle=rnd()<.6?'#3f4a22':'#5a4a2a';c.lineWidth=3+rnd()*6
   c.beginPath();c.moveTo(x,-10);c.bezierCurveTo(x+d*.3,h*.3,x+d*.7,h*.6,x+d,h+10);c.stroke()}
  for(let i=0;i<260;i++){const x=rnd()*w,y=rnd()*h;c.fillStyle=['#2f4a1f','#3d5c26','#4f6e2c'][i%3]
   c.beginPath();c.ellipse(x,y,5+rnd()*6,3+rnd()*3,rnd()*3,0,7);c.fill()}
  for(const y of [h*.35,h*.68]){c.fillStyle='#4a3a22';c.beginPath();c.ellipse(w*.5,y,22,13,0,0,7);c.fill()}
 },false)
 const vineMat=solid(0xffffff,.85,{map:weave,alphaTest:.5,side:T.DoubleSide})
 const curtain=new T.Group()
 const kit=salon.kit
 kit.place(-kit.origin.x,z1+.134-kit.origin.z,0,()=>{
  for(let j=-5;j<=5;j++){
   kit.vine(j*.174,2.248,0,.144*Math.cos(j),-2.21,.041,.019)
  }
 })
 for(const mesh of kit.finish())curtain.add(mesh)
 for(const [z,flip] of [[z1+.06,1],[z1-.06,-1]]){
  const m=new T.Mesh(new T.PlaneGeometry(2.0,2.25),vineMat);m.scale.x=flip;m.position.set(0,1.12,z);m.castShadow=true;curtain.add(m)
 }
 scene.add(curtain)

 for(const [m,gs] of groups){
  const mesh=new T.Mesh(mergeGeometries(gs),m)
  mesh.castShadow=m!==tiles&&m!==lamp&&m!==plenum&&!m.transparent;mesh.receiveShadow=true
  scene.add(mesh)
 }
 // İşlevli odalarda tek bir loş lamba. Gölgesizler: mesafe sınırı kısa tutuldu.
 for(const [k,colr,p] of [['C',0xcfe0ff,2.2],['D',0xe9f5ea,1.1],['E',0x9fc4b0,2.6],['F',0xffd9a8,2.2]]){
  const r=ROOMS[k],l=new T.PointLight(colr,p,4.6,2)
  // D antrenin hemen yanında: lamba doğu yarısında durur, ışığı duvardan antreye sızmaz.
  l.position.set(k==='D'?8.2:(r.x[0]+r.x[1])/2,r.h-.4,(r.z[0]+r.z[1])/2);scene.add(l)
 }

 // Oda etiketleri: kaba yerleşimde hangi odada olunduğu okunsun (L tuşu).
 const labels=new T.Group()
 for(const [k,r] of Object.entries(ROOMS)){
  if(k==='A'||r.era)continue
  const map=canvasMap(512,96,(c,w,h)=>{c.font='bold 54px Arial';c.textAlign='center';c.fillStyle='#ffffffd8';c.strokeStyle='#000a';c.lineWidth=8;c.strokeText(r.name,w/2,66);c.fillText(r.name,w/2,66)},false)
  const s=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));s.scale.set(2.2,.41,1)
  s.position.set((r.x[0]+r.x[1])/2,Math.min(r.h,2.65)-.45,(r.z[0]+r.z[1])/2);labels.add(s)
 }
 scene.add(labels)

 return {labels,pillars,obstacles,curtain,cabinet:leaf,clocks,paintings,salon,
  // Etkileşim için işaret kutuları [x0,x1,y0,y1,z0,z1]
  spots:{service:[10.9,11.05,0,2.1,-17.6,-16.6],curtain:[-1,1,0,2.25,z1-.1,z1+.1]}}
}

// Yürünebilir alan: oda dikdörtgenleri (oyuncu yarıçapı kadar içeride), açık geçitler
// ve engeller. Antrenin kendi kuralları (merdiven, bavullar, konsol) main.js'te kalır.
export function walkable({obstacles,pillars},radius=.37){
 const rooms=Object.entries(ROOMS).filter(([k])=>k!=='A').map(([,r])=>r)
 const open=new Set()
 const passages=DOORS.map(d=>{
  const half=d.w/2-radius,reach=d.reach??.16+radius+.12
  const span=[d.c-half,d.c+half],across=[d.at-reach,d.at+reach]
  return {gate:d.gate,id:d.id,...(d.axis==='x'?{x:across,z:span}:{x:span,z:across})}
 })
 const blocked=(a,b)=>obstacles.some(([x0,x1,z0,z1])=>a>x0-radius&&a<x1+radius&&b>z0-radius&&b<z1+radius)||
  pillars.some(([x,z])=>Math.abs(a-x)<PILLAR/2+radius&&Math.abs(b-z)<PILLAR/2+radius)
 return {
  open,
  inside(a,b){
   return rooms.some(r=>a>r.x[0]+radius&&a<r.x[1]-radius&&b>r.z[0]+radius&&b<r.z[1]-radius)&&!blocked(a,b)
  },
  passage(a,b){
   return passages.some(p=>(!p.gate||open.has(p.gate))&&a>p.x[0]&&a<p.x[1]&&b>p.z[0]&&b<p.z[1])
  }
 }
}
