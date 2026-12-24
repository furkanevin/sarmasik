import {MathUtils as M, Vector2} from 'three'

// Göğüs kamerası iki parçadır. Fare nişanı oynatır: fener, eldekiler ve E hemen ona uyar. Kamera gövdededir;
// nişan küçük bir payın dışına çıkınca ağırlığıyla arkasından döner. Gövde boyun kadar eğilemez,
// geri kalanını kol tamamlar: aşağıya bakınca nişan karenin altına iner.
// dead: gövdenin hiç kıpırdamadığı pay, max: elin gövdeden en çok ayrıldığı açı, w ve z: gövdenin yayı.
export const BODY={yaw:{dead:.052,max:.23,w:8.2,z:.88},pitch:{dead:.034,max:.15,w:10.5,z:.92},down:1.08,up:.80,stoop:.21}
// Gövdenin eğimi: küçük açıda bakışla aynı, sonra doyar (aşağı en çok ~48°, yukarı ~41°).
const bend=p=>{const l=p<0?BODY.down:BODY.up;return l*Math.tanh(.94*p/l)}

export function torso(){
 const yaw={at:0,v:0,was:0},pitch={at:0,v:0,was:0};let loose=0,close=0,stoop=0,fresh=true
 function turn(s,goal,dt,k,walk,run){
  const jump=goal-s.at,rate=M.clamp((goal-s.was)/Math.max(.001,dt),-3.4,3.4);s.was=goal
  // Işınlanma (sahne, sınama): gövde de oradadır.
  if(fresh||Math.abs(jump)>.9){s.at=goal;s.v=0;return}
  const dead=k.dead*loose*(1-.65*walk)*(1-close),max=k.max*loose*(1-.35*run),w=k.w*(1+.3*run),n=Math.max(1,Math.ceil(dt*160)),h=dt/n
  for(let i=0;i<n;i++){
   const d=goal-s.at,pull=Math.sign(d)*Math.max(0,Math.abs(d)-dead)
   s.v+=(pull*w*w-2*k.z*w*s.v)*h;s.at+=s.v*h
  }
  // Kol sonuna dek uzandı: gövde nişanın hızıyla sürüklenir.
  const over=s.at-goal;if(Math.abs(over)>max){s.at=goal+Math.sign(over)*max;s.v=rate}
 }
 // free: el gövdeden ayrılabilir mi. walk, run: 0-1. zoom: yakınlaşırken gövde nesneye döner.
 // room(m): öne eğilecek yer. Dönen: kameranın yönü ve öne kayması.
 return {get loose(){return loose},
  update(dt,aim,{free=true,walk=0,run=0,zoom=false,room=()=>1}={}){
   loose=fresh?+free:M.damp(loose,+free,free?4:11,dt);if(loose<.002)loose=0
   close=M.damp(close,+zoom,9,dt)
   turn(yaw,aim.yaw,dt,BODY.yaw,walk,run)
   turn(pitch,M.lerp(aim.pitch,bend(aim.pitch),loose*(1-close)),dt,BODY.pitch,walk,run)
   // Yere bakan öne eğilir: kamera ayakların önüne geçer.
   const want=BODY.stoop*M.smoothstep(-pitch.at,.34,.86)*loose
   stoop=fresh?0:M.damp(stoop,want?Math.min(want,room(yaw.at,want)):0,6,dt);fresh=false
   return {yaw:yaw.at,pitch:pitch.at,stoop}
  }}
}

// Return to the strap's rest position following each acceleration or impact.
function spring(frequency,damping) {
 let y=0,speed=0
 return (goal,dt,impulse=0)=>{
  speed+=impulse
  const n=Math.max(1,Math.ceil(dt*120)), h=dt/n
  for(let i=0;i<n;i++){
   speed+=((goal-y)*frequency**2-2*damping*frequency*speed)*h
   y+=speed*h
  }
  return y
 }
}
// Elin yayı: nişanı izler, ağırlığı kadar geç kalır. max: en çok bu kadar; gövdeninkinden küçüktür ki hızlı dönüşte de önde gitsin.
export const HAND={w:32,z:.76,max:.07}
export function trail(){
 const s={at:0,v:0};let fresh=true
 return {get at(){return s.at},set(v){s.at=v;s.v=0},
  to(goal,dt,w,z,max=.35){
   if(fresh||dt>.5){s.at=goal;s.v=0;fresh=false;return goal}
   const n=Math.max(1,Math.ceil(dt*160)),h=dt/n
   for(let i=0;i<n;i++){s.v+=((goal-s.at)*w*w-2*z*w*s.v)*h;s.at+=s.v*h}
   return s.at=M.clamp(s.at,goal-max,goal+max)
  }}
}
export function chestMount(cam){
 const tilt=spring(13,.71),kick=spring(24,.56),swing=spring(18,.77),heave=spring(27,.63),clip=spring(58,.16)
 const shutter=new Vector2()
 let oldYaw=cam.rotation.y,oldPitch=cam.rotation.x,oldForward=0,oldSide=0,air=0,turned=0,foot=1
 // effort: 0 dinlenmiş, 1 soluksuz. stoop: öne eğilme (m).
 return ({x,z,height,yaw,pitch,phase,bob,vx,vz,dt,t,comfort,impact,active,effort=0,stoop=0})=>{
  const s=Math.sin(yaw),c=Math.cos(yaw),forward=-vx*s-vz*c,side=vx*c-vz*s
  const rate=M.clamp((yaw-oldYaw)/Math.max(.001,dt),-6,6)
  const pitchRate=M.clamp((pitch-oldPitch)/Math.max(.001,dt),-5,5)
  const lateral=side-oldSide,surge=forward-oldForward
  oldForward=forward;oldSide=side;oldYaw=yaw;oldPitch=pitch
  const walk=phase+.047*Math.sin(phase*.53), sideStep=Math.sin(walk+.43)*bob
  // Koşudan sonra göğüs daha derin ve sık iner kalkar.
  if(active)air+=dt*(1.67+1.9*effort)
  const breathe=(1+2.1*effort)*(Math.sin(air)+.23*Math.sin(2.05*air))
  // Yerinde dönen ayak değiştirir: her yarım radyanda küçük bir basış.
  let step=0
  if(bob<.12&&active){turned+=Math.abs(rate)*dt;if(turned>.62){turned=0;foot=-foot;step=1}}else turned=0
  const strike=impact?Math.min(bob,2)*(.85+.12*Math.sin(phase*1.73)):0
  const roll=tilt(.026*rate-.019*side+.024*sideStep,dt,-.22*lateral+.05*foot*step)
  // Yürürken omuzlar kalçanın tersine döner.
  const lag=swing(-.012*rate+.0135*sideStep,dt)
  const nod=kick(-.009*pitchRate-.008*forward+.009*bob*Math.sin(walk*2-.9),dt,-.185*surge-.17*strike-.035*step)
  const h=heave(.027*bob*Math.sin(walk*2-.83),dt,-.29*strike-.075*step)
  // Askıdaki kamera basışta kısa kısa titrer.
  const rattle=clip(0,dt,.11*Math.max(0,strike-.7))
  const intensity=comfort?0:1
  const offset=intensity*(sideStep*.039+.012*side)
  cam.position.set(x+offset*c-stoop*s,1.46+height+intensity*(.005*breathe+h)-.34*stoop,z-offset*s-stoop*c)
  cam.rotation.set(pitch+intensity*(.0038*breathe+nod+rattle),yaw+intensity*lag,intensity*(roll+.7*rattle+.0025*Math.sin(1.29*t)),'YXZ')
  const alpha=1-Math.exp(-dt*31)
  shutter.x=M.lerp(shutter.x,active?rate*.0023:0,alpha)
  shutter.y=M.lerp(shutter.y,active?pitchRate*.0034:0,alpha)
  shutter.rate=rate;shutter.step=step
  return shutter
 }
}
