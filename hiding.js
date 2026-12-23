import * as T from 'three'
import {ROOMS} from './layout.js'
import {proxy} from './interact.js'
import {LOCKERS} from './lockers.js'
import * as sound from './sound.js'

// Saklanma yerleri. Her biri evde zaten duran bir eşya; ölçüleri modelden alındı.
// box: E'nin hedefi. at: kameranın yeri ve yüksekliği. yaw: baktığı yön, wide: iki yana ne
// kadar dönebilir. out: çıkınca durulan yer. stand: Bahçıvan'ın eğilip baktığı yer.
// İkiz salonların yeri odanın kendi ekseninde yazılır, ikizinde eşyayla birlikte döner.
const twin=(room,{label,box:[a,b,y0,y1,c,d],at:[u,y,v],yaw,wide,out,stand,pitch})=>{
 const r=ROOMS[room],q=r.rot||0,cs=Math.round(Math.cos(q)),sn=Math.round(Math.sin(q)),cx=(r.x[0]+r.x[1])/2,cz=(r.z[0]+r.z[1])/2
 const to=(u,v)=>[cx+u*cs+v*sn,cz-u*sn+v*cs],[p,s]=[to(a,c),to(b,d)],e=to(u,v)
 return {id:room,room,label,box:[Math.min(p[0],s[0]),Math.max(p[0],s[0]),y0,y1,Math.min(p[1],s[1]),Math.max(p[1],s[1])],at:[e[0],y,e[1]],yaw:yaw+q,wide,pitch,out:to(...out),stand:to(...stand)}
}
const BITKI={label:'Büyük saksının arkasına saklan',box:[2.5,3.5,.02,1.5,2.5,3.5],at:[3.3,.7,3.28],yaw:.8,wide:.5,out:[2.2,2.95],stand:[2.08,2.9]}
const KANEPE={label:'Kanepenin arkasına saklan',box:[-1.6,-.5,.02,1.05,2.7,3.5],at:[-1.06,.36,3.465],yaw:1.12,wide:.5,out:[-1.78,2.95],stand:[-1.92,2.88]}
export const HIDES=[
 {id:'A',room:'A',label:'Konsolun altına saklan',box:[2.86,3.7,.02,.62,-1.95,-.05],at:[3.4,.42,-1.02],yaw:Math.PI/2,wide:.75,out:[2.45,-1.05],stand:[2.3,-1.05]},
 {id:'D',room:'D',label:'Yatağın altına saklan',box:[5.75,7.9,.02,.6,1.55,2.3],at:[6.42,.14,2.28],yaw:0,wide:.62,out:[6.5,1.2],stand:[6.5,1.02]},
 {id:'B1',room:'B1',label:'Masanın altına saklan',box:[2.5,3.45,.02,.68,-11.9,-10.3],at:[3.12,.36,-10.9],yaw:Math.PI/2,wide:.7,out:[2.05,-11.1],stand:[1.85,-11.05]},
 {id:'F',room:'F',label:'Deponun arkasına saklan',box:[10.2,10.97,.02,1.6,-15.35,-14.2],at:[10.66,.36,-13.05],yaw:.22,wide:.55,out:[10.55,-15.75],stand:[10.45,-16]},
 {id:'E',room:'E',label:'Kökün arkasına saklan',box:[-3.6,-2.9,.02,1.5,-14.8,-13.7],at:[-3.38,.4,-13.3],yaw:-.08,wide:.55,out:[-3.2,-15.25],stand:[-3.05,-15.35]},
 twin('B2',KANEPE),twin('B6',KANEPE),twin('B3',BITKI),twin('B5',BITKI),
 twin('B4',{label:'Perdenin arkasına saklan',box:[-3.55,-3.02,.05,2.1,-1.98,-1.2],at:[-3.31,1.3,-2.0],yaw:-1.02,wide:.5,out:[-2.9,-2.02],stand:[-2.75,-2.2]}),
 // Atölyedeki beş dolap. door: kapağın sırası.
 ...LOCKERS.map(({x,z},i)=>({id:'C'+(i+1),room:'C',door:i,label:'Dolaba saklan',box:[x-.02,x+.06,.3,1.86,z-.19,z+.19],at:[x-.225,1.425,z],yaw:-Math.PI/2,wide:.34,pitch:[-.2,.16],out:[x+.62,z],stand:[x+.74,z]}))
]
// Günlükteki liste (notebook.js): oda oda, ikiz salonlar tek satırda.
export const HIDE_NOTES=[['Antre','konsolun altı'],['Atölye','beş soyunma dolabı'],['Revir','yatağın altı'],['Pompa odası','su deposunun arkası'],['Sera','pencere yanındaki kökün arkası'],
 ['2010’lar salonu','bilgisayar masasının altı'],['1990’lar salonları','kanepenin arkası'],['1970’ler salonları','köşedeki büyük saksının arkası'],['1950’ler salonu','kadife perdenin arkası']]
export function hiding({scene,act,torch,lockers,moving}){
 const prompt=document.querySelector('#act'),doors=lockers.doors
 let spot=null,back=null,t=0,lit=false,dir=0,sway=0,clack=0,late=null,sealed=false
 const from={x:0,z:0,yaw:0,pitch:0}
 for(const d of doors)moving.push(d.motion)
 // low: aynı bakışta başka bir iş varsa o öne geçer.
 for(const s of HIDES)act.add({targets:[proxy(scene,s.box)],range:s.door===undefined?2.9:2.4,low:true,label:()=>s.label,enabled:()=>!spot,use:()=>enter(s)})
 const boxed=()=>spot?.door!==undefined
 function enter(s){
  if(spot)return
  if(late){door(late,false,{silent:true});late=null}
  spot=s;dir=1;t=0;sealed=false;lit=torch.on;torch.toggle(false);back=null
  if(boxed()){door(s,true);clack++}else sound.at('sakla-gir',[s.at[0],.4,s.at[2]],{volume:.7})
 }
 const door=(s,v,o)=>{if(s?.door!==undefined)doors[s.door].set(v,o)}
 // to: çekilip çıkarılırsa düştüğü yer. sessiz: kayıt başa sarınca.
 function leave({to=null,silent=false}={}){
  if(!spot||dir<0&&!to&&!silent)return
  if(silent){door(spot,false,{silent:true});spot=null;dir=0;clear();return}
  back=to??spot.out;dir=-1;t=Math.min(t,1)
  if(boxed()){door(spot,true);if(!to)clack++}else sound.at('sakla-cik',[spot.at[0],.4,spot.at[2]],{volume:.7})
 }
 function clear(){prompt.style.top='';delete prompt.dataset.text;prompt.innerHTML='';if(lit)torch.toggle(true)}
 const soft=v=>{v=T.MathUtils.clamp(v,0,1);return v*v*(3-2*v)}
 return {spots:HIDES,notes:HIDE_NOTES,enter,leave,door,
  // Oyuncunun çıkardığı kapak sesi sayısı: Bahçıvan buradan duyar.
  get clack(){return clack},
  get active(){return !!spot},get spot(){return spot},get settled(){return !!spot&&dir>0&&t>=1},
  // p: {x,z,yaw,pitch}. Oyuncuyu yere indirir, bakışı eşyanın ağzıyla sınırlar.
  update(dt,p){
   // Çıkılan dolabın kapağı arkadan ağır ağır kapanır.
   if(late&&(late.wait-=dt)<=0){doors[late.door].set(false);late=null}
   if(!spot)return 0
   if(t===0&&dir>0)Object.assign(from,p)
   torch.toggle(false);sway+=dt
   const box=boxed()
   t=T.MathUtils.clamp(t+dir*dt*(box?dir>0?.95:1.5:dir>0?1.9:2.6),0,1)
   const s=spot,[ax,ay,az]=s.at,start=dir>0?[from.x,from.z]:back,lerp=T.MathUtils.lerp
   let k=soft(t)
   if(box){
    // Önce kapağın önüne, kapak açılınca içeri; çıkarken kapak yarılanmadan kımıldamaz.
    const a=dir>0?soft(t/.4):1,b=dir>0?soft((t-.4)/.45):soft(t/.72),[fx,fz]=dir>0?s.out:start
    p.x=lerp(lerp(start[0],fx,a),ax,b);p.z=lerp(lerp(start[1],fz,a),az,b);k=b
    if(dir>0&&t>.8&&!sealed){sealed=true;door(s,false)}
   }else{p.x=lerp(start[0],ax,k);p.z=lerp(start[1],az,k)}
   const turn=Math.atan2(Math.sin(p.yaw-s.yaw),Math.cos(p.yaw-s.yaw)),hold=dir>0?1-Math.exp(-dt*7):0
   // Girerken yüzünü odaya döner, sonra bakış eşyanın ağzı kadar serbesttir.
   if(t<1)p.yaw-=turn*hold;else if(Math.abs(turn)>s.wide)p.yaw-=turn-Math.sign(turn)*s.wide
   const [low,high]=s.pitch??[-.16,.42],pitch=T.MathUtils.clamp(p.pitch,low,high);p.pitch+=t<1?((box?0:.04)-p.pitch)*hold:pitch-p.pitch
   if(t===0&&dir<0){if(box)late={door:s.door,wait:.35};spot=null;dir=0;clear();return 0}
   const text=dir>0&&t>=1?'<b>E</b>Çık':'';if(prompt.innerHTML!==text){prompt.style.top='91%';prompt.dataset.text='sakli';prompt.innerHTML=text}
   // Kamera payı: ayakta 1,46 m. Yerde soluk alıp verir.
   return (ay-1.46+.004*Math.sin(sway*1.5))*k
  }}
}
