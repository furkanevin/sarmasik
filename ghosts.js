import * as T from 'three'
import {LIGHT} from './echo-light.js'
import * as sound from './sound.js'
import {BONES,FAMILY,PARENT,body} from './ghost-bodies.js'

// Yankı salonunda peşe düşen altı kişi: 1957 fotoğrafındaki aile. Gövdeler
// eklemli hacimlerdir; `ruh-*.jpg` sayfalarındaki ön, yan ve arka görünüşler
// bağlanma duruşundaki konuma göre bu hacme yansıtılır.
const LAYERS=9
const vertex=`
#include <skinning_pars_vertex>
attribute vec3 trait;
#ifdef TRAIL
attribute float layer;
#endif
uniform vec3 flow;uniform float clock,seed,calm;
varying vec3 vBind,vBn,vWorld,vNormal,vTrait;varying float vLayer;
invariant gl_Position;
void main(){
 vec3 transformed=position,objectNormal=normal;
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <skinning_vertex>
 vec3 p=(modelMatrix*vec4(transformed,1.)).xyz,n=normalize(mat3(modelMatrix)*objectNormal);
 float l=trait.x,k=0.;
 #ifdef TRAIL
 k=layer/${LAYERS}.;
 #endif
 // Kumaş gövdenin gerisinde kalır; iz katmanları daha da geriden gelir.
 float swell=sin(clock*1.3+p.y*5.+seed)+.6*sin(clock*2.1-p.y*8.3+position.x*9.+seed*2.);
 p+=l*(flow*.34+n*.012*swell*calm);
 float drift=.5+.5*sin(p.y*13.+seed*3.+clock*.9)*sin(p.y*5.1-clock*.6);
 p+=k*(flow*(.55+.75*drift)*(.45+.75*l)+n*(.018+.055*drift*(.4+l))+vec3(0.,.05*k*drift,0.));
 vBind=position;vBn=normal;vWorld=p;vNormal=n;vTrait=trait;vLayer=k;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 #ifdef TRAIL
 // İz yalnız gövdenin dış çizgisinden taşar, önüne geçmez.
 vec4 back=projectionMatrix*viewMatrix*vec4(p+normalize(p-cameraPosition)*.14,1.);
 gl_Position.z=back.z/back.w*gl_Position.w;
 #endif
}`
// Kenar, baskının greni gibi tane tane dağılır. Aynı taneler derinliğe de
// yazılmaz: kolun solan kenarında arkadaki ceket görünür, dikiş çizgisi oluşmaz.
const dust=`
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
bool gone(float facing){return hash(gl_FragCoord.xy+vec2(fract(clock*7.13)*311.,fract(clock*5.37)*173.))>smoothstep(.02,.44,facing);}`
const fragment=`
uniform sampler2D sheet;
uniform vec3 flow,eye;uniform vec2 span;
uniform float clock,seed,chin,shade,reveal;
varying vec3 vBind,vBn,vWorld,vNormal,vTrait;varying float vLayer;
${LIGHT}${dust}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
// Sayfanın üstte 1344×756 gövde, altta 672×378 iki baş hücresi var.
float at(vec2 q,float s,vec2 o){
 vec2 c=vec2(s/1344.,s/1134.);
 return textureGrad(sheet,o+q*c,dFdx(q)*c,dFdy(q)*c).r;
}
void main(){
 vec3 b=normalize(vBn),N=normalize(vNormal),V=cameraPosition-vWorld;
 float far=length(V);V/=far;
 if(dot(N,V)<0.)N=-N;
 // Üç görünüşün ağırlığı yüzeyin baktığı yöne göre.
 float s=756./span.x,w=s*.31*span.x*16./9./1344.,base=378./1134.+.03*756./1134.;
 vec2 q=vBind.xy,z=vec2(-vBind.z,vBind.y);
 float side=pow(abs(b.x),2.5)*vTrait.y,face=pow(abs(b.z),1.6)+.02;
 float f=b.z>0.?at(q,s,vec2(.5-w,base)):at(vec2(-q.x,q.y),s,vec2(.5+w,base));
 float t=(f*face+at(z,s,vec2(.5,base))*side)/(face+side);
 if(vTrait.z>.0){
  float r=1050.;vec2 o=vec2(0.,-chin+.065);
  float hs=at(z+o,r,vec2(.75,0.)),hf=b.z>0.?at(q+o,r,vec2(.25,0.)):f;
  t=mix(t,(hf*face+hs*side*1.25)/(face+side*1.25),vTrait.z);
 }
 // Işık salonun kendi parçasından: aynı huzme, aynı kolon gölgesi, aynı lambalar.
 vec3 L=torchP-vWorld;float d2=dot(L,L);L*=inversesqrt(d2);
 float lit=torchAt(vWorld,.0009)*torchI/(d2+9.);
 float seen=smoothstep(.03,.55,lit);
 // Yakında huzmenin göbeği yanmasın; giysiye vuran ışık yüze de dönsün.
 lit=1.2*lit/(1.+.6*lit)+.0028*torchI*exp(-.55*d2);
 float wrap=.45+.55*max(0.,dot(N,L));
 // Solmuş baskı: siyahlar kahverengiye açılır, beyazlar kemik rengine iner.
 float v=mix(.17,.9,smoothstep(.02,.98,t));
 vec3 col=v*v*vec3(1.,.835,.625)*mix(vec3(1.),vec3(1.02,.96,.88),1.-v);
 // Göz çukurları karanlıkta boştur. Fener yüzü bulunca gözler belirir.
 vec2 e=vec2((abs(vBind.x)-eye.x)/(eye.x*.66),(vBind.y-eye.y)/(eye.x*.5));
 float hollow=exp(-dot(e,e)*1.15)*step(0.,b.z)*step(.5,vTrait.z);
 col*=1.-hollow*mix(.84,.25,max(seen,reveal));
 float facing=abs(dot(N,V));
 #ifndef TRAIL
 if(gone(facing))discard;
 #endif
 vec2 grain=vBind.xy*vec2(31.,17.)+vec2(seed*7.+vBind.z*23.,-clock*.35);
 float torn=noise(grain)*.6+noise(grain*2.7)*.4;
 float low=smoothstep(.02,.62,vBind.y/span.y);
 float alpha;
 #ifdef TRAIL
 // Uzun pozlama izi: akış yönünde uzayan, birbirine paralel ince teller.
 vec2 fdir=normalize(flow.xz+vec2(.001));
 float across=dot(vWorld.xz,vec2(-fdir.y,fdir.x));
 float along=dot(vWorld.xz,fdir),y=vWorld.y+.035*sin(along*8.+vWorld.y*5.+seed)+.05*noise(vec2(along*5.-clock*.5,vWorld.y*4.+seed));
 float strand=noise(vec2(y*44.,across*5.+seed));
 strand=smoothstep(.42,.95,strand)*.85+.15*torn;
 alpha=strand*pow(1.-vLayer,1.4)*(.05+.15*vTrait.x)*smoothstep(.05,.85,facing)*smoothstep(0.,.25,vLayer);
 col=mix(col,vec3(.52,.42,.31),.45);
 #else
 alpha=mix(.76,.93,vTrait.z);
 alpha*=mix(1.,smoothstep(.12,.62,torn+low*.62+.2),clamp(vTrait.x*1.3,0.,1.));
 alpha*=mix(.3,1.,low);
 // Işıkta beden incelir, yüz kalır.
 alpha*=1.-seen*mix(.42,.02,vTrait.z);
 #endif
 // Kendi solgunluğu: fenerin dışında ancak sezilen bir silüet.
 vec3 glow=vec3(.042,.041,.035)*(.75+.25*N.y+.3*facing)+lamps(vWorld.xz)*.35;
 col*=glow*(1.-shade)+WARM*lit*wrap*.62;
 gl_FragColor=vec4(col,alpha);
}`

const solid=`uniform float clock;varying vec3 vWorld,vNormal;${dust}
void main(){if(gone(abs(dot(normalize(vNormal),normalize(cameraPosition-vWorld)))))discard;gl_FragColor=vec4(0.);}`

// Duruşlar: [kemik, x, y, z]. Fotoğraftaki duruş ve kovalarken aldıkları.
const REST=[['armL',.04,0,-.19],['armR',.04,0,.19],['foreL',-.1,0,0],['foreR',-.1,0,0],['footL',.42,0,0],['footR',.42,0,0]]
const HANG=[['legL',-.1,0,0],['legR',.1,0,0],['shinL',.26,0,0],['shinR',.4,0,0],['footL',.62,0,0],['footR',.74,0,0]]
const CHASE=[
 // dede: tek eli uzanmış, öbürü geride kalmış
 [['hips',.12,0,0],['chest',.12,-.14,.03],['head',-.12,0,.13],['armR',-.98,-.1,.1],['foreR',-.42,-.5,0],['handR',.12,0,0],['armL',.28,0,-.12],['foreL',-.35,0,0]],
 // abla: kolları iki yana açık, başı yana düşmüş
 [['hips',.1,0,0],['chest',.08,.16,-.05],['head',-.05,0,-.27],['armL',-.55,0,.12],['foreL',-.5,.4,0],['handL',.2,0,0],['armR',-.28,0,-.2],['foreR',-.34,-.3,0]],
 // amca: kolları ölü gibi, alnının altından bakıyor
 [['hips',.2,0,0],['chest',.1,0,0],['head',.1,0,.04],['armL',-.2,0,-.2],['armR',-.24,0,.2],['foreL',-.08,0,0],['foreR',-.08,0,0]],
 // anne: elini oyuncuya doğru uzatıyor
 [['hips',.13,0,0],['chest',.13,-.2,0],['head',-.12,.05,.07],['armR',-1.32,.12,.24],['foreR',-.2,-.9,0],['handR',-.16,0,0],['armL',-.35,0,-.1],['foreL',-.62,.3,0]],
 // oğlan: başı omzuna yatmış, kolları iki yanında
 [['hips',.08,0,0],['chest',.1,0,.06],['head',-.04,0,.38],['armL',-.1,0,-.2],['armR',-.16,0,.19],['foreL',-.16,0,0],['foreR',-.12,0,0]],
 // kız: kucağa alınmak ister gibi
 [['hips',.06,0,0],['chest',.06,0,0],['head',-.16,0,-.1],['armL',-.86,0,-.05],['armR',-.94,0,.05],['foreL',-.35,.5,0],['foreR',-.3,-.5,0],['handL',-.2,0,0],['handR',-.2,0,0]]
]
const PORTRAIT=[[],[],[],[['armL',-.3,0,-.2],['foreL',-.95,0,-.95],['armR',-.3,0,.2],['foreR',-.95,0,.95]],[],[]]
const HOVER=[.09,.1,.14,.07,.08,.12]
// Fotoğraftaki sıra. Ortadaki boşluk oyuncuya ayrılmış.
const ROW=[-1.62,-1.08,-.54,.54,1.02,1.5]
// Öncünün gerisindeki yerler: [geri, yana, oyuncuya en yakın durduğu yer]
const SLOTS=[[2.7,2.9,2.7],[3.1,-3.0,2.9],[5.6,1.3,3.7],[4.9,-4.3,3.4],[6.6,4.4,4.1]]
const LEAD=[3,1,5,0,2,4]
const START=[[0,0],[2.35,.1],[-2.5,0],[4.9,-.2],[-5.3,.1],[-3.9,-2.6]]
// Baskı sayfaları iki sahnede ortak: aynı resim iki kez yüklenmesin.
const sheets=new Map()
export function sheetOf(i){
 if(!sheets.has(i)){
  const file='ruh-'+['dede','abla','amca','anne','oglan','kiz'][i]+'.jpg'
  const t=new T.TextureLoader().load(window.embedded?.[file]||'/'+file)
  t.anisotropy=8;sheets.set(i,t)
 }
 return sheets.get(i)
}
export const SPAN=[1.8,1.72,1.9,1.68,1.58,1.42]
const table=list=>{
 const a=new Float32Array(BONES.length*3)
 for(const [n,x,y,z] of list)a.set([x,y,z],BONES.indexOf(n)*3)
 return a
}

export function ghostFamily({air,line,clear,aim,origin}){
 const group=new T.Group(),chaser=new T.Object3D(),hush={value:0},clock={value:0}
 group.visible=false
 const ghosts=FAMILY.map((o,i)=>{
  const sheet=sheetOf(i)
  const {geometry,joints}=body(o),thin=body(o,.42).geometry
  const bones=BONES.map((n,k)=>{
   const b=new T.Bone(),p=joints[k],q=PARENT[k]<0?[0,0,0]:joints[PARENT[k]]
   b.position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);return b
  })
  bones.forEach((b,k)=>{if(k)bones[PARENT[k]].add(b)})
  const node=new T.Group();node.add(bones[0]);node.updateMatrixWorld()
  const skeleton=new T.Skeleton(bones),span=SPAN[i],k=o.head/.225
  const uniforms={...air.uniforms,clock,shade:hush,sheet:{value:sheet},flow:{value:new T.Vector3(0,0,.01)},seed:{value:i*1.7+.4},calm:{value:1},
   span:{value:new T.Vector2(span,o.chin+o.head)},chin:{value:o.chin},eye:{value:new T.Vector3(.031*k*(o.full||1),o.chin+.1155*k,0)},reveal:{value:0}}
  const look=(more)=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true,...more})
  const trail=new T.InstancedBufferGeometry()
  trail.index=thin.index;Object.assign(trail.attributes,thin.attributes)
  trail.setAttribute('layer',new T.InstancedBufferAttribute(Float32Array.from({length:LAYERS-1},(_,j)=>LAYERS-1-j),1))
  trail.instanceCount=LAYERS-1
  // Önce yalnız derinlik: kolun arkasındaki ceket, elbisenin içindeki bacak
  // üst üste binip parlamaz, beden tek kat saydam görünür.
  const passes=[
   [geometry,look({colorWrite:false,fragmentShader:solid})],
   [geometry,look({depthWrite:false})],
   [trail,look({depthWrite:false,defines:{TRAIL:1}})]
  ].map(([g,m])=>{
   const mesh=new T.SkinnedMesh(g,m)
   m.map=sheet // fx.prepare dokuyu buradan bulur
   mesh.bind(skeleton,new T.Matrix4());mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.7)
   node.add(mesh);return mesh
  })
  group.add(node)
  return {o,i,node,bones,passes,uniforms,flow:uniforms.flow.value,x:0,y:0,z:0,yaw:0,vx:0,vz:0,tx:0,tz:0,think:0,stare:0,hold:0,mix:1,near:0,turn:0,nod:0,
   chase:table([...HANG,...CHASE[i]]),rest:table([...REST,...PORTRAIT[i]])}
 })
 let order=ghosts,turn=0,time=0,still=0,lastX=0,lastZ=0,caught=0,soft=false,dared=0,near=9,hem=[],creak=2,sigh=3,last=0

 function enter(z){
  const first=LEAD[turn++%6]
  order=[ghosts[first],...LEAD.filter(i=>i!==first).map(i=>ghosts[i])]
  order.forEach((g,n)=>{
   const [x,b]=START[n]
   g.x=g.tx=x;g.z=g.tz=z+b;g.vx=g.vz=0;g.yaw=PI2(Math.atan2(-x,origin-g.z));g.think=n*.04;g.stare=g.hold=0;g.mix=1;g.uniforms.reveal.value=0
   g.flow.set(0,.02,.05)
  })
  time=still=caught=dared=0;creak=1.6;sigh=2.6;hush.value=0;group.visible=true
  drag()
  chaser.position.set(order[0].x,0,order[0].z)
  for(const g of ghosts)place(g,0,0,origin)
 }
 const PI2=a=>Math.atan2(Math.sin(a),Math.cos(a))

 // Duruşu, bakışı ve kumaşın gecikmesini uygula.
 function place(g,dt,x,z){
  const {node,bones,chase,rest,i}=g,t=clock.value,s=g.uniforms.seed.value,sway=soft?.5:1
  node.position.set(g.x,HOVER[i]+.028*sway*Math.sin(t*.9+s*2),g.z)
  node.rotation.y=g.yaw
  const m=g.mix
  for(let k=0;k<BONES.length;k++){
   const a=k*3,w=.022*sway*Math.sin(t*(.7+.13*(k%5))+s+k*1.9)
   bones[k].rotation.set(rest[a]+(chase[a]-rest[a])*m+w,rest[a+1]+(chase[a+1]-rest[a+1])*m+w*.6,rest[a+2]+(chase[a+2]-rest[a+2])*m+w*.5)
  }
  // Baş gövdeden önce döner: önce yüzleri sizi bulur.
  const goal=T.MathUtils.clamp(PI2(Math.atan2(x-g.x,z-g.z)-g.yaw),-1.25,1.25)
  const high=g.o.chin+.1+HOVER[i],dist=Math.max(.6,Math.hypot(x-g.x,z-g.z))
  g.turn=dt?T.MathUtils.damp(g.turn,goal,2.6,dt):goal
  g.nod=T.MathUtils.clamp(Math.atan2(high-1.5,dist),-.42,.3)
  bones[3].rotation.y+=g.turn*.72;bones[2].rotation.y+=g.turn*.28
  bones[3].rotation.x+=g.nod-(bones[0].rotation.x+bones[1].rotation.x)*.85
  g.uniforms.calm.value=sway
 }
 // Sesleri de kendileri taşır. Etek ucu yalnız yürürken sürünür: baktığınız ruh durur ve susar.
 // Ağır çalınıp tizi kısılınca kayıt, ahşaba sürünen kalın kumaş gibi duyulur.
 function drag(){
  silence()
  hem=order.slice(0,4).map((g,n)=>({g,v:0,loop:sound.loop('ruh-surunme',[g.x,.1,g.z],{near:1.5,roll:1.3,muffle:1800,rate:[.74,.68,.79,.71][n],offset:n*3.1})}))
 }
 function silence(){for(const h of hem)h.loop.stop();hem=[]}
 // Aynı kayıt art arda gelmez.
 const pick=()=>last=(last+1+Math.floor(Math.random()*2))%3
 function noises(dt){
  let moving=null
  for(const h of hem){
   const go=Math.hypot(h.g.vx,h.g.vz)
   h.v=T.MathUtils.damp(h.v,Math.min(1,go/1.3),go>.15?4:7,dt)
   h.loop.volume(h.v<.03?0:h.v);h.loop.move([h.g.x,.1,h.g.z])
  }
  for(const g of ghosts)if(Math.hypot(g.vx,g.vz)>.3&&(!moving||g.near<moving.near))moving=g
  creak-=dt;sigh-=dt
  if(creak<0){
   creak=2.2+Math.random()*3.4
   if(moving)sound.at('ruh-tahta-'+(pick()+1),[moving.x,.05,moving.z],{volume:.9,near:1.6,rate:.92+Math.random()*.16})
  }
  if(sigh<0){
   sigh=(near<4.5?2.8:4.5)+Math.random()*3.5
   const g=ghosts.reduce((a,b)=>b.near<a.near?b:a)
   sound.at('ruh-nefes-'+(pick()+1),[g.x,g.o.chin+.1,g.z],{volume:.85,near:1.3,rate:g.i>3?1.12:.94+Math.random()*.1})
  }
 }
 // Uzaktan yakına çizim sırası: her beden kendi derinliğiyle bir bütün kalır.
 function sort(x,z){
  for(const g of ghosts)g.near=Math.hypot(x-g.x,z-g.z)
  for(const g of ghosts){
   let rank=0;for(const b of ghosts)if(b.near>g.near)rank++
   g.passes.forEach((mesh,j)=>{mesh.renderOrder=10+rank*3+j})
  }
 }
 function pull(g,dt,fx,fz){
  const cap=soft?.2:.42
  g.flow.x=T.MathUtils.damp(g.flow.x,T.MathUtils.clamp(fx,-cap,cap),3,dt)
  g.flow.z=T.MathUtils.damp(g.flow.z,T.MathUtils.clamp(fz,-cap,cap),3,dt)
 }

 // Yakalanma: ışık çekilir, geri geldiğinde altısı fotoğraftaki sırayla
 // karşınızdadır ve aralarında bir kişilik yer vardır.
 function gather(x,z,yaw){
  // Bakışın önünde, kolonlara girmeden sığdıkları en geniş sıra.
  let best=-9,A=yaw,D=1.95,W=1
  for(const o of [0,.25,-.25,.5,-.5])for(const d of [1.95,1.6,2.4])for(const w of [1,.82,.66]){
   const a=yaw+o,fx=-Math.sin(a),fz=-Math.cos(a)
   let k=-1.5*Math.abs(o)-1.5*(1-w)-.4*Math.abs(d-1.95)
   for(const s of ROW)if(line(x,z,x+fx*d-fz*s*w,z+fz*d+fx*s*w))k++
   if(k>best){best=k;A=a;D=d;W=w}
  }
  const fx=-Math.sin(A),fz=-Math.cos(A)
  ghosts.forEach((g,i)=>{
   const s=ROW[i]*W,d=D-.09*s*s
   g.x=x+fx*d-fz*s;g.z=z+fz*d+fx*s
   g.yaw=Math.atan2(-fx,-fz);g.vx=g.vz=0;g.flow.set(0,.02,0);g.mix=0;g.turn=0
  })
 }

 // true dönerse yankı bitmiştir.
 // speed ve awake kovalamanın echo.js'teki ayarından gelir.
 function update(dt,x,z,{speed:lope,awake,yaw,comfort=false}){
  const looking=yaw!==undefined;yaw??=0
  time+=dt;clock.value+=dt;soft=comfort
  if(caught){
   const then=caught;caught+=dt
   const down=comfort?.9:.5,back=1.05
   if(then<down&&caught>=down)gather(x,z,yaw)
   hush.value=caught<down?T.MathUtils.smoothstep(caught,0,down)*.985:
    comfort?.985-.4*T.MathUtils.smoothstep(caught,down,down+back):.985-.72*T.MathUtils.smoothstep(caught,down+.12,down+back)
   for(const g of ghosts){
    if(caught>=down)g.uniforms.reveal.value=T.MathUtils.smoothstep(caught,down+.5,down+1.3)*.6
    place(g,dt,x,z)
   }
   chaser.position.set(order[0].x,0,order[0].z)
   sort(x,z)
   return caught>down+(comfort?1.4:1.7)
  }
  // Öncü dışarıdan taşındıysa (testler) ailenin kalanı da onunla gelir.
  const lead=order[0],mx=chaser.position.x-lead.x,mz=chaser.position.z-lead.z
  if(mx*mx+mz*mz>1e-6)for(const g of order){
   g.x+=mx;g.z+=mz;g.think=0
   if(g!==lead&&!clear(g.x,g.z)){g.x=lead.x;g.z=lead.z}
  }
  const speed=Math.hypot(x-lastX,z-lastZ)/Math.max(dt,.001);lastX=x;lastZ=z
  still=speed<.35?still+dt:Math.max(0,still-dt*3)
  const vx=-Math.sin(yaw),vz=-Math.cos(yaw)
  let faced=false
  let dx=lead.x-x,dz=lead.z-z,len=Math.hypot(dx,dz)||1
  dx/=len;dz/=len
  let touch=false
  order.forEach((g,n)=>{
   const gx=g.x-x,gz=g.z-z,away=Math.hypot(gx,gz)
   const open=away<14&&line(g.x,g.z,x,z)
   // Bakılan ruh fotoğraftaki gibi durur; hakkı dört saniyede biter. Öncü
   // durmaz ve her bakış ötekileri biraz daha yakına çağırır: arkanı dönme.
   const watched=looking&&open&&(gx*vx+gz*vz)/Math.max(.01,away)>.74
   if(watched)faced=true
   g.stare=T.MathUtils.clamp(g.stare+(watched?dt/4:-dt/6),0,1)
   const held=n&&watched?.15+.85*g.stare:1
   g.think-=dt
   if(g.think<=0){
    g.think+=.2
    let u=x,w=z
    if(n&&still<2.4){
     // Yanlardan ve kolonların arasından; oyuncunun önünü kesmezler.
     const [b,s]=SLOTS[n-1]
     for(const k of [1,.62,.3]){
      const px=x+dx*b-dz*s*k,pz=z+dz*b+dx*s*k
      if(line(x+dx*.2,z+dz*.2,px,pz)||(k===1&&line(g.x,g.z,px,pz))){u=px;w=pz;break}
     }
    }
    const to=aim(g,u,w);g.tx=to.x;g.tz=to.z
   }
   let pace=lope*held
   if(n){
    // Görülmeyen arayı kapatır, yerine varınca öncünün hızına iner.
    if(!watched&&away>5)pace=3
    const hold=still>2.4?1.15+.12*n:SLOTS[n-1][2]*(1-.3*dared)
    if(open)pace*=T.MathUtils.clamp((away-hold)/.8,0,1)
   }
   if(!awake)pace=0
   const ex=g.tx-g.x,ez=g.tz-g.z,left=Math.hypot(ex,ez)
   const step=Math.min(dt*pace,left)/Math.max(.001,left)
   const mx=ex*step,mz=ez*step
   if(line(g.x,g.z,g.x+mx,g.z+mz)){g.x+=mx;g.z+=mz}else g.think=0
   g.vx=T.MathUtils.damp(g.vx,mx/dt,5,dt);g.vz=T.MathUtils.damp(g.vz,mz/dt,5,dt)
   const go=Math.hypot(g.vx,g.vz)
   const want=away<5||go<.2?Math.atan2(-gx,-gz):Math.atan2(g.vx,g.vz)
   g.yaw+=T.MathUtils.clamp(PI2(want-g.yaw),-1.7*dt,1.7*dt)
   // Bakınca kolları iner, fotoğraftaki gibi durur; gözden çıkınca uzanır.
   g.mix=T.MathUtils.damp(g.mix,watched&&g.stare<.8?.32:1,watched?1.5:3.2,dt)
   pull(g,dt,-g.vx*.17,-g.vz*.17)
   place(g,dt,x,z)
   // Yakalayan öncüdür. Ötekilerin içinden koşup geçilebilir, yanlarında oyalanılamaz.
   g.hold=open&&Math.hypot(x-g.x,z-g.z)<.78?g.hold+dt:0
   if(g.hold>(n?.7:0))touch=true
  })
  if(faced)dared=Math.min(1,dared+dt/8)
  chaser.position.set(lead.x,0,lead.z)
  sort(x,z)
  let close=99
  for(const g of ghosts)close=Math.min(close,g.near)
  near=close
  noises(dt)
  if(touch){caught=.0001;silence();sound.at('ruh-toplan',null,{volume:1})}
  return false
 }
 // Açılış sahnesi: yerleri echo-intro.js söyler, duruş ve bakış burada uygulanır.
 function stage(i,x,z,{mix=1,reveal=0,look=true}={}){
  const g=ghosts[i];g.x=g.tx=x;g.z=g.tz=z;g.vx=g.vz=0;g.mix=mix;g.look=look;g.uniforms.reveal.value=reveal
 }
 // dark: fener sönükken kendi solgunlukları da çekilir.
 function pose(dt,x,z,comfort,dark=0){
  clock.value+=dt;soft=comfort;hush.value=dark;group.visible=true
  for(const g of ghosts){
   g.yaw=Math.atan2(x-g.x,z-g.z);pull(g,dt,0,0)
   // Bakmayan, önündeki boşluğa döner.
   if(g.look)place(g,dt,x,z);else place(g,dt,g.x+Math.sin(g.yaw+1.2),g.z+Math.cos(g.yaw+1.2))
  }
  sort(x,z);near=Math.min(...ghosts.map(g=>g.near));chaser.position.set(ghosts[5].x,0,ghosts[5].z)
 }
 return {group,chaser,hush,enter,update,ghosts,place,sort,stage,pose,
  away:(x,z)=>Math.hypot(x-chaser.position.x,z-chaser.position.z),
  get near(){return near},
  get holding(){return caught>0},
  hide(){silence();group.visible=false;hush.value=0;caught=0}}
}
