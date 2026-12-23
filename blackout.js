import {motion,proxy} from './interact.js'
import {zoneAt} from './power.js'
import * as sound from './sound.js'

// Kayıt elektriksiz başlar. Pano merdivenin altında; şalter kalkınca hatlar antreden
// içeri doğru sırayla yanar, cam kapının elektrikli otomatı bırakır.
const ORDER=[['A',.25],['B1',1.5],['D',2.6],['C',3.4],['B2',4.1],['E',4.8],['F',5.4],['B3',6],['B4',6.6],['B5',7.1],['B6',7.6]]
const MID={A:[0,2.6,0],B1:[0,2.5,-8.8],D:[7,2.6,-1],C:[7.4,2.6,-8.8],B2:[-7.4,2.5,-8.8],E:[0,3,-16.2],F:[7.4,2.6,-16.2],B3:[-7.4,2.5,-16.2],B4:[-7.4,2.5,-23.6],B5:[0,2.5,-23.6],B6:[7.4,2.5,-23.6]}
export function blackout({scene,layout,power,state,act,moving,notes,say,onRestore}){
 const box=layout.breaker,at=[(box.box[0]+box.box[1])/2,(box.box[2]+box.box[3])/2,(box.box[4]+box.box[5])/2]
 let up=0,held=0,groan=0
 const lid=motion({speed:1.5,move:e=>box.open(e)});moving.push(lid)
 box.open(0);box.lever(1);box.lamp(true)
 const target=act.add({targets:[proxy(scene,box.box)],range:2.1,label:()=>!lid.open?'Panoyu aç':'Ana şalteri kaldır',
  enabled:()=>!state.power,
  hold:()=>lid.t>.8?1.15:0,
  start(){sound.at('boru-inleme',at,{volume:.18,rate:1.7})},
  release(done){if(done>.15)say('Şalter ağır. Bırakınca geri düşüyor.',1800)},
  use(){
   if(!lid.open){lid.toggle();sound.at('pano-kapak',at,{volume:.5});notes.know('pano');return}
   if(lid.t<.8)return
   up=1;box.lever(1);sound.at('salter',at,{volume:.8});state.power=true;box.lamp(true);notes.refresh()
   power.restore(ORDER,zone=>{
    sound.at('role',MID[zone],{volume:zone==='A'?.5:.75,near:3,muffle:zone==='A'?0:zone==='B1'?1400:700})
    if(zone==='B1')sound.at('otomat',[0,1.3,-4.9],{volume:.75,delay:.9})
   })
   onRestore()
  }})
 return {box,lid,target,mid:MID,
  // Oyun böyle başlar.
  start(){state.power=false;power.cut();box.lever(0);box.lamp(false);up=0},
  // Dersler ve testler için: ev aydınlık.
  skip(){state.power=true;power.full();box.lever(1);box.lamp(true);up=1},
  update(dt){
   if(state.power)return
   const p=act.progress(target)
   held=p>0?p:Math.max(0,held-dt*3.2)
   box.lever(held*held*.86)
  }}
}
// Elektrik isteyen aletler karanlıkta bunu söyler. Telefon hattı kendi akımını taşır.
export const dead=(power,x,z)=>power.at(zoneAt(x,z))<.5
