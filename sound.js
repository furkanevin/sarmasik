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

// Interaction sounds, synthesised like the footsteps: filtered noise bursts and short tones.
export function sfx(name){
 if(!ctx)return
 const now=ctx.currentTime
 function burst(f,q,amp,len,delay=0,sweep=1,type='bandpass'){
  const src=ctx.createBufferSource(),filt=ctx.createBiquadFilter(),g=ctx.createGain(),t=now+delay
  src.buffer=noise;filt.type=type;filt.Q.value=q
  filt.frequency.setValueAtTime(f,t);filt.frequency.exponentialRampToValueAtTime(f*sweep,t+len)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len)
  src.connect(filt).connect(g);g.connect(master);g.connect(reverb)
  src.start(t,Math.random());src.stop(t+len)
 }
 if(name==='latch'){burst(2400,6,.5,.05);burst(900,4,.4,.09,.06)}
 if(name==='creak'){for(let i=0;i<5;i++)burst(380+i*35,18,.16,.32,.1+i*.24,1.35);burst(140,2,.25,.5,1.2)}
 if(name==='shut'){burst(120,1.5,.9,.35);burst(1800,5,.35,.05,.02)}
 if(name==='locked'){burst(700,3,.5,.12);burst(500,3,.45,.12,.16);for(let i=0;i<3;i++)burst(3200,9,.28,.04,.45+i*.22)}
 if(name==='drawer'){burst(260,1.2,.35,.42,0,1.4,'lowpass');burst(1300,4,.12,.38,.02,.8)}
 if(name==='page'){burst(5200,.8,.14,.22,0,.6,'highpass');burst(3000,1,.08,.18,.12)}
}
