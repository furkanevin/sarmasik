import * as T from 'three'
import * as sound from './sound.js'
import {consciousness,AT} from './uyanis.js'
import {FLOOR,LAMP} from './loft.js'

// Oyuncunun sağlığı: sağlam → yaralı → son. İlk yakalanışta kolu sarılı uyanır ve sağlam sayılır;
// sonrakinde yaralı uyanır, yaralıyken yakalanmak oyunu bitirir. Yara hareketi yavaşlatmaz; kırık bir halkadan okunur, ilk
// yarım dakikada ağır nefes de duyulur. Revirdeki iğne bir kez iyileştirir.
const BREATH=30
export function wounds({torch,fx,say=()=>{}}){
 const root=document.createElement('div');root.id='yara'
 root.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:1'
 root.innerHTML=`<i style="position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 38% 46%,#0000 34%,#3a0503b8 78%,#1c0201e6)"></i>
  <svg viewBox="0 0 48 48" style="position:absolute;left:3.4%;bottom:8.5%;width:44px;opacity:0;transition:opacity 1.1s;filter:drop-shadow(0 1px 3px #000)">
   <path d="M23 5a19 19 0 0 0-14 7.5M6 17a19 19 0 0 0 3 19l6-5 3 7M23 43a19 19 0 0 0 19-15l-7-2 5-7M40 14A19 19 0 0 0 28 5.4" fill="none" stroke="#d8c9b4" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
   <path d="M17 30l6-9 3 5 6-10" fill="none" stroke="#a8261b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
  <b style="position:absolute;inset:0;background:#020302;opacity:0;display:flex;align-items:center;justify-content:center;font:400 19px Georgia;letter-spacing:.02em;color:#d8d4c6"></b>`
 document.body.append(root)
 const [red,ring,dark]=root.children,mind=consciousness({fx,lamp:[LAMP[0],FLOOR+LAMP[1],LAMP[2]]});dark.before(mind.el)
 const kick=new T.Vector3(),speed=new T.Vector3()
 let hurt=0,healed=false,shown=0,breath=0,ache=0,flash=0,shade=0,down=0,moved=false,pulls=0,puffs=0,after=null,last=false
 const put=new Map(),set=(el,v)=>{v=+v.toFixed(3);if(put.get(el)!==v){put.set(el,v);el.style.opacity=v}}
 return {
  get hurt(){return hurt},get healed(){return healed},get down(){return down>0},
  get ready(){return hurt>0&&!healed},
  // Göz kapakları (uyanis.js). captive.js uyandırır; asleep: oyuncu odayı daha görmedi.
  wake:mind.wake,rise:mind.stop,get asleep(){return mind.asleep},get uyanis(){return mind},
  // yaw: darbenin geldiği yön, bakışa göre. ends: ekran kararınca çağrılır; taken ilk, dead son yakalanış.
  hit(yaw,ends={}){
   if(down)return
   speed.set(-1.9*Math.cos(yaw),2.6*Math.sin(yaw),3.4*(Math.sin(yaw)<0?-1:1));flash=1;pulls=.34;torch.sag(1)
   last=hurt>0;after=last?ends.dead:ends.taken;hurt=1;shown=6;breath=1.2;ache=0;if(after){down=1e-6;moved=false;mind.faint(last)}
  },
  heal(){if(!hurt||healed)return;hurt=0;healed=true;shown=0;sound.at('igne-vur',null,{volume:.7});say('İğne işini gördü. Elim titremiyor artık.',3000)},
  // İlk yakalanışta yarası sarılmış uyanır (captive.js): yaralı sayılmaz, iğne de harcanmaz.
  bind(){hurt=0;shown=0;breath=9},
  // Şırınga görülünce halka yeniden belirir.
  remind(){if(hurt)shown=Math.max(shown,2.5)},
  reset(){mind.stop();hurt=0;shown=0;down=0;last=false;shade=0;flash=0;torch.sag(0);dark.textContent='';set(dark,0)},
  update(dt,cam,comfort){
   if(!dt)return
   mind.update(dt,cam,comfort)
   if(flash>0)flash=Math.max(0,flash-dt*1.1)
   if(pulls>0&&(pulls-=dt)<=0&&!down)torch.sag(0)
   if(shown>0)shown-=dt
   set(red,comfort?flash*.45:flash*.85);const r=hurt?shown>0?'0.9':'0.38':'0';if(ring.style.opacity!==r)ring.style.opacity=r
   // Ağır nefes: önce sık, sonra seyrek; yarım dakika sonra susar, sönük halka kalır.
   if(hurt&&!down&&(ache+=dt)<BREATH&&(breath-=dt)<=0){sound.at('yara-nefes-'+(1+puffs++%3),null,{volume:.9*Math.max(.34,shown/6),rate:.97+.06*Math.random()});breath=shown>0?2.1:7.5}
   for(let i=0;i<4;i++){const h=dt/4;speed.addScaledVector(kick,-190*h).multiplyScalar(Math.exp(-13*h));kick.addScaledVector(speed,h)}
   const k=comfort?.35:1
   if(kick.lengthSq()>1e-7){cam.rotation.x+=kick.x*k;cam.rotation.y+=kick.y*k*.5;cam.rotation.z+=kick.z*k*.6;cam.updateMatrixWorld()}
   if(!down){if(shade>0){shade=Math.max(0,shade-dt*.75);set(dark,shade)}return}
   // Düşüş, karanlık, söz; karanlıkta kayıt başa sarar.
   down+=dt
   const fall=T.MathUtils.smoothstep(down,0,.8)
   if(!moved){cam.position.y-=.98*fall*(comfort?.5:1);cam.rotation.z+=.7*fall*k;cam.updateMatrixWorld()}
   // Sağlam oyuncunun gözünü kapaklar karartır. Ölümde söz bu karanlığın üstündedir.
   if(last){shade=Math.min(1,shade+dt*(down>.55?2.6:.2));set(dark,shade)}
   if(last&&down>.95&&!dark.textContent)dark.textContent='Yaralıyken tekrar yakalandın'
   if(down>AT&&!moved){moved=true;kick.set(0,0,0);speed.set(0,0,0);torch.sag(0);after()}
   // Son yakalanışta karanlık kalkmaz.
   if(down>3&&!last)down=0
  }}
}
