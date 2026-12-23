import * as T from 'three'
import {mergeGeometries} from './batches.js'
import {garden} from './greenhouse-models.js'

const pi=Math.PI
export function greenhouse(kit,roots){
 const k=garden(kit),{start,flush,place,box,add,ball,block,contact,pipe,poster,vine,point,rnd,settle,copper}=k
 const earth=k.surface(7,0xb4a980,.96,.81)
 const leafInk=k.texture(128,256,c=>{
  const g=c.createLinearGradient(0,0,128,0)
  for(const [p,col] of [[0,'#688035'],[.46,'#334921'],[.5,'#b7af61'],[.53,'#53672b'],[1,'#87944a']])g.addColorStop(p,col)
  c.fillStyle=g;c.fillRect(0,0,128,256)
  c.strokeStyle='#c7d3807c';c.lineWidth=1.5
  for(let i=0;i<22;i++){
   c.beginPath();c.moveTo(0,i*13-39);c.lineTo(64,i*13);c.lineTo(128,i*13-39);c.stroke()
  }
 })
 const leaves=[0xd5ee94,0x9cb575,0x7aab77].map(color=>k.mat(color,.74,{map:leafInk,side:T.DoubleSide}))
 function rosette(x,y,z,h,count=19){
  for(let n=0;n<count;n++){
   const a=n*2.4,reach=h*(.24+.59*rnd()),rise=h*(.47+.72*rnd())
   const g=new T.PlaneGeometry(1,1,4,13),p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const t=p.getY(i)+.5,u=p.getX(i)
    const w=h*.163*Math.sin(t*pi)**.64
    p.setXYZ(i,u*w*1.81,rise*Math.sin(t*(1.39+reach/h))-.067*h*Math.abs(u)+.013*Math.sin(16*t),reach*t**1.63+h*.073*(1-Math.abs(u*2))*Math.sin(pi*t))
   }
   g.computeVertexNormals()
   add(g,leaves[n%3],x,y,z,0,a)
  }
 }
 // Boş saksının içi görünür. Dolu olanda toprak ağzın altında kalır.
 function pot(x,y,z,r,h,green=true){
  contact(x,z,r*3.44,r*3.44,y+.003)
  k.terracotta(x,y,z,r,h,green)
  if(green)rosette(x,y+h*.86,z,3.18*r,13)
 }
 start(()=>{
  k.roof()
  settle({floor:-9,low:.4,reach:.12})
  for(let i=-2;i<=2;i++){
   const u=i*1.2
   box(copper,u,3.302,-19.818,.049,1.51,.064)
   box(copper,-3.558,3.302,-16.26+u,.064,1.51,.049)
   if(i!==0)vine(u,4.095,-19.691,.392,-1.2-rnd()*.9,.143,.019)
  }
  for(const side of [-1,1]){
   place(0,-12.66,pi,()=>{vine(side*1.15,3.249,.178,side*1.8,-2.447,.135,.023)})
  }
  for(let i=0;i<13;i++){
   const x=rnd()*5.94-2.97,z=-19.34+6.1*rnd()
   vine(x,4.11,z,.543-rnd(),-1.02*rnd()-.42,rnd()*.39,.017)
  }
  // Levha, direk ile kapı kasası arasında kalır.
  place(3.6,-17.74,-pi/2,()=>poster(0,0,1.857,.981,1.28))
  place(0,-12.66,pi,()=>poster(3,-2.57,1.786,1.06,.89))
  for(const [x,z] of roots){
   contact(x,z,2.953,2.849)
   for(let i=0;i<9;i++){
    const a=i*2.399,r=.656+rnd()*.261
    ball(earth,x+r*Math.cos(a),.003,z+r*Math.sin(a),.255,.026,.194)
    if(i%2)rosette(x+r*Math.cos(a),.026,z+r*Math.sin(a),.186+.154*rnd(),9)
   }
  }
  for(const [x,z,r] of [[-3.01,-19.33,.236],[-3.11,-18.652,.267],[3.09,-13.36,.231],[2.52,-13.21,.166],[-2.98,-13.279,.188]]){
   pot(x,0,z,r,r*1.48);block(x,z,r*1.87,r*1.87)
  }
  for(let j=0;j<9;j++){
   const x=-3.29+6.58*rnd(),z=-19.44+6.46*rnd()
   vine(x,.008,z,.56,.001,.348,.008,0,true)
  }
  for(const z of [-19.57,-12.952])pipe(copper,-.02,3.128,z,7.02,.046,'x')
  place(1,-16.3,0,()=>{
   block(0,0,2.8,1)
   k.bench()
   for(let i=0;i<5;i++)pot(-.85+i*.394,.2385,.02*Math.sin(i*4),.174,.278,false)
   pot(.621,.9005,-.23,.132,.155)
   pot(.672,.9005,.176,.092,.118)
   k.seedbed(-.651,.9005,.101,(x,y,z)=>rosette(x,y,z,.102+rnd()*.123,7))
   k.trowel(.118,.9005,-.39,.18)
   k.wateringCan(1.08,.9005,-.02,-.5)
   k.twine(.30,.9005,.27)
  })
  settle({cell:.016,low:.2})
  // Lambalar orta makasın gergisinden sarkar.
  for(const x of [.12,1.814])k.pendant(x,2.393,-16.26,.264,3.283)
  point(0x86c4d9,8.44,-1.597,2.42,-15.549,4.98)
  point(0xffd496,3.96,1.416,1.774,-17.317,3.32)
 })
 flush('Sera')
}

// Kabuğun a açısında ve h yüksekliğindeki yeri. Dikenler ve keseler de buna tutunur.
export function trunkSurface(seed,a,h,base=.606-.0681*h){
 const r=base*(1+.067*Math.cos(a*7+h*1.63)+.049*Math.sin(a*13-h*2.56)+.13*Math.exp(-h*2)*Math.sin(a*5+seed))
 const lean=Math.max(h-1.17,0)
 return [Math.cos(a)*r+.162*lean*Math.sin(seed*2+h*1.6),Math.sin(a)*r+.122*lean*Math.sin(seed+h*1.84)]
}
export function trunkShape(seed){
 const g=new T.CylinderGeometry(.32,.606,4.2,56,34),p=g.attributes.position
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),z=p.getZ(j),h=p.getY(j)+2.1,a=Math.atan2(z,x)
  const [u,v]=trunkSurface(seed,a,h,Math.hypot(x,z))
  p.setXYZ(j,u,h-2.1,v)
 }
 g.computeVertexNormals()
 return g
}
// Kütük, kesilen gövdenin aynı kabuk kıvrımlarını taşır. Kesit yüzü düzdür.
export function stumpShape(seed){
 // Kabuk ince dilimli, kesit iç içe halkalardan: öze doğru yuvarlanır, birkaç yerinden çatlamıştır.
 const N=176,rows=12,rings=26,pos=[],uv=[],side=[],face=[],{sin,cos,exp,min,abs}=Math,tau=2*Math.PI
 const edge=(a,h)=>{
  const [u,v]=trunkSurface(seed,a,h,.6-.05*h+.055*exp(-h*9)),d=1+.021*sin(a*31+sin(h*9)*1.3)+.014*sin(a*57+h*11)+.012*sin(a*17-h*23)
  return [u*d,v*d]
 }
 const lip=a=>.012*sin(a*9+1)+.009*sin(a*23)+.006*sin(a*41+2)
 for(let j=0;j<=rows;j++)for(let i=0;i<=N;i++){
  const a=i/N*tau,h=j/rows*.5,[u,v]=edge(a,h);pos.push(u,h-.25+(j===rows?lip(a):0),v);uv.push(i/N,h*.24)
  if(i&&j){const e=j*(N+1)+i,d=e-N-1;side.push(d-1,e-1,e,d-1,e,d)}
 }
 // Kabuğun kalınlığı: üst dudaktan oduna iner
 let base=pos.length/3
 for(let j=0;j<3;j++)for(let i=0;i<=N;i++){
  const a=i/N*tau,[u,v]=edge(a,.5),[m,n]=trunkSurface(seed,a,.5,.575),q=[0,.5,1][j],R=.53,x=(m*.8+R*cos(a)*.2)*.945,z=(n*.8+R*sin(a)*.2)*.945
  pos.push(u+(x-u)*q,.25+[lip(a),lip(a)*.6+.003,-.004][j],v+(z-v)*q);uv.push(i/N,.12+j*.012)
  if(i&&j){const e=base+j*(N+1)+i,d=e-N-1;side.push(d-1,e-1,e,d-1,e,d)}
 }
 base=pos.length/3
 const cracks=[[.7,1],[2.15,.72],[3.4,.9],[4.6,.6],[5.7,.8]]
 for(let j=0;j<=rings;j++)for(let i=0;i<=N;i++){
  const a=i/N*tau,q=1-j/rings,[u,v]=trunkSurface(seed,a,.5,.575),R=.53,t=q**3.2*.8,x=(u*t+R*cos(a)*(1-t))*q*.945,z=(v*t+R*sin(a)*(1-t))*q*.945
  let y=.246+.0022*sin(x*46+z*9)-.0015*sin(x*21-z*30)
  for(const [c,l] of cracks)y-=.022*exp(-(((a-c-.05*sin(q*9+c))*q*R/.0085)**2))*min(1,abs(q-(1-l))*5)*(q>1-l?1:0)
  pos.push(x,y,z);uv.push(.5+.5*q*sin(a),.5+.5*q*cos(a))
  if(i&&j){const e=base+j*(N+1)+i,d=e-N-1;face.push(d-1,e-1,e,d-1,e,d)}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex([...side,...face])
 g.addGroup(0,side.length,0);g.addGroup(side.length,face.length,1)
 g.computeVertexNormals()
 return g
}

// Kesimden sonra gövdeyle beraber kaybolan ayrıntılar yerel koordinatlarda tutulur.
export function rootDetail(kit,parent,i,bark,angle){
 const k=garden(kit),{start,place,flush,tube,add,vine,settle}=k
 const detail=new T.Group()
 parent.add(detail)
 start(()=>{
  for(let j=0;j<7;j++){
   const t=j*.898+i
   place(0,0,t,()=>{
    const pts=[[.36,1.277,.102],[.491,.754,.129],[.578,.341,-.042],[.691,.135,.017],[.92,.026,.094],[1.143,-.048,.104]]
    const path=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)))
    const geo=new T.TubeGeometry(path,26,.119,11),p=geo.attributes.position
    for(let n=0;n<p.count;n++){
     const u=Math.floor(n/12)/26,center=path.getPointAt(u)
     const v=new T.Vector3().fromBufferAttribute(p,n).lerp(center,.81*u**2.68)
     p.setXYZ(n,...v.toArray())
    }
    geo.computeVertexNormals();add(geo,bark)
    tube(bark,[[.46,.624,.074],[.581,.351,.035],[.665,.201,-.106],[.85,.091,-.266],[1.111,-.052,-.291]],.034,19)
    if(j%2===0)vine(.446,2.592,0,.074,-1.48,.148,.013)
   })
  }
  place(0,0,-angle,()=>{
   if(i===1){place(0,0,.22,()=>k.benchEnd(bark));k.sunkenPot()}
   if(i===0)k.bucket(bark)
   if(i===2)place(0,0,-.66,()=>k.canRose(bark))
  })
  settle({cell:.013,low:.3})
  crown(k,i,bark)
 })
 flush('Kök',detail)
 return detail
}

// Gövde çatıda kesilmesin: kalın dallar cam kafesin arasından göğe uzanır.
function crown({add,rnd,smooth,sweep},seed,bark){
 const lean=3.03,x=.162*lean*Math.sin(seed*2+6.72),z=.122*lean*Math.sin(seed+7.728)
 function limb(p,a,rise,len,r,n){
  const pts=[[...p]]
  for(let j=1;j<5;j++){
   const t=j/4,b=a+.5*Math.sin(t*3+seed+n)
   pts.push([p[0]+Math.cos(b)*len*t,p[1]+rise*len*t+.05*Math.sin(t*9+a),p[2]+Math.sin(b)*len*t])
  }
  const path=smooth(pts,14)
  add(sweep(path,t=>r*(1-.72*t)*(1+.08*Math.sin(t*21+a)),9,{cap:false,tile:.8}),bark)
  if(n)for(const e of [6,10,13]){const c=path[e];limb([c.x,c.y,c.z],a+(e%4?1:-1)*(.5+rnd()*.7),rise*.7+rnd()*.5,len*.6,r*(1-.05*e),n-1)}
 }
 // Gövdenin tepesi kabuğun kendi kıvrımlarıyla kapanır.
 const cap=new T.SphereGeometry(1,56,8,0,2*Math.PI,0,Math.PI/2),p=cap.attributes.position
 for(let i=0;i<p.count;i++){
  const a=Math.atan2(p.getZ(i),p.getX(i)),q=Math.hypot(p.getX(i),p.getZ(i)),[u,v]=trunkSurface(seed,a,4.2)
  p.setXYZ(i,x+(u-x)*q,4.19+.15*p.getY(i)*(1+.3*Math.sin(a*5+q*4)),z+(v-z)*q)
 }
 cap.computeVertexNormals();add(cap,bark)
 for(let j=0;j<4;j++)limb([x+.07*Math.cos(j*1.6),3.84,z+.07*Math.sin(j*1.6)],j*1.62+seed,1.1+.35*Math.sin(j*2+seed),1.15,.17-.02*j,1)
}

// Kökten gelen diken: geniş odunsu taban, yukarı kıvrılan sivri uç. Yerel +x dışarı bakar.
export function thornShape(){
 const g=new T.CylinderGeometry(0,1,1,9,8),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const t=p.getY(i)+.5,a=Math.atan2(p.getZ(i),p.getX(i)),r=t>.999?0:.005+.03*Math.pow(1-t,2.6)+.007*(1-t)
  p.setXYZ(i,.19*t,Math.cos(a)*r*1.2+.045*t*t,-Math.sin(a)*r)
 }
 g.computeVertexNormals()
 return g
}
// Su keseleri: altı dilimli, ucu damla gibi inceltilmiş gergin zar; üstünde çanak yaprakları ve sapı.
export function sacShape(){
 const body=new T.SphereGeometry(1,36,26),p=body.attributes.position,uv=body.attributes.uv
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),q=Math.hypot(p.getX(i),p.getZ(i))
  const lobe=1-.085*Math.pow(Math.abs(Math.cos(a*3+.35*y)),7)*q
  const w=.083*lobe*(1-.22*Math.max(0,y))*(1+.05*Math.sin(a*2+y*3))
  p.setXYZ(i,p.getX(i)*w,y*(y<0?.133:.108)-(y<-.8?(-.8-y)*.09:0),p.getZ(i)*w)
  uv.setXY(i,a/(2*Math.PI)+.5,y*.5+.5)
 }
 body.computeVertexNormals()
 const parts=[]
 for(let j=0;j<6;j++){
  const leaf=new T.PlaneGeometry(1,1,4,7),v=leaf.attributes.position
  for(let i=0;i<v.count;i++){
   const t=.5-v.getY(i),u=v.getX(i),w=.036*Math.sin(Math.min(1,t*.86+.14)*Math.PI)**.8
   const out=.012+.074*Math.sin(Math.min(1,t*1.2)*1.45),curl=Math.max(0,t-.72)*.09
   v.setXYZ(i,out+curl-.010*Math.abs(u),.112-.092*t*t+curl*.4,u*2*w)
  }
  leaf.rotateY(j*Math.PI/3+.2);leaf.computeVertexNormals();parts.push(leaf)
 }
 // Sap keseden çıkıp gövdeye döner.
 const stem=new T.TubeGeometry(new T.CatmullRomCurve3([[0,.10,0],[-.008,.135,0],[-.045,.163,.004],[-.125,.150,0]].map(q=>new T.Vector3(...q))),12,.0085,8)
 parts.push(stem)
 function skin(k){
  let seed=1957
  const rnd=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  const map=k.texture(512,512,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h)
   for(const [t,col] of [[0,'#4d4f22'],[.22,'#8a742f'],[.55,'#b08a3c'],[.82,'#855423'],[1,'#3a2012']])g.addColorStop(t,col)
   c.fillStyle=g;c.fillRect(0,0,w,h)
   for(let i=0;i<700;i++){c.fillStyle=i%2?'#ffd98a12':'#2a120a16';const r=2+rnd()*13;c.beginPath();c.arc(rnd()*w,rnd()*h,r,0,7);c.fill()}
   // Zarın altındaki damarlar yukarıdan dallanır.
   function vein(x,y,a,l,s,n){
    c.lineWidth=s;c.strokeStyle=n>2?'#4a1f10aa':'#5a261270'
    const u=x+Math.sin(a)*l,v=y+Math.cos(a)*l
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.sin(a+.5)*l*.5,y+Math.cos(a+.5)*l*.5,u,v);c.stroke()
    if(n)for(const q of [-1,1])vein(u,v,a+q*(.2+rnd()*.5),l*(.6+rnd()*.3),s*.68,n-1)
   }
   for(let j=0;j<6;j++)vein((j+.5)*w/6,0,(rnd()-.5)*.2,110,5.5,5)
  })
  return k.mat(0x94713f,.42,{map,bumpMap:map,bumpScale:.7,emissive:0x5c3a10,emissiveMap:map,emissiveIntensity:.6,envMap:k.patina.envMap,envMapIntensity:.45})
 }
 return {body,calyx:mergeGeometries(parts),skin}
}
