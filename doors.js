import {DOORS} from './layout.js'
import {motion,proxy} from './interact.js'
import * as sound from './sound.js'

// Üç eşiğin kapısı: revir, pompa, sera. Kapalı kanat yolu, bakışı ve sesi keser.
// Oyuncunun üstüne kapanmaz, içinden geçirmez; hep yeniden açılabilir.
const KIND={'A-D':'ahsap','F-C':'metal','F-E':'metal'}
// shut(id): o an açılmayan kapının sözü; açılabiliyorsa boş.
export function houseDoors({scene,layout,act,moving,blockers,where,say,shut:held=()=>null}){
 const all={}
 for(const [id,model] of Object.entries(layout.doors)){
  const d=DOORS.find(o=>o.id===id),x=d.axis==='x'
  const mid=[x?d.at:d.c,1.1,x?d.c:d.at],half=d.w/2
  const shut=x?[d.at-.06,d.at+.06,d.c-half,d.c+half]:[d.c-half,d.c+half,d.at-.06,d.at+.06]
  const inside=(r,[x0,x1,z0,z1])=>{const [a,b]=where();return a>x0-r&&a<x1+r&&b>z0-r&&b<z1+r}
  let press=0,speed=1,quiet=false
  const m=motion({speed:1,move:e=>model.open(e),onChange(m,phase){
   if(phase==='start')blockers.set(id,m.open?shut:model.blocker)
   if(phase==='end'){
    if(m.open)blockers.set(id,model.blocker)
    else{blockers.set(id,shut);if(!quiet)sound.at('kapi-'+KIND[id]+'-kapan',mid,{volume:.55})}
    quiet=false;speed=1
   }
  }})
  const tick=m.tick
  // Kol önce basılır, kanat sonra yürür.
  m.tick=dt=>{
   if(press>0){press=Math.max(0,press-dt*2.6);model.press(Math.sin(Math.PI*press));if(press>.55)return true}
   // Eşikte duran oyuncuya çarpmadan bekler.
   if(!m.open&&m.t<.75&&m.t>0&&inside(.24,shut)){m.open=true;blockers.set(id,model.blocker)}
   const moved=tick(dt*speed)
   if(m.open&&m.t>.7&&blockers.get(id)===shut)blockers.set(id,model.blocker)
   return moved
  }
  moving.push(m);blockers.set(id,shut);model.open(0)
  const door=all[id]={id,mid,motion:m,get open(){return m.open},get t(){return m.t},
   toggle({rate=.82,sfx=true}={}){
    if(m.open&&inside(.3,shut))return false
    m.toggle();speed=rate;press=1;quiet=false
    if(sfx)sound.at('kapi-'+KIND[id],mid,{volume:.5});return true
   },
   // Kapalı kanadı zorlamak: v kanadın dayanması (-1..1), e kolun inişi (0-1).
   force(v,e){if(m.t===0){model.strain(v);model.press(e)}},
   // Olaylar için: kendi kendine çarpar ya da aralanır.
   slam(){if(!m.open||inside(.42,shut))return false;m.toggle();speed=3.4;quiet=true;sound.at('carpma',mid,{volume:.85,delay:.27});return true},
   set(open){if(m.open!==open){m.open=open}m.t=open?1:0;model.open(m.t);blockers.set(id,open?model.blocker:shut)}
  }
  const [cx,,cz]=mid,w=half-.05
  const hit=proxy(scene,x?[cx-.05,cx+.05,.05,2.1,cz-w,cz+w]:[cx-w,cx+w,.05,2.1,cz-.05,cz+.05])
  model.leaf.updateMatrixWorld(true);model.leaf.attach(hit)
  act.occlude(model.leaf)
  act.add({targets:[hit],label:()=>m.open?'Kapat':'Aç',use(){
   const why=!m.open&&held(id);if(why){press=1;sound.at('kol',mid,{volume:.8});say(why,3200);return}
   if(!door.toggle())say('Eşikteyken kapatamazsın.',1800)
  }})
 }
 return all
}
