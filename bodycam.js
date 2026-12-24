import {MathUtils as M, Vector2} from 'three'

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
// Eldekinin yayı: kamerayı izler, ağırlığı kadar geç kalır (torch.js, defense.js).
export function trail(){
 const s={at:0,v:0};let fresh=true
 return {get at(){return s.at},
  to(goal,dt,w,z,max=.35){
   if(fresh||dt>.5){s.at=goal;s.v=0;fresh=false;return goal}
   const n=Math.max(1,Math.ceil(dt*160)),h=dt/n
   for(let i=0;i<n;i++){s.v+=((goal-s.at)*w*w-2*z*w*s.v)*h;s.at+=s.v*h}
   return s.at=M.clamp(s.at,goal-max,goal+max)
  }}
}
export function chestMount(cam){
 const tilt=spring(13,.71),kick=spring(24,.56),swing=spring(18,.77),heave=spring(27,.63)
 const shutter=new Vector2()
 let oldYaw=cam.rotation.y,oldPitch=cam.rotation.x,oldForward=0,oldSide=0
 return ({x,z,height,yaw,pitch,phase,bob,vx,vz,dt,t,comfort,impact,active})=>{
  const s=Math.sin(yaw),c=Math.cos(yaw),forward=-vx*s-vz*c,side=vx*c-vz*s
  const rate=M.clamp((yaw-oldYaw)/Math.max(.001,dt),-6,6)
  const pitchRate=M.clamp((pitch-oldPitch)/Math.max(.001,dt),-5,5)
  const lateral=side-oldSide,surge=forward-oldForward
  oldForward=forward;oldSide=side;oldYaw=yaw;oldPitch=pitch
  const walk=phase+.047*Math.sin(phase*.53), sideStep=Math.sin(walk+.43)*bob
  const breathe=Math.sin(1.67*t)+.23*Math.sin(3.43*t)
  const roll=tilt(.020*rate-.019*side+.024*sideStep,dt,-.22*lateral)
  const lag=swing(-.012*rate+.009*sideStep,dt)
  const strike=impact?Math.min(bob,2)*(.85+.12*Math.sin(phase*1.73)):0
  const nod=kick(-.009*pitchRate-.008*forward+.009*bob*Math.sin(walk*2-.9),dt,-.185*surge-.17*strike)
  const h=heave(.027*bob*Math.sin(walk*2-.83),dt,-.29*strike)
  const intensity=comfort?0:1
  const offset=intensity*(sideStep*.039+.012*side)
  cam.position.set(x+offset*c,1.46+height+intensity*(.005*breathe+h),z-offset*s)
  cam.rotation.set(pitch+intensity*(.0038*breathe+nod),yaw+intensity*lag,intensity*(roll+.0025*Math.sin(1.29*t)),'YXZ')
  const alpha=1-Math.exp(-dt*31)
  shutter.x=M.lerp(shutter.x,active?rate*.0023:0,alpha)
  shutter.y=M.lerp(shutter.y,active?pitchRate*.0034:0,alpha)
  return shutter
 }
}
