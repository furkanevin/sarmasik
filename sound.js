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
 function tone(f,amp,len,delay=0,to=f,type='triangle'){
  const o=ctx.createOscillator(),g=ctx.createGain(),t=now+delay
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+len)
  o.connect(g);g.connect(master);g.connect(reverb);o.start(t);o.stop(t+len)
 }
 if(name==='phone')for(let j=0;j<2;j++){
  tone(436,.31,.46,j*.49,441,'sine');tone(499,.21,.44,j*.49,491,'sine')
 }
 if(name==='tape'){
  burst(1190,.7,.16,2.15)
  for(const [i,n] of [220,329.63,311.13,196,164.8].entries())tone(n,.21,1.28,i*.43,n*.984,'sine')
 }
 if(name==='line'){burst(2200,.56,.26,.28);tone(421,.14,.45,0,416,'sine')}
 if(name==='button'){burst(3000,5,.3,.03);tone(820,.12,.06)}
 if(name==='step'){burst(2600,6,.35,.04);tone(1240,.1,.12,.03,1300)}
 if(name==='reject'){burst(160,1.5,.5,.18);tone(110,.18,.25,0,80,'sawtooth')}
 if(name==='open'){for(let i=0;i<3;i++)burst(2200+i*300,6,.3,.05,i*.08);burst(400,2,.4,.3,.3)}
 if(name==='rustle'){for(let i=0;i<6;i++)burst(2800+Math.random()*1500,1.5,.12,.12,i*.1)}
 if(name==='snip'){burst(5200,4,.5,.04);burst(1900,3,.3,.08,.02)}
 if(name==='tear'){for(let i=0;i<10;i++)burst(1800+Math.random()*2400,1.2,.25,.16,i*.05);burst(110,1,.9,.6,.45)}
 if(name==='valve'){for(let i=0;i<4;i++)burst(900+i*80,14,.16,.22,i*.18,1.2)}
 if(name==='spray'){burst(3000,.6,.7,1.4,0,.7,'highpass');burst(600,1,.4,1.2,.1)}
 if(name==='drain'){burst(400,.8,.5,3.5,0,.5,'lowpass');burst(1500,1,.15,3,.2,.6)}
 if(name==='hiss'){burst(6000,.7,.18,.9,0,.8,'highpass')}
 // Yankı salonundaki aile: anlaşılmayan fısıltı, etek hışırtısı, içe çekilen nefes.
 if(name==='whisper'){for(let i=0;i<9;i++)burst([1250,2300,3100,1800][i%4]+Math.random()*700,4,.07+.07*Math.random(),.08+.09*Math.random(),i*.12+Math.random()*.05,.86);burst(5600,.8,.03,1.1,0,.9,'highpass')}
 if(name==='linen'){for(let i=0;i<4;i++)burst(2100+Math.random()*900,.7,.05,.26,i*.15+Math.random()*.05,.6)}
 if(name==='breath'){for(let i=0;i<9;i++)burst(620+i*75,1.1,.11*Math.sin(Math.PI*(i+1)/10),.3,i*.1,1.2)}
 if(name==='gather'){for(let i=0;i<14;i++)burst(900+i*90,1.4,.012*i,.3,i*.05,1.1);tone(61,.2,1.9,.55,54,'sine')}
 if(name==='wire'){tone(420,.3,1.4,0,90,'sawtooth');burst(3500,8,.3,.06)}
 // Kapının arkasında, duvardan süzülmüş telefon zili.
 if(name==='behind')for(let j=0;j<2;j++){tone(218,.13,.5,j*.56,214,'sine');tone(436,.045,.44,j*.56,431,'sine');burst(310,3,.05,.42,j*.56)}
 if(name==='fall'){burst(140,1,1,.7);for(let i=0;i<6;i++)burst(2000+Math.random()*2000,1.2,.2,.14,.05+i*.07)}
 if(name==='pin'){burst(4200,10,.3,.05);tone(1500,.08,.1,.01,1700)}
 if(name==='pick'){burst(1400,2,.3,.1);burst(300,2,.25,.12,.05)}
 if(name==='latch'){burst(2400,6,.5,.05);burst(900,4,.4,.09,.06)}
 if(name==='creak'){for(let i=0;i<5;i++)burst(380+i*35,18,.16,.32,.1+i*.24,1.35);burst(140,2,.25,.5,1.2)}
 if(name==='shut'){burst(120,1.5,.9,.35);burst(1800,5,.35,.05,.02)}
 if(name==='locked'){burst(700,3,.5,.12);burst(500,3,.45,.12,.16);for(let i=0;i<3;i++)burst(3200,9,.28,.04,.45+i*.22)}
 if(name==='drawer'){burst(260,1.2,.35,.42,0,1.4,'lowpass');burst(1300,4,.12,.38,.02,.8)}
 if(name==='page'){burst(5200,.8,.14,.22,0,.6,'highpass');burst(3000,1,.08,.18,.12)}
}
