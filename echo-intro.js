import * as T from 'three'
import * as sound from './sound.js'

// Yankı salonunun açılışı: oyuncunun gözünden, kendi kendine oynayan bir sahne. Fener yanar,
// ışık önde kızı, sağda ve solda ötekileri bulur; kız bir adım öteye gelince söner. Yeniden
// yandığında kamera arkasını dönmüştür ve denetim oyuncuya geçer.
const PI=Math.PI,clamp=T.MathUtils.clamp,smooth=T.MathUtils.smoothstep
// Kamera +z'ye, yani geldikleri yöne bakarak başlar; oyuncunun sağı −x'tir.
const AT={kiz:5,anne:3,dede:0,amca:2,abla:1,oglan:4}
export const LAMP=1.2,RIGHT=3,LEFT=5.4,FRONT=7.8,DARK=8.8,TURN=9.4,END=10.7
// Sonraki denemelerde sahne kızın dibinizde olduğu ana atlar.
const RETURN=7.5
// [an, bakış, eğim]: ışığın sırayla aradığı yerler
const LOOK=[[0,PI,-.1],[RIGHT+.25,1.77,-.045],[4.35,1.93,-.03],[LEFT+.2,4.52,-.05],[6.75,4.33,-.03],[FRONT-.25,PI,-.14],[TURN-.12,0,-.05]]

export function intro({family,eye,from=0,origin,sfx}){
 let t=from?RETURN:0,yaw=PI,pitch=-.1,vy=0,vp=0,lamp=0,done=false
 const said=new Set(),sounds=[]
 // Her ses kendi anında bir kez; sahne ortasından başlarsa öncekiler çalmaz.
 const once=(at,f)=>{if(t>=at&&!said.has(at)){said.add(at);if(at>=(from?RETURN:0))f()}}
 const play=(name,pos,o)=>{const s=sound.at(name,pos,o);if(s)sounds.push(s)}
 const put=(who,x,z,o={})=>family.stage(AT[who],x,origin+z,o)
 function cast(){
  // Işık başka yandayken kız sessizce yaklaşır; son anda bir karış daha gelir.
  const near=T.MathUtils.lerp(3.5,1.42,smooth(t,4,7))-.42*smooth(t,8.15,DARK)
  const arms=smooth(t,5,7)
  put('kiz',.06,near,{mix:arms,reveal:.75*smooth(t,LAMP,2)})
  // Işık yandan gelene dek yüzleri başka yana dönük; bulununca başlarını çevirirler.
  const seenR=t>RIGHT+.95,seenL=t>LEFT+.95
  const close=smooth(t,6.6,FRONT)
  put('anne',-2.42+.75*close,.52+.3*close,{mix:smooth(t,3.9,5),look:seenR,reveal:seenR?.6:0})
  put('dede',-3.35+1.1*close,-.32-.1*close,{mix:.2+.8*close,look:seenR,reveal:seenR?.6:0})
  put('amca',2.55-.6*close,.62+.3*close,{mix:.1+.9*close,look:seenL,reveal:seenL?.6:0})
  put('abla',3.35-1.15*close,-.35,{mix:smooth(t,6.2,7.2),look:seenL,reveal:seenL?.6:0})
  put('oglan',4.05-1.1*close,.75,{mix:close,look:seenL,reveal:seenL?.6:0})
 }
 function light(soft){
  if(t<LAMP)return 0
  if(t<LAMP+.42&&!soft)return t<LAMP+.09||t>LAMP+.21?.85:.05
  if(t<FRONT)return 1
  if(t<DARK)return soft?.8:.72+.2*Math.sin(t*31)*Math.sin(t*13)
  return t<TURN?0:1
 }
 function spring(dt,goal,at,v,w,z){
  const n=Math.max(1,Math.ceil(dt*160)),h=dt/n
  for(let i=0;i<n;i++){v+=((goal-at)*w*w-2*z*w*v)*h;at+=v*h}
  return [at,v]
 }
 function update(dt,x,z,comfort){
  t+=dt
  const [,Y,P]=LOOK.findLast(k=>t>=k[0]),away=t>=TURN-.12
  // Omuzdan dönüş: hedefi hafifçe aşar, sonra oturur.
  const w=away?6.4:Math.abs(Y-yaw)>1?4.1:3.2
  ;[yaw,vy]=spring(dt,Y,yaw,vy,w,comfort||away?1:.84);[pitch,vp]=spring(dt,P,pitch,vp,w,.9)
  lamp=light(comfort)
  once(0,()=>{sfx('needle');play('muzik-yanki-giris',null,{volume:.8});play('sin-nefes',null,{volume:.8})})
  once(LAMP,()=>play('fener-ac',null,{volume:.9}))
  once(2.55,()=>play('ruh-tahta-1',[x-2.6,.1,z+.6],{volume:1}))
  once(RIGHT+.8,()=>play('ruh-nefes-1',[x-2.4,1.4,z+.5],{volume:.8}))
  once(4.95,()=>play('ruh-nefes-2',[x+2.5,1.5,z+.6],{volume:1}))
  once(LEFT+.75,()=>play('ruh-tahta-2',[x+3,.1,z],{volume:.9}))
  once(7.1,()=>play('ruh-tahta-3',[x,.1,z+1.4],{volume:1}))
  once(DARK,()=>play('fener-kapa',null,{volume:.6}))
  once(DARK+.12,()=>sound.voice('olay-yedi',{pos:[x+.18,1.5,z+.12],volume:1}))
  once(TURN,()=>play('fener-ac',null,{volume:.9}))
  if(t<TURN+.35)cast()
  // Bakmadıkları kişi yoktur: arkanızı dönerken bile başları sizi izler.
  family.pose(dt,x,z,comfort,t<TURN?.97*smooth(t,DARK,DARK+.12):0)
  if(t>=END)done=true
 }
 return {update,
  // Eldeki kameranın kendi salınımı; konforda yok.
  get yaw(){return yaw+eye*(.012*Math.sin(t*1.9)+.006*Math.sin(t*4.7+1))},
  get pitch(){return clamp(pitch+eye*(.009*Math.sin(t*2.3+.6)+.004*Math.sin(t*6.1)),-.6,.4)},
  // İleri hız (m/sn): önce irkilip geri çekilir, dönünce koşmaya başlar.
  get walk(){return t>8.1&&t<8.65?-.62*Math.sin((t-8.1)/.55*PI):t>TURN+.55?2.6*smooth(t,TURN+.55,END):0},
  get lamp(){return lamp},get time(){return t},get done(){return done},get chased(){return t>=TURN},
  skip(){if(t<TURN){t=TURN;lamp=1;for(const s of sounds)s.stop();sound.at('fener-ac',null,{volume:.9})}}}
}
