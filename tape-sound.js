// Televizyonun sesi: motor, bandın yırtılması ve alçak ton; uzaklıkla azalır. Soluk sesi yoktur,
// gerilim sessizlikten gelir. Alçak ton dokuz saniyede bir kabarıp iniyordu ve döngüde nefes gibi
// duyuluyordu: çalmadan önce gürlüğü kayıt boyunca eşitlenir, yükselişini yalnız kaset belirler.
const even=new WeakSet()
export function steady(buffer){
 if(even.has(buffer))return
 even.add(buffer)
 const n=buffer.length,step=Math.round(buffer.sampleRate/8),k=Math.ceil(n/step),tracks=[]
 for(let c=0;c<buffer.numberOfChannels;c++)tracks.push(buffer.getChannelData(c))
 const loud=Array.from({length:k},(_,i)=>{
  let sum=0;const end=Math.min(n,(i+1)*step)
  for(const d of tracks)for(let j=i*step;j<end;j++)sum+=d[j]*d[j]
  return Math.sqrt(sum/((end-i*step)*tracks.length))
 }),mean=loud.reduce((a,b)=>a+b)/k,at=i=>loud[(i+k)%k]
 const gain=loud.map((_,i)=>Math.min(2,mean/((at(i-1)+2*at(i)+at(i+1))/4)))
 for(const d of tracks)for(let j=0;j<n;j++){const u=j/step-.5+k,i=Math.floor(u),f=u-i;d[j]*=gain[i%k]*(1-f)+gain[(i+1)%k]*f}
}
export function reel(ctx,master,pending){
 const live=new Set()
 let stopped=false
 function channel(to,volume=0){
  const gain=ctx.createGain()
  gain.gain.value=volume
  gain.connect(to)
  return gain
 }
 const tv=channel(master)
 const glide=(node,v,time=.12)=>node.gain.setTargetAtTime(v,ctx.currentTime,time)
 function sample(name,volume,loop=false,rate=1){
  const gain=channel(tv,volume)
  pending.get(name).then(buffer=>{
   if(stopped)return
   if(name==='kaset-derin')steady(buffer)
   const src=ctx.createBufferSource()
   src.buffer=buffer;src.loop=loop;src.playbackRate.value=rate
   src.connect(gain)
   live.add(src)
   src.onended=()=>{live.delete(src);gain.disconnect()}
   src.start()
  },()=>gain.disconnect())
  return gain
 }
 sample('kaset-motor',.085,true)
 const tear=sample('kaset-parazit',0,true)
 const deep=sample('kaset-derin',0,true)
 return {
  level(v){glide(tv,v)},
  // rip: görüntü yırtılınca kısa parazit; arada hiç yok. dread: 0'dan 1'e, kaset boyunca yalnız yükselir.
  mood(rip,dread,held){
   glide(tear,held||rip<.45?0:Math.min(.24,rip*.2),.04)
   glide(deep,held?0:dread*.38,held?.3:2.5)
  },
  step(close){sample('kaset-adim',close?.27:.19,false,.96+Math.random()*.08)},
  click(){sample('kaset-gecis',.22)},
  shutter(){sample('kaset-perde',.29)},
  stop(){
   stopped=true
   glide(tv,0,.06)
   for(const src of live)src.stop(ctx.currentTime+.5)
  }
 }
}
