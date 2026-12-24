import * as T from 'three'
import {BONES,FAMILY,PARENT,body} from './ghost-bodies.js'
import {sheetOf,SPAN} from './ghosts.js'
import {HALL,HAZE,hallAt} from './hall.js'

// Ana evde görünen 1957 ailesi. Gövdeler ve baskı sayfaları yankı salonundakilerle aynı;
// fark ışıkta: burada odanın kendi lambaları ve oyuncunun feneri aydınlatır. Parlayan bir
// duman değil, karanlıkta duran biri gibi okunurlar. Yalnız kenarları tane tane dağılır,
// yüzlerinin bir yarısı baskıdaki gibi silinmiştir.
const pi=Math.PI,{sin,cos,max,min,atan2,hypot}=Math
const pose=list=>{
 const a=new Float32Array(BONES.length*3)
 for(const [n,x,y,z] of list)a.set([x,y,z],BONES.indexOf(n)*3)
 return a
}
// Bağlanma duruşunda kollar yana açık; HANG onları indirir.
const HANG=[['armL',.07,.12,-.225],['armR',.05,-.12,.225],['foreL',-.24,0,-.03],['foreR',-.2,0,.03],['handL',.05,.1,.05],['handR',.03,-.1,-.05]]
const merge=(a,b)=>{const m=new Map(a.map(r=>[r[0],r]));for(const r of b)m.set(r[0],r);return pose([...m.values()])}
// Bir el ötekinin üstünde, kavuşmuş
const FOLD=[['armL',-.28,0,-.2],['foreL',-.84,-.4,-.95],['handL',0,0,.35],['armR',-.32,0,.2],['foreR',-.95,.4,1.0],['handR',0,0,-.35]]
// Uzanan kollar omuz genişliğinden biraz dar: z, bağlanma duruşundaki açıklığı kapatır.
const REACH=[
 [['chest',.1,-.14,.03],['armR',-1.36,-.05,.36],['foreR',-.16,-.1,0],['handR',.18,0,0],['armL',.12,0,-.18],['foreL',-.35,0,0]],
 [['chest',.1,0,-.05],['armL',-1.26,0,-.36],['foreL',-.22,.1,0],['handL',.2,0,0],['armR',-1.36,0,.32],['foreR',-.18,-.1,0],['handR',.26,0,0]],
 [['chest',.16,0,0],['armL',-1.24,0,-.34],['armR',-1.4,0,.38],['foreL',-.12,0,0],['foreR',-.2,0,0],['handL',.3,0,0],['handR',.24,0,0]],
 [['chest',.13,-.2,0],['armR',-1.42,.06,.4],['foreR',-.2,-.2,0],['handR',.14,0,0],['armL',-.35,0,-.2],['foreL',-.95,.2,-.5]],
 [['chest',.08,0,.06],['armL',-1.32,0,-.36],['armR',-.05,0,.2],['foreL',-.16,0,0],['handL',.2,0,0]],
 [['chest',.02,0,0],['armL',-1.5,0,-.3],['armR',-1.6,0,.3],['foreL',-.3,0,0],['foreR',-.24,0,0],['handL',-.2,0,0],['handR',-.2,0,0]]
]
const poses=FAMILY.map((o,i)=>({
 dur:merge(HANG,i===3?FOLD:i===2?[['chest',.04,0,0],['head',.06,0,0]]:[]),
 arkadon:merge(HANG,[['chest',.09,0,0],['neck',.12,0,0],['head',.2,0,0]]),
 // Baş omza düşmüş; boyun bunu kaldırmaz.
 egik:merge(HANG,[['chest',.03,0,.07],['neck',.05,0,.42],['head',.02,.12,.62],['armL',.02,0,-.26],['armR',.0,0,.16]]),
 uzan:merge(HANG,[['hips',.05,0,0],...REACH[i]]),
 otur:merge([['armL',-.42,0,-.14],['armR',-.42,0,.14],['foreL',-.78,0,-.2],['foreR',-.78,0,.2]],
  [['hips',-.05,0,0],['chest',.1,0,0],['legL',-1.5,.06,0],['legR',-1.5,-.06,0],['shinL',1.52,0,0],['shinR',1.52,0,0]]),
 kos:merge(HANG,[['hips',.22,0,0],['chest',.14,0,0],['head',-.3,0,0],['foreL',-.9,0,0],['foreR',-.9,0,0],['armL',0,0,-.16],['armR',0,0,.16]])
}))
export const WHO=FAMILY.map(o=>o.name)

const vertexHead=`attribute vec3 trait;uniform vec4 lap;uniform float clock,seed;uniform vec3 flow;
varying vec3 vBind,vBn,vAt,vTrait;
#include <common>`
// Otururken etek kucağa kıvrılır: kalçadan dize yatay, dizden aşağı dik iner.
const skirt=`
 if(lap.x>0.&&trait.y>.85&&trait.y<.95&&position.y<lap.y){
  float s=lap.y-position.y,q=min(s,lap.z),d=max(0.,s-lap.z);
  vec3 b=vec3(position.x*mix(1.,.86,q/lap.z),lap.y+position.z*mix(1.,.42,smoothstep(0.,.12,s))-d,q+.03+position.z*smoothstep(0.,.1,d)*.4+position.z*(1.-smoothstep(0.,.12,s)));
  transformed=mix(transformed,b,lap.x);
  vec3 m=vec3(objectNormal.x,mix(objectNormal.z,objectNormal.y,smoothstep(0.,.1,d)),mix(-objectNormal.y,objectNormal.z,smoothstep(0.,.1,d)));
  objectNormal=normalize(mix(objectNormal,m,lap.x));
 }`
const fragHead=`
varying vec3 vBind,vBn,vAt,vTrait;
uniform sampler2D sheet;uniform vec3 eyes;uniform vec4 neckY;uniform vec2 span;uniform float clock,seed,chin,seen,lost,inside;
float vHash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(vHash(i),vHash(i+vec2(1.,0.)),f.x),mix(vHash(i+vec2(0.,1.)),vHash(i+1.),f.x),f.y);}
float cellAt(vec2 q,float s,vec2 o,float soft){vec2 c=vec2(s/1344.,s/1134.)*soft;return textureGrad(sheet,o+q*c/soft,dFdx(q)*c,dFdy(q)*c).r;}
`
// Sayfadaki ön, yan ve arka görünüş, yüzeyin bağlanma duruşundaki yönüne göre karışır (ghosts.js).
const printed=`
 vec3 b=normalize(vBn);
 float head=vTrait.z,mask=smoothstep(.36,.66,vNoise(vBind.xy*vec2(9.,6.)+seed*5.)+vBind.x*3.2*sin(seed*9.));
 float wash=mask*head*lost,soft=1.+wash*8.;
 float s=756./span.x,w=s*.31*span.x*16./9./1344.,base0=378./1134.+.03*756./1134.;
 vec2 q=vBind.xy,z=vec2(-vBind.z,vBind.y);
 float side=pow(abs(b.x),2.5)*vTrait.y,front=pow(abs(b.z),1.6)+.02;
 float f=b.z>0.?cellAt(q,s,vec2(.5-w,base0),1.):cellAt(vec2(-q.x,q.y),s,vec2(.5+w,base0),1.);
 float t=(f*front+cellAt(z,s,vec2(.5,base0),1.)*side)/(front+side);
 if(head>0.){
  float r=1050.;vec2 o=vec2(0.,-chin+.065);
  float hs=cellAt(z+o,r,vec2(.75,0.),soft),hf=b.z>0.?cellAt(q+o,r,vec2(.25,0.),soft):f;
  t=mix(t,(hf*front+hs*side*1.25)/(front+side*1.25),head);
 }
 // Boynun yanı ve arkası baskıda uzayıp yırtılıyor: orada ten ve gömlek yakası kendi yerinden boyanır.
 if(head>.01){
  float edge=smoothstep(.62,.25,b.z)*(1.-smoothstep(neckY.y-.01,neckY.y+.03,vBind.y+.25*max(0.,-vBind.z-.02)));
  float band=neckY.x+.02*smoothstep(.02,-.05,vBind.z);
  float skinT=.47+.05*vNoise(vBind.xy*40.),shirt=.8-.35*smoothstep(.006,.0,abs(vBind.y-band));
  float side2=neckY.z>.5?mix(shirt,skinT,smoothstep(band-.002,band+.002,vBind.y)):skinT;
  t=mix(t,side2,edge*head*neckY.w);
 }
 // Solmuş baskı: siyahlar kahverengiye açılır, beyazlar kemik rengine iner.
 float v=mix(.12,.72,smoothstep(.02,.98,t));
 vec3 tone=v*v*mix(vec3(.86,.84,.8),vec3(1.,.9,.76),v)*.8;
 vec2 e=vec2((abs(vBind.x)-eyes.x)/(eyes.x*.72),(vBind.y-eyes.y)/(eyes.x*.56));
 float hollow=exp(-dot(e,e)*1.1)*step(0.,b.z)*step(.5,head);
 tone*=1.-.86*hollow;
 tone*=1.-.5*wash;
 // Eller yüzden parlak durmasın.
 tone*=1.-.34*step(vTrait.x,.07)*step(vTrait.y,.01)*(1.-step(.01,head));
 // Tepeden vuran lamba saçı ağartmasın.
 tone*=1.-.62*head*smoothstep(.35,.85,b.y)*smoothstep(chin+.12,chin+.17,vBind.y);
 // Yere yakın giysi toz içinde kalmış.
 tone*=mix(.6,1.,smoothstep(.0,.5,vBind.y));
 diffuseColor.rgb=tone;`
const dissolve=`
 {
  float facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
  float grit=vHash(gl_FragCoord.xy+vec2(fract(clock*7.13)*311.,fract(clock*5.37)*173.));
  float torn=vNoise(vBind.xy*vec2(26.,15.)+vec2(seed*7.+vBind.z*21.,-clock*.22));
  // Yanı başında duran biri bütündür; dağılma ancak uzakta kenarı yer.
  float away=smoothstep(1.4,5.,length(vViewPosition));
  float edge=smoothstep(.0,mix(.045,.3,away),facing)*mix(1.,smoothstep(.1,.5,torn+smoothstep(.0,.45,vBind.y)*.7),min(1.,vTrait.x*1.4)*mix(.25,1.,away));
  if(grit>=edge*seen*1.02-.01)discard;
 }`

export function apparitions(scene){
 const clock={value:0},all=new Map(),V=new T.Vector3(),damp=T.MathUtils.damp,wrap=a=>atan2(sin(a),cos(a))
 // Ayağın altındaki koyuluk. Odadaki sabit gölge haritalarına düşmezler: gidince izleri kalmasın.
 const blob=(()=>{
  const c=document.createElement('canvas');c.width=c.height=64
  const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31)
  r.addColorStop(0,'#000000d0');r.addColorStop(.45,'#00000070');r.addColorStop(1,'#00000000');g.fillStyle=r;g.fillRect(0,0,64,64)
  return new T.CanvasTexture(c)
 })()
 function make(o,i){
  const {geometry,joints}=body(o),group=new T.Group(),k=o.head/.225,hip=o.crotch+.02
  group.name='Görünme / '+o.name
  const bones=BONES.map((n,j)=>{
   const b=new T.Bone(),p=joints[j],q=PARENT[j]<0?[0,0,0]:joints[PARENT[j]]
   b.position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);return b
  })
  bones.forEach((b,j)=>{if(j)bones[PARENT[j]].add(b)})
  group.add(bones[0]);group.updateMatrixWorld()
  const own={sheet:{value:sheetOf(i)},eyes:{value:new T.Vector3(.031*k*(o.full||1),o.chin+.1155*k,0)},span:{value:new T.Vector2(SPAN[i],o.chin+o.head)},
   neckY:{value:new T.Vector4(o.chin-.042*k,o.chin,[0,2,4].includes(i)?1:0,i===3?.85:1)},
   clock,seed:{value:i*1.7+.4},chin:{value:o.chin},seen:{value:0},lost:{value:1},inside:{value:0},flow:{value:new T.Vector3()},
   lap:{value:new T.Vector4(0,hip,hip-o.knee,0)},
   lampMap:{value:null},lampDir:{value:null},hallO:{value:new T.Vector4(0,0,1,0)},power:{value:1},falter:{value:1},torchPos:{value:null},torchDir:{value:null},torchOn:{value:0},noise3:{value:null},drift:{value:0},thick:{value:1}}
  const air=hallAt(-13,-16.26).uniforms
  const enter=u=>{for(const n of ['lampMap','lampDir','hallO','power','falter','torchPos','torchDir','torchOn','noise3','drift','thick'])own[n].value=u[n].value}
  enter(air)
  const m=new T.MeshStandardMaterial({roughness:.94,metalness:0,map:own.sheet.value,color:0xffffff})
  m.userData.mains=false
  m.customProgramCacheKey=()=>'gorunme'
  m.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,own)
   sh.vertexShader=sh.vertexShader.replace('#include <common>',vertexHead)
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvBind=position;vBn=normal;vTrait=trait;')
    // Etek kıvrımı kemiklerden önce, normalle birlikte uygulanmalı.
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{vec3 transformed=position;'+skirt+'}')
    .replace('#include <skinning_vertex>',skirt.replace(/vec3 m=[\s\S]*?lap\.x\)\);/,'')+`
 #include <skinning_vertex>
 float swell=sin(clock*1.3+position.y*5.+seed)+.6*sin(clock*2.1-position.y*8.3+position.x*9.+seed*2.);
 transformed+=trait.x*(flow*.34+objectNormal*.008*swell);
 vAt=(modelMatrix*vec4(transformed,1.)).xyz;`)
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+fragHead+HALL.replace('vec3 light(','vec3 hallLight(')+HAZE)
    .replace('#include <map_fragment>',dissolve+printed)
    // Kumaş ve ten fenerde göbeği yakmasın.
    .replace('#include <opaque_fragment>',`
     if(inside>.5){
      vec3 g=normalize(inverseTransformDirection(normal,viewMatrix));
      outgoingLight=hallLight(diffuseColor.rgb,g,g,vAt,9.,.01);
      vec4 fogged=haze(vAt);outgoingLight=outgoingLight*fogged.a+fogged.rgb;
     }else outgoingLight/=1.+1.3*max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
     #include <opaque_fragment>`)
  }
  const mesh=new T.SkinnedMesh(geometry,m)
  mesh.bind(new T.Skeleton(bones),new T.Matrix4());mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.7)
  mesh.receiveShadow=true;mesh.renderOrder=3;group.add(mesh)
  // Açılışta bir iki kare renk yazmadan çizilir: gövde ekran kartına baştan yüklenir, ilk
  // görünmede kare takılmaz.
  let warm=true
  const settle=()=>{if(!warm)return;warm=false;mesh.frustumCulled=m.colorWrite=m.depthWrite=true;group.visible=own.seen.value>.002}
  mesh.frustumCulled=m.colorWrite=m.depthWrite=false;group.visible=true
  const under=new T.Mesh(new T.PlaneGeometry(.95,.8).rotateX(-pi/2),new T.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false,opacity:0}))
  under.position.y=.006;under.renderOrder=1;under.frustumCulled=false;under.material.userData.mains=false;group.add(under)
  scene.add(group)
  const now=new Float32Array(BONES.length*3),table=poses[i]
  let name='dur',goal=table.dur,mix=1,turned=0,turnTo=0,sit=0,sitTo=0,gait=0,phase=i*1.3,speed=0,aim=null,headY=0,headX=0,snap=true
  now.set(goal)
  const last=new T.Vector3()
  const api={
   who:o.name,group,mesh,height:o.chin+o.head,
   get opacity(){return own.seen.value},set opacity(v){own.seen.value=T.MathUtils.clamp(v,0,1);if(warm)settle();else group.visible=v>.002},
   // yaw 0 iken yüzü +z yönüne bakar.
   place(x,z,yaw=0,y=0){group.position.set(x,y,z);group.rotation.y=yaw;return api},
   pose(n,instant=warm||!group.visible){name=table[n]?n:'dur';goal=table[name];turnTo=name==='arkadon'?pi:0;sitTo=name==='otur'?1:0;if(instant)snap=true;return api},
   // Başın ve boynun döndüğü dünya noktası; null eski yönüne bırakır.
   look(p){aim=p?(aim??new T.Vector3()).copy(p):null;return api},
   show(v=1){if(!group.visible||warm)snap=true;api.opacity=v;return api},
   hide(){api.opacity=0;return api},
   // Avucun dünyadaki yeri: bilekten parmaklara doğru yedi santim. side: L ya da R.
   palm(side,out=new T.Vector3()){
    const j=BONES.indexOf('hand'+side),a=joints[j],b=joints[PARENT[j]];group.updateMatrixWorld(true)
    return out.set(a[0]-b[0],a[1]-b[1],a[2]-b[2]).setLength(.07).applyMatrix4(bones[j].matrixWorld)
   },
   // Hız m/sn. Çağrılmayan karede yavaşlayıp durur.
   update(dt,v=0){speed=v;return api},
   // Baskının silinmiş yarısı: 1 olağan, 0 yüz tümüyle belli.
   set lost(v){own.lost.value=v},
   step,settle
  }
  function step(dt){
   if(!group.visible)return
   const ease=snap?1:1-Math.exp(-dt*7),t=clock.value,s=own.seed.value
   for(let j=0;j<now.length;j++)now[j]+=(goal[j]-now[j])*ease
   turned+=wrap(turnTo-turned)*ease;sit+=(sitTo-sit)*ease
   gait=snap?(name==='kos'?1:0):damp(gait,name==='kos'?1:min(1,speed/1.3)*.55,8,dt)
   phase+=dt*(name==='kos'?max(speed,2.6)*2.5:speed*3.9)
   own.lap.value.x=o.skirt?sit:0
   for(let j=0;j<BONES.length;j++){
    const w=.014*sin(t*(.7+.13*(j%5))+s+j*1.9)
    bones[j].rotation.set(now[j*3]+w,now[j*3+1]+w*.5,now[j*3+2]+w*.4)
   }
   const at=n=>bones[BONES.indexOf(n)]
   if(gait>.01){
    for(const [n,p] of [['L',0],['R',pi]]){
     // Etek adımı kısaltır: diz kumaştan çıkmasın.
     const leg=o.skirt?.5:1
     const c=sin(phase+p),l=max(0,cos(phase+p))
     at('leg'+n).rotation.x-=gait*leg*(.62*c+.12);at('shin'+n).rotation.x+=gait*(.2+1.15*l)*(leg<1?.8:1)
     at('foot'+n).rotation.x+=gait*.3*c;at('arm'+n).rotation.x+=gait*.62*c
    }
    at('chest').rotation.y+=gait*.16*sin(phase);at('hips').rotation.y-=gait*.1*sin(phase)
   }
   bones[0].position.y=joints[0][1]-sit*(hip-o.knee-.015)+gait*.035*Math.abs(cos(phase))
   bones[0].rotation.y+=turned
   // Baş gövdeden önce döner. Omurganın öne eğimi başı yere bakıtmasın.
   let gy=0,gx=0
   if(aim){
    const dx=aim.x-group.position.x,dz=aim.z-group.position.z
    gy=T.MathUtils.clamp(wrap(atan2(dx,dz)-group.rotation.y-turned),-1.35,1.35)
    gx=T.MathUtils.clamp(atan2(o.chin+.1-sit*(hip-o.knee)+group.position.y-aim.y,max(.5,hypot(dx,dz))),-.5,.45)-(at('hips').rotation.x+at('chest').rotation.x)*.8-at('head').rotation.x*.5
   }
   headY=snap?gy:damp(headY,gy,2.8,dt);headX=snap?gx:damp(headX,gx,2.8,dt)
   at('head').rotation.y+=headY*.7;at('neck').rotation.y+=headY*.3;at('head').rotation.x+=headX
   // Kumaş hareketin gerisinde kalır.
   V.copy(group.position).sub(last);last.copy(group.position)
   if(snap||dt<=0||V.length()>1)V.set(0,0,0);else V.multiplyScalar(-.13/dt)
   V.clampLength(0,.45);V.applyAxisAngle(up,-group.rotation.y)
   own.flow.value.lerp(V,snap?1:1-Math.exp(-dt*5))
   const h=hallAt(group.position.x,group.position.z)
   own.inside.value=h?1:0;enter(h?h.uniforms:air)
   under.material.opacity=.62*own.seen.value*(1-.4*gait);under.visible=!h
   snap=false
  }
  all.set(o.name,api)
 }
 const up=new T.Vector3(0,1,0)
 FAMILY.forEach(make)
 let frames=0
 return {all,who:WHO,get:w=>all.get(w)??all.get('amca'),update(dt){
  clock.value+=dt
  if(frames<3&&++frames===3)for(const a of all.values())a.settle()
  for(const a of all.values())a.step(dt)
 }}
}
