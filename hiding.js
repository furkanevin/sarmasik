import * as T from 'three'
import {proxy} from './interact.js'
import * as sound from './sound.js'

// Saklanma yerleri. Her biri evde zaten duran bir eşya; ölçüleri modelden alındı.
// box: E'nin hedefi. at: kameranın yeri ve yüksekliği. yaw: baktığı yön, wide: iki yana ne
// kadar dönebilir. out: çıkınca durulan yer. stand: Bahçıvan'ın eğilip baktığı yer.
export const HIDES=[
 {id:'D',room:'D',label:'Altına saklan',box:[5.8,7.8,.02,.42,1.7,2.2],at:[6.42,.14,2.28],yaw:0,wide:.62,out:[6.5,1.2],stand:[6.5,1.02]},
 {id:'B1',room:'B1',label:'Masanın altına saklan',box:[2.72,3.4,.02,.66,-11.7,-10.55],at:[3.12,.36,-10.9],yaw:Math.PI/2,wide:.7,out:[2.05,-11.1],stand:[1.85,-11.05]},
 {id:'F',room:'F',label:'Deponun arkasına saklan',box:[10.35,10.95,.02,1.3,-15.2,-14.2],at:[10.66,.36,-13.05],yaw:.22,wide:.55,out:[10.55,-15.75],stand:[10.45,-16]},
 {id:'E',room:'E',label:'Kökün arkasına saklan',box:[-3.6,-3.0,.02,1.2,-14.5,-13.7],at:[-3.38,.4,-13.3],yaw:-.08,wide:.55,out:[-3.2,-15.25],stand:[-3.05,-15.35]}
]
export function hiding({scene,act,torch}){
 const prompt=document.querySelector('#act')
 let spot=null,back=null,t=0,lit=false,dir=0,sway=0
 const from={x:0,z:0,yaw:0,pitch:0}
 for(const s of HIDES)act.add({targets:[proxy(scene,s.box)],range:2.3,label:()=>s.label,enabled:()=>!spot,use:()=>enter(s)})
 function enter(s){
  if(spot)return
  spot=s;dir=1;t=0;lit=torch.on;torch.toggle(false);back=null
  sound.at('sakla-gir',[s.at[0],.4,s.at[2]],{volume:.7})
 }
 // to: çekilip çıkarılırsa düştüğü yer. sessiz: kayıt başa sarınca.
 function leave({to=null,silent=false}={}){
  if(!spot||dir<0&&!to&&!silent)return
  if(silent){spot=null;dir=0;clear();return}
  back=to??spot.out;dir=-1;t=Math.min(t,1)
  sound.at('sakla-cik',[spot.at[0],.4,spot.at[2]],{volume:.7})
 }
 function clear(){prompt.style.top='';delete prompt.dataset.text;prompt.innerHTML='';if(lit)torch.toggle(true)}
 return {spots:HIDES,enter,leave,
  get active(){return !!spot},get spot(){return spot},get settled(){return !!spot&&dir>0&&t>=1},
  // p: {x,z,yaw,pitch}. Oyuncuyu yere indirir, bakışı eşyanın ağzıyla sınırlar.
  update(dt,p){
   if(!spot)return 0
   if(t===0&&dir>0)Object.assign(from,p)
   torch.toggle(false);sway+=dt
   t=T.MathUtils.clamp(t+dir*dt*(dir>0?1.9:2.6),0,1)
   const k=t*t*(3-2*t),s=spot,[ax,ay,az]=s.at,start=dir>0?[from.x,from.z]:back
   p.x=T.MathUtils.lerp(start[0],ax,k);p.z=T.MathUtils.lerp(start[1],az,k)
   const turn=Math.atan2(Math.sin(p.yaw-s.yaw),Math.cos(p.yaw-s.yaw)),hold=dir>0?1-Math.exp(-dt*7):0
   // Girerken yüzünü odaya döner, sonra bakış eşyanın ağzı kadar serbesttir.
   if(t<1)p.yaw-=turn*hold;else if(Math.abs(turn)>s.wide)p.yaw-=turn-Math.sign(turn)*s.wide
   const pitch=T.MathUtils.clamp(p.pitch,-.16,.42);p.pitch+=t<1?(.04-p.pitch)*hold:pitch-p.pitch
   if(t===0&&dir<0){spot=null;dir=0;clear();return 0}
   const text=dir>0&&t>=1?'<b>E</b>Çık':'';if(prompt.innerHTML!==text){prompt.style.top='91%';prompt.dataset.text='sakli';prompt.innerHTML=text}
   // Kamera payı: ayakta 1,46 m. Yerde soluk alıp verir.
   return (ay-1.46+.004*Math.sin(sway*1.5))*k
  }}
}
