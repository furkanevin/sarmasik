import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Kaba yerleşim (graybox): tasarım belgesindeki altı oda, gerçek ölçülerle.
// Şemadaki yatay eksen (A → B → E) kuzeye, yani cam kapının arkasına (−z) uzanır;
// düşey eksen (A → D) doğuya (+x) iner. Antre (A) room.js'te kurulu, burada yalnızca
// bağlantıları var. Tüm ölçüler oda içi (duvar yüzü) koordinatlarıdır, metre cinsinden.
export const ROOMS={
 A:{name:'A · Antre',x:[-3.8,3.8],z:[-5,5],h:4.4},
 B:{name:'B · Sarı salon',x:[-3.8,7.0],z:[-16.0,-5.26],h:2.65},
 C:{name:'C · Atölye',x:[7.2,14.0],z:[-12.4,-5.26],h:3.0},
 D:{name:'D · Revir',x:[4.06,10.0],z:[-5.06,3.0],h:3.0},
 E:{name:'E · Sera',x:[-3.8,7.0],z:[-24.0,-16.2],h:4.2},
 F:{name:'F · Pompa',x:[7.2,14.0],z:[-20.0,-12.6],h:3.0},
}
// Geçitler: duvar, açıklığın ortası, genişliği ve yüksekliği. gate: oyunda açılması
// gereken geçit (cam kapı, sarmaşık perdesi). Kaba yerleşimde G tuşu ikisini de açar.
export const DOORS=[
 {id:'A-B',axis:'z',at:-5.16,c:0,w:2.2,top:3.45,gate:'glass',reach:1.0},
 {id:'A-D',axis:'x',at:3.98,c:1.5,w:1.2,top:2.2},
 {id:'B-C',axis:'x',at:7.1,c:-9.0,w:1.2,top:2.2},
 {id:'D-C',axis:'z',at:-5.16,c:8.7,w:1.2,top:2.2},
 {id:'C-F',axis:'z',at:-12.5,c:11.1,w:1.2,top:2.2},
 {id:'E-F',axis:'x',at:7.1,c:-19.0,w:1.2,top:2.2},
 {id:'B-E',axis:'z',at:-16.1,c:1.6,w:2.0,top:2.2,gate:'curtain'},
]
const PILLAR=.6,BAY=3.6

export function house(scene){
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
 const solid=(color,roughness=.9,extra={})=>new T.MeshStandardMaterial({color,roughness,...extra})
 function canvasMap(w,h,draw,repeat=true){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  return t
 }
 // Sarı salon: soluk desenli duvar kâğıdı, 60 cm asma tavan karoları, ıslak halı.
 const paper=canvasMap(256,256,(c,w,h)=>{
  c.fillStyle='#c9b768';c.fillRect(0,0,w,h)
  c.strokeStyle='#b29f52';c.lineWidth=3
  for(let x=0;x<w;x+=32){c.beginPath();for(let y=0;y<=h;y+=32)c.lineTo(x+(y/32%2?16:0),y);c.stroke()}
 })
 const tiles=canvasMap(128,128,(c,w,h)=>{
  c.fillStyle='#d8cfa2';c.fillRect(0,0,w,h);c.strokeStyle='#8f8660';c.lineWidth=5;c.strokeRect(0,0,w,h)
 })
 const carpet=canvasMap(128,128,(c,w,h)=>{
  c.fillStyle='#857233';c.fillRect(0,0,w,h)
  for(let i=0;i<1500;i++){c.fillStyle=Math.random()<.5?'#6f5e2618':'#a08a4418';c.fillRect(Math.random()*w,Math.random()*h,2,2)}
 })
 const yellow=solid(0xffffff,.95,{map:paper}),ceiling=solid(0xffffff,.9,{map:tiles})
 const wet=solid(0xffffff,.55,{map:carpet}),plenum=solid(0x0d0c09,1)
 const tones={C:solid(0x7d8a8f),D:solid(0x8c9488),E:solid(0x4f6346),F:solid(0x6c6c66)}
 const floors={C:solid(0x4d4b47),D:solid(0x9aa39a),E:solid(0x3a3328),F:solid(0x55534e,.6)}
 const lamp=new T.MeshBasicMaterial({color:0xfff2c4})
 const glass=new T.MeshStandardMaterial({color:0xcfd8cf,roughness:.05,metalness:0,transparent:true,opacity:.14,depthWrite:false})

 // Duvar: sabit eksen üzerinde from→to boyunca, açıklıkları bırakarak.
 function wall(m,axis,at,from,to,h,openings=[],t=.1,side=1){
  const cut=openings.filter(o=>o.axis===axis&&Math.abs(o.at-at)<.2).map(o=>[o.c-o.w/2,o.c+o.w/2,o.top]).sort((a,b)=>a[0]-b[0])
  let s=from
  const seg=(a,b,y0,y1)=>{if(b-a<.001||y1-y0<.001)return
   const [w0,w1]=side>0?[at,at+t]:[at-t,at]
   axis==='x'?box(m,w0,w1,y0,y1,a,b):box(m,a,b,y0,y1,w0,w1)}
  const clamp=v=>Math.min(to,Math.max(from,v))
  for(const [a,b,top] of cut){
   const a1=Math.max(s,clamp(a)),b1=clamp(b)
   if(b1<=a1)continue
   seg(s,a1,0,h);seg(a1,b1,Math.min(top,h),h);s=b1
  }
  seg(s,to,0,h)
 }
 // Her oda kendi duvarını iç yüzünün dışına örer; komşu iki odanın duvarı arka arkaya biner.
 function shell(key,wallMat,floorMat,ceilMat,{wallH,ceilY,skip=[]}={}){
  const r=ROOMS[key],[x0,x1]=r.x,[z0,z1]=r.z,H=wallH??r.h
  box(floorMat,x0,x1,-.13,0,z0,z1)
  if(ceilMat)box(ceilMat,x0,x1,ceilY??r.h,(ceilY??r.h)+.08,z0,z1,.6)
  if(!skip.includes('w'))wall(wallMat,'x',x0,z0,z1,H,DOORS,.1,-1)
  if(!skip.includes('e'))wall(wallMat,'x',x1,z0,z1,H,DOORS,.1,1)
  if(!skip.includes('n'))wall(wallMat,'z',z0,x0,x1,H,DOORS,.1,-1)
  if(!skip.includes('s'))wall(wallMat,'z',z1,x0,x1,H,DOORS,.1,1)
 }

 // B · Sarı salon. Asma tavan 2,65 m; duvarlar 3,7 m'ye kadar çıkar, aradaki karanlık
 // boşluk antrenin cam kapısının üst camlarından görünür. Batı duvarı geçilemeyen bir
 // camdır: kolonlar ve tavan ışıkları ardında sürer.
 const B=ROOMS.B
 shell('B',yellow,wet,null,{wallH:3.7,skip:['w']})
 box(plenum,B.x[0]-.1,B.x[1]+.1,3.7,3.78,B.z[0]-.1,B.z[1]+.1)
 // Üçüncü bölmede tavan ızgarası yarım karo kayar (ölçek hatası).
 for(let k=0;k<3;k++){
  const z1=B.z[1]-k*BAY,z0=k===2?B.z[0]:z1-BAY,g=new T.BoxGeometry(B.x[1]-B.x[0],.04,z1-z0),uv=g.attributes.uv
  for(let i=0;i<24;i++)uv.setXY(i,uv.getX(i)*(B.x[1]-B.x[0])/.6+(k===2?.5:0),uv.getY(i)*(z1-z0)/.6)
  g.translate((B.x[0]+B.x[1])/2,B.h+.02,(z0+z1)/2);put(ceiling,g)
 }
 // Antre tavanı boşluğu: cam kapının üstündeki geçiş
 box(plenum,-1.1,1.1,3.45,3.7,-5.26,-5.16)
 const glassWall=new T.Mesh(new T.PlaneGeometry(B.z[1]-B.z[0],3.7).rotateY(Math.PI/2),glass)
 glassWall.position.set(B.x[0],1.85,(B.z[0]+B.z[1])/2);glassWall.renderOrder=2;scene.add(glassWall)
 // Kolonlar ve tavan panelleri; antre ile kolonların hizası cam kapıyı ortalamaz,
 // böylece kapının ardındaki ilk kolon kadrajı böler.
 const pillars=[]
 for(let x=-2.0-BAY*5;x<B.x[1];x+=BAY)for(const z of [B.z[1]-BAY,B.z[1]-2*BAY]){
  if(x>B.x[0])pillars.push([x,z])
  box(yellow,x-PILLAR/2,x+PILLAR/2,0,B.h,z-PILLAR/2,z+PILLAR/2,.5)
 }
 for(let x=-.48-BAY*5;x<B.x[1]-.4;x+=BAY)for(let z=-7.0;z>B.z[0]+.5;z-=1.8){
  box(lamp,x-.3,x+.3,B.h-.01,B.h+.005,z-.6,z+.6)
 }
 // Camın ardındaki sonsuz salon: zemin ve tavan, geçilemez.
 box(wet,-22,B.x[0],-.13,0,B.z[0],B.z[1]);box(plenum,-22,B.x[0],B.h,B.h+.04,B.z[0],B.z[1])
 // Uzakta karanlık bir duvar; camın ardındaki salonun kuzey ve güney duvarları
 box(plenum,-22.1,-22,0,B.h,B.z[0],B.z[1])
 box(yellow,-22,B.x[0],0,B.h,B.z[0]-.1,B.z[0]);box(yellow,-22,B.x[0],0,B.h,B.z[1],B.z[1]+.1)

 // C · Atölye, D · Revir, E · Sera, F · Pompa
 shell('C',tones.C,floors.C,tones.C)
 shell('D',tones.D,floors.D,tones.D)
 shell('E',tones.E,floors.E,null)
 shell('F',tones.F,floors.F,tones.F)
 // Seranın cam çatısı ve dikmeleri
 const E=ROOMS.E
 const roof=new T.Mesh(new T.PlaneGeometry(E.x[1]-E.x[0],E.z[1]-E.z[0]).rotateX(Math.PI/2),glass)
 roof.position.set((E.x[0]+E.x[1])/2,E.h,(E.z[0]+E.z[1])/2);roof.renderOrder=2;scene.add(roof)
 const mullion=solid(0x2b2f28,.6,{metalness:.4})
 for(let x=E.x[0];x<=E.x[1]+.01;x+=1.35)box(mullion,x-.03,x+.03,E.h,E.h+.06,E.z[0],E.z[1])
 // Eşikler: iki odanın döşemesi arasındaki duvar boşluğunu kapatır. A–D geçidi antrenin
 // doğu duvarında; antre duvarı room.js'te açıklıkla kuruldu.
 const sill={'A-B':wet,'A-D':floors.D,'B-C':floors.C,'D-C':floors.C,'C-F':floors.F,'E-F':floors.F,'B-E':wet}
 for(const d of DOORS){
  const [a,b]=[d.c-d.w/2,d.c+d.w/2],r=d.id==='A-B'?[-5.27,-5.09]:d.id==='A-D'?[3.8,4.1]:[d.at-.11,d.at+.11]
  d.axis==='x'?box(sill[d.id],r[0],r[1],-.13,.004,a,b):box(sill[d.id],a,b,-.13,.004,r[0],r[1])
 }

 // Yer tutucular (bulmaca ve saklanma nesneleri). Renkler yalnızca okunurluk için.
 const prop=solid(0x8a6a44,.8),metal=solid(0x5c6266,.45,{metalness:.6}),root=solid(0x3b2a1a,.95),
  mark=solid(0xa0402c,.7),pipe=new T.MeshStandardMaterial({color:0x9fc8c8,roughness:.1,transparent:true,opacity:.35})
 const obstacles=[]
 const block=(m,x0,x1,y0,y1,z0,z1,solidFoot=true)=>{box(m,x0,x1,y0,y1,z0,z1);if(solidFoot)obstacles.push([x0,x1,z0,z1])}
 // B: üç benzer duvar paneli (1. bulmaca) ve saat
 for(const x of [-3.0,-1.8,-.6])box(mark,x-.4,x+.4,.12,1.9,B.z[0],B.z[0]+.04)
 box(prop,5.6,6.2,1.9,2.4,B.z[1]-.04,B.z[1])
 // C: tezgâh ve makas kutusu, üç düğme, besleme çarkı
 block(prop,10.0,12.4,0,.9,-7.0,-6.2);box(mark,10.9,11.5,.9,1.15,-6.8,-6.4)
 for(const z of [-9.9,-9.6,-9.3])box(mark,13.96,14.0,1.2,1.32,z-.06,z+.06)
 add(new T.TorusGeometry(.22,.035,8,24).rotateY(Math.PI/2),metal,13.9,1.4,-11.2)
 // D: saklanma dolabı ve iğnenin durduğu masa
 block(prop,8.8,10.0,0,2.1,-1.0,.0);block(prop,5.0,6.2,0,.8,-4.6,-3.9)
 box(mark,5.5,5.7,.8,.84,-4.3,-4.2)
 // E: etrafı dolaşılabilen tezgâh, zehirli ana kök, üç saksı
 block(prop,1.6,4.4,0,.9,-20.6,-19.6)
 const rootGeo=new T.CylinderGeometry(.35,.6,4.2,10);rootGeo.translate(-1.6,2.1,-22.2);put(root,rootGeo)
 obstacles.push([-2.2,-1.0,-22.8,-21.6])
 for(const [i,x] of [4.4,5.2,6.0].entries()){
  const pot=new T.CylinderGeometry(.18,.13,.32+i*.02,12);pot.translate(x,.17,-23.6);put(prop,pot)
 }
 // F: pompa, depo, cam boru, tahliye vanası, katilin servis kapısı (dışarıdan)
 const pump=new T.CylinderGeometry(.5,.5,1.2,16);pump.translate(9.0,.6,-17.0);put(metal,pump)
 obstacles.push([8.5,9.5,-17.5,-16.5])
 const tank=new T.CylinderGeometry(.9,.9,2.4,20);tank.translate(12.6,1.2,-14.2);put(metal,tank)
 obstacles.push([11.7,13.5,-15.1,-13.3])
 const tube=new T.CylinderGeometry(.06,.06,4.8,10).rotateX(Math.PI/2);tube.translate(13.85,1.8,-16.2);put(pipe,tube)
 add(new T.TorusGeometry(.16,.03,8,24),metal,9.0,1.5,-19.95)
 box(solid(0x241a12,.7),13.98,14.02,0,2.1,-18.6,-17.6)

 function add(g,m,x,y,z){g.translate(x,y,z);put(m,g)}
 for(const [m,gs] of groups){
  const mesh=new T.Mesh(mergeGeometries(gs),m)
  // Asma tavan ve sera çatısı pencere ışığını kesmesin: ışık tavandaki panelden geliyor.
  mesh.castShadow=m!==ceiling&&m!==lamp&&m!==plenum&&!m.transparent;mesh.receiveShadow=true
  scene.add(mesh)
 }

 // Işıklar: sarı salonda tavan floresanları, diğer odalarda tek bir loş lamba. Mesafe
 // sınırları duvardan komşu odaya ışık sızmasın diye kısa tutuldu.
 for(const [x,z] of [[1.6,-12.0],[5.2,-12.0],[1.6,-14.6],[5.2,-9.6]]){
  const l=new T.PointLight(0xfff0c0,5,5,2);l.position.set(x,B.h-.15,z);scene.add(l)
 }
 for(const [k,col,p] of [['C',0xcfe0ff,2.2],['D',0xe9f5ea,1.1],['E',0x9fc4b0,2.6],['F',0xffd9a8,2.2]]){
  const r=ROOMS[k],l=new T.PointLight(col,p,4.6,2)
  // D antrenin hemen yanında: lamba doğu yarısında durur, ışığı duvardan antreye sızmaz.
  l.position.set(k==='D'?8.2:(r.x[0]+r.x[1])/2,r.h-.4,(r.z[0]+r.z[1])/2);scene.add(l)
 }

 // Oda etiketleri: kaba yerleşimde öğrenciler hangi odada olduklarını okusun (L tuşu).
 const labels=new T.Group()
 for(const [k,r] of Object.entries(ROOMS)){
  if(k==='A')continue
  const map=canvasMap(512,96,(c,w,h)=>{c.font='bold 54px Arial';c.textAlign='center';c.fillStyle='#ffffffd8';c.strokeStyle='#000a';c.lineWidth=8;c.strokeText(r.name,w/2,66);c.fillText(r.name,w/2,66)},false)
  const s=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));s.scale.set(2.2,.41,1)
  s.position.set((r.x[0]+r.x[1])/2,Math.min(r.h,2.65)-.45,(r.z[0]+r.z[1])/2);labels.add(s)
 }
 scene.add(labels)

 return {labels,pillars,obstacles}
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
