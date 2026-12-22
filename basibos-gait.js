import {MathUtils,Vector3,Quaternion} from 'three'

const {sin,cos,PI,acos,atan2,sqrt,min,max,abs}=Math
const down=new Vector3(0,-1,0),axis=new Vector3(1,0,0)
const smooth=(x,a,b)=>MathUtils.smoothstep(x,a,b)
const rate=.00185

// Frenleme mesafesi ve adım fazı aynı hız integralini kullanır.
export function distanceToStrike(t){
 const u=MathUtils.clamp((t-.31)/.33,0,1)
 return 3.45*(max(0,.31-t)+.33*(.5-u+u**3-.5*u**4))
}
const rearAnchor=3.45*.10/1.53/rate-distanceToStrike(.31)/rate

// Ortak fazın sıfırında sağ ayak gövdenin altında. Her bacak
// destek süresince dünyada aynı noktada, salınımda kübik bir eğride.
export function locomotion({hips,spine,chest,neck,head,limbs,flaps,hems,keys,weapon}){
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
  const drive=smooth(attackTime,.54,.94)*(1-smooth(attackTime,1.09,1.59))
  hips.position.z=drive*74-ready*12
  const cadence=(.94+.59*smooth(speed,1.35,3.15))*min(1,sqrt(max(.001,speed)/.64))
  phase=(phase+(speed?dt*cadence:0))%1
  const a=phase*2*PI,breath=sin(clock*2.4)
  const support=.595-.235*smooth(speed,1.35,3.15)
  const length=speed/(cadence*rate)
  const sway=(26-20*run)*move
  hips.position.x=-sway*cos(a-.09)+ready*(19-50*smooth(attackTime,.55,.87))
  hips.rotation.set(0,-(.154-.04*run)*sin(a)*move+ready*(-.17+.39*cut),.058*walk*cos(a-.15))
  const stride=length*support*.5
  let height=519+breath*1.4+move*(-8-32*run+(9-34*run)*cos(2*a-.29))-plant*(1-recover)*(24+ready*(12+24*cut))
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
   const runRoll=t<support?-.09*(1-smooth(t,0,.07))+.56*smooth(t,.20,support):
    .56-.65*smooth(u,.18,.9)+swing*(.72+.36*cos(PI*u))
   let pitch=walk*roll+move*run*runRoll
   let air=swing*move*(38+run*55)*(1+.36*cos(PI*u))
   let x=s*(84-34*walk-22*move*run+8*swing*move)
   if(attackTime>=.31){
    const rear=s>0,rest=rear?smooth(attackTime,1.19,1.53):smooth(attackTime,1.55,1.95)
    const step=smooth(attackTime,.31,.61)
    const anchor=(rear?rearAnchor:138)*(1-rest)+distanceToStrike(attackTime)/rate
    if(rear){
     z=anchor
     pitch=.47*drive
     air=0
     x=62
    }else{
     z=MathUtils.lerp(z,anchor,step)
     x=MathUtils.lerp(x,-76,step)
     pitch=MathUtils.lerp(pitch,-.12*(1-smooth(attackTime,.61,.69)),step)
     air*=1-step
    }
    x=MathUtils.lerp(x,84*s,rest)
    air+=sin(PI*rest)*44
   }
   // Hız rampasında temas ayağının konumu önceki adımdan taşınır.
   if(dt>0&&attackTime===-1&&foot.grounded&&t<support&&speed>.18){
    foot.correction=foot.anchor-speed*dt/rate-z
    foot.lateral=foot.position.x-x
   }else if(dt===0||t<support){
    foot.correction=0
    foot.lateral=0
   }
   const fade=(1-smooth(u,0,1))*smooth(speed,.01,.18)
   z+=foot.correction*fade
   x+=foot.lateral*fade
   foot.anchor=z
   // Bükülen ön taban, pozitif eğimde topuk yerine yükü taşır.
   const pivot=pitch>0?66:-36.98
   const lift=74*(cos(pitch)-1)+pivot*sin(pitch)+air
   z+=74*sin(pitch)+pivot*(1-cos(pitch))
   foot.air=air
   foot.grounded=air<1e-6
   foot.pivot=pivot
   foot.pitch=pitch
   foot.position.set(x,74+lift,z)
   foot.shadowZ=z-74*sin(pitch)+MathUtils.lerp(32,pivot,smooth(abs(pitch),0,.23))*cos(pitch)
   // Diz gerilme sınırına yaklaşırken pelvisi kesintisiz alçalt.
   delta.set(s*55,0,0).applyQuaternion(hips.quaternion)
   const dx=foot.position.x-hips.position.x-delta.x,dz=z-delta.z-hips.position.z
   const limit=74+lift-delta.y+sqrt(max(0,454**2-dx*dx-dz*dz))
   const overlap=max(0,12-abs(limit-height))
   height=min(height,limit)-overlap*overlap/48
  }
  hips.position.y=height
  inverse.copy(hips.quaternion).invert()
  const twist=move*sin(a-.17)
  spine.rotation.set(.084+.078*walk+.195*run+.013*breath+.195*reach,.19*walk*sin(a-.18)-.205*twist*run,-.11*walk*cos(a-.23)+.036*cos(a)*move*run)
  chest.rotation.set(.084+.105*run+.011*breath,.107*walk*sin(a-.39)-.135*twist*run*(1-reach)-.28*reach,.012*breath+.032*walk*cos(a-.44))
  neck.rotation.x=-.07-.155*run
  head.rotation.set(-.055-.154*run+.014*sin(2*a)*move-.13*reach,
   .203*twist*run*(1-reach)-.14*walk*sin(a-.45)+.26*reach+.065*sin(clock*1.36)*(1-move),-.037+.06*reach)
  for(const [i,{s,thigh,shin,ankle,toe,arm,elbow,hand}] of limbs.entries()){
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
   toe.rotation.x=-max(0,foot.pitch)*(1-smooth(foot.air,0,50))
   flaps[i].rotation.x=-.06-max(0,forward)*.78-.03*move
   hems[i].rotation.x=.08+.22*max(0,forward)+.10*move*sin(a-.8)*s-.12*drive
   hems[i].rotation.z=.056*move*cos(a-.3)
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
   target(right.arm,-.69-1*cut,-.34+.59*cut,-1.59+1.88*cut)
   target(right.elbow,-1.55+1.23*cut,0,0)
   target(right.hand,.58+.94*wrist,-.41+.68*wrist,-.11+.3*wrist)
   target(left.arm,-.63+.98*lead,-.16,.40+.16*lead)
   target(left.elbow,-.94+.13*lead,0,0)
   target(left.hand,.13,-1.21+1.14*lead,0)
  }
  for(const {s,clavicle,arm} of limbs){
   delta.copy(down).applyQuaternion(arm.quaternion)
   const raise=smooth(delta.y,-.72,.4)
   clavicle.rotation.set(0,-s*delta.z*.21,s*(.18*raise+.025*move*cos(a)))
  }
  // Bıçağın iç kenarını tutuş ekseni etrafında kesme yönüne döndür.
  weapon.rotation.z=-.78
  if(ready>0){
   inverse.identity()
   for(const b of [hips,spine,chest,right.clavicle,right.arm,right.elbow,right.hand])inverse.multiply(b.quaternion)
   delta.set(cos(PI*(cut-.5)), -.54, -sin(PI*(cut-.5))).applyQuaternion(inverse.invert())
   let roll=atan2(delta.x,-delta.y)
   if(roll>PI-.78)roll-=2*PI
   weapon.rotation.z+=ready*(roll+.78)
  }
  // Geri toplarken dirseği açarak kancayı önlükten uzak tut.
  right.elbow.rotation.x-=.42*sin(PI*recover)
  right.arm.rotation.z-=.21*sin(PI*recover)
  for(const [i,finger] of left.digits.entries()){
   const curl=.19+.045*i+.075*breath+move*(.15+.12*sin(a-.18*i))+.26*run
   finger.rotation.z=-curl*(1-reach)*(1-.65*ready)
  }
  const kneePush=max(0,-left.thigh.rotation.x-.35)
  keys.rotation.set(-.21-.62*kneePush-.07*move*cos(a*2-.7)-.08*drive,.24,.28+.10*sin(a-.65)*move)
 }
 const temp=hips.rotation.clone()
 reset()
 // Hamlenin ilk 0,65 saniyesi saldırı uyarısı. Önizleme kare hızından bağımsız.
 function attack(time){
  const t=MathUtils.clamp(time,-1.1,2)
  speed=3.45
  phase=(3.4+1.53*(distanceToStrike(.31)-distanceToStrike(t))/3.45)%1
  clock=t+1.1
  update(0,speed,0,t)
  if(t===2)speed=0
 }
 return {reset,update,feet,attack}
}
