import {reel} from './tape-sound.js'
// Vite embeds the recordings in the portable HTML as data URLs.
const urls=import.meta.glob('./fx/*.mp3',{eager:true,query:'?inline',import:'default'})
const bank=new Map()
// Kazançlar, kaydın en gür 100 ms'sinin ölçülen gürlüğünü rolünün hedefine getirir.
const levels={phone:.4,tape:.36,line:.28,button:.27,step:.24,pick:.29,tear:.33,hiss:.24,rustle:.23,fall:.4,
 // Darbeler: adımların yaklaşık dört katı, sıkıştırıcının eşiğine dayanmadan
 carpma:.8,'servis-vurus':.72,'vurus-1':1,'vurus-2':1.15,'tablo-dusus':.85,'cam-el':.88,'dolap-icinden':1.2,tepsi:.85,salter:.85,'kok-cigligi':1.2,
 // Kapılar, adımlar, eşya
 'kapi-ahsap':1.1,'kapi-ahsap-kapan':.6,'kapi-metal':.75,'kapi-metal-kapan':.52,top:.6,'kosu-bos':.85,'adim-ust':.5,'adim-su':.62,'adim-su2':.7,
 karyola:.8,'sarmasik-cekil':.55,'servis-kol':.85,otomat:.9,role:.55,cokus:.7,'cocuk-gulus':.5,'dolap-kapi':.65,'cekmece-kendi':.45,'tablo-gerilme':.5,
 'boru-inleme':.75,boyun:.6,'cam-tik':.65,'cam-kayma':.55,monitor:.7,'radyo-ara':.8,'pano-kapak':.45,'saat-tik':.4,'sarmasik-kipir':.7,kalp:.4,fener:.35,
 // Kulağın dibindekiler ve alttan gelenler
 'nefes-ense':.75,'fisilti-aile':.9,'cocuk-mirilti':.7,sessizlik:.5,uhultu:.18,'su-bosalma':.8,'su-sizinti':.5}
let ctx,master,ring,ambience

function play(key,volume,rate=1,pan=0,delay=0,out=master){
 const source=ctx.createBufferSource(),gain=ctx.createGain(),position=ctx.createStereoPanner()
 source.buffer=bank.get(key)
 source.loop=key==='room'
 source.playbackRate.value=rate
 gain.gain.value=volume
 position.pan.value=pan
 source.connect(gain).connect(position).connect(out)
 source.start(ctx.currentTime+delay)
 return source
}

function preload(){
 for(const [path,url] of Object.entries(urls)){
  const key=path.slice(5,-4)
  const ready=fetch(url).then(response=>response.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
  pending.set(key,ready)
  ready.then(buffer=>{
   bank.set(key,buffer)
   if(key==='room')play(key,.075,1,0,0,ambience)
  }).catch(error=>console.warn(path,error))
 }
}

const pending=new Map()
export function audio(active){
 if(!ctx){
  ctx=new AudioContext()
  master=ctx.createDynamicsCompressor()
  master.threshold.value=-6
  master.connect(ctx.destination)
  ambience=ctx.createGain();ambience.connect(master)
  preload()
 }
 if(active)ctx.resume()
 else ctx.suspend()
 // Oyun durunca yarım kalan söz de durur.
 for(const el of live)active?el.play().catch(()=>{}):el.pause()
}

export function foot(speed,stairs,side){
 const sample=(stairs?'stairs':'foot')+(side>0?'2':'')
 if(bank.has(sample))play(sample,(stairs?.43:.25)+Math.min(speed,4)*.03,.96+Math.random()*.08,side*.16)
}

let ringId=0
export function sfx(name){
 if(!ctx)return
 // Kaydı olmayan efektler sentezlenir.
 if(!urls['./fx/'+name+'.mp3'])return synth(name)
 if(name==='pick'||name==='phone'){ringId++;ring?.stop();ring=null}
 const id=ringId
 function start(){
  if(name==='phone'&&id!==ringId)return
  if(name==='tape'){
   // Preserve the five-note clue with the sampled music box.
   for(const [i,n] of [220,329.63,311.13,196,164.8].entries())play(name,levels.tape,n/330,0,i*.43)
   return
  }
  const source=play(name,levels[name]??.42)
  if(name==='phone')ring=source
 }
 if(bank.has(name))start()
 else pending.get(name)?.then(start,()=>{})
}

// ── Yeri olan sesler ───────────────────────────────────────────────────────────
// Kulaklar kameradadır. Dosyası olmayan ses sessizce geçer: çağıran ayrıca bakmaz.
const speech=import.meta.glob(['./voices/kaset-*.mp3','./voices/olay-*.mp3'],{eager:true,query:'?inline',import:'default'})
const V=['X','Y','Z']
export function listen(cam){
 if(!ctx)return
 const l=ctx.listener,m=cam.matrixWorld.elements,t=ctx.currentTime
 if(!l.positionX){l.setPosition(m[12],m[13],m[14]);l.setOrientation(-m[8],-m[9],-m[10],m[4],m[5],m[6]);return}
 V.forEach((k,i)=>{
  l['position'+k].setTargetAtTime(m[12+i],t,.02)
  l['forward'+k].setTargetAtTime(-m[8+i],t,.02);l['up'+k].setTargetAtTime(m[4+i],t,.02)
 })
}
// at: [x,y,z] ya da boş (kulağın içinde). muffle: duvarın arkası, Hz.
function route(at,{volume=.8,muffle=0,near=1.4,roll=1.15}={}){
 const gain=ctx.createGain();gain.gain.value=volume
 let tail=gain
 if(muffle){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=muffle;f.Q.value=.4;tail.connect(f);tail=f}
 if(at){
  const p=ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=near;p.rolloffFactor=roll
  V.forEach((k,i)=>{p['position'+k].value=at[i]});tail.connect(p);tail=p
  gain.move=to=>V.forEach((k,i)=>p['position'+k].setTargetAtTime(to[i],ctx.currentTime,.05))
 }
 tail.connect(master);return gain
}
const has=name=>!!ctx&&!!urls['./fx/'+name+'.mp3']
// Kayıttaki vuruşların saniyeleri, dalganın kendisinden ölçülür: hareket sese uyar, kayıt
// aynı adla yenilenirse kendiliğinden yeni vuruşlara geçer. Kayıt hazır değilse plan kullanılır.
const pulse=new Map()
export function beats(name,plan){
 const b=bank.get(name);if(!b)return plan
 if(!pulse.has(b)){
  const d=b.getChannelData(0),n=Math.round(b.sampleRate/100),raw=[]
  for(let i=0;i+n<=d.length;i+=n){let e=0;for(let j=i;j<i+n;j++)e+=d[j]*d[j];raw.push(Math.sqrt(e/n))}
  const env=raw.map((v,i)=>(v+(raw[i-1]??0)+(raw[i+1]??0))/3),top=Math.max(...env),out=[]
  let low=0
  env.forEach((v,i)=>{
   low=Math.min(low,v);const t=i/100
   if(v>.24*top&&v>low+.16*top&&(!out.length||t-out.at(-1)>.16)){out.push(t);low=v}
   else if(out.length&&t-out.at(-1)<.16)low=v
  })
  pulse.set(b,out)
 }
 const t=pulse.get(b);return t.length>=(plan?.length??1)?t:plan
}
export const heard=[]
export function at(name,pos,{rate=1,delay=0,...o}={}){
 if(import.meta.env.DEV){heard.push(name);if(heard.length>400)heard.shift()}
 if(!has(name)){
  // Kaydı olmayıp sentezlenen sesler de kendi yerinden gelir.
  if(!ctx||!loud[name])return false
  synth(name,route(pos,{...o,volume:.1*(o.volume??.5)/.5}));return true
 }
 const out=route(pos,{...o,volume:(o.volume??.8)*(levels[name]??.42)})
 const go=()=>{
  const s=ctx.createBufferSource();s.buffer=bank.get(name);s.playbackRate.value=rate
  s.connect(out);s.start(ctx.currentTime+delay)
 }
 if(bank.has(name))go();else pending.get(name)?.then(go,()=>{})
 // Kaynak yürüyorsa ses de onunla yürür.
 return {move:to=>out.move?.(to)}
}
// Sürekli ses. volume(0) sesi susturur ama döngüyü kaybetmez.
export function loop(name,pos,o={}){
 let gain,source,want=o.volume??0,dead=false;const level=levels[name]??.42
 function begin(){
  if(dead||gain||!bank.has(name))return
  gain=route(pos,{...o,volume:0});source=ctx.createBufferSource()
  source.buffer=bank.get(name);source.loop=true;source.connect(gain);source.start();set(want,.2)
 }
 function set(v,time=.25){
  want=v
  if(!gain){if(v>0&&has(name)){bank.has(name)?begin():pending.get(name)?.then(begin,()=>{})}return}
  gain.gain.setTargetAtTime(v*level,ctx.currentTime,time)
 }
 return {volume:set,get level(){return want},move:to=>gain?.move?.(to),
  stop(){dead=true;if(gain){gain.gain.setTargetAtTime(0,ctx.currentTime,.15);source.stop(ctx.currentTime+1)}}}
}
// Darbeden önceki sessizlik: ortam sesi çekilir, sonra ağır ağır döner.
let quiet=0
export function duck(seconds=2,depth=.08){
 if(!ctx)return
 const g=ambience.gain,t=ctx.currentTime
 quiet=Math.max(quiet,t+seconds)
 g.cancelScheduledValues(t);g.setTargetAtTime(depth,t,.18);g.setTargetAtTime(1,quiet,.9)
}
// Kayıtlı söz. Duraklatılabilir; konumu ve sesi oynarken değişir. Kayıt yoksa null.
const live=new Set()
export function voice(name,{pos,volume=.8,...o}={}){
 if(import.meta.env.DEV)heard.push(name)
 const url=speech['./voices/'+name+'.mp3']
 if(!url||!ctx)return null
 const el=new Audio(url),gain=route(pos,{volume,...o})
 ctx.createMediaElementSource(el).connect(gain)
 el.play().catch(()=>{})
 live.add(el);el.onended=el.onerror=()=>live.delete(el)
 return {el,name,get done(){return el.ended||!!el.error},
  volume(v){gain.gain.setTargetAtTime(v,ctx.currentTime,.06)},move:to=>gain.move?.(to),
  pause(){el.pause()},play(){if(el.paused&&!el.ended)el.play().catch(()=>{})},
  stop(){gain.gain.setTargetAtTime(0,ctx.currentTime,.05);live.delete(el);setTimeout(()=>{el.pause();gain.disconnect()},260)}}
}

// Kaydı olmayan efektler. Seviyeler kayıtlarla aynı duyulacak biçimde ölçüldü.
const loud={'kaset-tak':18.4,'kaset-sar':13.5,behind:4.6,arkasi:149.6,kol:231.7,portre:1.9,tirnak:512.9,whisper:25.4,linen:25.1,breath:33.5,gather:3.9}
let bus,noise,reverb
function synth(name,to){
 if(!bus){
  bus=ctx.createGain()
  bus.gain.value=.1
  bus.connect(master)
 noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 reverb=ctx.createConvolver()
 const impulse=ctx.createBuffer(2,ctx.sampleRate*1.7,ctx.sampleRate)
 for(let c=0;c<2;c++){
 const data=impulse.getChannelData(c)
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-7*i/data.length)
 }
 reverb.buffer=impulse;const wet=ctx.createGain();wet.gain.value=.32;reverb.connect(wet).connect(bus)
 }
 const now=ctx.currentTime,vol=loud[name]??1,dest=to??bus
 function burst(f,q,amp,len,delay=0,sweep=1,type='bandpass'){
  const src=ctx.createBufferSource(),filt=ctx.createBiquadFilter(),g=ctx.createGain(),t=now+delay
  src.buffer=noise;filt.type=type;filt.Q.value=q
  filt.frequency.setValueAtTime(f,t);filt.frequency.exponentialRampToValueAtTime(f*sweep,t+len)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp*vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len)
  src.connect(filt).connect(g);g.connect(dest);g.connect(reverb)
  src.start(t,Math.random());src.stop(t+len)
 }
 function tone(f,amp,len,delay=0,to=f,type='triangle'){
  const o=ctx.createOscillator(),g=ctx.createGain(),t=now+delay
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp*vol,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+len)
  o.connect(g);g.connect(dest);g.connect(reverb);o.start(t);o.stop(t+len)
 }
 if(name==='kaset'){const reelBus=ctx.createGain();reelBus.gain.value=2.8;reelBus.connect(bus);return reel(ctx,reelBus,noise,reverb)}
 if(name==='kaset-tak'){burst(700,2,.5,.09);burst(300,1.5,.55,.22,.16,.8,'lowpass');burst(1700,5,.4,.05,.52);burst(2600,1.2,.12,.9,.6,.7)}
 if(name==='kaset-sar'){burst(1500,3,.3,.85,0,2.2);tone(310,.1,.8,0,620,'sawtooth');burst(900,4,.4,.05,.82)}
 // Yankı salonundaki aile: anlaşılmayan fısıltı, etek hışırtısı, içe çekilen nefes.
 if(name==='whisper'){for(let i=0;i<9;i++)burst([1250,2300,3100,1800][i%4]+Math.random()*700,4,.07+.07*Math.random(),.08+.09*Math.random(),i*.12+Math.random()*.05,.86);burst(5600,.8,.03,1.1,0,.9,'highpass')}
 if(name==='linen'){for(let i=0;i<4;i++)burst(2100+Math.random()*900,.7,.05,.26,i*.15+Math.random()*.05,.6)}
 if(name==='breath'){for(let i=0;i<9;i++)burst(620+i*75,1.1,.11*Math.sin(Math.PI*(i+1)/10),.3,i*.1,1.2)}
 if(name==='gather'){for(let i=0;i<14;i++)burst(900+i*90,1.4,.012*i,.3,i*.05,1.1);tone(61,.2,1.9,.55,54,'sine')}
 if(name==='behind')for(let j=0;j<2;j++){tone(218,.13,.5,j*.56,214,'sine');tone(436,.045,.44,j*.56,431,'sine');burst(310,3,.05,.42,j*.56)}
 // Kilitli üst kapının arkası ve konsoldaki portre: alçak, kısa, yönü belirsiz sesler
 if(name==='arkasi'){burst(96,1.4,.6,.2,0,.8,'lowpass');burst(330,9,.1,.42,.16,.82);burst(230,14,.07,.36,.42,1.3)}
 if(name==='kol'){for(let i=0;i<4;i++)burst(620+i*70,16,.08,.4,i*.42,1.16);burst(2100,8,.03,.04,1.76)}
 if(name==='portre'){tone(61,.2,3.4,0,58,'sine');tone(64.5,.15,3.1,.2,59,'sine');burst(420,.7,.045,2.6,.3,.55)}
 if(name==='tirnak'){burst(1500,5,.13,.03);burst(420,4,.16,.06,.004)}
}
