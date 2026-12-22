import {MathUtils,Vector3,Quaternion} from 'three'

const {sin,cos,PI,acos,asin,atan2,sqrt,min,max,abs}=Math
const down=new Vector3(0,-1,0),axis=new Vector3(1,0,0)
const smooth=(x,a,b)=>MathUtils.smoothstep(x,a,b)
const rate=.00185

// Koşudan son adıma geçişte kalan mesafe (metre).
export function distanceToStrike(t){
 const u=MathUtils.clamp((t-.31)/.33,0,1)
 return 3.45*(max(0,.31-t)+.33*(.5-u+u**3-.5*u**4))
}

function brakeSpeed(t){
 if(t<=.31)return 3.45
 if(t>=.64)return 0
 return 3.45*(1-smooth(t,.31,.64))
}

function hermite(p0,v0,p1,v1,s,d){
 const s2=s*s,s3=s2*s
 return (2*s3-3*s2+1)*p0+(s3-2*s2+s)*v0*d+(-2*s3+3*s2)*p1+(s3-s2)*v1*d
}

// Frenleme başlangıcında (t=0.31) sol ayağın dünya uzayında -132 px'e kilitlenmesi için tam faz.
const RUN_CADENCE=1.53,RUN_SUPPORT=.36
const RUN_LENGTH=3.45/(RUN_CADENCE*rate)
const RUN_STRIDE=RUN_LENGTH*RUN_SUPPORT*.5
const BRAKE_DIST_PX=distanceToStrike(.31)/rate
const TL0=(RUN_STRIDE-(-132+BRAKE_DIST_PX))/RUN_LENGTH
const PHASE_AT_BRAKE=(TL0-.5-RUN_SUPPORT*.5+2)%1
const TR0=(PHASE_AT_BRAKE+RUN_SUPPORT*.5)%1
const UR0=(TR0-RUN_SUPPORT)/(1-RUN_SUPPORT)
const SW_R0=sin(PI*UR0)**2
const DU_DT=RUN_CADENCE/(1-RUN_SUPPORT)
const Z_R0=-RUN_STRIDE+RUN_LENGTH*(UR0*UR0*(3-2*UR0)-(1-RUN_SUPPORT)*UR0)-SW_R0*59
const VZ_R0=(RUN_LENGTH*(6*UR0*(1-UR0)-(1-RUN_SUPPORT))-59*PI*sin(2*PI*UR0))*DU_DT
const LIFT_R0=SW_R0*93*(1+.36*cos(PI*UR0))
const VLIFT_R0=93*(PI*sin(2*PI*UR0)*(1+.36*cos(PI*UR0))-SW_R0*.36*PI*sin(PI*UR0))*DU_DT
const PITCH_R0=.52+.46*SW_R0*(1+.25*cos(PI*UR0))-.60*smooth(UR0,.58,.96)
const X_R0=-(84-22+8*SW_R0)
const PITCH_L0=-.08*(1-smooth(TL0,0,.10))
const Z_R1=132+distanceToStrike(.48)/rate
const VZ_R1=-brakeSpeed(.48)/rate

// Ortak fazın sıfırında sağ ayak gövdenin altında. Her bacak
// destek süresince dünyada aynı noktada, salınımda kübik bir eğride.
export function locomotion({hips,spine,chest,neck,head,limbs,flaps,hem,keyMount,keys,leftFingers}){
 let phase=0,clock=0,speed=0
 const delta=new Vector3(),bend=new Quaternion(),inverse=new Quaternion()
 const feet=limbs.map(()=>({position:new Vector3(),grounded:true,pitch:0,pivot:-40,clearance:0,contactZ:32}))
 const hemBindZ=hem?hem.userData.bind.z-hips.userData.bind.z:64
 const keyBind=keyMount?keyMount.userData.bind.clone().sub(hips.userData.bind):new Vector3(98,67,72)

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

  const inAttack=attackTime>=0
  const plant=inAttack?smooth(attackTime,.31,.64)*(1-smooth(attackTime,1.38,1.98)):0
  const cut=inAttack?smooth(attackTime,.65,.98):0
  const recover=inAttack?smooth(attackTime,1.17,1.98):0
  const ready=inAttack?smooth(attackTime,0,.65)*(1-recover):0

  const move=smooth(speed,0,.82)*(1-plant)
  const run=smooth(speed,1.35,3.15)*(1-plant)
  const walk=move*(1-run)

  // Düşük hızlarda da length * cadence * rate === speed korunur (sıfır kayma ve pürüzsüz çıkış).
  const cadence=(.94+.59*smooth(speed,1.35,3.15))*(.58+.42*smooth(speed,0,.64))
  phase=(phase+(speed>0?dt*cadence:0))%1
  const a=phase*2*PI,breath=sin(clock*2.4)
  const support=.595-.235*smooth(speed,1.35,3.15)
  const length=speed/(cadence*rate)

  const sway=(27-14*run)*move
  const slashWeight=ready*(1-smooth(attackTime,1.17,1.88))
  hips.position.x=-sway*cos(a-.09)+ready*(-22+66*smooth(attackTime,.56,.90))
  hips.position.z=slashWeight*(-26+88*cut)
  hips.rotation.set(
   0,
   -(.175-.045*run)*sin(a)*move+ready*(-.22+.46*cut),
   (.088*walk+.042*move*run)*cos(a-.15)+ready*(.05-.11*cut)
  )

  const stride=length*support*.5
  let height=519+breath*1.4+move*(-9-31*run+(14-38*run)*cos(2*a-.29))-plant*(22+ready*(12+22*cut))
  const brakeActive=inAttack&&attackTime>=.31

  for(const [i,{s}] of limbs.entries()){
   const foot=feet[i]
   let zBase,pitch,liftExtra,xPos,grounded,toeFlatten=1

   if(brakeActive){
    const t=attackTime
    if(i===0){
     // Sağ ayak (ön ayak): 0.31..0.48 arası koşu salınımından C1-sürekli iniş, sonra sabit fren ve geri adım.
     if(t<.48){
      const h=(t-.31)/.17
      zBase=hermite(Z_R0,VZ_R0,Z_R1,VZ_R1,h,.17)
      liftExtra=max(0,hermite(LIFT_R0,VLIFT_R0,0,0,h,.17))
      pitch=MathUtils.lerp(PITCH_R0,-.10,smooth(h,0,1))
      xPos=MathUtils.lerp(X_R0,-84,smooth(h,0,1))
      grounded=false
      toeFlatten=0
     }else if(t<=.64){
      zBase=132+distanceToStrike(t)/rate
      liftExtra=0
      pitch=-.10*(1-smooth(t,.48,.58))
      xPos=-84
      grounded=true
      toeFlatten=1
     }else if(t<=1.66){
      zBase=132
      liftExtra=0
      pitch=0
      xPos=-84
      grounded=true
      toeFlatten=1
     }else if(t<=1.96){
      const uStep=smooth(t,1.66,1.96)
      const sw=sin(PI*uStep)**2
      zBase=132*(1-uStep)
      liftExtra=30*sw
      pitch=.16*sw
      xPos=-84
      grounded=uStep<=0||uStep>=1
      toeFlatten=1-sw
     }else{
      zBase=0;liftExtra=0;pitch=0;xPos=-84;grounded=true;toeFlatten=1
     }
    }else{
     // Sol ayak (arka ayak): 0.31..0.64 dünya uzayında kilitli fren, vuruşta topuk kalkışı, 1.38..1.68 geri adım.
     if(t<=.64){
      zBase=-132+distanceToStrike(t)/rate
      liftExtra=0
      pitch=PITCH_L0*(1-smooth(t,.31,.38))
      xPos=62
      grounded=true
      toeFlatten=1
     }else if(t<=1.38){
      zBase=-132
      liftExtra=0
      pitch=.34*cut*(1-smooth(t,1.17,1.38))
      xPos=62
      grounded=true
      toeFlatten=1
     }else if(t<=1.68){
      const uStep=smooth(t,1.38,1.68)
      const sw=sin(PI*uStep)**2
      zBase=-132*(1-uStep)
      liftExtra=32*sw
      pitch=.22*sw
      xPos=MathUtils.lerp(62,84,uStep)
      grounded=uStep<=0||uStep>=1
      toeFlatten=1-sw
     }else{
      zBase=0;liftExtra=0;pitch=0;xPos=84;grounded=true;toeFlatten=1
     }
    }
   }else{
    const t=(phase+.5*i+support*.5)%1
    const u=MathUtils.clamp((t-support)/(1-support),0,1)
    const swing=sin(PI*u)**2
    zBase=t<support?stride-length*t:
     -stride+length*(u*u*(3-2*u)-(1-support)*u)-run*swing*59
    // Yürüyüş ve koşuda topuk/orta-taban inişi ve parmak ucu itişi.
    const walkRoll=t<support?-.17*(1-smooth(t,0,.13))+.44*smooth(t,support-.17,support):
     .44-.61*smooth(u,.14,.86)
    const runRoll=t<support?-.08*(1-smooth(t,0,.10))+.52*smooth(t,support-.15,support):
     .52+.46*swing*(1+.25*cos(PI*u))-.60*smooth(u,.58,.96)
    pitch=walk*walkRoll+move*run*runRoll
    liftExtra=swing*move*(38+run*55)*(1+.36*cos(PI*u))
    xPos=s*(84-34*walk-22*move*run+8*swing*move)
    grounded=t<=support||speed===0
    toeFlatten=t<=support?1:1-smooth(u,.20,.50)
   }

   const pivot=pitch>0?58:-40
   const rise=74*(cos(pitch)-1)+pivot*sin(pitch)
   const lift=rise+liftExtra
   const z=zBase+74*sin(pitch)+pivot*(1-cos(pitch))

   foot.pitch=pitch
   foot.pivot=pivot
   foot.grounded=grounded
   foot.clearance=max(0,liftExtra)
   foot.toeFlatten=toeFlatten
   const toeBias=smooth(pitch,0,.35),heelBias=smooth(-pitch,0,.18)
   foot.contactZ=zBase+32+44*toeBias-52*heelBias
   foot.position.set(xPos,74+lift,z)

   // Diz gerilme sınırına yaklaşırken pelvisi kesintisiz alçalt (hips.position.z dahil).
   delta.set(s*55,0,0).applyQuaternion(hips.quaternion)
   const dx=foot.position.x-hips.position.x-delta.x
   const dz=z-hips.position.z-delta.z
   const limit=74+lift+sqrt(max(0,454**2-dx*dx-dz*dz))
   const overlap=max(0,12-abs(limit-height))
   height=min(height,limit)-overlap*overlap/48
  }

  hips.position.y=height
  inverse.copy(hips.quaternion).invert()

  const twist=move*sin(a-.17)
  // Yürüyüşte hafif öne ivme ve belirgin karşı-dönüş; bıçaklı sağ tarafta hafif asimetri.
  spine.rotation.set(
   .135+.032*walk+.21*run+.016*breath+.195*reach,
   .24*walk*sin(a-.18)-.22*twist*run,
   -.13*walk*cos(a-.23)+.042*cos(a)*move*run-.025*(1-reach)
  )
  chest.rotation.set(
   .115+.022*walk+.115*run+.012*breath,
   .15*walk*sin(a-.39)-.15*twist*run*(1-reach)-.28*reach,
   .014*breath+.042*walk*cos(a-.44)-.018*(1-reach)
  )
  neck.rotation.x=-.10-.16*run
  head.rotation.set(
   -.085-.15*run+.018*sin(2*a)*move-.13*reach,
   .205*twist*run*(1-reach)-.16*walk*sin(a-.45)+.26*reach+.065*sin(clock*1.36)*(1-move),
   -.035+.06*reach
  )

  for(const [i,{s,clavicle,thigh,shin,ankle,toe,arm,elbow,hand}] of limbs.entries()){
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
   if(toe){
    let toePitch=-max(0,foot.pitch)*foot.toeFlatten
    const netPitch=foot.pitch+toePitch
    if(netPitch>0&&48*sin(netPitch)>foot.clearance){
     toePitch=asin(min(1,foot.clearance/48))-foot.pitch
    }
    toe.rotation.x=toePitch
   }

   flaps[i].rotation.x=-.04-max(0,forward)*.56-.02*move
   // Omuzlar karşı bacaktan güç alır; bıçaklı sağ kol biraz daha ağır ve uyluktan açıkta salınır.
   const swing=-s*sin(a-.19)*move
   const armAmp=s<0?.33:.45
   const armOut=s<0?.25:.20
   arm.rotation.set(
    .02+.22*run-(armAmp+.18*run)*swing+.045*walk*cos(2*a),
    -s*(.11+.12*walk*sin(a)),
    s*(armOut+.085*run+.04*swing-.035*walk)
   )
   elbow.rotation.x=-.26-.82*run-(s>0?.14:0)-.18*swing+.12*s*walk*cos(a-.5)
   hand.rotation.set(s<0?.74-.16*run+.11*walk*sin(a-.61):.06+.14*swing,s<0?-.34:0,s<0?-.06:0)
   if(clavicle){
    clavicle.rotation.set(0,-s*.06*swing,s*(.03+.03*walk*cos(a))-(s<0?.025:0))
   }
  }

  // Önlük alt eteği yerçekimine uyarak yumuşak sarkma yapar.
  if(hem){
   const avgFlap=(flaps[0].rotation.x+flaps[1].rotation.x)*.5
   const maxLift=max(-flaps[0].rotation.x,-flaps[1].rotation.x)
   hem.position.z=hemBindZ+maxLift*34
   hem.rotation.x=avgFlap*.42+.14*maxLift+.035*move*sin(2*a-.4)
  }

  const [right,left]=limbs
  function pose(bone,x,y,z){
   bone.quaternion.slerp(bend.setFromEuler(temp.set(x,y,z)),reach)
  }
  if(reach>0){
   if(left.clavicle)pose(left.clavicle,0,.16,.18)
   if(right.clavicle)pose(right.clavicle,0,-.08,-.08)
   pose(left.arm,-1.88,-.10,.28)
   pose(left.elbow,-.32,0,0)
   pose(left.hand,.21,-1.47,0)
   pose(right.arm,.38,.11,-.45)
   pose(right.elbow,-.63,0,0)
   pose(right.hand,.89,-.36,0)
  }

  if(ready>0){
   // Hazırlıkta sol kol dengede, sağ kol omuz üstüne-geriye kurulur;
   // savuruşta gövde+köprücük+kol+bilek bıçak keskin ağzını kesme hızına hizalar.
   const lead=smooth(attackTime,.56,.93)
   const wrist=smooth(attackTime,.70,1.02)
   function target(bone,x,y,z){
    bone.quaternion.slerp(bend.setFromEuler(temp.set(x,y,z)),ready)
   }
   target(spine,.12+.26*lead,-.28+.60*lead,.08-.18*lead)
   target(chest,.07+.15*lead,-.34+.68*lead,.08-.16*lead)
   target(head,-.11-.24*lead,.58-1.26*lead,-.08+.19*lead)
   if(right.clavicle)target(right.clavicle,0,-.20+.44*cut,-.24+.30*cut)
   if(left.clavicle)target(left.clavicle,0,.06-.14*lead,.06+.08*lead)
   target(right.arm,-.24-.90*cut,-.34+.56*cut,-1.92+2.40*cut)
   target(right.elbow,-.96+.72*cut,0,0)
   target(right.hand,.32+.66*cut,-.18+.44*cut,.55+.25*sin(PI*cut)-.77*wrist)
   // Sol kol kameraya uzanıp dikkati çalmaz; aşağı-yanda denge sağlar.
   target(left.arm,-.28+.62*lead,.12-.28*lead,.38+.14*lead)
   target(left.elbow,-.64-.28*lead,0,0)
   target(left.hand,.12+.06*lead,-.28+.13*lead,.10-.10*lead)
  }

  // Anahtarlık önlük sol kapağıyla birlikte öne-dışa açılarak kumaşa gömülmez.
  const flapL=max(0,-flaps[1].rotation.x)
  if(keyMount){
   keyMount.position.set(keyBind.x+flapL*16,keyBind.y,keyBind.z+flapL*42)
   keyMount.rotation.set(-flapL*.52,.18+flapL*.16,.10+flapL*.18)
  }
  keys.rotation.set(-.18-.14*run-.12*move*cos(a*2-.7)+flapL*.34,.42,.16+.16*sin(a-.65)*move)

  // Sol el parmakları: bekleme/yürüyüşte doğal nefes-adım hareketi, hamle/uzanmada gerilim.
  if(leftFingers?.length){
   const relax=1-max(reach,ready*.65)
   for(let k=0;k<leftFingers.length;k++){
    if(k<4){
     leftFingers[k].rotation.z=-relax*(.24+.06*k+.07*sin(clock*2.2+k*.45)+.08*move*sin(a-.35+k*.22))+reach*.14
    }else{
     leftFingers[k].rotation.z=relax*(.12+.04*sin(clock*2.2))-reach*.10
    }
   }
  }
 }

 const temp=hips.rotation.clone()
 reset()

 // Hamlenin ilk 0,65 saniyesi saldırı uyarısı. Önizleme kare hızından bağımsız.
 function attack(time){
  const t=MathUtils.clamp(time,-1.1,2)
  speed=brakeSpeed(t)
  phase=t>=1.96?0:(PHASE_AT_BRAKE+RUN_CADENCE*(min(t,.31)-.31)+10)%1
  clock=t+1.1
  update(0,speed,0,t)
 }

 return {reset,update,feet,attack}
}
