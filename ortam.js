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

// Yataklar kayıttır (fx/yatak-*.mp3), kodla ses üretilmez. Her kaydın gürlüğü ölçülür, oyunda bed 0 dB'de -40, extra
// olduğu yerin iki metre yanında -42 dB civarı duyulur; g bunun üstüne odanın payıdır.
const BED=.010,EXTRA=.008
const SPEC={
 A:{bed:{kayit:'ahsap',g:1.1},extra:{name:'ruzgar',kayit:'sera',g:.8,pos:[0,1.4,4.9]}},
 B1:{bed:{kayit:'hali',g:1},extra:{name:'floresan',kayit:'floresan',g:1,pos:[-.3,2.53,-8.86]}},
 B2:{bed:{kayit:'ahsap',g:.8,hiz:.94},extra:{name:'floresan',kayit:'floresan',g:1.15,hiz:.97,pos:[-7.7,2.53,-8.86]}},
 B3:{bed:{kayit:'hali',g:1.1,hiz:.92},extra:{name:'glob',kayit:'floresan',g:.35,hiz:.7,pos:[-7.4,2.06,-16.26]}},
 B4:{bed:{kayit:'ahsap',g:1,hiz:.88},extra:{name:'pencere',kayit:'sera',g:1,pos:[-11,1.5,-23.66]}},
 B5:{bed:{kayit:'hali',g:1.1,hiz:.92},extra:{name:'glob',kayit:'floresan',g:.35,hiz:.7,pos:[0,2.06,-23.66]}},
 B6:{bed:{kayit:'ahsap',g:.8,hiz:.94},extra:{name:'floresan',kayit:'floresan',g:1.15,hiz:.97,pos:[7.4,2.53,-23.66]}},
 C:{bed:{kayit:'atolye',g:1.1},extra:{name:'besleme',kayit:'pompa',g:.6,pos:[10.86,2.1,-11.5]}},
 D:{bed:{kayit:'atolye',g:.8,hiz:1.08},extra:{name:'radyator',kayit:'floresan',g:.9,hiz:1.04,pos:[7.4,2.5,-1.4]}},
 E:{bed:{kayit:'sera',g:1.4},extra:{name:'hat',kayit:'pompa',g:.7,hiz:.9,pos:[0,1.4,-18.5]}},
 F:{bed:{kayit:'atolye',g:1,hiz:.9},extra:{name:'boru',kayit:'pompa',g:1.4,pos:[10.86,2.4,-16.3]}},
 U:{bed:{kayit:'cati',g:1.3},extra:{name:'fener',kayit:'ahsap',g:.6,hiz:1.1,pos:[LOFT_LAMP[0],FLOOR+LOFT_LAMP[1],LOFT_LAMP[2]]}}
}
const KAYIT=[...new Set(Object.values(SPEC).flatMap(s=>[s.bed.kayit,s.extra.kayit]))]
// Kaydın ortalama gürlüğü: yenisi başka seviyede gelse de oda aynı kısıklıkta kalır.
const olculen=new WeakMap()
function gurluk(buf){
 if(!olculen.has(buf)){const d=buf.getChannelData(0);let s=0,n=0;for(let i=0;i<d.length;i+=7){s+=d[i]*d[i];n++}olculen.set(buf,Math.sqrt(s/n)||1)}
 return olculen.get(buf)
}

export function ambience({sound,P,power,puzzle,layout,gardener}){
 const raw={},cond={},nodes={}
 for(const id of IDS){raw[id]=0;cond[id]=0}
 let ready=false,ctx=null,out=null
 let cur=P.room||'A',clock=0,next=randGap(),lastQuiet=false,lastGuarded=false
 let lastShot=null,shotCount=0
 const setGain=(n,v)=>{if(Math.abs(n.gain.value-v)>1e-6)n.gain.value=v}

 function panner(pos,model,near,roll){
  const p=ctx.createPanner()
  p.panningModel=model;p.distanceModel='inverse';p.refDistance=near;p.rolloffFactor=roll
  p.positionX.value=pos[0];p.positionY.value=pos[1];p.positionZ.value=pos[2]
  return p
 }

 function ensure(){
  if(ready)return true
  const io=sound.context?.()
  // Kayıtların hepsi çözülmeden başlamaz: oda oda, yarım bir ev duyulmasın.
  if(!io?.ctx||!io.out||KAYIT.some(k=>!sound.clip('yatak-'+k)))return false
  ctx=io.ctx;out=io.out
  const cal=(o,to)=>{
   const buf=sound.clip('yatak-'+o.kayit),s=ctx.createBufferSource(),g=ctx.createGain()
   s.buffer=buf;s.loop=true;s.playbackRate.value=o.hiz??1;g.gain.value=0;s.connect(g).connect(to)
   // Aynı kaydı kullanan odalar aynı yerden başlamaz.
   s.start(0,Math.random()*buf.duration);return [g,o.g/gurluk(buf)]
  }
  for(const id of IDS){
   const {bed,extra}=SPEC[id],[bg,b]=cal(bed,out),ep=panner(extra.pos,'equalpower',2.6,1);ep.connect(out)
   const [eg,e]=cal(extra,ep);nodes[id]={bg,eg,base:BED*b,exBase:EXTRA*e,exName:extra.name}
  }
  return ready=true
 }

 // ── Tekil sesler: kısa, kısık, Bahçıvan'ınkilerle karışmaz ──────────────────────
 const tik=(name,pos,volume,o)=>sound.at('tik-'+name,pos,{volume:volume*(.8+.4*Math.random()),rate:.93+.14*Math.random(),near:2,...o})
 const ahsap=(pos,muffle=0)=>tik('ahsap',pos,.3,{muffle}),sac=pos=>tik('sac',pos,.28),radyator=pos=>tik('radyator',pos,.3),damla=pos=>tik('damla',pos,.32)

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
  const wet=(puzzle?.state?.pressure??0)>0
  let kind='ahsap'
  if(id==='A'){
   if(Math.random()<.6){ahsap(spot('A',.8));kind='ahsap'}
   else{ahsap([Math.random()<.5?-.7:.7,1.45,4.85],1400);kind='kapi-ahsap'}
  }else if(FLUO.has(id)){
   ahsap(spot(id,1.1));kind='ahsap'
  }else if(GLOB.has(id)){
   ahsap(spot(id,.9),900);kind='ahsap-hali'
  }else if(id==='B4'){
   const roll=Math.random()
   // Camı tıklatan ses yalnız olaylarındır (events.js, cam-tik).
   if(roll<.7){sound.at('sarmasik-kipir',[-10.85,1.4,-23.66],{volume:.16,rate:.88+.14*Math.random(),muffle:1100,near:2});kind='sarmasik-kipir'}
   else{ahsap(spot('B4',1.0));kind='ahsap'}
  }else if(id==='C'){
   if(Math.random()<.68){
    const r=ROOMS.C;sac([r.x[0]+1.1+Math.random()*5,2.95,r.z[0]+1.1+Math.random()*5]);kind='sac-tik'
   }else{
    sound.at('boru-inleme',[5.1,2.75,-8.9],{volume:.15,rate:.9+.14*Math.random(),muffle:1150,near:2.2});kind='boru-inleme'
   }
  }else if(id==='D'){
   radyator([9.85,.65,-2.98]);kind='radyator'
  }else if(id==='E'){
   {
    const [rx,rz]=pick(ROOTS)
    sound.at('sarmasik-kipir',[rx,1.5,rz],{volume:.18,rate:.88+.16*Math.random(),muffle:1600,near:2.2});kind='sarmasik-kipir'
   }
  }else if(id==='F'){
   if(wet&&Math.random()<.28){
    sound.at('boru-inleme',[10.8,2.4,-16.3],{volume:.13,rate:.92+.12*Math.random(),muffle:950,near:2.2});kind='boru-inleme'
   }else{
    damla(pick([[7.46,.08,-18.0],[7.46,.08,-14.7],[4.35,.1,-13.2]]));kind='damla'
   }
  }else if(id==='U'){
   ahsap([-1.8,FLOOR+2.25,-7.2],1600);kind='cati-ahsap'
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
