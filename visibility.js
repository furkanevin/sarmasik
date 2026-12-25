import * as T from 'three'
import {ROOMS,DOORS,GLASS} from './layout.js'

// Gölge kameraları iki katmanı da görür. Oyun kamerası yalnızca katman
// 0'ı çizer. Duvar arkasında kalan cisimler gölge vermeye devam eder.
// altta: göz, üst kat odasıyla B1 arasındaki boşluktadır (baca.js). Yüksekliği odanınkidir, gördüğü yer B1.
export const goz={altta:false}
export function prepareView(scene){
 const cells=Object.entries(ROOMS).map(([id,{x,z}])=>({
  id,edges:[],frustum:new T.Frustum(),area:new T.Box3(
   new T.Vector3(x[0]-.32,-Infinity,z[0]-.32),
   new T.Vector3(x[1]+.32,Infinity,z[1]+.32))
 }))
 // Çatı odası (loft.js) B1'in tam üstündedir: aynı x,z, başka kat. Kendi malzemeleri oraya aittir,
 // evin geri kalanı oradan yalnız açık üst kapıdan görünür.
 const upper={id:'U',edges:[],frustum:new T.Frustum(),area:new T.Box3(new T.Vector3(-4.1,2.78,-9.6),new T.Vector3(.6,9,-5.02))}
 cells.push(upper)
 const openings=DOORS.concat(GLASS.filter(g=>!g.beyond).map(g=>({
  ...g,id:g.axis==='x'?'B3-E':'B5-E',c:(g.from+g.to)/2,w:g.to-g.from,top:g.upper
 })),{id:'A-U',axis:'z',at:-5,c:-2.84,w:.88,top:4.9,low:2.8})
 // Kapalı ve opak kanat görüşü de keser. hole: kanatta yalnız bir göz açıksa [y0,y1,u0,u1].
 const doors=new Map()
 scene.traverse(o=>{if(o.userData.portal)doors.set(o.userData.portal.id,o.userData.portal)})
 for(const {id,axis,at,c,w,top,gate,low=-.15} of openings){
  const [a,b]=id.split('-').map(name=>cells.find(cell=>cell.id===name))
  const corners=[]
  for(const y of [low,gate?4.6:top+.15]){
   for(const u of [c-w/2-.14,c+w/2+.14]){
    corners.push(axis==='x'?new T.Vector4(at,y,u,1):new T.Vector4(u,y,at,1))
   }
  }
  const door=doors.get(id),hole=door?.hole&&[]
  if(hole)for(const y of door.hole.slice(0,2))for(const u of door.hole.slice(2))hole.push(axis==='x'?new T.Vector4(at,y,u,1):new T.Vector4(u,y,at,1))
  for(const [from,to] of [[a,b],[b,a]]){
   from.edges.push({axis,at,corners,door,hole,to,sign:Math.sign(to.area.min[axis]-from.area.min[axis])})
  }
 }
 const meshes=[],points=[]
 scene.updateMatrixWorld()
 skipDarkLights()
 scene.traverse(o=>{
  if(o.castShadow&&o.shadow){
   if(o.isPointLight&&o.distance&&points.length<30){
    const layer=points.length+2
    o.shadow.camera.layers.set(layer)
    points.push({light:o,layer,pos:new T.Vector3()})
   }else o.shadow.camera.layers.enable(1)
  }
  // Sınırı elle verilen yapraklar (vines.js) da odalarıyla birlikte elenir.
  if(!o.isMesh||o.isInstancedMesh&&!o.userData.bounds||o.isSkinnedMesh||!o.frustumCulled)return
  const g=o.geometry,own=o.userData.bounds
  if(!own&&!g.boundingBox)g.computeBoundingBox()
  const box=new T.Box3()
  // Küp gölgelerde de uzun ince grupların küresi çok fazla yüzle kesişiyor.
  o.intersectsFrustum=f=>f.intersectsBox(box)
  // Kapı kanadı eşiğin iki yanındaki odaya da aittir; kutusu yalnız birine değse bile çizilir.
  let up=o;while(up&&!up.userData.portal)up=up.parent
  const m=o.material,sorted=!o.renderOrder&&!Array.isArray(m)&&!m.transparent
  meshes.push({o,box,own,sorted,sides:up?.userData.portal.id.split('-'),last:new T.Matrix4(),rooms:[]})
 })
 const vp=new T.Matrix4(),crop=new T.Matrix4(),p=new T.Vector4(),eye=new T.Vector3()
 const queue=[]
 let ranks=0
 function extend(cell,l,r,b,t){
  if(l>=r||b>=t)return
  if(cell.seen){
   if(l>=cell.l&&r<=cell.r&&b>=cell.b&&t<=cell.t)return
   l=Math.min(cell.l,l);r=Math.max(cell.r,r)
   b=Math.min(cell.b,b);t=Math.max(cell.t,t)
  }
  if(!cell.seen)cell.rank=ranks++
  cell.seen=true;cell.l=l;cell.r=r;cell.b=b;cell.t=t
  queue.push(cell)
 }
 function project(cell,{axis,at,sign,corners,door,hole,to}){
  if((eye[axis]-at)*sign>.32)return
  if(door?.closed()){if(!hole)return;corners=hole}
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity,behind=0
  for(const v of corners){
   p.copy(v).applyMatrix4(vp)
   if(p.w<=.001){behind++;continue}
   const x=p.x/p.w,y=p.y/p.w
   l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y)
  }
  // Eşikten geçerken açıklık kamerayı kesiyorsa daraltma.
  if(behind===4)return
  if(behind)return extend(to,cell.l,cell.r,cell.b,cell.t)
  extend(to,Math.max(l,cell.l),Math.min(r,cell.r),Math.max(b,cell.b),Math.min(t,cell.t))
 }
 function visible(box,rooms){
  // Pencere dışındaki dekor hiçbir hücreye ait olmayabilir.
  if(!rooms.length||!queue.length)return true
  for(const cell of rooms)if(cell.seen&&cell.frustum.intersectsBox(box))return true
  return false
 }
 scene.onBeforeRender=(renderer,world,camera)=>{
  eye.setFromMatrixPosition(camera.matrixWorld)
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  queue.length=0;ranks=0
  const loft=!goz.altta&&upper.area.containsPoint(eye)
  for(const cell of cells){
   cell.seen=false
   if(cell===upper?loft:!loft&&cell.area.containsPoint(eye))extend(cell,-1,1,-1,1)
  }
  for(let j=0;j<queue.length;j++){
   const cell=queue[j]
   for(const edge of cell.edges)project(cell,edge)
  }
  for(const cell of cells){
   if(!cell.seen)continue
   const {l,r,b,t}=cell,w=r-l+.004,h=t-b+.004
   crop.set(2/w,0,0,-(l+r)/w, 0,2/h,0,-(b+t)/h, 0,0,1,0, 0,0,0,1)
   cell.frustum.setFromProjectionMatrix(crop.multiply(vp))
  }
  for(const {light,pos} of points)pos.setFromMatrixPosition(light.matrixWorld)
  const shadows=renderer.shadowMap.needsUpdate||renderer.shadowMap.autoUpdate
  for(const {o,box,own,sorted,sides,last,rooms} of meshes){
   if(box.isEmpty()||!last.equals(o.matrixWorld)){
    last.copy(o.matrixWorld)
    box.copy(own??o.geometry.boundingBox).applyMatrix4(last)
    rooms.length=0
    // Camın ardındaki salon ve pencerelerin dışındaki gece yalnız kendi odasından görünür.
    const home=o.userData.cell??o.material.userData?.cell
    for(const cell of cells)if(sides?.includes(cell.id)||(home?cell.id===home:cell!==upper&&box.intersectsBox(cell.area)))rooms.push(cell)
   }
   const seen=visible(box,rooms)
   o.layers.set(seen?0:1)
   // Three saydam olmayanları malzemeye göre sıralıyor: arka odalar önce boyanıp üstü
   // yeniden örtülüyordu. Bulunulan odadan dışa doğru çizince gizli yüzey hesaplanmaz.
   if(sorted&&seen){
    let rank=queue.length
    for(const cell of rooms)if(cell.seen)rank=Math.min(rank,cell.rank)
    o.renderOrder=-900+rank*30+Math.min(29,box.distanceToPoint(eye))
   }
   // Küp kameranın köşeleri menzilin ötesine taşıyor.
   if(shadows&&o.castShadow)for(const {light,layer,pos} of points){
    if(box.distanceToPoint(pos)<=light.distance+.05)o.layers.enable(layer)
   }
  }
 }
}

// r187 sıfır katkılı ışıklar için de PBR hesaplıyor. Işığın menzilini
// Three belirlemeye devam etsin. Dönem odaları da bu parçayı kullanıyor.
function skipDarkLights(){
 const key='lights_fragment_begin',source=T.ShaderChunk[key]
 if(!source.includes('if (directLight.visible) RE_Direct(')){
  T.ShaderChunk[key]=source.replaceAll('RE_Direct( directLight,','if (directLight.visible) RE_Direct( directLight,')
 }
}
