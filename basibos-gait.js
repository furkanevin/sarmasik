import {MathUtils,Vector3,Quaternion} from 'three'

const {sin,cos,PI,acos,atan2,sqrt,min,max,abs}=Math
const down=new Vector3(0,-1,0),axis=new Vector3(1,0,0)
const smooth=(x,a,b)=>MathUtils.smoothstep(x,a,b)
const rate=.00185

// Ortak fazın sıfırında sağ ayak gövdenin altında. Her bacak
// destek süresince dünyada aynı noktada, salınımda kübik bir eğride.
export function locomotion({hips,spine,chest,neck,head,limbs,flaps,keys}){
 let phase=0,clock=0,speed=0
 const delta=new Vector3(),bend=new Quaternion(),inverse=new Quaternion()
 const feet=limbs.map(()=>({position:new Vector3(),grounded:true,pitch:0}))
 function reset(velocity=0,start=0){
  speed=velocity;phase=start;clock=0
  update(0,velocity)
 }
 function update(dt,velocity=0,reach=0,attackTime=-1){
  dt=MathUtils.clamp(dt,0,.1)
  reach=MathUtils.clamp(reach,0,1)
  clock+=dt
  speed=MathUtils.damp(speed,MathUtils.clamp(velocity,0,4),11,dt)
  if(speed<.001)speed=0
  const plant=smooth(attackTime,.31,.64)
  const cut=smooth(attackTime,.65,.98)
  const recover=smooth(attackTime,1.17,1.98)
  const ready=smooth(attackTime,0,.65)*(1-recover)
  const move=smooth(speed,0,.82)*(1-plant),run=smooth(speed,1.35,3.15)*(1-plant)
  const walk=move*(1-run)
  const cadence=(.94+.59*smooth(speed,1.35,3.15))*min(1,max(.01,speed/.64))
  phase=(phase+(speed?dt*cadence:0))%1
  const a=phase*2*PI,breath=sin(clock*2.4)
  const support=.595-.235*smooth(speed,1.35,3.15)
  const length=speed/(cadence*rate)*smooth(speed,0,.32)
  const sway=(21-15*run)*move
  hips.position.x=-sway*cos(a-.09)+ready*(19-50*smooth(attackTime,.55,.87))
  hips.rotation.set(0,-(.154-.04*run)*sin(a)*move+ready*(-.17+.39*cut),.058*walk*cos(a-.15))
  const stride=length*support*.5
  let height=519+breath*1.4+move*(-8-32*run+(9-34*run)*cos(2*a-.29))-plant*(24+ready*(12+24*cut))
  for(const [i,{s}] of limbs.entries()){
   const foot=feet[i]
   const t=(phase+.5*i+support*.5)%1
   const u=MathUtils.clamp((t-support)/(1-support),0,1)
   const swing=sin(PI*u)**2
   let z=t<support?stride-length*t:
    -stride+length*(u*u*(3-2*u)-(1-support)*u)-run*swing*59
   // Topuğu indir, tabanı sabitle, sonra parmak ucundan it.
   const roll=t<support?-.16*(1-smooth(t,0,.12))+.41*smooth(t,support-.16,support):
    .41-.57*smooth(u,.16,.87)
   foot.pitch=walk*roll+move*run*swing*(.9+.35*cos(PI*u))
   const pitch=foot.pitch
   const pivot=pitch>0?121:-43
   const rise=74*(cos(pitch)-1)+pivot*sin(pitch)
   const lift=rise+swing*move*(38+run*55)*(1+.36*cos(PI*u))
   z+=74*sin(pitch)+pivot*(1-cos(pitch))
   z=MathUtils.lerp(z,-s*132,plant)
   foot.grounded=t<=support||speed===0||plant===1
   foot.pivot=pivot
   foot.position.set(s*(84-34*walk-22*move*run+8*swing*move),74+lift,z)
   // Diz gerilme sınırına yaklaşırken pelvisi kesintisiz alçalt.
   delta.set(s*55,0,0).applyQuaternion(hips.quaternion)
   const dx=foot.position.x-hips.position.x-delta.x,dz=z-delta.z
   const limit=74+lift+sqrt(max(0,454**2-dx*dx-dz*dz))
   const overlap=max(0,12-abs(limit-height))
   height=min(height,limit)-overlap*overlap/48
  }
  hips.position.y=height
  inverse.copy(hips.quaternion).invert()
  const twist=move*sin(a-.17)
  spine.rotation.set(.084+.195*run+.013*breath+.195*reach,.19*walk*sin(a-.18)-.205*twist*run,-.11*walk*cos(a-.23)+.036*cos(a)*move*run)
  chest.rotation.set(.084+.105*run+.011*breath,.107*walk*sin(a-.39)-.135*twist*run*(1-reach)-.28*reach,.012*breath+.032*walk*cos(a-.44))
  neck.rotation.x=-.07-.155*run
  head.rotation.set(-.055-.154*run+.014*sin(2*a)*move-.13*reach,
   .203*twist*run*(1-reach)-.14*walk*sin(a-.45)+.26*reach+.065*sin(clock*1.36)*(1-move),-.037+.06*reach)
  for(const [i,{s,thigh,shin,ankle,arm,elbow,hand}] of limbs.entries()){
   const foot=feet[i]
   delta.copy(foot.position).sub(hips.position).applyQuaternion(inverse).sub(thigh.position)
   const d=delta.length()
   const knee=acos(MathUtils.clamp((d*d-227**2-230**2)/(2*227*230),-1,1))
   const angle=atan2(230*sin(knee),227+230*cos(knee))
   const forward=atan2(delta.z,-delta.y)+angle
   thigh.quaternion.setFromUnitVectors(down,delta.normalize()).multiply(bend.setFromAxisAngle(axis,-angle))
   shin.rotation.x=knee
   ankle.quaternion.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert()
    .multiply(bend.setFromAxisAngle(axis,foot.pitch))
   flaps[i].rotation.x=-.05-max(0,forward)*.72-.025*move
   // Omuzlar karşı bacaktan güç alır. Dirsekler önde daha fazla kapanır.
   const swing=-s*sin(a-.19)*move
   arm.rotation.set(.015+.23*run-(.41+.18*run)*swing+.045*walk*cos(2*a),-s*(.11+.11*walk*sin(a)),s*(.19+.085*run+.04*swing-.045*walk))
   elbow.rotation.x=-.24-.84*run-(s>0?.12:0)-.18*swing+.12*s*walk*cos(a-.5)
   hand.rotation.set(s<0?.76-.16*run+.11*walk*sin(a-.61):.06+.14*swing,s<0?-.31:0,0)
  }
  const [right,left]=limbs
  function pose(bone,x,y,z){
   bone.quaternion.slerp(bend.setFromEuler(temp.set(x,y,z)),reach)
  }
  pose(left.arm,-2.03,-.11,.32)
  pose(left.elbow,-.32,0,0)
  pose(left.hand,.21,-1.47,0)
  pose(right.arm,.38,.11,-.45)
  pose(right.elbow,-.63,0,0)
  pose(right.hand,.89,-.36,0)
  if(ready>0){
   // Kalça önce döner. Omuz, dirsek ve bilek sırayla yayı tamamlar.
   const lead=smooth(attackTime,.56,.93)
   const wrist=smooth(attackTime,.74,1.07)
   function target(bone,x,y,z){
    bone.quaternion.slerp(bend.setFromEuler(temp.set(x,y,z)),ready)
   }
   target(spine,.14+.24*lead,-.25+.58*lead,.09-.18*lead)
   target(chest,.085+.14*lead,-.32+.59*lead,.09-.16*lead)
   target(head,-.13-.26*lead,.62-1.37*lead,-.09+.21*lead)
   target(right.arm,-.38-1.26*cut,.18+.18*cut,-1.52+1.86*cut)
   target(right.elbow,-1.65+1.4*cut,0,0)
   target(right.hand,.58+.82*wrist,-.32+.65*wrist,-.16+.35*wrist)
   target(left.arm,-1.56+1.85*lead,-.06,.55+.05*lead)
   target(left.elbow,-.42-.53*lead,0,0)
   target(left.hand,.13,-1.21+1.14*lead,0)
  }
  keys.rotation.set(-.67-.17*run-.14*move*cos(a*2-.7),.56,.16+.18*sin(a-.65)*move)
 }
 const temp=hips.rotation.clone()
 reset()
 // Hamlenin ilk 0,65 saniyesi saldırı uyarısı. Önizleme kare hızından bağımsız.
 function attack(time){
  const t=MathUtils.clamp(time,-1.1,2)
  speed=3.45
  phase=(.78+1.53*(min(t,.48)-.48)+3)%1
  clock=t+1.1
  update(0,speed,0,t)
 }
 return {reset,update,feet,attack}
}
