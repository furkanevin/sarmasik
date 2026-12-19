import * as T from 'three'
import {card,describe,samples} from './graft.js'

// Her karttaki pirinç pim, kutunun dört köşe yuvasından birini kapatır.
// Kartlar çekmece ve dolabın kendi ışın hedefinden ayrı tutulur.
export function placeCards(g,lock,{mesh,mat,tube,canvas,progress,onChange}){
 const {scene,act,parts,cabinet,note,say,sfx,dirty}=g
 const drawer=parts.drawer[0]
 const pin=mat(0xd2a25d,.44,{metalness:.32,emissive:0x593719})
 const paper=mat(0xc5ac76)
 function place(sample,pos,rotation,size,accessible=()=>true){
  const item=new T.Group()
  item.position.set(...pos);item.rotation.set(...rotation,'YXZ')
  item.scale.setScalar(size);scene.add(item)
  const map=canvas(640,400,c=>card(c,sample))
  const face=mat(0xffffff,.9,{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.48})
  mesh(new T.BoxGeometry(1,.625,.014),[paper,paper,paper,paper,face,paper],0,0,-.007,item)
  mesh(new T.CylinderGeometry(.041,.041,.032,16).rotateX(Math.PI/2),pin,0,.213,.015,item)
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
 const branch=mat(0x634127,.9),cord=mat(0xa68552,.92)
 const limb=(points,r,m=branch)=>scene.add(tube(points,r,m))
 limb([[-7.8,2.65,-27.1],[-8,2.35,-26.94],[-8.35,2.18,-26.76],[-8.71,2.22,-26.75],[-9,2.12,-26.81]],.038)
 limb([[-8,2.35,-26.94],[-7.86,2.06,-26.73],[-7.96,1.85,-26.68]],.022)
 limb([[-8.35,2.18,-26.76],[-8.42,2.36,-26.69],[-8.67,2.52,-26.74]],.019)
 limb([[-8.26,2.2,-26.77],[-8.28,1.99,-26.76],[-8.28,1.75,-26.75]],.007,cord)
 place(samples[2],[-8.28,1.67,-26.75],[0,.07,-.08],.43)
 return ()=>{
  inside.position.x=3.232+drawer.position.x
  inside.updateMatrixWorld()
 }
}
