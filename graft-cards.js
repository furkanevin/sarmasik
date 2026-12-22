import * as T from 'three'
import {card,describe,samples} from './graft.js'

// Her karttaki pirinç pim, kutunun dört köşe yuvasından birini kapatır.
// Kartlar çekmece ve dolabın kendi ışın hedefinden ayrı tutulur.
export function placeCards(g,lock,{mesh,mat,canvas,progress,onChange}){
 const {scene,act,parts,cabinet,note,say,sfx,dirty}=g
 const drawer=parts.drawer[0]
 const pin=mat(0xce944e,.46,{metalness:.54,roughnessMap:parts.surfaces.wall.roughnessMap})
 const paper=mat(0xc5ac76)
 function place(sample,pos,rotation,size,accessible=()=>true){
  const item=new T.Group()
  item.position.set(...pos);item.rotation.set(...rotation,'YXZ')
  item.scale.setScalar(size);scene.add(item)
  const map=canvas(768,480,()=>{})
  g.layout.salon.stationery.then(stock=>{
   card(map.image.getContext('2d'),sample,stock);map.needsUpdate=true
  })
  const face=mat(0xeee9dd,.94,{map,alphaTest:.48,side:T.DoubleSide,bumpMap:map,bumpScale:.0018})
  const sheet=new T.PlaneGeometry(1,.625,40,28),a=sheet.attributes.position
  const hanging=sample.year===1992
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i)
   const crease=.008*Math.exp(-Math.abs(x)*60)-.006*Math.exp(-Math.abs(y)*80)
   const curl=Math.pow(x*2,6)*(.044+.02*Math.sin(8*y))+.075*Math.max(0,4*(x-y-.56))**2
   const bend=hanging?.028*Math.sin(8*x+3*y)-.085*y+.025*x:.007
   a.setZ(i,crease+curl+bend+.002*Math.cos(51*x+11*y))
  }
  sheet.computeVertexNormals()
  mesh(sheet,face,0,0,0,item)
  mesh(new T.TorusGeometry(.036,.007,8,32),mat(0x67401e),0,.213,.017,item)
  mesh(new T.SphereGeometry(.031,24,12).scale(1,1,.57),pin,0,.213,.024,item)
  const hit=new T.Mesh(new T.BoxGeometry(1.35,1,.16),paper)
  hit.visible=false;item.add(hit)
  act.add({targets:[hit],enabled:()=>item.visible&&accessible(),label:()=>'Aşı kartını al',use(){
   if(!item.visible||!accessible())return
   item.visible=false;lock.collect(sample);onChange();dirty();progress()
   sfx('pick');sfx('pin')
   const log=sample.place+' · '+sample.year+' — '+describe(sample.marks)
   note(log);say(log+'. Pirinç pim alındı ('+lock.count+'/'+samples.length+').',4200)
  }})
  return item
 }
 const flat=-Math.PI/2
 // Kart, çekmecenin tabanındaki eski zarf destesinin üzerinde durur.
 mesh(new T.BoxGeometry(.175,.061,.31),mat(0x886947),3.232,.667,-1.49,drawer)
 const inside=place(samples[0],[3.232,.702,-1.49],[flat,flat+.05,0],.25,()=>drawer.userData.motion.t>.94)
 // Dolabın arka tahtası, tezgâhtaki kutunun yanı.
 place(samples[1],[9.93,1.32,-.46],[0,flat,.09],.41,()=>cabinet.t>.94)
 place(samples[3],[10.32,.908,-9.67],[flat,flat-.12,0],.38)

 // B4'ün kuzey duvarındaki kuru dal. Kart düştükten sonra ip orada kalır.
 const bark=parts.surfaces.bark.clone()
 bark.color.setHex(0xb59a74)
 function twig(points,r){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const geo=new T.TubeGeometry(curve,40,r,12),{position:a,uv}=geo.attributes
  const v=new T.Vector3(),len=curve.getLength()
  for(let i=0;i<=40;i++){
   const t=i/40,center=curve.getPointAt(t)
   for(let j=0;j<=12;j++){
    const n=i*13+j,theta=j*Math.PI/6
    const girth=(1-.91*t)*(1+.09*Math.cos(5*theta+i*.16)+.085*Math.sin(i*1.7+theta))
    v.fromBufferAttribute(a,n).sub(center).multiplyScalar(girth).add(center)
    a.setXYZ(n,v.x,v.y,v.z);uv.setXY(n,j/12*.62,t*len/.38)
   }
  }
  geo.computeVertexNormals()
  mesh(geo,bark,0,0,0)
 }
 twig([[-7.8,2.69,-27.1],[-8,2.35,-26.94],[-8.27,2.2,-26.77],[-8.55,2.19,-26.755],[-8.8,2.24,-26.77],[-9.08,2.14,-26.81],[-9.27,2.19,-26.82]],.065)
 twig([[-8,2.35,-26.94],[-7.86,2.06,-26.73],[-7.96,1.85,-26.68],[-7.93,1.78,-26.72]],.032)
 twig([[-8.51,2.19,-26.75],[-8.54,2.36,-26.69],[-8.67,2.49,-26.74],[-8.88,2.53,-26.74]],.025)
 twig([[-8.79,2.24,-26.77],[-8.95,2.35,-26.7],[-8.97,2.45,-26.78]],.014)
 twig([[-8.58,2.425,-26.71],[-8.52,2.46,-26.72],[-8.47,2.54,-26.73]],.009)
 const cord=mat(0x977349,.95,{map:parts.surfaces.ceil.map})
 for(let j=0;j<4;j++)mesh(new T.TorusGeometry(.044-j*.001,.003,8,32).rotateY(1.21).rotateZ(-.25),cord,-8.286+j*.006,2.203,-26.77)
 for(const sign of [-1,1]){
  const points=Array.from({length:121},(_,i)=>new T.Vector3(-8.276+.003*sign*Math.cos(i*1.2),2.17-i*.00341,-26.746+.003*sign*Math.sin(i*1.2)))
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),120,.0029,6),cord,0,0,0)
 }
 place(samples[2],[-8.28,1.70,-26.75],[.05,.11,-.12],.305)
 return ()=>{
  inside.position.x=3.232+drawer.position.x
  inside.updateMatrixWorld()
 }
}
