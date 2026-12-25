import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {ROOMS} from './layout.js'

// Oyuncu bir odadan çıkıp en az 25 sn sonra döndüğünde o odadaki serbest bir eşya
// gireceği kapıya dönmüş olur. Yazı, ses ve olay kaydı yoktur; fark ederse eder.
// Görülürken ya da oyuncu aynı odadayken asla kıpırdamaz (cam kapı/pencere dahil).
const PI=Math.PI
const MIN_AWAY=25,MAX_TOTAL=4,MAX_ITEM=2

// Sabit, elle doğrulanmış konum ve kapı yönü tablosu. Tüm eşyaların ön yüzü yerel +Z.
// Her konum duvarlardan, kolonlardan, mevcut mobilyalardan ve yürüyüş yolundan uzaktır.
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
  id:'bust-b4',room:'B4',kind:'bust',r:.19,h:1.38,pos:[-6.90,-24.96],yaw:-1.52,
  defaultDoor:'B3-B4',
  doors:{
   'B3-B4':{komsu:'B3',yaw:-.10,pos2:[-6.93,-24.66]},
   'B4-B5':{komsu:'B5',yaw:1.19,pos2:[-6.64,-24.86]}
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
 // Alt kayıt çıtaları ve oturma kasası
 for(const sx of [-1,1])addMesh(g,new RoundedBoxGeometry(.024,.024,.35,2,.004),walnut,sx*.185,.15,0)
 addMesh(g,new RoundedBoxGeometry(.35,.024,.024,2,.004),walnut,0,.15,-.185)
 addMesh(g,new RoundedBoxGeometry(.42,.048,.42,3,.008),walnut,0,.435,0)
 addMesh(g,new RoundedBoxGeometry(.395,.058,.395,4,.022),fabric,0,.474,.008)
 // Sırtlık (-Z tarafında, hafif geriye yatık)
 const back=new T.Group();back.position.set(0,.44,-.19);back.rotation.x=-.11;g.add(back)
 for(const sx of [-1,1])lathe(back,[[.019,0],[.018,.22],[.016,.43],[.020,.45],[.014,.462],[0,.466]],walnut,sx*.185,0,0,16)
 addMesh(back,new RoundedBoxGeometry(.41,.072,.028,3,.009),walnut,0,.415,0)
 addMesh(back,new RoundedBoxGeometry(.36,.024,.022,2,.006),walnut,0,.095,0)
 for(const sx of [-.105,0,.105])addMesh(back,new RoundedBoxGeometry(.026,.31,.016,2,.004),walnut,sx,.255,0)
 addMesh(back,new RoundedBoxGeometry(.25,.19,.036,3,.014),fabric,0,.265,.014)
 return g
}

// B4 · 1950'ler: ahşap sütun kaide üzerinde alçı büst. Yüzü yerel +Z yönüne bakar.
function buildBust(mats,shade){
 const g=new T.Group(),{darkWood,brass,plaster,plasterDark}=mats
 g.name='Dönen büst (B4)'
 shadowDisc(g,.64,shade)
 // Kademeli ahşap kaide (0..0.94 m)
 addMesh(g,new RoundedBoxGeometry(.36,.06,.36,3,.009),darkWood,0,.03,0)
 addMesh(g,new RoundedBoxGeometry(.31,.05,.31,3,.008),darkWood,0,.085,0)
 addMesh(g,new RoundedBoxGeometry(.23,.72,.23,3,.008),darkWood,0,.47,0)
 // Sütun yüzlerindeki çökük pano çıtaları
 for(const ry of [0,PI/2,PI,-PI/2]){
  const p=new T.Group();p.rotation.y=ry;g.add(p)
  addMesh(p,new RoundedBoxGeometry(.155,.54,.014,2,.003),darkWood,0,.47,.114)
 }
 addMesh(g,new RoundedBoxGeometry(.26,.022,.26,2,.004),brass,0,.84,0)
 addMesh(g,new RoundedBoxGeometry(.31,.045,.31,3,.008),darkWood,0,.875,0)
 addMesh(g,new RoundedBoxGeometry(.34,.04,.34,3,.008),darkWood,0,.918,0)
 // Alçı büst (0.94..1.38 m)
 const y0=.938
 lathe(g,[[0,0],[.082,0],[.086,.014],[.064,.034],[.046,.065],[.054,.082],[0,.085]],plaster,0,y0,0,32)
 // Omuzlar ve göğüs
 const chest=new T.SphereGeometry(1,28,18).scale(.155,.105,.092)
 addMesh(g,chest,plaster,0,y0+.135,-.006)
 // Kıvrımlı yaka/drape şeridi (ön göğüs)
 tube(g,[[-.135,y0+.145,.025],[-.07,y0+.095,.082],[0,y0+.082,.092],[.07,y0+.095,.082],[.135,y0+.145,.025]],.018,plaster,20,10)
 // Boyun
 lathe(g,[[.058,0],[.046,.035],[.044,.082],[.048,.105]],plaster,0,y0+.195,0,24)
 // Baş: yüksek çözünürlüklü oyma kafatası (+Z yüz: göz çukurları, burun, dudak, çene; -Z saç ve topuz)
 const headY=y0+.332
 const skull=new T.SphereGeometry(1,40,30),sp=skull.attributes.position
 for(let i=0;i<sp.count;i++){
  let x=sp.getX(i),y=sp.getY(i),z=sp.getZ(i)
  let rx=.076,ry=.098,rz=.088
  // Çeneye doğru daralma
  if(y<0)rx*=1-.26*Math.min(1,-y*1.2)
  let px=x*rx,py=y*ry,pz=z*rz
  if(z>0){
   // İki göz çukuru gerçekten içe göçer
   for(const sx of [-1,1]){
    const d=((x-sx*.36)/.21)**2+((y-.09)/.15)**2
    if(d<1)pz-=.014*(1-d)*(1-d)
   }
   // Kaş kemeri ve elmacık kabartısı
   const brow=Math.exp(-(((y-.25)/.10)**2)-((x/.62)**2))
   pz+=.008*brow
   // Burun sırtı
   const nose=Math.exp(-((x/.13)**2)-(((y+.03)/.24)**2))*Math.max(0,1-Math.abs(y-.02)*1.6)
   pz+=.020*nose
   // Dudak ve çene çıkıntısı
   pz+=.007*Math.exp(-((x/.24)**2)-(((y+.38)/.09)**2))
   pz+=.010*Math.exp(-((x/.26)**2)-(((y+.66)/.16)**2))
  }else{
   // Arkada hafif kabaran taranmış saç kütlesi
   const hair=Math.max(0,y+.35)*Math.max(0,-z)
   px*=1+.08*hair;py+=.006*hair;pz-=.010*hair
  }
  sp.setXYZ(i,px,py,pz)
 }
 skull.computeVertexNormals()
 addMesh(g,skull,plaster,0,headY,0)
 // Göz çukuru dibindeki derin gölge ve kulaklar
 for(const sx of [-1,1]){
  addMesh(g,new T.SphereGeometry(1,12,10).scale(.013,.009,.005),plasterDark,sx*.027,headY+.008,.071)
  addMesh(g,new T.SphereGeometry(1,12,10).scale(.010,.022,.014),plaster,sx*.073,headY-.004,-.002)
 }
 // Ense topuzu (-Z)
 addMesh(g,new T.SphereGeometry(1,18,14).scale(.042,.038,.036),plaster,0,headY-.016,-.096)
 return g
}

// D · Revir: krom ayaklı, kavisli sırt destekli muayene taburesi. Ön yüz +Z.
function buildMedicalStool(mats,shade){
 const g=new T.Group(),{chrome,rubber,vinyl}=mats
 g.name='Dönen tabure (D)'
 shadowDisc(g,.66,shade)
 // Dört kıvrık krom ayak ve kauçuk pabuç
 for(let i=0;i<4;i++){
  const a=i*PI/2+PI/4,c=Math.cos(a),s=Math.sin(a)
  tube(g,[[c*.03,.24,s*.03],[c*.14,.20,s*.14],[c*.20,.10,s*.20],[c*.215,.018,s*.215]],.011,chrome,16,8)
  lathe(g,[[0,0],[.017,0],[.018,.014],[.012,.024],[0,.024]],rubber,c*.215,0,s*.215,14)
 }
 addMesh(g,new T.TorusGeometry(.165,.0085,10,36),chrome,0,.135,0,PI/2)
 // Merkez vida mili ve göbek
 lathe(g,[[.032,.20],[.032,.29],[.020,.30],[.020,.46],[.065,.47],[.065,.485]],chrome,0,0,0,22)
 // Oturma minderi ve kenar biyesi
 lathe(g,[[0,.48],[.175,.48],[.188,.495],[.188,.545],[.172,.562],[0,.568]],vinyl,0,0,0,36)
 addMesh(g,new T.TorusGeometry(.184,.007,8,36),rubber,0,.552,0,PI/2)
 // Arkadan (-Z) çıkan krom sırt demiri ve kavisli bel desteği
 for(const sx of [-.036,.036])tube(g,[[sx,.485,-.04],[sx,.485,-.215],[sx,.56,-.238],[sx,.77,-.225]],.0085,chrome,18,8)
 // Kavisli sırt yastığı (-Z tarafında, uçları +Z'ye doğru kıvrılan tek parça kalın destek)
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
 // H-kayıt çıtaları
 for(const sx of [-1,1])addMesh(g,new RoundedBoxGeometry(.026,.028,.35,2,.004),darkWood,sx*.175,.14,0)
 addMesh(g,new RoundedBoxGeometry(.34,.028,.026,2,.004),darkWood,0,.14,0)
 // Kalın iki parçalı tahta oturak
 addMesh(g,new RoundedBoxGeometry(.43,.036,.42,3,.009),pine,0,.458,0)
 // Sırt dikmeleri ve iki geniş yatay sırt tahtası (-Z)
 const back=new T.Group();back.position.set(0,.46,-.185);back.rotation.x=-.09;g.add(back)
 for(const sx of [-1,1])addMesh(back,new RoundedBoxGeometry(.036,.41,.032,2,.005),darkWood,sx*.175,.205,0)
 addMesh(back,new RoundedBoxGeometry(.41,.095,.022,3,.006),pine,0,.35,.012)
 addMesh(back,new RoundedBoxGeometry(.39,.072,.020,3,.005),pine,0,.205,.012)
 for(const sx of [-.175,.175])for(const y of [.205,.35])addMesh(back,new T.CylinderGeometry(.0055,.0055,.008,8),iron,sx,y,.024,PI/2)
 return g
}

export function donenler({scene,P,cam,power,layout,blockers,dirty,gorus}){
 const srv=layout.service,kit=layout.salon.kit,shade=contactTex()
 // Malzemeler servis/salonun elektriğe bağlanmış malzemelerinden türetilir.
 const mats={
  walnut:wired(srv.trim,{color:new T.Color(0x6c4830),roughness:.62}),
  darkWood:wired(srv.trim,{color:new T.Color(0x523824),roughness:.74}),
  pine:wired(srv.wood,{color:new T.Color(0xa67a52),roughness:.80}),
  brass:wired(kit.brass,{color:new T.Color(0xb88b48),roughness:.38,metalness:.55}),
  fabric:wired(kit.velvet,{color:new T.Color(0x7e4c3c),roughness:.94}),
  plaster:wired(srv.ivory,{color:new T.Color(0xd2cab4),roughness:.88,metalness:0}),
  plasterDark:wired(srv.ivory,{color:new T.Color(0x8e8674),roughness:.95,metalness:0}),
  chrome:wired(srv.nickel,{color:new T.Color(0xc8cec8),roughness:.24,metalness:.82}),
  rubber:wired(srv.dark,{color:new T.Color(0x1b1d1c),roughness:.92,metalness:0}),
  vinyl:wired(srv.enamel,{color:new T.Color(0x3a4f46),roughness:.52,metalness:.06}),
  iron:wired(srv.iron,{color:new T.Color(0x33302c),roughness:.58,metalness:.55})
 }
 const builders={salon:buildSalonChair,bust:buildBust,revir:buildMedicalStool,atolye:buildWorkshopChair}

 const items=SPECS.map(spec=>{
  const group=builders[spec.kind](mats,shade)
  group.position.set(spec.pos[0],0,spec.pos[1])
  group.rotation.y=spec.yaw
  scene.add(group)
  group.updateMatrixWorld(true)
  const key='donen-'+spec.id
  const it={
   ...spec,key,group,
   count:0,door:null,visited:false,armed:false,leftAt:-1e9,
   x:spec.pos[0],z:spec.pos[1],angle:spec.yaw
  }
  blockers.set(key,[it.x-it.r,it.x+it.r,it.z-it.r,it.z+it.r])
  return it
 })

 let clock=0,total=0,lastRoom=P.room,lastMoved=null,scanWait=0
 const frustum=new T.Frustum(),vp=new T.Matrix4(),fwd=new T.Vector3(),pt=new T.Vector3(),eye=new T.Vector3(),dir=new T.Vector3()
 const staticSpots=[]
 scene.traverse(o=>{if(o.isSpotLight&&o.castShadow&&o.shadow.autoUpdate===false)staticSpots.push(o)})

 function nearRoom(id,x,z,pad=.45){
  const r=ROOMS[id]
  return x>r.x[0]-pad&&x<r.x[1]+pad&&z>r.z[0]-pad&&z<r.z[1]+pad
 }

 // Eşya mevcut ya da yeni konumunda oyuncunun görüş hattındaysa (cam kapı/pencere dahil)
 // kıpırdamasına izin verilmez.
 function seen(it,nx,nz){
  if(P.room===it.room||P.up||nearRoom(it.room,P.x,P.z,.45))return true
  cam.updateMatrixWorld()
  vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  frustum.setFromProjectionMatrix(vp)
  cam.getWorldPosition(eye)
  cam.getWorldDirection(fwd)
  const spots=[[it.x,it.z]]
  if(nx!==it.x||nz!==it.z)spots.push([nx,nz])
  const ys=[.22,it.h*.52,it.h*.92]
  for(const [sx,sz] of spots){
   for(const [dx,dz] of [[0,0],[it.r,0],[-it.r,0],[0,it.r],[0,-it.r]]){
    for(const y of ys){
     pt.set(sx+dx,y,sz+dz)
     const inCone=dir.copy(pt).sub(eye).normalize().dot(fwd)>-.42
     if(!inCone&&!frustum.containsPoint(pt))continue
     if(!gorus||gorus.open(pt.x,pt.y,pt.z))return true
    }
   }
  }
  return false
 }

 function refreshShadows(){
  dirty()
  for(const o of staticSpots)o.shadow.needsUpdate=true
 }

 function apply(it,doorId,stage){
  const target=it.doors[doorId]??it.doors[it.defaultDoor]
  const [nx,nz]=stage>=2?target.pos2:it.pos
  it.x=nx;it.z=nz;it.angle=target.yaw;it.door=doorId;it.count=stage
  it.group.position.set(nx,0,nz)
  it.group.rotation.y=target.yaw
  it.group.updateMatrixWorld(true)
  blockers.set(it.key,[nx-it.r,nx+it.r,nz-it.r,nz+it.r])
  refreshShadows()
 }

 function resetItem(it){
  it.x=it.pos[0];it.z=it.pos[1];it.angle=it.yaw;it.door=null;it.count=0;it.armed=false
  it.group.position.set(it.x,0,it.z)
  it.group.rotation.y=it.angle
  it.group.updateMatrixWorld(true)
  blockers.set(it.key,[it.x-it.r,it.x+it.r,it.z-it.r,it.z+it.r])
  refreshShadows()
 }

 function update(dt){
  if(!dt)return
  clock+=dt
  if(P.room!==lastRoom){
   for(const it of items){
    if(it.room===lastRoom&&it.visited){it.leftAt=clock;it.armed=true}
    if(it.room===P.room)it.visited=true
   }
   lastRoom=P.room
  }else{
   for(const it of items)if(it.room===P.room)it.visited=true
  }
  if(!power.on||total>=MAX_TOTAL)return
  if((scanWait-=dt)>0)return
  scanWait=.22
  for(const it of items){
   if(!it.armed||it.count>=MAX_ITEM||it.id===lastMoved)continue
   if(clock-it.leftAt<MIN_AWAY||power.at(it.room)<.4)continue
   const hit=Object.entries(it.doors).find(([,d])=>d.komsu===P.room)
   if(!hit)continue
   const [doorId,info]=hit,next=it.count+1
   const [nx,nz]=next>=2?info.pos2:it.pos
   if(seen(it,nx,nz))continue
   apply(it,doorId,next)
   it.armed=false;total++;lastMoved=it.id
   break
  }
 }

 // Geliştirme ve sınama için: eşyayı adı ya da odasıyla doğrudan döndür (0→1→2→0).
 function zorla(id,doorId,stage){
  const it=items.find(o=>o.id===id||o.room===id)
  if(!it)return null
  const next=stage??(it.count>=MAX_ITEM?0:it.count+1)
  if(next===0){resetItem(it);return {id:it.id,room:it.room,count:0,door:null,pos:[it.x,it.z],yaw:it.angle}}
  const d=doorId&&it.doors[doorId]?doorId:it.defaultDoor
  apply(it,d,next)
  return {id:it.id,room:it.room,count:it.count,door:it.door,pos:[it.x,it.z],yaw:it.angle}
 }

 return {
  update,zorla,
  get durum(){
   return {
    toplam:total,son:lastMoved,saat:+clock.toFixed(1),
    esyalar:items.map(it=>({
     id:it.id,oda:it.room,sayi:it.count,kapi:it.door,
     konum:[+it.x.toFixed(2),+it.z.toFixed(2)],aci:+it.angle.toFixed(2),
     hazir:it.armed,cikis:it.leftAt>-1e8?+(clock-it.leftAt).toFixed(1):null
    }))
   }
  }
 }
}
