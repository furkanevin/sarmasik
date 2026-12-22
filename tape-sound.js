// Kasetin sesi: bant uğultusu, nefes, adım ve çok alçak bir ton. Diğer sesler gibi süzülmüş
// gürültüden kurulur. Her şey tek çıkışta toplanır; seviye oyuncunun televizyona uzaklığıdır.
// Son gecenin nefesi bu çıkışa bağlı değildir: televizyondan uzaklaşmak onu kısmaz.
export function reel(ctx,master,noise,reverb){
 const out=ctx.createGain(),own=ctx.createGain(),live=[]
 out.gain.value=0;out.connect(master)
 own.gain.value=0;own.connect(master);own.connect(reverb)
 function loop(node,gain,filter){
  const g=ctx.createGain();g.gain.value=gain
  if(filter){
   const f=ctx.createBiquadFilter();f.type=filter[0];f.frequency.value=filter[1];f.Q.value=filter[2]
   node.connect(f).connect(g)
  }else node.connect(g)
  g.connect(out);node.start(0);live.push(node);return g
 }
 const hiss=()=>{const s=ctx.createBufferSource();s.buffer=noise;s.loop=true;s.playbackRate.value=.8+Math.random()*.3;return s}
 const tone=(f,type='sine')=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=f;return o}
 loop(hiss(),.12,['bandpass',5200,.5])
 loop(hiss(),.15,['lowpass',210,.7])
 loop(tone(100,'triangle'),.03)
 // Kafa tamburunun 25 devirlik uğultusu
 loop(tone(25,'sawtooth'),.045,['lowpass',340,1])
 const tear=loop(hiss(),0,['highpass',1700,.6])
 const deep=[loop(tone(36.7),0),loop(tone(38.9),0),loop(tone(55.4,'triangle'),0)]
 function puff(to,type,f0,f1,q,amp,len,delay=0,attack=.4){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime+delay
  s.buffer=noise;f.type=type;f.Q.value=q
  f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+len)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+len*attack);g.gain.exponentialRampToValueAtTime(.0001,t+len)
  s.connect(f).connect(g).connect(to);s.start(t,Math.random()*1.4);s.stop(t+len+.02)
 }
 const glide=(p,v,k=.12)=>p.setTargetAtTime(v,ctx.currentTime,k)
 return {
  level(v){glide(out.gain,v);glide(own.gain,v>0?1:0)},
  mood(rip,dread,held){
   glide(tear.gain,held?0:Math.min(.55,rip*.42))
   deep.forEach((g,i)=>glide(g.gain,held?0:dread*[.5,.44,.13][i],1.1))
  },
  step(close){
   puff(out,'lowpass',230,120,.8,close?3:1.9,.24,0,.05);puff(out,'bandpass',900,520,1.1,close?.55:.34,.12,.03,.1)
  },
  breath(depth,near){
   const to=near?own:out,a=near?.36:.5
   puff(to,'bandpass',620,1150,1.5,a*depth,1.05);puff(to,'bandpass',900,430,1.2,a*1.25*depth,1.35,1.2,.22)
  },
  // Sözü seçilmeyen fısıltı; ne dendiği altyazıda.
  whisper(span){
   for(let t=0;t<span;t+=.13+Math.random()*.15){
    const f=[620,870,1240,1600][Math.floor(Math.random()*4)]
    puff(out,'bandpass',f,f*(.8+Math.random()*.4),5,1.8,.15,t,.3);puff(out,'bandpass',2500+Math.random()*900,2300,3,.4,.12,t,.3)
    if(Math.random()<.24)puff(out,'highpass',5200,4300,.7,.24,.14,t+.05,.3)
   }
  },
  click(){puff(out,'bandpass',1900,1300,3,.42,.05,0,.05);puff(out,'highpass',2400,900,.6,.3,.3,.02,.1)},
  shutter(){puff(out,'bandpass',2600,1700,4,2.2,.05,0,.05);puff(out,'bandpass',1500,900,3,1.8,.07,.11,.05);puff(out,'lowpass',160,60,1,2,1.6,.12,.05)},
  stop(){
   glide(out.gain,0,.06);glide(own.gain,0,.4)
   for(const n of live)n.stop(ctx.currentTime+.5)
   setTimeout(()=>{out.disconnect();own.disconnect()},4000)
  }
 }
}
