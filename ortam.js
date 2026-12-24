import {ROOMS,ROOTS} from './layout.js'
import {FLOOR,ROOM as LOFT,LAMP as LOFT_LAMP} from './loft.js'

// Her odanın kendi alçak ses yatağı (-38 dB civarı) ve seyrek, konumlu tekil sesleri.
// Nefese, solumaya ya da fısıltıya benzeyen hiçbir şey yok: rüzgâr dahil hiçbir yatak
// periyodik kabarıp inme (LFO) yapmaz. Geçişler ve zamanlayıcılar oyun saati (dt) ile yürür.
const IDS=[...Object.keys(ROOMS),'U']
const FADE=2,PWR_FADE=.35,WET_FADE=.6
const FLUO=new Set(['B1','B2','B6']),GLOB=new Set(['B3','B5'])
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const smooth=t=>t*t*(3-2*t)
const move=(v,to,step)=>to>v?Math.min(to,v+step):Math.max(to,v-step)
const pick=a=>a[Math.floor(Math.random()*a.length)]
const randGap=()=>25+Math.random()*45

// Her oda için ana yatak (pembe gürültü filtresi) ve ikincil/koşullu katman.
// Düzeyler -12 dBFS RMS pembe gürültü ve 0 dBFS osilatör tabanına göre -38 dB civarına ayarlıdır.
const SPEC={
 A:{bed:{type:'lowpass',f:260,q:.6,g:.065},extra:{name:'ruzgar',kind:'noise',type:'bandpass',f:230,q:1.6,g:.085,pos:[0,1.4,4.9]}},
 B1:{bed:{type:'bandpass',f:320,q:.7,g:.045},extra:{name:'floresan',kind:'fluo',bright:false,f:760,g:.011,pos:[-.3,2.53,-8.86]}},
 B2:{bed:{type:'bandpass',f:290,q:.8,g:.05},extra:{name:'floresan',kind:'fluo',bright:true,f:820,g:.013,pos:[-7.7,2.53,-8.86]}},
 B3:{bed:{type:'lowpass',f:190,q:.5,g:.055},extra:{name:'glob',kind:'glob',f:170,g:.008,pos:[-7.4,2.06,-16.26]}},
 B4:{bed:{type:'lowpass',f:240,q:.6,g:.05},extra:{name:'pencere',kind:'noise',type:'bandpass',f:380,q:1.1,g:.075,pos:[-11,1.5,-23.66]}},
 B5:{bed:{type:'lowpass',f:190,q:.5,g:.055},extra:{name:'glob',kind:'glob',f:170,g:.008,pos:[0,2.06,-23.66]}},
 B6:{bed:{type:'bandpass',f:285,q:.8,g:.05},extra:{name:'floresan',kind:'fluo',bright:true,f:820,g:.013,pos:[7.4,2.53,-23.66]}},
 C:{bed:{type:'bandpass',f:360,q:.7,g:.06},extra:{name:'besleme',kind:'noise',type:'bandpass',f:520,q:1.8,g:.045,pos:[10.86,2.1,-11.5]}},
 D:{bed:{type:'bandpass',f:460,q:.85,g:.055},extra:{name:'radyator',kind:'noise',type:'bandpass',f:260,q:1.5,g:.055,pos:[9.85,.85,-2.98]}},
 E:{bed:{type:'bandpass',f:340,q:1.15,g:.095},extra:{name:'hat',kind:'noise',type:'bandpass',f:185,q:1.9,g:.085,pos:[0,1.4,-18.5]}},
 F:{bed:{type:'lowpass',f:170,q:.6,g:.06},extra:{name:'boru',kind:'noise',type:'bandpass',f:440,q:1.4,g:.095,pos:[10.86,2.4,-16.3]}},
 U:{bed:{type:'bandpass',f:235,q:1.25,g:.085},extra:{name:'fener',kind:'noise',type:'bandpass',f:1350,q:1.5,g:.045,pos:[LOFT_LAMP[0],FLOOR+LOFT_LAMP[1],LOFT_LAMP[2]]}}
}

// Düz, periyotsuz pembe gürültü (11 sn: döngüde ritim/nefes hissi oluşmaz) ve kısa beyaz gürültü.
function makeNoise(ctx,sec,pink){
 const n=Math.round(ctx.sampleRate*sec),buf=ctx.createBuffer(1,n,ctx.sampleRate),d=buf.getChannelData(0)
 let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0,sum=0
 for(let i=0;i<n;i++){
  const w=Math.random()*2-1
  let v=w
  if(pink){
   b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852
   b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898
   v=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11;b6=w*.115926
  }
  d[i]=v;sum+=v*v
 }
 // Döngü ek yerini yumuşat: baş ve son tıkırtısız birleşsin.
 const fade=Math.min(Math.round(ctx.sampleRate*.4),n>>3)
 for(let i=0;i<fade;i++){const k=i/fade;d[i]=d[i]*k+d[n-fade+i]*(1-k)}
 const rms=Math.sqrt(sum/n)||1,scale=.25/rms
 for(let i=0;i<n;i++)d[i]*=scale
 return buf
}

// 100 Hz balast harmonikleri (100, 200, 300, 500 Hz) ve 50 Hz sıcak glob uğultusu.
function makeWave(ctx,harms){
 const real=new Float32Array(harms.length),imag=new Float32Array(harms.length)
 for(let i=0;i<harms.length;i++)imag[i]=harms[i]
 return ctx.createPeriodicWave(real,imag)
}

export function ambience({sound,P,power,puzzle,layout,gardener}){
 const raw={},cond={},nodes={}
 for(const id of IDS){raw[id]=0;cond[id]=0}
 let ready=false,ctx=null,out=null,white=null
 let cur=P.room||'A',clock=0,next=randGap(),lastQuiet=false,lastGuarded=false
 let lastShot=null,shotCount=0
 const setGain=(n,v)=>{if(Math.abs(n.gain.value-v)>1e-6)n.gain.value=v}

 function panner(pos,model='equalpower',near=2.6,roll=1.05){
  const p=ctx.createPanner()
  p.panningModel=model;p.distanceModel='inverse';p.refDistance=near;p.rolloffFactor=roll
  p.positionX.value=pos[0];p.positionY.value=pos[1];p.positionZ.value=pos[2]
  return p
 }

 function ensure(){
  if(ready)return true
  const io=sound.context?.()
  if(!io?.ctx||!io.out)return false
  ctx=io.ctx;out=io.out
  const pink=makeNoise(ctx,11,true)
  white=makeNoise(ctx,1.5,false)
  const pinkSrc=ctx.createBufferSource();pinkSrc.buffer=pink;pinkSrc.loop=true;pinkSrc.start()
  // Paylaşımlı osilatörler: 100 Hz balast (modern ve eski) ile 50 Hz sıcak glob.
  const osc=(freq,harms)=>{const o=ctx.createOscillator();o.frequency.value=freq;o.setPeriodicWave(makeWave(ctx,harms));o.start();return o}
  const fluoClean=osc(100,[0,1,.42,.26,.08,.12])
  const fluoOld=osc(100,[0,1,.58,.46,.14,.22])
  const globOsc=osc(50,[0,1,.32,.06])

  for(const id of IDS){
   const sp=SPEC[id]
   const bf=ctx.createBiquadFilter();bf.type=sp.bed.type;bf.frequency.value=sp.bed.f;bf.Q.value=sp.bed.q
   const bg=ctx.createGain();bg.gain.value=0
   pinkSrc.connect(bf).connect(bg).connect(out)

   const ex=sp.extra
   const ef=ctx.createBiquadFilter()
   const eg=ctx.createGain();eg.gain.value=0
   const ep=panner(ex.pos,ex.kind==='fluo'?'HRTF':'equalpower',ex.kind==='fluo'?3.2:2.6,ex.kind==='fluo'?1.15:1.0)
   if(ex.kind==='fluo'){
    ef.type='lowpass';ef.frequency.value=ex.f;ef.Q.value=.5
    ;(ex.bright?fluoOld:fluoClean).connect(ef).connect(eg).connect(ep).connect(out)
   }else if(ex.kind==='glob'){
    ef.type='lowpass';ef.frequency.value=ex.f;ef.Q.value=.5
    globOsc.connect(ef).connect(eg).connect(ep).connect(out)
   }else{
    ef.type=ex.type;ef.frequency.value=ex.f;ef.Q.value=ex.q
    pinkSrc.connect(ef).connect(eg).connect(ep).connect(out)
   }
   nodes[id]={bg,eg,base:sp.bed.g,exBase:ex.g,exName:ex.name}
  }
  ready=true
  return true
 }

 // ── Tekil ses sentezi (kısa, kısık, Bahçıvan sesleriyle karışmaz) ──────────────
 function routeShot(pos,muffle=0){
  const p=panner(pos,'HRTF',2.0,1.15),f=muffle?ctx.createBiquadFilter():null
  if(f){f.type='lowpass';f.frequency.value=muffle;f.Q.value=.5;f.connect(p)}
  p.connect(out)
  let live=0
  return {to:f??p,hold(){live++},drop(){if(--live<=0){f?.disconnect();p.disconnect()}}}
 }
 function burst(r,t,freq,q,dur,vol){
  r.hold()
  const s=ctx.createBufferSource();s.buffer=white
  const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=q
  const g=ctx.createGain();g.gain.setValueAtTime(1e-4,t);g.gain.linearRampToValueAtTime(vol,t+.003);g.gain.exponentialRampToValueAtTime(1e-4,t+dur)
  s.connect(f).connect(g).connect(r.to);s.start(t,Math.random()*.9,dur+.02)
  s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();r.drop()}
 }
 function ping(r,t,f0,f1,dur,vol,type='sine'){
  r.hold()
  const o=ctx.createOscillator(),g=ctx.createGain()
  o.type=type;o.frequency.setValueAtTime(f0,t)
  if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+dur)
  g.gain.setValueAtTime(1e-4,t);g.gain.linearRampToValueAtTime(vol,t+.0025);g.gain.exponentialRampToValueAtTime(1e-4,t+dur)
  o.connect(g).connect(r.to);o.start(t);o.stop(t+dur+.015)
  o.onended=()=>{o.disconnect();g.disconnect();r.drop()}
 }
 function synthWood(pos,muffle=0){
  const r=routeShot(pos,muffle),t=ctx.currentTime+.01
  const f=180+Math.random()*90
  ping(r,t,f,f*.74,.038,.032,'triangle');burst(r,t,480+Math.random()*240,2.8,.024,.045)
  if(Math.random()<.45)burst(r,t+.036,620,3.2,.016,.024)
 }
 function synthBallast(pos){
  const r=routeShot(pos),t=ctx.currentTime+.01
  burst(r,t,1900+Math.random()*400,4,.014,.032);ping(r,t,100,100,.028,.018)
 }
 function synthTin(pos){
  const r=routeShot(pos),t=ctx.currentTime+.01
  const b=1650+Math.random()*550
  ping(r,t,b,b*.98,.024,.026);ping(r,t,b*1.76,b*1.72,.018,.015);burst(r,t,3200,3.5,.01,.025)
 }
 function synthRad(pos){
  const r=routeShot(pos),t=ctx.currentTime+.01
  const strike=(at,k)=>{
   ping(r,at,920+Math.random()*140,890,.03,.028*k)
   ping(r,at,2260+Math.random()*220,2180,.022,.018*k)
   burst(r,at,3400,4.5,.012,.024*k)
  }
  strike(t,1)
  if(Math.random()<.55)strike(t+.19+Math.random()*.11,.55)
 }
 function synthDrip(pos){
  const r=routeShot(pos),t=ctx.currentTime+.01
  const f0=880+Math.random()*360
  ping(r,t,f0,f0*1.78,.032,.042)
 }
 function synthLantern(pos){
  const r=routeShot(pos),t=ctx.currentTime+.01
  ping(r,t,2750+Math.random()*350,2680,.018,.02);ping(r,t,4350,4250,.012,.012)
 }

 // Oyuncunun arkasından (oda sınırları içinde) ya da gerçek bir köşeden konum seç.
 function behind(id,y=1.1){
  const r=id==='U'?LOFT:ROOMS[id],d=1.8+Math.random()*1.1
  const x=clamp(P.x+Math.sin(P.yaw)*d,r.x[0]+.35,r.x[1]-.35)
  const z=clamp(P.z+Math.cos(P.yaw)*d,r.z[0]+.35,r.z[1]-.35)
  return [x,id==='U'?FLOOR+y:y,z]
 }
 function corner(id,y=1.2){
  const r=id==='U'?LOFT:ROOMS[id]
  const x=Math.random()<.5?r.x[0]+.45:r.x[1]-.45
  const z=Math.random()<.5?r.z[0]+.45:r.z[1]-.45
  return [x,id==='U'?FLOOR+y:y,z]
 }
 const spot=(id,y)=>Math.random()<.5?behind(id,y):corner(id,y)

 function fireShot(id){
  const lit=FLUO.has(id)||GLOB.has(id)?(power.at(id)??0)>=.5:false
  const wet=(puzzle?.state?.pressure??0)>0
  let kind='ahsap'
  if(id==='A'){
   if(Math.random()<.6){synthWood(spot('A',.8));kind='ahsap'}
   else{synthWood([Math.random()<.5?-.7:.7,1.45,4.85],1400);kind='kapi-ahsap'}
  }else if(FLUO.has(id)){
   if(lit&&Math.random()<.55){synthBallast(SPEC[id].extra.pos);kind='balast'}
   else{synthWood(spot(id,1.1));kind='ahsap'}
  }else if(GLOB.has(id)){
   synthWood(spot(id,.9),900);kind='ahsap-hali'
  }else if(id==='B4'){
   const roll=Math.random()
   if(roll<.45){sound.at('cam-tik',[-10.9,1.55,-23.66],{volume:.18,rate:.85+.12*Math.random(),muffle:1400,near:2});kind='cam-tik'}
   else if(roll<.8){sound.at('sarmasik-kipir',[-10.85,1.4,-23.66],{volume:.16,rate:.88+.14*Math.random(),muffle:1100,near:2});kind='sarmasik-kipir'}
   else{synthWood(spot('B4',1.0));kind='ahsap'}
  }else if(id==='C'){
   if(Math.random()<.68){
    const r=ROOMS.C;synthTin([r.x[0]+1.1+Math.random()*5,2.95,r.z[0]+1.1+Math.random()*5]);kind='sac-tik'
   }else{
    sound.at('boru-inleme',[5.1,2.75,-8.9],{volume:.15,rate:.9+.14*Math.random(),muffle:1150,near:2.2});kind='boru-inleme'
   }
  }else if(id==='D'){
   synthRad([9.85,.65,-2.98]);kind='radyator'
  }else if(id==='E'){
   if(Math.random()<.72){
    const [rx,rz]=pick(ROOTS)
    sound.at('sarmasik-kipir',[rx,1.5,rz],{volume:.18,rate:.88+.16*Math.random(),muffle:1600,near:2.2});kind='sarmasik-kipir'
   }else{
    const p=Math.random()<.5?[-3.55,2.35,-16.26]:[0,2.35,-19.8]
    sound.at('cam-tik',p,{volume:.14,rate:.9+.12*Math.random(),muffle:1500,near:2.4});kind='cam-tik'
   }
  }else if(id==='F'){
   if(wet&&Math.random()<.28){
    sound.at('boru-inleme',[10.8,2.4,-16.3],{volume:.13,rate:.92+.12*Math.random(),muffle:950,near:2.2});kind='boru-inleme'
   }else{
    synthDrip(pick([[7.46,.08,-18.0],[7.46,.08,-14.7],[4.35,.1,-13.2]]));kind='damla'
   }
  }else if(id==='U'){
   if(Math.random()<.6){synthWood([-1.8,FLOOR+2.25,-7.2],1600);kind='cati-ahsap'}
   else{synthLantern(SPEC.U.extra.pos);kind='fener-tik'}
  }
  const gap=randGap()
  lastShot={room:id,kind,at:+clock.toFixed(2),gap:+gap.toFixed(2)}
  shotCount++
  return gap
 }

 function extraWant(id){
  if(FLUO.has(id)||GLOB.has(id))return (power.at(id)??0)>=.5?1:0
  if(id==='E'||id==='F')return (puzzle?.state?.pressure??0)>0?1:0
  if(id==='C')return (puzzle?.state?.pressure??0)>0&&!!puzzle?.state?.feed?1:0
  return 1
 }

 function update(dt,{quiet=false,gardener:g}={}){
  if(!dt)return
  if(!ensure())return
  clock+=dt
  const id=SPEC[P.room]?P.room:'A'
  cur=id;lastQuiet=quiet
  const guard=!!(g??gardener)?.home
  lastGuarded=guard
  const step=dt/FADE,pStep=dt/PWR_FADE,wStep=dt/WET_FADE
  for(const k of IDS){
   const want=!quiet&&k===id?1:0
   raw[k]=move(raw[k],want,step)
   const cw=extraWant(k)
   cond[k]=move(cond[k],cw,FLUO.has(k)||GLOB.has(k)?pStep:wStep)
   const w=smooth(raw[k]),n=nodes[k]
   setGain(n.bg,w*n.base)
   setGain(n.eg,w*cond[k]*n.exBase)
  }
  if(!quiet&&!guard){
   next-=dt
   if(next<=0)next=fireShot(id)
  }
 }

 const beds=()=>{
  const out={}
  for(const id of IDS){
   const n=nodes[id]
   out[id]={
    mix:+smooth(raw[id]).toFixed(4),
    gain:n?+n.bg.gain.value.toFixed(6):0,
    extra:n?n.exName:SPEC[id].extra.name,
    extraMix:+cond[id].toFixed(4),
    extraGain:n?+n.eg.gain.value.toFixed(6):0
   }
  }
  return out
 }

 const api={
  update,
  get room(){return cur},
  get time(){return +clock.toFixed(3)},
  get next(){return +next.toFixed(3)},
  get last(){return lastShot},
  get count(){return shotCount},
  get active(){
   const list={}
   for(const id of IDS){
    const n=nodes[id];if(!n)continue
    const bg=n.bg.gain.value,eg=n.eg.gain.value
    if(bg>1e-5||eg>1e-5)list[id]={gain:+bg.toFixed(6),[n.exName]:+eg.toFixed(6)}
   }
   return list
  },
  get state(){return {room:cur,time:+clock.toFixed(3),next:+next.toFixed(3),quiet:lastQuiet,guarded:lastGuarded,beds:beds()}}
 }
 if(import.meta.env.DEV)window.ortam=api
 return api
}
