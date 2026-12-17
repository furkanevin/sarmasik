// Short filtered noise transients and resonances for timber, cloth and room tone.
let ctx,master,noise,reverb
export function audio(active){
 if(!ctx){
 ctx=new AudioContext()
 // Kept very low until the real sound pass; was .33.
 master=ctx.createGain();master.gain.value=.025;master.connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 reverb=ctx.createConvolver()
 const impulse=ctx.createBuffer(2,ctx.sampleRate*1.7,ctx.sampleRate)
 for(let c=0;c<2;c++){
 const data=impulse.getChannelData(c)
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-7*i/data.length)
 }
 reverb.buffer=impulse;const wet=ctx.createGain();wet.gain.value=.32;reverb.connect(wet).connect(master)
 for(const [freq,amp] of [[74,.28],[260,.047],[1160,.009]]){
 const src=ctx.createBufferSource();src.buffer=noise;src.loop=true;src.playbackRate.value=.63+Math.random()*.35
 const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=2
 const g=ctx.createGain();g.gain.value=amp
 src.connect(f).connect(g).connect(master);src.start()
 }
 for(const freq of [49,49.16,99.7]){
 const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=freq;g.gain.value=.013
 o.connect(g).connect(master);o.start()
 }
 }
 if(active)ctx.resume();else ctx.suspend()
}
export function foot(speed,stairs,side){
 if(!ctx)return
 const now=ctx.currentTime,r=.91+Math.random()*.19
 function hit(f,amp,len,delay,tone=false){
 const src=tone?ctx.createOscillator():ctx.createBufferSource()
 const filt=ctx.createBiquadFilter(),g=ctx.createGain(),pan=ctx.createStereoPanner(),t=now+delay
 pan.pan.value=side*.18
 if(tone){src.frequency.setValueAtTime(f*r,t);src.frequency.exponentialRampToValueAtTime(f*r*.71,t+len)}
 else src.buffer=noise
 filt.type='lowpass';filt.frequency.value=f*r*1.35
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp*(.67+speed*.16),t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 src.connect(filt).connect(g).connect(pan);pan.connect(master);pan.connect(reverb)
 src.start(t,tone?0:Math.random());src.stop(t+len)
 }
 hit(165,.91,.26,0);hit(102,.162,.19,0,true);hit(960,.145,.14,.013);hit(435,.29,.19,.076);hit(4200,.022,.19,.062)
 if(stairs||Math.random()<.19)hit(318,.023,.47,.073,true)
}
