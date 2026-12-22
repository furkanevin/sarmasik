import {reel} from './tape-sound.js'
// Vite embeds the recordings in the portable HTML as data URLs.
const urls=import.meta.glob('./fx/*.mp3',{eager:true,query:'?inline',import:'default'})
const bank=new Map()
const levels={phone:.4,tape:.36,line:.28,button:.27,step:.24,pick:.29,tear:.33,hiss:.24,rustle:.23,fall:.4}
let ctx,master,ring

function play(key,volume,rate=1,pan=0,delay=0){
 const source=ctx.createBufferSource(),gain=ctx.createGain(),position=ctx.createStereoPanner()
 source.buffer=bank.get(key)
 source.loop=key==='room'
 source.playbackRate.value=rate
 gain.gain.value=volume
 position.pan.value=pan
 source.connect(gain).connect(position).connect(master)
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
   if(key==='room')play(key,.075)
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
  preload()
 }
 if(active)ctx.resume()
 else ctx.suspend()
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

// Kaydı olmayan efektler. Seviyeler kayıtlarla aynı duyulacak biçimde ölçüldü.
const loud={'kaset-tak':18.4,'kaset-sar':13.5,behind:4.6,arkasi:149.6,kol:231.7,portre:1.9,tirnak:512.9,whisper:25.4,linen:25.1,breath:33.5,gather:3.9}
let bus,noise,reverb
function synth(name){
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
 const now=ctx.currentTime,vol=loud[name]??1
 function burst(f,q,amp,len,delay=0,sweep=1,type='bandpass'){
  const src=ctx.createBufferSource(),filt=ctx.createBiquadFilter(),g=ctx.createGain(),t=now+delay
  src.buffer=noise;filt.type=type;filt.Q.value=q
  filt.frequency.setValueAtTime(f,t);filt.frequency.exponentialRampToValueAtTime(f*sweep,t+len)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp*vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len)
  src.connect(filt).connect(g);g.connect(bus);g.connect(reverb)
  src.start(t,Math.random());src.stop(t+len)
 }
 function tone(f,amp,len,delay=0,to=f,type='triangle'){
  const o=ctx.createOscillator(),g=ctx.createGain(),t=now+delay
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp*vol,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+len)
  o.connect(g);g.connect(bus);g.connect(reverb);o.start(t);o.stop(t+len)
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
