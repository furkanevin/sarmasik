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
