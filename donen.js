import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {ROOMS,DOORS} from './layout.js'
import * as sound from './sound.js'

// Peşini bırakmayan sandalye. Sınaması: tests/sandalye.mjs (kıpırdadığı her kare eski pozuyla piksel piksel kıyaslanır).
// Oyuncu bir odadan 25 sn uzak kalınca o odadaki oturak gireceği kapıya döner ve uyanır.
// Uyanık oturak: oyuncu onu en az 0,4 sn gördükten sonra bakışından tümüyle çıkıp (genişletilmiş
// kadraj, örtülme, cam, ayna, monitör ve gölge dahil) 1,2 sn geçince ve yönü 25°'den fazla
// sapmışsa oyuncunun o anki yerine döner; 3. dönüşten sonra 25-35 cm yaklaşır (en çok 1,3 m).
const PI=Math.PI,RAD=180/PI
const MIN_AWAY=25,SEEN_NEED=.4,UNSEEN_NEED=1.2,MIN_DIFF=25/RAD
const MAX_VISIT=6,APPROACH_AFTER=3,MIN_DIST=1.3,STEP_MIN=.25,STEP_MAX=.35
const SOUND_EVERY=3,FRUSTUM_PAD=1.18
const WOOD_SFX=['ruh-tahta-1','ruh-tahta-2','ruh-tahta-3']

// Sabit, elle doğrulanmış konum ve kapı yönü tablosu. Tüm eşyaların ön yüzü yerel +Z.
const SPECS=[
 {
  id:'sandalye-b2',room:'B2',kind:'salon',r:.22,h:.89,pos:[-5.55,-11.11],yaw:-1.11,
  defaultDoor:'B1-B2',
  doors:{
   'B1-B2':{komsu:'B1',yaw:.69,pos2:[-5.37,-10.89]},
   'B2-B3':{komsu:'B3',yaw:-2.23,pos2:[-5.77,-11.28]}
  }
 },
 {
  id:'tabure-d',room:'D',kind:'revir',r:.22,h:.86,pos:[8.50,-2.40],yaw:-2.14,
  defaultDoor:'A-D',
  doors:{
   'A-D':{komsu:'A',yaw:-.86,pos2:[8.28,-2.21]},
   'D-C':{komsu:'C',yaw:3.07,pos2:[8.52,-2.70]}
  }
 },
 {
  id:'sandalye-c',room:'C',kind:'atolye',r:.22,h:.86,pos:[8.45,-7.35],yaw:2.22,
  defaultDoor:'D-C',
  doors:{
   'D-C':{komsu:'D',yaw:.11,pos2:[8.48,-7.05]},
   'B1-C':{komsu:'B1',yaw:-1.88,pos2:[8.16,-7.44]},
   'F-C':{komsu:'F',yaw:-2.94,pos2:[8.39,-7.64]}
  }
 }
]

// Oyun boyunca bir kez başka odada belirme: girilen kapıya göre yer. Eşikten ayağına kadar görünen, eşyaya
// değmeyen, yolu kapatmayan noktalar (tarandı ve her birine kapıdan bakıldı). Yeri olmayan kapıda belirmez.
const RELOCATE_SPOTS={
 A:{'A-B1':[0.3,-2.46],'A-D':[1.28,1.8]},
 B1:{'A-B1':[0.3,-7.86],'B1-C':[1,-8.56],'B1-B2':[-1,-9.36],'E-B1':[0.3,-9.86]},
 B2:{'B1-B2':[-6.4,-8.56],'B2-B3':[-7.1,-9.86]},
 B3:{'B2-B3':[-7.1,-15.26],'B3-B4':[-7.7,-17.26]},
 B4:{'B3-B4':[-7.1,-22.66],'B4-B5':[-6.4,-23.36]},
 B5:{'B4-B5':[-1,-23.36],'B5-B6':[1,-23.96]},
 B6:{'B5-B6':[6.4,-23.36],'B6-F':[7.7,-22.66]},
 C:{'D-C':[9,-8.46],'B1-C':[6.4,-8.56]},
 D:{'A-D':[7.28,1.2],'D-C':[7.4,-2.76]},
 E:{'E-B1':[-0.7,-15.16]},
 F:{'B6-F':[7.7,-17.26],'F-C':[7.7,-15.26]}
}

// Düzlemsel yansıtıcılar: pencere camları, sera/salon camları, kapalı cam kapı, TV/monitör camı ve su.
const REFLECTORS=[
 {rooms:['D'],c:[10,2.01,-2.981],n:[-1,0,0],u:[0,0,1],v:[0,1,0],hu:.98,hv:.65},
 {rooms:['B4'],c:[-11,1.7,-23.66],n:[1,0,0],u:[0,0,1],v:[0,1,0],hu:1.2,hv:.7},
 {rooms:['B3','E'],c:[-3.7,1.375,-16.26],n:[-1,0,0],u:[0,0,1],v:[0,1,0],hu:3.6,hv:1.275,both:true},
 {rooms:['B3'],c:[-11.05,1.375,-16.26],n:[1,0,0],u:[0,0,1],v:[0,1,0],hu:3.6,hv:1.275},
 {rooms:['B5','E'],c:[0,1.375,-19.96],n:[0,0,-1],u:[1,0,0],v:[0,1,0],hu:3.6,hv:1.275,both:true},
 {rooms:['B5'],c:[0,1.375,-27.31],n:[0,0,1],u:[1,0,0],v:[0,1,0],hu:3.6,hv:1.275},
 {rooms:['A','B1'],c:[0,1.79,-4.88],n:[0,0,1],u:[1,0,0],v:[0,1,0],hu:1.08,hv:.81,both:true,door:'glass'},
 {rooms:['B2'],c:[-10.27,1.07,-8.62],n:[1,0,0],u:[0,0,1],v:[0,1,0],hu:.36,hv:.26},
 {rooms:['B6'],c:[10.27,1.07,-23.9],n:[-1,0,0],u:[0,0,1],v:[0,1,0],hu:.36,hv:.26},
 {rooms:['B1'],c:[3.05,1.17,-10.8],n:[-1,0,0],u:[0,0,1],v:[0,1,0],hu:.65,hv:.22},
 {rooms:['B1'],c:[-.67,.008,-10.26],n:[0,1,0],u:[1,0,0],v:[0,0,1],hu:.71,hv:.95},
 {rooms:['F'],c:[7.4,.008,-16.26],n:[0,1,0],u:[1,0,0],v:[0,0,1],hu:3.5,hv:3.5}
]

const DOOR_PTS=DOORS.map(d=>{
 const [x,z]=d.axis==='x'?[d.at,d.c]:[d.c,d.at]
 return {id:d.id,x,z,axis:d.axis,at:d.at,c:d.c,gate:d.gate??null,pad:d.id==='A-B1'?1.8:1.25}
})

const NEIGHBORS={}
for(const d of DOOR_PTS){
 const [a,b]=d.id.split('-')
 ;(NEIGHBORS[a]??=[]).push({room:b,door:d.id,x:d.x,z:d.z,axis:d.axis,at:d.at,c:d.c,gate:d.gate})
 ;(NEIGHBORS[b]??=[]).push({room:a,door:d.id,x:d.x,z:d.z,axis:d.axis,at:d.at,c:d.c,gate:d.gate})
}

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const angleTo=(x,z,tx,tz)=>Math.atan2(tx-x,tz-z)
const degDiff=(a,b)=>Math.abs(wrap(a-b))*RAD

function roomOf(x,z){
 for(const [id,r] of Object.entries(ROOMS))if(x>r.x[0]&&x<r.x[1]&&z>r.z[0]&&z<r.z[1])return id
 return null
}

// Elektrik sistemine (power.js) bağlanmış bir temel malzemeden türetir ki karanlıkta
// odanın gücüne göre kararsın ve fener hüzmesine doğal tepki versin.
function wired(src,props={}){
 const m=src.clone()
 Object.assign(m,props)
 if(src.onBeforeCompile){
  m.onBeforeCompile=src.onBeforeCompile
  m.customProgramCacheKey=src.customProgramCacheKey
 }
 return m
}

function contactTex(){
 const c=document.createElement('canvas');c.width=128;c.height=128
 const g=c.getContext('2d'),r=g.createRadialGradient(64,64,4,64,64,62)
 r.addColorStop(0,'rgba(8,6,4,.58)');r.addColorStop(.55,'rgba(8,6,4,.30)');r.addColorStop(1,'rgba(8,6,4,0)')
 g.fillStyle=r;g.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}

function addMesh(parent,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0){
 const o=new T.Mesh(geo,mat)
 o.position.set(x,y,z);o.rotation.set(rx,ry,rz)
 o.castShadow=o.receiveShadow=true
 parent.add(o);return o
}

function lathe(parent,pts,mat,x=0,y=0,z=0,seg=28){
 return addMesh(parent,new T.LatheGeometry(pts.map(([a,b])=>new T.Vector2(a,b)),seg),mat,x,y,z)
}

function tube(parent,pts,r,mat,seg=20,rad=8){
 const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
 return addMesh(parent,new T.TubeGeometry(curve,seg,r,rad),mat)
}

function shadowDisc(parent,size,map){
 const o=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 o.rotation.x=-PI/2;o.position.y=.005;parent.add(o)
}

// B2 · 1990'lar: ceviz ayaklı, kadife minderli dönem sandalyesi. Ön yüz +Z.
function buildSalonChair(mats,shade){
 const g=new T.Group(),{walnut,brass,fabric}=mats
 g.name='Dönen sandalye (B2)'
 shadowDisc(g,.72,shade)
 const leg=[[0,.001],[.015,.001],[.016,.042],[.020,.26],[.023,.435],[0,.435]]
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const x=sx*.185,z=sz*.185
  lathe(g,leg,walnut,x,0,z,18)
  lathe(g,[[.0155,.001],[.017,.004],[.017,.038],[.016,.042]],brass,x,0,z,16)
 }
 for(const sx of [-1,1])addMesh(g,new RoundedBoxGeometry(.024,.024,.35,2,.004),walnut,sx*.185,.15,0)
 addMesh(g,new RoundedBoxGeometry(.35,.024,.024,2,.004),walnut,0,.15,-.185)
 addMesh(g,new RoundedBoxGeometry(.42,.048,.42,3,.008),walnut,0,.435,0)
 addMesh(g,new RoundedBoxGeometry(.395,.058,.395,4,.022),fabric,0,.474,.008)
 const back=new T.Group();back.position.set(0,.44,-.19);back.rotation.x=-.11;g.add(back)
 for(const sx of [-1,1])lathe(back,[[.019,0],[.018,.22],[.016,.43],[.020,.45],[.014,.462],[0,.466]],walnut,sx*.185,0,0,16)
 addMesh(back,new RoundedBoxGeometry(.41,.072,.028,3,.009),walnut,0,.415,0)
 addMesh(back,new RoundedBoxGeometry(.36,.024,.022,2,.006),walnut,0,.095,0)
 for(const sx of [-.105,0,.105])addMesh(back,new RoundedBoxGeometry(.026,.31,.016,2,.004),walnut,sx,.255,0)
 addMesh(back,new RoundedBoxGeometry(.25,.19,.036,3,.014),fabric,0,.265,.014)
 return g
}

function buildMedicalStool(mats,shade){
 const g=new T.Group(),{chrome,rubber,vinyl}=mats
 g.name='Dönen tabure (D)'
 shadowDisc(g,.66,shade)
 for(let i=0;i<4;i++){
  const a=i*PI/2+PI/4,c=Math.cos(a),s=Math.sin(a)
  tube(g,[[c*.03,.24,s*.03],[c*.14,.20,s*.14],[c*.20,.10,s*.20],[c*.215,.018,s*.215]],.011,chrome,16,8)
  lathe(g,[[0,0],[.017,0],[.018,.014],[.012,.024],[0,.024]],rubber,c*.215,0,s*.215,14)
 }
 addMesh(g,new T.TorusGeometry(.165,.0085,10,36),chrome,0,.135,0,PI/2)
 lathe(g,[[.032,.20],[.032,.29],[.020,.30],[.020,.46],[.065,.47],[.065,.485]],chrome,0,0,0,22)
 lathe(g,[[0,.48],[.175,.48],[.188,.495],[.188,.545],[.172,.562],[0,.568]],vinyl,0,0,0,36)
 addMesh(g,new T.TorusGeometry(.184,.007,8,36),rubber,0,.552,0,PI/2)
 for(const sx of [-.036,.036])tube(g,[[sx,.485,-.04],[sx,.485,-.215],[sx,.56,-.238],[sx,.77,-.225]],.0085,chrome,18,8)
 const pad=new T.BoxGeometry(.34,.145,.046,16,6,3),pp=pad.attributes.position
 for(let i=0;i<pp.count;i++){
  const u=pp.getX(i)/.17,v=pp.getY(i)/.0725
  const edge=Math.max(0,1-.18*u*u-.22*v*v)
  pp.setXYZ(i,pp.getX(i),pp.getY(i)*(.92+.08*(1-u*u)),pp.getZ(i)*edge+.052*u*u)
 }
 pad.computeVertexNormals()
 addMesh(g,pad,vinyl,0,.77,-.215)
 return g
}

// C · Atölye: kaba kesitli, yıpranmış ahşap atölye sandalyesi. Ön yüz +Z.
function buildWorkshopChair(mats,shade){
 const g=new T.Group(),{pine,darkWood,iron}=mats
 g.name='Dönen sandalye (C)'
 shadowDisc(g,.70,shade)
 for(const sx of [-1,1])for(const sz of [-1,1]){
  addMesh(g,new RoundedBoxGeometry(.038,.45,.038,2,.005),darkWood,sx*.175,.225,sz*.175,sz*.03,0,-sx*.03)
  addMesh(g,new RoundedBoxGeometry(.044,.035,.044,2,.003),iron,sx*.18,.018,sz*.18)
 }
 for(const sx of [-1,1])addMesh(g,new RoundedBoxGeometry(.026,.028,.35,2,.004),darkWood,sx*.175,.14,0)
 addMesh(g,new RoundedBoxGeometry(.34,.028,.026,2,.004),darkWood,0,.14,0)
 addMesh(g,new RoundedBoxGeometry(.43,.036,.42,3,.009),pine,0,.458,0)
 const back=new T.Group();back.position.set(0,.46,-.185);back.rotation.x=-.09;g.add(back)
 for(const sx of [-1,1])addMesh(back,new RoundedBoxGeometry(.036,.41,.032,2,.005),darkWood,sx*.175,.205,0)
 addMesh(back,new RoundedBoxGeometry(.41,.095,.022,3,.006),pine,0,.35,.012)
 addMesh(back,new RoundedBoxGeometry(.39,.072,.020,3,.005),pine,0,.205,.012)
 for(const sx of [-.175,.175])for(const y of [.205,.35])addMesh(back,new T.CylinderGeometry(.0055,.0055,.008,8),iron,sx,y,.024,PI/2)
 return g
}

export function donenler({scene,P,cam,power,layout,blockers,dirty,gorus,walk,torch,cctv,events,extras,mesaj,hide,bahce,antre,glassDoor,wound}){
 const srv=layout.service,kit=layout.salon.kit,shade=contactTex()
 const mats={
  walnut:wired(srv.trim,{color:new T.Color(0x6c4830),roughness:.62}),
  darkWood:wired(srv.trim,{color:new T.Color(0x523824),roughness:.74}),
  pine:wired(srv.wood,{color:new T.Color(0xa67a52),roughness:.80}),
  brass:wired(kit.brass,{color:new T.Color(0xb88b48),roughness:.38,metalness:.55}),
  fabric:wired(kit.velvet,{color:new T.Color(0x7e4c3c),roughness:.94}),
  chrome:wired(srv.nickel,{color:new T.Color(0xc8cec8),roughness:.24,metalness:.82}),
  rubber:wired(srv.dark,{color:new T.Color(0x1b1d1c),roughness:.92,metalness:0}),
  vinyl:wired(srv.enamel,{color:new T.Color(0x3a4f46),roughness:.52,metalness:.06}),
  iron:wired(srv.iron,{color:new T.Color(0x33302c),roughness:.58,metalness:.55})
 }
 const builders={salon:buildSalonChair,revir:buildMedicalStool,atolye:buildWorkshopChair}

 const items=SPECS.map(spec=>{
  const group=builders[spec.kind](mats,shade)
  group.position.set(spec.pos[0],0,spec.pos[1])
  group.rotation.y=spec.yaw
  scene.add(group)
  group.updateMatrixWorld(true)
  const key='donen-'+spec.id
  const it={
   ...spec,homeRoom:spec.room,key,group,
   count:0,visitTurns:0,door:null,visited:false,armed:false,awake:false,
   leftAt:-1e9,seenTime:0,unseenTime:0,wasSeen:false,seenInVisit:false,
   lastAfterDiff:null,lastTurnDelta:null,
   x:spec.pos[0],z:spec.pos[1],angle:spec.yaw
  }
  blockers.set(key,[it.x-it.r,it.x+it.r,it.z-it.r,it.z+it.r])
  return it
 })

 let clock=0,total=0,lastRoom=P.room,lastMoved=null,scanWait=0,sfxIdx=-1
 let rel={state:'idle',item:null,from:null,staged:null,door:null,lifted:false}
 const expFrustum=new T.Frustum(),monFrustum=new T.Frustum(),pMat=new T.Matrix4(),vp=new T.Matrix4()
 const eye=new T.Vector3(),pt=new T.Vector3(),chk=new T.Vector3(),lPos=new T.Vector3(),tPos=new T.Vector3()
 const sDir=new T.Vector3(),rayV=new T.Vector3(),gBase=new T.Vector3(),gEnd=new T.Vector3()
 const box=new T.Box3(),monPt=new T.Vector3(3.1,1.15,-10.85)
 const shadowLights=[],staticSpots=[]
 scene.traverse(o=>{
  if(o.isLight&&o.castShadow){
   shadowLights.push(o)
   if(o.isSpotLight&&o.shadow.autoUpdate===false)staticSpots.push(o)
  }
 })
 if(torch?.light&&!shadowLights.includes(torch.light))shadowLights.push(torch.light)

 function nearRoom(id,x,z,pad=.45){
  const r=ROOMS[id]
  return !!r&&x>r.x[0]-pad&&x<r.x[1]+pad&&z>r.z[0]-pad&&z<r.z[1]+pad
 }

 function frozen(){
  if(P.up||P.room==='U'||P.h>1)return true
  if(hide?.active||wound?.down)return true
  if(events?.active||events?.ending)return true
  if(extras?.kaset?.playing||extras?.calls?.active||mesaj?.active)return true
  if(bahce&&(bahce.caught||bahce.state==='kovalama'||bahce.state==='vurus'))return true
  return false
 }

 function prepareFrustums(){
  cam.updateMatrixWorld()
  cam.getWorldPosition(eye)
  pMat.copy(cam.projectionMatrix)
  pMat.elements[0]/=FRUSTUM_PAD
  pMat.elements[5]/=FRUSTUM_PAD
  vp.multiplyMatrices(pMat,cam.matrixWorldInverse)
  expFrustum.setFromProjectionMatrix(vp)
 }

 function torchLit(sx,sz,h){
  const l=torch?.light
  if(!torch?.on||!l||l.intensity<=1)return false
  l.getWorldPosition(lPos);l.target.getWorldPosition(tPos)
  sDir.copy(tPos).sub(lPos).normalize()
  rayV.set(sx-lPos.x,h*.5-lPos.y,sz-lPos.z)
  const d=rayV.length()
  return d<12&&rayV.dot(sDir)/Math.max(d,.01)>Math.cos(l.angle+.08)
 }

 // Oyuncu sandalyeyi gerçekten gördü mü: oda aydınlık ya da fener altında, normal kadrajda ve önü açık.
 function seenDirectly(it){
  if(!it.group.visible)return false
  if(P.room!==it.room&&!nearRoom(it.room,P.x,P.z,.8))return false
  if(Math.hypot(P.x-it.x,P.z-it.z)>10)return false
  if(power.at(it.room)<.18&&!torchLit(it.x,it.z,it.h))return false
  const r=it.r*.85
  for(const [dx,y,dz] of [[0,it.h*.55,0],[0,it.h*.9,0],[r,it.h*.5,r],[-r,it.h*.5,-r],[r,it.h*.5,-r],[-r,it.h*.5,r]]){
   const px=it.x+dx,pz=it.z+dz
   pt.set(px,y,pz).project(cam)
   if(pt.z<-1||pt.z>1||Math.abs(pt.x)>.96||Math.abs(pt.y)>.96)continue
   if(!gorus||gorus.open(px,y,pz))return true
  }
  return false
 }

 function monitorObservable(b){
  if(!cctv?.live||!cctv.cam)return false
  if(P.room!=='B1'&&!expFrustum.containsPoint(monPt))return false
  cctv.cam.updateMatrixWorld()
  vp.multiplyMatrices(cctv.cam.projectionMatrix,cctv.cam.matrixWorldInverse)
  monFrustum.setFromProjectionMatrix(vp)
  return monFrustum.intersectsBox(b)
 }

 // Aynalı yüzey, cam, TV/monitör camı ve su birikintisinde yansıma görünüyorsa kıpırdamaz.
 function reflectionObservable(it,sx,sz,room){
  const r=it.r
  for(const ref of REFLECTORS){
   if(!ref.rooms.includes(room))continue
   if(ref.door==='glass'&&glassDoor?.open)continue
   const [cx,cy,cz]=ref.c,[nx,ny,nz]=ref.n,[ux,uy,uz]=ref.u,[vx,vy,vz]=ref.v
   const sideE=(eye.x-cx)*nx+(eye.y-cy)*ny+(eye.z-cz)*nz
   if(!ref.both&&sideE<=.02||Math.abs(sideE)<=.02)continue
   const sgn=sideE>0?1:-1
   for(const [dx,qy,dz] of [[0,.22,0],[0,.55,0],[0,it.h,0],[r,.6,0],[-r,.6,0],[0,.6,r],[0,.6,-r]]){
    const qx=sx+dx,qz=sz+dz
    const sideP=(qx-cx)*nx+(qy-cy)*ny+(qz-cz)*nz
    if(sideP*sgn<=.02)continue
    const pmx=qx-2*sideP*nx,pmy=qy-2*sideP*ny,pmz=qz-2*sideP*nz
    const t=sideE/(sideE+sideP)
    const hx=eye.x+t*(pmx-eye.x),hy=eye.y+t*(pmy-eye.y),hz=eye.z+t*(pmz-eye.z)
    const ex=hx-cx,ey=hy-cy,ez=hz-cz
    if(Math.abs(ex*ux+ey*uy+ez*uz)>ref.hu+.15||Math.abs(ex*vx+ey*vy+ez*vz)>ref.hv+.15)continue
    pt.set(hx,hy,hz)
    if(!expFrustum.containsPoint(pt))continue
    chk.set(hx+nx*sgn*.05,Math.max(.05,hy+ny*sgn*.05),hz+nz*sgn*.05)
    if(!gorus||gorus.open(chk.x,chk.y,chk.z))return true
   }
  }
  return false
 }

 // Fener ve gölge düşüren oda ışıklarının zemine/duvara attığı gölge kadrajdaysa bekler.
 function shadowObservable(it,sx,sz,room){
  const rm=ROOMS[room]
  if(!rm)return false
  const r=it.r
  for(const light of shadowLights){
   if(!light.visible||light.intensity<=.05)continue
   const isTorch=light===torch?.light
   light.getWorldPosition(lPos)
   if(!isTorch){
    const lr=roomOf(lPos.x,lPos.z)
    let hitRoom=lr===room
    if(!hitRoom&&light.isSpotLight){light.target.getWorldPosition(tPos);hitRoom=roomOf(tPos.x,tPos.z)===room}
    if(!hitRoom)continue
   }
   const maxD=isTorch?7.5:(light.distance||12)
   const dx=sx-lPos.x,dy=it.h*.5-lPos.y,dz=sz-lPos.z,dS=Math.hypot(dx,dy,dz)
   if(dS>maxD+.4)continue
   if(dS<.08)return true
   if(light.isSpotLight){
    light.target.getWorldPosition(tPos)
    sDir.copy(tPos).sub(lPos).normalize()
    if((dx*sDir.x+dy*sDir.y+dz*sDir.z)/dS<Math.cos(light.angle+.16))continue
   }
   for(const [ox,qy,oz] of [[0,it.h,0],[r,it.h*.85,r],[-r,it.h*.85,r],[r,it.h*.85,-r],[-r,it.h*.85,-r]]){
    const qx=sx+ox,qz=sz+oz
    rayV.set(qx-lPos.x,qy-lPos.y,qz-lPos.z)
    const dQ=rayV.length()
    if(dQ<.05)return true
    rayV.divideScalar(dQ)
    let tHit=maxD-dQ
    if(tHit<=.02)continue
    if(rayV.y<-.02)tHit=Math.min(tHit,-qy/rayV.y)
    else if(rayV.y>.02)tHit=Math.min(tHit,(rm.h-qy)/rayV.y)
    if(rayV.x>.02)tHit=Math.min(tHit,(rm.x[1]-qx)/rayV.x)
    else if(rayV.x<-.02)tHit=Math.min(tHit,(rm.x[0]-qx)/rayV.x)
    if(rayV.z>.02)tHit=Math.min(tHit,(rm.z[1]-qz)/rayV.z)
    else if(rayV.z<-.02)tHit=Math.min(tHit,(rm.z[0]-qz)/rayV.z)
    if(tHit<=.02)continue
    gEnd.set(qx+rayV.x*tHit,qy+rayV.y*tHit,qz+rayV.z*tHit)
    gBase.set(qx,.03,qz)
    for(const f of [.35,.7,1]){
     pt.lerpVectors(gBase,gEnd,f)
     if(!expFrustum.containsPoint(pt))continue
     chk.copy(pt).addScaledVector(rayV,-.06)
     chk.y=Math.max(.05,Math.min(rm.h-.05,chk.y))
     if(!gorus||gorus.open(chk.x,chk.y,chk.z))return true
    }
   }
  }
  return false
 }

 function isObservableAt(it,room,sx,sz){
  const pad=it.r+.08
  box.min.set(sx-pad,0,sz-pad)
  box.max.set(sx+pad,it.h+.06,sz+pad)
  if(monitorObservable(box))return 'monitor'
  if(expFrustum.intersectsBox(box)){
   if(P.room===room&&Math.hypot(P.x-sx,P.z-sz)<1.05)return 'kadraj'
   const ys=[.06,it.h*.5,it.h+.04]
   for(const [ox,oz] of [[0,0],[pad,0],[-pad,0],[0,pad],[0,-pad],[pad,pad],[-pad,pad],[pad,-pad],[-pad,-pad]]){
    for(const y of ys){
     const px=sx+ox,pz=sz+oz
     if(!expFrustum.containsPoint(pt.set(px,y,pz)))continue
     if(!gorus||gorus.open(px,y,pz))return 'kadraj'
    }
   }
  }
  if(reflectionObservable(it,sx,sz,room))return 'yansima'
  if(shadowObservable(it,sx,sz,room))return 'golge'
  return ''
 }

 function isObservable(it,nx=it.x,nz=it.z,room=it.room){
  const neden=it.group.visible?isObservableAt(it,it.room,it.x,it.z):''
  return neden||(nx!==it.x||nz!==it.z||room!==it.room?isObservableAt(it,room,nx,nz):'')
 }

 function insideWalk(x,z,room){
  if(room==='A')return antre?antre(x,z):true
  return walk?walk.inside(x,z):true
 }

 function doorInside(room,d){
  const r=ROOMS[room],cx=(r.x[0]+r.x[1])/2,cz=(r.z[0]+r.z[1])/2
  return d.axis==='x'?[d.at+Math.sign(cx-d.at)*.9,d.c]:[d.c,d.at+Math.sign(cz-d.at)*.9]
 }

 // Aday yerin oda, mobilya, kapı ağzı, saklanma ağzı ve Bahçıvan yolu açısından geçerliliği.
 function canPlace(it,nx,nz,room=it.room){
  const r=ROOMS[room]
  if(!r)return false
  const wallPad=it.r+.18
  if(nx<r.x[0]+wallPad||nx>r.x[1]-wallPad||nz<r.z[0]+wallPad||nz>r.z[1]-wallPad)return false
  for(const [dx,dz] of [[0,0],[.12,.12],[-.12,.12],[.12,-.12],[-.12,-.12]]){
   if(!insideWalk(nx+dx,nz+dz,room))return false
  }
  for(const [k,[x0,x1,z0,z1]] of blockers){
   if(k===it.key)continue
   const pad=k.startsWith('donen-')?.85:it.r+.35
   if(nx>x0-pad&&nx<x1+pad&&nz>z0-pad&&nz<z1+pad)return false
  }
  for(const d of DOOR_PTS)if(Math.hypot(nx-d.x,nz-d.z)<d.pad)return false
  if(Math.hypot(nx-10.9,nz+17.1)<1.5)return false
  if(hide?.spots){
   for(const s of hide.spots){
    if(Math.hypot(nx-s.out[0],nz-s.out[1])<.75||Math.hypot(nx-s.stand[0],nz-s.stand[1])<.75)return false
   }
  }
  if(bahce?.home&&Math.hypot(nx-bahce.x,nz-bahce.z)<.95)return false
  const nav=bahce?.nav
  if(nav){
   const prev=blockers.get(it.key)
   const entries=(NEIGHBORS[room]??[]).filter(d=>d.gate!=='curtain'||walk?.open.has('curtain')).map(d=>doorInside(room,d))
   const pairs=[]
   for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){
    if(nav.path(entries[i][0],entries[i][1],entries[j][0],entries[j][1],{raw:true,limit:22}))pairs.push([entries[i],entries[j]])
   }
   const pDoor=P.room===room?entries.find(e=>nav.path(P.x,P.z,e[0],e[1],{raw:true,limit:18})):null
   const gGoal=bahce.home&&bahce.me?.goal&&nav.path(bahce.x,bahce.z,bahce.me.goal[0],bahce.me.goal[1],{raw:true,limit:36})?bahce.me.goal:null
   blockers.set(it.key,[nx-it.r,nx+it.r,nz-it.r,nz+it.r])
   let ok=true
   try{
    for(const [a,b] of pairs)if(!nav.path(a[0],a[1],b[0],b[1],{raw:true,limit:22})){ok=false;break}
    if(ok&&pDoor&&!nav.path(P.x,P.z,pDoor[0],pDoor[1],{raw:true,limit:18}))ok=false
    if(ok&&gGoal&&!nav.path(bahce.x,bahce.z,gGoal[0],gGoal[1],{raw:true,limit:36}))ok=false
   }finally{
    if(prev)blockers.set(it.key,prev);else blockers.delete(it.key)
   }
   if(!ok)return false
  }
  return true
 }

 function chooseStep(it){
  if(it.count<APPROACH_AFTER)return [it.x,it.z]
  const dist=Math.hypot(P.x-it.x,P.z-it.z)
  if(dist<=MIN_DIST+.02)return [it.x,it.z]
  const base=Math.min(dist-MIN_DIST,STEP_MIN+Math.random()*(STEP_MAX-STEP_MIN))
  if(base<.08)return [it.x,it.z]
  const ang=Math.atan2(P.x-it.x,P.z-it.z)
  const steps=base>STEP_MIN+.02?[base,STEP_MIN]:[base]
  for(const st of steps){
   for(const off of [0,.25,-.25,.5,-.5]){
    const a=ang+off,nx=it.x+Math.sin(a)*st,nz=it.z+Math.cos(a)*st
    const nd=Math.hypot(P.x-nx,P.z-nz)
    if(nd<MIN_DIST-.01||dist-nd<Math.min(.18,st*.75))continue
    if(canPlace(it,nx,nz,it.room)&&!isObservableAt(it,it.room,nx,nz))return [nx,nz]
   }
  }
  return [it.x,it.z]
 }

 function refreshShadows(){
  dirty()
  for(const o of staticSpots)o.shadow.needsUpdate=true
 }

 function placeItem(it,room,x,z,angle,visible=true){
  it.room=room;it.x=x;it.z=z;it.angle=angle
  it.group.visible=visible
  it.group.position.set(x,0,z)
  it.group.rotation.y=angle
  it.group.updateMatrixWorld(true)
  if(visible)blockers.set(it.key,[x-it.r,x+it.r,z-it.r,z+it.r])
  else blockers.delete(it.key)
  refreshShadows()
 }

 function playCreak(it){
  sfxIdx=(sfxIdx+1+Math.floor(Math.random()*(WOOD_SFX.length-1)))%WOOD_SFX.length
  // Kendi kaydı paketteyse o, değilse ev içinden bir tahta teması.
  sound.at(sound.clip('sandalye-don')?'sandalye-don':WOOD_SFX[sfxIdx],[it.x,.08,it.z],{volume:.24,near:1.8,rate:.92+Math.random()*.14})
 }

 function resetItem(it){
  it.count=0;it.visitTurns=0;it.door=null;it.armed=false;it.awake=false
  it.seenTime=0;it.unseenTime=0;it.wasSeen=false;it.seenInVisit=false
  it.lastAfterDiff=null;it.lastTurnDelta=null;it.leftAt=-1e9;it.visited=false
  placeItem(it,it.homeRoom,it.pos[0],it.pos[1],it.yaw,true)
 }

 function sifirla(){
  total=0;lastMoved=null;scanWait=0;lastRoom=P.room
  rel={state:'idle',item:null,from:null,staged:null,door:null,lifted:false}
  for(const it of items)resetItem(it)
 }

 function updateRelocate(dt){
  if(rel.state==='idle'||rel.state==='done')return
  const it=rel.item
  if(rel.state==='missing'){
   if(!rel.lifted){
    if(P.room!==it.homeRoom&&!(rel.engel=isObservable(it))){
     placeItem(it,it.homeRoom,it.x,it.z,it.angle,false)
     rel.lifted=true
    }
    return
   }
   if(rel.staged&&P.room===rel.staged||(rel.ara=(rel.ara??0)-dt)>0)return
   rel.ara=.12
   const adj=(NEIGHBORS[P.room]??[])
    .filter(n=>n.room!==it.homeRoom&&n.room!=='U'&&RELOCATE_SPOTS[n.room]?.[n.door]&&(n.gate!=='curtain'||walk?.open.has('curtain')))
    .sort((a,b)=>Math.hypot(P.x-a.x,P.z-a.z)-Math.hypot(P.x-b.x,P.z-b.z))
   for(const n of adj){
    if(n.room===rel.staged)return
    if(rel.staged&&isObservable(it))return
    const [rx,rz]=RELOCATE_SPOTS[n.room][n.door]
    if(isObservableAt(it,n.room,rx,rz)||!canPlace(it,rx,rz,n.room))continue
    const yaw=angleTo(rx,rz,n.x,n.z)
    placeItem(it,n.room,rx,rz,yaw,true)
    rel.staged=n.room;rel.door=n.door;it.door=n.door
    it.visitTurns=0;it.wasSeen=false;it.seenTime=0;it.unseenTime=0
    return
   }
  }else if(rel.state==='revealed'){
   if(P.room===rel.staged)return
   if(isObservable(it,it.pos[0],it.pos[1],it.homeRoom))return
   placeItem(it,it.homeRoom,it.pos[0],it.pos[1],it.yaw,true)
   it.door=null;it.visitTurns=0;it.wasSeen=false;it.seenTime=0;it.unseenTime=0
   rel.state='done';rel.staged=null
  }
 }

 function update(dt){
  if(!dt)return
  clock+=dt
  if(P.room!==lastRoom){
   const prev=lastRoom
   lastRoom=P.room
   for(const it of items){
    if(it.room===prev){
     const shouldRelocate=rel.state==='idle'&&!frozen()&&power.on&&it.awake&&it.room===it.homeRoom&&it.count>=2&&it.seenInVisit&&P.room!=='U'&&P.room!==it.homeRoom
     it.visitTurns=0;it.seenTime=0;it.unseenTime=0;it.wasSeen=false;it.seenInVisit=false
     if(it.homeRoom===prev&&it.visited){it.leftAt=clock;it.armed=true}
     if(shouldRelocate)rel={state:'missing',item:it,from:prev,staged:null,door:null,lifted:false}
    }
    if(it.room===P.room){
     it.visited=true;it.visitTurns=0;it.seenTime=0;it.unseenTime=0;it.wasSeen=false;it.seenInVisit=false
    }
   }
  }else{
   for(const it of items)if(it.room===P.room)it.visited=true
  }

  if(frozen()){
   for(const it of items)it.unseenTime=0
   return
  }

  prepareFrustums()
  updateRelocate(dt)

  // Uyanık oturak: oyuncu gördükten sonra bakıştan 1,2 sn çıkarsa ve yön >25° sapmışsa döner.
  for(const it of items){
   if(!it.awake||!it.group.visible||it.room!==P.room)continue
   if(seenDirectly(it)){
    it.seenTime+=dt;it.unseenTime=0
    if(it.seenTime>=SEEN_NEED){
     it.wasSeen=true;it.seenInVisit=true
     if(rel.item===it&&rel.state==='missing'&&rel.staged===P.room)rel.state='revealed'
    }
    continue
   }
   it.seenTime=0
   if(it.engel=isObservable(it)){it.unseenTime=0;continue}
   if(!it.wasSeen||it.visitTurns>=MAX_VISIT)continue
   it.unseenTime+=dt
   if(it.unseenTime<UNSEEN_NEED)continue
   const wantYaw=angleTo(it.x,it.z,P.x,P.z)
   const diff=Math.abs(wrap(wantYaw-it.angle))
   if(diff<=MIN_DIFF)continue
   const [nx,nz]=chooseStep(it)
   if(isObservable(it,nx,nz)){it.unseenTime=0;continue}
   const finalYaw=angleTo(nx,nz,P.x,P.z)
   placeItem(it,it.room,nx,nz,finalYaw,true)
   it.count++;it.visitTurns++;total++;lastMoved=it.id
   it.lastTurnDelta=diff*RAD
   it.lastAfterDiff=degDiff(it.angle,angleTo(it.x,it.z,P.x,P.z))
   it.wasSeen=false;it.seenTime=0;it.unseenTime=0
   if(it.count%SOUND_EVERY===0)playCreak(it)
  }

  // İlk dönüş (25 sn uzakta kalma kuralı): oturağı uyandırır.
  if(!power.on)return
  if((scanWait-=dt)>0)return
  scanWait=.22
  for(const it of items){
   if(it.awake||!it.armed||!it.group.visible||it.room!==it.homeRoom)continue
   if(clock-it.leftAt<MIN_AWAY||power.at(it.room)<.4)continue
   const hit=Object.entries(it.doors).find(([,d])=>d.komsu===P.room)
   if(!hit)continue
   const [doorId,info]=hit
   if(P.room===it.room||nearRoom(it.room,P.x,P.z,.45)||isObservable(it))continue
   const prevAngle=it.angle
   placeItem(it,it.room,it.pos[0],it.pos[1],info.yaw,true)
   it.door=doorId;it.count=1;it.awake=true;it.armed=false
   it.visitTurns=0;it.wasSeen=false;it.seenTime=0;it.unseenTime=0
   it.lastTurnDelta=degDiff(prevAngle,info.yaw)
   it.lastAfterDiff=degDiff(it.angle,angleTo(it.x,it.z,P.x,P.z))
   total++;lastMoved=it.id
   break
  }
 }

 // Geliştirme ve sınama için: eşyayı adı ya da odasıyla doğrudan döndür ve uyandır (0 sıfırlar).
 function zorla(id,doorId,stage){
  const it=items.find(o=>o.id===id||o.room===id||o.homeRoom===id)
  if(!it)return null
  if(rel.item===it)rel={state:'idle',item:null,from:null,staged:null,door:null,lifted:false}
  const next=stage??(it.count>=2?0:it.count+1)
  if(next===0){resetItem(it);total=items.reduce((s,o)=>s+o.count,0);return {id:it.id,room:it.room,count:0,door:null,pos:[it.x,it.z],yaw:it.angle,awake:false}}
  const d=doorId&&it.doors[doorId]?doorId:it.defaultDoor
  const target=it.doors[d]??it.doors[it.defaultDoor]
  const [nx,nz]=next>=2?target.pos2:it.pos
  const prevAngle=it.angle
  placeItem(it,it.homeRoom,nx,nz,target.yaw,true)
  it.door=d;it.count=next;it.awake=true;it.visited=true;it.armed=false
  it.visitTurns=0;it.wasSeen=false;it.seenTime=0;it.unseenTime=0;it.seenInVisit=false
  it.lastTurnDelta=degDiff(prevAngle,target.yaw)
  it.lastAfterDiff=degDiff(it.angle,angleTo(it.x,it.z,P.x,P.z))
  total=items.reduce((s,o)=>s+o.count,0)
  lastMoved=it.id
  return {id:it.id,room:it.room,count:it.count,door:it.door,pos:[it.x,it.z],yaw:it.angle,awake:true}
 }

 return {
  update,zorla,sifirla,
  get durum(){
   const cur=items.find(o=>o.id===lastMoved)||items.find(o=>o.room===P.room&&o.awake)||null
   const curDiff=cur?+degDiff(cur.angle,angleTo(cur.x,cur.z,P.x,P.z)).toFixed(1):null
   return {
    toplam:total,donus:total,son:lastMoved,
    sonAciFarki:curDiff,
    sonSapma:cur?.lastTurnDelta!==null&&cur?.lastTurnDelta!==undefined?+cur.lastTurnDelta.toFixed(1):null,
    tasinma:rel.state,tasinan:rel.item?.id??null,tasinmaOda:rel.staged,tasinmaEngel:rel.engel??'',
    saat:+clock.toFixed(1),
    esyalar:items.map(it=>({
     id:it.id,oda:it.room,evOda:it.homeRoom,uyanik:it.awake,
     sayi:it.count,donus:it.count,ziyaret:it.visitTurns,kapi:it.door,
     konum:[+it.x.toFixed(2),+it.z.toFixed(2)],aci:+it.angle.toFixed(2),
     aciFarki:+degDiff(it.angle,angleTo(it.x,it.z,P.x,P.z)).toFixed(1),
     sonAciFarki:it.lastAfterDiff!==null?+it.lastAfterDiff.toFixed(1):null,
     sonSapma:it.lastTurnDelta!==null?+it.lastTurnDelta.toFixed(1):null,
     goruldu:it.wasSeen,engel:it.engel??'',bakisSure:+it.seenTime.toFixed(2),disariSure:+it.unseenTime.toFixed(2),
     hazir:it.armed,cikis:it.leftAt>-1e8?+(clock-it.leftAt).toFixed(1):null
    }))
   }
  }
 }
}
