import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const pi=Math.PI
const W=.48,STILE=.044,THICK=.034,HT=THICK/2,HW=W/2
const IW=W/2-STILE,Y_BOT=.105,Y_MID=.76,Y_MID_TOP=.815,Y_TOP=1.71
const TILE=.192,CELLS=8,CELL=64,TEX=CELLS*CELL
const TEAR_Y=1.25

// Seamless 1970'ler hazeran örgü dokusu: sekizgen açıklıklar, çapraz ve dik şeritler.
function weaveMap(k){
 const seed=1974
 let s=seed
 const rnd=()=>(s=Math.imul(s,48271)>>>0)/4294967296
 // Hücre başına hafif renk sapması, döşeme sınırında da aynı kalır.
 const tone=Array.from({length:CELLS*CELL},()=>(rnd()-.5)*14)
 const cellTone=(gx,gy)=>tone[(((gy%CELLS)+CELLS)%CELLS)*CELLS+(((gx%CELLS)+CELLS)%CELLS)]
 return k.texture(TEX,TEX,(c,w,h)=>{
  c.clearRect(0,0,w,h)
  const strip=(x0,y0,x1,y1,width,shift,shadow)=>{
   const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len,nx=-uy,ny=ux
   c.save()
   c.translate(x0,y0)
   c.rotate(Math.atan2(dy,dx))
   if(shadow){
    c.save()
    c.globalCompositeOperation='source-atop'
    c.fillStyle='rgba(28,16,6,.52)'
    c.fillRect(-3,-width/2-3.4,len+6,width+6.8)
    c.restore()
   }
   const g=c.createLinearGradient(0,-width/2,0,width/2)
   const r0=Math.round(142+shift),g0=Math.round(104+shift*.8),b0=Math.round(60+shift*.5)
   const r1=Math.round(212+shift),g1=Math.round(176+shift*.8),b1=Math.round(118+shift*.5)
   const r2=Math.round(178+shift),g2=Math.round(138+shift*.8),b2=Math.round(86+shift*.5)
   g.addColorStop(0,`rgb(${r0},${g0},${b0})`)
   g.addColorStop(.28,`rgb(${r1},${g1},${b1})`)
   g.addColorStop(.55,`rgb(${r2},${g2},${b2})`)
   g.addColorStop(.82,`rgb(${r1-12},${g1-12},${b1-10})`)
   g.addColorStop(1,`rgb(${r0-16},${g0-14},${b0-10})`)
   c.fillStyle=g
   c.fillRect(0,-width/2,len,width)
   // İnce lif çizgileri
   for(let f=-width*.4;f<=width*.4;f+=2.2){
    c.fillStyle=Math.sin(f*4.3+shift)>.1?'rgba(72,44,18,.22)':'rgba(246,226,184,.18)'
    c.fillRect(0,f,len,.9)
   }
   // Koyu kenar hattı: yakından keskin örgü sınırı
   c.fillStyle='rgba(58,34,14,.55)'
   c.fillRect(0,-width/2,len,1.1)
   c.fillRect(0,width/2-1.1,len,1.1)
   c.restore()
   void ux;void uy;void nx;void ny
  }
  // Alt kat: çapraz +45 ve -45 derece şeritler
  for(let gy=-1;gy<=CELLS;gy++)for(let gx=-1;gx<=CELLS;gx++){
   const x=gx*CELL,y=gy*CELL,sh=cellTone(gx,gy)
   strip(x-CELL*.12,y+CELL*.62,x+CELL*.62,y-CELL*.12,10.8,sh-6,false)
   strip(x+CELL*.38,y+CELL*1.12,x+CELL*1.12,y+CELL*.38,10.8,sh-6,false)
  }
  for(let gy=-1;gy<=CELLS;gy++)for(let gx=-1;gx<=CELLS;gx++){
   const x=gx*CELL,y=gy*CELL,sh=cellTone(gx+3,gy+1)
   strip(x+CELL*.38,y-CELL*.12,x+CELL*1.12,y+CELL*.62,10.8,sh+2,true)
   strip(x-CELL*.12,y+CELL*.38,x+CELL*.62,y+CELL*1.12,10.8,sh+2,true)
  }
  // Üst kat: dikey ve yatay hasır şeritler, bir üstten bir alttan
  for(let gy=-1;gy<=CELLS;gy++)for(let gx=-1;gx<=CELLS;gx++){
   const x=gx*CELL,y=gy*CELL,sh=cellTone(gx,gy+2),over=(gx+gy)&1
   if(over){
    strip(x,y-2,x,y+CELL+2,17.4,sh+4,true)
    strip(x-2,y,x+CELL+2,y,17.4,sh+6,true)
   }else{
    strip(x-2,y,x+CELL+2,y,17.4,sh+4,true)
    strip(x,y-2,x,y+CELL+2,17.4,sh+6,true)
   }
  }
  // Kesişimlerde çok hafif yaşlanma izi; deliklere taşmasın.
  c.save()
  c.globalCompositeOperation='source-atop'
  c.fillStyle='rgba(38,22,8,.14)'
  for(let i=0;i<320;i++){
   const px=rnd()*w,py=rnd()*h
   c.beginPath()
   c.arc(px,py,.6+rnd()*1.6,0,2*pi)
   c.fill()
  }
  c.restore()
 })
}

// Göz hizasında yırtık / gevşek aralık konturu (orta kanat üst bölmesi)
const TEAR=[
 [-.056,.004],[-.049,.017],[-.031,.026],[-.010,.028],[.015,.024],[.037,.027],
 [.054,.014],[.059,-.003],[.049,-.018],[.031,-.026],[.007,-.024],[-.016,-.029],
 [-.039,-.022],[-.053,-.011]
]

// Doku lif yönü k.wood ile aynı: yatay çıtada X ekseni V'ye gider.
function beam(k,mat,x,y,z,w,h,d,r=.0045){
 const g=new RoundedBoxGeometry(w,h,d,2,r),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
 const tile=.9,flat=w>h
 for(let i=0;i<p.count;i++){
  const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i))
  const px=p.getX(i),py=p.getY(i),pz=p.getZ(i)
  let a,b
  if(ax>=ay&&ax>=az){a=pz;b=py}
  else if(ay>=ax&&ay>=az){a=px;b=pz}
  else{a=px;b=py}
  if(flat)[a,b]=[b,a]
  uv.setXY(i,a/tile,b/tile)
 }
 k.add(g,mat,x,y,z)
}

function panelGeo(y0,y1,hole=false){
 let g
 if(!hole){
  g=new T.PlaneGeometry(IW*2,y1-y0,1,1)
  g.translate(0,(y0+y1)/2,0)
 }else{
  const shape=new T.Shape()
  shape.moveTo(-IW,y0);shape.lineTo(IW,y0);shape.lineTo(IW,y1);shape.lineTo(-IW,y1);shape.closePath()
  const path=new T.Path()
  TEAR.forEach(([x,y],i)=>{const px=x,py=TEAR_Y+y;if(i===0)path.moveTo(px,py);else path.lineTo(px,py)})
  path.closePath()
  shape.holes.push(path)
  g=new T.ShapeGeometry(shape,1)
 }
 const p=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+IW)/TILE,(p.getY(i)-y0)/TILE)
 g.computeVertexNormals()
 return g
}

// Yırtık kenarından dışa ve içe kıvrılan kırık hasır uçları (aynı malzemeden, ek çizim yok).
function frayedEnds(k,wicker){
 let s=7411
 const rnd=()=>(s=Math.imul(s,48271)>>>0)/4294967296
 for(let i=0;i<TEAR.length;i++){
  const [tx,ty]=TEAR[i],len=.012+rnd()*.018,dir=i%2?1:-1
  const out=Math.hypot(tx,ty*1.8)||1,nx=tx/out,ny=(ty*1.8)/out
  const bend=(rnd()-.5)*.012
  const pts=[
   new T.Vector3(tx+nx*.003,TEAR_Y+ty+ny*.002,0),
   new T.Vector3(tx-nx*len*.45+bend*.3,TEAR_Y+ty-ny*len*.35+bend,dir*(.004+rnd()*.007)),
   new T.Vector3(tx-nx*len*.85+bend,TEAR_Y+ty-ny*len*.65+bend*1.4,dir*(.011+rnd()*.014))
  ]
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),6,.0021,5,false)
  const uv=g.attributes.uv
  // Dokunun x=0..7 pikselindeki dolu dikey şeride oturt: ek malzeme gerekmez.
  for(let j=0;j<uv.count;j++)uv.setX(j,.002+uv.getX(j)*.008)
  k.add(g,wicker)
 }
}

function hingeLeaf(k,brass,x,y,z){
 k.add(new T.BoxGeometry(.019,.056,.003),brass,x,y,z)
 for(const dy of [-.017,0,.017])k.ball(brass,x,y+dy,z-.0018,.0022,.0022,.0013)
}

function hingeSet(k,brass,x,side){
 for(const y of [.30,.96,1.56]){
  k.add(new T.CylinderGeometry(.0055,.0055,.064,10),brass,x,y,-HT)
  for(const dy of [-.034,.034])k.ball(brass,x,y+dy,-HT,.005,.004,.005)
  hingeLeaf(k,brass,x-side*.0115,y,-HT-.0015)
 }
}

// Üç kanatlı, ceviz çerçeveli, hasır örgülü 1970'ler paravanı.
// cx, cz: orta kanat merkezi (oda yerel ekseni). yaw: saklanan oyuncunun bakış yönü.
export function paravan(k,cx,cz,yaw){
 const walnut=k.wood.clone()
 walnut.onBeforeCompile=k.wood.onBeforeCompile
 walnut.customProgramCacheKey=k.wood.customProgramCacheKey
 walnut.color.setHex(0x7a5032)
 walnut.roughness=.62

 const map=weaveMap(k)
 const wicker=k.mat(0xffffff,.88,{map,bumpMap:map,bumpScale:.0045,alphaTest:.44,side:T.DoubleSide,shadowSide:T.DoubleSide})
 wicker.onBeforeCompile=k.wood.onBeforeCompile
 wicker.customProgramCacheKey=k.wood.customProgramCacheKey
 const brass=k.brass

 const foldL=.384,foldR=.908 // 22° güney duvara, 52° doğu cama doğru katlanır

 // Kanadı ve iç çıtalarını kendi yerel (0,0,0) merkezinde kurar.
 function wing(h,torn){
  const topY=h-.085
  // İki dikme + pirinç ayak pabuçları
  for(const s of [-1,1]){
   const sx=s*(HW-STILE/2)
   beam(k,walnut,sx,.042+(h-.042)/2,0,STILE,h-.042,THICK,.0048)
   beam(k,walnut,sx,.021,0,STILE-.006,.042,THICK-.006,.003)
   k.add(new T.BoxGeometry(STILE-.002,.032,THICK-.002),brass,sx,.016,0)
   k.add(new T.BoxGeometry(STILE-.001,.004,THICK-.001),brass,sx,.033,0)
  }
  // Alt, orta ve üst kayıtlar + ince taç çıta
  beam(k,walnut,0,.079,0,IW*2,.058,THICK,.004)
  beam(k,walnut,0,(Y_MID+Y_MID_TOP)/2,0,IW*2,Y_MID_TOP-Y_MID,THICK,.004)
  beam(k,walnut,0,(topY+h-.008)/2,0,IW*2,h-topY-.008,THICK,.0042)
  beam(k,walnut,0,h+.002,0,W+.008,.014,THICK+.008,.0035)
  // İç pervaz çıtaları (ön ve arka yüzde hasırı çerçeveler)
  for(const [y0,y1] of [[Y_BOT,Y_MID],[Y_MID_TOP,topY]]){
   const by=(y0+y1)/2,bh=y1-y0
   for(const fz of [-1,1]){
    const mz=fz*(HT-.006)
    for(const sx of [-1,1])k.add(new T.BoxGeometry(.009,bh,.010),walnut,sx*(IW-.0045),by,mz)
    for(const sy of [y0+.0045,y1-.0045])k.add(new T.BoxGeometry(IW*2-.018,.009,.010),walnut,0,sy,mz)
   }
  }
  // Hasır örgü (iki yüzü görünür, gölge düşürür)
  k.add(panelGeo(Y_BOT,Y_MID,false),wicker)
  k.add(panelGeo(Y_MID_TOP,topY,torn),wicker)
  if(torn)frayedEnds(k,wicker)
  k.contact(0,0,W*1.2,.38,.004)
 }

 // +Z odanın içine (saklanan oyuncunun baktığı yöne) bakar.
 k.place(cx,cz,yaw+pi,()=>{
  wing(1.80,true)
  hingeSet(k,brass,HW,1)
  hingeSet(k,brass,-HW,-1)
  // Sol kanat (güney duvara doğru)
  k.place(HW,-HT,foldL,()=>{
   k.place(HW,HT,0,()=>wing(1.785,false))
   for(const y of [.30,.96,1.56])hingeLeaf(k,brass,.0115,y,-.0015)
  })
  // Sağ kanat (doğu cama doğru)
  k.place(-HW,-HT,-foldR,()=>{
   k.place(-HW,HT,0,()=>wing(1.785,false))
   for(const y of [.30,.96,1.56])hingeLeaf(k,brass,-.0115,y,-.0015)
  })
 })

 // Çarpışma: paravan ve arkasındaki köşe boşluğu kapanır; oyuncu ve Bahçıvan içinden geçmez.
 k.block(3.17,3.08,.86,1.04)
 k.block(3.26,2.56,.68,.20)
}
