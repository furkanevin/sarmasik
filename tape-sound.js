// TV sesi uzaklıkla azalır. Son gecenin nefesi oyuncunun hemen yanındadır.
export function reel(ctx,master,pending){
 const live=new Set()
 let stopped=false
 function channel(to,volume=0){
  const gain=ctx.createGain()
  gain.gain.value=volume
  gain.connect(to)
  return gain
 }
 const tv=channel(master),own=channel(master)
 const glide=(node,v,time=.12)=>node.gain.setTargetAtTime(v,ctx.currentTime,time)
 function sample(name,to,volume,loop=false,rate=1,span=0){
  const gain=channel(to,volume)
  pending.get(name).then(buffer=>{
   if(stopped)return
   const src=ctx.createBufferSource()
   src.buffer=buffer;src.loop=loop;src.playbackRate.value=rate
   src.connect(gain)
   live.add(src)
   src.onended=()=>{live.delete(src);gain.disconnect()}
   src.start()
   if(span){
    gain.gain.setTargetAtTime(0,ctx.currentTime+span,.04)
    src.stop(ctx.currentTime+span+.25)
   }
  },()=>gain.disconnect())
  return gain
 }
 sample('kaset-motor',tv,.085,true)
 const tear=sample('kaset-parazit',tv,0,true)
 const deep=sample('kaset-derin',tv,0,true)
 return {
  level(v){glide(tv,v);glide(own,v>0?1:0)},
  mood(rip,dread,held){
   glide(tear,held?0:Math.min(.29,rip*.24))
   glide(deep,held?0:dread*.38,1.1)
  },
  step(close){sample('kaset-adim',tv,close?.27:.19,false,.96+Math.random()*.08)},
  breath(depth,near){sample('kaset-nefes',near?own:tv,depth*(near?.23:.32))},
  whisper(span){sample('whisper',tv,.2,true,1,span)},
  click(){sample('kaset-gecis',tv,.22)},
  shutter(){sample('kaset-perde',tv,.29)},
  stop(){
   stopped=true
   glide(tv,0,.06);glide(own,0,.06)
   for(const src of live)src.stop(ctx.currentTime+.5)
  }
 }
}
